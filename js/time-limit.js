// GIỚI HẠN THỜI GIAN HỌC (học sinh)
// - Chỉ đếm lúc em thật sự học: trang đang mở trên màn hình và em có chạm/bấm trong 3 phút gần nhất, hoặc đang ghi âm/quay video.
// - Mỗi phút báo số giây về máy chủ (hàm study_beat). Máy chủ cộng dồn theo tài khoản và trả về còn bao nhiêu phút.
// - Còn 5 phút: nhắc nhẹ. Hết giờ: không cắt ngang, cho em làm xong hoạt động đang dở (tối đa thêm 10 phút,
//   và không bao giờ khóa khi đang ghi âm/quay video). Em rời hoạt động (về trang unit, trang chủ...) thì hiện màn hình nghỉ.
// - Máy chủ chưa chạy SQL (hoặc mất mạng ngay từ đầu) thì không khóa gì cả.
import { backend } from './backend.js';
import { h, mount, toast } from './ui.js';

const BEAT_MS = 60000, TICK_MS = 5000, IDLE_MS = 3 * 60000, GRACE_MS = 10 * 60000;
const L = {
  st: null,            // trạng thái máy chủ trả về lần gần nhất
  at: 0,               // lúc nhận trạng thái đó (giờ máy)
  pending: 0,          // số giây đã học nhưng chưa báo về máy chủ
  lastInput: Date.now(), lastBeat: Date.now(), lastTick: Date.now(),
  warned: false, upAt: 0, off: false, timer: null, recs: new Set(),
};

// --- đang ghi âm / quay video? (theo dõi mọi MediaRecorder mà không phải sửa các file khác) ---
if (window.MediaRecorder && !MediaRecorder.prototype.__tl) {
  const P = MediaRecorder.prototype, start = P.start;
  P.__tl = true;
  P.start = function (...a) {
    L.recs.add(this);
    const done = () => L.recs.delete(this);
    this.addEventListener('stop', done, { once: true }); this.addEventListener('error', done, { once: true });
    return start.apply(this, a);
  };
}
const recording = () => [...L.recs].some(r => r.state === 'recording' || r.state === 'paused');
for (const ev of ['pointerdown', 'keydown', 'touchstart', 'wheel']) addEventListener(ev, () => { L.lastInput = Date.now(); }, { passive: true, capture: true });

// trang hoạt động: đang làm bài thì không khóa ngay
const inActivity = () => /^#\/(act|exam)\//.test(location.hash);

// số giây đã dùng / còn lại tính cả phần chưa báo
function usage() {
  const s = L.st; if (!s) return null;
  const sess = s.session_sec + L.pending, day = s.day_sec + L.pending;
  const left = [];
  if (s.session_min > 0) left.push(s.session_min * 60 - sess);
  if (s.day_min > 0) left.push(s.day_min * 60 - day);
  return { sess, day, left: left.length ? Math.min(...left) : Infinity, dayOut: s.day_min > 0 && day >= s.day_min * 60 };
}

// giờ máy chủ lúc này (máy của em có thể chạy sai giờ)
const serverNow = () => Date.parse(L.st.now) + (Date.now() - L.at);

// Khóa vì lý do gì? null = được học
function lockReason() {
  const s = L.st; if (!s || L.off) return null;
  const u = usage();
  if (u.dayOut) return { kind: 'day' };
  if (s.rest_until) {
    const wait = Date.parse(s.rest_until) - serverNow();
    return wait > 0 ? { kind: 'rest', until: new Date(Date.now() + wait) } : null;   // hết hạn: nghỉ đủ rồi
  }
  if (u.left <= 0) return { kind: 'rest', until: new Date(Date.now() + s.rest_min * 60000) };
  return null;
}

// Có nên hiện màn hình nghỉ ngay bây giờ không (đã hết giờ và không đang dở bài)
export function blocked() {
  const r = lockReason(); if (!r) { L.upAt = 0; return null; }
  if (!L.upAt) L.upAt = Date.now();
  if (recording()) return null;
  if (inActivity() && Date.now() - L.upAt < GRACE_MS) return null;
  return r;
}

let inflight = null;
function beat(force) {
  if (inflight) return inflight;
  inflight = doBeat(force).finally(() => { inflight = null; });
  return inflight;
}
async function doBeat(force) {
  if (!backend.currentStudent() || !backend.studyBeat) return;
  const sec = Math.round(L.pending);
  if (!force && sec <= 0) return;
  L.lastBeat = Date.now();
  try {
    const st = await backend.studyBeat(sec);
    L.pending = Math.max(0, L.pending - sec); L.lastBeat = Date.now();
    if (st) { L.st = st; L.at = Date.now(); L.off = false; }
  } catch (e) {
    if (e.message === 'need_sql_time') { L.off = true; L.st = null; L.pending = 0; }   // máy chủ chưa cập nhật: tắt giới hạn
    else console.warn('study_beat', e);                                                  // mất mạng: giữ số giây, gửi lần sau
  }
}

function tick(route) {
  const now = Date.now(), dt = Math.min(now - L.lastTick, TICK_MS * 3); L.lastTick = now;
  if (!backend.currentStudent()) { stopTimeLimit(); return; }
  const locked = !!document.querySelector('.rest-page');
  const active = document.visibilityState === 'visible' && (now - L.lastInput < IDLE_MS || recording());
  if (active && !locked && !L.off) L.pending += dt / 1000;
  const stale = L.st && L.st.rest_until && serverNow() >= Date.parse(L.st.rest_until);   // vừa nghỉ đủ: hỏi lại máy chủ
  if (now - L.lastBeat >= BEAT_MS && (L.pending >= 1 || locked) || (stale && now - L.lastBeat > 5000)) {
    L.lastBeat = now; beat(true).then(() => after(route));
  } else after(route);
}
function after(route) {
  remind();
  const locked = !!document.querySelector('.rest-page');
  const b = blocked();
  if (b && !locked) beat(true).finally(() => route());
  else if (!b && locked) route();                           // nghỉ đủ rồi: tự mở lại
  else if (b && locked && document.querySelector('.rest-page').dataset.key !== restKey(b)) route();   // giờ học tiếp vừa đổi
}

function remind() {
  const u = usage();
  const bar = document.querySelector('.time-up');
  if (!u || L.off) { bar && bar.remove(); return; }
  if (u.left > 0 && u.left <= 5 * 60) {
    if (!L.warned) { L.warned = true; toast('⏰ Còn 5 phút nữa là nghỉ rồi nhé!', 6000); }
  } else if (u.left > 5 * 60) L.warned = false;
  const up = !!lockReason() && inActivity() && !document.querySelector('.rest-page');
  if (up && !bar) document.body.append(h('div', { class: 'time-up' }, '⏰ Hết giờ học rồi! Em làm xong bài này rồi nghỉ ngơi nhé.'));
  if (!up && bar) bar.remove();
}

// Gọi khi đăng nhập xong / mở web: lấy trạng thái mới nhất từ máy chủ
export async function startTimeLimit(route) {
  L.lastInput = Date.now(); L.lastTick = Date.now();
  await beat(true);
  if (!L.timer) L.timer = setInterval(() => tick(route), TICK_MS);
  // gửi nốt số giây khi em đóng hoặc ẩn trang
  if (!startTimeLimit.bound) {
    startTimeLimit.bound = true;
    addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') beat(); else { L.lastInput = Date.now(); beat(true).then(() => route()); } });
  }
}
export function stopTimeLimit() { L.st = null; L.pending = 0; L.upAt = 0; L.warned = false; document.querySelector('.time-up')?.remove(); }

// làm tròn lên phút sau cho chắc (em mở lại đúng giờ ghi là học được)
const hhmm = d => new Date(Math.ceil(d.getTime() / 60000) * 60000).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

// Màn hình nghỉ
const restKey = r => r.kind + (r.until ? hhmm(r.until) : '');
export function renderRest(r, topbar, route) {
  const s = L.st;
  const msg = r.kind === 'day'
    ? [h('h2', {}, 'Hôm nay em học đủ rồi! 🌟'), h('p', {}, `Em đã học ${Math.round((s.day_sec) / 60)} phút hôm nay. Giỏi lắm! Mắt cần nghỉ ngơi, em đi chơi, vận động nhé.`), h('p', { class: 'rest-when' }, 'Hẹn gặp em ngày mai! 👋')]
    : [h('h2', {}, 'Nghỉ giải lao thôi! 🧃'), h('p', {}, `Em đã học liền ${Math.round(s.session_sec / 60)} phút rồi. Em hãy đứng dậy, uống nước, nhìn ra xa cho mắt nghỉ nhé.`),
      h('p', { class: 'rest-when' }, `Em học tiếp được lúc ${hhmm(r.until)}`)];
  mount(topbar(), h('main', { class: 'center-page rest-page', 'data-key': restKey(r) },
    h('div', { class: 'big-emoji' }, r.kind === 'day' ? '🌙' : '🦉'), ...msg,
    h('button', { class: 'big', onclick: async () => { await beat(true); route(); } }, '↻ Kiểm tra lại')));
  document.querySelector('.time-up')?.remove();
}

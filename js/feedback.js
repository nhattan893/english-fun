// NÚT "GỬI CHO THẦY CÔ" luôn hiện ở góc màn hình của học sinh.
//  - Ba mẹ xác nhận bằng giọng nói khi giáo viên gửi yêu cầu (yêu cầu do GV tạo, không cố định).
//  - Em hoặc ba mẹ gửi lời nhắn giọng nói cho thầy cô; thầy cô trả lời lại bằng giọng nói.
// Chỉ dùng giọng nói (không gõ chữ). Máy tự chép lại lời nói (tiếng Việt) để thầy cô đọc lướt.
// Dữ liệu: bảng parent_requests, feedback (supabase/update-2026-12-phan-hoi.sql).
import { backend } from './backend.js';
import { h, toast } from './ui.js';
import { startTake, stopSpeaking, canRecord, inAppBrowser, isIOSDevice } from './speech.js';

const MAX_MS = 60000;
const S = { reqs: [], msgs: [], at: 0, ok: true, loading: null, sid: null };
let fab = null, badge = null, sheet = null;

const heardKey = () => 'eng_fb_heard_' + (S.sid || '');
const heard = () => { try { return new Set(JSON.parse(localStorage.getItem(heardKey())) || []); } catch { return new Set(); } };
const markHeard = id => { const s = heard(); s.add(id); localStorage.setItem(heardKey(), JSON.stringify([...s])); updateBadge(); };
const fmtTime = ms => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const fmtDate = d => new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
const fmtWhen = d => new Date(d).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });

export function pendingRequests() {
  const done = new Set(S.msgs.filter(m => m.kind === 'confirm' && m.request_id).map(m => m.request_id));
  return S.reqs.filter(r => !r.closed && !done.has(r.id));
}
const newReplies = () => { const hs = heard(); return S.msgs.filter(m => m.kind === 'reply' && !hs.has(m.id)); };

async function refresh(force) {
  const st = backend.currentStudent(); if (!st) return;
  if (S.sid !== st.id) { S.sid = st.id; S.reqs = []; S.msgs = []; S.at = 0; }
  if (!force && Date.now() - S.at < 60000) return;
  if (S.loading) return S.loading;
  S.loading = (async () => {
    try { [S.reqs, S.msgs] = await Promise.all([backend.myRequests(), backend.myMessages()]); S.ok = true; }
    catch (e) { S.ok = e.message !== 'need_sql'; if (S.ok) console.warn(e); }
    S.at = Date.now(); S.loading = null; updateBadge();
  })();
  return S.loading;
}

function updateBadge() {
  if (!badge) return;
  const n = pendingRequests().length + newReplies().length;
  badge.textContent = n; badge.hidden = !n;
  fab.classList.toggle('has-new', !!n);
  document.querySelectorAll('.fb-banner-slot').forEach(el => el.replaceChildren(...[pendingBanner()].filter(Boolean)));
}

// Gọi mỗi lần đổi trang: hiện nút với học sinh đã đăng nhập, ẩn ở trang giáo viên / đăng nhập
export function syncFeedbackFab() {
  const show = !!backend.currentStudent() && !/^#\/teacher/.test(location.hash);
  if (!fab) {
    badge = h('span', { class: 'fab-badge', hidden: true }, '0');
    fab = h('button', { class: 'fb-fab', 'aria-label': 'Gửi lời nhắn cho thầy cô', title: 'Gửi lời nhắn / ba mẹ xác nhận', onclick: () => openSheet() },
      h('span', { class: 'fab-ico', 'data-noart': '' }, '💬'), badge);
    document.body.append(fab);
  }
  fab.hidden = !show;
  if (!show) closeSheet();
  document.body.classList.toggle('with-fab', show);
  if (show) { refresh(); updateBadge(); }
}

// Chỗ đặt thông báo trên trang chủ (tự điền khi tải xong yêu cầu của giáo viên)
export const bannerSlot = () => h('div', { class: 'fb-banner-slot' }, ...[pendingBanner()].filter(Boolean));

// Thông báo trên trang chủ khi còn yêu cầu xác nhận chưa làm hoặc có lời trả lời mới
export function pendingBanner() {
  if (!backend.currentStudent()) return null;
  const p = pendingRequests(), r = newReplies();
  if (!p.length && !r.length) return null;
  const text = p.length ? `📣 Thầy cô nhờ ba mẹ xác nhận: “${p[0].message}”${p.length > 1 ? ` (và ${p.length - 1} yêu cầu nữa)` : ''}` : `🎧 Thầy cô đã trả lời em (${r.length} tin mới). Bấm để nghe nhé!`;
  return h('button', { class: 'fb-banner', onclick: () => openSheet() }, h('span', {}, text), h('b', {}, p.length ? 'Xác nhận ➜' : 'Nghe ➜'));
}

// ---------- Khung trượt từ dưới lên ----------
function closeSheet() { if (sheet) { stopRec && stopRec(); sheet.remove(); sheet = null; document.body.classList.remove('sheet-open'); } }
// Rời trang (bấm "quay lại" trên điện thoại, hết giờ học, đăng xuất...) thì đóng khung, không để nó che trang mới
window.addEventListener('hashchange', closeSheet);
function openSheet(view) {
  closeSheet();
  const inner = h('div', { class: 'fb-inner' });
  sheet = h('div', { class: 'fb-sheet', onclick: e => { if (e.target === sheet) closeSheet(); } },
    h('div', { class: 'fb-box', role: 'dialog', 'aria-modal': 'true' },
      h('div', { class: 'fb-head' }, h('b', {}, '💬 Gửi cho thầy cô'), h('button', { class: 'fb-x', 'aria-label': 'Đóng', onclick: closeSheet }, '✕')),
      inner));
  document.body.append(sheet); document.body.classList.add('sheet-open');
  const show = (...n) => inner.replaceChildren(...n.filter(Boolean));
  const home = () => {
    if (!S.ok) return show(h('p', {}, 'Phần này đang được thầy cô cài đặt. Em quay lại sau nhé!'));
    const p = pendingRequests();
    show(
      p.length ? h('h4', {}, '📣 Thầy cô nhờ ba mẹ xác nhận') : null,
      ...p.map(r => h('div', { class: 'fb-req' },
        h('div', { class: 'fb-req-msg' }, r.message),
        h('div', { class: 'hint' }, [r.grade && r.unit ? `Lớp ${r.grade} · Unit ${r.unit}` : null, r.due_date ? `Hạn: ${fmtDate(r.due_date)}` : null].filter(Boolean).join(' · ')),
        h('button', { class: 'big primary', onclick: () => compose('confirm', r) }, '🎤 Ba mẹ xác nhận bằng giọng nói'))),
      h('button', { class: 'big fb-send-new', onclick: () => compose('feedback') }, '🎤 Gửi lời nhắn cho thầy cô'),
      history());
  };
  const history = () => {
    const mine = S.msgs.filter(m => m.kind !== 'reply');
    if (!mine.length) return h('p', { class: 'hint center' }, 'Em hoặc ba mẹ có thể nói lời nhắn, câu hỏi hay góp ý. Thầy cô sẽ nghe và trả lời.');
    const replies = S.msgs.filter(m => m.kind === 'reply');
    const hs = heard();
    return h('div', { class: 'fb-hist' }, h('h4', {}, 'Tin nhắn đã gửi'),
      ...mine.slice(0, 15).map(m => {
        const req = m.request_id && S.reqs.find(r => r.id === m.request_id);
        const rs = replies.filter(r => r.reply_to === m.id).reverse();
        return h('div', { class: 'fb-msg' },
          h('div', { class: 'fb-msg-top' }, h('span', {}, m.kind === 'confirm' ? '✅ Ba mẹ xác nhận' : m.sender === 'parent' ? '👪 Ba mẹ nhắn' : '🧒 Em nhắn'), h('span', { class: 'hint' }, fmtWhen(m.created_at))),
          m.kind === 'confirm' ? h('div', { class: 'hint' }, req ? req.message : 'Yêu cầu đã đóng') : null,
          playBtn(m.audio_path, '▶ Nghe lại'),
          ...rs.map(r => h('div', { class: 'fb-reply' + (hs.has(r.id) ? '' : ' new') }, h('span', {}, '👩‍🏫 Thầy cô trả lời', hs.has(r.id) ? '' : h('em', {}, ' mới')),
            playBtn(r.audio_path, '▶ Nghe', () => markHeard(r.id)))));
      }));
  };
  const compose = (kind, req) => {
    const isConfirm = kind === 'confirm';
    let sender = isConfirm ? 'parent' : null, take = null;
    const consentKey = 'eng_fb_consent';
    const consent = h('input', { type: 'checkbox', checked: localStorage.getItem(consentKey) === '1' });
    const who = isConfirm ? null : h('div', { class: 'fb-who' }, h('div', { class: 'hint' }, 'Ai đang nói?'),
      ...[['child', '🧒 Em'], ['parent', '👪 Ba mẹ']].map(([v, l]) => h('button', { class: 'chip', 'data-v': v, onclick: e => {
        sender = v; who.querySelectorAll('.chip').forEach(b => b.classList.toggle('on', b.dataset.v === v)); check(); } }, l)));
    const send = h('button', { class: 'big primary', disabled: true }, '📨 Gửi cho thầy cô');
    const err = h('p', { class: 'err' });
    const check = () => { send.disabled = !(take && consent.checked && sender); };
    consent.addEventListener('change', () => { localStorage.setItem(consentKey, consent.checked ? '1' : '0'); rec.setEnabled(consent.checked); check(); });
    const rec = voiceRecorder({ lang: 'vi-VN', enabled: consent.checked, onChange: t => { take = t; check(); } });
    send.addEventListener('click', async () => {
      if (!take) return;
      send.disabled = true; send.textContent = 'Đang gửi...'; err.textContent = '';
      try {
        const row = { kind, sender, request_id: req ? req.id : null, transcript: take.transcripts[0] || null, duration_ms: take.durationMs, consent: true };
        const saved = await backend.sendFeedback(row, take.blob);
        S.msgs.unshift(saved); updateBadge();
        show(h('div', { class: 'center fb-done' }, h('div', { class: 'big-emoji' }, isConfirm ? '✅' : '📨'),
          h('h3', {}, isConfirm ? 'Đã gửi xác nhận! Cảm ơn ba mẹ.' : 'Đã gửi! Thầy cô sẽ nghe và trả lời.'),
          h('button', { class: 'big', onclick: home }, '← Quay lại'), h('button', { class: 'big primary', onclick: closeSheet }, 'Đóng')));
      } catch (e) {
        console.warn(e);
        err.textContent = e.message === 'need_sql' ? 'Phần này chưa được thầy cô cài đặt xong.' : 'Chưa gửi được, kiểm tra mạng rồi thử lại nhé.';
        send.disabled = false; send.textContent = '📨 Gửi lại';
      }
    });
    show(
      h('button', { class: 'linklike', onclick: () => { rec.stop(); home(); } }, '← Quay lại'),
      isConfirm ? h('div', { class: 'fb-req' }, h('div', { class: 'hint' }, 'Thầy cô nhờ ba mẹ xác nhận:'), h('div', { class: 'fb-req-msg' }, req.message)) : h('h3', {}, 'Lời nhắn cho thầy cô'),
      h('p', { class: 'hint' }, isConfirm ? 'Ba mẹ bấm nút micro và nói, ví dụ: “Tôi là mẹ của bé An. Tôi xác nhận con đã làm xong bài.” Có thể nói thêm con học thế nào.'
        : 'Bấm nút micro và nói lời nhắn, câu hỏi hoặc góp ý (tối đa 1 phút).'),
      who,
      h('label', { class: 'fb-consent' }, consent, h('span', {}, '🔒 Tôi đồng ý gửi ghi âm giọng nói này cho thầy cô của lớp. Chỉ thầy cô nghe được, dùng để theo dõi việc học của con.')),
      rec.el, err, send);
  };
  if (view === 'compose') compose('feedback'); else home();
  refresh(true).then(() => { if (sheet && !inner.querySelector('.fb-rec')) home(); });
}

function playBtn(path, label, onPlay) {
  if (!path) return null;
  const box = h('span', { class: 'audio' });
  if (path.startsWith('archived:')) return h('span', { class: 'hint' }, '(ghi âm đã lưu về máy thầy cô)');
  box.append(h('button', { class: 'small', onclick: async () => {
    let url = null; try { url = await backend.audioUrl(path); } catch (e) { console.warn(e); }
    if (!url) return toast('Chưa mở được ghi âm');
    const a = h('audio', { controls: true, src: url }); box.replaceChildren(a); stopSpeaking(); a.play().catch(() => {}); onPlay && onPlay();
  } }, label));
  return box;
}

// ---------- Ghi âm dùng chung (học sinh/ba mẹ và giáo viên trả lời) ----------
let stopRec = null;
export function voiceRecorder({ lang = 'vi-VN', enabled = true, onChange, maxMs = MAX_MS } = {}) {
  let take = null, result = null, timer = null, t0 = 0;
  const label = h('span', {}, 'Bấm để nói');
  const time = h('span', { class: 'fb-time' }, '');
  const btn = h('button', { class: 'mic fb-rec', disabled: !enabled }, h('span', { class: 'ico' }, '🎤'), label);
  const out = h('div', { class: 'fb-result' });
  const stop = async () => {
    if (!take) return;
    const t = take; take = null; clearInterval(timer); stopRec = null;
    btn.classList.remove('rec'); btn.classList.add('wait'); btn.disabled = true; label.textContent = 'Đang lưu...';
    const r = await t.stop();
    btn.classList.remove('wait'); btn.disabled = false; label.textContent = 'Bấm để nói lại'; time.textContent = '';
    if (!r || !r.blob || !r.blob.size || (r.silent === true && !r.transcripts.length)) {
      out.replaceChildren(h('p', { class: 'err' }, '🔇 Máy chưa thu được tiếng. Nói to, gần micro hơn rồi thử lại nhé.'));
      result = null; onChange && onChange(null); return;
    }
    result = r;
    const audio = h('audio', { controls: true, src: URL.createObjectURL(r.blob) });
    out.replaceChildren(h('div', { class: 'hint' }, `Đã ghi ${fmtTime(r.durationMs)}. Nghe lại trước khi gửi:`), audio,
      ...(r.transcripts[0] ? [h('p', { class: 'fb-tx' }, 'Máy chép lại: “' + r.transcripts[0] + '”')] : []));
    onChange && onChange(r);
  };
  btn.addEventListener('click', async () => {
    if (take) return stop();
    if (!canRecord) { toast(inAppBrowser || isIOSDevice ? 'Máy chưa ghi âm được ở đây. Hãy mở web bằng ' + (isIOSDevice ? 'Safari' : 'Chrome') + ' nhé.' : 'Máy này chưa ghi âm được. Thử bằng Chrome hoặc Safari nhé.', 5000); return; }
    stopSpeaking();
    try {
      take = await startTake({ maxMs, lang, onAutoStop: stop });
      stopRec = stop;
      result = null; onChange && onChange(null); out.replaceChildren();
      btn.classList.add('rec'); label.textContent = 'Đang ghi... bấm để dừng';
      t0 = Date.now(); time.textContent = `0:00 / ${fmtTime(maxMs)}`;
      timer = setInterval(() => { time.textContent = `${fmtTime(Date.now() - t0)} / ${fmtTime(maxMs)}`; }, 500);
    } catch (e) {
      take = null;
      toast(/denied|NotAllowed|Permission/i.test(e.name + e.message) ? (isIOSDevice ? 'Web chưa được dùng micro. Trên iPhone: vào Cài đặt > Safari > Micrô, chọn "Cho phép", rồi tải lại trang.' : 'Cần cho phép dùng micro (bấm "Cho phép") nhé.') : 'Không mở được micro: ' + e.message, 7000);
    }
  });
  const el = h('div', { class: 'fb-recorder' }, btn, time, out);
  return { el, stop: () => stop(), get: () => result, setEnabled: v => { btn.disabled = !v; }, reset: () => { result = null; out.replaceChildren(); label.textContent = 'Bấm để nói'; } };
}

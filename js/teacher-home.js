// BẢNG GIÁO VIÊN — phần đầu thẻ "Tổng quan lớp" (12/2026):
//   1. Dải đầu trang: tiến độ cả lớp trong chương trình
//   2. Bốn thẻ tín hiệu xanh / vàng / đỏ: học hôm nay, bài chờ chấm, HS cần nhắc, tin phụ huynh
//   3. "Việc cần làm" (mỗi việc một nút đi thẳng tới chỗ làm) và "Tuần này của lớp" (tạo động lực)
// Chỉ tính từ dữ liệu đã có (T.cls, T.attempts, T.fb), không ghi thêm gì.
import { GRADES } from '../content/units.js';
import { h } from './ui.js';
import { PASS, scoreOf, dayKey, pct, fmtDays } from './analytics.js';
import { unheardCount } from './teacher-feedback.js';

const DAY = 864e5;
const WD = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const unitCount = g => (GRADES.find(x => x.grade === g) || { units: [] }).units.length || 1;
const mean = xs => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
const firstName = n => String(n || '').trim().split(/\s+/).pop();

// Học sinh vắng: chưa học hoặc nghỉ quá 3 ngày (nghỉ lâu nhất lên trước)
export const absentRows = C => C.rows.filter(x => x.r.daysSince == null || x.r.daysSince > 3)
  .sort((a, b) => (b.r.daysSince ?? 999) - (a.r.daysSince ?? 999));

// Khối em đang học: khối GV chọn, chưa chọn thì khối của bài gần nhất
const gradeOfRow = (x, fallback) => x.student.grade || (x.r.current && x.r.current.grade) || fallback;

// ---------- 1. Dải đầu trang ----------
export function heroBand({ T }) {
  const C = T.cls, now = new Date();
  const rows = C.rows.filter(x => x.student.id !== 'demo-student');
  const perStudent = rows.map(x => {
    const g = gradeOfRow(x, T.grade);
    // tính cả phần đã làm của unit đang học dở (completion 0..1)
    return Object.values(x.r.units).filter(u => u.grade === g).reduce((t, u) => t + (u.finished ? 1 : u.completion || 0), 0) / unitCount(g);
  });
  const prog = mean(perStudent) || 0;
  const unitsDone = C.rows.reduce((s, x) => s + Object.values(x.r.units).filter(u => u.finished).length, 0);
  const cur = rows.map(x => x.r.current && x.r.current.unit).filter(Boolean).sort((a, b) => a - b);
  const mid = cur.length ? cur[Math.floor(cur.length / 2)] : null;
  const cls = (T.classes.find(c => c.id === T.classId) || {}).name || '';
  const w = Math.round(prog * 100);
  return h('div', { class: 'hero' },
    h('div', { class: 'hero-l' },
      h('div', { class: 'hero-date' }, `${WD[now.getDay()]}, ${now.getDate()}/${now.getMonth() + 1}`),
      h('div', { class: 'hero-title' }, cls, h('span', {}, ` · ${rows.length} học sinh`))),
    h('div', { class: 'hero-r' },
      h('div', { class: 'hero-prog-l' }, h('span', {}, 'Cả lớp đã đi được'), h('b', {}, w + '%'), h('span', {}, 'chương trình')),
      h('div', { class: 'hero-bar' }, h('div', { style: `width:${Math.max(w, 2)}%` })),
      h('div', { class: 'hero-sub' }, [mid ? `Phần lớn các em đang học Unit ${mid}` : '', unitsDone ? `🏁 ${unitsDone} lượt hoàn thành unit` : ''].filter(Boolean).join(' · '))));
}

// ---------- 2. Thẻ tín hiệu ----------
function signal({ icon, label, value, note, tone, onclick }) {
  const toneText = { ok: '✓ Tốt', warn: '● Cần chú ý', bad: '▲ Cần xử lý' }[tone];
  return h(onclick ? 'button' : 'div', { class: 'sig sig-' + tone, onclick },
    h('div', { class: 'sig-top' }, h('span', { class: 'sig-ico' }, icon), h('span', { class: 'sig-tone' }, toneText)),
    h('div', { class: 'sig-v' }, value),
    h('div', { class: 'sig-l' }, label),
    note ? h('div', { class: 'sig-n' }, note) : null);
}

export function signals({ T, openRecords, go }) {
  const C = T.cls, n = T.students.length;
  const today = C.daily.length ? C.daily[C.daily.length - 1].students : 0;
  const absent = absentRows(C);
  const toGrade = C.pending, review = C.review || 0, unheard = unheardCount(T);
  // học hôm nay: không tô đỏ (buổi sáng chưa em nào học là bình thường)
  const tToday = today >= n * 0.5 ? 'ok' : 'warn';
  const tGrade = toGrade + review === 0 ? 'ok' : toGrade + review <= 30 ? 'warn' : 'bad';
  const tAbsent = absent.length === 0 ? 'ok' : absent.length <= 2 ? 'warn' : 'bad';
  const tFb = unheard === 0 ? 'ok' : unheard <= 3 ? 'warn' : 'bad';
  return h('div', { class: 'sigs' },
    signal({ icon: '📚', label: 'em học hôm nay', value: `${today}/${n}`, tone: tToday,
      note: `${C.active7}/${n} em học trong 7 ngày qua` }),
    signal({ icon: '🎧', label: 'bài nói chờ chấm', value: String(toGrade), tone: tGrade,
      note: review ? `trong đó ${review} bài chờ thầy cô nghe lại` : 'bấm để chấm', onclick: () => openRecords(review ? { review: true } : { pending: true }) }),
    signal({ icon: '🔔', label: 'em cần nhắc học', value: String(absent.length), tone: tAbsent,
      note: absent.length ? 'chưa học hơn 3 ngày' : 'cả lớp đều đang học', onclick: absent.length ? () => document.getElementById('todo')?.scrollIntoView({ behavior: 'smooth' }) : null }),
    signal({ icon: '📣', label: 'tin phụ huynh chưa nghe', value: String(unheard), tone: tFb,
      note: unheard ? 'bấm để nghe và trả lời' : 'đã nghe hết', onclick: () => go('feedback') }));
}

// ---------- 3a. Việc cần làm ----------
export function todoPanel({ T, openRecords, openStudent, go }) {
  const C = T.cls, absent = absentRows(C), unheard = unheardCount(T);
  const pendingOnly = Math.max(0, C.pending - (C.review || 0));
  const items = [];
  const item = (icon, title, sub, btn, onclick, tone) => items.push(h('div', { class: 'todo ' + (tone || '') },
    h('span', { class: 'todo-ico' }, icon), h('div', { class: 'todo-t' }, h('b', {}, title), sub ? h('div', { class: 'todo-s' }, sub) : null),
    h('button', { class: 'todo-btn', onclick }, btn)));
  if (C.review) item('🎧', `Nghe lại ${C.review} bài máy chưa chắc`, 'Máy nghe chưa rõ (micro kém, em nói chưa rõ) hoặc em đã nói 2 lần mà máy chưa nhận ra. Các em đang chờ thầy cô.', 'Nghe ngay', () => openRecords({ review: true }), 'hot');
  if (unheard) item('📣', `Nghe ${unheard} tin của phụ huynh`, 'Ba mẹ gửi phản hồi bằng giọng nói.', 'Mở tin', () => go('feedback'), 'hot');
  if (absent.length) item('🔔', `Nhắc ${absent.length} em quay lại học`,
    h('span', {}, ...absent.slice(0, 6).map((x, i) => [i ? ', ' : '', h('a', { class: 'lnk', onclick: () => openStudent(x.student.id) }, x.student.name),
      h('span', { class: 'muted' }, ` (${fmtDays(x.r.daysSince)})`)]), absent.length > 6 ? ` và ${absent.length - 6} em khác` : ''),
    'Xem hồ sơ', () => openStudent(absent[0].student.id));
  if (C.reading) item('📝', `Đọc ${C.reading} bài viết của em`, 'Các em viết vài câu về mình. Máy chỉ đếm câu, thầy cô đọc và chấm.', 'Đọc bài', () => openRecords({ reading: true }), 'hot');
  if (pendingOnly) item('✍️', `Chấm ${pendingOnly} bài nói`, 'Máy đã chấm sẵn. Thầy cô nghe và sửa điểm khi cần.', 'Chấm bài', () => openRecords({ pending: true }));
  if (C.projectsPending) item('🎨', `Xem ${C.projectsPending} bài dự án`, 'Gửi lời khen cho các em.', 'Xem dự án', () => go('projects'));
  return h('div', { class: 'panel todo-panel', id: 'todo' }, h('h3', {}, '✅ Việc cần làm'),
    items.length ? h('div', { class: 'todos' }, ...items) : h('div', { class: 'todo-done' }, '🎉 Không còn việc nào. Lớp đang chạy tốt!'));
}

// ---------- 3b. Tuần này của lớp (động lực) ----------
export function weekPanel({ T, openStudent }) {
  const C = T.cls, now = Date.now(), cut1 = now - 7 * DAY, cut2 = now - 14 * DAY;
  const t = a => new Date(a.created_at).getTime();
  const passes = (from, to) => (T.attempts || []).filter(a => t(a) >= from && t(a) < to && (scoreOf(a) ?? 0) >= PASS).length;
  const thisW = passes(cut1, now + DAY), lastW = passes(cut2, cut1);
  const diff = thisW - lastW;

  const stats = C.rows.map(x => {
    const a7 = x.r.attempts.filter(a => t(a) >= cut1), a14 = x.r.attempts.filter(a => t(a) >= cut2 && t(a) < cut1);
    const sc = xs => mean(xs.map(scoreOf).filter(v => v != null));
    const s1 = sc(a7), s0 = sc(a14);
    return { x, days: new Set(a7.map(a => dayKey(a.created_at))).size, up: a7.length >= 5 && a14.length >= 5 && s1 != null && s0 != null ? s1 - s0 : null, n7: a7.length };
  });
  const chip = (s, txt) => h('button', { class: 'wk-chip', onclick: () => openStudent(s.x.student.id) }, h('b', {}, firstName(s.x.student.name)), h('span', {}, txt));
  const hardest = stats.filter(s => s.days >= 3).sort((a, b) => b.days - a.days || b.n7 - a.n7).slice(0, 3);
  const improved = stats.filter(s => s.up != null && s.up > 0.02).sort((a, b) => b.up - a.up).slice(0, 3);
  const streak = C.rows.filter(x => x.r.streak >= 3).sort((a, b) => b.r.streak - a.r.streak).slice(0, 3);

  // 7 ngày gần nhất: số em học mỗi ngày (cột nhỏ)
  const days = C.daily.slice(-7), n = Math.max(1, T.students.length);
  const spark = h('div', { class: 'wk-days' }, ...days.map(d => {
    const dt = new Date(d.day);
    return h('div', { class: 'wk-day', title: `${dt.getDate()}/${dt.getMonth() + 1}: ${d.students} em học` },
      h('div', { class: 'wk-col' }, h('i', { style: `height:${Math.round(d.students / n * 100)}%` })),
      h('span', { class: 'wk-n' }, d.students), h('span', { class: 'wk-d' }, ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][dt.getDay()]));
  }));

  return h('div', { class: 'panel week-panel' }, h('h3', {}, '🌟 Tuần này của lớp'),
    h('div', { class: 'wk-top' },
      h('div', { class: 'wk-big' }, h('b', {}, thisW), h('span', {}, 'câu nói đạt trong 7 ngày'),
        lastW || thisW ? h('em', { class: diff >= 0 ? 'up' : 'down' }, diff >= 0 ? `▲ ${diff} so với tuần trước` : `▼ ${-diff} so với tuần trước`) : null),
      spark),
    h('div', { class: 'wk-stars' },
      hardest.length ? h('div', { class: 'wk-row' }, h('span', { class: 'wk-l' }, '💪 Chăm nhất'), ...hardest.map(s => chip(s, `${s.days}/7 ngày`))) : null,
      improved.length ? h('div', { class: 'wk-row' }, h('span', { class: 'wk-l' }, '🚀 Tiến bộ nhất'), ...improved.map(s => chip(s, `+${Math.round(s.up * 100)} điểm`))) : null,
      streak.length ? h('div', { class: 'wk-row' }, h('span', { class: 'wk-l' }, '🔥 Chuỗi ngày'), ...streak.map(x => chip({ x }, `${x.r.streak} ngày liền`))) : null,
      !hardest.length && !improved.length && !streak.length ? h('p', { class: 'muted' }, 'Khi các em học đều vài ngày, tên các em chăm và tiến bộ sẽ hiện ở đây để thầy cô khen trên lớp.') : null),
    h('div', { class: 'wk-mastery' }, `Mức nắm vững trung bình cả lớp: `, h('b', {}, pct(C.mastery))));
}

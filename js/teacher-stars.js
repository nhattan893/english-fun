// ĐỔI SAO LẤY QUÀ (bảng giáo viên): giáo viên chỉ nhập số sao em vừa đổi; ngày giờ và tên người nhập tự ghi.
//   Sao đã đạt  = tính từ bài làm (js/stars.js: máy chấm trước, thầy cô chấm lại thì theo điểm thầy cô)
//   Sao còn lại = sao đã đạt - tổng sao đã đổi
// Cần chạy supabase/update-2026-12-doi-sao.sql một lần (bảng star_redemptions).
import { backend, summarize } from './backend.js';
import { h, toast } from './ui.js';
import { starBook } from './stars.js';

export async function loadRedemptions(T) {
  const ids = T.students.map(s => s.id);
  T.redeem = []; T.redeemOk = true;
  if (!ids.length) return;
  try { T.redeem = await backend.listRedemptions(ids); }
  catch (e) { T.redeemOk = e.message !== 'need_sql'; if (T.redeemOk) console.warn(e); }
}

// Sao của từng em (tính một lần cho mỗi lần tải dữ liệu)
export function starRows(T) {
  if (T._starsFor === T.attempts && T._starsRed === T.redeem) return T._stars;
  const by = {};
  for (const a of T.attempts || []) (by[a.student_id] = by[a.student_id] || []).push(a);
  const out = {};
  for (const s of T.students) {
    const rows = by[s.id] || [];
    const b = starBook(summarize(rows), rows);
    const reds = (T.redeem || []).filter(r => r.student_id === s.id);
    const used = reds.reduce((t, r) => t + (r.stars || 0), 0);
    out[s.id] = { earned: b.total, used, left: Math.max(0, b.total - used), over: used > b.total, pending: b.pending, reds };
  }
  T._starsFor = T.attempts; T._starsRed = T.redeem; T._stars = out;
  return out;
}

const fmtDate = t => new Date(t).toLocaleDateString('vi-VN');
const n = v => (v || 0).toLocaleString('vi-VN');

function needSqlBox() {
  return h('div', { class: 'warnbox' }, '⚠️ Phần đổi sao cần cập nhật cơ sở dữ liệu một lần. Hãy mở Supabase > SQL Editor, dán nội dung file ',
    h('b', {}, 'supabase/update-2026-12-doi-sao.sql'), ' rồi bấm Run.');
}

// Ô nhập "số sao vừa đổi" + nút Ghi
function redeemInput(T, s, x, redraw) {
  const inp = h('input', { type: 'number', min: 1, step: 1, inputmode: 'numeric', class: 'rd-inp', placeholder: 'Số sao', 'aria-label': 'Số sao ' + s.name + ' vừa đổi' });
  const save = async () => {
    const v = Math.round(Number(inp.value));
    if (!v || v < 1) { toast('Nhập số sao em vừa đổi (số lớn hơn 0).', 3000); inp.focus(); return; }
    if (v > x.left && !confirm(`${s.name} chỉ còn ${n(x.left)} sao. Vẫn ghi đổi ${n(v)} sao?`)) return;
    btn.disabled = true;
    try { const r = await backend.addRedemption(s.id, v); T.redeem = [r, ...T.redeem]; toast(`Đã ghi: ${s.name} đổi ${n(v)} sao 🎁`); redraw(); }
    catch (e) { if (e.message === 'need_sql') { T.redeemOk = false; redraw(); } else toast(e.message, 5000); }
    finally { btn.disabled = false; }
  };
  inp.addEventListener('keydown', e => e.key === 'Enter' && save());
  const btn = h('button', { class: 'primary small', onclick: save }, 'Ghi');
  return h('div', { class: 'rd-form' }, inp, btn);
}
function lastRedeem(T, x, redraw) {
  const r = x.reds[0]; if (!r) return h('span', { class: 'hint' }, 'Chưa đổi');
  const me = backend.teacher() || {};
  const canDel = r.teacher_id === me.id || backend.isAdmin();
  return h('span', { class: 'rd-last' }, `${fmtDate(r.created_at)}: ${n(r.stars)} sao`,
    canDel ? h('button', { class: 'linklike', title: 'Xóa lần ghi này nếu gõ nhầm', onclick: async () => {
      if (!confirm(`Xóa lần ghi đổi ${n(r.stars)} sao ngày ${fmtDate(r.created_at)}?`)) return;
      try { await backend.deleteRedemption(r.id); T.redeem = T.redeem.filter(y => y.id !== r.id); toast('Đã xóa'); redraw(); } catch (e) { toast(e.message, 5000); }
    } }, 'xóa') : null);
}

// Thẻ "⭐ Đổi sao": cả lớp trong một bảng
export function tabStars({ T, body, panel, openStudent, redraw }) {
  if (!T.students.length) return body(h('p', {}, 'Lớp chưa có học sinh.'));
  const S = starRows(T);
  const real = T.students.filter(s => s.id !== 'demo-student' || backend.mode === 'demo');
  const sum = k => real.reduce((t, s) => t + S[s.id][k], 0);
  body(
    h('div', { class: 'kpis' },
      h('div', { class: 'kpi' }, h('div', { class: 'kpi-l' }, '⭐ Cả lớp đã đạt'), h('div', { class: 'kpi-v' }, n(sum('earned'))), h('div', { class: 'kpi-s' }, 'sao trên web')),
      h('div', { class: 'kpi' }, h('div', { class: 'kpi-l' }, '🎁 Đã đổi quà'), h('div', { class: 'kpi-v' }, n(sum('used'))), h('div', { class: 'kpi-s' }, `${(T.redeem || []).length} lần đổi`)),
      h('div', { class: 'kpi' }, h('div', { class: 'kpi-l' }, '💰 Còn lại chưa đổi'), h('div', { class: 'kpi-v' }, n(sum('left'))), h('div', { class: 'kpi-s' }, 'sao'))),
    panel('Đổi sao lấy quà', 'Khi em đổi sao lấy quà ở lớp, thầy cô chỉ cần nhập số sao em vừa đổi rồi bấm Ghi (ngày tự ghi). Web tự trừ vào số sao còn lại, và em thấy ngay ở trang "Thành tích của em". Sao đã đạt: máy chấm trước, thầy cô chấm lại bài nào thì sao theo điểm thầy cô.',
      T.redeemOk ? null : needSqlBox(),
      h('div', { class: 'scroll' }, h('table', { class: 'tbl rd-tbl' },
        h('tr', {}, h('th', {}, '#'), h('th', {}, 'Học sinh'), h('th', {}, '⭐ Đã đạt'), h('th', {}, '🎁 Đã đổi'), h('th', {}, '💰 Còn lại'), h('th', {}, 'Số sao vừa đổi'), h('th', {}, 'Lần đổi gần nhất')),
        ...real.map((s, i) => { const x = S[s.id]; return h('tr', {},
          h('td', {}, i + 1),
          h('td', {}, h('a', { class: 'linklike', href: 'javascript:void 0', onclick: () => openStudent(s.id) }, s.name), x.pending ? h('div', { class: 'hint' }, `⏳ ${x.pending} bài chờ chấm`) : null),
          h('td', { class: 'num' }, n(x.earned)), h('td', { class: 'num' }, n(x.used)),
          h('td', { class: 'num rd-left' + (x.over ? ' bad' : '') }, h('b', {}, n(x.left)), x.over ? h('div', { class: 'hint' }, `đã đổi quá ${n(x.used - x.earned)}`) : null),
          h('td', {}, T.redeemOk ? redeemInput(T, s, x, redraw) : '—'),
          h('td', {}, T.redeemOk ? lastRedeem(T, x, redraw) : '—')); })))));
}

// Khung nhỏ trong Hồ sơ học sinh
export function studentStarsPanel({ T, panel, redraw }, s) {
  const x = starRows(T)[s.id]; if (!x) return null;
  return panel('⭐ Sao và đổi quà', 'Số sao em đạt trên web và số sao em đã đổi quà ở lớp. Thầy cô chỉ cần nhập số sao em vừa đổi.',
    T.redeemOk ? null : needSqlBox(),
    h('div', { class: 'rd-box' },
      h('div', { class: 'rd-n' }, h('span', {}, '⭐ Đã đạt'), h('b', {}, n(x.earned))),
      h('div', { class: 'rd-n' }, h('span', {}, '🎁 Đã đổi'), h('b', {}, n(x.used))),
      h('div', { class: 'rd-n big' }, h('span', {}, '💰 Còn lại'), h('b', {}, n(x.left)))),
    x.pending ? h('p', { class: 'hint' }, `⏳ ${x.pending} bài đang chờ thầy cô chấm: chấm xong, số sao có thể thay đổi.`) : null,
    T.redeemOk ? h('div', { class: 'trow' }, h('span', {}, 'Số sao em vừa đổi: '), redeemInput(T, s, x, redraw)) : null,
    x.reds.length ? h('div', { class: 'rd-hist' }, h('div', { class: 'hint' }, 'Các lần đổi:'),
      ...x.reds.map(r => h('div', { class: 'rd-h' }, `🎁 ${fmtDate(r.created_at)}: ${n(r.stars)} sao`, r.teacher_id && T.names[r.teacher_id] ? h('span', { class: 'hint' }, ' · ' + T.names[r.teacher_id]) : null))) : null);
}

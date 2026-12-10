// BẢNG GIÁO VIÊN — thẻ "Phụ huynh": tạo yêu cầu để ba mẹ xác nhận bằng giọng nói, nghe tin nhắn của em/ba mẹ và trả lời bằng giọng nói.
// Dữ liệu: bảng parent_requests, feedback (supabase/update-2026-12-phan-hoi.sql).
import { GRADES } from '../content/units.js';
import { backend } from './backend.js';
import { h, toast } from './ui.js';
import { voiceRecorder } from './feedback.js';

const PRESETS = [
  'Ba mẹ xác nhận con đã học xong {unit} trên web.',
  'Ba mẹ xác nhận con đã làm dự án cuối {unit}.',
  'Ba mẹ nghe con nói tiếng Anh 5 phút và xác nhận con đã luyện nói hôm nay.',
  'Ba mẹ cho thầy cô biết con học trên web ở nhà thế nào trong tuần này.',
];
const fmtWhen = d => new Date(d).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
const fmtDate = d => new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
const SENDER = { child: '🧒 Em', parent: '👪 Ba mẹ', teacher: '👩‍🏫 Thầy cô' };

// Tải dữ liệu (gọi trong loadData của bảng giáo viên)
export async function loadFeedback(T) {
  T.fb = { reqs: [], msgs: [], ok: true };
  if (!T.classId) return;
  try {
    const ids = T.students.map(s => s.id);
    [T.fb.reqs, T.fb.msgs] = await Promise.all([backend.listRequests(T.classId), ids.length ? backend.listFeedback(ids) : []]);
  } catch (e) { T.fb.ok = e.message !== 'need_sql'; if (T.fb.ok) console.warn(e); }
}
export const unheardCount = T => (T.fb ? T.fb.msgs.filter(m => m.kind !== 'reply' && !m.seen_at).length : 0);

// ctx: { T, body, panel, sname, audioBtn, redraw }
export function tabFeedback(ctx) {
  const { T, body, panel } = ctx;
  if (!T.fb || !T.fb.ok) return body(h('div', { class: 'warnbox' }, '⚠️ Phần phản hồi của phụ huynh cần cập nhật cơ sở dữ liệu một lần. Hãy mở Supabase > SQL Editor, dán nội dung file ',
    h('b', {}, 'supabase/update-2026-12-phan-hoi.sql'), ' rồi bấm Run.'));
  if (!T.students.length) return body(h('p', {}, 'Lớp chưa có học sinh. Vào thẻ "Lớp & mã HS" để thêm.'));
  const sub = T.fbTab = T.fbTab || 'inbox';
  const n = unheardCount(T);
  const nav = h('div', { class: 'filters' },
    h('button', { class: sub === 'inbox' ? 'on primary' : '', onclick: () => { T.fbTab = 'inbox'; tabFeedback(ctx); } }, `🎧 Tin nhắn${n ? ` (${n} mới)` : ''}`),
    h('button', { class: sub === 'req' ? 'on primary' : '', onclick: () => { T.fbTab = 'req'; tabFeedback(ctx); } }, '📣 Yêu cầu ba mẹ xác nhận'));
  body(nav, sub === 'inbox' ? inbox(ctx) : requests(ctx));
}

// ---------- Tin nhắn ----------
function inbox(ctx) {
  const { T, panel } = ctx;
  const f = T.fbf = T.fbf || { student: '', unheard: false, kind: '' };
  const out = h('div', {});
  const list = () => {
    const rows = T.fb.msgs.filter(m => m.kind !== 'reply' && (!f.student || m.student_id === f.student) && (!f.unheard || !m.seen_at) && (!f.kind || m.kind === f.kind));
    out.replaceChildren(rows.length ? h('p', { class: 'hint' }, `${rows.length} tin nhắn`) : panel('Chưa có tin nhắn', 'Khi em hoặc ba mẹ bấm nút 💬 trên web và nói lời nhắn (hoặc xác nhận theo yêu cầu của thầy cô), tin sẽ hiện ở đây.'),
      ...rows.map(m => msgCard(ctx, m)));
  };
  const sel = h('select', { onchange: e => { f.student = e.target.value; list(); } }, h('option', { value: '' }, 'Tất cả học sinh'),
    ...ctx.T.students.map(s => h('option', { value: s.id, selected: f.student === s.id }, s.name)));
  const kind = h('select', { onchange: e => { f.kind = e.target.value; list(); } },
    ...[['', 'Mọi loại tin'], ['feedback', '💬 Lời nhắn'], ['confirm', '✅ Ba mẹ xác nhận']].map(([v, l]) => h('option', { value: v, selected: f.kind === v }, l)));
  const un = h('input', { type: 'checkbox', checked: f.unheard, onchange: e => { f.unheard = e.target.checked; list(); } });
  list();
  return h('div', {}, h('div', { class: 'filters' }, sel, kind, h('label', {}, un, ' Chỉ tin chưa nghe')), out);
}

function msgCard(ctx, m) {
  const { T, sname, audioBtn } = ctx;
  const req = m.request_id && T.fb.reqs.find(r => r.id === m.request_id);
  const replies = T.fb.msgs.filter(r => r.kind === 'reply' && r.reply_to === m.id).reverse();
  const seenBtn = m.seen_at ? null : h('button', { class: 'small', onclick: () => markSeen(ctx, m) }, '✓ Đã nghe');
  const play = audioBtn(m, '▶ Nghe');
  play.addEventListener('click', () => { if (!m.seen_at) markSeen(ctx, m, true); }, true);
  const replyBox = h('div', {});
  const card = h('div', { class: 'rec fb-tcard' + (m.seen_at ? '' : ' unseen') },
    h('div', { class: 'fb-msg-top' },
      h('b', {}, sname(m.student_id)), h('span', {}, ' · ' + (SENDER[m.sender] || m.sender) + (m.kind === 'confirm' ? ' xác nhận' : ' nhắn')),
      m.seen_at ? null : h('span', { class: 'tag-new' }, 'Mới'), h('span', { class: 'hint' }, fmtWhen(m.created_at))),
    m.kind === 'confirm' ? h('div', { class: 'hint' }, '📣 ' + (req ? req.message : 'Yêu cầu đã xóa')) : null,
    h('div', { class: 'row' }, play, seenBtn),
    m.transcript ? h('p', { class: 'fb-tx' }, 'Máy chép lại: “' + m.transcript + '”') : h('p', { class: 'hint' }, 'Máy chưa chép lại được lời nói, thầy cô bấm nghe nhé.'),
    ...replies.map(r => h('div', { class: 'fb-reply' }, h('span', {}, '👩‍🏫 Thầy cô trả lời · ' + fmtWhen(r.created_at)), audioBtn(r, '▶ Nghe'))),
    replyBox);
  const openReply = () => {
    let take = null;
    const send = h('button', { class: 'primary', disabled: true }, '📨 Gửi trả lời');
    const rec = voiceRecorder({ lang: 'vi-VN', maxMs: 90000, onChange: t => { take = t; send.disabled = !t; } });
    send.addEventListener('click', async () => {
      send.disabled = true; send.textContent = 'Đang gửi...';
      try {
        const st = T.students.find(s => s.id === m.student_id) || { id: m.student_id, grade: null };
        const r = await backend.sendReply(st, m.id, take.blob, take.durationMs);
        T.fb.msgs.unshift(r);
        if (!m.seen_at) await markSeen(ctx, m, true);
        toast('Đã gửi trả lời. Em sẽ thấy khi mở web.', 3500);
        ctx.redraw();
      } catch (e) { toast('Chưa gửi được: ' + e.message, 6000); send.disabled = false; send.textContent = '📨 Gửi lại'; }
    });
    replyBox.replaceChildren(h('div', { class: 'fb-reply-box' }, h('div', { class: 'hint' }, 'Bấm micro và nói lời trả lời (tối đa 1 phút 30 giây). Em và ba mẹ sẽ nghe trên web.'), rec.el,
      h('div', { class: 'row' }, send, h('button', { class: 'small', onclick: () => { rec.stop(); replyBox.replaceChildren(btn); } }, 'Hủy'))));
  };
  const btn = h('button', { class: 'small', onclick: openReply }, '🎤 Trả lời bằng giọng nói');
  replyBox.append(btn);
  return card;
}
async function markSeen(ctx, m, quiet) {
  try { await backend.markSeen([m.id]); m.seen_at = new Date().toISOString(); if (!quiet) ctx.redraw(); }
  catch (e) { toast('Lỗi: ' + e.message); }
}

// ---------- Yêu cầu xác nhận ----------
function requests(ctx) {
  const { T, panel } = ctx;
  const unitLabel = (g, u) => (g && u ? `Lớp ${g} Unit ${u}` : '');
  // form tạo yêu cầu
  const grades = [...new Set(T.students.map(s => s.grade).filter(Boolean))];
  const gSel = h('select', {}, h('option', { value: '' }, '(không gắn bài)'), ...GRADES.map(g => h('option', { value: g.grade, selected: grades.length === 1 && grades[0] === g.grade }, 'Lớp ' + g.grade)));
  const uSel = h('select', {});
  const fillUnits = () => {
    const g = GRADES.find(x => x.grade === +gSel.value);
    uSel.replaceChildren(h('option', { value: '' }, '(chọn unit)'), ...(g ? g.units.map(u => h('option', { value: u.u }, `Unit ${u.u}: ${u.t}`)) : []));
    uSel.disabled = !g;
  };
  gSel.addEventListener('change', fillUnits); fillUnits();
  const msg = h('textarea', { rows: 2, maxlength: 500, placeholder: 'Ví dụ: Ba mẹ xác nhận con đã học xong Unit 11 trên web.' });
  const presets = h('div', { class: 'row wrap' }, ...PRESETS.map(p => h('button', { class: 'small chip', onclick: () => {
    const lab = unitLabel(+gSel.value, +uSel.value);
    msg.value = p.replace(' {unit}', lab ? ' ' + lab : ' bài thầy cô giao').replace('cuối bài thầy cô giao', 'cuối unit');
  } }, p.replace('{unit}', 'Unit …'))));
  const due = h('input', { type: 'date' });
  let target = 'all';
  const picks = h('div', { class: 'fb-picks', hidden: true }, ...T.students.map(s => h('label', {}, h('input', { type: 'checkbox', value: s.id }), ' ' + s.name)));
  const tgt = h('div', { class: 'row' }, ...[['all', 'Cả lớp'], ['some', 'Chọn học sinh']].map(([v, l]) => h('label', {}, h('input', { type: 'radio', name: 'fbt', value: v, checked: v === 'all', onchange: () => { target = v; picks.hidden = v !== 'some'; } }), ' ' + l)));
  const create = h('button', { class: 'primary', onclick: async () => {
    const text = msg.value.trim();
    if (!text) return toast('Thầy cô nhập nội dung yêu cầu nhé.');
    const ids = target === 'some' ? [...picks.querySelectorAll('input:checked')].map(x => x.value) : null;
    if (ids && !ids.length) return toast('Chọn ít nhất một học sinh.');
    create.disabled = true;
    try {
      const r = await backend.createRequest({ class_id: T.classId, student_ids: ids, message: text, grade: +gSel.value || null, unit: +uSel.value || null, due_date: due.value || null });
      T.fb.reqs.unshift(r); toast('Đã gửi yêu cầu. Ba mẹ sẽ thấy thông báo khi mở web của con.', 4000); ctx.redraw();
    } catch (e) { toast('Lỗi: ' + e.message, 5000); create.disabled = false; }
  } }, '📣 Gửi yêu cầu');
  const form = panel('Tạo yêu cầu mới', 'Ba mẹ sẽ thấy thông báo trên web của con và bấm nút micro để xác nhận bằng giọng nói.',
    h('div', { class: 'fb-form' },
      h('label', {}, 'Gắn với bài (không bắt buộc): '), h('div', { class: 'row' }, gSel, uSel),
      h('label', {}, 'Nội dung yêu cầu (chọn mẫu hoặc tự viết):'), presets, msg,
      h('div', { class: 'row' }, h('label', {}, 'Hạn (không bắt buộc): ', due)),
      h('label', {}, 'Gửi cho:'), tgt, picks, create));

  const cards = T.fb.reqs.map(r => reqCard(ctx, r));
  return h('div', {}, form, cards.length ? h('h3', {}, 'Các yêu cầu đã gửi') : null, ...cards);
}

function reqCard(ctx, r) {
  const { T, sname, audioBtn } = ctx;
  const who = r.student_ids ? T.students.filter(s => r.student_ids.includes(s.id)) : T.students;
  const conf = T.fb.msgs.filter(m => m.kind === 'confirm' && m.request_id === r.id);
  const done = who.filter(s => conf.some(m => m.student_id === s.id));
  const w = who.length ? Math.round((done.length / who.length) * 100) : 0;
  return h('div', { class: 'panel fb-reqcard' + (r.closed ? ' closed' : '') },
    h('div', { class: 'fb-msg-top' }, h('b', {}, r.message), r.closed ? h('span', { class: 'tag-closed' }, 'Đã đóng') : null),
    h('div', { class: 'hint' }, [r.grade && r.unit ? `Lớp ${r.grade} · Unit ${r.unit}` : null, 'Gửi ' + fmtWhen(r.created_at), r.due_date ? 'Hạn ' + fmtDate(r.due_date) : null, r.student_ids ? `${who.length} em được chọn` : 'Cả lớp'].filter(Boolean).join(' · ')),
    h('div', { class: 'meter' }, h('div', { class: 'meter-bar' }, h('div', { style: `width:${w}%` })), h('span', {}, `${done.length}/${who.length} đã xác nhận`)),
    h('details', {}, h('summary', {}, 'Xem từng em'),
      h('table', { class: 'tbl' }, ...who.map(s => {
        const c = conf.filter(m => m.student_id === s.id)[0];
        return h('tr', {}, h('td', {}, c ? '✅' : '⏳'), h('td', {}, s.name),
          h('td', {}, c ? fmtWhen(c.created_at) : h('span', { class: 'hint' }, 'chưa xác nhận')),
          h('td', {}, c ? audioBtn(c, '▶ Nghe') : null),
          h('td', { class: 'hint' }, c && c.transcript ? '“' + c.transcript + '”' : ''));
      }))),
    h('div', { class: 'row' },
      h('button', { class: 'small', onclick: async () => { try { await backend.updateRequest(r.id, { closed: !r.closed }); r.closed = !r.closed; ctx.redraw(); } catch (e) { toast('Lỗi: ' + e.message); } } },
        r.closed ? '↺ Mở lại' : '🔒 Đóng yêu cầu (ba mẹ không thấy nữa)'),
      h('button', { class: 'small danger', onclick: async () => {
        if (!confirm('Xóa yêu cầu này? Ghi âm xác nhận của ba mẹ vẫn được giữ trong mục Tin nhắn.')) return;
        try { await backend.deleteRequest(r.id); T.fb.reqs = T.fb.reqs.filter(x => x.id !== r.id); ctx.redraw(); } catch (e) { toast('Lỗi: ' + e.message); }
      } }, '🗑️ Xóa')));
}

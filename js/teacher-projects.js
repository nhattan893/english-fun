// BẢNG GIÁO VIÊN — thẻ "Dự án": xem poster, câu em viết, video / bài nói; chấm theo tiêu chí (1-3 sao) và gửi lời khen.
// Em sẽ thấy số sao và lời khen khi mở lại dự án.
import { backend } from './backend.js';
import { h, toast } from './ui.js';
import { getProject, rubricOf, PRAISE } from '../content/projects.js';
import { mediaUrl } from './project.js';
import { driveOn, driveView, fmtMB } from './media.js';

// ctx: { T, body, panel, sname, openStudent, audioBtn }
export function tabProjects(ctx) {
  const { T, body, panel } = ctx;
  const all = (T.attempts || []).filter(a => a.activity === 'project');
  const f = T.pf = T.pf || { student: '', pending: false };
  const out = h('div', {});
  const list = () => {
    const rows = all.filter(a => (!f.student || a.student_id === f.student) && (!f.pending || a.teacher_score == null));
    out.replaceChildren(h('p', { class: 'hint' }, `${rows.length} bài dự án`), ...rows.map(a => projCard(ctx, a)));
  };
  const sel = h('select', { onchange: e => { f.student = e.target.value; list(); } }, h('option', { value: '' }, 'Tất cả học sinh'),
    ...T.students.map(s => h('option', { value: s.id, selected: f.student === s.id }, s.name)));
  const pend = h('input', { type: 'checkbox', checked: f.pending, onchange: e => { f.pending = e.target.checked; list(); } });
  body(
    driveOn || backend.mode === 'demo' ? null : h('div', { class: 'warnbox' }, '⚠️ Chưa bật lưu sang Google Drive: học sinh chỉ gửi được ảnh nhỏ và ghi âm, chưa quay video được. Xem hướng dẫn trong file ', h('b', {}, 'google-drive/HUONG-DAN.md'), '.'),
    all.length ? null : panel('Chưa có bài dự án', 'Khi học sinh nộp dự án cuối unit (hiện có mẫu ở Lớp 3 Unit 11), bài sẽ hiện ở đây để thầy cô xem và gửi lời khen.'),
    h('div', { class: 'filters' }, sel, h('label', {}, pend, ' Chỉ bài chưa chấm')), out);
  list();
}

function projCard(ctx, a) {
  const { sname, openStudent, audioBtn } = ctx;
  const p = getProject(a.grade, a.unit) || { title: a.prompt || 'Dự án' };
  const al = a.alternatives || {};
  const rv = al.review || {};
  const crit = rubricOf(a.grade, p);
  const marks = { ...(rv.rubric || {}) };
  const media = h('div', { class: 'pmedia' });

  // ảnh
  const imgSrc = al.thumb || (al.photo && al.photo.where === 'inline' ? al.photo.data : null);
  const img = imgSrc ? h('img', { class: 'pthumb', src: imgSrc, alt: 'Ảnh poster', title: 'Bấm để xem ảnh lớn' }) : h('div', { class: 'pthumb empty' }, '🖼️');
  if (al.photo) img.addEventListener('click', async () => {
    try { const u = await mediaUrl(al.photo); if (u) img.src = u; img.classList.add('big'); }
    catch (e) { toast('Không mở được ảnh: ' + e.message, 5000); }
  });
  // video / bài nói
  if (al.video) {
    media.append(h('button', { class: 'small primary', onclick: async e => {
      const b = e.currentTarget; b.disabled = true; b.textContent = 'Đang tải video...';
      try { const u = await mediaUrl(al.video); const v = h('video', { controls: true, playsinline: true, src: u, class: 'pvideo' }); media.replaceChildren(v); v.play().catch(() => {}); }
      catch (err) { b.disabled = false; b.textContent = '▶ Xem video'; toast('Không mở được video: ' + err.message, 6000); }
    } }, `▶ Xem video${al.video.size ? ' (' + fmtMB(al.video.size) + ')' : ''}`),
    al.video.where === 'drive' ? h('a', { class: 'small', href: driveView(al.video.id), target: '_blank', rel: 'noopener' }, 'Mở trong Google Drive') : null);
  } else if (a.audio_path) media.append(audioBtn(a, '▶ Nghe bài nói'));
  else media.append(h('span', { class: 'hint' }, 'Em chưa gửi bài nói.'));

  const starRow = ([key, label]) => {
    const btns = [1, 2, 3].map(n => h('button', { class: 'star' + ((marks[key] || 0) >= n ? ' on' : ''), title: n + ' sao', onclick: () => {
      marks[key] = n; btns.forEach((b, i) => b.classList.toggle('on', i < n));
    } }, '★'));
    return h('div', { class: 'crit' }, h('span', {}, label), h('span', { class: 'stars-in' }, ...btns));
  };
  const praise = h('select', {}, h('option', { value: '' }, '— Chọn lời khen —'), ...PRAISE.map(t => h('option', { value: t, selected: rv.praise === t }, t)));
  if (rv.praise && !PRAISE.includes(rv.praise)) praise.append(h('option', { value: rv.praise, selected: true }, rv.praise));
  const comment = h('textarea', { rows: 2, placeholder: 'Lời nhắn thêm cho em (không bắt buộc), ví dụ: Em nói to và rõ lắm! Lần sau em kể thêm về em gái nhé.' });
  comment.value = rv.comment || '';
  const status = h('span', { class: 'hint' }, a.teacher_score != null ? '✓ Đã gửi nhận xét' : '');
  const save = h('button', { class: 'primary', onclick: async () => {
    if (crit.some(([k]) => !marks[k])) return toast('Thầy cô chấm đủ các tiêu chí nhé.');
    const avg = crit.reduce((s, [k]) => s + marks[k], 0) / crit.length;
    const score = Math.round((avg / 3) * 100) / 100;
    const review = { rubric: { ...marks }, praise: praise.value, comment: comment.value.trim(), at: new Date().toISOString() };
    const alt = { ...al, review };
    const note = [praise.value, comment.value.trim()].filter(Boolean).join(' — ');
    try {
      await backend.setProjectReview(a.id, alt, score, note);
      a.alternatives = alt; a.teacher_score = score; a.teacher_note = note;
      status.textContent = '✓ Đã gửi nhận xét cho em'; toast('Đã gửi lời khen cho ' + sname(a.student_id));
    } catch (e) { toast('Chưa lưu được: ' + e.message, 5000); }
  } }, a.teacher_score != null ? 'Cập nhật nhận xét' : 'Gửi nhận xét cho em');

  return h('div', { class: 'rec proj-rec' },
    h('div', { class: 'rec-head' }, h('a', { class: 'lnk', onclick: () => openStudent(a.student_id) }, h('b', {}, sname(a.student_id))),
      ` · Lớp ${a.grade} U${a.unit} · ${p.title}`, h('span', { class: 'time' }, new Date(a.created_at).toLocaleString('vi-VN'))),
    h('div', { class: 'proj-body' },
      h('div', {}, img),
      h('div', {},
        h('div', { class: 'hint' }, 'Em viết' + (al.sentences ? ` (${al.sentences} câu)` : '') + ':'),
        h('div', { class: 'pwritten' }, a.transcript || '(em không viết)'),
        media,
        a.duration_ms ? h('div', { class: 'hint' }, `Bài nói dài ${Math.round(a.duration_ms / 1000)} giây`) : null)),
    h('div', { class: 'rubric' }, h('b', {}, 'Chấm theo tiêu chí'), ...crit.map(starRow)),
    h('div', { class: 'trow' }, praise), comment,
    h('div', { class: 'trow' }, save, status));
}

// Dòng cho file Excel
export function projectSheet(attempts, sname, code) {
  const rows = attempts.filter(a => a.activity === 'project').slice().reverse();
  return rows.map(a => {
    const al = a.alternatives || {}; const rv = al.review || {}; const p = getProject(a.grade, a.unit) || {};
    const crit = rubricOf(a.grade, p);
    return {
      'Thời điểm nộp': new Date(a.created_at).toLocaleString('vi-VN'), 'Họ tên': sname(a.student_id), 'Mã': code(a.student_id),
      'Lớp': a.grade, 'Unit': a.unit, 'Dự án': p.title || a.prompt || '', 'Số câu viết': al.sentences ?? '', 'Câu em viết': a.transcript || '',
      'Có ảnh': al.photo ? 'có' : '', 'Bài nói': al.video ? 'video' : a.audio_path ? 'ghi âm' : '', 'Độ dài (giây)': a.duration_ms ? Math.round(a.duration_ms / 1000) : '',
      ...Object.fromEntries(crit.map(([k, l]) => [l + ' (1-3)', (rv.rubric || {})[k] ?? ''])),
      'Điểm GV (%)': a.teacher_score == null ? '' : Math.round(a.teacher_score * 100), 'Lời khen': rv.praise || '', 'Lời nhắn': rv.comment || '',
      'Link video Drive': al.video && al.video.where === 'drive' ? driveView(al.video.id) : '',
    };
  });
}

import { GRADES } from '../content/units.js';
import { backend, summarize } from './backend.js';
import { h, mount, starsEl, toast, esc } from './ui.js';
import { stars } from './scorer.js';

const ACT_NAMES = { words: 'Từ mới', choose: 'Nghe chọn hình', repeat: 'Nhắc lại', answer: 'Trả lời' };
const T = { tab: 'students', classId: null, classes: [], students: [], attempts: null, f: { student: '', grade: '', unit: '', act: '', pending: false } };

function bar() {
  const t = backend.teacher();
  return h('header', { class: 'top teacher' }, h('a', { class: 'back', href: '#/' }, '←'), h('div', { class: 'title' }, 'Bảng giáo viên'),
    t ? h('button', { class: 'who', onclick: async () => { await backend.teacherLogout(); renderTeacher(); } }, 'Đăng xuất') : null);
}

export async function renderTeacher() {
  if (!backend.teacher()) return renderTeacherLogin();
  try {
    T.classes = await backend.listClasses();
    if (!T.classId && T.classes.length) T.classId = T.classes[0].id;
    T.students = T.classId ? await backend.listStudents(T.classId) : [];
    if (backend.mode === 'demo') T.students = T.students.concat((await backend.listStudents('demo')).filter(s => s.id === 'demo-student'));
    T.students = T.students.filter(s => s.active !== false);
  } catch (e) { toast('Lỗi tải dữ liệu: ' + e.message, 5000); }
  draw();
}

function renderTeacherLogin() {
  if (backend.mode === 'demo') {
    return mount(bar(), h('main', { class: 'center-page' }, h('div', { class: 'big-emoji' }, '👩‍🏫'),
      h('p', {}, 'Chế độ dùng thử: dữ liệu chỉ nằm trên máy này.'),
      h('button', { class: 'big primary', onclick: async () => { await backend.teacherLogin(); renderTeacher(); } }, 'Vào bảng giáo viên')));
  }
  const email = h('input', { type: 'email', placeholder: 'Email', autocomplete: 'username' });
  const pw = h('input', { type: 'password', placeholder: 'Mật khẩu', autocomplete: 'current-password' });
  const name = h('input', { placeholder: 'Họ tên giáo viên' });
  const invite = h('input', { placeholder: 'Mã mời giáo viên' });
  const msg = h('p', { class: 'err' });
  const signupBox = h('div', { class: 'signup', hidden: true }, name, invite,
    h('button', { class: 'big', onclick: async () => {
      msg.textContent = '';
      try { await backend.teacherSignup(email.value.trim(), pw.value, name.value.trim(), invite.value.trim()); renderTeacher(); }
      catch (e) { msg.textContent = e.message === 'confirm_email' ? 'Đã gửi email xác nhận. Hãy bấm đường link trong email (trong vài phút), rồi quay lại điền như trên và bấm "Tạo tài khoản giáo viên" lần nữa.' : /bad_invite/.test(e.message) ? 'Mã mời không đúng.' : e.message; }
    } }, 'Tạo tài khoản giáo viên'));
  mount(bar(), h('main', { class: 'form-page' }, h('h2', {}, 'Đăng nhập giáo viên'), email, pw,
    h('button', { class: 'big primary', onclick: async () => {
      msg.textContent = '';
      try { await backend.teacherLogin(email.value.trim(), pw.value); renderTeacher(); }
      catch (e) { msg.textContent = e.message === 'not_teacher' ? 'Tài khoản này chưa là giáo viên. Hãy dùng phần "Tài khoản mới" bên dưới.' : /Invalid login/i.test(e.message) ? 'Sai email hoặc mật khẩu.' : /not confirmed/i.test(e.message) ? 'Email chưa được xác nhận. Hãy bấm đường link trong email trước.' : e.message; }
    } }, 'Đăng nhập'), msg,
    h('button', { class: 'linklike', onclick: () => { signupBox.hidden = !signupBox.hidden; } }, 'Tài khoản mới?'), signupBox));
}

function draw() {
  const tabs = [['students', '👥 Lớp & học sinh'], ['progress', '📊 Tiến độ'], ['records', '🎧 Bài nói'], ['export', '⬇️ Xuất dữ liệu']];
  const classSel = h('select', { onchange: e => { T.classId = e.target.value; T.attempts = null; renderTeacher(); } },
    ...T.classes.map(c => h('option', { value: c.id, selected: c.id === T.classId }, c.name)));
  mount(bar(), h('main', { class: 'tmain' },
    backend.mode === 'demo' ? h('div', { class: 'demo' }, 'Chế độ dùng thử') : null,
    h('div', { class: 'trow' }, T.classes.length ? h('label', {}, 'Lớp: ', classSel) : h('span', {}, 'Chưa có lớp nào.'),
      h('button', { onclick: async () => { const n = prompt('Tên lớp mới (ví dụ: Lớp thử nghiệm 2026):'); if (n && n.trim()) { const c = await backend.createClass(n.trim()); T.classId = c.id; renderTeacher(); } } }, '+ Tạo lớp')),
    h('nav', { class: 'ttabs' }, ...tabs.map(([k, l]) => h('button', { class: T.tab === k ? 'on' : '', onclick: () => { T.tab = k; draw(); } }, l))),
    h('section', { id: 'tbody' }, 'Đang tải...')));
  ({ students: tabStudents, progress: tabProgress, records: tabRecords, export: tabExport })[T.tab]();
}
const body = (...n) => document.getElementById('tbody').replaceChildren(...n);

async function attempts() {
  if (!T.attempts) T.attempts = await backend.listAttempts({ studentIds: T.students.map(s => s.id) });
  return T.attempts;
}
const sname = id => (T.students.find(s => s.id === id) || {}).name || '?';

// ----- Lớp & học sinh -----
function tabStudents() {
  if (!T.classId) return body(h('p', {}, 'Bấm "+ Tạo lớp" để bắt đầu.'));
  const ta = h('textarea', { rows: 5, placeholder: 'Mỗi dòng một tên học sinh\nNguyễn Văn An\nTrần Thị Bình' });
  body(
    h('table', { class: 'tbl' }, h('tr', {}, h('th', {}, '#'), h('th', {}, 'Học sinh'), h('th', {}, 'Mã đăng nhập'), h('th', {}, '')),
      ...T.students.map((s, i) => h('tr', {}, h('td', {}, i + 1), h('td', {}, s.name), h('td', { class: 'mono' }, s.code),
        h('td', {}, s.id === 'demo-student' ? '' : h('button', { class: 'small', onclick: async () => { if (confirm('Ẩn học sinh ' + s.name + '? (dữ liệu vẫn giữ)')) { await backend.removeStudent(s.id); renderTeacher(); } } }, 'Ẩn'))))),
    h('h3', {}, 'Thêm học sinh'), ta,
    h('div', { class: 'trow' },
      h('button', { class: 'primary', onclick: async () => {
        const names = ta.value.split('\n').map(x => x.trim()).filter(Boolean);
        if (!names.length) return;
        try { await backend.addStudents(T.classId, names); toast('Đã thêm ' + names.length + ' học sinh'); renderTeacher(); } catch (e) { toast(e.message, 5000); }
      } }, 'Thêm và tạo mã'),
      h('button', { onclick: printCards }, '🖨️ In thẻ mã cho học sinh')));
}

function printCards() {
  const url = location.origin + location.pathname;
  const w = window.open('', '_blank');
  w.document.write(`<html><head><meta charset="utf-8"><title>Thẻ đăng nhập</title><style>
    body{font-family:sans-serif} .c{display:inline-block;width:45%;margin:1%;padding:14px;border:2px dashed #999;border-radius:12px;box-sizing:border-box;vertical-align:top}
    .code{font-size:28px;font-weight:bold;letter-spacing:4px;font-family:monospace} p{margin:4px 0}</style></head><body>
    ${T.students.filter(s => s.id !== 'demo-student').map(s => `<div class="c"><p>🦉 <b>English Fun</b></p><p>Học sinh: <b>${esc(s.name)}</b></p>
    <p>Vào trang: ${esc(url)}</p><p>Mã của em: <span class="code">${esc(s.code)}</span></p></div>`).join('')}
    <script>print()<\/script></body></html>`);
  w.document.close();
}

// ----- Tiến độ -----
async function tabProgress() {
  const all = await attempts();
  const gsel = h('select', { onchange: () => draw2() }, ...GRADES.map(g => h('option', { value: g.grade }, 'Lớp ' + g.grade)));
  const wrap = h('div', { class: 'scroll' });
  const draw2 = () => {
    const g = GRADES.find(x => x.grade === +gsel.value);
    const rows = T.students.map(s => {
      const p = summarize(all.filter(a => a.student_id === s.id));
      return h('tr', {}, h('td', { class: 'sticky' }, s.name), ...g.units.map(u => {
        const k = p[`${g.grade}-${u.u}`];
        if (!k) return h('td', { class: 'empty' }, '·');
        const acts = Object.keys(k).length;
        const avg = Object.values(k).reduce((t, a) => { const v = Object.values(a.items); return t + v.reduce((x, y) => x + y, 0) / Math.max(v.length, 1); }, 0) / acts;
        return h('td', { class: 'cell s' + stars(avg), title: `${acts}/4 hoạt động`, onclick: () => { Object.assign(T.f, { student: s.id, grade: String(g.grade), unit: String(u.u) }); T.tab = 'records'; draw(); } }, `${acts}/4`);
      }));
    });
    wrap.replaceChildren(h('table', { class: 'tbl prog' }, h('tr', {}, h('th', { class: 'sticky' }, 'Học sinh'), ...g.units.map(u => h('th', { title: u.t }, 'U' + u.u))), ...rows));
  };
  body(h('div', { class: 'trow' }, gsel, h('span', { class: 'hint' }, 'Ô ghi số hoạt động đã làm trong unit (trên 4). Màu xanh đậm = làm tốt. Bấm vào ô để nghe bài nói.')), wrap);
  draw2();
}

// ----- Bài nói -----
async function tabRecords() {
  const all = await attempts();
  const f = T.f;
  const sel = (key, opts) => h('select', { onchange: e => { f[key] = e.target.value; list(); } }, ...opts.map(([v, l]) => h('option', { value: v, selected: String(f[key]) === String(v) }, l)));
  const pend = h('input', { type: 'checkbox', checked: f.pending, onchange: e => { f.pending = e.target.checked; list(); } });
  const out = h('div', {});
  const list = () => {
    const rows = all.filter(a => (!f.student || a.student_id === f.student) && (!f.grade || a.grade === +f.grade) && (!f.unit || a.unit === +f.unit)
      && (!f.act || a.activity === f.act) && (!f.pending || (a.teacher_score == null && a.activity !== 'choose')));
    out.replaceChildren(h('p', { class: 'hint' }, `${rows.length} lượt`), ...rows.slice(0, 200).map(card));
  };
  body(h('div', { class: 'filters' },
    sel('student', [['', 'Tất cả học sinh'], ...T.students.map(s => [s.id, s.name])]),
    sel('grade', [['', 'Mọi lớp'], ['3', 'Lớp 3'], ['4', 'Lớp 4']]),
    sel('unit', [['', 'Mọi unit'], ...Array.from({ length: 20 }, (_, i) => [String(i + 1), 'Unit ' + (i + 1)])]),
    sel('act', [['', 'Mọi hoạt động'], ...Object.entries(ACT_NAMES)]),
    h('label', {}, pend, ' Chỉ bài chưa chấm')), out);
  list();
}

function pct(x) { return x == null ? '—' : Math.round(x * 100) + '%'; }
function card(a) {
  const audio = h('div', { class: 'audio' });
  if (a.audio_path) audio.append(h('button', { class: 'small', onclick: async () => {
    const url = await backend.audioUrl(a.audio_path);
    if (!url) return toast('Không mở được ghi âm');
    const el = h('audio', { controls: true, src: url }); audio.replaceChildren(el); el.play();
  } }, '▶ Nghe bài nói'));
  const scoreBtns = h('div', { class: 'score-btns' }, ...[[0, '✗ 0'], [0.5, '½'], [1, '✓ 1']].map(([v, l]) =>
    h('button', { class: 'small' + (a.teacher_score === v ? ' on' : ''), onclick: async e => {
      try { await backend.setTeacherScore(a.id, v); a.teacher_score = v; [...e.target.parentNode.children].forEach(b => b.classList.remove('on')); e.target.classList.add('on'); }
      catch (err) { toast(err.message); }
    } }, l)));
  const d = new Date(a.created_at);
  return h('div', { class: 'rec' },
    h('div', { class: 'rec-head' }, h('b', {}, sname(a.student_id)), ` · Lớp ${a.grade} U${a.unit} · ${ACT_NAMES[a.activity] || a.activity}`,
      h('span', { class: 'time' }, d.toLocaleString('vi-VN'))),
    h('div', {}, 'Đề: ', h('i', {}, a.prompt || '')),
    a.activity !== 'choose' ? h('div', {}, 'Máy nghe: ', h('b', {}, a.transcript || '(không nghe được)'), a.engine && a.engine !== 'none' ? h('span', { class: 'hint' }, ' [' + a.engine + ']') : null) : h('div', {}, 'Đã chọn: ', h('b', {}, a.transcript)),
    h('div', {}, 'Máy chấm: ', h('b', {}, pct(a.auto_score)), a.activity === 'answer' ? ` · Gợi ý dùng: mức ${a.support_level}` : ''),
    audio, a.activity !== 'choose' ? h('div', { class: 'trow' }, 'Giáo viên chấm: ', scoreBtns) : null);
}

// ----- Xuất dữ liệu -----
async function tabExport() {
  const all = await attempts();
  body(h('p', {}, `Có ${all.length} lượt làm bài của lớp này. File CSV mở được bằng Excel, dùng để phân tích cho nghiên cứu (so sánh máy chấm và giáo viên chấm).`),
    h('button', { class: 'primary', onclick: () => {
      const cols = ['created_at', 'student', 'grade', 'unit', 'activity', 'item_index', 'prompt', 'expected', 'transcript', 'engine', 'auto_score', 'teacher_score', 'support_level', 'duration_ms', 'device', 'audio_path'];
      const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
      const csv = '﻿' + cols.join(',') + '\n' + all.map(a => cols.map(c => q(c === 'student' ? sname(a.student_id) : a[c])).join(',')).join('\n');
      const link = h('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: 'du-lieu-bai-noi.csv' }); link.click();
    } }, '⬇️ Tải file CSV'));
}

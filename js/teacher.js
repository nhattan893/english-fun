// BẢNG GIÁO VIÊN — báo cáo hai tầng:
//   Tầng 1 "Tổng quan lớp": xem nhanh trong 30 giây (ai cần giúp, lớp yếu ở đâu)
//   Tầng 2 "Hồ sơ học sinh": chi tiết từng em (kỹ năng, tiến bộ, ghi âm, ghi chú)
import { GRADES } from '../content/units.js';
import { backend } from './backend.js';
import { h, mount, toast, esc } from './ui.js';
import { radar, lineChart, barChart, COLORS, enableTips } from './charts.js';
import { makeXlsx } from './xlsx.js';
import {
  analyzeClass, suggestions, SKILLS, LEVELS, GROUPS, ACT_NAMES, CLICK_ACTS, noAudio, needsTeacher, needsReading, isWritten, submitted, PASS, levelOf, scoreOf, itemText,
  pct, fmtDays, fmtMin, dayKey, EXAMS, EXAM_GRADES,
} from './analytics.js';
import { isExamUnit, examLabel, examOfUnit } from '../content/exams.js';
import { tabProjects, projectSheet } from './teacher-projects.js';
import { answerKey } from './answer-key.js';
import { storagePanel } from './teacher-storage.js';
import { tabFeedback, loadFeedback, unheardCount } from './teacher-feedback.js';
import { heroBand, signals, todoPanel, weekPanel } from './teacher-home.js';
import { loadTeachers, teachersLine, teachersPanel, scorerTag, noClassBox } from './teacher-team.js';
import { loadRedemptions, tabStars, studentStarsPanel } from './teacher-stars.js';
import { loadStudyTime, classLimitPanel, studentLimitCell, classTimePanel, studentTimePanel, timeSheet } from './teacher-time.js';

const T = {
  tab: 'overview', names: {}, team: [], teamOk: true, classId: null, classes: [], students: [], hidden: [], attempts: null, notes: [], notesOk: true, redeem: [], redeemOk: true, cls: null,
  sid: null, grade: 3, sort: { key: 'name', dir: 1 },
  f: { student: '', grade: '', unit: '', act: '', pending: false, review: false, reading: false, sub: false },
};

function bar() {
  const t = backend.teacher();
  return h('header', { class: 'top teacher' }, h('a', { class: 'back', href: '#/' }, '←'), h('div', { class: 'title' }, 'Bảng giáo viên'),
    t && backend.isAdmin() ? h('span', { class: 'admin-badge', title: 'Tài khoản quản trị: thấy mọi lớp, tạo lớp, gán giáo viên' }, '⭐ Quản trị') : null,
    t ? h('button', { class: 'who', onclick: async () => { await backend.teacherLogout(); renderTeacher(); } }, 'Đăng xuất') : null);
}

export async function renderTeacher() {
  if (!backend.teacher()) return renderTeacherLogin();
  mount(bar(), h('main', { class: 'tmain' }, h('p', {}, 'Đang tải dữ liệu lớp...')));
  try {
    await backend.refreshTeacher();
    T.classes = await backend.listClasses();
    if (!T.classId && T.classes.length) T.classId = T.classes[0].id;
    T.students = T.classId ? await backend.listStudents(T.classId) : [];
    if (backend.mode === 'demo') T.students = T.students.concat((await backend.listStudents('demo')).filter(s => s.id === 'demo-student'));
    T.hidden = T.students.filter(s => s.active === false);
    T.students = T.students.filter(s => s.active !== false);
    const gs = [...new Set(T.students.map(s => s.grade).filter(Boolean))];
    if (gs.length === 1) T.grade = gs[0];
    await loadData();
  } catch (e) { toast('Lỗi tải dữ liệu: ' + e.message, 5000); T.attempts = T.attempts || []; }
  draw();
}

async function loadData() {
  const ids = T.students.map(s => s.id);
  T.attempts = ids.length ? await backend.listAttempts({ studentIds: ids }) : [];
  try { T.notes = ids.length ? await backend.listNotes(ids) : []; T.notesOk = true; }
  catch (e) { T.notes = []; T.notesOk = e.message !== 'need_sql'; if (T.notesOk) console.warn(e); }
  await loadFeedback(T);
  await loadStudyTime(T);
  await loadTeachers(T);
  await loadRedemptions(T);
  T.cls = analyzeClass(T.students, T.attempts);
  if (!T.sid || !T.students.some(s => s.id === T.sid)) T.sid = T.students[0] ? T.students[0].id : null;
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

const TABS = [['overview', '📊 Tổng quan lớp'], ['student', '👤 Hồ sơ học sinh'], ['records', '🎧 Chấm bài nói, viết'], ['projects', '🎨 Dự án'], ['feedback', '📣 Phụ huynh'], ['stars', '⭐ Đổi sao'], ['students', '👥 Lớp & mã HS'], ['export', '⬇️ Xuất & dọn dữ liệu']];
function draw() {
  const classSel = h('select', { onchange: e => { T.classId = e.target.value; T.attempts = null; T.sid = null; renderTeacher(); } },
    ...T.classes.map(c => h('option', { value: c.id, selected: c.id === T.classId }, c.name)));
  mount(bar(), h('main', { class: 'tmain tab-' + T.tab },
    backend.mode === 'demo' ? h('div', { class: 'demo' }, 'Chế độ dùng thử') : null,
    h('div', { class: 'trow' }, T.classes.length ? h('label', {}, 'Lớp: ', classSel) : h('span', {}, 'Chưa có lớp nào.'),
      !backend.isAdmin() ? null : h('button', { onclick: async () => { const n = prompt('Tên lớp mới (ví dụ: Lớp thử nghiệm 2026):'); if (n && n.trim()) { const c = await backend.createClass(n.trim()); T.classId = c.id; renderTeacher(); } } }, '+ Tạo lớp'),
      h('button', { class: 'small', title: 'Tải lại số liệu mới nhất', onclick: () => renderTeacher() }, '↻ Cập nhật')),
    teachersLine(T, () => go('students')),
    !T.classes.length && !backend.isAdmin() ? noClassBox() : null,
    h('nav', { class: 'ttabs' }, ...TABS.map(([k, l]) => { const nb = tabBadge(k); return h('button', { class: 'ft ft-' + k + (T.tab === k ? ' on' : ''), 'data-tab': k, onclick: () => go(k) }, l, nb ? h('span', { class: 'tab-badge' }, nb) : null); })),
    h('section', { id: 'tbody' })));
  ({ overview: tabOverview, student: tabStudent, students: tabStudents, records: tabRecords, projects: () => tabProjects({ T, body, panel, sname, openStudent, audioBtn }), feedback: () => tabFeedback({ T, body, panel, sname, audioBtn, redraw: draw }), stars: () => tabStars({ T, body, panel, openStudent, redraw: draw }), export: tabExport })[T.tab]();
}
// Số nhỏ trên thẻ: việc đang chờ thầy cô
function tabBadge(k) {
  if (k === 'feedback') return unheardCount(T);
  if (k === 'records' && T.cls) return T.cls.pending;
  if (k === 'projects' && T.cls) return T.cls.projectsPending;
  return 0;
}
function go(tab, patch) { if (patch) Object.assign(T, patch); T.tab = tab; draw(); window.scrollTo(0, 0); }
const openStudent = id => go('student', { sid: id });
const openRecords = f => { T.f = { student: '', grade: '', unit: '', act: '', pending: false, review: false, reading: false, sub: false, ...f }; go('records'); };
const body = (...n) => document.getElementById('tbody').replaceChildren(...n.filter(x => x != null));
const sname = id => (T.students.find(s => s.id === id) || {}).name || '?';
const rowOf = id => T.cls.rows.find(x => x.student.id === id);

// ---------- mảnh giao diện dùng chung ----------
const tile = (label, value, sub, tone) => h('div', { class: 'kpi' + (tone ? ' ' + tone : '') }, h('div', { class: 'kpi-l' }, label), h('div', { class: 'kpi-v' }, value), sub ? h('div', { class: 'kpi-s' }, sub) : null);
const panel = (title, help, ...kids) => h('div', { class: 'panel' }, h('h3', {}, title), help ? h('p', { class: 'hint' }, help) : null, ...kids);
const levelChip = lv => (lv ? h('span', { class: 'lv lv-' + lv }, LEVELS[lv].icon + ' ' + LEVELS[lv].name) : h('span', { class: 'lv lv-none' }, 'Chưa học'));
const groupBadge = g => h('span', { class: 'grp grp-' + g }, GROUPS[g].icon + ' ' + GROUPS[g].name);
function meter(v, label) {
  const w = Math.round((v || 0) * 100);
  return h('div', { class: 'meter', 'data-tip': label || '' }, h('div', { class: 'meter-bar' }, h('div', { style: `width:${w}%` })), h('span', {}, label ?? pct(v)));
}
function needSqlBox() {
  return h('div', { class: 'warnbox' }, '⚠️ Phần ghi chú giáo viên cần cập nhật cơ sở dữ liệu một lần. Hãy mở Supabase > SQL Editor, dán nội dung file ',
    h('b', {}, 'supabase/update-2026-12-bao-cao.sql'), ' rồi bấm Run.');
}

// =================================================================
// TẦNG 1: TỔNG QUAN LỚP
// =================================================================
function tabOverview() {
  const C = T.cls;
  if (!T.students.length) return body(h('p', {}, 'Lớp chưa có học sinh. Vào thẻ "Lớp & mã HS" để thêm.'));
  const n = T.students.length;
  const ctx = { T, openRecords, openStudent, go };

  const kpis = h('div', { class: 'kpis kpis-sm' },
    tile('Học trong 7 ngày qua', `${C.active7}/${n}`, 'học sinh', C.active7 < n * 0.6 ? 'bad' : 'good'),
    tile('Số buổi học / tuần', C.sessionsPerWeek == null ? '—' : C.sessionsPerWeek.toFixed(1), 'trung bình mỗi em'),
    tile('Thời gian học', fmtMin(C.minutes), 'trung bình mỗi em (ước tính)'),
    tile('Mức nắm vững', pct(C.mastery), 'trung bình cả lớp', { good: 'good', mid: 'warn', low: 'bad' }[levelOf(C.mastery)] || ''));

  // Nhóm can thiệp
  const groups = h('div', { class: 'groups' }, ...Object.keys(GROUPS).map(g => {
    const mem = C.rows.filter(x => x.group === g);
    return h('div', { class: 'gcol grp-bg-' + g }, h('div', { class: 'gtitle' }, GROUPS[g].icon + ' ' + GROUPS[g].name, h('span', { class: 'gcount' }, mem.length)), h('div', { class: 'hint' }, GROUPS[g].desc),
      h('div', { class: 'gchips' }, ...mem.map(x => h('button', { class: 'gchip', onclick: () => openStudent(x.student.id) }, h('b', {}, x.student.name), x.why.length ? h('span', {}, x.why.join(' · ')) : null))),
      mem.length ? null : h('div', { class: 'hint' }, '(không có)'));
  }));

  body(
    heroBand(ctx),
    signals(ctx),
    h('div', { class: 'two two-top' }, todoPanel(ctx), weekPanel(ctx)),
    sectionHead('👥', 'Học sinh', 'Ai cần giúp, ai đang vững'),
    panel('Nhóm học sinh và gợi ý can thiệp', 'Máy tự xếp nhóm theo mức độ tham gia và mức nắm vững. Bấm tên một em để xem hồ sơ và gợi ý cụ thể.', groups),
    panel('Tiến độ và mức độ tham gia', 'Bấm tiêu đề cột để sắp xếp. Bấm tên em để xem hồ sơ.', progressTable()),
    sectionHead('📈', 'Kết quả học tập', 'Lớp mạnh ở đâu, yếu ở đâu'),
    kpis,
    heatmapPanel(),
    h('div', { class: 'two' },
      panel('Kỹ năng của cả lớp', 'Điểm trung bình theo kỹ năng. Kỹ năng nào thấp nhất nên được ưu tiên trên lớp.',
        radar(SKILLS.map(s => ({ label: s.name })), [{ name: 'Trung bình lớp', color: COLORS.me, values: SKILLS.map(s => C.skills[s.key]) }])),
      panel('Tiến bộ của cả lớp theo tuần', 'Điểm nói trung bình mỗi tuần (từ mới, nhắc lại câu, trả lời câu hỏi).',
        lineChart([{ name: 'Trung bình lớp', color: COLORS.me, points: C.weekly.map(w => ({ x: w.week, y: w.score, label: 'Tuần ' + fmtDate(w.week) })) }]))),
    panel('Câu và từ cả lớp hay sai nhất', 'Sắp xếp theo tỉ lệ đúng ngay lần đầu, thấp nhất ở trên. Đây là những chỗ nên dạy lại trên lớp.', hardTable()),
    examPanel(),
    sectionHead('⏱️', 'Thời gian học', 'Các em học đều đến đâu'),
    h('div', { class: 'two' },
      panel('Số học sinh học mỗi ngày', '14 ngày gần nhất.',
        barChart(C.daily.map(d => ({ v: d.students, label: d.day.slice(8) + '/' + +d.day.slice(5, 7), tip: `${d.day.slice(8)}/${d.day.slice(5, 7)}: ${d.students} học sinh` })), { max: n })),
      groupsMini()),
    classTimePanel({ T, panel, sname, openStudent }),
  );
}
const sectionHead = (icon, title, sub) => h('div', { class: 'sec-head' }, h('span', { class: 'sec-ico' }, icon), h('h2', {}, title), sub ? h('span', { class: 'sec-sub' }, sub) : null);
// Tóm tắt nhóm bằng thanh màu (cạnh biểu đồ ngày)
function groupsMini() {
  const C = T.cls, n = Math.max(1, C.rows.length);
  return panel('Lớp chia theo nhóm', 'Số em trong mỗi nhóm.', h('div', { class: 'gmini' }, ...Object.keys(GROUPS).map(g => {
    const k = C.rows.filter(x => x.group === g).length;
    return h('div', { class: 'gmini-row' }, h('span', { class: 'gmini-l' }, GROUPS[g].icon + ' ' + GROUPS[g].name), h('div', { class: 'gmini-bar grp-bar-' + g }, h('i', { style: `width:${Math.round(k / n * 100)}%` })), h('b', {}, k));
  })));
}
const fmtDate = t => { const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1}`; };

function progressTable() {
  const cols = [
    ['name', 'Học sinh', x => x.student.name],
    ['group', 'Nhóm', x => ['support', 'ontrack', 'advanced'].indexOf(x.group)],
    ['cur', 'Đang học', x => (x.r.current ? x.r.current.grade * 100 + x.r.current.unit : -1)],
    ...gradesInUse().map(g => ['g' + g, `Lớp ${g} (unit xong)`, x => doneUnits(x.r, g)]),
    ['spw', 'Buổi/tuần', x => x.r.sessionsPerWeek],
    ['streak', 'Chuỗi ngày', x => x.r.streak],
    ['min', 'Thời gian', x => x.r.minutes],
    ['last', 'Lần cuối', x => -(x.r.daysSince ?? 9999)],
    ['mastery', 'Nắm vững', x => x.r.mastery ?? -1],
  ];
  const S = T.sort, getter = cols.find(c => c[0] === S.key)[2];
  const rows = T.cls.rows.slice().sort((a, b) => { const p = getter(a), q = getter(b); return (typeof p === 'string' ? p.localeCompare(q, 'vi') : p - q) * S.dir; });
  const tbl = h('table', { class: 'tbl rep' },
    h('tr', {}, ...cols.map(([k, l]) => h('th', { class: 'sortable' + (S.key === k ? ' on' : ''), onclick: () => { T.sort = { key: k, dir: S.key === k ? -S.dir : 1 }; draw(); } }, l, S.key === k ? (S.dir > 0 ? ' ▲' : ' ▼') : ''))),
    ...rows.map(x => {
      const r = x.r;
      return h('tr', {},
        h('td', {}, h('a', { class: 'lnk', onclick: () => openStudent(x.student.id) }, x.student.name)),
        h('td', {}, groupBadge(x.group)),
        h('td', {}, r.current ? `L${r.current.grade} · U${r.current.unit}` : '—'),
        ...gradesInUse().map(g => { const n = unitCount(g); return h('td', {}, meter(doneUnits(r, g) / n, `${doneUnits(r, g)}/${n}`)); }),
        h('td', { class: 'num' }, r.n ? r.sessionsPerWeek.toFixed(1) : '—'),
        h('td', { class: 'num' }, r.streak ? '🔥 ' + r.streak : '0'),
        h('td', { class: 'num' }, r.n ? fmtMin(r.minutes) : '—'),
        h('td', { class: r.daysSince == null || r.daysSince > 3 ? 'num bad' : 'num' }, fmtDays(r.daysSince)),
        h('td', {}, r.mastery == null ? '—' : levelChipPct(r.mastery)));
    }));
  return enableTips(h('div', { class: 'scroll' }, tbl));
}
const doneUnits = (r, g) => Object.values(r.units).filter(u => u.grade === g && u.finished).length;
const unitCount = g => (GRADES.find(x => x.grade === g) || { units: [] }).units.length || 1;
// Các khối đang dùng trong lớp: khối giáo viên đã chọn cho học sinh + khối học sinh đã làm bài.
function gradesInUse() {
  const set = new Set(T.students.map(s => s.grade).filter(Boolean));
  for (const x of (T.cls ? T.cls.rows : [])) for (const u of Object.values(x.r.units)) set.add(u.grade);
  const out = GRADES.map(g => g.grade).filter(g => set.has(g));
  return out.length ? out : [T.grade];
}
const levelChipPct = v => h('span', { class: 'lv lv-' + levelOf(v) }, LEVELS[levelOf(v)].icon + ' ' + pct(v));

function heatmapPanel() {
  const gsel = h('div', { class: 'seg' }, ...GRADES.map(g => h('button', { class: T.grade === g.grade ? 'on' : '', onclick: () => { T.grade = g.grade; draw(); } }, 'Lớp ' + g.grade)));
  const g = GRADES.find(x => x.grade === T.grade);
  const cell = (u, x) => {
    const k = x.r.units[`${g.grade}-${u.u}`];
    if (!k) return h('td', { class: 'hm hm-none', 'data-tip': `${x.student.name} · Unit ${u.u} ${u.t}: chưa học` }, '');
    const lv = k.level || 'none';
    return h('td', { class: 'hm hm-' + lv + (k.finished ? '' : ' part'), onclick: () => openRecords({ student: x.student.id, grade: String(g.grade), unit: String(u.u) }),
      'data-tip': `${x.student.name} · Unit ${u.u} ${u.t}: ${k.level ? LEVELS[k.level].name + ' ' + pct(k.mastery) : 'chưa có điểm'} · làm ${k.done}/${k.total} mục` },
    k.mastery == null ? '·' : Math.round(k.mastery * 100));
  };
  const avgRow = h('tr', { class: 'avg' }, h('td', { class: 'sticky' }, 'Trung bình lớp'), ...g.units.map(u => {
    const k = T.cls.units[`${g.grade}-${u.u}`];
    return k ? h('td', { class: 'hm hm-' + levelOf(k.mastery), 'data-tip': `Unit ${u.u}: ${pct(k.mastery)} (${k.n} em đã học)` }, Math.round(k.mastery * 100)) : h('td', { class: 'hm hm-none' }, '');
  }));
  const tbl = h('table', { class: 'tbl heat' },
    h('tr', {}, h('th', { class: 'sticky' }, 'Học sinh'), ...g.units.map(u => h('th', { 'data-tip': `Unit ${u.u}: ${u.t}` }, 'U' + u.u))),
    ...T.cls.rows.map(x => h('tr', {}, h('td', { class: 'sticky' }, h('a', { class: 'lnk', onclick: () => openStudent(x.student.id) }, x.student.name)), ...g.units.map(u => cell(u, x)))),
    avgRow);
  const legend = h('div', { class: 'hm-legend' }, ...['good', 'mid', 'low'].map(l => h('span', { class: 'hm hm-' + l }, `${LEVELS[l].icon} ${LEVELS[l].name} (${l === 'good' ? 'từ 80%' : l === 'mid' ? '50–79%' : 'dưới 50%'})`)),
    h('span', { class: 'hm hm-none' }, 'Chưa học'), h('span', { class: 'hm hm-mid part' }, 'Viền chấm = chưa làm hết unit'));
  return panel('Bản đồ nắm vững theo Unit', 'Mỗi ô là điểm nắm vững (%) của một em trong một unit. Rê chuột để xem chi tiết, bấm ô để nghe bài nói của em trong unit đó.',
    gsel, legend, enableTips(h('div', { class: 'scroll' }, tbl)));
}

// ---------- Kết quả ôn thi ----------
const examGradesInUse = () => gradesInUse().filter(g => EXAM_GRADES.includes(g))
  .concat([...new Set((T.cls ? T.cls.rows : []).flatMap(x => Object.values(x.r.exams).map(e => e.grade)))]).filter((g, i, a) => a.indexOf(g) === i).sort();
const tenChip = (e, onclick) => {
  if (!e) return h('span', { class: 'hint' }, '—');
  const lv = levelOf(e.best / 10);
  return h('span', { class: 'lv lv-' + lv + (onclick ? ' clickable' : ''), onclick, 'data-tip': `Điểm cao nhất ${e.best}/10 · lần đầu ${e.first}/10 · làm ${e.times} lần${e.pending ? ` · ${e.pending} câu chờ chấm tay` : ''} · lần cuối ${new Date(e.last).toLocaleDateString('vi-VN')}` },
    String(e.best).replace('.', ',') + (e.pending ? '*' : ''));
};
function examPanel() {
  const grades = examGradesInUse();
  if (!grades.length) return null;
  const rows = T.cls.rows;
  const tables = grades.map(g => {
    const mine = rows.filter(x => !x.student.grade || x.student.grade === g || Object.values(x.r.exams).some(e => e.grade === g));
    const avg = (id, part) => { const v = mine.map(x => x.r.exams[`${g}-${100 + id}-exam_${part}`]).filter(Boolean).map(e => e.best); return v.length ? String(Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10).replace('.', ',') + ` (${v.length} em)` : '—'; };
    return h('div', {}, grades.length > 1 ? h('h4', {}, 'Lớp ' + g) : null, enableTips(h('div', { class: 'scroll' }, h('table', { class: 'tbl rep' },
      h('tr', {}, h('th', { rowspan: 2 }, 'Học sinh'), ...EXAMS.map(e => h('th', { colspan: 2, 'data-tip': `Unit ${e.from}–${e.to}` }, e.name))),
      h('tr', {}, ...EXAMS.flatMap(() => [h('th', {}, '🗣️ Nói'), h('th', {}, '✍️ Viết')])),
      ...mine.map(x => h('tr', {}, h('td', {}, h('a', { class: 'lnk', onclick: () => openStudent(x.student.id) }, x.student.name)),
        ...EXAMS.flatMap(e => ['speak', 'write'].map(part => h('td', { class: 'num' }, tenChip(x.r.exams[`${g}-${100 + e.id}-exam_${part}`],
          () => openRecords({ student: x.student.id, grade: String(g), unit: String(100 + e.id), act: 'exam_' + part }))))))),
      h('tr', { class: 'avg' }, h('td', {}, 'Trung bình'), ...EXAMS.flatMap(e => ['speak', 'write'].map(part => h('td', { class: 'num' }, avg(e.id, part)))))))));
  });
  return panel('Kết quả ôn thi', 'Điểm hệ 10, lấy điểm cao nhất của từng câu qua các lần làm. Dấu * là còn câu nói máy không nghe được, cần giáo viên nghe và chấm tay. Rê chuột để xem điểm lần đầu và số lần làm; bấm điểm để xem bài làm.', ...tables);
}
function examStudentPanel(x) {
  const list = Object.values(x.r.exams).sort((a, b) => a.grade - b.grade || a.id - b.id || a.part.localeCompare(b.part));
  if (!list.length) return EXAM_GRADES.includes(x.student.grade) ? panel('Kết quả ôn thi', null, h('p', { class: 'hint' }, 'Em chưa làm đề ôn thi nào.')) : null;
  return panel('Kết quả ôn thi', 'Điểm hệ 10. "Lần đầu" là điểm khi em làm đề lần đầu tiên, "Cao nhất" là điểm tốt nhất từng câu qua các lần làm.',
    h('div', { class: 'scroll' }, h('table', { class: 'tbl rep' },
      h('tr', {}, h('th', {}, 'Đề'), h('th', {}, 'Phần'), h('th', {}, 'Lần đầu'), h('th', {}, 'Cao nhất'), h('th', {}, 'Số lần làm'), h('th', {}, 'Lần cuối'), h('th', {}, '')),
      ...list.map(e => h('tr', {}, h('td', {}, `Lớp ${e.grade} · ${(examOfUnit(e.unit) || {}).name || e.unit}`), h('td', {}, e.part === 'speak' ? '🗣️ Nói' : '✍️ Viết'),
        h('td', { class: 'num' }, String(e.first).replace('.', ',')), h('td', { class: 'num' }, tenChip(e)), h('td', { class: 'num' }, e.times),
        h('td', {}, new Date(e.last).toLocaleDateString('vi-VN'), e.pending ? h('div', { class: 'hint' }, `${e.pending} câu chờ chấm tay`) : null),
        h('td', {}, h('button', { class: 'small', onclick: () => openRecords({ student: x.student.id, grade: String(e.grade), unit: String(e.unit), act: 'exam_' + e.part }) }, 'Xem bài')))))));
}

function hardTable() {
  const items = T.cls.hardItems;
  if (!items.length) return h('p', { class: 'hint' }, 'Chưa đủ dữ liệu (cần ít nhất 2 em làm cùng một mục).');
  return h('div', { class: 'scroll' }, h('table', { class: 'tbl rep' },
    h('tr', {}, h('th', {}, 'Bài'), h('th', {}, 'Hoạt động'), h('th', {}, 'Câu / từ'), h('th', {}, 'Đúng ngay lần đầu'), h('th', {}, 'Số em chưa đạt'), h('th', {}, '')),
    ...items.map(it => h('tr', {},
      h('td', {}, `L${it.grade} · U${it.unit}`), h('td', {}, ACT_NAMES[it.act] || it.act),
      h('td', {}, h('b', {}, it.text), it.model ? h('div', { class: 'hint' }, 'Mẫu: ' + it.model) : null),
      h('td', {}, meter(it.first)), h('td', { class: 'num' }, `${it.failed}/${it.bests.length}`),
      h('td', {}, !CLICK_ACTS.includes(it.act) ? h('button', { class: 'small', onclick: () => openRecords({ grade: String(it.grade), unit: String(it.unit), act: it.act }) }, '🎧 Nghe') : null)))));
}

// =================================================================
// TẦNG 2: HỒ SƠ HỌC SINH
// =================================================================
function tabStudent() {
  if (!T.students.length) return body(h('p', {}, 'Lớp chưa có học sinh.'));
  const x = rowOf(T.sid) || T.cls.rows[0];
  const r = x.r, s = x.student, C = T.cls;
  const idx = T.cls.rows.indexOf(x), N = T.cls.rows.length;
  const pick = h('div', { class: 'trow' },
    h('button', { class: 'small', onclick: () => openStudent(T.cls.rows[(idx - 1 + N) % N].student.id) }, '← Em trước'),
    h('select', { onchange: e => openStudent(e.target.value) }, ...T.cls.rows.map(y => h('option', { value: y.student.id, selected: y === x }, y.student.name))),
    h('button', { class: 'small', onclick: () => openStudent(T.cls.rows[(idx + 1) % N].student.id) }, 'Em sau →'));

  const head = h('div', { class: 'phead' }, h('div', {}, h('h2', {}, s.name), h('div', { class: 'hint' }, `Mã: ${s.code || ''} · Học chương trình: ${gradeLabel(s.grade)}`, r.current ? ` · Đang học Lớp ${r.current.grade} Unit ${r.current.unit}` : '')),
    h('div', {}, groupBadge(x.group), x.why.length ? h('div', { class: 'hint' }, x.why.join(' · ')) : null));

  const kpis = h('div', { class: 'kpis' },
    tile('Lần học gần nhất', fmtDays(r.daysSince), r.last ? new Date(r.last).toLocaleString('vi-VN') : '', r.daysSince == null || r.daysSince > 3 ? 'bad' : ''),
    tile('Số ngày đã học', String(r.daysActive), `${r.sessions.length} buổi · ${r.sessions7} buổi trong 7 ngày qua`),
    tile('Chuỗi ngày liên tiếp', r.streak ? '🔥 ' + r.streak : '0', 'ngày'),
    tile('Buổi học / tuần', r.n ? r.sessionsPerWeek.toFixed(1) : '—', `lớp: ${C.sessionsPerWeek == null ? '—' : C.sessionsPerWeek.toFixed(1)}`),
    tile('Thời gian học', fmtMin(r.minutes), 'ước tính từ các lượt làm'),
    tile('Mức nắm vững', pct(r.mastery), `lớp: ${pct(C.mastery)}`, levelOf(r.mastery) === 'low' ? 'bad' : ''),
    tile('Số lần thử để đạt', r.triesToPass == null ? '—' : r.triesToPass.toFixed(1), `trung bình mỗi câu nói · đạt ${pct(r.passRate)} số câu`),
    tile('Tiến bộ lần đầu → lần cuối', r.improve == null ? '—' : (r.improve >= 0 ? '+' : '') + Math.round(r.improve * 100) + ' điểm', `trên ${r.pairs.length} câu làm lại`, r.improve > 0 ? 'good' : ''));

  const sugg = panel('Gợi ý can thiệp', null, h('ul', { class: 'sugg' }, ...suggestions(r, C).map(t => h('li', {}, t))));

  const charts = h('div', { class: 'two' },
    panel('Kỹ năng', 'Đường liền: em. Đường đứt: trung bình lớp. "Tự lực" = tỉ lệ câu trả lời không bấm gợi ý.',
      radar(SKILLS.map(k => ({ label: k.name })), [
        { name: 'Trung bình lớp', color: COLORS.cls, dashed: true, values: SKILLS.map(k => C.skills[k.key]) },
        { name: s.name, color: COLORS.me, values: SKILLS.map(k => r.skills[k.key]) }])),
    panel('Tiến bộ theo tuần', 'Điểm nói trung bình mỗi tuần.',
      lineChart([
        { name: 'Trung bình lớp', color: COLORS.cls, dashed: true, points: C.weekly.map(w => ({ x: w.week, y: w.score, label: 'Tuần ' + fmtDate(w.week) })) },
        { name: s.name, color: COLORS.me, points: r.weekly.map(w => ({ x: w.week, y: w.score, label: `Tuần ${fmtDate(w.week)} (${w.n} lượt)` })) }], { empty: 'Em chưa có bài nói nào được chấm.' })));

  const skillTbl = skillBoard(r, C);

  body(pick, head, kpis, studentStarsPanel({ T, panel, redraw: draw }, s), sugg, charts, panel('Bảng điểm kỹ năng của ' + (String(s.name || '').trim().split(/\s+/).pop() || 'em'), 'Mỗi hàng là một kỹ năng. Thanh màu là điểm của em; vạch đen trên thanh là điểm trung bình của cả lớp, để thầy cô thấy em đang cao hơn hay thấp hơn các bạn.', skillTbl),
    studentTimePanel({ T, panel }, s), unitStrips(x), examStudentPanel(x), pairsPanel(x), recentPanel(x), notesPanel(s));
}

// Bảng điểm kỹ năng: mỗi kỹ năng một hàng lớn (tên to, thanh điểm dày, vạch trung bình lớp, mức)
const SKILL_ICON = { listen: '👂', vocab: '🔤', pattern: '🔁', speak: '🗣️', indep: '💪' };
function skillBoard(r, C) {
  const legend = h('div', { class: 'skb-legend' }, h('b', {}, 'Mức độ: '),
    ...['good', 'mid', 'low'].map(l => h('span', { class: 'lv lv-' + l }, `${LEVELS[l].icon} ${LEVELS[l].name} (${l === 'good' ? 'từ 80%' : l === 'mid' ? '50–79%' : 'dưới 50%'})`)));
  const headRow = h('div', { class: 'skb-head' }, h('span', {}, 'Kỹ năng'), h('span', {}, 'Điểm của em so với trung bình lớp'), h('span', {}, 'Điểm của em'), h('span', {}, 'Mức độ'));
  return h('div', { class: 'skb' }, legend, headRow, ...SKILLS.map(k => {
    const v = r.skills[k.key], c = C.skills[k.key], lv = v == null ? null : levelOf(v);
    const d = v != null && c != null ? Math.round((v - c) * 100) : null;
    return h('div', { class: 'skb-row skb-' + (lv || 'none') },
      h('div', { class: 'skb-name' }, h('span', { class: 'skb-ico' }, SKILL_ICON[k.key] || '•'), h('div', {}, h('b', {}, k.name), h('small', {}, k.hint))),
      h('div', { class: 'skb-bar' },
        h('div', { class: 'skb-track' }, v != null ? h('i', { style: `width:${Math.max(2, Math.round(v * 100))}%` }) : null,
          c != null ? h('em', { style: `left:${Math.round(c * 100)}%`, title: 'Trung bình lớp ' + pct(c) }) : null),
        h('div', { class: 'skb-cls' }, h('i', { class: 'skb-mark' }), 'Trung bình lớp: ' + pct(c), d != null ? h('span', { class: d >= 0 ? 'up' : 'down' }, d >= 0 ? ` ▲ cao hơn ${d}` : ` ▼ thấp hơn ${-d}`) : null)),
      h('div', { class: 'skb-v' }, h('small', {}, 'Điểm của em'), v == null ? '—' : pct(v)),
      h('div', { class: 'skb-lv' }, v == null ? h('span', { class: 'lv lv-none' }, 'Chưa có') : levelChip(lv)));
  }));
}

function unitStrips(x) {
  return panel('Tiến độ theo Unit', 'Mỗi ô là một unit: màu là mức nắm vững, thanh dưới là phần đã làm. Bấm ô để nghe bài nói của em trong unit đó.',
    ...GRADES.filter(g => g.grade === x.student.grade || Object.values(x.r.units).some(u => u.grade === g.grade) || (!x.student.grade && gradesInUse().includes(g.grade)))
      .map(g => h('div', { class: 'strip-row' }, h('div', { class: 'strip-l' }, 'Lớp ' + g.grade),
      enableTips(h('div', { class: 'strip' }, ...g.units.map(u => {
        const k = x.r.units[`${g.grade}-${u.u}`];
        const lv = k ? k.level || 'none' : 'none';
        return h('button', { class: 'ucell hm-' + lv, onclick: () => k && openRecords({ student: x.student.id, grade: String(g.grade), unit: String(u.u) }),
          'data-tip': `Unit ${u.u} ${u.t}: ${k ? (k.level ? LEVELS[k.level].name + ' ' + pct(k.mastery) : 'chưa có điểm') + ` · làm ${k.done}/${k.total} mục` : 'chưa học'}` },
        h('span', {}, u.u), h('i', { style: `width:${k ? Math.round(k.completion * 100) : 0}%` }));
      }))))));
}

function audioBtn(a, label) {
  const box = h('span', { class: 'audio' });
  if (!a || !a.audio_path) return h('span', { class: 'hint' }, 'không có ghi âm');
  if (a.audio_path.startsWith('archived:')) return h('span', { class: 'hint', title: a.audio_path.slice(9) }, '📦 ghi âm đã lưu về máy GV');
  box.append(h('button', { class: 'small', onclick: async () => {
    let url = null;
    try { url = await backend.audioUrl(a.audio_path); } catch (e) { console.warn(e); }
    if (!url) return toast('Không mở được ghi âm');
    const el = h('audio', { controls: true, src: url }); box.replaceChildren(el); el.play();
  } }, label || '▶ Nghe'));
  return box;
}

function pairsPanel(x) {
  const ps = x.r.pairs.slice(0, 10);
  return panel('So sánh lần thử đầu và lần thử sau cùng', 'Những câu em đã nói lại nhiều lần, sắp xếp theo mức tiến bộ. Nghe hai bản ghi để thấy em tiến bộ thế nào.',
    ps.length ? h('div', { class: 'scroll' }, h('table', { class: 'tbl rep' },
      h('tr', {}, h('th', {}, 'Câu / từ'), h('th', {}, 'Lần đầu'), h('th', {}, 'Lần sau cùng'), h('th', {}, 'Số lần thử'), h('th', {}, 'Thay đổi')),
      ...ps.map(p => h('tr', {},
        h('td', {}, h('b', {}, itemText(p.grade, p.unit, p.act, p.i, p.prompt)), h('div', { class: 'hint' }, `L${p.grade} U${p.unit} · ${ACT_NAMES[p.act]}`)),
        h('td', {}, pct(scoreOf(p.firstTry)), ' ', audioBtn(p.firstTry), h('div', { class: 'hint' }, '“' + (p.firstTry.transcript || '…') + '”')),
        h('td', {}, pct(scoreOf(p.lastTry)), ' ', audioBtn(p.lastTry), h('div', { class: 'hint' }, '“' + (p.lastTry.transcript || '…') + '”')),
        h('td', { class: 'num' }, p.n),
        h('td', { class: 'num ' + (p.delta > 0 ? 'good' : p.delta < 0 ? 'bad' : '') }, (p.delta > 0 ? '+' : '') + Math.round(p.delta * 100)))))) : h('p', { class: 'hint' }, 'Em chưa làm lại câu nào.'));
}

function recentPanel(x) {
  const recent = x.r.attempts.filter(a => !noAudio(a)).slice(-6).reverse();
  return panel('Bài nói gần đây', null, ...recent.map(card),
    recent.length ? h('button', { onclick: () => openRecords({ student: x.student.id }) }, 'Xem và chấm tất cả bài của em →') : h('p', { class: 'hint' }, 'Chưa có bài nói.'));
}

function notesPanel(s) {
  if (!T.notesOk) return panel('Ghi chú của giáo viên', null, needSqlBox());
  const ta = h('textarea', { rows: 3, placeholder: 'Nhận xét, quan sát về em (ví dụ: em phát âm rõ hơn, cần nhắc nói to; đã gọi phụ huynh ngày...)' });
  const list = T.notes.filter(n => n.student_id === s.id);
  return panel('Ghi chú của giáo viên', 'Chỉ giáo viên thấy. Được xuất kèm trong file Excel.', ta,
    h('div', { class: 'trow' }, h('button', { class: 'primary', onclick: async () => {
      const t = ta.value.trim(); if (!t) return;
      try { const n = await backend.addNote(s.id, t); T.notes.unshift(n); toast('Đã lưu ghi chú'); draw(); }
      catch (e) { if (e.message === 'need_sql') { T.notesOk = false; draw(); } else toast(e.message, 5000); }
    } }, 'Lưu ghi chú')),
    ...list.map(n => h('div', { class: 'note' }, h('div', { class: 'hint' }, new Date(n.created_at).toLocaleString('vi-VN'),
      n.teacher_id && T.names[n.teacher_id] ? ' · ' + T.names[n.teacher_id] : '',
      n.teacher_id && n.teacher_id !== (backend.teacher() || {}).id && !backend.isAdmin() ? null : h('button', { class: 'linklike', onclick: async () => { if (!confirm('Xóa ghi chú này?')) return; await backend.deleteNote(n.id); T.notes = T.notes.filter(y => y.id !== n.id); draw(); } }, 'xóa')), h('div', {}, n.note))));
}

// =================================================================
// CHẤM BÀI NÓI
// =================================================================
function tabRecords() {
  const all = T.attempts || [];
  const f = T.f;
  const sel = (key, opts) => h('select', { onchange: e => { f[key] = e.target.value; list(); } }, ...opts.map(([v, l]) => h('option', { value: v, selected: String(f[key]) === String(v) }, l)));
  const pend = h('input', { type: 'checkbox', checked: f.pending, onchange: e => { f.pending = e.target.checked; list(); } });
  const rev = h('input', { type: 'checkbox', checked: f.review, onchange: e => { f.review = e.target.checked; list(); } });
  const rd = h('input', { type: 'checkbox', checked: f.reading, onchange: e => { f.reading = e.target.checked; list(); } });
  const subBox = h('input', { type: 'checkbox', checked: f.sub, onchange: e => { f.sub = e.target.checked; list(); } });
  const out = h('div', {});
  const list = () => {
    T.sub = submitted(all);
    const rows = all.filter(a => a.activity !== 'project' && a.activity !== 'project_write' && (!f.student || a.student_id === f.student) && (!f.grade || a.grade === +f.grade) && (!f.unit || a.unit === +f.unit)
      && (!f.act || a.activity === f.act) && (!f.pending || (a.teacher_score == null && (!noAudio(a) || a.activity === 'write_free') && a.activity !== 'exam_write')) && (!f.review || needsTeacher(a)) && (!f.reading || needsReading(a))
      && (!f.sub || noAudio(a) || !a.audio_path || T.sub.ids.has(a.id)));
    out.replaceChildren(h('p', { class: 'hint' }, `${rows.length} lượt${rows.length > 200 ? ' (hiện 200 lượt mới nhất)' : ''}`), ...rows.slice(0, 200).map(card));
  };
  body(h('div', { class: 'filters' },
    sel('student', [['', 'Tất cả học sinh'], ...T.students.map(s => [s.id, s.name])]),
    sel('grade', [['', 'Mọi lớp'], ...GRADES.map(g => [String(g.grade), 'Lớp ' + g.grade])]),
    sel('unit', [['', 'Mọi unit'], ...Array.from({ length: f.grade ? unitCount(+f.grade) : Math.max(...GRADES.map(g => g.units.length)) }, (_, i) => [String(i + 1), 'Unit ' + (i + 1)]),
      ...(!f.grade || EXAM_GRADES.includes(+f.grade) ? EXAMS.map(e => [String(100 + e.id), 'Đề ôn ' + e.name]) : [])]),
    sel('act', [['', 'Mọi hoạt động'], ...Object.entries(ACT_NAMES).filter(([k]) => !k.startsWith('project'))]),
    h('label', {}, pend, ' Chỉ bài chưa chấm'), h('label', {}, rev, ' Chỉ bài cần GV nghe lại 🎧'), h('label', {}, rd, ' Chỉ bài viết chờ GV đọc 📝'),
    h('label', { title: 'Em nói một câu nhiều lần thì chỉ hiện bản em chọn nộp (em chưa chọn thì bản mới nhất). Các lần nói khác vẫn được lưu.' }, subBox, ' Chỉ bản em chọn nộp ✅')), out);
  list();
}

function card(a) {
  const scoreBtns = h('div', { class: 'score-btns' }, ...[[0, '✗ 0'], [0.5, '½'], [1, '✓ 1']].map(([v, l]) =>
    h('button', { class: 'small' + (a.teacher_score === v ? ' on' : ''), onclick: async e => {
      try {
        await backend.setTeacherScore(a.id, v); a.teacher_score = v; a.scored_by = (backend.teacher() || {}).id;
        [...e.target.parentNode.children].forEach(b => b.classList.remove('on')); e.target.classList.add('on'); T.cls = analyzeClass(T.students, T.attempts);
        const tag = e.target.closest('.trow').querySelector('.scorer'); if (tag) tag.replaceWith(scorerTag(T, a));
      }
      catch (err) { toast(err.message); }
    } }, l)));
  const d = new Date(a.created_at);
  const sc = scoreOf(a);
  const written = isWritten(a), isEx = isExamUnit(a.unit);
  const key = written ? null : answerKey(a);
  return h('div', { class: 'rec' },
    h('div', { class: 'rec-head' }, h('a', { class: 'lnk', onclick: () => openStudent(a.student_id) }, h('b', {}, sname(a.student_id))), ` · Lớp ${a.grade} ${isEx ? examLabel(a.unit) : 'U' + a.unit} · ${ACT_NAMES[a.activity] || a.activity}`,
      needsTeacher(a) ? h('span', { class: 'badge-review', title: a.teacher_note }, '🎧 GV nghe lại') : null,
      needsReading(a) ? h('span', { class: 'badge-review', title: a.teacher_note }, '📝 Chờ GV đọc') : null,
      T.sub && T.sub.multi.has(a.id) ? (T.sub.ids.has(a.id) ? h('span', { class: 'badge-sub', title: 'Em nói câu này nhiều lần và chọn bản này để nộp (em chưa chọn thì là bản mới nhất)' }, '✅ Bản em nộp')
        : h('span', { class: 'badge-try', title: 'Một lần em nói thử. Em đã chọn bản khác để nộp.' }, 'lần nói thử')) : null,
      h('span', { class: 'time' }, d.toLocaleString('vi-VN'))),
    h('div', {}, 'Đề: ', h('i', {}, a.prompt || ''), (written || (!key && (a.activity === 'answer' || isEx))) && a.expected ? h('span', { class: 'hint' }, (a.activity === 'write_free' ? ' · Bài mẫu: ' : written ? ' · Đáp án: ' : ' · Mẫu: ') + a.expected) : null),
    key ? keyBox(key, noAudio(a)) : null,
    written ? h('div', { class: a.activity === 'write_free' ? 'free-text' : '' }, 'Em viết: ', h('b', {}, a.transcript || '(bỏ trống)')) :
    !noAudio(a) ? h('div', {}, 'Máy nghe: ', h('b', {}, a.transcript || '(không nghe được)'), a.engine && a.engine !== 'none' ? h('span', { class: 'hint' }, ' [' + a.engine + ']') : null) : h('div', {}, 'Đã chọn: ', h('b', {}, a.transcript)),
    h('div', {}, 'Máy chấm: ', h('b', {}, pct(a.auto_score)), a.activity === 'answer' ? ` · Gợi ý dùng: mức ${a.support_level || 0}` : '',
      needsTeacher(a) ? h('span', { class: 'hint' }, ' · Chờ thầy cô nghe lại') : sc != null ? h('span', { class: 'hint' }, sc >= PASS ? ' · Đạt' : ' · Chưa đạt') : null),
    needsTeacher(a) && a.teacher_note ? h('div', { class: 'hint' }, a.teacher_note) : null,
    !noAudio(a) && !written ? audioBtn(a, '▶ Nghe bài nói') : null,
    !noAudio(a) || written ? h('div', { class: 'trow' }, 'Giáo viên chấm: ', scoreBtns, scorerTag(T, a)) : null);
}

// Ô "Đáp án để so": em đang làm gì, ai hỏi, tranh em thấy, các câu được chấp nhận và các ý máy tìm.
// Suy từ nội dung unit theo mã câu (js/answer-key.js), nên bài nộp từ trước cũng có.
const STARS = n => '⭐'.repeat(n);
function keyBox(k, click) {
  const pics = [k.who && k.who.pic, ...(k.pics || [])].filter(Boolean);
  return h('div', { class: 'akey' },
    h('div', { class: 'akey-ctx' },
      pics.length ? h('span', { class: 'akey-pics' }, ...pics.map(p => h('span', { class: 'akey-pic' }, p))) : null,
      h('span', {}, k.who && k.who.name && !(k.ctx || '').startsWith(k.who.name) ? h('b', {}, k.who.name + ': ') : null, k.ctx || '')),
    k.models && k.models.length ? h('div', { class: 'akey-row' }, h('span', { class: 'akey-lb' }, click ? 'Đáp án đúng:' : 'Câu đúng:'),
      h('span', { class: 'akey-list' }, ...k.models.map(m => h('span', { class: 'akey-ans' },
        click ? null : h('span', { class: 'akey-st', title: m.stars + ' sao' }, STARS(m.stars)), ' ', h('b', {}, m.text), m.note ? h('small', {}, ' (' + m.note + ')') : null)))) : null,
    !click && k.ideas && k.ideas.length ? h('div', { class: 'akey-row' }, h('span', { class: 'akey-lb' }, 'Máy tìm ý:'),
      h('span', { class: 'akey-list' }, ...k.ideas.map((alts, i) => h('span', { class: 'akey-idea', title: 'Ý ' + (i + 1) + ': nói một trong các cách này' }, alts.join(' / '))))) : null,
    !click && k.tip ? h('div', { class: 'akey-tip' }, '💡 ' + k.tip) : null);
}
const keyText = a => { const k = a.activity === 'exam_write' ? null : answerKey(a); return k && k.models ? k.models.map(m => m.text + ' (' + m.stars + '★)').join(' | ') : ''; };

// =================================================================
// LỚP & MÃ HỌC SINH
// =================================================================
const gradeLabel = g => (g ? 'Lớp ' + g : 'Chưa chọn');
function needSqlGradeBox() {
  return h('div', { class: 'warnbox' }, '⚠️ Phần chọn khối lớp cần cập nhật cơ sở dữ liệu một lần. Hãy mở Supabase > SQL Editor, dán nội dung file ',
    h('b', {}, 'supabase/update-2026-12-lop-1-5.sql'), ' rồi bấm Run.');
}
async function changeGrade(ids, grade) {
  try {
    await backend.setStudentGrade(ids, grade);
    for (const s of T.students) if (ids.includes(s.id)) s.grade = grade;
    toast(`Đã chuyển ${ids.length} học sinh sang ${gradeLabel(grade)}`); draw();
  } catch (e) { e.message === 'need_sql_grade' ? body(needSqlGradeBox()) : toast(e.message, 5000); }
}

function tabStudents() {
  if (!T.classId) return body(backend.isAdmin() ? h('p', {}, 'Bấm "+ Tạo lớp" để bắt đầu.') : noClassBox());
  const ta = h('textarea', { rows: 5, placeholder: 'Mỗi dòng một tên học sinh\nNguyễn Văn An\nTrần Thị Bình' });
  const real = T.students.filter(s => s.id !== 'demo-student');
  const unassigned = real.filter(s => !s.grade);
  const gradeOpts = cur => [['', 'Chưa chọn'], ...GRADES.map(g => [String(g.grade), 'Lớp ' + g.grade])].map(([v, l]) => h('option', { value: v, selected: String(cur || '') === v }, l));
  const newGrade = h('select', {}, h('option', { value: '' }, '— Chọn khối —'), ...GRADES.map(g => h('option', { value: g.grade }, 'Lớp ' + g.grade)));
  body(
    teachersPanel({ T, panel, redraw: draw }),
    h('h3', {}, 'Học sinh của lớp'),
    h('div', { class: 'hint' }, 'Mỗi học sinh chỉ thấy và học được bài của khối giáo viên chọn ở cột "Học chương trình". Đổi khối thì lần mở web tiếp theo học sinh sẽ thấy ngay bài của khối mới; bài làm cũ vẫn giữ.'),
    unassigned.length ? h('div', { class: 'warnbox' }, `⚠️ ${unassigned.length} em chưa được chọn khối (đang thấy tất cả các lớp): `, unassigned.map(s => s.name).join(', '), '.') : null,
    real.length ? h('div', { class: 'trow' }, h('span', {}, 'Chuyển cả lớp sang: '),
      ...GRADES.map(g => h('button', { class: 'small', onclick: () => { if (confirm(`Cho cả ${real.length} học sinh của lớp này học chương trình Lớp ${g.grade}?`)) changeGrade(real.map(s => s.id), g.grade); } }, 'Lớp ' + g.grade))) : null,
    h('div', { class: 'scroll' }, h('table', { class: 'tbl' }, h('tr', {}, h('th', {}, '#'), h('th', {}, 'Học sinh'), h('th', {}, 'Mã đăng nhập'), h('th', {}, 'Học chương trình'), h('th', { title: 'Mỗi lần / mỗi ngày (phút). Để trống = theo lớp, 0 = không giới hạn' }, 'Giới hạn riêng'), h('th', {}, '')),
      ...T.students.map((s, i) => h('tr', {}, h('td', {}, i + 1), h('td', {}, s.name), h('td', { class: 'mono' }, s.code),
        h('td', {}, s.id === 'demo-student' ? '' : h('select', { class: 'gsel' + (s.grade ? '' : ' unset'), onchange: e => changeGrade([s.id], e.target.value ? +e.target.value : null) }, ...gradeOpts(s.grade))),
        h('td', {}, studentLimitCell(T, s)),
        h('td', {}, s.id === 'demo-student' ? '' : h('button', { class: 'small', onclick: async () => { if (confirm('Ẩn học sinh ' + s.name + '? (dữ liệu vẫn giữ)')) { await backend.removeStudent(s.id); renderTeacher(); } } }, 'Ẩn')))))),
    (T.hidden || []).length ? h('details', { class: 'hidden-st' }, h('summary', {}, `Học sinh đã ẩn (${T.hidden.length})`),
      h('table', { class: 'tbl' }, ...T.hidden.map(s => h('tr', {}, h('td', {}, s.name), h('td', { class: 'mono' }, s.code),
        h('td', {}, h('button', { class: 'small', onclick: async () => { try { await backend.restoreStudent(s.id); toast('Đã hiện lại ' + s.name); renderTeacher(); } catch (e) { toast(e.message, 5000); } } }, 'Hiện lại')))))) : null,
    classLimitPanel({ T, panel, redraw: draw }),
    h('h3', {}, 'Thêm học sinh'), ta,
    h('div', { class: 'trow' },
      h('label', {}, 'Học chương trình: ', newGrade),
      h('button', { class: 'primary', onclick: async () => {
        const names = ta.value.split('\n').map(x => x.trim()).filter(Boolean);
        if (!names.length) return;
        if (!newGrade.value) { toast('Hãy chọn khối (Lớp 1 đến Lớp 5) cho các em này.', 4000); newGrade.focus(); return; }
        try { await backend.addStudents(T.classId, names, +newGrade.value); toast('Đã thêm ' + names.length + ' học sinh'); renderTeacher(); }
        catch (e) { e.message === 'need_sql_grade' ? body(needSqlGradeBox()) : toast(e.message, 5000); }
      } }, 'Thêm và tạo mã'),
      h('button', { onclick: printCards }, '🖨️ In thẻ mã cho học sinh')));
}

function printCards() {
  const url = location.origin + location.pathname;
  const w = window.open('', '_blank');
  w.document.write(`<html><head><meta charset="utf-8"><title>Thẻ đăng nhập</title><style>
    body{font-family:sans-serif} .c{display:inline-block;width:45%;margin:1%;padding:14px;border:2px dashed #999;border-radius:12px;box-sizing:border-box;vertical-align:top}
    .code{font-size:28px;font-weight:bold;letter-spacing:4px;font-family:monospace} p{margin:4px 0}</style></head><body>
    ${T.students.filter(s => s.id !== 'demo-student').map(s => `<div class="c"><p>🦉 <b>English Fun</b></p><p>Học sinh: <b>${esc(s.name)}</b>${s.grade ? ' · Học chương trình <b>Lớp ' + s.grade + '</b>' : ''}</p>
    <p>Vào trang: ${esc(url)}</p><p>Mã của em: <span class="code">${esc(s.code)}</span></p></div>`).join('')}
    <script>print()<\/script></body></html>`);
  w.document.close();
}

// =================================================================
// XUẤT EXCEL
// =================================================================
const P = v => (v == null || isNaN(v) ? '' : Math.round(v * 100));
const D = t => (t ? new Date(t).toLocaleString('vi-VN') : '');
function buildSheets() {
  const C = T.cls, sheets = [];
  sheets.push(['Tổng hợp học sinh', C.rows.map((x, i) => {
    const r = x.r;
    return {
      'STT': i + 1, 'Họ tên': x.student.name, 'Mã': x.student.code || '', 'Nhóm': GROUPS[x.group].name, 'Lý do xếp nhóm': x.why.join('; '),
      'Lần học cuối': D(r.last), 'Số ngày nghỉ gần nhất': r.daysSince ?? '', 'Số ngày đã học': r.daysActive, 'Số buổi học': r.sessions.length,
      'Buổi/tuần': r.n ? +r.sessionsPerWeek.toFixed(2) : '', 'Chuỗi ngày liên tiếp': r.streak, 'Thời gian học (phút, ước tính)': r.minutes, 'Số lượt làm': r.n,
      'Đang học': r.current ? `L${r.current.grade} U${r.current.unit}` : '', ...Object.fromEntries(gradesInUse().map(g => [`Unit lớp ${g} đã xong`, doneUnits(r, g)])),
      'Nắm vững (%)': P(r.mastery), ...Object.fromEntries(SKILLS.map(k => [k.name + ' (%)', P(r.skills[k.key])])),
      'Mức gợi ý TB (0-3)': r.supportAvg == null ? '' : +r.supportAvg.toFixed(2), 'Số lần thử TB để đạt': r.triesToPass == null ? '' : +r.triesToPass.toFixed(2),
      'Tỉ lệ câu nói đạt (%)': P(r.passRate), 'Tiến bộ đầu→cuối (điểm)': P(r.improve), 'Bài máy không nghe được': r.unheard,
      'Gợi ý can thiệp': suggestions(r, C).join(' | '), 'Ghi chú giáo viên': T.notes.filter(n => n.student_id === x.student.id).map(n => `[${D(n.created_at)}] ${n.note}`).join(' | '),
    };
  })]);
  for (const g of GRADES.filter(x => gradesInUse().includes(x.grade))) sheets.push([`Nắm vững Unit lớp ${g.grade}`, C.rows.map(x => ({ 'Họ tên': x.student.name,
    ...Object.fromEntries(g.units.map(u => { const k = x.r.units[`${g.grade}-${u.u}`]; return [`U${u.u}`, k ? P(k.mastery) : '']; })) }))]);
  for (const g of GRADES.filter(x => gradesInUse().includes(x.grade))) sheets.push([`Hoàn thành Unit lớp ${g.grade}`, C.rows.map(x => ({ 'Họ tên': x.student.name,
    ...Object.fromEntries(g.units.map(u => { const k = x.r.units[`${g.grade}-${u.u}`]; return [`U${u.u}`, k ? P(k.completion) : '']; })) }))]);
  if (C.rows.some(x => Object.keys(x.r.exams).length)) sheets.push(['Ôn thi', C.rows.flatMap(x => Object.values(x.r.exams).sort((a, b) => a.grade - b.grade || a.id - b.id).map(e => ({
    'Họ tên': x.student.name, 'Mã': x.student.code || '', 'Lớp': e.grade, 'Đề': (examOfUnit(e.unit) || {}).name || e.unit, 'Phần': e.part === 'speak' ? 'Nói' : 'Viết',
    'Điểm lần đầu (/10)': e.first, 'Điểm cao nhất (/10)': e.best, 'Số câu đã làm': e.done, 'Tổng số câu': e.n, 'Số lần làm': e.times, 'Câu chờ chấm tay': e.pending, 'Lần cuối': D(e.last) })))]);
  sheets.push(['Câu hay sai', C.hardItems.map(it => ({ 'Lớp': it.grade, 'Unit': it.unit, 'Hoạt động': ACT_NAMES[it.act], 'Câu / từ': it.text, 'Câu mẫu': it.model,
    'Đúng lần đầu (%)': P(it.first), 'Điểm tốt nhất TB (%)': P(it.best), 'Số em đã làm': it.bests.length, 'Số em chưa đạt': it.failed }))]);
  sheets.push(['Tiến bộ theo tuần', C.rows.flatMap(x => x.r.weekly.map(w => ({ 'Họ tên': x.student.name, 'Tuần bắt đầu': new Date(w.week).toLocaleDateString('vi-VN'), 'Điểm nói TB (%)': P(w.score), 'Số lượt': w.n })))]);
  sheets.push(['Lần đầu vs sau cùng', C.rows.flatMap(x => x.r.pairs.map(p => ({ 'Họ tên': x.student.name, 'Lớp': p.grade, 'Unit': p.unit, 'Hoạt động': ACT_NAMES[p.act],
    'Câu / từ': itemText(p.grade, p.unit, p.act, p.i, p.prompt), 'Số lần thử': p.n, 'Điểm lần đầu (%)': P(scoreOf(p.firstTry)), 'Điểm sau cùng (%)': P(scoreOf(p.lastTry)),
    'Chênh lệch': P(p.delta), 'Máy nghe lần đầu': p.firstTry.transcript || '', 'Máy nghe sau cùng': p.lastTry.transcript || '', 'Thời điểm đầu': D(p.firstTry.created_at), 'Thời điểm sau cùng': D(p.lastTry.created_at) })))]);
  const code = id => (T.students.find(s => s.id === id) || {}).code || '';
  const subIds = submitted(T.attempts || []).ids;
  sheets.push(['Lượt làm bài (thô)', (T.attempts || []).slice().reverse().map(a => ({ 'Thời điểm': D(a.created_at), 'Ngày': dayKey(a.created_at), 'Họ tên': sname(a.student_id), 'Mã': code(a.student_id),
    'Lớp': a.grade, 'Unit': isExamUnit(a.unit) ? examLabel(a.unit) : a.unit, 'Hoạt động': ACT_NAMES[a.activity] || a.activity, 'Mục số': a.item_index, 'Đề': a.prompt || '', 'Đáp án / câu mẫu': a.expected || '', 'Câu được chấp nhận': keyText(a),
    'Máy nghe được': a.transcript || '', 'Bộ nhận dạng': a.engine || '', 'Máy chấm (%)': P(a.auto_score), 'GV chấm (%)': P(a.teacher_score), 'GV đã chấm': a.scored_by ? T.names[a.scored_by] || '' : '', 'Điểm dùng (%)': P(scoreOf(a)), 'Cần GV nghe lại': needsTeacher(a) ? 'Có' : '', 'Bản em nộp': subIds.has(a.id) ? 'Có' : '',
    'Mức gợi ý': a.support_level ?? '', 'Độ dài ghi âm (giây)': a.duration_ms ? +(a.duration_ms / 1000).toFixed(1) : '', 'Thiết bị': a.device || '', 'File ghi âm': a.audio_path || '' }))]);
  const proj = projectSheet(T.attempts || [], sname, code);
  if (proj.length) sheets.push(['Dự án cuối unit', proj]);
  const tsheet = timeSheet(T, sname);
  if (tsheet.length) sheets.push(['Thời gian học mỗi ngày', tsheet]);
  sheets.push(['Ghi chú giáo viên', T.notes.map(n => ({ 'Thời điểm': D(n.created_at), 'Họ tên': sname(n.student_id), 'Giáo viên': T.names[n.teacher_id] || '', 'Ghi chú': n.note }))]);
  return sheets;
}

async function downloadExcel() {
  const sheets = buildSheets();
  const cls = (T.classes.find(c => c.id === T.classId) || { name: 'lop' }).name;
  const fname = `bao-cao-${cls.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').replace(/[^A-Za-z0-9]+/g, '-')}-${dayKey(Date.now())}.xlsx`;
  const blob = makeXlsx(sheets);
  const a = h('a', { href: URL.createObjectURL(blob), download: fname });
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}

function tabExport() {
  const sheets = buildSheets();
  const total = sheets.reduce((t, [, rows]) => t + rows.length, 0);
  body(
    h('div', { class: 'explain' },
      h('div', { class: 'explain-i' }, h('span', {}, '📊'), h('div', {}, h('b', {}, 'Xuất Excel'), h('p', {}, 'Lấy toàn bộ số liệu của lớp ra một file Excel: để làm luận văn, phân tích thống kê, in báo cáo hoặc lưu trữ. Không làm thay đổi gì trên web.'))),
      backend.mode === 'cloud' && backend.isAdmin() ? h('div', { class: 'explain-i' }, h('span', {}, '🧹'), h('div', {}, h('b', {}, 'Dọn dung lượng'), h('p', {}, 'Máy chủ miễn phí chỉ chứa được 1 GB ghi âm. Khi gần đầy, thầy cô tải ghi âm cũ về máy (hoặc chuyển sang Google Drive) rồi xóa khỏi máy chủ. Điểm và bài làm vẫn giữ nguyên.'))) : null),
    panel('⬇️ Xuất báo cáo ra Excel', `File gồm ${sheets.length} trang tính, ${total} dòng số liệu:`,
      h('div', { class: 'sheet-list' }, ...sheets.map(([n, rows]) => h('div', { class: 'sheet' + (rows.length ? '' : ' empty') }, h('b', {}, n), h('span', {}, `${rows.length} dòng`)))),
      h('p', { class: 'hint' }, 'Điểm ghi bằng số từ 0 đến 100. "Điểm dùng" là điểm giáo viên chấm nếu có, nếu không thì là điểm máy chấm. Thời gian học được ước tính từ thời điểm các lượt làm (nghỉ quá 15 phút tính là buổi mới).'),
      h('button', { class: 'big primary', onclick: downloadExcel }, '⬇️ Tải file Excel')),
    backend.mode === 'cloud' && backend.isAdmin() ? storagePanel({ T, panel, sname }) : null);
}

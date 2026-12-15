// BẢNG GIÁO VIÊN: giới hạn thời gian học và số phút học mỗi ngày (bảng study_sessions)
import { backend } from './backend.js';
import { h, toast } from './ui.js';
import { barChart, enableTips } from './charts.js';

export const DEF = { session: 30, day: 60, rest: 30 };
const vnDay = t => new Date(t + 7 * 3600e3).toISOString().slice(0, 10);
const lastDays = n => Array.from({ length: n }, (_, i) => vnDay(Date.now() - (n - 1 - i) * 864e5));
const dm = d => `${+d.slice(8)}/${+d.slice(5, 7)}`;

export async function loadStudyTime(T) {
  const ids = T.students.map(s => s.id).filter(id => id !== 'demo-student');
  try { T.study = ids.length && backend.listStudyTime ? await backend.listStudyTime(ids) : []; T.studyOk = true; }
  catch (e) { T.study = []; T.studyOk = e.message !== 'need_sql_time'; if (T.studyOk) console.warn(e); }
}

// phút học theo ngày của một em: { '2026-12-15': 23.5, ... }
export function minutesByDay(T, sid) {
  const out = {};
  for (const r of T.study || []) if (r.student_id === sid) out[r.day] = (out[r.day] || 0) + r.seconds / 60;
  return out;
}

export function needSqlTimeBox() {
  return h('div', { class: 'warnbox' }, '⚠️ Phần giới hạn thời gian học cần cập nhật cơ sở dữ liệu một lần. Hãy mở Supabase > SQL Editor, dán nội dung file ',
    h('b', {}, 'supabase/update-2026-12-gioi-han-gio.sql'), ' rồi bấm Run. Trước khi chạy, các em học không bị giới hạn.');
}

const num = v => (v === '' || v == null ? null : Math.max(0, Math.round(+v)));
const limText = (v, d) => (v == null ? d : v) === 0 ? 'không giới hạn' : `${v == null ? d : v} phút`;

// Ô cài đặt cho cả lớp (đặt trong thẻ "Lớp & mã HS")
export function classLimitPanel({ T, panel, redraw }) {
  if (!T.studyOk) return panel('⏱️ Giới hạn thời gian học', null, needSqlTimeBox());
  const cls = T.classes.find(c => c.id === T.classId) || {};
  const inp = (v, d) => h('input', { type: 'number', min: 0, max: 600, value: v ?? '', placeholder: String(d) });
  const s = inp(cls.limit_session_min, DEF.session), d = inp(cls.limit_day_min, DEF.day), r = inp(cls.rest_min, DEF.rest);
  return panel('⏱️ Giới hạn thời gian học',
    `Mặc định: mỗi lần tối đa ${DEF.session} phút, mỗi ngày tối đa ${DEF.day} phút, nghỉ ${DEF.rest} phút giữa hai lần. Để trống = dùng mặc định, ghi 0 = không giới hạn. ` +
    'Chỉ tính lúc em thật sự học (có chạm, bấm hoặc đang ghi âm). Hết giờ, web cho em làm xong bài đang dở rồi mới hiện màn hình nghỉ; còn 5 phút sẽ nhắc trước. ' +
    'Số phút tính theo tài khoản nên đổi máy hay đăng nhập lại cũng không vượt được. Muốn đặt riêng cho một em, sửa ở cột "Giới hạn riêng" trong bảng trên.',
    h('div', { class: 'limit-box' },
      h('label', {}, 'Mỗi lần: ', s, ' phút'), h('label', {}, 'Mỗi ngày: ', d, ' phút'), h('label', {}, 'Nghỉ giữa hai lần: ', r, ' phút'),
      h('button', { class: 'primary', onclick: async () => {
        const patch = { limit_session_min: num(s.value), limit_day_min: num(d.value), rest_min: num(r.value) };
        try { await backend.setClassLimits(T.classId, patch); Object.assign(cls, patch); toast('Đã lưu giới hạn cho cả lớp'); redraw(); }
        catch (e) { toast(e.message === 'need_sql_time' ? 'Cần chạy file SQL cập nhật trước.' : e.message, 5000); }
      } }, 'Lưu cho cả lớp')));
}

// Hai ô "mỗi lần / mỗi ngày" riêng cho một em (để trống = theo lớp)
export function studentLimitCell(T, s) {
  if (!T.studyOk || s.id === 'demo-student') return '';
  const cls = T.classes.find(c => c.id === T.classId) || {};
  const box = (key, def) => {
    const i = h('input', { class: 'lim-in' + (s[key] != null ? ' set' : ''), type: 'number', min: 0, max: 1440, value: s[key] ?? '', placeholder: String(cls[key] ?? def),
      title: 'Để trống = theo lớp · 0 = không giới hạn' });
    i.onchange = async () => {
      const v = num(i.value);
      try { await backend.setStudentLimits([s.id], { [key]: v }); s[key] = v; i.classList.toggle('set', v != null); toast('Đã lưu giới hạn riêng cho ' + s.name); }
      catch (e) { toast(e.message === 'need_sql_time' ? 'Cần chạy file SQL cập nhật trước.' : e.message, 5000); }
    };
    return i;
  };
  return h('span', { class: 'nowrap' }, box('limit_session_min', DEF.session), ' / ', box('limit_day_min', DEF.day), h('span', { class: 'hint' }, ' phút'));
}

// Bảng phút học 7 ngày gần nhất của cả lớp (thẻ Tổng quan)
export function classTimePanel({ T, panel, sname, openStudent }) {
  if (!T.studyOk) return panel('⏱️ Số phút học mỗi ngày', null, needSqlTimeBox());
  const days = lastDays(7), cls = T.classes.find(c => c.id === T.classId) || {};
  const real = T.students.filter(s => s.id !== 'demo-student');
  const rows = real.map(s => {
    const m = minutesByDay(T, s.id), lim = s.limit_day_min ?? cls.limit_day_min ?? DEF.day;
    return h('tr', {}, h('td', {}, h('a', { class: 'lnk', onclick: () => openStudent(s.id) }, sname(s.id))),
      ...days.map(d => { const v = m[d] || 0; return h('td', { class: 'num' + (lim > 0 && v >= lim - 0.5 ? ' warn' : ''), 'data-tip': lim > 0 && v >= lim - 0.5 ? 'Đã học đủ giới hạn ngày' : '' }, v ? Math.round(v) : '·'); }),
      h('td', { class: 'num' }, Math.round(days.reduce((t, d) => t + (m[d] || 0), 0))),
      h('td', { class: 'hint' }, `${limText(s.limit_session_min ?? cls.limit_session_min, DEF.session)} / lần · ${limText(lim, DEF.day)} / ngày`));
  });
  return panel('⏱️ Số phút học mỗi ngày', 'Đo thật trên web (chỉ tính lúc em có chạm, bấm hoặc ghi âm), 7 ngày gần nhất theo giờ Việt Nam. Ô tô màu là ngày em đã học đủ giới hạn.',
    enableTips(h('div', { class: 'scroll' }, h('table', { class: 'tbl rep' },
      h('tr', {}, h('th', {}, 'Học sinh'), ...days.map(d => h('th', {}, dm(d))), h('th', {}, 'Tổng'), h('th', {}, 'Giới hạn')), ...rows))));
}

// Biểu đồ 14 ngày của một em (thẻ Hồ sơ học sinh)
export function studentTimePanel({ T, panel }, s) {
  if (!T.studyOk || s.id === 'demo-student') return null;
  const m = minutesByDay(T, s.id), days = lastDays(14);
  const total = Object.values(m).reduce((a, b) => a + b, 0);
  return panel('⏱️ Số phút học mỗi ngày', `14 ngày gần nhất. Tổng từ trước tới nay: ${Math.round(total)} phút trong ${Object.keys(m).length} ngày.`,
    enableTips(barChart(days.map(d => ({ v: Math.round(m[d] || 0), label: dm(d), tip: `${dm(d)}: ${Math.round(m[d] || 0)} phút` })))));
}

// Trang tính cho file Excel
export function timeSheet(T, sname) {
  const rows = {};
  for (const r of T.study || []) {
    const k = r.student_id + '|' + r.day;
    const x = (rows[k] = rows[k] || { 'Họ tên': sname(r.student_id), 'Ngày': r.day, 'Số lần học': 0, 'Số phút học': 0 });
    x['Số lần học']++; x['Số phút học'] += r.seconds / 60;
  }
  return Object.values(rows).map(x => ({ ...x, 'Số phút học': +x['Số phút học'].toFixed(1) }))
    .sort((a, b) => a['Họ tên'].localeCompare(b['Họ tên'], 'vi') || a['Ngày'].localeCompare(b['Ngày']));
}

// NHIỀU GIÁO VIÊN PHỤ TRÁCH MỘT LỚP
//   - Admin (tài khoản quản trị): thấy mọi lớp, tạo lớp, gán / gỡ GV, xem mã mời GV.
//   - GV phụ trách: thấy và chấm bài lớp mình; thấy tên các GV cùng lớp.
//   - Mỗi bài đã chấm ghi tên GV chấm (máy chủ tự ghi vào cột attempts.scored_by).
// Cần chạy supabase/update-2026-12-nhieu-gv.sql một lần.
import { backend } from './backend.js';
import { h, toast } from './ui.js';

// Tải danh sách GV của lớp đang xem + tên những GV đã chấm bài (nếu không còn trong lớp)
export async function loadTeachers(T) {
  T.team = []; T.teamOk = true;
  const me = backend.teacher();
  T.names = me ? { [me.id]: me.name } : {};
  if (!T.classId) return;
  try {
    T.team = await backend.classTeachers(T.classId);
    for (const t of T.team) T.names[t.id] = t.name;
  } catch (e) { T.teamOk = e.message !== 'need_sql_gv'; if (T.teamOk) console.warn(e); }
  const ids = [...new Set([...(T.attempts || []).map(a => a.scored_by), ...(T.notes || []).map(n => n.teacher_id)].filter(id => id && !T.names[id]))];
  if (ids.length) { try { Object.assign(T.names, await backend.teacherNames(ids)); } catch (e) { console.warn(e); } }
}

export const scorerName = (T, a) => {
  if (a.teacher_score == null || !a.scored_by) return '';
  const me = backend.teacher();
  return me && a.scored_by === me.id ? 'Bạn' : (T.names[a.scored_by] || 'GV khác');
};
// Nhãn nhỏ cạnh nút chấm: "✔ Cô Lan đã chấm"
export function scorerTag(T, a) {
  const n = scorerName(T, a);
  return h('span', { class: 'scorer' + (n ? '' : ' empty') }, n ? `✔ ${n} đã chấm` : '');
}

// Dòng ngắn dưới chỗ chọn lớp: "GV phụ trách: Cô Lan, Thầy Minh"
export function teachersLine(T, onManage) {
  if (!T.classId || !T.teamOk || !T.team.length) return null;
  return h('div', { class: 'team-line' }, '👩‍🏫 Giáo viên phụ trách: ', h('b', {}, T.team.map(t => t.name || '(chưa có tên)').join(', ')),
    backend.isAdmin() ? h('button', { class: 'linklike', onclick: onManage }, 'thêm / gỡ') : null);
}

export function noClassBox() {
  return h('div', { class: 'warnbox' }, 'Bạn chưa được gán vào lớp nào. Hãy nhờ người quản trị vào thẻ "Lớp & mã HS" và thêm bạn vào lớp mình phụ trách, rồi bấm ↻ Cập nhật.');
}

function needSqlGvBox() {
  return h('div', { class: 'warnbox' }, '⚠️ Phần nhiều giáo viên phụ trách lớp cần cập nhật cơ sở dữ liệu một lần. Hãy mở Supabase > SQL Editor, dán nội dung file ',
    h('b', {}, 'supabase/update-2026-12-nhieu-gv.sql'), ' rồi bấm Run.');
}

// Khung "Giáo viên phụ trách lớp" ở thẻ Lớp & mã HS
export function teachersPanel({ T, panel, redraw }) {
  if (!T.teamOk) return panel('👩‍🏫 Giáo viên phụ trách lớp', null, needSqlGvBox());
  const admin = backend.isAdmin(), me = backend.teacher() || {};
  const list = h('div', { class: 'team' }, ...T.team.map(t => h('div', { class: 'team-row' },
    h('span', { class: 'team-ava' }, (t.name || '?').trim().split(/\s+/).pop().slice(0, 1).toUpperCase()),
    h('div', { class: 'team-who' }, h('b', {}, t.name || '(chưa có tên)', t.id === me.id ? ' (bạn)' : ''),
      t.email ? h('div', { class: 'hint' }, t.email) : null),
    t.role === 'admin' ? h('span', { class: 'admin-badge' }, '⭐ Quản trị') : null,
    admin ? h('button', { class: 'small', onclick: async () => {
      if (!confirm(`Gỡ ${t.name} khỏi lớp này? ${t.name} sẽ không thấy lớp này nữa. Bài đã chấm và ghi chú vẫn giữ nguyên.`)) return;
      try { await backend.removeClassTeacher(T.classId, t.id); toast('Đã gỡ ' + t.name); T.team = T.team.filter(x => x.id !== t.id); redraw(); }
      catch (e) { toast(e.message, 5000); }
    } }, 'Gỡ') : null)),
    T.team.length ? null : h('p', { class: 'hint' }, 'Lớp chưa có giáo viên phụ trách.'));

  const kids = [list];
  if (admin) {
    const sel = h('select', {}, h('option', { value: '' }, 'Đang tải danh sách giáo viên...'));
    const addBtn = h('button', { class: 'primary', onclick: async () => {
      if (!sel.value) return toast('Hãy chọn một giáo viên.');
      try { await backend.addClassTeacher(T.classId, sel.value); toast('Đã thêm giáo viên vào lớp'); T.team = await backend.classTeachers(T.classId); for (const t of T.team) T.names[t.id] = t.name; redraw(); }
      catch (e) { toast(e.message, 5000); }
    } }, '+ Thêm vào lớp');
    backend.allTeachers().then(all => {
      const free = all.filter(t => !T.team.some(x => x.id === t.id));
      sel.replaceChildren(h('option', { value: '' }, free.length ? '— Chọn giáo viên —' : '(mọi giáo viên đã ở trong lớp)'),
        ...free.map(t => h('option', { value: t.id }, (t.name || '(chưa có tên)') + (t.email ? ' · ' + t.email : ''))));
    }).catch(e => { sel.replaceChildren(h('option', { value: '' }, 'Không tải được: ' + e.message)); });
    const code = h('b', { class: 'mono' }, '...');
    backend.inviteCode().then(c => { code.textContent = c || '(chưa đặt)'; }).catch(() => { code.textContent = '(không xem được)'; });
    kids.push(h('div', { class: 'trow' }, sel, addBtn),
      h('details', { class: 'team-invite' }, h('summary', {}, 'Mời giáo viên mới (chưa có tài khoản)'),
        h('ol', {},
          h('li', {}, 'Gửi cho thầy cô địa chỉ web và mã mời: ', code),
          h('li', {}, 'Thầy cô vào web, bấm "Giáo viên", bấm "Tài khoản mới?", điền email, mật khẩu, họ tên và mã mời.'),
          h('li', {}, 'Sau khi thầy cô tạo xong, bấm ↻ Cập nhật ở đây rồi chọn tên thầy cô trong danh sách trên để thêm vào lớp.'))));
  }
  return panel('👩‍🏫 Giáo viên phụ trách lớp',
    admin ? 'Các giáo viên trong lớp đều thấy học sinh, chấm bài nói và trả lời phụ huynh của lớp này. Họ không thấy lớp khác và không xóa hay dọn được dữ liệu.'
      : 'Các thầy cô cùng phụ trách lớp này. Chỉ người quản trị thêm hoặc gỡ được giáo viên.', ...kids);
}

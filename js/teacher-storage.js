// BẢNG GIÁO VIÊN — "Dọn dung lượng máy chủ": xem ghi âm chiếm bao nhiêu chỗ, tải ghi âm cũ về máy (.zip)
// hoặc chuyển sang Google Drive, rồi xóa khỏi máy chủ để có thêm chỗ trống.
// Bài làm (điểm, câu máy nghe được) vẫn giữ nguyên; chỉ file ghi âm được dời đi:
//   audio_path = 'archived:<tên file zip>/<đường dẫn>'  -> ghi âm nằm trong file zip thầy cô đã tải về
//   audio_path = 'drive:<mã file>'                       -> ghi âm nằm trên Google Drive, vẫn nghe được trong báo cáo
import { backend } from './backend.js';
import { h, toast } from './ui.js';
import { makeZip } from './zip.js';
import { driveOn, driveUpload, fmtMB } from './media.js';
import { ACT_NAMES } from './analytics.js';

const FREE = 1024 * 1048576;     // gói miễn phí Supabase: 1 GB lưu file
const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';

// ctx: { T, panel, sname }
export function storagePanel(ctx) {
  const { T, panel, sname } = ctx;
  const out = h('div', {});
  const age = h('select', {}, ...[[30, 'cũ hơn 30 ngày'], [60, 'cũ hơn 60 ngày'], [90, 'cũ hơn 90 ngày'], [0, 'tất cả']].map(([v, l]) => h('option', { value: v }, l)));
  let files = null;
  const check = h('button', { onclick: async () => {
    check.disabled = true;
    try {
      out.replaceChildren(h('p', { class: 'hint' }, 'Đang kiểm tra...'));
      files = (await backend.listRecordings(T.students.map(s => s.id), (k, n) => out.replaceChildren(h('p', { class: 'hint' }, `Đang kiểm tra học sinh ${k}/${n}...`))))
        .filter(f => !/\/\d+-phanhoi\//.test(f.path));   // ghi âm phản hồi / xác nhận của phụ huynh: giữ lại, không dọn
      show();
    } catch (e) { out.replaceChildren(h('p', { class: 'err' }, 'Không kiểm tra được: ' + e.message)); }
    check.disabled = false;
  } }, '🔍 Kiểm tra dung lượng');
  age.addEventListener('change', () => files && show());

  const show = () => {
    const total = files.reduce((s, f) => s + f.size, 0);
    const days = +age.value, cut = Date.now() - days * 864e5;
    const pick = files.filter(f => !days || new Date(f.created_at).getTime() < cut);
    const size = pick.reduce((s, f) => s + f.size, 0);
    const byPath = new Map((T.attempts || []).filter(a => a.audio_path).map(a => [a.audio_path, a]));
    const cls = (T.classes.find(c => c.id === T.classId) || { name: 'lop' }).name;
    const zipName = `ghi-am-${slug(cls)}-${new Date().toISOString().slice(0, 10)}.zip`;
    const nameIn = f => {
      const a = byPath.get(f.path); const fn = f.path.split('/').pop();
      const d = new Date(f.created_at); const ds = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
      return `${slug(sname(f.student_id))}/${a ? `L${a.grade}-U${a.unit}` : f.path.split('/')[1] || ''}/${ds}-${a ? slug(ACT_NAMES[a.activity] || a.activity) : 'ghi-am'}-${fn}`;
    };
    const prog = h('p', { class: 'hint' });
    const del = h('button', { class: 'danger', disabled: true, onclick: async () => {
      if (!confirm(`Xóa ${pick.length} ghi âm (${fmtMB(size)}) khỏi máy chủ?\n\nThầy cô đã có bản trong file ${zipName}. Điểm và bài làm vẫn giữ nguyên; trong báo cáo, các ghi âm này sẽ ghi là "đã lưu về máy".`)) return;
      del.disabled = true;
      try {
        let k = 0;
        for (const f of pick) { if (byPath.has(f.path)) await backend.setAudioPath(f.path, `archived:${zipName}/${nameIn(f)}`); prog.textContent = `Đang cập nhật ${++k}/${pick.length}...`; }
        await backend.removeRecordings(pick.map(f => f.path));
        for (const f of pick) { const a = byPath.get(f.path); if (a) a.audio_path = `archived:${zipName}/${nameIn(f)}`; }
        toast(`Đã xóa ${pick.length} ghi âm, trống thêm ${fmtMB(size)}.`, 5000);
        files = files.filter(f => !pick.includes(f)); show();
      } catch (e) { toast('Lỗi khi xóa: ' + e.message, 6000); del.disabled = false; }
    } }, `🗑️ Xóa ${pick.length} ghi âm này khỏi máy chủ`);
    const zip = h('button', { class: 'primary', disabled: !pick.length, onclick: async () => {
      zip.disabled = true;
      try {
        const entries = []; let k = 0;
        for (const f of pick) {
          const b = await backend.downloadRecording(f.path);
          entries.push({ name: nameIn(f), data: new Uint8Array(await b.arrayBuffer()), date: new Date(f.created_at) });
          prog.textContent = `Đang tải ${++k}/${pick.length}...`;
        }
        // bảng kê: file nào là bài nào
        const csvEsc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const lines = [['File', 'Học sinh', 'Lớp', 'Unit', 'Hoạt động', 'Đề', 'Máy nghe được', 'Máy chấm (%)', 'GV chấm (%)', 'Thời điểm'].map(csvEsc).join(',')];
        for (const f of pick) {
          const a = byPath.get(f.path) || {};
          lines.push([nameIn(f), sname(f.student_id), a.grade, a.unit, ACT_NAMES[a.activity] || a.activity, a.prompt, a.transcript,
            a.auto_score == null ? '' : Math.round(a.auto_score * 100), a.teacher_score == null ? '' : Math.round(a.teacher_score * 100), new Date(f.created_at).toLocaleString('vi-VN')].map(csvEsc).join(','));
        }
        entries.push({ name: 'danh-sach-ghi-am.csv', data: '﻿' + lines.join('\r\n') });
        const blob = makeZip(entries);
        const link = h('a', { href: URL.createObjectURL(blob), download: zipName });
        document.body.append(link); link.click(); setTimeout(() => { URL.revokeObjectURL(link.href); link.remove(); }, 4000);
        prog.textContent = `Đã tải xong ${zipName} (${fmtMB(blob.size)}). Kiểm tra file đã nằm trong máy, rồi mới bấm Xóa.`;
        del.disabled = false;
      } catch (e) { prog.textContent = ''; toast('Lỗi khi tải: ' + e.message, 6000); }
      zip.disabled = false;
    } }, `⬇️ Tải ${pick.length} ghi âm về máy (.zip, ${fmtMB(size)})`);
    const toDrive = driveOn ? h('button', { disabled: !pick.length, onclick: async () => {
      if (!confirm(`Chuyển ${pick.length} ghi âm (${fmtMB(size)}) sang Google Drive của thầy cô rồi xóa khỏi máy chủ?\nGhi âm vẫn nghe được trong báo cáo như bình thường.`)) return;
      toDrive.disabled = true; let k = 0, moved = 0;
      try {
        const token = await backend.accessToken();
        for (const f of pick) {
          const b = await backend.downloadRecording(f.path);
          const parts = nameIn(f).split('/');
          const r = await driveUpload(token, b, { kind: 'archive', folder: `Lưu trữ ghi âm/${cls}/${sname(f.student_id)}/${parts[1]}`, name: parts[2] });
          if (byPath.has(f.path)) { await backend.setAudioPath(f.path, 'drive:' + r.id); byPath.get(f.path).audio_path = 'drive:' + r.id; }
          await backend.removeRecordings([f.path]); moved++;
          prog.textContent = `Đã chuyển ${++k}/${pick.length}...`;
        }
        toast(`Đã chuyển ${moved} ghi âm sang Google Drive.`, 5000);
      } catch (e) { toast(`Dừng ở ghi âm thứ ${k + 1}: ${e.message}. Các ghi âm đã chuyển vẫn an toàn.`, 7000); }
      files = files.filter((f, i) => !pick.slice(0, moved).includes(f)); show();
    } }, `☁️ Chuyển sang Google Drive rồi xóa khỏi máy chủ`) : null;

    out.replaceChildren(
      h('div', { class: 'meter big' }, h('div', { class: 'meter-bar' }, h('div', { style: `width:${Math.min(100, (total / FREE) * 100).toFixed(1)}%` })),
        h('span', {}, `${fmtMB(total)} / 1 GB`)),
      h('p', {}, `Lớp này có ${files.length} ghi âm, chiếm ${fmtMB(total)} (khoảng ${((total / FREE) * 100).toFixed(1)}% gói miễn phí). Trung bình mỗi ghi âm ${files.length ? Math.round(total / files.length / 1024) : 0} KB.`),
      h('div', { class: 'trow' }, 'Chọn ghi âm ', age, `: ${pick.length} file, ${fmtMB(size)}`),
      h('div', { class: 'trow' }, zip, toDrive), h('div', { class: 'trow' }, del), prog);
  };

  return panel('Dọn dung lượng máy chủ', 'Máy chủ miễn phí chứa được 1 GB file. Khi gần đầy, thầy cô tải ghi âm cũ về máy (hoặc chuyển sang Google Drive) rồi xóa khỏi máy chủ. Điểm và bài làm của học sinh vẫn giữ nguyên.',
    h('div', { class: 'trow' }, check), out);
}

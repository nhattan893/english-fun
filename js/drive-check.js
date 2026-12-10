// TRANG KIỂM TRA GOOGLE DRIVE: mở #/kiem-tra-drive trên máy học sinh (hoặc máy giáo viên) để xem
// web đang chạy bản nào, cầu nối có nhận người đang đăng nhập không, và thử gửi một file ghi âm nhỏ.
import { CONFIG } from './config.js';
import { backend } from './backend.js';
import { driveOn, driveUpload, drivePing } from './media.js';
import { h, mount } from './ui.js';

export const WEB_VERSION = '2026-12-10 (bài nói về Drive, có trang kiểm tra)';

// ghi âm im lặng 0,5 giây (WAV) để thử gửi
function silentWav() {
  const rate = 8000, n = rate / 2, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, n * 2, true);
  return new Blob([buf], { type: 'audio/wav' });
}

export async function renderDriveCheck(topbar) {
  const list = h('ul', { class: 'drive-check' });
  const line = (ok, text) => { const li = h('li', {}, (ok === null ? '⏳ ' : ok ? '✅ ' : '❌ ') + text); list.append(li); return li; };
  mount(topbar(), h('main', {}, h('h2', {}, 'Kiểm tra lưu bài sang Google Drive'), list,
    h('p', { class: 'hint' }, 'Chụp màn hình trang này gửi cho người hỗ trợ nếu có dòng ❌.')));
  line(true, 'Phiên bản web: ' + WEB_VERSION);
  if (!driveOn) return line(false, 'Web chưa có địa chỉ cầu nối Drive (DRIVE_URL trống).');
  const st = backend.currentStudent();
  line(true, 'Đang đăng nhập: ' + (st ? 'học sinh ' + st.name + (st.grade ? ' (Lớp ' + st.grade + ')' : '') : backend.mode === 'demo' ? 'chế độ dùng thử (chưa đăng nhập)' : 'giáo viên hoặc chưa đăng nhập'));
  const last = JSON.parse(localStorage.getItem('drive_last') || 'null');
  if (last) line(!last.error, 'Lần gửi bài nói gần nhất (' + new Date(last.at).toLocaleString('vi-VN') + '): ' + (last.error ? 'lỗi ' + last.error : 'đã về Drive'));
  else line(null, 'Máy này chưa gửi bài nói nào sang Drive từ khi có bản mới.');
  let l = line(null, 'Kết nối tới cầu nối...');
  try {
    const j = await (await fetch(CONFIG.DRIVE_URL + '?t=' + Date.now())).json();
    l.textContent = (j.ok && j.version >= 2 ? '✅ ' : '❌ ') + 'Cầu nối trả lời' + (j.version ? ', phiên bản ' + j.version : ', phiên bản CŨ (cần triển khai Phiên bản mới)');
  } catch (e) { l.textContent = '❌ Không kết nối được cầu nối: ' + e.message; return; }
  const token = await backend.accessToken().catch(() => null);
  if (!token) return line(false, 'Chưa đăng nhập nên không thử gửi được. Em đăng nhập rồi mở lại trang này.');
  l = line(null, 'Cầu nối kiểm tra người đăng nhập...');
  try { const p = await drivePing(token); l.textContent = '✅ Cầu nối nhận ra: ' + (p.role === 'student' ? 'học sinh ' : 'giáo viên ') + p.name; }
  catch (e) { l.textContent = '❌ Cầu nối không nhận ra người đăng nhập: ' + e.message; return; }
  l = line(null, 'Thử gửi một ghi âm nhỏ...');
  try {
    const r = await driveUpload(token, silentWav(), { section: 'speaking', grade: (st && st.grade) || 0, unit: 0, kind: 'kiem-tra', folder: 'Kiểm tra', name: 'kiem-tra-' + Date.now() + '.wav' });
    l.textContent = '✅ Đã gửi thử thành công. Thầy cô mở Drive sẽ thấy file "kiem-tra" (có thể xóa).';
    l.append(' ', h('a', { href: r.url, target: '_blank', rel: 'noopener' }, 'Mở file'));
  } catch (e) { l.textContent = '❌ Gửi thử không được: ' + e.message; }
}

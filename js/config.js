// CẤU HÌNH — chỉ cần sửa file này khi đổi máy chủ.
// Để trống SUPABASE_URL => chế độ DÙNG THỬ (dữ liệu chỉ lưu trên máy đang dùng).
export const CONFIG = {
  SUPABASE_URL: 'https://awazqrijzscgavcjysga.supabase.co',
  SUPABASE_KEY: 'sb_publishable_wtd6sLTTgGVzJXnxmPd6IA_YH7R7E6y',          // khóa công khai (anon / publishable), an toàn để đặt ở đây
  AUDIO_BUCKET: 'recordings',
  // Địa chỉ "cầu nối" Google Drive (Google Apps Script) để lưu ảnh/video bài dự án vào Drive của giáo viên.
  // Để trống: ảnh lưu nhỏ trong cơ sở dữ liệu, bài nói lưu như ghi âm thường, chưa quay video được.
  // Cách lấy địa chỉ: xem google-drive/HUONG-DAN.md
  DRIVE_URL: 'https://script.google.com/macros/s/AKfycbzkNERSal6wjBq-dHOj2cx5YY-t_YNXZr8VabgB3ZcyWwj_BVPIj-54AXKCivusFSiR/exec',
  STT_MODE: 'auto',            // auto | browser | whisper | none
  WHISPER_FALLBACK: true,
  APP_NAME: 'English Fun',
};

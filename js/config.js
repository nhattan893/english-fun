// CẤU HÌNH — chỉ cần sửa file này khi đổi máy chủ.
// Để trống SUPABASE_URL => chế độ DÙNG THỬ (dữ liệu chỉ lưu trên máy đang dùng).
export const CONFIG = {
  SUPABASE_URL: 'https://awazqrijzscgavcjysga.supabase.co',
  SUPABASE_KEY: 'sb_publishable_wtd6sLTTgGVzJXnxmPd6IA_YH7R7E6y',          // khóa công khai (anon / publishable), an toàn để đặt ở đây
  AUDIO_BUCKET: 'recordings',
  STT_MODE: 'auto',            // auto | browser | whisper | none
  WHISPER_FALLBACK: true,
  APP_NAME: 'English Fun',
};

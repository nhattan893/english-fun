// ẢNH, VIDEO và LƯU SANG GOOGLE DRIVE cho phần Dự án cuối unit.
//  - Ảnh: thu nhỏ ngay trên máy (ảnh điện thoại 3-5 MB -> khoảng 150 KB) trước khi gửi.
//  - Video: quay ngay trong web ở chất lượng vừa đủ xem (khoảng 640x480, ~5 MB mỗi phút), có giới hạn thời gian.
//  - Google Drive: web gửi file tới một "cầu nối" (Google Apps Script) chạy trên tài khoản Google của giáo viên;
//    cầu nối kiểm tra người gửi đúng là học sinh / giáo viên đã đăng nhập, rồi lưu vào thư mục Drive của giáo viên.
//    File trên Drive để riêng tư; giáo viên xem trong Bảng giáo viên (cầu nối chỉ trả file cho giáo viên).
//    Cách bật: xem google-drive/HUONG-DAN.md, rồi dán địa chỉ cầu nối vào DRIVE_URL trong js/config.js.
import { CONFIG } from './config.js';

export const driveOn = !!CONFIG.DRIVE_URL;
const IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// ---------- Ảnh ----------
export async function loadImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.decoding = 'async'; img.src = url;
    await img.decode();
    return img;
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
// Thu nhỏ ảnh: cạnh dài nhất = max điểm ảnh, nén JPEG
export function resizeImage(img, max = 1280, quality = 0.78) {
  const k = Math.min(1, max / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const w = Math.round((img.naturalWidth || img.width) * k), hgt = Math.round((img.naturalHeight || img.height) * k);
  const c = document.createElement('canvas'); c.width = w; c.height = hgt;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, hgt); g.drawImage(img, 0, 0, w, hgt);
  return new Promise(res => c.toBlob(b => res(b), 'image/jpeg', quality));
}
export const blobToDataURL = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
export const blobToBase64 = async blob => (await blobToDataURL(blob)).split(',')[1] || '';
export function base64ToBlob(b64, mime) {
  const bin = atob(b64); const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Blob([u], { type: mime });
}
export const fmtMB = n => (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + ' MB';

// ---------- Quay video / ghi âm bài giới thiệu ----------
export const canVideo = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
function pick(list) { return list.find(m => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || ''; }
const videoMime = () => pick(IOS ? ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm'] : ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']);
const audioMime = () => pick(IOS ? ['audio/mp4', 'audio/webm'] : ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']);

// Mở camera (hoặc chỉ micro). Trả về stream để hiện hình xem trước.
export async function openStream(video) {
  return navigator.mediaDevices.getUserMedia(video
    ? { video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } }, audio: { echoCancellation: true, noiseSuppression: true } }
    : { audio: { echoCancellation: true, noiseSuppression: true } });
}
export function stopStream(s) { if (s) s.getTracks().forEach(t => t.stop()); }

// Ghi từ stream; tự dừng sau maxSec giây. onTick(giây đã ghi). Trả về { stop(): Promise<{blob, mime, durationMs}> }
export function startRecording(stream, { video, maxSec = 60, onTick, onAuto } = {}) {
  const mime = video ? videoMime() : audioMime();
  const opts = video ? { videoBitsPerSecond: 600000, audioBitsPerSecond: 64000 } : { audioBitsPerSecond: 32000 };
  let rec;
  try { rec = new MediaRecorder(stream, mime ? { mimeType: mime, ...opts } : opts); } catch { rec = new MediaRecorder(stream); }
  const chunks = []; const t0 = Date.now();
  rec.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
  const done = new Promise(res => { rec.onstop = () => res(); });
  if (IOS) rec.start(); else rec.start(1000);
  let stopped = false;
  const tick = setInterval(() => {
    const s = Math.floor((Date.now() - t0) / 1000);
    onTick && onTick(s);
    if (s >= maxSec && !stopped) { onAuto && onAuto(); }
  }, 250);
  return {
    async stop() {
      if (stopped) return null; stopped = true; clearInterval(tick);
      if (rec.state !== 'inactive') rec.stop();
      await done;
      const type = (rec.mimeType || mime || (video ? 'video/mp4' : 'audio/mp4')).split(';')[0];
      return { blob: new Blob(chunks, { type }), mime: type, durationMs: Date.now() - t0 };
    },
  };
}
export const extOfMime = m => (/mp4/.test(m) ? (/audio/.test(m) ? 'm4a' : 'mp4') : /quicktime/.test(m) ? 'mov' : /webm/.test(m) ? 'webm' : /jpe?g/.test(m) ? 'jpg' : /png/.test(m) ? 'png' : /ogg/.test(m) ? 'ogg' : 'bin');

// ---------- Kho trên máy (chế độ dùng thử) ----------
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('eng_media', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('m');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
export async function localPut(key, blob) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction('m', 'readwrite'); t.objectStore('m').put(blob, key); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
export async function localGet(key) { const db = await idb(); return new Promise((res, rej) => { const r = db.transaction('m').objectStore('m').get(key); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }

// ---------- Google Drive (qua cầu nối Apps Script) ----------
// Kiểu "text/plain" và KHÔNG gắn x.upload.onprogress: gắn sự kiện upload làm trình duyệt phải "hỏi trước" (CORS preflight),
// mà Google Apps Script không trả lời kiểu hỏi đó => mọi lần gửi file đều hỏng (lỗi 12/2026: bài không về Drive).
// Vì vậy thanh tiến độ chỉ là ước lượng theo thời gian (đi chậm dần tới 90%, xong thì 100%).
function post(body, onProgress) {
  const text = JSON.stringify(body);
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open('POST', CONFIG.DRIVE_URL);
    x.setRequestHeader('Content-Type', 'text/plain;charset=utf-8');
    x.timeout = 10 * 60 * 1000;
    let tick = null;
    if (onProgress) {
      const t0 = Date.now(), guess = 3000 + text.length / 150;   // ~150 KB/giây + 3 giây máy chủ xử lý
      tick = setInterval(() => onProgress(0.9 * (1 - Math.exp(-(Date.now() - t0) / guess))), 300);
    }
    const stop = () => { if (tick) { clearInterval(tick); tick = null; } };
    x.onloadend = stop;
    x.onload = () => {
      stop(); if (onProgress) onProgress(1);
      let j = null; try { j = JSON.parse(x.responseText); } catch { /* trả về trang lỗi */ }
      if (!j) return rej(new Error('drive_bad_reply'));
      if (!j.ok) return rej(new Error(j.error || 'drive_error'));
      res(j);
    };
    x.onerror = () => rej(new Error('drive_network'));
    x.ontimeout = () => rej(new Error('drive_timeout'));
    x.send(text);
  });
}
// meta: { grade, unit, kind: photo|video|audio, folder (chỉ giáo viên: thư mục con để lưu trữ), name }
export async function driveUpload(token, blob, meta, onProgress) {
  const data = await blobToBase64(blob);
  return post({ action: 'upload', token, mime: blob.type || 'application/octet-stream', ext: extOfMime(blob.type), data, ...meta }, onProgress);
}
// Giáo viên lấy file về để xem ngay trong trang
export async function driveGet(token, id) {
  const j = await post({ action: 'get', token, id });
  return base64ToBlob(j.data, j.mime);
}
export async function drivePing(token) { return post({ action: 'ping', token }); }
export const driveView = id => `https://drive.google.com/file/d/${id}/view`;

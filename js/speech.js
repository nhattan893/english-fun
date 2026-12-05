// Âm thanh: đọc mẫu (máy đọc), ghi âm, nhận dạng lời nói.
// Nhận dạng: ưu tiên nhận dạng sẵn có của trình duyệt (miễn phí);
// nếu không có / lỗi thì dùng Whisper chạy ngay trong trình duyệt (miễn phí, tải ~40MB lần đầu).
// Nâng cấp sau: thêm một "engine" gửi file ghi âm lên máy chủ AI trả phí.

import { CONFIG } from './config.js';

// ---------- Máy đọc ----------
let voice = null;
function pickVoice() {
  const vs = speechSynthesis.getVoices();
  const en = vs.filter(v => /^en[-_]/i.test(v.lang));
  voice = en.find(v => /en[-_]US/i.test(v.lang) && /(Samantha|Google|Natural|Aria|Jenny)/i.test(v.name))
       || en.find(v => /en[-_]US/i.test(v.lang)) || en.find(v => /en[-_]GB/i.test(v.lang)) || en[0] || null;
}
if ('speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}
export const canSpeak = 'speechSynthesis' in window;

export function say(text, slow = false) {
  return new Promise(resolve => {
    if (!canSpeak) return resolve();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang : 'en-US';
    u.rate = slow ? 0.6 : 0.85;
    u.onend = u.onerror = () => resolve();
    speechSynthesis.speak(u);
    setTimeout(resolve, 8000 + text.length * 150);
  });
}

// ---------- Âm báo ----------
let actx = null;
export function beep(good = true) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = good ? [660, 880] : [300, 220];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = f; o.type = 'sine';
      g.gain.setValueAtTime(0.15, actx.currentTime + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + i * 0.12 + 0.2);
      o.connect(g); g.connect(actx.destination);
      o.start(actx.currentTime + i * 0.12); o.stop(actx.currentTime + i * 0.12 + 0.22);
    });
  } catch { /* bỏ qua */ }
}

// ---------- Ghi âm ----------
let stream = null;
async function getStream() {
  if (stream && stream.active) return stream;
  stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  return stream;
}
function pickMime() {
  const c = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return c.find(m => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
}
export const canRecord = !!(navigator.mediaDevices && window.MediaRecorder);

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const hasBrowserSTT = !!SR;

// Bắt đầu một lượt nói. Trả về đối tượng có stop() -> Promise<{blob, mime, durationMs, transcripts, engine}>
export async function startTake({ maxMs = 12000, onAutoStop } = {}) {
  const s = await getStream();
  const mime = pickMime();
  const rec = new MediaRecorder(s, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined);
  const chunks = [];
  rec.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
  const t0 = Date.now();
  rec.start();

  // nhận dạng song song bằng trình duyệt
  let transcripts = [], sttError = null, recog = null, recogDone = Promise.resolve();
  const mode = CONFIG.STT_MODE || 'auto';
  if (SR && (mode === 'auto' || mode === 'browser')) {
    recogDone = new Promise(res => {
      try {
        recog = new SR();
        recog.lang = 'en-US'; recog.interimResults = false; recog.maxAlternatives = 5; recog.continuous = true;
        recog.onresult = e => {
          const parts = [];
          for (let i = 0; i < e.results.length; i++) {
            const r = e.results[i]; const alts = [];
            for (let k = 0; k < r.length; k++) alts.push(r[k].transcript);
            parts.push(alts);
          }
          // ghép: bản tốt nhất của từng đoạn + các phương án của đoạn cuối
          const best = parts.map(p => p[0]).join(' ');
          const extra = parts.length === 1 ? parts[0].slice(1) : [];
          transcripts = [best, ...extra];
        };
        recog.onerror = e => { sttError = e.error || 'error'; };
        recog.onend = () => res();
        recog.start();
      } catch (err) { sttError = String(err); res(); }
    });
  }

  let stopped = false, timer = null;
  const stop = () => new Promise(resolve => {
    if (stopped) return resolve(null);
    stopped = true; clearTimeout(timer);
    rec.onstop = async () => {
      const blob = new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' });
      const durationMs = Date.now() - t0;
      // đợi nhận dạng trả kết quả (tối đa 2,5 giây)
      await Promise.race([recogDone, new Promise(r => setTimeout(r, 2500))]);
      let engine = transcripts.length ? 'browser' : null;
      if (!transcripts.length && (mode === 'auto' || mode === 'whisper') && CONFIG.WHISPER_FALLBACK !== false) {
        try {
          const t = await whisperTranscribe(blob);
          if (t) { transcripts = [t]; engine = 'whisper-local'; }
        } catch (err) { sttError = sttError || 'whisper:' + err.message; }
      }
      resolve({ blob, mime: blob.type, durationMs, transcripts, engine, sttError });
    };
    try { recog && recog.stop(); } catch {}
    setTimeout(() => rec.state !== 'inactive' && rec.stop(), 300);
  });
  timer = setTimeout(() => { onAutoStop && onAutoStop(); }, maxMs);
  return { stop };
}

// ---------- Whisper chạy trong trình duyệt (dự phòng) ----------
let whisperPipe = null;
export let whisperStatus = 'idle';
async function whisperTranscribe(blob) {
  if (!whisperPipe) {
    whisperStatus = 'loading';
    const { pipeline } = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.1');
    whisperPipe = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en');
    whisperStatus = 'ready';
  }
  const buf = await blob.arrayBuffer();
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const decoded = await ctx.decodeAudioData(buf);
  const off = new OfflineAudioContext(1, Math.ceil(decoded.duration * 16000), 16000);
  const src = off.createBufferSource(); src.buffer = decoded; src.connect(off.destination); src.start();
  const rendered = await off.startRendering();
  ctx.close && ctx.close();
  const out = await whisperPipe(rendered.getChannelData(0));
  return (out && out.text || '').trim();
}

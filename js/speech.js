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

// ---------- Giọng đọc tạo sẵn (tự nhiên hơn máy đọc) ----------
// Mỗi unit có bảng audio/voice/<lớp-unit>.json: { vai: { câu: file mp3 } }, tạo bằng tools/voices/make-voices.py.
// Câu nào có file thì phát file; không có thì dùng máy đọc của trình duyệt như cũ.
const VOICE_DIR = 'audio/voice/';
const packs = {};          // khóa unit -> Promise bảng câu
let voiceIndex = {};       // gộp các bảng đã tải: vai -> câu -> file
const norm = t => String(t).replace(/\s+/g, ' ').trim();
export function loadVoicePack(key) {
  if (!packs[key]) packs[key] = fetch(VOICE_DIR + key + '.json').then(r => (r.ok ? r.json() : {})).catch(() => ({}))
    .then(ix => { for (const v in ix) voiceIndex[v] = Object.assign(voiceIndex[v] || {}, ix[v]); return ix; });
  return packs[key];
}
const waitPacks = () => Promise.race([Promise.all(Object.values(packs)), new Promise(r => setTimeout(r, 1500))]);
function fileFor(text, voice) {
  const t = norm(text);
  return (voiceIndex[voice || 'teacher'] || {})[t] || (voiceIndex.teacher || {})[t] || null;
}

// Một thẻ <audio> dùng chung: iPhone chỉ cho phát tiếng sau lần chạm đầu tiên, nên "mở khóa" nó ngay lần chạm đầu.
const player = typeof Audio !== 'undefined' ? new Audio() : null;
let playing = null;        // hàm dừng lượt đang đọc
if (player) {
  player.preload = 'auto';
  const unlock = () => {
    document.removeEventListener('pointerdown', unlock, true);
    if (player.src) return;
    player.src = VOICE_DIR + 'silence.mp3';
    player.play().catch(() => {});
  };
  document.addEventListener('pointerdown', unlock, true);
}
export function stopSpeaking() {
  if (playing) playing();
  if (canSpeak) speechSynthesis.cancel();
}

function playFile(file, slow) { return playSrc(VOICE_DIR + file, slow ? 0.75 : 1); }
function playSrc(src, rate) {
  return new Promise(resolve => {
    stopSpeaking();
    let done = false;
    const end = () => { if (done) return; done = true; playing = null; player.onended = player.onerror = null; resolve(true); };
    playing = () => { player.pause(); end(); };
    player.onended = end;
    player.onerror = () => { if (!done) { done = true; playing = null; resolve(false); } };
    player.src = src;
    player.preservesPitch = player.webkitPreservesPitch = true;
    player.playbackRate = rate;
    player.play().catch(() => { if (!done) { done = true; playing = null; resolve(false); } });
    setTimeout(end, 20000);
  });
}

// voice: vai đọc (tools/voices/voices.json); pitch: độ cao giọng máy đọc khi phải dùng dự phòng
export async function say(text, slow = false, opts = {}) {
  if (player && Object.keys(packs).length) {
    if (!fileFor(text, opts.voice)) await waitPacks();
    const f = fileFor(text, opts.voice);
    if (f && await playFile(f, slow)) return;
  }
  return sayTTS(text, slow, opts);
}

// Tách lời thành từng câu theo . ! ? (không tách "Mr." "Mrs." "Ms." "Dr.")
export function sentences(text) {
  const t = String(text).replace(/\b(Mr|Mrs|Ms|Dr|St)\./gi, '$1\u2024');
  return (t.match(/[^.!?…]+(?:[.!?…]+["')\]]*|$)/g) || [t])
    .map(x => x.trim().replace(/\u2024/g, '.')).filter(x => /[a-z0-9]/i.test(x));
}

function sayTTS(text, slow, opts) {
  return new Promise(resolve => {
    if (!canSpeak) return resolve();
    stopSpeaking();
    // máy đọc đọc "Ha ha" rất máy móc: bỏ đi, chỉ đọc phần lời
    const t = String(text).replace(/\b(ha|he|hee|hi)(?:[\s,-]+\1)+\b[!.]?\s*/gi, '').trim() || text;
    // Đọc từng câu một (máy đọc hay đọc liền nhiều câu không nghỉ): "Hello! My name is Nam." -> 2 lượt, nghỉ giữa
    const parts = sentences(t);
    let i = 0, over = false;
    const finish = () => { if (!over) { over = true; resolve(); } };
    const next = () => {
      if (over) return;
      if (i >= parts.length) return finish();
      const u = new SpeechSynthesisUtterance(parts[i++]);
      if (voice) u.voice = voice;
      u.lang = voice ? voice.lang : 'en-US';
      u.rate = slow ? 0.6 : 0.85;
      if (opts.pitch) u.pitch = opts.pitch;   // giọng nhân vật: trẻ em cao hơn
      u.onend = () => (i < parts.length ? setTimeout(next, slow ? 450 : 300) : finish());
      u.onerror = finish;
      speechSynthesis.speak(u);
    };
    playing = () => { playing = null; finish(); };
    next();
    setTimeout(finish, 8000 + t.length * 150 + parts.length * 500);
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
const IOS_UA = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// Trình duyệt nằm trong ứng dụng khác (Zalo, Facebook, Messenger...): thường không cho dùng micro / nhận dạng giọng nói
export const inAppBrowser = /Zalo|FBAN|FBAV|FB_IAB|FBIOS|Instagram|Line\/|Messenger|TikTok|musical_ly|Snapchat/i.test(navigator.userAgent);
export const isIOSDevice = IOS_UA;
function pickMime() {
  // iPhone: ưu tiên mp4 (nghe lại được trên mọi máy); máy khác: webm
  const c = IOS_UA ? ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm']
                   : ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return c.find(m => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
}
export const canRecord = !!(navigator.mediaDevices && window.MediaRecorder);

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const hasBrowserSTT = !!SR;

export const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);   // iPad đời mới báo là Mac
const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// Máy này đã từng bị nhận dạng giọng nói làm hỏng ghi âm (hoặc nhận dạng không dùng được) chưa.
// Nếu có: các lần sau chỉ ghi âm, để bài nói luôn được lưu cho giáo viên chấm.
const SR_OFF_KEY = 'eng_sr_off';
// ghi nhớ 3 ngày rồi thử lại (ví dụ phụ huynh đã bật Siri hoặc cập nhật máy)
const srOff = () => { try { return Date.now() - Number(localStorage.getItem(SR_OFF_KEY) || 0) < 3 * 864e5; } catch { return false; } };
const setSrOff = () => { try { localStorage.setItem(SR_OFF_KEY, String(Date.now())); } catch {} };

// Kiểm tra file ghi âm có tiếng hay im lặng hoàn toàn (null = không kiểm tra được)
async function isSilent(blob) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    ctx.close && ctx.close();
    const d = buf.getChannelData(0); let peak = 0;
    for (let i = 0; i < d.length; i += 16) { const v = Math.abs(d[i]); if (v > peak) peak = v; }
    return peak < 0.01;
  } catch { return null; }
}

// Bắt đầu một lượt nói. Trả về đối tượng có stop() -> Promise<{blob, mime, durationMs, transcripts, engine}>
// Trên điện thoại, ghi âm và nhận dạng giọng nói dễ tranh nhau micro. Cách làm:
//  - Chạy song song (Chrome máy tính mới cho nhận dạng dùng chung luồng micro: start(track)).
//  - Nếu trên máy này nhận dạng làm ghi âm bị câm, hoặc báo lỗi micro / không được phép,
//    thì ghi nhớ và từ lần sau chỉ ghi âm (bài nói vẫn lưu cho giáo viên chấm).
// lang: ngôn ngữ nhận dạng (mặc định tiếng Anh; phản hồi của phụ huynh dùng 'vi-VN', khi đó không dùng Whisper tiếng Anh)
export async function startTake({ maxMs = 12000, onAutoStop, lang = 'en-US' } = {}) {
  let s = await getStream();
  if (!s.getAudioTracks().some(t => t.readyState === 'live')) { stream = null; s = await getStream(); }
  const track = s.getAudioTracks()[0];
  const mime = pickMime();
  let rec;
  try { rec = new MediaRecorder(s, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined); }
  catch { rec = new MediaRecorder(s); }
  const chunks = [];
  rec.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
  const t0 = Date.now();
  if (isIOS) rec.start(); else rec.start(1000);   // lấy dữ liệu từng giây (trừ iPhone: ghép đoạn dễ hỏng file)

  // nhận dạng bằng trình duyệt
  let transcripts = [], sttError = null, recog = null, recogDone = Promise.resolve();
  const mode = CONFIG.STT_MODE || 'auto';
  if (SR && (mode === 'auto' || mode === 'browser') && !srOff()) {
    recogDone = new Promise(res => {
      try {
        recog = new SR();
        recog.lang = lang; recog.interimResults = false; recog.maxAlternatives = 5; recog.continuous = true;
        recog.onresult = e => {
          const parts = [];
          for (let i = 0; i < e.results.length; i++) {
            const r = e.results[i]; const alts = [];
            for (let k = 0; k < r.length; k++) alts.push(r[k].transcript);
            parts.push(alts);
          }
          // Máy thường đoán ra 3-5 cách nghe cho mỗi đoạn. Giữ hết để bộ chấm chọn cách gần câu mẫu nhất:
          // bản tốt nhất của từng đoạn, rồi lần lượt thay một đoạn bằng từng cách nghe khác của đoạn đó.
          const best = parts.map(p => p[0]);
          const all = [best.join(' ')];
          parts.forEach((p, i) => p.slice(1).forEach(alt => { const c = best.slice(); c[i] = alt; all.push(c.join(' ')); }));
          transcripts = [...new Set(all.map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean))].slice(0, 12);
        };
        recog.onerror = e => { sttError = e.error || 'error'; };
        recog.onend = () => res();
        let started = false;
        if (track) { try { recog.start(track); started = true; } catch { /* trình duyệt chưa hỗ trợ */ } }
        if (!started) recog.start();
      } catch (err) { sttError = String(err); recog = null; res(); }
    });
  }

  let stopped = false, timer = null;
  const stop = () => new Promise(resolve => {
    if (stopped) return resolve(null);
    stopped = true; clearTimeout(timer);
    let finished = false;
    const finish = async () => {
      if (finished) return; finished = true;
      const type = (rec.mimeType || mime || (chunks[0] && chunks[0].type) || 'audio/webm');
      const blob = new Blob(chunks, { type });
      const durationMs = Date.now() - t0;
      // đợi nhận dạng trả kết quả (tối đa 2,5 giây)
      await Promise.race([recogDone, new Promise(r => setTimeout(r, 2500))]);
      let engine = transcripts.length ? 'browser' : null;
      // nhận dạng không dùng được trên máy này (lỗi micro, bị chặn, iPhone chưa bật Siri) => lần sau chỉ ghi âm
      if (/audio-capture|not-allowed|service-not-allowed/.test(sttError || '')) setSrOff();
      const silent = blob.size ? await isSilent(blob) : true;
      if (silent && transcripts.length) setSrOff();   // máy nghe ra chữ mà file ghi âm câm => tranh micro: lần sau chỉ ghi âm
      // Whisper trong trình duyệt nặng (~40 MB): chỉ dùng trên máy tính, và tối đa 25 giây
      if (!transcripts.length && !isMobile && /^en/.test(lang) && (mode === 'auto' || mode === 'whisper') && CONFIG.WHISPER_FALLBACK !== false) {
        try {
          const t = await Promise.race([whisperTranscribe(blob), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 25000))]);
          if (t) { transcripts = [t]; engine = 'whisper-local'; }
        } catch (err) { sttError = sttError || 'whisper:' + err.message; }
      }
      resolve({ blob, mime: blob.type, durationMs, transcripts, engine, sttError, silent });
    };
    rec.onstop = finish;
    try { recog && recog.stop(); } catch {}
    setTimeout(() => { try { rec.state !== 'inactive' ? rec.stop() : finish(); } catch { finish(); } }, 300);
    setTimeout(finish, 3000);   // một số máy không báo "đã dừng": vẫn trả kết quả
  });
  timer = setTimeout(() => { onAutoStop && onAutoStop(); }, maxMs);
  return { stop };
}

// ---------- Nghe lại giọng của em ----------
// Tắt micro khi không ghi âm. Trên iPhone, lúc micro còn mở thì tiếng phát ra bị nhỏ đi rất nhiều
// (lỗi của Safari), nên trước khi bé nghe lại giọng mình hoặc nghe mẫu thì đóng micro; lần nói sau mở lại.
export function releaseMic() {
  if (stream) { try { stream.getTracks().forEach(t => t.stop()); } catch {} stream = null; }
}
let ownUrl = null;
// Phát lại bản ghi âm của em (dùng chung thẻ <audio> đã "mở khóa" để iPhone cho phát)
export function playBlob(blob) {
  if (!player || !blob || !blob.size) return Promise.resolve(false);
  stopSpeaking();
  if (IOS_UA) releaseMic();
  if (ownUrl) URL.revokeObjectURL(ownUrl);
  ownUrl = URL.createObjectURL(blob);
  return playSrc(ownUrl, 1);
}
// Nghe mẫu từ khu nghe lại: trên iPhone cũng đóng micro trước để tiếng mẫu đủ to
export function sayModel(text, opts) {
  if (IOS_UA) releaseMic();
  return say(text, false, opts || {});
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

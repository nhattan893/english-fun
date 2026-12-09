// DỰ ÁN CUỐI UNIT (phía học sinh): 1) chụp ảnh / vẽ tranh  2) viết vài câu  3) quay video hoặc ghi âm giới thiệu  4) nộp bài.
// Nội dung: content/projects.js. Bài nộp lưu thành MỘT dòng trong bảng attempts (activity 'project'):
//   transcript   = câu em viết
//   alternatives = { photo, thumb, video, sentences, review } (ảnh/video nằm trên Google Drive nếu đã bật cầu nối)
//   audio_path   = ghi âm bài nói (nếu em chỉ ghi âm, không quay video)
// Không cần sửa cơ sở dữ liệu.
import { backend } from './backend.js';
import { say, beep, stopSpeaking, inAppBrowser, isIOSDevice } from './speech.js';
import { h, mount, toast, starsEl } from './ui.js';
import { rubricOf } from '../content/projects.js';
import {
  driveOn, driveUpload, loadImage, resizeImage, blobToDataURL, canVideo, openStream, stopStream, startRecording,
  localPut, localGet, fmtMB, driveView,
} from './media.js';

let X = null;   // { topbar, record } do app.js truyền vào
export function initProject(ctx) { X = ctx; }

const back = (grade, u) => `#/unit/${grade}/${u.u}`;
const MAX_UPLOAD = 30 * 1048576;          // video có sẵn trong máy: tối đa 30 MB
const draftKey = (g, u) => `eng_proj_${g}-${u}`;
const sentencesOf = t => (t || '').replace(/([.!?])\s+/g, '$1\n').split(/\n+/).map(s => s.trim()).filter(s => /[a-z]/i.test(s));
const videoAllowed = p => p.present.video && canVideo && (driveOn || backend.mode === 'demo');

// ---------- Trang unit: "Dự án cuối unit" gồm dự án nói và dự án viết ----------
export function projectCard(grade, u, p, done) {
  const card = (href, icon, name, en, ok) => h('a', { class: 'act proj', href },
    h('div', { class: 'icon' }, icon),
    h('div', {}, h('div', { class: 'name' }, name), h('div', { class: 'en' }, en)),
    ok ? h('span', { class: 'new done' }, '✓ Đã nộp') : h('span', { class: 'new' }, 'Làm dự án'));
  return h('section', { class: 'proj-path' },
    h('div', { class: 'path-head small' }, h('div', { class: 'path-pic' }, '🏆'), h('div', {}, h('b', {}, 'Dự án cuối unit'), h('div', { class: 'hint' }, 'Dùng tiếng Anh làm sản phẩm của chính em'))),
    h('div', { class: 'acts' },
      card(`#/act/${grade}/${u.u}/project`, '🎤', 'Dự án nói: ' + p.title, p.vi + ' · chụp ảnh, quay video giới thiệu', done.speak),
      p.writing ? card(`#/act/${grade}/${u.u}/project_write`, p.writing.icon || '✍️', 'Dự án viết: ' + p.writing.title, p.writing.vi + ' · viết trên giấy, chụp ảnh, trang trí', done.write) : null));
}

// ---------- Ảnh poster: ảnh + các câu em viết ----------
function posterEl(photoUrl, text, title) {
  const ss = sentencesOf(text);
  return h('div', { class: 'poster' },
    h('div', { class: 'poster-title' }, title),
    photoUrl ? h('img', { src: photoUrl, alt: 'Ảnh của em' }) : h('div', { class: 'poster-empty' }, '🖼️'),
    ss.length ? h('div', { class: 'poster-text' }, ...ss.map(s => h('p', {}, s))) : null);
}
const stepsBar = k => h('div', { class: 'psteps' }, ...['📷 Ảnh', '✏️ Viết', '🎤 Nói', '📤 Nộp'].map((l, i) => h('span', { class: i < k ? 'ok' : i === k ? 'on' : '' }, l)));

// ---------- Trang dự án ----------
export async function renderProject(grade, u, p) {
  mount(X.topbar(back(grade, u)), h('main', { class: 'center-page' }, h('p', {}, 'Đang mở dự án...')));
  let mine = [];
  try { mine = await backend.myProjects(grade, u.u); } catch (e) { console.warn(e); }
  const last = mine[0];
  const S = { photo: null, photoUrl: null, text: localStorage.getItem(draftKey(grade, u.u)) || '', media: null, mode: videoAllowed(p) ? 'video' : 'audio' };

  const intro = () => mount(X.topbar(back(grade, u)), h('main', { class: 'center-page' },
    h('div', { class: 'big-emoji' }, p.icon || '🎨'), h('h2', {}, p.title), h('p', { class: 'hint' }, p.vi),
    h('p', {}, p.intro),
    h('ol', { class: 'plist' },
      p.photo ? h('li', {}, '📷 ', p.photo.ask) : null,
      p.write ? h('li', {}, '✏️ ', p.write.ask) : null,
      h('li', {}, videoAllowed(p) ? '🎥 ' : '🎤 ', p.present.ask),
      h('li', {}, '📤 Nộp bài. Thầy cô sẽ xem và gửi lời khen cho em!')),
    last ? h('button', { class: 'big', onclick: () => showSubmitted(last) }, '👀 Xem bài em đã nộp') : null,
    h('button', { class: 'big primary', onclick: () => (p.photo ? photoStep() : p.write ? writeStep() : presentStep()) }, last ? '↻ Làm bài mới' : '▶ Bắt đầu')));

  // ----- Bài đã nộp + lời khen của thầy cô -----
  const showSubmitted = a => {
    const al = a.alternatives || {}; const rv = al.review;
    const img = al.thumb || (al.photo && al.photo.data) || null;
    mount(X.topbar(back(grade, u)), h('main', {},
      h('div', { class: 'act-head' }, h('span', { class: 'ah-t' }, '🎨 Bài dự án của em'), h('span', { class: 'count' }, new Date(a.created_at).toLocaleDateString('vi-VN'))),
      posterEl(img, a.transcript, p.title),
      h('p', { class: 'hint center' }, al.video ? '🎥 Em đã gửi video giới thiệu.' : a.audio_path ? '🎤 Em đã gửi bài nói.' : ''),
      rv ? h('div', { class: 'card praise' }, h('div', { class: 'big-emoji' }, '🏅'), h('h3', {}, 'Lời khen của thầy cô'),
        starsEl(Math.round((a.teacher_score ?? 0) * 3)),
        rv.praise ? h('p', { class: 'praise-text' }, rv.praise) : null,
        rv.comment ? h('p', {}, rv.comment) : null)
        : h('div', { class: 'card' }, h('p', {}, '⏳ Thầy cô đang xem bài của em. Em quay lại sau nhé!')),
      h('div', { class: 'nav' }, h('a', { class: 'big', href: back(grade, u) }, '← Về bài học'),
        h('button', { class: 'big primary', onclick: () => (p.photo ? photoStep() : writeStep()) }, '↻ Làm bài mới'))));
    if (rv && rv.praise) say(rv.praise.replace(/\(.*\)|[^\x20-\x7e]/g, ''), false);
  };

  // ----- Bước 1: ảnh -----
  const photoStep = () => {
    const input = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      try {
        const img = await loadImage(f);
        S.photo = await resizeImage(img, driveOn ? 1600 : 900, driveOn ? 0.82 : 0.72);
        S.thumb = await blobToDataURL(await resizeImage(img, 360, 0.7));
        if (S.photoUrl) URL.revokeObjectURL(S.photoUrl);
        S.photoUrl = URL.createObjectURL(S.photo);
        photoStep();
      } catch (err) { console.warn(err); toast('Không mở được ảnh này. Em chọn ảnh khác nhé.', 4000); }
    } });
    mount(X.topbar(back(grade, u)), h('main', {},
      stepsBar(0), h('div', { class: 'act-head' }, h('span', { class: 'ah-t' }, '📷 Ảnh cho poster')),
      h('p', { class: 'tip' }, p.photo.ask, h('br'), h('span', { class: 'hint' }, p.photo.tip)),
      posterEl(S.photoUrl, '', p.title),
      h('div', { class: 'row center' }, input,
        h('button', { class: 'big' + (S.photo ? '' : ' primary'), onclick: () => input.click() }, S.photo ? '🔄 Chọn ảnh khác' : '📷 Chụp ảnh / chọn ảnh')),
      h('div', { class: 'nav' },
        S.photo ? null : h('button', { class: 'linklike', onclick: writeStep }, 'Bỏ qua bước này'),
        h('button', { class: 'big primary', disabled: !S.photo, onclick: writeStep }, p.write ? 'Tiếp: Viết ➜' : 'Tiếp: Nói ➜'))));
  };

  // ----- Bước 2: viết -----
  const writeStep = () => {
    if (!p.write) return presentStep();
    const W = p.write;
    const ta = h('textarea', { class: 'pwrite', rows: 4, placeholder: 'This is my family...', autocapitalize: 'sentences', spellcheck: 'false' });
    ta.value = S.text;
    const poster = h('div', {});
    const msg = h('div', { class: 'result' });
    const redraw = () => { S.text = ta.value; localStorage.setItem(draftKey(grade, u.u), S.text); poster.replaceChildren(posterEl(S.photoUrl, S.text, p.title)); next.disabled = !sentencesOf(S.text).length; };
    ta.addEventListener('input', redraw);
    const insert = w => {
      const v = ta.value, at = ta.selectionStart ?? v.length;
      const pre = v.slice(0, at), post = v.slice(at);
      const sp = pre && !/\s$/.test(pre) ? ' ' : '';
      ta.value = pre + sp + w + (post.startsWith(' ') ? '' : ' ') + post;
      const pos = (pre + sp + w + ' ').length; ta.focus(); ta.setSelectionRange(pos, pos); redraw();
    };
    const check = () => {
      const ss = sentencesOf(ta.value);
      const onTopic = ss.filter(s => W.ideas.some(group => group.some(k => (k instanceof RegExp ? k.test(s.toLowerCase()) : new RegExp('\\b' + k + '\\b', 'i').test(s)))));
      const capOk = ss.every(s => /^[A-Z]/.test(s)), dotOk = ss.every(s => /[.!?]$/.test(s));
      const tips = [];
      if (ss.length < W.min) tips.push(`Em viết thêm ${W.min - ss.length} câu nữa nhé (cần ít nhất ${W.min} câu).`);
      if (ss.length && onTopic.length < ss.length) tips.push('Có câu chưa nói về gia đình em. Em thử dùng các từ gợi ý nhé.');
      if (!capOk) tips.push('Nhớ viết hoa chữ cái đầu câu.');
      if (!dotOk) tips.push('Nhớ đặt dấu chấm (.) cuối câu.');
      const good = ss.length >= W.min && !tips.length;
      beep(good);
      msg.replaceChildren(h('div', { class: 'fb ' + (good ? 's3' : 's1') },
        h('p', { class: 'msg' }, good ? `🌟 Tuyệt! Em viết được ${ss.length} câu.` : `✏️ Em viết được ${ss.length} câu.`),
        ...tips.map(t => h('p', {}, '💡 ' + t))));
    };
    const next = h('button', { class: 'big primary', onclick: presentStep }, 'Tiếp: Nói ➜');
    mount(X.topbar(back(grade, u)), h('main', {},
      stepsBar(1), h('div', { class: 'act-head' }, h('span', { class: 'ah-t' }, '✏️ Viết về bức ảnh')),
      h('p', { class: 'tip' }, W.ask),
      poster,
      h('div', { class: 'frames' }, h('b', {}, 'Khung câu: '), ...W.frames.map(f => h('span', { class: 'frame' }, f))),
      ta,
      h('div', { class: 'bank' }, ...W.bank.map(w => h('button', { class: 'chip', onclick: () => insert(w) }, w)),
        h('button', { class: 'chip dot', onclick: () => { ta.value = ta.value.replace(/\s+$/, '') + '. '; redraw(); ta.focus(); } }, '.')),
      h('div', { class: 'row center' },
        h('button', { class: 'sound', onclick: () => { const t = sentencesOf(ta.value).join(' '); t ? say(t) : toast('Em viết câu trước nhé.'); } }, '🔊 Nghe câu em viết'),
        h('button', { class: 'sound', onclick: check }, '✅ Kiểm tra'),
        h('button', { class: 'hint', onclick: e => e.currentTarget.replaceWith(h('div', { class: 'model' }, '📝 Bài mẫu: ', ...W.example.map(s => h('div', {}, s)))) }, 'Xem bài mẫu')),
      msg,
      h('div', { class: 'nav' }, h('button', { class: 'big', onclick: () => (p.photo ? photoStep() : intro()) }, '←'), next)));
    redraw();
  };

  // ----- Bước 3: quay video / ghi âm -----
  let stream = null;
  const closeStream = () => { stopStream(stream); stream = null; };
  window.addEventListener('hashchange', closeStream, { once: true });
  const presentStep = async () => {
    const P = p.present; const isVideo = S.mode === 'video';
    const preview = h('video', { class: 'cam', playsinline: true, autoplay: true, muted: true });
    preview.muted = true;
    const timer = h('div', { class: 'timer' }, `0:00 / ${Math.floor(P.maxSec / 60)}:${String(P.maxSec % 60).padStart(2, '0')}`);
    const recBtn = h('button', { class: 'mic big-rec' }, h('span', { class: 'ico' }, isVideo ? '⏺️' : '🎤'), h('span', {}, isVideo ? 'Bấm để quay' : 'Bấm để ghi âm'));
    const fileIn = h('input', { type: 'file', accept: 'video/*', hidden: true, onchange: e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      if (f.size > MAX_UPLOAD) return toast(`Video này nặng ${fmtMB(f.size)}, quá lớn. Em quay ngay trong web nhé (video sẽ nhẹ hơn).`, 6000);
      closeStream(); S.media = { blob: f, mime: f.type || 'video/mp4', durationMs: null, video: true }; reviewTake();
    } });
    const modeSw = videoAllowed(p) ? h('div', { class: 'pseg' },
      h('button', { class: isVideo ? 'on' : '', onclick: () => { if (!isVideo) { S.mode = 'video'; closeStream(); presentStep(); } } }, '🎥 Quay video'),
      h('button', { class: !isVideo ? 'on' : '', onclick: () => { if (isVideo) { S.mode = 'audio'; closeStream(); presentStep(); } } }, '🎤 Chỉ ghi âm')) :
      (P.video && !driveOn ? h('p', { class: 'hint center' }, '🎤 Thầy cô chưa bật lưu video, em ghi âm bài giới thiệu nhé.') : null);
    mount(X.topbar(back(grade, u)), h('main', {},
      stepsBar(2), h('div', { class: 'act-head' }, h('span', { class: 'ah-t' }, (isVideo ? '🎥 ' : '🎤 ') + 'Giới thiệu poster')),
      h('p', { class: 'tip' }, P.ask), modeSw,
      h('div', { class: 'present' + (isVideo ? ' with-cam' : '') },
        isVideo ? h('div', { class: 'cam-box' }, preview, timer) : null,
        h('div', { class: 'prompt' }, posterEl(S.photoUrl, S.text, p.title),
          h('div', { class: 'outline' }, h('b', {}, 'Em có thể nói:'), ...P.steps.map(s => h('div', {}, '• ' + s))))),
      isVideo ? null : timer,
      h('div', { class: 'row center' }, recBtn),
      isVideo ? h('div', { class: 'row center' }, fileIn, h('button', { class: 'linklike', onclick: () => fileIn.click() }, 'Hoặc chọn video có sẵn trong máy')) : null,
      h('div', { class: 'nav' }, h('button', { class: 'big', onclick: () => { closeStream(); writeStep(); } }, '←'))));
    if (isVideo) {
      try { if (!stream) stream = await openStream(true); preview.srcObject = stream; preview.play().catch(() => {}); }
      catch (e) { camError(e); }
    }
    let take = null;
    const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const stop = async () => {
      if (!take) return; const t = take; take = null;
      recBtn.disabled = true;
      const r = await t.stop();
      if (!isVideo) closeStream();
      if (!r || !r.blob.size) { toast('Chưa ghi được. Em thử lại nhé.'); return presentStep(); }
      S.media = { ...r, video: isVideo }; closeStream(); reviewTake();
    };
    recBtn.addEventListener('click', async () => {
      if (take) return stop();
      stopSpeaking();
      try {
        if (!stream) stream = await openStream(isVideo);
        if (isVideo && !preview.srcObject) { preview.srcObject = stream; preview.play().catch(() => {}); }
        take = startRecording(stream, { video: isVideo, maxSec: P.maxSec, onTick: s => { timer.textContent = `${fmt(s)} / ${fmt(P.maxSec)}`; timer.classList.toggle('near', P.maxSec - s <= 10); }, onAuto: stop });
        recBtn.classList.add('rec'); recBtn.lastChild.textContent = 'Đang ' + (isVideo ? 'quay' : 'ghi') + '... bấm để dừng';
      } catch (e) { take = null; camError(e); }
    });
  };
  const camError = e => {
    console.warn(e);
    const denied = /denied|NotAllowed|Permission/i.test(e.name + e.message);
    toast(inAppBrowser ? 'Ứng dụng này chặn camera/micro. Hãy mở web bằng ' + (isIOSDevice ? 'Safari' : 'Chrome') + ' nhé.'
      : denied ? (isIOSDevice ? 'Web chưa được dùng camera/micro. Bấm "aA" trên thanh địa chỉ Safari > Cài đặt trang web > cho phép Camera và Micrô, rồi tải lại trang.' : 'Em cần bấm "Cho phép" dùng camera và micro nhé.')
      : 'Không mở được camera/micro: ' + e.message, 8000);
  };
  const reviewTake = () => {
    const url = URL.createObjectURL(S.media.blob);
    const player = S.media.video ? h('video', { class: 'cam', controls: true, playsinline: true, src: url }) : h('audio', { controls: true, src: url });
    mount(X.topbar(back(grade, u)), h('main', {},
      stepsBar(2), h('div', { class: 'act-head' }, h('span', { class: 'ah-t' }, S.media.video ? '🎥 Xem lại video' : '🎤 Nghe lại bài nói')),
      h('p', { class: 'tip' }, 'Em xem lại nhé. Nếu chưa ưng, em làm lại bao nhiêu lần cũng được!'),
      h('div', { class: 'center' }, player),
      h('p', { class: 'hint center' }, S.media.durationMs ? `Dài ${Math.round(S.media.durationMs / 1000)} giây · ` : '', fmtMB(S.media.blob.size)),
      h('div', { class: 'nav' }, h('button', { class: 'big', onclick: () => { URL.revokeObjectURL(url); S.media = null; presentStep(); } }, '↻ Làm lại'),
        h('button', { class: 'big primary', onclick: submitStep }, 'Dùng bài này ✓'))));
  };

  // ----- Bước 4: nộp -----
  const submitStep = () => {
    const bar = h('div', { class: 'bar' }, h('div', { style: 'width:0%' }));
    const status = h('p', { class: 'hint center' });
    const go = h('button', { class: 'big primary', onclick: async () => {
      go.disabled = true;
      try { await submit((txt, f) => { status.textContent = txt; if (f != null) bar.firstChild.style.width = Math.round(f * 100) + '%'; }); doneScreen(); }
      catch (e) {
        console.warn(e); go.disabled = false;
        status.textContent = '';
        toast(/drive_network|drive_timeout|Failed to fetch|network/i.test(e.message) ? 'Mạng yếu nên chưa gửi được. Em kiểm tra mạng rồi bấm "Nộp bài" lần nữa nhé.' : 'Chưa gửi được bài: ' + e.message, 7000);
      }
    } }, '📤 Nộp bài cho thầy cô');
    mount(X.topbar(back(grade, u)), h('main', {},
      stepsBar(3), h('div', { class: 'act-head' }, h('span', { class: 'ah-t' }, '📤 Nộp bài')),
      posterEl(S.photoUrl, S.text, p.title),
      h('p', { class: 'center' }, S.media ? (S.media.video ? '🎥 Có video giới thiệu' : '🎤 Có bài nói') : '⚠️ Chưa có bài nói'),
      bar, status,
      h('div', { class: 'nav' }, h('button', { class: 'big', onclick: () => (S.media ? reviewTake() : presentStep()) }, '←'), go)));
  };
  const submit = async report => {
    const st = backend.currentStudent();
    const al = { v: 1, sentences: sentencesOf(S.text).length, thumb: S.thumb || null, photo: null, video: null };
    const token = await backend.accessToken();
    const stamp = Date.now().toString(36);
    const store = async (blob, kind, from, to) => {
      if (backend.mode === 'demo') { const key = `${st.id}/${grade}-${u.u}/${kind}-${stamp}`; await localPut(key, blob); return { where: 'local', key, mime: blob.type, size: blob.size }; }
      const r = await driveUpload(token, blob, { grade, unit: u.u, kind }, f => report(null, from + (to - from) * f));
      return { where: 'drive', id: r.id, mime: blob.type, size: blob.size };
    };
    if (S.photo) {
      report('Đang gửi ảnh...', 0.05);
      al.photo = driveOn || backend.mode === 'demo' ? await store(S.photo, 'photo', 0.05, 0.25) : { where: 'inline', data: await blobToDataURL(S.photo), mime: S.photo.type, size: S.photo.size };
    }
    let audio = null;
    if (S.media && S.media.video) {
      report('Đang gửi video... (đừng tắt trang nhé)', 0.25);
      al.video = await store(S.media.blob, 'video', 0.25, 0.95);
    } else if (S.media) {
      audio = { blob: S.media.blob };   // ghi âm: lưu như các bài nói khác
    }
    report('Đang lưu bài...', 0.96);
    const row = { grade, unit: u.u, activity: 'project', item_index: 0, prompt: p.title, expected: null, transcript: S.text.trim() || null,
      alternatives: al, engine: 'project', auto_score: null, support_level: 0, duration_ms: S.media && S.media.durationMs ? Math.round(S.media.durationMs) : null };
    const saved = await backend.saveAttempt(row, audio);
    X.record(row);
    if (audio && !saved.audio_path && !saved.audio_pending) throw new Error('Chưa gửi được ghi âm');
    report('Xong!', 1);
    localStorage.removeItem(draftKey(grade, u.u));
  };
  const doneScreen = () => {
    beep(true); say('Great job! Thank you!', false);
    mount(X.topbar(back(grade, u)), h('main', { class: 'center-page' },
      h('div', { class: 'big-emoji' }, '🎉'), h('h2', {}, 'Em đã nộp dự án!'),
      h('p', {}, 'Thầy cô sẽ xem bài và gửi lời khen cho em. Em quay lại đây để đọc lời khen nhé!'),
      posterEl(S.photoUrl, S.text, p.title),
      h('div', { class: 'nav' }, h('a', { class: 'big primary', href: back(grade, u) }, 'Về bài học ➜'))));
  };

  intro();
}

// ---------- Dùng chung cho Bảng giáo viên: mở ảnh / video của bài dự án ----------
export async function mediaUrl(m) {
  if (!m) return null;
  if (m.where === 'inline') return m.data;
  if (m.where === 'local') { const b = await localGet(m.key); return b ? URL.createObjectURL(b) : null; }
  if (m.where === 'drive') {
    const { driveGet } = await import('./media.js');
    const b = await driveGet(await backend.accessToken(), m.id); return URL.createObjectURL(b);
  }
  return null;
}
export { driveView, rubricOf };

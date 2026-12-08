// DỰ ÁN VIẾT cuối unit (phía học sinh):
//  1) đọc đề song ngữ (có gợi ý ý, khung câu, từ gợi ý, bài mẫu; in được giấy viết có trang trí)
//  2) viết trên giấy rồi chụp ảnh bài  3) trang trí trên web (khung, nhãn dán, tên bài)  4) nộp.
// Lưu thành một dòng attempts (activity 'project_write'):
//   alternatives = { photo (bài đã trang trí), original (ảnh gốc), thumb, review }
import { backend } from './backend.js';
import { say, beep } from './speech.js';
import { h, mount, toast, starsEl } from './ui.js';
import { celebrate } from './celebrate.js';
import { EMOJI_ART } from './art-index.js';
import { driveOn, driveUpload, loadImage, resizeImage, blobToDataURL, localPut } from './media.js';

let X = null;   // { topbar, record }
export function initProjectWrite(ctx) { X = ctx; }
const back = (grade, u) => `#/unit/${grade}/${u.u}`;
const emoKey = g => [...g.replace(/️/g, '')].map(c => c.codePointAt(0).toString(16)).join('-');
const emoSrc = g => (EMOJI_ART.has(emoKey(g)) ? `art/emoji/${emoKey(g)}.webp` : null);
const imgCache = {};
function emoImg(g) {
  if (imgCache[g]) return imgCache[g];
  const src = emoSrc(g); if (!src) return null;
  const im = new Image(); im.src = src;
  imgCache[g] = new Promise(res => { im.onload = () => res(im); im.onerror = () => res(null); });
  return imgCache[g];
}

// ---------- Khung trang trí (vẽ bằng canvas) ----------
const FRAMES = [
  { key: 'rainbow', name: 'Cầu vồng', bg: '#ffffff', title: '#e2557a',
    draw(c, W, H) { ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa'].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 9; const o = 8 + i * 9; roundRect(c, o, o, W - 2 * o, H - 2 * o, 40 - i * 4); c.stroke(); }); } },
  { key: 'flower', name: 'Vườn hoa', bg: '#fff6fa', title: '#d6336c', deco: ['🌸', '🌷', '🌻'],
    draw(c, W, H) { c.strokeStyle = '#f7a8c4'; c.lineWidth = 16; roundRect(c, 18, 18, W - 36, H - 36, 36); c.stroke(); } },
  { key: 'star', name: 'Ngôi sao', bg: '#f2f5ff', title: '#364fc7', deco: ['⭐', '🌟', '✨'],
    draw(c, W, H) { c.strokeStyle = '#4c6ef5'; c.lineWidth = 14; roundRect(c, 18, 18, W - 36, H - 36, 30); c.stroke(); c.setLineDash([18, 14]); c.lineWidth = 5; c.strokeStyle = '#ffd43b'; roundRect(c, 42, 42, W - 84, H - 84, 22); c.stroke(); c.setLineDash([]); } },
  { key: 'heart', name: 'Trái tim', bg: '#fff3f3', title: '#e03131', deco: ['❤️'],
    draw(c, W, H) { c.strokeStyle = '#ff8787'; c.lineWidth = 14; c.setLineDash([30, 16]); roundRect(c, 20, 20, W - 40, H - 40, 34); c.stroke(); c.setLineDash([]); } },
  { key: 'none', name: 'Không khung', bg: '#ffffff', title: '#22304a', draw() {} },
];
function roundRect(c, x, y, w, hh, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + hh, r); c.arcTo(x + w, y + hh, x, y + hh, r); c.arcTo(x, y + hh, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

// ---------- Trang dự án viết ----------
export async function renderProjectWrite(grade, u, p) {
  const W = p.writing;
  mount(X.topbar(back(grade, u)), h('main', { class: 'center-page' }, h('p', {}, 'Đang mở dự án...')));
  let mine = [];
  try { mine = (await backend.myProjects(grade, u.u, 'project_write')); } catch (e) { console.warn(e); }
  const last = mine[0];
  const st = backend.currentStudent() || {};
  const S = { original: null, img: null, rot: 0, clear: true, frame: FRAMES[0], stickers: [], sel: -1, showName: true };

  const stepsBar = k => h('div', { class: 'psteps' }, ...['📝 Đề bài', '📷 Chụp bài', '🎨 Trang trí', '📤 Nộp'].map((l, i) => h('span', { class: i < k ? 'ok' : i === k ? 'on' : '' }, l)));

  // ----- 1. Đề bài song ngữ -----
  const taskStep = () => mount(X.topbar(back(grade, u)), h('main', {},
    stepsBar(0), h('div', { class: 'act-head' }, h('span', { class: 'ah-t' }, `${W.icon} Dự án viết: ${W.title}`)),
    h('div', { class: 'wtask' },
      h('div', { class: 'wtask-en' }, W.task.en, h('button', { class: 'mini', onclick: () => say(W.task.en) }, '🔊')),
      h('div', { class: 'wtask-vi' }, W.task.vi)),
    h('div', { class: 'wguide' }, h('b', {}, 'Em trả lời các câu hỏi này trong bài viết:'),
      ...W.guide.map(g => h('div', { class: 'wq' }, h('button', { class: 'mini', onclick: () => say(g.en) }, '🔊'), h('span', {}, g.en, h('i', {}, g.vi))))),
    h('div', { class: 'frames' }, h('b', {}, 'Khung câu: '), ...W.frames.map(f => h('span', { class: 'frame' }, f))),
    h('div', { class: 'bank' }, h('b', {}, 'Từ gợi ý: '), ...W.bank.map(w => h('button', { class: 'chip', onclick: () => say(w) }, w))),
    h('div', { class: 'row center' },
      h('button', { class: 'hint', onclick: e => e.currentTarget.replaceWith(h('div', { class: 'model' }, '📝 Bài mẫu: ', ...W.example.map(s => h('div', {}, s)))) }, 'Xem bài mẫu')),
    h('ul', { class: 'wtips' }, ...W.tips.map(t => h('li', {}, '💡 ' + t))),
    last ? h('button', { class: 'linklike', onclick: () => showSubmitted(last) }, '👀 Xem bài em đã nộp') : null,
    h('div', { class: 'nav' },
      h('button', { class: 'big', onclick: () => printSheet(grade, u, W, st.name) }, '🖨️ In giấy viết'),
      h('button', { class: 'big primary', onclick: photoStep }, 'Em viết xong rồi, chụp bài ➜'))));

  // ----- Bài đã nộp + lời khen -----
  const showSubmitted = a => {
    const al = a.alternatives || {}; const rv = al.review;
    mount(X.topbar(back(grade, u)), h('main', {},
      h('div', { class: 'act-head' }, h('span', { class: 'ah-t' }, '✍️ Bài viết của em'), h('span', { class: 'count' }, new Date(a.created_at).toLocaleDateString('vi-VN'))),
      al.thumb || (al.photo && al.photo.data) ? h('img', { class: 'wdone-img', src: (al.photo && al.photo.data) || al.thumb, alt: 'Bài viết của em' }) : null,
      rv ? h('div', { class: 'card praise' }, h('div', { class: 'big-emoji' }, '🏅'), h('h3', {}, 'Lời khen của thầy cô'),
        starsEl(Math.round((a.teacher_score ?? 0) * 3)), rv.praise ? h('p', { class: 'praise-text' }, rv.praise) : null, rv.comment ? h('p', {}, rv.comment) : null)
        : h('div', { class: 'card' }, h('p', {}, '⏳ Thầy cô đang xem bài của em. Em quay lại sau nhé!')),
      h('div', { class: 'nav' }, h('button', { class: 'big', onclick: taskStep }, '← Đề bài'), h('button', { class: 'big primary', onclick: photoStep }, '↻ Nộp bài mới'))));
  };

  // ----- 2. Chụp bài viết -----
  const photoStep = () => {
    const input = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      try { S.original = f; S.img = await loadImage(f); S.rot = 0; photoStep(); }
      catch (err) { console.warn(err); toast('Không mở được ảnh này. Em chụp lại nhé.', 4000); }
    } });
    const prev = h('canvas', { class: 'wprev' });
    mount(X.topbar(back(grade, u)), h('main', {},
      stepsBar(1), h('div', { class: 'act-head' }, h('span', { class: 'ah-t' }, '📷 Chụp bài viết')),
      h('p', { class: 'tip' }, 'Đặt tờ giấy lên bàn chỗ sáng, chụp thẳng từ trên xuống, thấy rõ cả bài.'),
      S.img ? prev : h('div', { class: 'poster-empty wempty' }, '📄'),
      S.img ? h('div', { class: 'row center' },
        h('button', { class: 'sound', onclick: () => { S.rot = (S.rot + 90) % 360; draw(); } }, '↻ Xoay ảnh'),
        h('button', { class: 'sound' + (S.clear ? ' on' : ''), onclick: e => { S.clear = !S.clear; e.currentTarget.classList.toggle('on', S.clear); draw(); } }, '✨ Làm rõ chữ')) : null,
      h('div', { class: 'row center' }, input,
        h('button', { class: 'big' + (S.img ? '' : ' primary'), onclick: () => input.click() }, S.img ? '🔄 Chụp lại' : '📷 Chụp bài / chọn ảnh')),
      h('div', { class: 'nav' }, h('button', { class: 'big', onclick: taskStep }, '←'),
        h('button', { class: 'big primary', disabled: !S.img, onclick: decorateStep }, 'Tiếp: Trang trí ➜'))));
    const draw = () => { if (!S.img) return; const c = paperCanvas(900); prev.width = c.width; prev.height = c.height; prev.getContext('2d').drawImage(c, 0, 0); };
    draw();
  };
  // ảnh bài viết đã xoay + làm rõ, cạnh dài nhất = max
  const paperCanvas = max => {
    const iw = S.img.naturalWidth, ih = S.img.naturalHeight, k = Math.min(1, max / Math.max(iw, ih));
    const w = Math.round(iw * k), hh = Math.round(ih * k), side = S.rot % 180 !== 0;
    const c = document.createElement('canvas'); c.width = side ? hh : w; c.height = side ? w : hh;
    const g = c.getContext('2d');
    if (S.clear && 'filter' in g) g.filter = 'contrast(1.3) brightness(1.08) saturate(1.1)';
    g.translate(c.width / 2, c.height / 2); g.rotate(S.rot * Math.PI / 180); g.drawImage(S.img, -w / 2, -hh / 2, w, hh);
    return c;
  };

  // ----- 3. Trang trí -----
  const decorateStep = async () => {
    const paper = paperCanvas(1100);
    const PAD = 70, HEAD = 130, CW = paper.width + PAD * 2, CH = paper.height + PAD * 2 + HEAD;
    const cv = h('canvas', { class: 'wcanvas', width: CW, height: CH });
    const g = cv.getContext('2d');
    try { await document.fonts.load('800 60px "Baloo 2"'); } catch { /* không có phông thì dùng phông máy */ }
    const imgs = {};
    await Promise.all([...new Set([...W.stickers, ...FRAMES.flatMap(f => f.deco || [])])].map(async s => { imgs[s] = await emoImg(s); }));
    const render = (forExport = false) => {
      const F = S.frame;
      g.clearRect(0, 0, CW, CH); g.fillStyle = F.bg; g.fillRect(0, 0, CW, CH);
      // tên bài
      g.fillStyle = F.title; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '800 64px "Baloo 2", "Segoe UI", sans-serif'; g.fillText(W.title, CW / 2, PAD + HEAD / 2 - (S.showName && st.name ? 14 : 0));
      if (S.showName && st.name) { g.font = '600 32px "Baloo 2", "Segoe UI", sans-serif'; g.fillStyle = '#6b7890'; g.fillText('by ' + st.name, CW / 2, PAD + HEAD / 2 + 38); }
      // bài viết (có bóng như tờ giấy)
      g.save(); g.shadowColor = '#0003'; g.shadowBlur = 18; g.shadowOffsetY = 6; g.fillStyle = '#fff';
      g.fillRect(PAD, PAD + HEAD, paper.width, paper.height); g.restore();
      g.drawImage(paper, PAD, PAD + HEAD);
      F.draw(g, CW, CH);
      // hình trang trí ở góc khung
      if (F.deco) {
        const d = F.deco, sz = 84, pts = [[PAD * 0.75, PAD * 0.75], [CW - PAD * 0.75, PAD * 0.75], [PAD * 0.75, CH - PAD * 0.75], [CW - PAD * 0.75, CH - PAD * 0.75]];
        pts.forEach(([x, y], i) => { const im = imgs[d[i % d.length]]; if (im) g.drawImage(im, x - sz / 2, y - sz / 2, sz, sz); });
      }
      // nhãn dán
      S.stickers.forEach((s, i) => {
        const im = imgs[s.g]; if (!im) return;
        g.drawImage(im, s.x - s.s / 2, s.y - s.s / 2, s.s, s.s);
        if (!forExport && i === S.sel) { g.strokeStyle = '#4f7cff'; g.lineWidth = 4; g.setLineDash([10, 8]); g.strokeRect(s.x - s.s / 2 - 6, s.y - s.s / 2 - 6, s.s + 12, s.s + 12); g.setLineDash([]); }
      });
    };
    // kéo nhãn dán
    let drag = null;
    const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * CW / r.width, (e.clientY - r.top) * CH / r.height]; };
    cv.addEventListener('pointerdown', e => {
      const [x, y] = pt(e);
      let hit = -1; for (let i = S.stickers.length - 1; i >= 0; i--) { const s = S.stickers[i]; if (Math.abs(x - s.x) < s.s / 2 + 10 && Math.abs(y - s.y) < s.s / 2 + 10) { hit = i; break; } }
      S.sel = hit; tools.hidden = hit < 0;
      if (hit >= 0) { drag = { dx: x - S.stickers[hit].x, dy: y - S.stickers[hit].y }; cv.setPointerCapture(e.pointerId); e.preventDefault(); }
      render();
    });
    cv.addEventListener('pointermove', e => {
      if (!drag || S.sel < 0) return; const [x, y] = pt(e); const s = S.stickers[S.sel];
      s.x = Math.max(0, Math.min(CW, x - drag.dx)); s.y = Math.max(0, Math.min(CH, y - drag.dy)); render(); e.preventDefault();
    });
    const endDrag = () => { drag = null; };
    cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
    const tools = h('div', { class: 'row center wtools', hidden: true },
      h('button', { class: 'sound', onclick: () => { const s = S.stickers[S.sel]; if (s) { s.s = Math.max(50, s.s / 1.25); render(); } } }, '➖ Nhỏ'),
      h('button', { class: 'sound', onclick: () => { const s = S.stickers[S.sel]; if (s) { s.s = Math.min(420, s.s * 1.25); render(); } } }, '➕ To'),
      h('button', { class: 'sound', onclick: () => { if (S.sel >= 0) { S.stickers.splice(S.sel, 1); S.sel = -1; tools.hidden = true; render(); } } }, '🗑️ Bỏ'));
    const frameBtns = FRAMES.map(F => h('button', { class: 'chip' + (F === S.frame ? ' on' : ''), onclick: e => {
      S.frame = F; frameBtns.forEach(b => b.classList.remove('on')); e.currentTarget.classList.add('on'); render();
    } }, F.name));
    const tray = h('div', { class: 'wtray' }, ...W.stickers.filter(s => emoSrc(s)).map(s => h('button', { class: 'stk', title: 'Thêm', onclick: () => {
      // đặt nhãn mới lệch nhau một chút để không chồng lên nhau
      const n = S.stickers.length, spots = [[0.82, 0.3], [0.18, 0.5], [0.82, 0.72], [0.2, 0.85], [0.5, 0.92], [0.5, 0.25]], [fx, fy] = spots[n % spots.length];
      S.stickers.push({ g: s, x: CW * fx + (n >= spots.length ? 30 : 0), y: CH * fy, s: 150 });
      S.sel = S.stickers.length - 1; tools.hidden = false; render(); beep(true);
    } }, h('img', { src: emoSrc(s), alt: s, draggable: 'false' }))));
    mount(X.topbar(back(grade, u)), h('main', {},
      stepsBar(2), h('div', { class: 'act-head' }, h('span', { class: 'ah-t' }, '🎨 Trang trí bài viết')),
      h('p', { class: 'tip' }, 'Chọn khung, chạm nhãn dán để thêm vào bài. Kéo nhãn dán để đổi chỗ.'),
      h('div', { class: 'frames wframes' }, h('b', {}, 'Khung: '), ...frameBtns,
        st.name ? h('label', { class: 'wname' }, h('input', { type: 'checkbox', checked: S.showName, onchange: e => { S.showName = e.target.checked; render(); } }), ' Ghi tên em') : null),
      tray, tools,
      h('div', { class: 'wstage' }, cv),
      h('div', { class: 'nav' }, h('button', { class: 'big', onclick: photoStep }, '←'),
        h('button', { class: 'big primary', onclick: () => { S.sel = -1; render(true); submitStep(cv); } }, 'Xong, nộp bài ➜'))));
    render();
  };

  // ----- 4. Nộp -----
  const submitStep = async cv => {
    const deco = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.85));
    const url = URL.createObjectURL(deco);
    const bar = h('div', { class: 'bar' }, h('div', { style: 'width:0%' }));
    const status = h('p', { class: 'hint center' });
    const go = h('button', { class: 'big primary', onclick: async () => {
      go.disabled = true;
      try { await submit(deco, (t, f) => { if (t) status.textContent = t; if (f != null) bar.firstChild.style.width = Math.round(f * 100) + '%'; }); doneScreen(url); }
      catch (e) { console.warn(e); go.disabled = false; status.textContent = ''; toast(/drive_network|drive_timeout|network|fetch/i.test(e.message) ? 'Mạng yếu nên chưa gửi được. Em bấm "Nộp bài" lần nữa nhé.' : 'Chưa gửi được bài: ' + e.message, 7000); }
    } }, '📤 Nộp bài cho thầy cô');
    mount(X.topbar(back(grade, u)), h('main', {},
      stepsBar(3), h('div', { class: 'act-head' }, h('span', { class: 'ah-t' }, '📤 Nộp bài viết')),
      h('img', { class: 'wdone-img', src: url, alt: 'Bài viết đã trang trí' }), bar, status,
      h('div', { class: 'nav' }, h('button', { class: 'big', onclick: decorateStep }, '← Trang trí lại'), go)));
  };
  const submit = async (deco, report) => {
    const token = await backend.accessToken();
    const stamp = Date.now().toString(36);
    const thumb = await blobToDataURL(await resizeImage(await loadImage(deco), 420, 0.72));
    const store = async (blob, kind, from, to) => {
      if (backend.mode === 'demo') { const key = `${st.id}/${grade}-${u.u}/${kind}-${stamp}`; await localPut(key, blob); return { where: 'local', key, mime: blob.type, size: blob.size }; }
      if (!driveOn) return kind === 'writing' ? { where: 'inline', data: await blobToDataURL(await resizeImage(await loadImage(blob), 1000, 0.7)), mime: 'image/jpeg' } : null;
      const r = await driveUpload(token, blob, { grade, unit: u.u, kind }, f => report(null, from + (to - from) * f));
      return { where: 'drive', id: r.id, mime: blob.type, size: blob.size };
    };
    report('Đang gửi bài đã trang trí...', 0.05);
    const photo = await store(deco, 'writing', 0.05, 0.55);
    report('Đang gửi ảnh gốc...', 0.55);
    const orig = await store(await resizeImage(paperCanvasForUpload(), 2000, 0.85), 'writing-goc', 0.55, 0.95);
    report('Đang lưu bài...', 0.96);
    const row = { grade, unit: u.u, activity: 'project_write', item_index: 0, prompt: W.task.en, expected: null, transcript: null,
      alternatives: { v: 1, photo, original: orig, thumb, frame: S.frame.key, stickers: S.stickers.length }, engine: 'project', auto_score: null, support_level: 0 };
    await backend.saveAttempt(row, null);
    X.record(row);
    report('Xong!', 1);
  };
  const paperCanvasForUpload = () => { const c = paperCanvas(2000); return c; };
  const doneScreen = url => {
    beep(true); celebrate(true); say('Great job! Thank you!', false);
    mount(X.topbar(back(grade, u)), h('main', { class: 'center-page' },
      h('div', { class: 'big-emoji' }, '🎉'), h('h2', {}, 'Em đã nộp bài viết!'),
      h('p', {}, 'Thầy cô sẽ xem bài và gửi lời khen cho em. Em quay lại đây để đọc lời khen nhé!'),
      h('img', { class: 'wdone-img', src: url, alt: '' }),
      h('div', { class: 'nav' }, h('a', { class: 'big primary', href: back(grade, u) }, 'Về bài học ➜'))));
  };

  taskStep();
}

// ---------- Giấy viết có trang trí để in ----------
export function printSheet(grade, u, W, name) {
  const lines = 9;
  const sheet = h('div', { class: 'print-sheet' },
    h('div', { class: 'ps-border' },
      h('div', { class: 'ps-head' },
        h('div', { class: 'ps-title' }, W.title),
        h('div', { class: 'ps-meta' }, `Lớp ${grade} · Unit ${u.u}`, h('span', {}, 'Name: ', name ? h('b', {}, name) : '______________'))),
      h('div', { class: 'ps-task' }, h('b', {}, W.task.en), h('div', {}, W.task.vi)),
      h('ol', { class: 'ps-guide' }, ...W.guide.map(g => h('li', {}, g.en, ' ', h('i', {}, '(' + g.vi + ')')))),
      h('div', { class: 'ps-frames' }, 'Khung câu: ', W.frames.join('   ·   ')),
      h('div', { class: 'ps-lines' }, ...Array.from({ length: lines }, () => h('div', { class: 'ps-line' }))),
      h('div', { class: 'ps-draw' }, h('span', {}, 'Draw your family here! (Vẽ tranh gia đình em)')),
      h('div', { class: 'ps-corner tl' }, h('img', { src: emoSrc('🌸') || '' })), h('div', { class: 'ps-corner tr' }, h('img', { src: emoSrc('⭐') || '' })),
      h('div', { class: 'ps-corner bl' }, h('img', { src: emoSrc('❤️') || '' })), h('div', { class: 'ps-corner br' }, h('img', { src: emoSrc('🌈') || '' }))));
  document.body.append(sheet);
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); sheet.remove(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.addEventListener('hashchange', done, { once: true });
  setTimeout(() => window.print(), 300);
}

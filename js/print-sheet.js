// Giấy viết A4 để in cho DỰ ÁN VIẾT (luôn vừa đúng 1 trang A4, kể cả in từ Safari trên iPhone).
// Bố cục: tên bài chữ rỗng để tô · đề song ngữ · vài dòng kẻ để viết · ô "tô màu và vẽ thêm".
// Hình quanh trang là hình nét viền hợp chủ đề unit (OpenMoji bản nét đen, CC BY-SA 4.0, art/lineart/),
// lấy từ nhãn dán của dự án viết rồi tới hình từ vựng của unit; thiếu thì thêm hình chung.
// Chạy lại tools/make-lineart.mjs khi thêm emoji mới vào nhãn dán hoặc từ vựng.
import { h } from './ui.js';
import { LINEART } from './lineart-index.js';

export const GENERIC = ['🌈', '🌸', '🌻', '🎈', '⭐', '🎀', '❤️', '😊', '🌟'];   // giống tools/make-lineart.mjs
// hình nét quá đơn giản, tô màu không vui: lấp lánh ✨, mặt đồng hồ 🕐-🕧
const DULL = k => k === '2728' || /^1f5[56][0-9a-f]$/.test(k);
const key = g => [...g.replace(/️/g, '')].map(c => c.codePointAt(0).toString(16)).join('-');

// 8 hình: 4 hình đầu (chủ đề rõ nhất) vào ô tô màu, 4 hình sau ở 4 góc trang
export function sheetPictures(u, W, n = 8) {
  const generic = new Set(GENERIC.map(key));
  const seen = new Set(), theme = [];
  const add = g => { const k = key(g); if (!LINEART.has(k) || DULL(k) || seen.has(k)) return; seen.add(k); theme.push(k); };
  for (const s of W.stickers || []) if (!generic.has(key(s))) add(s);
  for (const w of (u && u.w) || []) if (w[2] && !w[2].startsWith('art:')) w[2].split(/\s+/).forEach(add);
  for (const g of GENERIC) { if (theme.length >= n) break; add(g); }
  return theme.slice(0, n);
}

export function printSheet(grade, u, W, name) {
  const pics = sheetPictures(u, W);
  const big = pics.slice(0, 4), corner = pics.slice(4, 8);
  while (corner.length < 4 && pics.length) corner.push(pics[corner.length % pics.length]);
  const loads = [];
  const pic = (k, cls) => {
    const im = h('img', { class: cls, src: `art/lineart/${k}.svg`, alt: '' });
    loads.push(new Promise(r => { if (im.complete) r(); im.onload = im.onerror = r; }));
    return im;
  };
  const lines = grade >= 5 ? 7 : 6;
  const sheet = h('div', { class: 'print-sheet' },
    h('div', { class: 'ps-border' },
      h('div', { class: 'ps-title' }, W.title),
      h('div', { class: 'ps-meta' }, h('span', {}, `Lớp ${grade} · Unit ${u.u}`), h('span', {}, 'Name: ', name ? h('b', {}, name) : '____________________')),
      h('div', { class: 'ps-task' }, h('b', {}, W.task.en), h('div', {}, W.task.vi)),
      h('ol', { class: 'ps-guide' }, ...W.guide.map(g => h('li', {}, g.en, ' ', h('i', {}, '(' + g.vi + ')')))),
      h('div', { class: 'ps-frames' }, h('b', {}, 'Khung câu: '), W.frames.join('   ·   ')),
      h('div', { class: 'ps-lines' }, ...Array.from({ length: lines }, () => h('div', { class: 'ps-line' }))),
      h('div', { class: 'ps-draw' },
        h('div', { class: 'ps-draw-t' }, 'Colour the pictures and draw more! ', h('i', {}, '(Tô màu các hình và vẽ thêm nhé!)')),
        ...big.map((k, i) => pic(k, 'ps-big b' + i))),
      ...corner.map((k, i) => pic(k, 'ps-corner c' + i)),
      h('div', { class: 'ps-credit' }, 'Pictures: OpenMoji (openmoji.org), CC BY-SA 4.0')));
  document.body.append(sheet);
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); sheet.remove(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.addEventListener('hashchange', done, { once: true });
  // chờ hình tải xong (tối đa 2 giây) rồi mới mở hộp thoại in
  Promise.race([Promise.all(loads), new Promise(r => setTimeout(r, 2000))]).then(() => setTimeout(() => window.print(), 200));
}

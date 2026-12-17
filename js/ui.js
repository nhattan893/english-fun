// Hàm nhỏ để dựng giao diện
import { EMOJI_ART } from './art-index.js';
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
export const $ = s => document.querySelector(s);
// Chặn chung: append/replaceChildren... của trình duyệt in chữ "null" lên màn hình nếu lỡ truyền null/false.
// (lỗi 16/12: bấm "Gợi ý 1/2" hiện chữ "null"). Bỏ qua các giá trị rỗng giống như h().
for (const P of [Element.prototype, DocumentFragment.prototype]) {
  for (const m of ['append', 'prepend', 'replaceChildren', 'before', 'after', 'replaceWith']) {
    const f = P[m]; if (typeof f !== 'function' || f.__nn) continue;
    const g = function (...a) { return f.apply(this, a.filter(x => x != null && x !== false)); };
    g.__nn = true; P[m] = g;
  }
}
export function mount(...nodes) { const app = $('#app'); app.replaceChildren(...nodes.filter(n => n != null && n !== false)); artify(app); window.scrollTo(0, 0); }

// ---------- Hình minh họa ----------
// Đổi emoji trong chữ thành hình vẽ 3D cùng một phong cách (Microsoft Fluent Emoji, giấy phép MIT, lưu sẵn trong art/emoji/).
// Hình vẽ riêng cho từ khó hiểu: viết "art:tên" trong nội dung (ví dụ 'art:this'), lấy từ art/scenes/tên.svg.
// Tranh truyện: "art:story/3-11/p0" lấy từ art/story/3-11-<kiểu tranh>/p0.svg (tools/make-story-art.mjs).
//   Kiểu tranh: 'b' (vẽ riêng, mặc định) hoặc 'a' (bộ Open Peeps). Thêm ?tranh=a hoặc ?tranh=b vào địa chỉ web để đổi; máy nhớ lựa chọn.
export const STORY_ART = (() => {
  try {
    const q = new URLSearchParams(location.search).get('tranh');
    if (q === 'a' || q === 'b') localStorage.setItem('eng_story_art', q);
    const v = localStorage.getItem('eng_story_art'); return v === 'a' || v === 'b' ? v : 'b';
  } catch { return 'b'; }
})();
const EMO_RE = /(\p{Extended_Pictographic}|[0-9#*]\uFE0F?\u20E3|[\u{1F1E6}-\u{1F1FF}]{2}|art:[a-z0-9_/-]+)/u;
// Cờ các nước vẽ sẵn (tools/make-flags.mjs): Windows không hiện emoji cờ
const FLAGS = new Set(['vn', 'jp', 'th', 'us', 'gb', 'au', 'my', 'sg']);
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('en', { granularity: 'grapheme' }) : null;
const emoKey = g => [...g.replace(/\uFE0F/g, '')].map(c => c.codePointAt(0).toString(16)).join('-');
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'OPTION', 'SELECT', 'INPUT', 'TITLE']);
export function artImg(g, cls = 'emo') {
  const m = /^art:([a-z0-9_/-]+)$/.exec(g);
  if (m && m[1].includes('/')) {
    const src = 'art/' + m[1].replace(/^story\/(\d+-\d+)\//, `story/$1-${STORY_ART}/`) + '.svg';
    return h('img', { class: cls + ' scene story-art', src, alt: '', draggable: 'false' });
  }
  if (m) return h('img', { class: cls + ' scene', src: `art/scenes/${m[1]}.svg`, alt: '', draggable: 'false' });
  const cps = [...g].map(c => c.codePointAt(0));
  if (cps.length === 2 && cps.every(c => c >= 0x1F1E6 && c <= 0x1F1FF)) {
    const cc = String.fromCharCode(...cps.map(c => c - 0x1F1E6 + 97));
    return FLAGS.has(cc) ? h('img', { class: cls + ' flag', src: `art/flags/${cc}.svg`, alt: g, draggable: 'false' }) : null;
  }
  const k = emoKey(g);
  return EMOJI_ART.has(k) ? h('img', { class: cls, src: `art/emoji/${k}.webp`, alt: g, draggable: 'false' }) : null;
}
function artText(node) {
  const t = node.nodeValue;
  if (!t || !EMO_RE.test(t)) return;
  const parts = [];
  // tách "art:..." trước, rồi tách từng ký tự hiển thị (emoji ghép nhiều mã vẫn là một hình)
  for (const chunk of t.split(/(art:[a-z0-9_/-]+)/)) {
    if (!chunk) continue;
    if (chunk.startsWith('art:')) { parts.push(artImg(chunk) || chunk); continue; }
    const gs = seg ? [...seg.segment(chunk)].map(x => x.segment) : [chunk];
    let buf = '';
    for (const g of gs) {
      const img = EMO_RE.test(g) ? artImg(g) : null;
      if (img) { if (buf) parts.push(buf); buf = ''; parts.push(img); } else buf += g;
    }
    if (buf) parts.push(buf);
  }
  if (parts.length === 1 && typeof parts[0] === 'string') return;
  node.replaceWith(...parts);
}
export function artify(root) {
  if (!root) return;
  if (root.nodeType === 3) { if (root.parentNode && !SKIP.has(root.parentNode.nodeName) && !root.parentNode.closest('svg,[data-noart]')) artText(root); return; }
  if (root.nodeType !== 1 || SKIP.has(root.nodeName) || root.closest('svg,[data-noart]')) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => {
    const p = n.parentNode; return !p || SKIP.has(p.nodeName) || p.closest('svg,[data-noart]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
  const list = []; while (w.nextNode()) list.push(w.currentNode);
  list.forEach(artText);
}
// Phần giao diện thay đổi sau khi dựng trang (gợi ý, kết quả chấm, thông báo...) cũng được đổi hình
if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) artify(n); })
    .observe(document.body || document.documentElement, { childList: true, subtree: true });
}
export function starsEl(n, max = 3) {
  return h('span', { class: 'stars', 'aria-label': `${n} sao` }, ...Array.from({ length: max }, (_, i) => h('span', { class: i < n ? 'on' : 'off' }, '★')));
}
export function toast(msg, ms = 2200) {
  const t = h('div', { class: 'toast' }, msg); document.body.append(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, ms);
}
export function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

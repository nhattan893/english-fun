// Vẽ tranh truyện cho các unit (kiểu b) từ mô tả khung truyện (p.art) trong content/stories-g*.js,
// và ảnh nhân vật dùng chung (art/story/cast/<mã>.svg, <mã>-face.svg).
// Chạy: node tools/make-unit-art.mjs 3        (cả lớp 3)   hoặc   node tools/make-unit-art.mjs 3-1 3-2
// Đồ vật (p.art.props) không vẽ vào tranh: web đặt hình 3D lên trên tranh (js/story.js), nên chạy lại không cần.
import { writeFileSync, mkdirSync } from 'node:fs';
import { avatarSVG } from '../js/avatar.js';
import { CAST } from '../content/cast.js';
import { STORIES, loadStories } from '../content/stories.js';
import { layoutPanel } from '../js/story-layout.js';
import { sceneSVG } from './story-scenes.mjs';

const inner = svg => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
const r4 = n => Math.round(n * 10000) / 10000, r = n => Math.round(n * 10) / 10;
const svgDoc = (vb, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>`;

function figSVG(f) {
  const c = CAST[f.id];
  const svg = avatarSVG(c.cfg, { ...(c.opt || {}), adult: !!c.adult, pose: f.pose || undefined });
  return `<g transform="translate(${r(f.tx)} ${r(f.ty)}) scale(${f.flip ? -r4(f.s) : r4(f.s)} ${r4(f.s)})">${inner(svg)}</g>`;
}
function panelSVG(p) {
  const figs = layoutPanel(p.art).filter(f => f && f.id);
  return svgDoc('0 0 400 250', `<clipPath id="pc"><rect width="400" height="250" rx="18"/></clipPath><g clip-path="url(#pc)">${sceneSVG(p.art.bg)}${figs.map(figSVG).join('')}</g>`);
}
// Ảnh một người (câu hỏi, nhiệm vụ): cùng tỉ lệ cho mọi người, người lớn cao hơn trẻ em
function tile(id) {
  const c = CAST[id];
  const s = (164 / 300) * 0.86 * (c.scale || 1);
  const body = `<g transform="translate(${r(60 - 100 * s)} ${r(148 - 296 * s)}) scale(${r4(s)})">${inner(avatarSVG(c.cfg, { ...(c.opt || {}), adult: !!c.adult }))}</g>`;
  return svgDoc('0 0 120 150', `<clipPath id="tc"><rect width="120" height="150" rx="12"/></clipPath><g clip-path="url(#tc)"><rect width="120" height="150" fill="#EAF4FF"/>${body}</g>`);
}
const face = id => { const c = CAST[id]; return avatarSVG(c.cfg, { ...(c.opt || {}), adult: !!c.adult, crop: 'head' }); };

// Ảnh nhân vật dùng chung
const castDir = new URL('../art/story/cast/', import.meta.url);
mkdirSync(castDir, { recursive: true });
for (const id of Object.keys(CAST)) {
  writeFileSync(new URL(id + '.svg', castDir), tile(id));
  writeFileSync(new URL(id + '-face.svg', castDir), face(id));
}

const args = process.argv.slice(2);
const grades = [...new Set(args.map(a => +a.split('-')[0]))];
await Promise.all(grades.map(loadStories));
let n = 0;
for (const [key, st] of Object.entries(STORIES)) {
  if (key === '3-11') continue;   // Lớp 3 Unit 11 vẽ bằng tools/make-story-art.mjs
  if (!args.some(a => a === key || a === key.split('-')[0])) continue;
  const dir = new URL(`../art/story/${key}-b/`, import.meta.url);
  mkdirSync(dir, { recursive: true });
  st.panels.forEach((p, i) => { if (p.art) { writeFileSync(new URL(`p${i}.svg`, dir), panelSVG(p)); n++; } });
}
console.log('Đã vẽ', n, 'khung truyện,', Object.keys(CAST).length, 'nhân vật');

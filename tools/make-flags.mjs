// Vẽ cờ các nước (SVG đơn giản) cho web: máy tính Windows không hiện emoji cờ (chỉ hiện chữ "JP").
// Chạy: node tools/make-flags.mjs -> art/flags/<mã nước>.svg; js/ui.js tự thay emoji cờ bằng hình này.
import { writeFileSync, mkdirSync } from 'node:fs';
const W = 60, H = 40;
const star = (cx, cy, r, fill, rot = -90) => {
  const p = [];
  for (let i = 0; i < 10; i++) { const a = (rot + i * 36) * Math.PI / 180, rr = i % 2 ? r * 0.4 : r; p.push((cx + rr * Math.cos(a)).toFixed(2) + ',' + (cy + rr * Math.sin(a)).toFixed(2)); }
  return `<polygon points="${p.join(' ')}" fill="${fill}"/>`;
};
const stripes = (cols, n = cols.length) => cols.map((c, i) => `<rect y="${(i * H / n).toFixed(2)}" width="${W}" height="${(H / n + 0.05).toFixed(2)}" fill="${c}"/>`).join('');
const jack = (w, h) => `<svg width="${w}" height="${h}" viewBox="0 0 60 30" preserveAspectRatio="none"><rect width="60" height="30" fill="#012169"/>
  <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" stroke-width="2"/>
  <path d="M30,0 V30 M0,15 H60" stroke="#fff" stroke-width="10"/><path d="M30,0 V30 M0,15 H60" stroke="#C8102E" stroke-width="6"/></svg>`;
const F = {
  vn: `<rect width="60" height="40" fill="#DA251D"/>${star(30, 21, 11, '#FFCD00')}`,
  jp: `<rect width="60" height="40" fill="#fff"/><circle cx="30" cy="20" r="11" fill="#BC002D"/>`,
  th: stripes(['#A51931', '#F4F5F8', '#2D2A4A', '#2D2A4A', '#F4F5F8', '#A51931']),
  us: stripes(Array.from({ length: 13 }, (_, i) => i % 2 ? '#fff' : '#B22234')) + `<rect width="26" height="21.5" fill="#3C3B6E"/>` +
      [...Array(12)].map((_, i) => `<circle cx="${3.5 + (i % 4) * 6.3}" cy="${3.5 + Math.floor(i / 4) * 7}" r="1.4" fill="#fff"/>`).join(''),
  gb: jack(60, 40),
  au: `<rect width="60" height="40" fill="#012169"/>${jack(30, 20)}${star(15, 30.5, 5, '#fff')}${star(45, 32, 2.6, '#fff')}${star(39, 18, 2.4, '#fff')}${star(45, 8, 2.6, '#fff')}${star(51, 16, 2.4, '#fff')}`,
  my: stripes(Array.from({ length: 14 }, (_, i) => i % 2 ? '#fff' : '#CC0001')) + `<rect width="30" height="22.9" fill="#010066"/>` +
      `<circle cx="11" cy="11.4" r="7.5" fill="#FFCC00"/><circle cx="13.2" cy="11.4" r="6.3" fill="#010066"/>${star(22, 11.4, 5.5, '#FFCC00')}`,
  sg: `<rect width="60" height="20" fill="#EF3340"/><rect y="20" width="60" height="20" fill="#fff"/>` +
      `<circle cx="12" cy="10" r="6.5" fill="#fff"/><circle cx="14.6" cy="10" r="6.2" fill="#EF3340"/>` +
      [[19, 5.5], [22.5, 8.2], [21.2, 12.4], [16.8, 12.4], [15.5, 8.2]].map(([x, y]) => star(x, y, 1.6, '#fff')).join(''),
};
mkdirSync('art/flags', { recursive: true });
for (const [k, body] of Object.entries(F))
  writeFileSync(`art/flags/${k}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 64 44"><defs><clipPath id="c"><rect width="60" height="40" rx="4"/></clipPath></defs><g clip-path="url(#c)">${body}</g><rect width="60" height="40" rx="4" fill="none" stroke="#33333355" stroke-width="1.2"/></svg>\n`);
console.log('Đã vẽ', Object.keys(F).length, 'lá cờ');

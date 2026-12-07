// Vẽ tranh riêng cho các từ khó minh họa bằng emoji (this, that, Mr, Ms...).
// Chạy: node tools/make-scenes.mjs  -> art/scenes/*.svg
// Nhân vật trong tranh dùng cùng bộ vẽ với nhân vật của học sinh (js/avatar.js) nên cùng một phong cách.
import { writeFileSync, mkdirSync } from 'node:fs';
import { avatarSVG, PRESETS } from '../js/avatar.js';

const OUT = new URL('../art/scenes/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const place = (svg, x, y, w, flip) => {
  const inner = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const s = w / 200;
  return `<g transform="translate(${flip ? x + w : x} ${y}) scale(${flip ? -s : s} ${s})">${inner}</g>`;
};
const sky = (c1 = '#DDF1FF', c2 = '#F4FBFF') => `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="200" height="200" rx="28" fill="url(#sky)"/>`;
const grass = (y = 160) => `<path d="M0 ${y} Q100 ${y - 10} 200 ${y} L200 172 Q200 200 172 200 L28 200 Q0 200 0 172 Z" fill="#8FD46B"/>`;
const board = `<rect x="18" y="22" width="164" height="78" rx="8" fill="#3D7A5A" stroke="#8B5A3C" stroke-width="6"/><path d="M34 50 h40 M34 66 h62 M112 46 l10 16 l18 -26" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".85"/>`;
const floor = `<rect x="0" y="150" width="200" height="50" fill="#F2D9B1"/><rect x="0" y="150" width="200" height="4" fill="#E0C092"/>`;
const wrap = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><clipPath id="c"><rect width="200" height="200" rx="28"/></clipPath><g clip-path="url(#c)">${body}</g></svg>`;

const kidA = { ...PRESETS.boy, topC: 5 };
const kidB = { ...PRESETS.girl, topC: 3, hair: 'twin', hairC: 0, acc: 'none' };
const kidC = { ...PRESETS.boy, hair: 'spiky', hairC: 2, topC: 1, top: 'striped', skin: 2 };
const man = { ...PRESETS.boy, hair: 'side', hairC: 0, top: 'shirt', topC: 5, bottom: 'pants', botC: 10, acc: 'glasses', build: 'normal', height: 'tall' };
const woman = { ...PRESETS.girl, hair: 'long', hairC: 1, top: 'dress', topC: 6, acc: 'none', height: 'tall', eyes: 'big' };
const ball = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFD23F" stroke="#D9A600" stroke-width="2"/><path d="M${x - r} ${y} Q${x} ${y - r * 0.6} ${x + r} ${y}" stroke="#EF5B5B" stroke-width="${r * 0.25}" fill="none"/>`;

const scenes = {
  // this: chỉ vào bạn đứng ngay cạnh (gần)
  this: sky() + grass(150) + place(avatarSVG(kidA, { pose: 'point' }), 0, 30, 110) + place(avatarSVG(kidB, {}), 84, 34, 110),
  // that: chỉ ra xa, bạn kia đứng nhỏ ở đằng xa
  that: sky() + `<path d="M0 118 Q60 100 120 110 T200 104 L200 200 L0 200 Z" fill="#B9E59A"/>` + grass(160)
    + place(avatarSVG(kidC, {}), 140, 62, 44) + `<path d="M118 96 h0" />`
    + place(avatarSVG(kidA, { pose: 'point' }), 2, 52, 104)
    + `<path d="M96 96 Q118 86 134 92" stroke="#F59E0B" stroke-width="3" stroke-dasharray="4 5" fill="none" stroke-linecap="round"/><path d="M130 86 l7 6 l-8 4" stroke="#F59E0B" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  mr: sky('#FFF1D6', '#FFF9EE') + board + floor + place(avatarSVG(man, { adult: true, tie: true }), 40, 6, 128),
  ms: sky('#FFF1D6', '#FFF9EE') + board + floor + place(avatarSVG(woman, { adult: true }), 40, 6, 128),
  teacher: sky('#FFF1D6', '#FFF9EE') + board + floor + place(avatarSVG(woman, { adult: true, pose: 'point' }), 26, 6, 124)
    + place(avatarSVG(kidA, {}), 120, 92, 64, true) + place(avatarSVG(kidB, {}), 150, 96, 60, true),
  friend: sky() + grass(152) + place(avatarSVG(kidA, { pose: 'wave' }), 6, 34, 104) + place(avatarSVG(kidB, { pose: 'wave' }), 90, 34, 104, true)
    + `<path d="M100 40 c-6 -10 -20 -6 -16 6 c2 6 10 10 16 16 c6 -6 14 -10 16 -16 c4 -12 -10 -16 -16 -6 Z" fill="#FF7EB6" stroke="#E0558F" stroke-width="2"/>`,
  // cục tẩy (emoji không có)
  eraser: sky('#EAF0FF', '#F7F9FF') + `<g transform="rotate(-18 100 110)"><rect x="40" y="80" width="120" height="58" rx="12" fill="#FF8FB1" stroke="#D9668B" stroke-width="4"/><rect x="40" y="80" width="54" height="58" rx="12" fill="#5B8CFF" stroke="#3A66D6" stroke-width="4"/><rect x="80" y="80" width="14" height="58" fill="#5B8CFF"/><rect x="52" y="90" width="28" height="8" rx="4" fill="#ffffff88"/></g><path d="M48 160 q20 -8 40 0 t40 0" stroke="#B8C2D8" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  // bàn học (emoji không có)
  desk: sky('#FFF1D6', '#FFF9EE') + floor + `<rect x="30" y="70" width="140" height="16" rx="5" fill="#C98A55" stroke="#9A6438" stroke-width="3"/><rect x="40" y="86" width="120" height="30" rx="4" fill="#B57A48" stroke="#9A6438" stroke-width="3"/><rect x="44" y="114" width="12" height="50" rx="3" fill="#9A6438"/><rect x="144" y="114" width="12" height="50" rx="3" fill="#9A6438"/><rect x="58" y="56" width="40" height="14" rx="3" fill="#4F7CFF" stroke="#3A5FE0" stroke-width="2"/><rect x="108" y="62" width="44" height="6" rx="3" fill="#FFD23F" stroke="#D9A600" stroke-width="2" transform="rotate(-8 130 65)"/>`,
  classroom: sky('#FFF1D6', '#FFF9EE') + board + floor + [[18, 118], [78, 118], [138, 118]].map(([x, y]) => `<rect x="${x}" y="${y}" width="46" height="10" rx="3" fill="#C98A55" stroke="#9A6438" stroke-width="2.5"/><rect x="${x + 6}" y="${y + 10}" width="6" height="30" fill="#9A6438"/><rect x="${x + 34}" y="${y + 10}" width="6" height="30" fill="#9A6438"/>`).join('')
    + place(avatarSVG(kidA, {}), 20, 66, 46) + place(avatarSVG(kidB, {}), 80, 66, 46) + place(avatarSVG(kidC, {}), 140, 66, 46),
  zoo: sky() + grass(158) + `<rect x="30" y="60" width="18" height="104" fill="#8B5A3C"/><rect x="152" y="60" width="18" height="104" fill="#8B5A3C"/><path d="M22 66 Q100 18 178 66 L178 82 Q100 36 22 82 Z" fill="#3CC47C" stroke="#2A9A5E" stroke-width="3"/><text x="100" y="64" text-anchor="middle" font-family="Arial Rounded MT Bold, Arial, sans-serif" font-weight="900" font-size="26" fill="#fff" stroke="#2A9A5E" stroke-width="1">ZOO</text>`
    + Array.from({ length: 9 }, (_, i) => `<rect x="${52 + i * 11}" y="96" width="5" height="68" rx="2" fill="#9AA6B8"/>`).join('')
    + `<g transform="translate(72 112)"><circle r="22" fill="#F7A531" stroke="#C97C10" stroke-width="3"/><circle r="15" fill="#FFD27A"/><circle cx="-5" cy="-3" r="2.5" fill="#333"/><circle cx="5" cy="-3" r="2.5" fill="#333"/><path d="M-3 5 q3 3 6 0" stroke="#333" stroke-width="2" fill="none"/></g>`
    + `<g transform="translate(130 116)"><ellipse rx="22" ry="18" fill="#A9B4C4" stroke="#7D889A" stroke-width="3"/><circle cx="-6" cy="-4" r="2.5" fill="#333"/><path d="M8 4 q10 14 0 24" stroke="#7D889A" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="-22" cy="-2" rx="8" ry="12" fill="#C3CCD8" stroke="#7D889A" stroke-width="2"/></g>`,
  skipping: sky() + grass(162) + `<ellipse cx="100" cy="100" rx="70" ry="84" fill="none" stroke="#EF5B5B" stroke-width="4"/>` + place(avatarSVG(kidB, { pose: 'cheer' }), 40, 12, 120),
};
for (const [k, v] of Object.entries(scenes)) writeFileSync(new URL(k + '.svg', OUT), wrap(v));
console.log('Đã vẽ', Object.keys(scenes).length, 'tranh');

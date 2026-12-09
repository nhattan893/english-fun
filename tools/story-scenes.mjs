// KHUNG CẢNH cho tranh truyện (kiểu b, cùng phong cách Thế giới học tập): mỗi cảnh là nền 400 x 250.
// Dùng trong tools/make-unit-art.mjs. Cảnh = phòng (tường + sàn + đồ đạc) hoặc ngoài trời (trời + đất + cây, nhà...).
// Thêm cảnh mới: viết vào SCENES bên dưới, ghép từ các món đồ (ITEMS / OUT).
import { shade } from '../js/avatar.js';

const ln = (c, w = 2.5) => `fill="${c}" stroke="${shade(c, -0.25)}" stroke-width="${w}" stroke-linejoin="round"`;
const r = n => Math.round(n * 10) / 10;

// ---------- Đồ đạc trong phòng ----------
const ITEMS = {
  window: (x = 22, y = 26, w = 86, h = 72) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" ${ln('#D8F0FF', 3)}/><path d="M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}" stroke="#9AB8D0" stroke-width="3"/><circle cx="${x + 20}" cy="${y + 18}" r="8" fill="#FFE27A"/><path d="M${x + w - 34} ${y + h - 14} q10 -12 22 0" fill="#fff" opacity=".9"/>`,
  door: (x = 300, y = 50, w = 78, h = 148, c = '#B5793F') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" ${ln(c, 3)}/><rect x="${x + 10}" y="${y + 12}" width="${w - 20}" height="${h * 0.38}" rx="3" fill="none" stroke="${shade(c, -0.25)}" stroke-width="2"/><circle cx="${x + w - 14}" cy="${y + h * 0.55}" r="4.5" ${ln('#FFD23F', 2)}/>`,
  sofa: (x = 140, c = '#5B8CFF') => `<rect x="${x + 10}" y="128" width="150" height="40" rx="14" ${ln(c, 3)}/><rect x="${x}" y="150" width="170" height="40" rx="12" ${ln(c, 3)}/><rect x="${x + 10}" y="188" width="10" height="10" fill="#33405e"/><rect x="${x + 150}" y="188" width="10" height="10" fill="#33405e"/><rect x="${x + 20}" y="140" width="34" height="24" rx="8" ${ln('#FFD23F', 2.5)}/>`,
  plant: (x = 346) => `<path d="M${x} 196 l6 -30 h28 l6 30 z" ${ln('#E07A4F', 2.5)}/><path d="M${x + 20} 168 C${x + 4} 140 ${x - 4} 122 ${x + 10} 108 M${x + 20} 168 C${x + 26} 136 ${x + 34} 120 ${x + 46} 116 M${x + 20} 168 C${x + 14} 146 ${x + 22} 128 ${x + 26} 100" stroke="#2A9A5E" stroke-width="3" fill="none"/>`
    + [[8, 110], [30, 104], [44, 118], [6, 132], [34, 136]].map(([dx, y]) => `<ellipse cx="${x + dx}" cy="${y}" rx="9" ry="6" ${ln('#3CC47C', 2)} transform="rotate(-25 ${x + dx} ${y})"/>`).join(''),
  board: (x = 110, y = 22, w = 180, h = 96) => `<rect x="${x - 6}" y="${y - 6}" width="${w + 12}" height="${h + 12}" rx="6" ${ln('#B5793F', 3)}/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#2F6B4F"/><path d="M${x + 16} ${y + 24} h${w * 0.4} M${x + 16} ${y + 44} h${w * 0.55}" stroke="#ffffffaa" stroke-width="3" stroke-linecap="round"/><rect x="${x + w * 0.3}" y="${y + h - 2}" width="40" height="6" rx="2" fill="#fff"/>`,
  shelf: (x, y, w, h, colors = ['#EF5B5B', '#4F7CFF', '#FFD23F', '#3CC47C', '#9B6BFF', '#FF9F43']) => {
    let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" ${ln('#C98A55', 3)}/>`;
    const rows = Math.max(1, Math.round(h / 44));
    for (let i = 0; i < rows; i++) {
      const sy = y + (h / rows) * (i + 1);
      let bx = x + 6, k = i * 2;
      while (bx < x + w - 14) { const bw = 7 + ((k * 5) % 6), bh = (h / rows) * (0.6 + ((k * 7) % 4) * 0.08); s += `<rect x="${bx}" y="${r(sy - 4 - bh)}" width="${bw}" height="${r(bh)}" rx="1.5" ${ln(colors[k % colors.length], 1.5)}/>`; bx += bw + 2; k++; }
      s += `<rect x="${x}" y="${r(sy - 4)}" width="${w}" height="6" fill="#A86F48"/>`;
    }
    return s;
  },
  emptyShelf: (x, y, w, h) => { let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" ${ln('#E9C08F', 3)}/>`; const rows = Math.max(1, Math.round(h / 50)); for (let i = 1; i <= rows; i++) s += `<rect x="${x}" y="${r(y + (h / rows) * i - 5)}" width="${w}" height="6" fill="#C98A55"/>`; return s; },
  desk: (x, y = 170, w = 110, c = '#E9A85F') => `<rect x="${x}" y="${y}" width="${w}" height="12" rx="3" ${ln(c, 2.5)}/><rect x="${x + 8}" y="${y + 12}" width="8" height="${236 - y - 12}" fill="${shade(c, -0.3)}"/><rect x="${x + w - 16}" y="${y + 12}" width="8" height="${236 - y - 12}" fill="${shade(c, -0.3)}"/>`,
  counter: (x, w, c = '#E9A85F') => `<rect x="${x}" y="150" width="${w}" height="90" rx="4" ${ln(c, 3)}/><rect x="${x - 6}" y="144" width="${w + 12}" height="12" rx="4" ${ln(shade(c, -0.1), 2.5)}/>`,
  table: (x, w = 150, y = 168, c = '#E9A85F') => `<ellipse cx="${x + w / 2}" cy="${y}" rx="${w / 2}" ry="14" ${ln(c, 3)}/><rect x="${x + w / 2 - 6}" y="${y + 10}" width="12" height="${236 - y - 10}" fill="${shade(c, -0.3)}"/>`,
  painting: (x, y, w, h, c = '#8FD46B') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" ${ln('#C98A55', 3)}/><rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${h - 10}" fill="#CFE8FF"/><path d="M${x + 5} ${y + h - 5} L${x + w * 0.35} ${y + h * 0.45} L${x + w * 0.6} ${y + h * 0.7} L${x + w * 0.78} ${y + h * 0.5} L${x + w - 5} ${y + h - 5} Z" fill="${c}"/><circle cx="${x + w * 0.75}" cy="${y + h * 0.3}" r="${Math.min(w, h) * 0.1}" fill="#FFD23F"/>`,
  clock: (x, y) => `<circle cx="${x}" cy="${y}" r="16" ${ln('#ffffff', 3)}/><path d="M${x} ${y} V${y - 10} M${x} ${y} H${x + 8}" stroke="#33405e" stroke-width="2.5" stroke-linecap="round"/>`,
  bed: (x = 230, c = '#FF7EB6') => `<rect x="${x}" y="150" width="150" height="54" rx="8" ${ln(c, 3)}/><rect x="${x - 6}" y="112" width="18" height="100" rx="5" ${ln('#B5793F', 3)}/><rect x="${x + 8}" y="136" width="44" height="22" rx="10" ${ln('#ffffff', 2.5)}/><path d="M${x + 60} 150 h90 v54 h-90 z" fill="${shade(c, 0.25)}" stroke="${shade(c, -0.25)}" stroke-width="2.5"/>`,
  lamp: (x, y = 120) => `<path d="M${x - 16} ${y} h32 l-8 -24 h-16 z" ${ln('#FFD23F', 2.5)}/><rect x="${x - 2}" y="${y}" width="4" height="34" fill="#7C8799"/><rect x="${x - 12}" y="${y + 32}" width="24" height="6" rx="2" fill="#7C8799"/>`,
  cupboard: (x, y = 40, w = 90, h = 70) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" ${ln('#F5F7FB', 3)}/><path d="M${x + w / 2} ${y} V${y + h}" stroke="#B9C2D3" stroke-width="2.5"/><circle cx="${x + w / 2 - 7}" cy="${y + h / 2}" r="3" fill="#7C8799"/><circle cx="${x + w / 2 + 7}" cy="${y + h / 2}" r="3" fill="#7C8799"/>`,
  stove: (x) => `<rect x="${x}" y="140" width="80" height="98" rx="4" ${ln('#F5F7FB', 3)}/><rect x="${x + 10}" y="170" width="60" height="44" rx="4" fill="#33405e"/><circle cx="${x + 22}" cy="152" r="6" fill="#7C8799"/><circle cx="${x + 58}" cy="152" r="6" fill="#7C8799"/>`,
  bathtub: (x) => `<path d="M${x} 170 h130 v20 q0 30 -30 30 h-70 q-30 0 -30 -30 z" ${ln('#F5F7FB', 3)}/><path d="M${x + 112} 170 v-40 q0 -10 10 -10 h8" stroke="#7C8799" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  tv: (x, y = 70) => `<rect x="${x}" y="${y}" width="96" height="60" rx="6" fill="#22304a"/><rect x="${x + 5}" y="${y + 5}" width="86" height="50" rx="3" fill="#5B8CFF"/><path d="M${x + 10} ${y + 50} l20 -22 l14 14 l10 -8 l20 16 z" fill="#8FD46B"/><rect x="${x + 40}" y="${y + 60}" width="16" height="10" fill="#33405e"/>`,
  computer: (x, y = 140) => `<rect x="${x}" y="${y - 40}" width="56" height="38" rx="4" fill="#33405e"/><rect x="${x + 4}" y="${y - 36}" width="48" height="30" rx="2" fill="#7FD8FF"/><rect x="${x + 22}" y="${y - 2}" width="12" height="8" fill="#7C8799"/><rect x="${x + 6}" y="${y + 6}" width="44" height="8" rx="2" fill="#B9C2D3"/>`,
  piano: (x) => `<rect x="${x}" y="120" width="130" height="80" rx="6" ${ln('#33405e', 3)}/><rect x="${x + 8}" y="150" width="114" height="22" fill="#fff"/>` + Array.from({ length: 9 }, (_, i) => `<rect x="${x + 16 + i * 12}" y="150" width="6" height="13" fill="#22304a"/>`).join('') + `<rect x="${x + 10}" y="200" width="8" height="36" fill="#22304a"/><rect x="${x + 112}" y="200" width="8" height="36" fill="#22304a"/>`,
  easel: (x) => `<path d="M${x} 236 L${x + 30} 100 L${x + 60} 236 M${x + 30} 100 V236" stroke="#A86F48" stroke-width="5" fill="none"/><rect x="${x - 6}" y="96" width="72" height="62" rx="3" ${ln('#ffffff', 3)}/><circle cx="${x + 18}" cy="120" r="10" fill="#EF5B5B"/><path d="M${x + 4} 150 q20 -24 52 -6" stroke="#4F7CFF" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="${x + 44}" cy="116" r="8" fill="#FFD23F"/>`,
  mat: (x, w, c = '#4F7CFF') => `<rect x="${x}" y="214" width="${w}" height="18" rx="6" ${ln(c, 2.5)}/>`,
  cage: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#ffffff55" stroke="#7C8799" stroke-width="3"/>` + Array.from({ length: Math.floor(w / 14) }, (_, i) => `<path d="M${x + 7 + i * 14} ${y} V${y + h}" stroke="#7C8799" stroke-width="2"/>`).join(''),
  eyechart: (x, y) => `<rect x="${x}" y="${y}" width="56" height="78" rx="3" ${ln('#ffffff', 2.5)}/>` + [[28, 22, 22], [20, 44, 13], [36, 44, 13], [16, 62, 8], [28, 62, 8], [40, 62, 8]].map(([dx, dy, fs]) => `<text x="${x + dx}" y="${y + dy}" font-family="Arial" font-weight="700" font-size="${fs}" text-anchor="middle" fill="#22304a">E</text>`).join(''),
  sign: (x, y, c = '#EF5B5B') => `<rect x="${x}" y="${y}" width="44" height="44" rx="8" ${ln('#ffffff', 2.5)}/><path d="M${x + 22} ${y + 9} V${y + 35} M${x + 9} ${y + 22} H${x + 35}" stroke="${c}" stroke-width="9" stroke-linecap="round"/>`,
  bunting: (y = 14) => { let s = `<path d="M0 ${y} Q200 ${y + 22} 400 ${y}" stroke="#7C8799" stroke-width="2" fill="none"/>`; const C = ['#EF5B5B', '#FFD23F', '#4F7CFF', '#3CC47C', '#FF7EB6', '#9B6BFF']; for (let i = 0; i < 12; i++) { const x = 16 + i * 32, yy = y + 22 * (1 - Math.pow((x - 200) / 200, 2)) * 0.5 + 2; s += `<path d="M${x - 10} ${r(yy)} L${x + 10} ${r(yy)} L${x} ${r(yy + 18)} Z" fill="${C[i % 6]}"/>`; } return s; },
  balloons: (x, y) => ['#EF5B5B', '#FFD23F', '#4F7CFF'].map((c, i) => `<path d="M${x + i * 16} ${y + 34} q4 30 -6 60" stroke="#7C8799" stroke-width="1.5" fill="none"/><ellipse cx="${x + i * 16}" cy="${y + 18 - (i % 2) * 8}" rx="13" ry="16" ${ln(c, 2)}/>`).join(''),
};

// ---------- Ngoài trời ----------
const OUT = {
  cloud: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff"><ellipse cx="0" cy="0" rx="26" ry="14"/><ellipse cx="18" cy="-8" rx="18" ry="14"/><ellipse cx="-16" cy="-4" rx="14" ry="10"/></g>`,
  sun: (x = 360, y = 36) => `<circle cx="${x}" cy="${y}" r="20" fill="#FFD84A"/><circle cx="${x}" cy="${y}" r="28" fill="#FFD84A" opacity=".3"/>`,
  tree: (x, base = 200, s = 1) => `<g transform="translate(${x} ${base}) scale(${s})"><rect x="-6" y="-44" width="12" height="44" fill="#A86F48"/><circle cx="0" cy="-64" r="30" ${ln('#3CC47C', 3)}/><circle cx="-18" cy="-50" r="18" ${ln('#3CC47C', 3)}/><circle cx="18" cy="-50" r="18" ${ln('#3CC47C', 3)}/><circle cx="-8" cy="-70" r="6" fill="#ffffff55"/></g>`,
  pine: (x, base = 200, s = 1) => `<g transform="translate(${x} ${base}) scale(${s})"><rect x="-5" y="-20" width="10" height="20" fill="#A86F48"/><path d="M0 -96 L28 -46 H-28 Z M0 -72 L34 -20 H-34 Z" ${ln('#2A9A5E', 3)}/></g>`,
  bush: (x, base = 200) => `<ellipse cx="${x}" cy="${base - 10}" rx="26" ry="16" ${ln('#4CC77A', 2.5)}/><circle cx="${x - 8}" cy="${base - 18}" r="3" fill="#FF7EB6"/><circle cx="${x + 10}" cy="${base - 14}" r="3" fill="#FFD23F"/>`,
  house: (x, base = 200, c = '#FFE7CF', roof = '#EF5B5B', s = 1) => `<g transform="translate(${x} ${base}) scale(${s})"><rect x="-50" y="-70" width="100" height="70" ${ln(c, 3)}/><path d="M-62 -66 L0 -116 L62 -66 Z" ${ln(roof, 3)}/><rect x="-14" y="-40" width="28" height="40" rx="3" ${ln('#B5793F', 2.5)}/><rect x="-42" y="-56" width="22" height="20" rx="2" ${ln('#D8F0FF', 2.5)}/><rect x="20" y="-56" width="22" height="20" rx="2" ${ln('#D8F0FF', 2.5)}/></g>`,
  building: (x, base, w, h, c) => { let s = `<rect x="${x}" y="${base - h}" width="${w}" height="${h}" ${ln(c, 2.5)}/>`; for (let yy = base - h + 12; yy < base - 24; yy += 24) for (let xx = x + 10; xx < x + w - 16; xx += 22) s += `<rect x="${xx}" y="${yy}" width="12" height="14" rx="2" fill="#D8F0FF"/>`; return s; },
  school: (x, base = 200) => `<rect x="${x}" y="${base - 90}" width="200" height="90" ${ln('#FFE27A', 3)}/><path d="M${x - 10} ${base - 86} L${x + 100} ${base - 128} L${x + 210} ${base - 86} Z" ${ln('#EF5B5B', 3)}/>`
    + [0, 1, 2, 3].map(i => `<rect x="${x + 14 + i * 50}" y="${base - 74}" width="26" height="22" rx="2" ${ln('#D8F0FF', 2)}/>`).join('') + `<rect x="${x + 84}" y="${base - 46}" width="32" height="46" rx="3" ${ln('#B5793F', 2.5)}/>`
    + `<path d="M${x + 100} ${base - 128} V${base - 160}" stroke="#7C8799" stroke-width="3"/><path d="M${x + 100} ${base - 160} h26 v16 h-26 z" fill="#EF5B5B"/><path d="M${x + 113} ${base - 155} l2 4 h4 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 h4 z" fill="#FFD23F"/>`,
  fence: (y = 196, c = '#F5E1C0') => `<path d="M0 ${y - 18} H400 M0 ${y - 6} H400" stroke="${shade(c, -0.2)}" stroke-width="4"/>` + Array.from({ length: 21 }, (_, i) => `<rect x="${i * 20 - 4}" y="${y - 30}" width="9" height="32" rx="2" ${ln(c, 2)}/>`).join(''),
  fountain: (x, base = 220) => `<ellipse cx="${x}" cy="${base - 8}" rx="70" ry="16" ${ln('#B9C2D3', 3)}/><ellipse cx="${x}" cy="${base - 12}" rx="58" ry="10" fill="#7FD8FF"/><rect x="${x - 8}" y="${base - 60}" width="16" height="48" ${ln('#B9C2D3', 2.5)}/><path d="M${x} ${base - 60} q-30 -20 -44 30 M${x} ${base - 60} q30 -20 44 30 M${x} ${base - 60} v-26" stroke="#7FD8FF" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  // đường phố phía sau, vỉa hè phía trước (nhân vật đứng trên vỉa hè)
  road: (y = 190) => `<rect y="${y}" width="400" height="30" fill="#7C8799"/><path d="M0 ${y + 15} H400" stroke="#fff" stroke-width="3" stroke-dasharray="22 16"/><rect y="${y + 30}" width="400" height="${220 - y}" fill="#E4E8F0"/><path d="M0 ${y + 30} H400" stroke="#B9C2D3" stroke-width="3"/>` + Array.from({ length: 10 }, (_, i) => `<path d="M${i * 44 + 20} ${y + 32} l-8 ${218 - y}" stroke="#D0D6E2" stroke-width="2"/>`).join(''),
  sidewalk: (y = 196, h = 20) => `<rect y="${y}" width="400" height="${h}" fill="#E4E8F0"/><path d="M0 ${y} H400" stroke="#B9C2D3" stroke-width="2"/>`,
  busstop: (x, base = 214) => `<rect x="${x}" y="${base - 96}" width="6" height="96" fill="#7C8799"/><rect x="${x - 18}" y="${base - 120}" width="42" height="30" rx="6" ${ln('#4F7CFF', 2.5)}/><text x="${x + 3}" y="${base - 99}" font-family="Arial" font-weight="900" font-size="16" text-anchor="middle" fill="#fff">BUS</text><rect x="${x + 30}" y="${base - 84}" width="80" height="6" rx="3" fill="#7C8799"/><rect x="${x + 36}" y="${base - 30}" width="68" height="8" rx="3" ${ln('#FF9F43', 2)}/>`,
  lake: (x, y, w, h) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" ${ln('#7FD8FF', 3)}/><path d="M${x - w * 0.4} ${y} q10 -6 20 0 M${x + w * 0.1} ${y + h * 0.3} q10 -6 20 0" stroke="#fff" stroke-width="2.5" fill="none"/>`,
  ferris: (x, base = 200) => { let s = `<path d="M${x - 40} ${base} L${x} ${base - 80} L${x + 40} ${base}" stroke="#7C8799" stroke-width="5" fill="none"/><circle cx="${x}" cy="${base - 80}" r="64" fill="none" stroke="#9B6BFF" stroke-width="5"/>`; const C = ['#EF5B5B', '#FFD23F', '#4F7CFF', '#3CC47C', '#FF7EB6', '#FF9F43', '#2EC4B6', '#9B6BFF']; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, px = x + 64 * Math.cos(a), py = base - 80 + 64 * Math.sin(a); s += `<path d="M${x} ${base - 80} L${r(px)} ${r(py)}" stroke="#B9C2D3" stroke-width="2"/><rect x="${r(px - 9)}" y="${r(py - 4)}" width="18" height="14" rx="4" ${ln(C[i], 2)}/>`; } return s; },
  tent: (x, base, c = '#EF5B5B') => `<path d="M${x - 44} ${base} L${x} ${base - 70} L${x + 44} ${base} Z" ${ln(c, 3)}/><path d="M${x - 12} ${base} L${x} ${base - 40} L${x + 12} ${base} Z" fill="${shade(c, -0.35)}"/>`,
  rock: (x, base) => `<path d="M${x - 34} ${base} q4 -34 30 -38 q30 2 38 38 z" ${ln('#B9C2D3', 3)}/>`,
  zoofence: (y = 200) => `<path d="M0 ${y - 40} H400" stroke="#A86F48" stroke-width="5"/>` + Array.from({ length: 11 }, (_, i) => `<rect x="${i * 40}" y="${y - 50}" width="8" height="52" fill="#A86F48"/>`).join('') + `<path d="M0 ${y - 22} H400" stroke="#A86F48" stroke-width="4"/>`,
  shopfront: (x, base, w, c, awning = '#EF5B5B') => `<rect x="${x}" y="${base - 110}" width="${w}" height="110" ${ln(c, 3)}/>` + Array.from({ length: Math.floor(w / 24) }, (_, i) => `<path d="M${x + i * 24} ${base - 110} h24 v20 q-12 10 -24 0 z" fill="${i % 2 ? '#fff' : awning}" stroke="${shade(awning, -0.2)}" stroke-width="1.5"/>`).join('') + `<rect x="${x + 14}" y="${base - 74}" width="${w - 28}" height="44" rx="3" ${ln('#D8F0FF', 2.5)}/>`,
  hoop: (x, base = 200) => `<rect x="${x}" y="${base - 120}" width="6" height="120" fill="#7C8799"/><rect x="${x - 22}" y="${base - 140}" width="50" height="34" rx="3" ${ln('#ffffff', 2.5)}/><path d="M${x - 10} ${base - 106} h26 l-4 18 h-18 z" fill="none" stroke="#FF9F43" stroke-width="3"/>`,
  slide: (x, base = 200) => `<path d="M${x} ${base} V${base - 70} H${x + 20} L${x + 80} ${base}" ${ln('#FF9F43', 3)}/><path d="M${x} ${base - 70} V${base}" stroke="#7C8799" stroke-width="5"/>`,
  field: (y = 150) => `<rect y="${y}" width="400" height="${250 - y}" fill="#8FD46B"/><path d="M0 ${y + 30} q100 -10 200 0 t200 0" stroke="#7CC45A" stroke-width="10" fill="none"/>`,
  sea: (y = 150) => `<rect y="${y}" width="400" height="40" fill="#5BC0FF"/><path d="M0 ${y + 12} q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#fff" stroke-width="2.5" fill="none"/><rect y="${y + 40}" width="400" height="${210 - y}" fill="#FCE3A8"/>`,
};

// ---------- Ghép cảnh ----------
function room(wall, floor, inner, pat = '#00000010') {
  return `<rect width="400" height="250" fill="${wall}"/><defs><pattern id="wp" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="14" cy="14" r="2.2" fill="${pat}"/></pattern></defs><rect width="400" height="200" fill="url(#wp)"/>`
    + `<rect y="196" width="400" height="54" ${ln(floor)}/><path d="M0 214 H400 M0 232 H400" stroke="${shade(floor, -0.15)}" stroke-width="2" opacity=".6"/>` + inner;
}
function outdoor(sky, ground, inner, groundY = 196) {
  return `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky}"/><stop offset="1" stop-color="${shade(sky, 0.35)}"/></linearGradient></defs><rect width="400" height="250" fill="url(#sky)"/>`
    + inner.sky + `<rect y="${groundY}" width="400" height="${250 - groundY}" fill="${ground}"/>` + inner.ground;
}
const I = ITEMS, O = OUT;

export const SCENES = {
  living: () => room('#FFE7CF', '#E9C08F', I.window() + I.sofa() + I.plant(), '#F7D3B0'),
  livingtable: () => room('#FFE7CF', '#E9C08F', I.window() + I.plant(20) + I.painting(270, 40, 80, 56) + I.table(140, 130, 170, '#E9A85F'), '#F7D3B0'),
  livingdoor: () => room('#FFE7CF', '#E9C08F', I.window() + I.door() + I.sofa(130), '#F7D3B0'),
  party: () => room('#FFF1D6', '#E9C08F', I.bunting() + I.window() + I.balloons(330, 40) + I.table(130, 140, 176, '#FF7EB6'), '#F7D3B0'),
  bedroom: () => room('#E9E4FF', '#E9C08F', I.window(30, 30, 80, 66) + I.window(284, 28, 80, 66) + I.bed(236) + I.desk(40, 168, 100) + I.lamp(70, 132) + I.door(150, 60, 64, 136, '#C98A55'), '#D6CCFF'),
  kitchen: () => room('#E3F7EE', '#D9C3A0', I.cupboard(20, 40, 100, 66) + I.cupboard(280, 40, 100, 66) + I.stove(300) + I.window(150, 30, 90, 70) + I.counter(20, 110, '#F5F7FB'), '#BFEBD5'),
  dining: () => room('#FFF1D6', '#E9C08F', I.window(24, 28, 84, 68) + I.painting(290, 30, 80, 56) + I.clock(200, 40) + I.table(120, 160, 172), '#F7D3B0'),
  bathroom: () => room('#DDF4FF', '#C9D6E8', I.bathtub(230) + `<rect x="40" y="40" width="60" height="70" rx="30" ${ln('#D8F0FF', 3)}/>` + I.plant(140), '#BFE6FF'),
  classroom: () => room('#FFF6E0', '#E9C08F', I.board(110, 24, 180, 92) + I.window(14, 30, 70, 64) + I.clock(340, 40) + I.desk(10, 186, 100) + I.desk(290, 186, 100), '#F7E3B5'),
  library: () => room('#FFF1D6', '#D9A86E', I.shelf(10, 30, 120, 166) + I.shelf(270, 30, 120, 166) + I.window(160, 30, 80, 60) + I.desk(140, 176, 120), '#F7D3B0'),
  clinic: () => room('#E6F6FF', '#C9D6E8', I.eyechart(30, 40) + I.sign(180, 30) + `<rect x="250" y="140" width="140" height="30" rx="6" ${ln('#ffffff', 3)}/><rect x="256" y="170" width="8" height="60" fill="#7C8799"/><rect x="376" y="170" width="8" height="60" fill="#7C8799"/>` + I.plant(110), '#CDEBFF'),
  artroom: () => room('#FFF0F6', '#E9C08F', I.painting(20, 30, 70, 54, '#FF9F43') + I.painting(110, 24, 80, 60) + I.painting(300, 30, 76, 58, '#9B6BFF') + I.easel(320) + I.desk(150, 180, 120, '#FFD23F'), '#FFD3E6'),
  musicroom: () => room('#F1E8FF', '#E9C08F', I.piano(250) + I.window(20, 30, 76, 64) + `<path d="M140 50 q10 -16 20 0 v40 M180 40 v50" stroke="#9B6BFF" stroke-width="4" fill="none"/><circle cx="134" cy="92" r="8" fill="#9B6BFF"/><circle cx="174" cy="92" r="8" fill="#9B6BFF"/>`, '#E0D0FF'),
  computerroom: () => room('#E8F1FF', '#C9D6E8', I.window(20, 30, 80, 64) + I.desk(10, 176, 180, '#B9C2D3') + I.desk(210, 176, 180, '#B9C2D3') + I.computer(30, 176) + I.computer(110, 176) + I.computer(230, 176) + I.computer(310, 176), '#D0E2FF'),
  gym: () => room('#FFF3E0', '#E9A85F', `<rect x="20" y="30" width="120" height="70" fill="none" stroke="#FF9F43" stroke-width="4"/>` + I.mat(30, 140, '#4F7CFF') + I.mat(230, 140, '#EF5B5B') + O.hoop(330, 196), '#FFE0B5'),
  shop: () => room('#FFF6E0', '#D9A86E', I.emptyShelf(14, 40, 150, 150) + I.emptyShelf(236, 40, 150, 150) + I.counter(150, 100), '#F7E3B5'),
  bookshop: () => room('#FFF6E0', '#D9A86E', I.shelf(14, 40, 130, 150) + I.emptyShelf(256, 40, 130, 150) + I.counter(150, 100), '#F7E3B5'),
  petshop: () => room('#EFFBEF', '#D9A86E', I.cage(20, 50, 110, 80) + I.cage(270, 50, 110, 80) + I.emptyShelf(20, 140, 110, 56) + I.emptyShelf(270, 140, 110, 56), '#D3F2D3'),
  toyshop: () => room('#FFF0F6', '#D9A86E', I.emptyShelf(14, 36, 150, 160) + I.emptyShelf(236, 36, 150, 160) + I.bunting(10), '#FFD3E6'),
  cafe: () => room('#FFF1D6', '#C98A55', I.window(20, 30, 90, 70) + I.counter(250, 140, '#B5793F') + I.table(120, 110, 176, '#FFD23F') + I.painting(150, 30, 70, 50), '#F7D3B0'),
  // ngoài trời
  street: () => outdoor('#9FD8FF', '#E4E8F0', { sky: O.cloud(70, 40) + O.cloud(300, 30, 0.8) + O.building(0, 190, 90, 150, '#FFB4A2') + O.building(96, 190, 70, 110, '#FFE27A') + O.building(300, 190, 100, 140, '#A0C4FF') + O.building(240, 190, 56, 90, '#B9FBC0'), ground: O.road() }),
  busstop: () => outdoor('#9FD8FF', '#E4E8F0', { sky: O.cloud(80, 40) + O.sun() + O.building(60, 190, 110, 130, '#FFB4A2') + O.building(176, 190, 80, 96, '#B9FBC0') + O.tree(330, 196, 0.9), ground: O.road() + O.busstop(20, 236) }),
  square: () => outdoor('#9FD8FF', '#F2E2C4', { sky: O.cloud(60, 40) + O.sun() + O.tree(40, 196) + O.tree(360, 196) + O.house(130, 196, '#FFE7CF', '#4F7CFF', 0.8) + O.house(270, 196, '#E2F0FF', '#EF5B5B', 0.8), ground: O.fountain(200, 226) }),
  schoolgate: () => outdoor('#9FD8FF', '#E4E8F0', { sky: O.cloud(60, 36) + O.school(100, 196) + O.tree(40, 196) + O.tree(360, 196), ground: '' }),
  schoolyard: () => outdoor('#9FD8FF', '#F2D8A7', { sky: O.cloud(60, 36) + O.cloud(260, 26, 0.7) + O.school(150, 170) + O.tree(50, 196) + O.hoop(360, 196), ground: '' }),
  park: () => outdoor('#9FD8FF', '#8FD46B', { sky: O.cloud(70, 40) + O.sun() + O.tree(40, 170) + O.pine(110, 170) + O.tree(340, 170), ground: O.lake(300, 196, 70, 16) + O.bush(50, 214) + `<path d="M120 250 Q160 200 230 196" stroke="#F2E2C4" stroke-width="26" fill="none"/>` }, 170),
  playground: () => outdoor('#9FD8FF', '#8FD46B', { sky: O.cloud(70, 40) + O.sun() + O.tree(40, 180) + O.slide(300, 196) + O.fence(180), ground: '' }, 180),
  funfair: () => outdoor('#B9E2FF', '#F2E2C4', { sky: O.cloud(60, 36) + O.ferris(300, 200) + O.tent(80, 196, '#FF7EB6') + I.bunting(8) + I.balloons(150, 40), ground: '' }),
  zoo: () => outdoor('#9FD8FF', '#C9E79A', { sky: O.cloud(70, 36) + O.sun() + O.tree(40, 180) + O.tree(200, 176, 0.8) + O.tree(360, 180) + O.rock(300, 180), ground: O.zoofence(206) }, 176),
  garden: () => outdoor('#9FD8FF', '#8FD46B', { sky: O.cloud(70, 40) + O.sun() + O.house(300, 190, '#FFE7CF', '#EF5B5B', 1) + O.tree(60, 186), ground: O.bush(160, 220) + O.bush(240, 226) + O.fence(200) }, 186),
  shopstreet: () => outdoor('#9FD8FF', '#E4E8F0', { sky: O.cloud(70, 36) + O.shopfront(10, 190, 180, '#FFE7CF') + O.shopfront(210, 190, 180, '#E2F0FF', '#4F7CFF'), ground: O.road() }),
};

export function sceneSVG(name) {
  const f = SCENES[name];
  if (!f) throw new Error('Chưa có cảnh: ' + name);
  return f();
}

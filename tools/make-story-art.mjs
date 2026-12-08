// Vẽ tranh cho truyện "Lucy's family photo" (Lớp 3 Unit 11), hai kiểu để so sánh:
//   a: nhân vật lấy từ bộ tranh miễn phí Open Peeps (Pablo Stanley, CC0; dữ liệu nét vẽ trong tools/peeps-3-11.json)
//   b: nhân vật vẽ riêng bằng js/avatar.js (cùng phong cách với bản đồ Thế giới Lớp 3)
// Chạy: node tools/make-story-art.mjs  -> art/story/3-11-a/*.svg và art/story/3-11-b/*.svg
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { avatarSVG, PRESETS, shade } from '../js/avatar.js';

const PEEPS = JSON.parse(readFileSync(new URL('./peeps-3-11.json', import.meta.url)));
const INK = '#1d1d1f';

// ---------- Nhân vật ----------
// Chiều cao tương đối (người lớn = 1) để nhìn hình là biết ai lớn, ai nhỏ
const HEIGHT = {
  father: 1, mother: 0.95, tom: 0.86, anna: 0.78, lucy: 0.66, ben: 0.68, 'ben-point': 0.68,
  'nam-father': 1, 'nam-mother': 0.94, 'nam-brother': 0.86, 'nam-sister': 0.78, nam: 0.64,
  'fam-father': 1, 'fam-mother': 0.94, 'fam-brother': 0.86, 'fam-sister': 0.78, 'fam-lbrother': 0.6, 'fam-baby': 0.46, me: 0.66,
};
const kid = (o) => ({ ...PRESETS.boy, ...o });
const VN = { skin: 2, hairC: 0, eyeC: 0 };
const CAST_B = {
  lucy: [kid({ gender: 'girl', hair: 'twin', hairC: 3, skin: 0, eyes: 'big', eyeC: 1, top: 'dress', topC: 7, bottom: 'skirt', botC: 7, shoeC: 0, acc: 'bow', height: 'short' }), {}],
  ben: [kid({ hair: 'spiky', hairC: 2, skin: 1, top: 'striped', topC: 5, bottom: 'shorts', botC: 10, shoeC: 2, height: 'short' }), {}],
  'ben-point': [kid({ hair: 'spiky', hairC: 2, skin: 1, top: 'striped', topC: 5, bottom: 'shorts', botC: 10, shoeC: 2, height: 'short' }), { pose: 'point' }],
  tom: [kid({ hair: 'side', hairC: 3, skin: 0, eyeC: 1, top: 'hoodie', topC: 3, bottom: 'pants', botC: 10, shoeC: 9, height: 'tall', build: 'slim' }), { pose: 'wave' }],
  anna: [kid({ gender: 'girl', hair: 'long', hairC: 3, skin: 0, eyes: 'big', eyeC: 1, top: 'tshirt', topC: 2, bottom: 'skirt', botC: 4, shoeC: 4, acc: 'headband', height: 'tall', build: 'slim' }), {}],
  father: [kid({ hair: 'side', hairC: 1, skin: 0, top: 'shirt', topC: 5, bottom: 'pants', botC: 10, shoeC: 11, acc: 'glasses', height: 'tall' }), { adult: true }],
  mother: [kid({ gender: 'girl', hair: 'bob', hairC: 3, skin: 0, eyes: 'calm', eyeC: 1, top: 'dress', topC: 6, bottom: 'skirt', botC: 6, shoeC: 0, acc: 'none', height: 'tall' }), { adult: true }],
  nam: [kid({ ...VN, hair: 'short', top: 'tshirt', topC: 1, bottom: 'shorts', botC: 10, shoeC: 5, height: 'short' }), {}],
  'nam-father': [kid({ ...VN, hair: 'side', top: 'shirt', topC: 4, bottom: 'pants', botC: 10, shoeC: 11, height: 'tall' }), { adult: true }],
  'nam-mother': [kid({ ...VN, gender: 'girl', hair: 'long', eyes: 'calm', top: 'long', topC: 7, bottom: 'pants', botC: 9, shoeC: 0, acc: 'none', height: 'tall' }), { adult: true }],
  'nam-brother': [kid({ ...VN, hair: 'spiky', top: 'hoodie', topC: 9, bottom: 'pants', botC: 10, shoeC: 0, height: 'tall', build: 'slim' }), {}],
  'nam-sister': [kid({ ...VN, gender: 'girl', hair: 'ponytail', eyes: 'big', top: 'tshirt', topC: 6, bottom: 'skirt', botC: 5, shoeC: 7, acc: 'flower', height: 'tall', build: 'slim' }), {}],
  'fam-father': [kid({ ...VN, hair: 'short', top: 'shirt', topC: 10, bottom: 'pants', botC: 11, shoeC: 11, height: 'tall', acc: 'none' }), { adult: true, mustache: true }],
  'fam-mother': [kid({ ...VN, gender: 'girl', hair: 'bun', eyes: 'calm', top: 'dress', topC: 0, bottom: 'skirt', botC: 0, shoeC: 10, acc: 'none', height: 'tall' }), { adult: true }],
  'fam-brother': [kid({ ...VN, hair: 'side', top: 'long', topC: 5, bottom: 'pants', botC: 10, shoeC: 0, height: 'tall', build: 'slim' }), {}],
  'fam-lbrother': [kid({ ...VN, hair: 'buzz', top: 'tshirt', topC: 2, bottom: 'shorts', botC: 5, shoeC: 0, height: 'short', build: 'round' }), {}],
  'fam-sister': [kid({ ...VN, gender: 'girl', hair: 'bob', eyes: 'big', top: 'striped', topC: 7, bottom: 'skirt', botC: 6, shoeC: 7, acc: 'headband', height: 'tall', build: 'slim' }), {}],
  'fam-baby': [kid({ ...VN, gender: 'girl', hair: 'bun', eyes: 'happy', top: 'dress', topC: 2, bottom: 'skirt', botC: 2, shoeC: 7, acc: 'bow', height: 'short', build: 'round' }), {}],
  me: [kid({ ...VN, hair: 'short', top: 'tshirt', topC: 3, bottom: 'shorts', botC: 10, shoeC: 0, height: 'short' }), {}],
};
// Kiểu b: hệ số phóng thêm để thấy rõ tuổi (anh chị lớn hơn, em bé nhỏ hơn)
const SCALE_B = { father: 1.12, mother: 1.08, 'nam-father': 1.12, 'nam-mother': 1.08, 'fam-father': 1.12, 'fam-mother': 1.08, tom: 1.04, anna: 1.04, 'nam-brother': 1.1, 'nam-sister': 1.03, 'fam-brother': 1.1, 'fam-sister': 1.03, 'fam-baby': 0.72, 'fam-lbrother': 0.9 };

const inner = svg => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');

// Đặt nhân vật: cx = tâm đầu, base = mặt đất, H = chiều cao của người lớn trong khung này
function fig(style, id, cx, base, H, flip = false) {
  if (id === 'kitty') return cat(style, cx, base, H * 0.3, flip);
  if (style === 'a') {
    const P = PEEPS[id]; const [x, y, w, hh] = P.box; const hd = P.head;
    const s = (H * (HEIGHT[id] || 1)) / hh;
    const hx = hd[0] + hd[2] / 2;
    const tx = flip ? cx + hx * s : cx - hx * s;
    return `<g transform="translate(${r(tx)} ${r(base - (y + hh) * s)}) scale(${flip ? -r4(s) : r4(s)} ${r4(s)})">${P.svg}</g>`;
  }
  const [cfg, opt] = CAST_B[id];
  const s = (H / 300) * 0.86 * (SCALE_B[id] || 1);
  const tx = flip ? cx + 100 * s : cx - 100 * s;
  return `<g transform="translate(${r(tx)} ${r(base - 296 * s)}) scale(${flip ? -r4(s) : r4(s)} ${r4(s)})">${inner(avatarSVG(cfg, opt))}</g>`;
}
const r = n => Math.round(n * 10) / 10, r4 = n => Math.round(n * 10000) / 10000;

// Đầu của nhân vật (ảnh nhỏ trong khung chat)
function face(style, id) {
  if (style === 'a') {
    const P = PEEPS[id]; const [x, y, w, h] = P.head; const m = Math.max(w, h) * 0.12; const S = Math.max(w, h) + 2 * m;
    const cx = x + w / 2, cy = y + h / 2;
    return svgDoc(`${cx - S / 2} ${cy - S / 2} ${S} ${S}`, `<circle cx="${cx}" cy="${cy}" r="${S / 2}" fill="#FFE9C7"/><g>${P.headSvg}</g>`);
  }
  const [cfg, opt] = CAST_B[id];
  return avatarSVG(cfg, { ...opt, pose: undefined, crop: 'head' });
}

// ---------- Con mèo Kitty ----------
function cat(style, cx, base, H, flip) {
  const s = H / 100;
  const A = style === 'a';
  const body = A ? '#ffffff' : '#FFB347', line = A ? INK : shade('#FFB347', -0.35), sw = A ? 5 : 4;
  const st = `fill="${body}" stroke="${line}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`;
  const so = `fill="none" stroke="${line}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`;
  const stripes = A ? `<path d="M-14 -40 q4 6 0 12 M0 -42 q4 6 0 12 M14 -40 q4 6 0 12" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`
    : `<path d="M-14 -40 q4 6 0 12 M0 -42 q4 6 0 12 M14 -40 q4 6 0 12" stroke="#E8892B" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  const g = `<path ${so} d="M30 -6 C62 -4 66 -40 50 -52"/>`
    + `<path ${st} d="M-32 0 C-38 -36 -26 -58 0 -58 C26 -58 38 -36 32 0 Z"/>` + stripes
    + `<path ${st} d="M-30 -66 L-34 -100 L-12 -84 Z"/><path ${st} d="M30 -66 L34 -100 L12 -84 Z"/>`
    + `<ellipse ${st} cx="0" cy="-70" rx="34" ry="28"/>`
    + `<path ${so} d="M-30 -66 L-34 -100 L-12 -84"/><path ${so} d="M30 -66 L34 -100 L12 -84"/>`
    + (A ? '' : `<path d="M-27 -84 L-29 -94 L-19 -87 Z M27 -84 L29 -94 L19 -87 Z" fill="#FF9EB5"/>`)
    + `<circle cx="-12" cy="-72" r="4.5" fill="${INK}"/><circle cx="12" cy="-72" r="4.5" fill="${INK}"/>`
    + `<path d="M-4 -62 L4 -62 L0 -58 Z" fill="${A ? INK : '#FF7E9D'}"/><path d="M0 -58 q-5 6 -10 2 M0 -58 q5 6 10 2" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`
    + `<path d="M-18 -62 L-40 -66 M-18 -58 L-40 -56 M18 -62 L40 -66 M18 -58 L40 -56" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`
    + `<ellipse ${st} cx="-14" cy="-2" rx="10" ry="6"/><ellipse ${st} cx="14" cy="-2" rx="10" ry="6"/>`
    + (A ? '' : `<circle cx="-24" cy="-62" r="6" fill="#FF8A8A" opacity=".4"/><circle cx="24" cy="-62" r="6" fill="#FF8A8A" opacity=".4"/>`);
  return `<g transform="translate(${r(cx)} ${r(base)}) scale(${flip ? -s : s} ${s})">${g}</g>`;
}

// ---------- Khung cảnh ----------
const svgDoc = (vb, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>`;
function panelDoc(body) {
  return svgDoc('0 0 400 250', `<clipPath id="pc"><rect width="400" height="250" rx="18"/></clipPath><g clip-path="url(#pc)">${body}</g>`);
}
function theme(style) {
  const A = style === 'a';
  const ln = (c, w = 2.5) => A ? `fill="${c}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"` : `fill="${c}" stroke="${shade(c, -0.25)}" stroke-width="${w}" stroke-linejoin="round"`;
  return {
    A, ln,
    wall: A ? '#FCEBD9' : '#FFE7CF', floor: A ? '#F4D9B0' : '#E9C08F', sofa: A ? '#9CC8F0' : '#5B8CFF', plant: A ? '#A8D88A' : '#3CC47C', frameC: A ? '#ffffff' : '#C98A55', photoBg: A ? '#EAF4FF' : '#CFE8FF',
  };
}
function room(style, { window: win = true, sofa = true, plant = true, door = false, frame = false } = {}) {
  const T = theme(style); const { ln } = T;
  let s = `<rect width="400" height="250" fill="${T.wall}"/>`;
  if (!T.A) s += `<rect width="400" height="250" fill="url(#wallpat)"/><defs><pattern id="wallpat" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="14" cy="14" r="2.2" fill="#F7D3B0"/></pattern></defs>`;
  s += `<rect y="196" width="400" height="54" ${ln(T.floor)}/>` + (T.A ? '' : `<path d="M0 214 H400 M0 232 H400" stroke="#D9A86E" stroke-width="2" opacity=".6"/>`);
  if (win) s += `<rect x="22" y="26" width="86" height="72" rx="6" ${ln('#D8F0FF', 3)}/><path d="M65 26 V98 M22 62 H108" stroke="${T.A ? INK : '#9AB8D0'}" stroke-width="3"/>`
    + (T.A ? '' : `<circle cx="44" cy="44" r="9" fill="#FFE27A"/><path d="M76 82 q10 -12 22 0" fill="#fff" opacity=".9"/>`);
  if (door) s += `<rect x="300" y="50" width="78" height="148" rx="4" ${ln(T.A ? '#F3C98B' : '#B5793F', 3)}/><rect x="310" y="62" width="58" height="56" rx="3" fill="none" stroke="${T.A ? INK : '#8E5A2B'}" stroke-width="2"/><circle cx="364" cy="130" r="4.5" ${ln('#FFD23F', 2)}/>`;
  if (sofa) s += `<rect x="150" y="128" width="150" height="40" rx="14" ${ln(T.sofa, 3)}/><rect x="140" y="150" width="170" height="40" rx="12" ${ln(T.sofa, 3)}/><rect x="150" y="188" width="10" height="10" fill="${T.A ? INK : '#33405e'}"/><rect x="290" y="188" width="10" height="10" fill="${T.A ? INK : '#33405e'}"/>`
    + `<rect x="160" y="140" width="34" height="24" rx="8" ${ln(T.A ? '#FFD9A0' : '#FFD23F', 2.5)}/>`;
  if (plant) s += `<path d="M346 196 l6 -30 h28 l6 30 z" ${ln(T.A ? '#F2B48F' : '#E07A4F', 2.5)}/><path d="M366 168 C350 140 342 122 356 108 M366 168 C372 136 380 120 392 116 M366 168 C360 146 368 128 372 100" stroke="${T.A ? INK : '#2A9A5E'}" stroke-width="3" fill="none"/>`
    + [[354, 110], [376, 104], [390, 118], [352, 132], [380, 136]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="6" ${ln(T.plant, 2)} transform="rotate(-25 ${x} ${y})"/>`).join('');
  return s;
}

// Bức ảnh gia đình của Lucy: bố, mẹ, anh Tom, chị Anna, mèo Kitty (đúng thứ tự trong stories.js)
const PHOTO_ORDER = ['father', 'mother', 'tom', 'anna', 'kitty'];
function familyPhoto(style, x, y, w, h, point = -1, tilt = 0) {
  const T = theme(style); const { ln } = T;
  const pad = w * 0.05;
  const ix = x + pad, iy = y + pad, iw = w - 2 * pad, ih = h - 2 * pad;
  const base = iy + ih - ih * 0.04, H = ih * 0.86;
  const xs = [0.15, 0.36, 0.56, 0.75, 0.91].map(f => ix + iw * f);
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${T.A ? 4 : 6}" ${ln(T.frameC, T.A ? 3 : 4)}/>`;
  s += `<clipPath id="ph${x | 0}${y | 0}"><rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" rx="2"/></clipPath>`;
  let inside = `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" fill="${T.photoBg}"/>`
    + `<path d="M${ix} ${iy + ih * 0.78} Q${ix + iw / 2} ${iy + ih * 0.7} ${ix + iw} ${iy + ih * 0.78} V${iy + ih} H${ix} Z" fill="${T.A ? '#D6EFC4' : '#8FD46B'}"/>`;
  if (point >= 0) inside += `<ellipse cx="${xs[point]}" cy="${point === 4 ? base - H * 0.14 : base - H * 0.5}" rx="${iw * 0.11}" ry="${point === 4 ? H * 0.2 : H * 0.56}" fill="#FFD84A" opacity=".75"/>`;
  PHOTO_ORDER.forEach((id, i) => { inside += fig(style, id, xs[i], base, H); });
  s += `<g clip-path="url(#ph${x | 0}${y | 0})">${inside}</g>`;
  if (!T.A) s += `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" fill="none" stroke="#9A6438" stroke-width="2"/>`;
  const out = tilt ? `<g transform="rotate(${tilt} ${x + w / 2} ${y + h / 2})">${s}</g>` : s;
  return { svg: out, target: point >= 0 ? [xs[point], point === 4 ? base - H * 0.32 : base - H * 1.02] : null };
}
// Mũi tên chỉ vào người trong ảnh
function pointer(style, from, to) {
  const c = style === 'a' ? INK : '#F59E0B';
  const [x1, y1] = from, [x2, y2] = to;
  const mx = (x1 + x2) / 2 - 20, my = Math.min(y1, y2) + 10;
  const ang = Math.atan2(y2 - my, x2 - mx);
  const ah = (a) => [x2 - 11 * Math.cos(ang + a), y2 - 11 * Math.sin(ang + a)].map(r).join(' ');
  return `<path d="M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}" stroke="${c}" stroke-width="3.5" stroke-dasharray="6 6" fill="none" stroke-linecap="round"/>`
    + `<path d="M${ah(0.5)} L${x2} ${y2} L${ah(-0.5)}" stroke="${c}" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
}

// ---------- Các khung truyện ----------
function panels(style) {
  const out = {};
  const H = 190; // chiều cao người lớn trong khung
  // 0: Ben đến nhà Lucy, Lucy cầm ảnh gia đình khoe
  {
    const ph = familyPhoto(style, 168, 162, 92, 66, -1, -8);
    out.p0 = panelDoc(room(style) + fig(style, 'ben', 120, 236, H) + fig(style, 'lucy', 268, 236, H, true) + ph.svg);
  }
  // 1-5: bức ảnh treo trên tường, Ben chỉ vào từng người, Lucy trả lời
  for (let k = 0; k < 5; k++) {
    const ph = familyPhoto(style, 96, 16, 240, 140, k);
    const ben = fig(style, 'ben-point', 58, 246, H * 0.98);
    const hand = style === 'a' ? [108, 140] : [120, 198];
    out['p' + (k + 1)] = panelDoc(room(style, { window: false, sofa: false, plant: true }) + ph.svg + ben + fig(style, 'lucy', 352, 246, H * 0.98, true) + pointer(style, hand, ph.target));
  }
  // 6: anh Tom về nhà, chào Ben; Kitty nằm trên ghế
  out.p6 = panelDoc(room(style, { window: true, sofa: true, plant: false, door: true })
    + fig(style, 'kitty', 250, 150, style === 'a' ? 130 : 200) + fig(style, 'ben', 88, 238, H) + fig(style, 'lucy', 170, 240, H, true) + fig(style, 'tom', 330, 240, H));
  return out;
}

// ---------- Ảnh từng người (bức ảnh, câu hỏi, nhiệm vụ) ----------
// Cùng một tỉ lệ cho mọi người: người lớn cao, trẻ em thấp hơn -> nhìn là biết tuổi
function tile(style, id) {
  const [ground, H] = style === 'a' ? [200, 200] : [148, 164];
  const body = id === 'kitty' ? cat(style, 60, 140, 80) : fig(style, id, 60, ground, H);
  return svgDoc('0 0 120 150', `<clipPath id="tc"><rect width="120" height="150" rx="12"/></clipPath><g clip-path="url(#tc)">${body}</g>`);
}

// ---------- Tranh từ vựng ----------
function words(style) {
  const T = theme(style); const { ln } = T; const out = {};
  // family: cả nhà đứng cạnh nhau trước ngôi nhà
  out.family = svgDoc('0 0 200 200', `<clipPath id="wc"><rect width="200" height="200" rx="26"/></clipPath><g clip-path="url(#wc)"><rect width="200" height="200" fill="${T.A ? '#EAF4FF' : '#DDF1FF'}"/>`
    + `<path d="M40 110 L100 52 L160 110 Z" ${ln(T.A ? '#F7C9A9' : '#EF5B5B', 3)}/><rect x="52" y="108" width="96" height="70" ${ln(T.A ? '#FFF4E0' : '#FFE7CF', 3)}/>`
    + `<rect y="168" width="200" height="32" fill="${T.A ? '#D6EFC4' : '#8FD46B'}"/>`
    + fig(style, 'father', 40, 194, 150) + fig(style, 'mother', 78, 194, 150) + fig(style, 'lucy', 112, 194, 150) + fig(style, 'anna', 140, 194, 150) + fig(style, 'tom', 172, 194, 150)
    + `<path d="M100 30 c-5 -9 -18 -5 -14 5 c2 5 9 9 14 14 c5 -5 12 -9 14 -14 c4 -10 -9 -14 -14 -5 Z" ${ln('#FF7EB6', 2)}/></g>`);
  // photo: bức ảnh gia đình đặt trên bàn
  const ph = familyPhoto(style, 30, 44, 140, 100, -1, -5);
  out.photo = svgDoc('0 0 200 200', `<clipPath id="wc"><rect width="200" height="200" rx="26"/></clipPath><g clip-path="url(#wc)"><rect width="200" height="200" fill="${T.A ? '#FFF6E6' : '#FFF1D6'}"/><rect y="150" width="200" height="50" ${ln(T.A ? '#F4D9B0' : '#C98A55', 3)}/>${ph.svg}</g>`);
  // số: chữ số to + đúng số chấm để đếm
  const num = (n, c) => {
    const dots = Array.from({ length: n }, (_, i) => { const col = i % 7, row = Math.floor(i / 7); return `<circle cx="${37 + col * 21}" cy="${142 + row * 22}" r="8" ${ln(T.A ? '#ffffff' : c, 2)}/>`; }).join('');
    return svgDoc('0 0 200 200', `<rect width="200" height="200" rx="26" fill="${T.A ? '#FFFDF7' : '#F4F7FF'}" ${T.A ? `stroke="${INK}" stroke-width="3"` : ''}/>`
      + `<text x="100" y="112" text-anchor="middle" font-family="Arial Rounded MT Bold, Arial, sans-serif" font-weight="900" font-size="96" fill="${T.A ? '#ffffff' : c}" stroke="${T.A ? INK : shade(c, -0.3)}" stroke-width="${T.A ? 4 : 3}">${n}</text>${dots}`);
  };
  out.twelve = num(12, '#FF9F43');
  out.fourteen = num(14, '#4F7CFF');
  return out;
}

// ---------- Xuất file ----------
const FACES = ['lucy', 'ben', 'tom', 'nam'];
const TILES = ['father', 'mother', 'tom', 'anna', 'kitty', 'lucy', 'ben', 'nam', 'nam-father', 'nam-mother', 'nam-brother', 'nam-sister',
  'fam-father', 'fam-mother', 'fam-brother', 'fam-lbrother', 'fam-sister', 'fam-baby', 'me'];
for (const style of ['a', 'b']) {
  const dir = new URL(`../art/story/3-11-${style}/`, import.meta.url);
  mkdirSync(dir, { recursive: true });
  const files = { ...panels(style), ...words(style) };
  for (const id of TILES) files[id] = tile(style, id);
  for (const id of FACES) files[id + '-face'] = face(style, id);
  for (const [k, v] of Object.entries(files)) writeFileSync(new URL(k + '.svg', dir), v);
  console.log(style, Object.keys(files).length, 'tranh');
}

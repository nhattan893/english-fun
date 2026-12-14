// NHÂN VẬT CỦA HỌC SINH: vẽ bằng các lớp SVG (không cần hình tải về, không tốn phí).
// avatarSVG(cfg) trả về chuỗi <svg>. Dùng được cả trong trình duyệt lẫn Node (tools/make-scenes.mjs).

export const SKINS = ['#FFE3CC', '#F8CDA6', '#EDB98A', '#D09A6C', '#A86F48', '#6F4930'];
export const HAIR_COLORS = ['#2B2220', '#4A2F23', '#80502F', '#E5BE68', '#B5492E', '#4C6FD6', '#E77FB3', '#8E8E99'];
export const EYE_COLORS = ['#3B2A20', '#2F5FA8', '#3E8A55', '#7A4FB0'];
export const CLOTH_COLORS = ['#EF5B5B', '#FF9F43', '#FFD23F', '#3CC47C', '#2EC4B6', '#4F7CFF', '#9B6BFF', '#FF7EB6', '#F5F7FB', '#7C8799', '#2D3B67', '#8B5A3C'];

export const OPTIONS = {
  gender: [['boy', 'Bạn trai'], ['girl', 'Bạn gái']],
  build:  [['slim', 'Gầy'], ['normal', 'Vừa'], ['round', 'Mũm mĩm']],
  height: [['short', 'Thấp'], ['medium', 'Vừa'], ['tall', 'Cao']],
  hair:   [['short', 'Ngắn'], ['spiky', 'Dựng'], ['side', 'Rẽ ngôi'], ['buzz', 'Cắt sát'], ['curly', 'Xoăn'],
           ['bob', 'Ngang vai'], ['long', 'Dài'], ['ponytail', 'Đuôi ngựa'], ['twin', 'Hai bím'], ['bun', 'Búi tó']],
  eyes:   [['round', 'Tròn'], ['big', 'To long lanh'], ['happy', 'Cười tít'], ['calm', 'Hiền']],
  mouth:  [['smile', 'Mỉm cười'], ['grin', 'Cười tươi'], ['o', 'Ngạc nhiên']],
  top:    [['tshirt', 'Áo phông'], ['striped', 'Áo kẻ sọc'], ['long', 'Áo dài tay'], ['hoodie', 'Áo khoác mũ'], ['shirt', 'Sơ mi'], ['dress', 'Váy liền']],
  bottom: [['shorts', 'Quần đùi'], ['pants', 'Quần dài'], ['skirt', 'Chân váy']],
  acc:    [['none', 'Không'], ['glasses', 'Kính'], ['cap', 'Mũ lưỡi trai'], ['bow', 'Nơ'], ['headband', 'Băng đô'], ['flower', 'Kẹp hoa']],
};

// Món hợp với từng giới tính: bạn trai không có váy, tóc dài kiểu nữ, nơ, kẹp hoa;
// bạn gái không có tóc nam (ngắn, dựng, rẽ ngôi, cắt sát) và mũ lưỡi trai.
export const ALLOWED = {
  boy:  { hair: ['short', 'spiky', 'side', 'buzz', 'curly'], top: ['tshirt', 'striped', 'long', 'hoodie', 'shirt'], bottom: ['shorts', 'pants'], acc: ['none', 'glasses', 'cap'] },
  girl: { hair: ['bob', 'long', 'ponytail', 'twin', 'bun', 'curly'], top: ['tshirt', 'striped', 'long', 'hoodie', 'shirt', 'dress'], bottom: ['skirt', 'shorts', 'pants'], acc: ['none', 'glasses', 'bow', 'headband', 'flower'] },
};
const FALLBACK = { boy: { hair: 'short', top: 'tshirt', bottom: 'shorts', acc: 'none' }, girl: { hair: 'ponytail', top: 'tshirt', bottom: 'skirt', acc: 'none' } };
// Các lựa chọn cho một giới tính (trang tạo nhân vật chỉ hiện những món này)
export const optionsFor = (key, gender) => {
  const ok = (ALLOWED[gender] || ALLOWED.boy)[key];
  return ok ? OPTIONS[key].filter(([v]) => ok.includes(v)) : OPTIONS[key];
};
// Đổi món không hợp giới tính sang món hợp (dùng cho nhân vật đã lưu từ trước)
export function fitGender(cfg) {
  if (!cfg) return cfg;
  const g = cfg.gender === 'girl' ? 'girl' : 'boy';
  const out = { ...cfg, gender: g };
  for (const k of Object.keys(ALLOWED[g])) if (!ALLOWED[g][k].includes(out[k])) out[k] = FALLBACK[g][k];
  return out;
}

export const PRESETS = {
  boy:  { gender: 'boy', build: 'normal', height: 'medium', skin: 1, hair: 'short', hairC: 0, eyes: 'round', eyeC: 0, mouth: 'smile', top: 'tshirt', topC: 5, bottom: 'shorts', botC: 10, shoeC: 0, acc: 'none' },
  girl: { gender: 'girl', build: 'normal', height: 'medium', skin: 1, hair: 'ponytail', hairC: 1, eyes: 'big', eyeC: 0, mouth: 'smile', top: 'dress', topC: 7, bottom: 'skirt', botC: 6, shoeC: 4, acc: 'bow' },
};

const pick = a => a[Math.floor(Math.random() * a.length)];
export function randomAvatar(gender) {
  const g = gender || pick(['boy', 'girl']);
  const girl = g === 'girl';
  return {
    gender: g, build: pick(['slim', 'normal', 'normal', 'round']), height: pick(['short', 'medium', 'tall']),
    skin: Math.floor(Math.random() * 4), hairC: pick([0, 0, 1, 1, 2, 3, 4, 5, 6]),
    hair: pick(girl ? ['bob', 'long', 'ponytail', 'twin', 'bun', 'curly'] : ['short', 'spiky', 'side', 'buzz', 'curly']),
    eyes: pick(OPTIONS.eyes)[0], eyeC: pick([0, 0, 1, 2, 3]), mouth: pick(['smile', 'grin']),
    top: pick(girl ? ['tshirt', 'striped', 'dress', 'hoodie', 'long'] : ['tshirt', 'striped', 'hoodie', 'shirt', 'long']),
    topC: Math.floor(Math.random() * 9), bottom: pick(girl ? ['skirt', 'shorts', 'pants'] : ['shorts', 'pants']),
    botC: pick([5, 9, 10, 11, 6, 3]), shoeC: Math.floor(Math.random() * 12),
    acc: pick(girl ? ['none', 'bow', 'headband', 'flower', 'glasses'] : ['none', 'none', 'cap', 'glasses']),
  };
}

// Làm màu đậm/nhạt hơn để vẽ viền và bóng
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = c => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(f).map(c => c.toString(16).padStart(2, '0')).join('');
}

const fill = (c, w = 2.5) => `fill="${c}" stroke="${shade(c, -0.28)}" stroke-width="${w}" stroke-linejoin="round"`;

// ---------- Tóc ----------
// Tọa độ đặt tâm đầu ở (0,0). Mặt: elip rx 54, ry 50.
function hairBack(style, c) {
  const f = fill(c);
  switch (style) {
    case 'bob': return `<path ${f} d="M-64 34 C-72 -50 -32 -72 0 -72 C32 -72 72 -50 64 34 C46 42 -46 42 -64 34 Z"/>`;
    // Tóc dài: phần sau đầu + hai lọn rủ xuống hai bên vai. Giữa để trống (thấy cổ, áo) để dưới cằm không có mảng tóc trông như râu.
    case 'long': return `<path ${f} d="M-64 10 C-72 -52 -32 -72 0 -72 C32 -72 72 -52 64 10 C68 40 72 68 68 86 C62 96 48 96 42 86 C40 66 42 50 44 40 Q0 18 -44 40 C-42 50 -40 66 -42 86 C-48 96 -62 96 -68 86 C-72 68 -68 40 -64 10 Z"/>`;
    case 'ponytail': return `<path ${f} d="M36 -54 C84 -66 100 -14 86 34 C80 54 64 50 68 30 C74 2 66 -26 40 -40 Z"/>`;
    case 'twin': return `<path ${f} d="M-46 -30 C-88 -26 -96 34 -78 64 C-68 54 -72 22 -52 -2 Z"/><path ${f} d="M46 -30 C88 -26 96 34 78 64 C68 54 72 22 52 -2 Z"/>`;
    case 'bun': return `<circle ${f} cx="0" cy="-70" r="21"/>`;
    case 'curly': return `<path ${f} d="M-62 20 C-74 -52 -32 -74 0 -74 C32 -74 74 -52 62 20 C40 26 -40 26 -62 20 Z"/>`;
    default: return '';
  }
}
function hairFront(style, c) {
  const f = fill(c);
  switch (style) {
    case 'short': return `<path ${f} d="M-60 8 C-64 -42 -34 -66 0 -66 C34 -66 64 -42 60 8 L52 6 C50 -10 44 -20 36 -24 C20 -14 -6 -12 -22 -22 C-32 -16 -44 -10 -50 6 Z"/>`;
    case 'spiky': return `<path ${f} d="M-58 4 L-62 -30 L-50 -46 L-50 -64 L-30 -62 L-20 -80 L-4 -66 L10 -82 L22 -64 L42 -70 L44 -50 L62 -44 L58 -20 L60 4 L52 2 C50 -14 42 -22 34 -26 C18 -18 -10 -18 -24 -26 C-36 -20 -46 -10 -50 4 Z"/>`;
    case 'side': return `<path ${f} d="M-60 10 C-66 -44 -30 -68 4 -66 C40 -66 66 -42 60 10 L54 8 C54 -8 50 -20 44 -26 C20 -30 -10 -22 -40 -6 C-46 -2 -50 4 -52 10 Z"/>`;
    case 'buzz': return `<path ${f} d="M-56 0 C-58 -44 -30 -60 0 -60 C30 -60 58 -44 56 0 C50 -20 40 -34 0 -36 C-40 -34 -50 -20 -56 0 Z"/>`;
    case 'curly': {
      let s = '';
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI * (1.05 + i * 0.09), r = 54;
        s += `<circle ${f} cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r * 0.95 - 4).toFixed(1)}" r="${i % 2 ? 15 : 17}"/>`;
      }
      return s + `<path fill="${c}" d="M-44 -30 C-20 -54 20 -54 44 -30 C20 -36 -20 -36 -44 -30 Z"/>`;
    }
    case 'bob': case 'bun': return `<path ${f} d="M-58 4 C-60 -44 -30 -64 0 -64 C30 -64 60 -44 58 4 L50 2 L48 -22 C20 -28 -20 -28 -48 -22 L-50 2 Z"/>`;
    case 'long': case 'ponytail': case 'twin':
      return `<path ${f} d="M-58 10 C-62 -44 -30 -66 2 -66 C34 -66 62 -44 58 10 L52 8 C50 -16 40 -28 26 -32 C10 -20 -20 -12 -48 -10 L-52 10 Z"/>`
        + (style === 'ponytail' ? `<circle fill="#FF5C8A" cx="44" cy="-48" r="7"/>` : '')
        + (style === 'twin' ? `<circle fill="#FF5C8A" cx="-52" cy="-18" r="7"/><circle fill="#FF5C8A" cx="52" cy="-18" r="7"/>` : '');
    default: return '';
  }
}

// ---------- Mắt, miệng ----------
function eyes(style, c, hairC) {
  const brow = (x, k = 0) => `<path d="M${x - 9} ${-18 + k} Q${x} ${-24 + k} ${x + 9} ${-18 + k}" fill="none" stroke="${shade(hairC, -0.1)}" stroke-width="3.5" stroke-linecap="round"/>`;
  let s = brow(-20) + brow(20);
  for (const x of [-20, 20]) {
    if (style === 'happy') s += `<path d="M${x - 9} 6 Q${x} -5 ${x + 9} 6" fill="none" stroke="#3a2a22" stroke-width="4" stroke-linecap="round"/>`;
    else if (style === 'calm') s += `<path d="M${x - 9} 2 Q${x} 10 ${x + 9} 2" fill="none" stroke="#3a2a22" stroke-width="4" stroke-linecap="round"/><path d="M${x - 9} 2 Q${x} 9 ${x + 9} 2 Z" fill="${c}" opacity=".0"/>`;
    else if (style === 'big') s += `<ellipse cx="${x}" cy="3" rx="10" ry="12" fill="#fff" stroke="#3a2a22" stroke-width="2"/><ellipse cx="${x}" cy="5" rx="7.5" ry="9" fill="${c}"/><circle cx="${x}" cy="6" r="4" fill="#1d1613"/><circle cx="${x + 3}" cy="1" r="3" fill="#fff"/><circle cx="${x - 3}" cy="9" r="1.5" fill="#fff"/>`;
    else s += `<circle cx="${x}" cy="4" r="7.5" fill="${c}"/><circle cx="${x}" cy="5" r="4" fill="#1d1613"/><circle cx="${x + 2.5}" cy="1.5" r="2.4" fill="#fff"/>`;
  }
  return s;
}
function mouth(style) {
  if (style === 'grin') return `<path d="M-13 22 Q0 40 13 22 Z" fill="#B53A3A" stroke="#7d2626" stroke-width="2" stroke-linejoin="round"/><path d="M-9 23 L9 23 L8 27 L-8 27 Z" fill="#fff"/>`;
  if (style === 'sad') return `<path d="M-11 31 Q0 21 11 31" fill="none" stroke="#7d2626" stroke-width="3.5" stroke-linecap="round"/>`;
  if (style === 'o') return `<ellipse cx="0" cy="28" rx="6" ry="7" fill="#B53A3A" stroke="#7d2626" stroke-width="2"/>`;
  return `<path d="M-11 24 Q0 34 11 24" fill="none" stroke="#7d2626" stroke-width="3.5" stroke-linecap="round"/>`;
}

// ---------- Phụ kiện ----------
function accessory(a, c) {
  switch (a) {
    case 'glasses': return `<g fill="#ffffff33" stroke="#2c2c34" stroke-width="3.2"><circle cx="-20" cy="4" r="13"/><circle cx="20" cy="4" r="13"/><path d="M-7 3 Q0 -2 7 3" fill="none"/></g>`;
    case 'cap': return `<path ${fill('#EF5B5B')} d="M-58 -16 C-58 -70 58 -70 58 -16 C30 -24 -30 -24 -58 -16 Z"/><path ${fill('#D84444')} d="M18 -22 Q66 -30 82 -14 Q52 -6 14 -14 Z"/><circle fill="#fff" cx="0" cy="-62" r="4"/>`;
    case 'bow': return `<g transform="translate(36 -50) rotate(18)"><path ${fill('#FF5C8A')} d="M0 0 L-20 -12 L-20 12 Z M0 0 L20 -12 L20 12 Z"/><circle ${fill('#FF5C8A')} r="6"/></g>`;
    case 'headband': return `<path d="M-54 -14 C-48 -64 48 -64 54 -14" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round"/><path d="M-54 -14 C-48 -64 48 -64 54 -14" fill="none" stroke="#fff6" stroke-width="2" stroke-linecap="round"/>`;
    case 'flower': return `<g transform="translate(-38 -44)">${[0, 72, 144, 216, 288].map(r => `<ellipse rx="6" ry="10" cy="-9" fill="#FFD23F" stroke="#d9a600" stroke-width="1.5" transform="rotate(${r})"/>`).join('')}<circle r="6" fill="#FF9F43"/></g>`;
    default: return '';
  }
}

// ---------- Thân, tay, chân, quần áo ----------
function bodyParts(cfg, T, TH, W, legH, skin, pose) {
  const topC = CLOTH_COLORS[cfg.topC] || CLOTH_COLORS[0];
  const botC = CLOTH_COLORS[cfg.botC] || CLOTH_COLORS[10];
  const shoeC = CLOTH_COLORS[cfg.shoeC] || CLOTH_COLORS[0];
  const L = 100 - W / 2, R = 100 + W / 2, B = T + TH;     // B: hông
  const legW = Math.round(W * 0.3), gap = Math.round(W * 0.06);
  const dress = cfg.top === 'dress';
  let s = '';
  // chân
  const legX = [100 - gap / 2 - legW, 100 + gap / 2];
  for (const x of legX) {
    if (cfg.bottom === 'pants' && !dress) s += `<rect ${fill(botC)} x="${x}" y="${B - 10}" width="${legW}" height="${legH + 10}" rx="6"/>`;
    else {
      s += `<rect ${fill(skin)} x="${x + 3}" y="${B - 10}" width="${legW - 6}" height="${legH + 10}" rx="6"/>`;
      if (cfg.bottom === 'shorts' && !dress) s += `<rect ${fill(botC)} x="${x - 1}" y="${B - 10}" width="${legW + 2}" height="${legH * 0.45 + 10}" rx="5"/>`;
    }
    s += `<ellipse ${fill(shoeC)} cx="${x + legW / 2 + (x < 100 ? -3 : 3)}" cy="${B + legH + 2}" rx="${legW / 2 + 5}" ry="8"/>`;
  }
  if (!dress && cfg.bottom === 'skirt') s += `<path ${fill(botC)} d="M${L + 4} ${B - 14} L${R - 4} ${B - 14} L${R + 10} ${B + legH * 0.55} Q100 ${B + legH * 0.65} ${L - 10} ${B + legH * 0.55} Z"/>`;
  if (!dress && cfg.bottom !== 'skirt') s += `<rect ${fill(botC)} x="${L + 2}" y="${B - 16}" width="${W - 4}" height="18" rx="6"/>`;
  // tay (vẽ trước thân để vai che chỗ nối)
  const sleeveFull = cfg.top === 'long' || cfg.top === 'hoodie' || cfg.top === 'shirt';
  const armLen = TH - 8;
  const arm = (side) => {
    const x = side < 0 ? L - 13 : R - 3;
    const raised = pose && ((pose === 'wave' && side > 0) || (pose === 'point' && side > 0) || (pose === 'cheer'));
    const ang = raised ? (pose === 'point' ? -90 * side : side * -128) : side * 9;
    const cx = x + 8, cy = T + 8;
    const sl = sleeveFull ? armLen - 12 : armLen * 0.42;
    return `<g transform="rotate(${ang} ${cx} ${cy})"><rect ${fill(skin)} x="${x}" y="${T + 2}" width="16" height="${armLen}" rx="8"/>`
      + `<rect ${fill(topC)} x="${x - 1}" y="${T}" width="18" height="${sl}" rx="8"/>`
      + `<circle ${fill(skin)} cx="${cx}" cy="${T + armLen + 2}" r="9"/></g>`;
  };
  s += arm(-1) + arm(1);
  // thân áo
  if (dress) {
    s += `<path ${fill(topC)} d="M${L + 6} ${T} Q100 ${T - 6} ${R - 6} ${T} Q${R + 2} ${T + 4} ${R} ${T + 16} L${R - 2} ${B - 18} L${R + 18} ${B + legH * 0.6} Q100 ${B + legH * 0.75} ${L - 18} ${B + legH * 0.6} L${L + 2} ${B - 18} L${L} ${T + 16} Q${L - 2} ${T + 4} ${L + 6} ${T} Z"/>`;
    s += `<path d="M${L + 2} ${B - 18} Q100 ${B - 10} ${R - 2} ${B - 18}" fill="none" stroke="${shade(topC, -0.25)}" stroke-width="2.5"/>`;
    s += `<path d="M${L - 12} ${B + legH * 0.5} Q100 ${B + legH * 0.62} ${R + 12} ${B + legH * 0.5}" fill="none" stroke="#ffffff99" stroke-width="4" stroke-dasharray="2 7" stroke-linecap="round"/>`;
  } else {
    s += `<path ${fill(topC)} d="M${L + 8} ${T} Q100 ${T - 6} ${R - 8} ${T} Q${R + 2} ${T + 2} ${R} ${T + 16} L${R} ${B - 4} Q100 ${B + 4} ${L} ${B - 4} L${L} ${T + 16} Q${L - 2} ${T + 2} ${L + 8} ${T} Z"/>`;
    if (cfg.top === 'striped') for (let y = T + 18; y < B - 8; y += 14) s += `<rect x="${L + 1}" y="${y}" width="${W - 2}" height="6" fill="#ffffffcc"/>`;
    if (cfg.top === 'hoodie') s += `<rect x="${L + 12}" y="${B - 32}" width="${W - 24}" height="20" rx="8" fill="${shade(topC, -0.15)}"/><path d="M94 ${T + 4} L92 ${T + 30} M106 ${T + 4} L108 ${T + 30}" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M${L + 6} ${T + 2} Q100 ${T + 22} ${R - 6} ${T + 2}" fill="none" stroke="${shade(topC, -0.3)}" stroke-width="5"/>`;
    if (cfg.top === 'shirt') s += `<path d="M86 ${T - 2} L100 ${T + 14} L92 ${T + 18} Z M114 ${T - 2} L100 ${T + 14} L108 ${T + 18} Z" fill="#fff" stroke="#ccd" stroke-width="1.5"/>${[24, 38, 52].map(d => d < TH - 6 ? `<circle cx="100" cy="${T + d}" r="2.5" fill="${shade(topC, -0.35)}"/>` : '').join('')}`;
  }
  if (cfg.top !== 'shirt') s += `<path d="M88 ${T - 2} Q100 ${T + 10} 112 ${T - 2}" fill="${skin}" stroke="${shade(skin, -0.28)}" stroke-width="2"/>`;
  return s;
}

// opt.tears: nước mắt (bạn nhỏ bị lạc đang khóc, cfg.mouth 'sad')
// cfg: nhân vật; opt.crop: 'head' (chỉ đầu, cho ảnh nhỏ) | 'full'; opt.pose: 'wave' | 'point' | 'cheer'; opt.adult: người lớn
export function avatarSVG(cfg, opt = {}) {
  cfg = { ...PRESETS.boy, ...(cfg || {}) };
  const skin = SKINS[cfg.skin] || SKINS[1];
  const hairC = HAIR_COLORS[cfg.hairC] || HAIR_COLORS[0];
  const eyeC = EYE_COLORS[cfg.eyeC] || EYE_COLORS[0];
  const adult = !!opt.adult;
  const W = ({ slim: 58, normal: 70, round: 86 }[cfg.build] || 70) + (adult ? 6 : 0);
  const legH = ({ short: 26, medium: 34, tall: 42 }[cfg.height] || 34) + (adult ? 30 : 0);
  const TH = ({ short: 64, medium: 70, tall: 76 }[cfg.height] || 70) + (adult ? 14 : 0);
  const feet = 292, T = feet - 10 - legH - TH;
  const hs = adult ? 0.82 : 1;                         // người lớn: đầu nhỏ hơn so với thân
  const hy = T - 46 * hs;
  const head = `<g transform="translate(100 ${hy}) scale(${hs})">`
    + hairBack(cfg.hair, hairC)
    + `<circle ${fill(skin)} cx="-54" cy="8" r="11"/><circle ${fill(skin)} cx="54" cy="8" r="11"/>`
    + `<ellipse ${fill(skin)} cx="0" cy="0" rx="54" ry="50"/>`
    + `<circle cx="-34" cy="18" r="8" fill="#FF8A8A" opacity=".35"/><circle cx="34" cy="18" r="8" fill="#FF8A8A" opacity=".35"/>`
    + eyes(cfg.eyes, eyeC, hairC) + mouth(cfg.mouth)
    + (opt.tears ? `<path d="M-22 10 Q-27 20 -22 25 Q-17 20 -22 10 Z" fill="#7CC8FF" stroke="#3d8fd1" stroke-width="1.5"/><path d="M22 10 Q17 20 22 25 Q27 20 22 10 Z" fill="#7CC8FF" stroke="#3d8fd1" stroke-width="1.5"/>` : '')
    + (opt.mustache ? `<path d="M-16 18 Q-8 12 0 18 Q8 12 16 18 Q8 24 0 20 Q-8 24 -16 18 Z" fill="${shade(hairC, -0.1)}"/>` : '')
    + hairFront(cfg.hair, hairC)
    + accessory(cfg.acc, CLOTH_COLORS[cfg.topC] || '#4F7CFF')
    + `</g>`;
  const body = `<g>${bodyParts(cfg, T, TH, W, legH, skin, opt.pose)}${opt.tie ? `<path d="M100 ${T + 6} L94 ${T + 14} L100 ${T + 44} L106 ${T + 14} Z" fill="#EF5B5B" stroke="#b33" stroke-width="1.5"/>` : ''}</g>`;
  const vb = opt.crop === 'head' ? `26 ${hy - 92 * hs} 148 148` : '0 0 200 300';
  const shadow = opt.crop === 'head' ? '' : `<ellipse cx="100" cy="${feet + 2}" rx="${W / 2 + 22}" ry="7" fill="#00000022"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" class="avatar-svg">${shadow}${body}${head}</svg>`;
}

// ---------- Lưu trên máy (theo từng học sinh) ----------
const KEY = id => 'eng_avatar_' + (id || 'guest');
export function loadAvatar(id) { try { return fitGender(JSON.parse(localStorage.getItem(KEY(id)))); } catch { return null; } }
export function saveAvatar(id, cfg) { localStorage.setItem(KEY(id), JSON.stringify(cfg)); }

// BẢN ĐỒ THẾ GIỚI của một lớp và TRANG TẠO NHÂN VẬT.
import { h, mount, starsEl, toast } from './ui.js';
import { celebrate } from './celebrate.js';
import { EMOJI_ART } from './art-index.js';
import { getWorld } from '../content/worlds.js';
import { avatarSVG, loadAvatar, saveAvatar, randomAvatar, OPTIONS, optionsFor, fitGender, PRESETS, SKINS, HAIR_COLORS, EYE_COLORS, CLOTH_COLORS } from './avatar.js';

let ctx = null;   // { topbar, unitScore, stars, student }
export function initWorld(c) { ctx = c; }

const DONE = 0.6;                      // đạt 2 sao thì coi như xong điểm dừng
const emoKey = g => [...g.replace(/️/g, '')].map(c => c.codePointAt(0).toString(16)).join('-');
const emoSrc = g => EMOJI_ART.has(emoKey(g)) ? `art/emoji/${emoKey(g)}.webp` : null;
const escX = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const svgImg = (g, x, y, w, extra = '') => { const s = emoSrc(g); return s ? `<image href="${s}" x="${x}" y="${y}" width="${w}" height="${w}" ${extra}/>` : ''; };

export const myAvatar = () => { const st = ctx && ctx.student(); return st ? loadAvatar(st.id) : null; };
export function avatarMini(cls = 'me-mini') {
  const el = h('span', { class: cls, 'data-noart': '' }); el.innerHTML = avatarSVG(myAvatar() || PRESETS.boy, { crop: 'head' }); return el;
}

// ---------- Trạng thái các điểm dừng ----------
export function worldState(grade, units) {
  const list = units.map(u => ({ u, sc: ctx.unitScore(grade, u), us: ctx.unitStars(grade, u) }));
  list.forEach((x, i) => {
    x.done = x.sc != null && x.sc >= DONE;
    x.open = i === 0 || list[i - 1].done || x.us.started;
  });
  let cur = list.findIndex(x => x.open && !x.done);
  if (cur < 0) cur = list.length - 1;
  return { list, cur, openCount: list.filter(x => x.open).length, doneCount: list.filter(x => x.done).length };
}

// ---------- Vẽ bản đồ (SVG) ----------
const GAP = 150, TOP = 120, W = 400;
const ZONE_GAP = 80;   // khoảng thêm giữa hai khu, đủ chỗ cho dòng sông và cây cầu
function points(n, zoneOf = () => 0) {
  return Array.from({ length: n }, (_, i) => [Math.round(200 + 112 * Math.sin(i * 1.15 + 0.3)), TOP + 40 + i * GAP + zoneOf(i) * ZONE_GAP]);
}
function segPath(P, i) {
  const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
  const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
  const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
  return `M${p1[0]} ${p1[1]} C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
}
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Hình Kenney (CC0, kenney.nl): nhà, cây, bụi, mây, hàng rào (art/kenney/). Kích thước gốc để giữ đúng tỉ lệ.
const KN = {"bush1":[240,120],"bush2":[105,88],"bush3":[117,104],"bushAlt1":[282,95],"bushOrange1":[248,118],"castleSmallAlt":[216,170],"cloud1":[406,242],"cloud3":[432,278],"cloud5":[406,242],"cloud8":[500,292],"fence":[207,155],"house1":[415,448],"house2":[562,434],"houseAlt1":[335,448],"houseAlt2":[482,434],"houseSmall1":[150,100],"houseSmallAlt1":[150,100],"houseSmallAlt2":[153,140],"towerAlt":[146,490],"tree":[188,408],"treeLong":[163,498],"treeOrange":[202,518],"treePalm":[400,476],"treePine":[212,508],"treeSmall_green1":[40,86],"treeSmall_green3":[60,98],"treeSmall_greenAlt3":[60,98],"treeSmall_orange3":[60,98]};
// đặt hình Kenney: (x, đáy y) là chân hình, w là bề rộng
const kn = (name, x, by, w, extra = '') => { const [a, b] = KN[name]; const hh = Math.round(w * b / a); return `<image href="art/kenney/${name}.webp" x="${Math.round(x)}" y="${Math.round(by - hh)}" width="${Math.round(w)}" height="${hh}" ${extra}/>`; };
const DECOR = {
  big:   [['house1', 74], ['houseAlt1', 64], ['house2', 86], ['houseAlt2', 80], ['tree', 40], ['treePine', 40]],
  small: [['bush1', 46], ['bush3', 32], ['treeSmall_green3', 22], ['treeSmall_greenAlt3', 22], ['houseSmall1', 56], ['houseSmallAlt1', 56], ['fence', 40]],
  fun:   [['treeOrange', 40], ['treePalm', 64], ['castleSmallAlt', 70], ['towerAlt', 26], ['tree', 40]],
};

function mapSVG(grade, world, st, justOpened) {
  const units = st.list.map(x => x.u);
  const zoneOf = i => Math.max(0, world.zones.findIndex(z => units[i].u >= z.from && units[i].u <= z.to));
  const P = points(units.length, zoneOf);
  const H = P[P.length - 1][1] + 150;
  seed = 7 * grade + 1;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="world-svg" role="img" aria-label="Bản đồ ${escX(world.en)}">`;
  s += `<defs><filter id="gray"><feColorMatrix type="saturate" values="0.3"/><feComponentTransfer><feFuncA type="linear" slope=".8"/></feComponentTransfer></filter>`
    + `<linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FD3FF"/><stop offset="1" stop-color="#D8F1FF"/></linearGradient>`
    + `<pattern id="grass" width="64" height="64" patternUnits="userSpaceOnUse"><image href="art/kenney/map22.png" width="64" height="64"/></pattern>`
    + `<pattern id="water" width="48" height="48" patternUnits="userSpaceOnUse"><image href="art/kenney/map188.png" width="48" height="48"/></pattern></defs>`;
  // trời, mây, đồi xa
  s += `<rect width="${W}" height="${TOP + 40}" fill="url(#skyg)"/>`;
  s += svgImg('☀️', 322, 4, 62) + kn('cloud1', 150, 54, 92) + kn('cloud5', 262, 92, 62) + kn('cloud8', 6, 40, 70);
  s += `<path d="M0 ${TOP - 4} Q60 ${TOP - 40} 130 ${TOP - 12} T260 ${TOP - 18} T400 ${TOP - 30} V${TOP + 20} H0 Z" fill="#7FCB8F"/>`;
  s += `<path d="M0 ${TOP + 6} Q90 ${TOP - 22} 190 ${TOP + 2} T400 ${TOP - 6} V${TOP + 30} H0 Z" fill="#5FBE6E"/>`;
  // mặt cỏ
  s += `<rect x="0" y="${TOP + 8}" width="${W}" height="${H - TOP}" fill="url(#grass)"/>`;
  s += `<rect x="0" y="${TOP + 8}" width="${W}" height="${H - TOP}" fill="#ffffff" opacity=".12"/>`;
  // đường đi (kiểu bản đồ màn chơi: viền tối, viền trắng, lòng vàng)
  let road = '';
  for (let i = 0; i < P.length - 1; i++) road += segPath(P, i) + ' ';
  const roadLayers = (d, open) => `<path d="${d}" fill="none" stroke="#4B4F5C" stroke-width="31" stroke-linecap="round"/>`
    + `<path d="${d}" fill="none" stroke="#fff" stroke-width="26" stroke-linecap="round"/>`
    + `<path d="${d}" fill="none" stroke="${open ? '#FFCB2E' : '#DCE0E8'}" stroke-width="19" stroke-linecap="round"/>`;
  // sông ngăn giữa các khu, có cầu
  const rivers = [], signs = [];
  world.zones.forEach((z, zi) => {
    const a = units.findIndex(u => u.u === z.from), b = units.findIndex(u => u.u === z.to);
    if (a < 0 || b < 0) return;
    const y0 = zi === 0 ? TOP : P[a][1] - 100;
    if (zi > 0) rivers.push(y0);
    const tw = Math.round(z.name.length * 8 + 50);
    let bx = 10, by = 58;
    if (zi > 0) {
      // biển tên khu đặt ngay trên dòng sông, phía không có cầu
      const k = P.findIndex((p, j) => j < P.length - 1 && p[1] < y0 && P[j + 1][1] > y0);
      const bridgeX = k < 0 ? 200 : P[k][0] + (P[k + 1][0] - P[k][0]) * (y0 - P[k][1]) / (P[k + 1][1] - P[k][1]);
      bx = bridgeX > 200 ? Math.max(6, Math.min(10, bridgeX - 40 - tw)) : Math.min(W - tw - 6, Math.max(bridgeX + 40, W - tw - 10));
      by = y0 - 17;
    }
    signs.push(`<g class="zone-sign"><rect x="${bx}" y="${by + 3}" width="${tw}" height="34" rx="11" fill="#4B4F5C"/><rect x="${bx}" y="${by}" width="${tw}" height="34" rx="11" fill="#fff" stroke="#4B4F5C" stroke-width="2.5"/>${svgImg(z.icon, bx + 5, by + 3, 28)}<text x="${bx + 38}" y="${by + 23}" font-size="15" font-weight="800" fill="#2b3550">${escX(z.name)}</text></g>`);
    // trang trí bên phía trống của đường
    const pool = zi === 3 ? DECOR.fun : DECOR.big;
    for (let i = a; i <= b; i++) {
      const [px, py] = P[i];
      const L = [8, px - 64], R = [px + 64, W - 8];
      const side = (L[1] - L[0]) >= (R[1] - R[0]) ? L : R;
      const room = side[1] - side[0];
      if (room > 40) {
        const [nm, w] = pool[Math.floor(rnd() * pool.length)];
        const ww = Math.min(w, room - 6);
        const x = side === L ? side[0] + rnd() * (room - ww) : side[0] + rnd() * (room - ww);
        s += kn(nm, x, py + 30 + rnd() * 16, ww, 'class="decor"');
        const [n2, w2] = DECOR.small[Math.floor(rnd() * DECOR.small.length)];
        if (room > ww + w2) s += kn(n2, side === L ? Math.min(x + ww + 2, side[1] - w2) : Math.max(x - w2 - 2, side[0]), py + 44 + rnd() * 10, Math.min(w2, room - 4), 'class="decor"');
      }
      // giữa hai điểm dừng: bụi cây hai bên đường
      if (i < b || i < P.length - 1) {
        const mx = i < P.length - 1 ? (P[i][0] + P[i + 1][0]) / 2 : px, my = py + GAP / 2;
        for (const dx of [-1, 1]) {
          const x = mx + dx * (58 + rnd() * 50);
          if (x < 12 || x > W - 40) continue;
          if (rivers.some(r => Math.abs(r - my) < 40)) continue;
          const [n3, w3] = DECOR.small[Math.floor(rnd() * 4)];
          s += kn(n3, x - w3 / 2, my + 14, w3, 'class="decor"');
        }
      }
    }
  });
  for (const y of rivers) {
    s += `<path d="M0 ${y - 22} Q100 ${y - 30} 200 ${y - 20} T400 ${y - 24} V${y + 24} Q300 ${y + 30} 200 ${y + 22} T0 ${y + 24} Z" fill="#F2DFA7"/>`;
    s += `<path d="M0 ${y - 16} Q100 ${y - 24} 200 ${y - 14} T400 ${y - 18} V${y + 18} Q300 ${y + 24} 200 ${y + 16} T0 ${y + 18} Z" fill="url(#water)" stroke="#5BB8E8" stroke-width="2"/>`;
  }
  s += roadLayers(road, true);
  for (let i = 0; i < P.length - 1; i++) if (!st.list[i + 1].open) s += `<path d="${segPath(P, i)}" fill="none" stroke="#DCE0E8" stroke-width="19" stroke-linecap="butt"/>`;
  for (let i = 0; i < P.length - 1; i++) if (st.list[i + 1].open && units[i + 1].u === justOpened) s += `<path d="${segPath(P, i)}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="10 14" class="road-new"/>`;
  // cầu gỗ ở chỗ đường qua sông
  for (const y of rivers) {
    const i = P.findIndex((p, k) => k < P.length - 1 && p[1] < y && P[k + 1][1] > y);
    if (i < 0) continue;
    const t = (y - P[i][1]) / (P[i + 1][1] - P[i][1]);
    const bx = P[i][0] + (P[i + 1][0] - P[i][0]) * t;
    s += `<g transform="translate(${bx.toFixed(0)} ${y})"><rect x="-26" y="-26" width="52" height="52" rx="5" fill="#B8783F" stroke="#7A4B22" stroke-width="3"/>`
      + [-17, -6, 5, 16].map(v => `<path d="M-24 ${v} H24" stroke="#8E5A2C" stroke-width="2.5"/>`).join('')
      + `<rect x="-31" y="-28" width="7" height="56" rx="3" fill="#8E5A2C"/><rect x="24" y="-28" width="7" height="56" rx="3" fill="#8E5A2C"/></g>`;
  }
  s += signs.join('');
  // điểm dừng: bệ cỏ nổi, hình địa điểm, số trong viên kim cương xanh
  st.list.forEach((x, i) => {
    const [px, py] = P[i];
    const stop = world.stops[x.u.u] || { place: x.u.t, icon: '📍' };
    const cls = x.done ? 'done' : x.open ? (i === st.cur ? 'cur' : 'open') : 'lock';
    const ring = { done: '#22B573', cur: '#FF9F43', open: '#4F7CFF', lock: '#A9B0BF' }[cls];
    const label = x.u.t;
    // tên unit dài thì xuống 2 dòng
    const lines = splitLabel(label);
    const lw = Math.max(110, Math.round(Math.max(...lines.map(t => t.length)) * 8.4 + 28));
    const lh = 36 + (lines.length - 1) * 20;
    const lx = Math.max(6, Math.min(W - lw - 6, px - lw / 2)) - px;
    s += `<g class="stop s-${cls}${x.u.u === justOpened ? ' just' : ''}" data-u="${x.u.u}" transform="translate(${px} ${py})" tabindex="0" role="button" aria-label="Unit ${x.u.u}: ${escX(label)}">`
      + `<g class="pop">`
      + (cls === 'cur' ? `<ellipse cy="14" rx="62" ry="30" fill="none" stroke="#FFCB2E" stroke-width="5" class="ping"/>` : '')
      + `<ellipse cy="28" rx="52" ry="20" fill="#00000026"/>`
      + `<path d="M-50 12 Q-48 40 0 44 Q48 40 50 12 Z" fill="${cls === 'lock' ? '#B9A58F' : '#C98A4B'}" stroke="#7A4B22" stroke-width="3"/>`
      + `<ellipse cy="12" rx="50" ry="22" fill="${cls === 'lock' ? '#C9D3C4' : '#7EDB6E'}" stroke="${cls === 'lock' ? '#8E9A88' : '#3E9B44'}" stroke-width="3"/>`
      + `<ellipse cy="9" rx="40" ry="14" fill="#ffffff" opacity=".22"/>`
      + svgImg(stop.icon, -40, -58, 80, cls === 'lock' ? 'filter="url(#gray)"' : '')
      + `<g transform="translate(40 -36)"><rect x="-15" y="-15" width="30" height="30" rx="6" transform="rotate(45)" fill="${ring}" stroke="#fff" stroke-width="3.5"/><text y="6.5" text-anchor="middle" font-size="18" font-weight="800" fill="#fff">${x.u.u}</text></g>`
      + (cls === 'lock' ? svgImg('🔒', -15, -6, 30) : '')
      + `</g>`
      + `<rect x="${lx}" y="${55}" width="${lw}" height="${x.us.started ? lh + 16 : lh}" rx="12" fill="#4B4F5C"/>`
      + `<rect x="${lx}" y="${52}" width="${lw}" height="${x.us.started ? lh + 16 : lh}" rx="12" fill="#fff" stroke="#4B4F5C" stroke-width="2.5"/>`
      + lines.map((t, k) => `<text x="${lx + lw / 2}" y="${77 + k * 20}" text-anchor="middle" font-size="17" font-weight="800" fill="${cls === 'lock' ? '#98a0b3' : '#22304a'}">${escX(t)}</text>`).join('')
      + (x.us.started ? `<text x="${lx + lw / 2}" y="${97 + (lines.length - 1) * 20}" text-anchor="middle" font-size="16" letter-spacing="1">${[1, 2, 3, 4, 5].map(k => `<tspan fill="${k <= x.us.total ? '#FFC531' : '#d6dbe6'}">★</tspan>`).join('')}</text>` : '')
      + `</g>`;
  });
  // nhân vật đứng cạnh điểm đang học
  const [cx, cy] = P[st.cur];
  const side = cx > 200 ? -1 : 1;
  const av = avatarSVG(myAvatar() || PRESETS.boy, { pose: 'wave' }).replace('<svg ', `<svg x="${cx + side * 58 - 38}" y="${cy - 92}" width="76" height="114" `);
  s += `<g class="me"><g class="bob">${av}</g></g>`;
  // đích
  const [lx2, ly2] = P[P.length - 1];
  s += svgImg('🏆', lx2 + (lx2 > 200 ? -118 : 72), ly2 - 40, 48);
  return s + '</svg>';
}

// Chia tên dài (trên 22 ký tự) thành 2 dòng gần bằng nhau
function splitLabel(t) {
  if (t.length <= 22) return [t];
  const words = t.split(' ');
  let best = [t], diff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    const d = Math.abs(a.length - b.length);
    if (d < diff) { diff = d; best = [a, b]; }
  }
  return best;
}

// ---------- Trang chủ dạng bản đồ ----------
export function worldHome(grade, units, { banners = [], tabs = null, below = [] } = {}) {
  const world = getWorld(grade);
  const stu = ctx.student();
  const st = worldState(grade, units);
  // vừa mở được điểm mới?
  const k = `eng_world${grade}_open_${stu.id}`;
  const before = Number(localStorage.getItem(k) || 0);
  let justOpened = null;
  if (before && st.openCount > before) justOpened = st.list.filter(x => x.open).slice(-1)[0].u.u;
  localStorage.setItem(k, st.openCount);

  const hasAv = !!myAvatar();
  const head = h('div', { class: 'world-head' },
    h('a', { class: 'wh-av', href: '#/avatar', title: 'Sửa nhân vật' }, avatarMini('wh-face'), h('span', { class: 'wh-edit' }, '✏️')),
    h('div', { class: 'wh-txt' },
      h('div', { class: 'wh-name' }, world.en),
      h('div', { class: 'wh-sub' }, `Lớp ${grade} · Em đã đi qua ${st.doneCount}/${units.length} điểm`),
      h('div', { class: 'bar wh-bar' }, h('div', { style: `width:${(st.doneCount / units.length) * 100}%` }))));
  const intro = !hasAv ? h('div', { class: 'card make-av' },
    h('div', { class: 'ma-pic', 'data-noart': '', html: avatarSVG(PRESETS.girl, { pose: 'wave' }) + avatarSVG(PRESETS.boy, { pose: 'wave' }) }),
    h('div', {}, h('b', {}, 'Chào mừng em đến ' + world.en + '!'), h('p', {}, world.intro),
      h('a', { class: 'big primary', href: '#/avatar' }, '✨ Tạo nhân vật'))) : null;

  const holder = h('div', { class: 'world-map' });
  holder.innerHTML = mapSVG(grade, world, st, justOpened);
  const sheet = h('div', { class: 'stop-sheet' });
  const openSheet = n => {
    const i = st.list.findIndex(x => x.u.u === n); const x = st.list[i]; if (!x) return;
    const stop = world.stops[n] || { place: x.u.t, icon: '📍', say: '' };
    const prev = i > 0 ? st.list[i - 1].u.t : '';
    sheet.replaceChildren(h('div', { class: 'ss-card' },
      h('button', { class: 'ss-x', onclick: () => sheet.classList.remove('on'), 'aria-label': 'Đóng' }, '✕'),
      h('div', { class: 'ss-pic' }, stop.icon),
      h('div', { class: 'ss-body' },
        h('div', { class: 'ss-num' }, `Điểm dừng ${n} · Unit ${n}`),
        h('div', { class: 'ss-place' }, x.u.t),
        stop.say ? h('p', { class: 'ss-say' }, stop.say) : null,
        x.us.started ? starsEl(x.us.total, 5) : null),
      x.open ? h('a', { class: 'big primary ss-go', href: `#/unit/${grade}/${n}` }, x.us.started ? 'Học tiếp ➜' : 'Vào học ➜')
        : h('p', { class: 'ss-lock' }, `🔒 Em học xong "${prev}" (đạt 2 sao) thì đường tới đây sẽ mở nhé!`)));
    sheet.classList.add('on');
  };
  holder.addEventListener('click', e => { const g = e.target.closest('.stop'); if (g) openSheet(+g.dataset.u); });
  holder.addEventListener('keydown', e => { const g = e.target.closest('.stop'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openSheet(+g.dataset.u); } });

  mount(ctx.topbar(), ...banners.filter(Boolean), h('main', { class: 'world-main' }, tabs, head, intro, holder, h('div', { class: 'world-below' }, ...below.filter(Boolean))), sheet);
  // cuộn tới điểm đang học
  setTimeout(() => {
    const cur = holder.querySelector(justOpened ? '.stop.just' : '.s-cur') || holder.querySelector('.s-done:last-of-type');
    if (!holder.isConnected) return;
    if (cur && st.cur > 0) cur.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (justOpened && holder.isConnected) celebrate();
    if (justOpened && holder.isConnected) toast(`🎉 Đường mới đã mở: ${(units.find(u => u.u === justOpened) || {}).t}!`, 3500);
  }, 250);
}

// Ảnh địa điểm trên đầu trang unit
export function stopHeader(grade, u) {
  const w = getWorld(grade); const stop = w && w.stops[u.u];
  if (!stop) return null;
  return h('div', { class: 'stop-banner' }, h('span', { class: 'sb-pic' }, stop.icon),
    h('div', {}, h('div', { class: 'sb-place' }, `${w.en} · Unit ${u.u}`), h('div', { class: 'sb-say' }, stop.say)));
}

// ---------- Trang tạo nhân vật ----------
const TABS = [
  { k: 'gender', name: 'Em là', icon: '🧒' },
  { k: 'body',   name: 'Dáng',  icon: '📏' },
  { k: 'skin',   name: 'Làn da', icon: '🎨' },
  { k: 'hair',   name: 'Tóc',   icon: '💇' },
  { k: 'face',   name: 'Mắt, miệng', icon: '👀' },
  { k: 'top',    name: 'Áo',    icon: '👕' },
  { k: 'bottom', name: 'Quần, giày', icon: '👖' },
  { k: 'acc',    name: 'Phụ kiện', icon: '🎀' },
];
export function renderAvatarMaker() {
  const stu = ctx.student();
  let cfg = { ...(loadAvatar(stu.id) || PRESETS.boy) };
  let tab = loadAvatar(stu.id) ? 'hair' : 'gender';
  const preview = h('div', { class: 'av-preview', 'data-noart': '' });
  const panel = h('div', { class: 'av-panel' });
  const tabs = h('div', { class: 'av-tabs' });
  const thumb = (c, crop) => { const d = h('span', { class: 'av-thumb' + (crop ? ' head' : ''), 'data-noart': '' }); d.innerHTML = avatarSVG(c, crop ? { crop: 'head' } : {}); return d; };
  const optGrid = (key, crop, labelOnly) => h('div', { class: 'av-opts' }, ...optionsFor(key, cfg.gender).map(([v, name]) =>
    h('button', { class: 'av-opt' + (cfg[key] === v ? ' on' : ''), onclick: () => { set({ [key]: v }); } },
      labelOnly ? null : thumb({ ...cfg, [key]: v }, crop), h('span', { class: 'av-lab' }, name))));
  const swatches = (key, colors, title) => h('div', { class: 'av-sw-wrap' }, h('div', { class: 'av-sub' }, title),
    h('div', { class: 'av-sw' }, ...colors.map((c, i) => h('button', { class: 'sw' + (cfg[key] === i ? ' on' : ''), style: `background:${c}`, 'aria-label': title + ' ' + (i + 1), onclick: () => set({ [key]: i }) }))));
  const set = patch => { cfg = fitGender({ ...cfg, ...patch }); draw(); };
  const draw = () => {
    preview.innerHTML = avatarSVG(cfg, { pose: 'wave' });
    tabs.replaceChildren(...TABS.map(t => h('button', { class: 'av-tab' + (t.k === tab ? ' on' : ''), onclick: () => { tab = t.k; draw(); } }, h('span', { class: 'ico' }, t.icon), t.name)));
    let body;
    if (tab === 'gender') body = [h('div', { class: 'av-opts two' }, ...OPTIONS.gender.map(([v, name]) =>
      h('button', { class: 'av-opt big' + (cfg.gender === v ? ' on' : ''), onclick: () => set({ ...PRESETS[v], skin: cfg.skin }) }, thumb({ ...PRESETS[v], skin: cfg.skin }), h('span', { class: 'av-lab' }, name)))),
      h('p', { class: 'hint-txt' }, 'Chọn bạn trai hay bạn gái trước nhé. Tóc và quần áo sẽ hiện theo bạn em chọn.')];
    else if (tab === 'body') body = [h('div', { class: 'av-sub' }, 'Vóc dáng'), optGrid('build'), h('div', { class: 'av-sub' }, 'Chiều cao'), optGrid('height')];
    else if (tab === 'skin') body = [h('div', { class: 'av-opts' }, ...SKINS.map((c, i) => h('button', { class: 'av-opt' + (cfg.skin === i ? ' on' : ''), onclick: () => set({ skin: i }) }, thumb({ ...cfg, skin: i }, true))))];
    else if (tab === 'hair') body = [swatches('hairC', HAIR_COLORS, 'Màu tóc'), h('div', { class: 'av-sub' }, 'Kiểu tóc'), optGrid('hair', true)];
    else if (tab === 'face') body = [swatches('eyeC', EYE_COLORS, 'Màu mắt'), h('div', { class: 'av-sub' }, 'Đôi mắt'), optGrid('eyes', true), h('div', { class: 'av-sub' }, 'Miệng'), optGrid('mouth', true)];
    else if (tab === 'top') body = [swatches('topC', CLOTH_COLORS, 'Màu áo'), h('div', { class: 'av-sub' }, 'Kiểu áo'), optGrid('top')];
    else if (tab === 'bottom') body = [cfg.top === 'dress' ? h('p', { class: 'hint-txt' }, 'Em đang mặc váy liền. Chọn kiểu áo khác để thay quần, váy nhé.') : null,
      swatches('botC', CLOTH_COLORS, cfg.gender === 'girl' ? 'Màu quần, váy' : 'Màu quần'), h('div', { class: 'av-sub' }, cfg.gender === 'girl' ? 'Kiểu quần, váy' : 'Kiểu quần'), optGrid('bottom'), swatches('shoeC', CLOTH_COLORS, 'Màu giày')];
    else body = [optGrid('acc', true)];
    panel.replaceChildren(...body.filter(Boolean));
  };
  const save = () => { saveAvatar(stu.id, cfg); toast('🎉 Đã lưu nhân vật của em!'); location.hash = '#/'; };
  mount(ctx.topbar('#/'), h('main', { class: 'av-page' },
    h('div', { class: 'av-stage' }, preview,
      h('div', { class: 'av-actions' },
        h('button', { class: 'big', onclick: () => set(randomAvatar(cfg.gender)) }, '🎲 Ngẫu nhiên'),
        h('button', { class: 'big primary', onclick: save }, '✓ Lưu'))),
    h('h2', { class: 'av-title' }, 'Nhân vật của ' + stu.name),
    tabs, panel));
  draw();
}

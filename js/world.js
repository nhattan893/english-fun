// BẢN ĐỒ THẾ GIỚI của một lớp và TRANG TẠO NHÂN VẬT.
import { h, mount, starsEl, toast } from './ui.js';
import { EMOJI_ART } from './art-index.js';
import { getWorld } from '../content/worlds.js';
import { avatarSVG, loadAvatar, saveAvatar, randomAvatar, OPTIONS, PRESETS, SKINS, HAIR_COLORS, EYE_COLORS, CLOTH_COLORS } from './avatar.js';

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
  const list = units.map(u => ({ u, sc: ctx.unitScore(grade, u) }));
  list.forEach((x, i) => {
    x.done = x.sc != null && x.sc >= DONE;
    x.open = i === 0 || list[i - 1].done || x.sc != null;
  });
  let cur = list.findIndex(x => x.open && !x.done);
  if (cur < 0) cur = list.length - 1;
  return { list, cur, openCount: list.filter(x => x.open).length, doneCount: list.filter(x => x.done).length };
}

// ---------- Vẽ bản đồ (SVG) ----------
const GAP = 150, TOP = 120, W = 400;
function points(n) {
  return Array.from({ length: n }, (_, i) => [Math.round(200 + 112 * Math.sin(i * 1.15 + 0.3)), TOP + 40 + i * GAP]);
}
function segPath(P, i) {
  const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
  const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
  const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
  return `M${p1[0]} ${p1[1]} C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
}
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function mapSVG(grade, world, st, justOpened) {
  const units = st.list.map(x => x.u);
  const P = points(units.length);
  const H = P[P.length - 1][1] + 150;
  seed = 7 * grade + 1;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="world-svg" role="img" aria-label="Bản đồ ${escX(world.name)}">`;
  s += `<defs><filter id="gray"><feColorMatrix type="saturate" values="0.05"/><feComponentTransfer><feFuncA type="linear" slope=".6"/></feComponentTransfer></filter>`
    + `<linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE6FF"/><stop offset="1" stop-color="#E4F6D6"/></linearGradient></defs>`;
  // trời và mây ở đầu bản đồ
  s += `<rect width="${W}" height="${TOP + 10}" fill="url(#skyg)"/>`;
  s += svgImg('☀️', 318, 6, 64) + svgImg('☁️', 150, 4, 64) + svgImg('☁️', 250, 46, 46);
  // các khu
  world.zones.forEach((z, zi) => {
    const a = units.findIndex(u => u.u === z.from), b = units.findIndex(u => u.u === z.to);
    if (a < 0 || b < 0) return;
    const y0 = zi === 0 ? TOP : P[a][1] - GAP / 2, y1 = b === units.length - 1 ? H : P[b][1] + GAP / 2;
    s += `<rect x="0" y="${y0}" width="${W}" height="${y1 - y0}" fill="${z.ground}"/>`;
    // ranh giới khu: hàng rào nhỏ
    if (zi > 0) s += `<path d="M0 ${y0} H${W}" stroke="#ffffffcc" stroke-width="6" stroke-dasharray="14 10"/>`;
    // biển tên khu
    const tw = Math.round(z.name.length * 9.2 + 56);
    const bx = zi === 0 || P[a][0] > 200 ? 10 : W - tw - 10, by = zi === 0 ? 64 : y0 + 8;
    s += `<g class="zone-sign"><rect x="${bx}" y="${by}" width="${tw}" height="38" rx="19" fill="#fff" stroke="#0001" stroke-width="2"/>${svgImg(z.icon, bx + 6, by + 3, 32)}<text x="${bx + 44}" y="${by + 25}" font-size="16" font-weight="800" fill="#2b3550">${escX(z.name)}</text></g>`;
    // cây cối trang trí bên phía trống của đường
    for (let i = a; i <= b; i++) {
      const left = P[i][0] > 200;
      const dx = left ? 18 + rnd() * 70 : 300 + rnd() * 70;
      const g = z.decor[Math.floor(rnd() * z.decor.length)];
      const sz = 34 + rnd() * 18;
      s += svgImg(g, dx.toFixed(0), (P[i][1] - 10 + rnd() * 50).toFixed(0), sz.toFixed(0), 'class="decor"');
      if (rnd() > 0.45) s += svgImg(z.decor[Math.floor(rnd() * z.decor.length)], (left ? dx + 30 : dx - 26).toFixed(0), (P[i][1] + 52 + rnd() * 20).toFixed(0), 30, 'class="decor"');
    }
  });
  // đường đi
  let road = '';
  for (let i = 0; i < P.length - 1; i++) road += segPath(P, i) + ' ';
  s += `<path d="${road}" fill="none" stroke="#D9BF8C" stroke-width="44" stroke-linecap="round"/>`;
  s += `<path d="${road}" fill="none" stroke="#F7E7C2" stroke-width="34" stroke-linecap="round"/>`;
  for (let i = 0; i < P.length - 1; i++) {
    const open = st.list[i + 1].open;
    if (!open) s += `<path d="${segPath(P, i)}" fill="none" stroke="#E2E5EC" stroke-width="34" stroke-linecap="round"/>`;
    s += `<path d="${segPath(P, i)}" fill="none" stroke="${open ? '#fff' : '#C3C8D3'}" stroke-width="5" stroke-dasharray="12 14" stroke-linecap="round" class="${open && units[i + 1].u === justOpened ? 'road-new' : ''}"/>`;
  }
  // điểm dừng
  st.list.forEach((x, i) => {
    const [px, py] = P[i];
    const stop = world.stops[x.u.u] || { place: x.u.t, icon: '📍' };
    const cls = x.done ? 'done' : x.open ? (i === st.cur ? 'cur' : 'open') : 'lock';
    const ring = { done: '#22B573', cur: '#FF9F43', open: '#4F7CFF', lock: '#C3C8D3' }[cls];
    const label = stop.place;
    const lw = Math.max(110, Math.round(label.length * 8.6 + 26));
    const lx = Math.max(6, Math.min(W - lw - 6, px - lw / 2));
    s += `<g class="stop s-${cls}${x.u.u === justOpened ? ' just' : ''}" data-u="${x.u.u}" transform="translate(${px} ${py})" tabindex="0" role="button" aria-label="Unit ${x.u.u}: ${escX(label)}">`
      + `<g class="pop"><ellipse cy="40" rx="50" ry="12" fill="#0000001c"/>`
      + `<circle r="47" fill="#fff" stroke="${ring}" stroke-width="7"/>`
      + (cls === 'cur' ? `<circle r="56" fill="none" stroke="${ring}" stroke-width="4" class="ping"/>` : '')
      + svgImg(stop.icon, -36, -40, 72, cls === 'lock' ? 'filter="url(#gray)"' : '')
      + `<circle cx="36" cy="-34" r="16" fill="${ring}" stroke="#fff" stroke-width="3"/><text x="36" y="-28" text-anchor="middle" font-size="16" font-weight="900" fill="#fff">${x.u.u}</text>`
      + (cls === 'lock' ? svgImg('🔒', -16, 14, 32) : '')
      + `</g>`
      + `<rect x="${lx - px}" y="56" width="${lw}" height="${x.done ? 50 : 34}" rx="12" fill="#fff" stroke="#0000000f" stroke-width="2"/>`
      + `<text x="${lx - px + lw / 2}" y="79" text-anchor="middle" font-size="15.5" font-weight="800" fill="${cls === 'lock' ? '#98a0b3' : '#22304a'}">${escX(label)}</text>`
      + (x.done ? `<text x="${lx - px + lw / 2}" y="99" text-anchor="middle" font-size="16" letter-spacing="2">${[1, 2, 3].map(k => `<tspan fill="${k <= ctx.stars(x.sc) ? '#FFC531' : '#d6dbe6'}">★</tspan>`).join('')}</text>` : '')
      + `</g>`;
  });
  // nhân vật đứng cạnh điểm đang học
  const [cx, cy] = P[st.cur];
  const side = cx > 200 ? -1 : 1;
  const av = avatarSVG(myAvatar() || PRESETS.boy, { pose: 'wave' }).replace('<svg ', `<svg x="${cx + side * 52 - 38}" y="${cy - 96}" width="76" height="114" `);
  s += `<g class="me"><g class="bob">${av}</g></g>`;
  // đích
  const [lx2, ly2] = P[P.length - 1];
  s += svgImg('🏆', lx2 + (lx2 > 200 ? -110 : 66), ly2 - 30, 44);
  return s + '</svg>';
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
      h('div', { class: 'wh-name' }, world.name),
      h('div', { class: 'wh-sub' }, `Lớp ${grade} · Em đã đi qua ${st.doneCount}/${units.length} điểm`),
      h('div', { class: 'bar wh-bar' }, h('div', { style: `width:${(st.doneCount / units.length) * 100}%` }))));
  const intro = !hasAv ? h('div', { class: 'card make-av' },
    h('div', { class: 'ma-pic', 'data-noart': '', html: avatarSVG(PRESETS.girl, { pose: 'wave' }) + avatarSVG(PRESETS.boy, { pose: 'wave' }) }),
    h('div', {}, h('b', {}, 'Chào mừng em đến ' + world.name + '!'), h('p', {}, world.intro),
      h('a', { class: 'big primary', href: '#/avatar' }, '✨ Tạo nhân vật'))) : null;

  const holder = h('div', { class: 'world-map' });
  holder.innerHTML = mapSVG(grade, world, st, justOpened);
  const sheet = h('div', { class: 'stop-sheet' });
  const openSheet = n => {
    const i = st.list.findIndex(x => x.u.u === n); const x = st.list[i]; if (!x) return;
    const stop = world.stops[n] || { place: x.u.t, icon: '📍', say: '' };
    const prev = i > 0 ? (world.stops[st.list[i - 1].u.u] || {}).place : '';
    sheet.replaceChildren(h('div', { class: 'ss-card' },
      h('button', { class: 'ss-x', onclick: () => sheet.classList.remove('on'), 'aria-label': 'Đóng' }, '✕'),
      h('div', { class: 'ss-pic' }, stop.icon),
      h('div', { class: 'ss-body' },
        h('div', { class: 'ss-num' }, `Điểm dừng ${n} · Unit ${n}`),
        h('div', { class: 'ss-place' }, stop.place),
        h('div', { class: 'ss-unit' }, `${x.u.t} · ${x.u.vi}`),
        stop.say ? h('p', { class: 'ss-say' }, stop.say) : null,
        x.sc != null ? starsEl(ctx.stars(x.sc)) : null),
      x.open ? h('a', { class: 'big primary ss-go', href: `#/unit/${grade}/${n}` }, x.sc != null ? 'Học tiếp ➜' : 'Vào học ➜')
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
    if (justOpened && holder.isConnected) toast(`🎉 Đường mới đã mở: ${world.stops[justOpened].place}!`, 3500);
  }, 250);
}

// Ảnh địa điểm trên đầu trang unit
export function stopHeader(grade, u) {
  const w = getWorld(grade); const stop = w && w.stops[u.u];
  if (!stop) return null;
  return h('div', { class: 'stop-banner' }, h('span', { class: 'sb-pic' }, stop.icon),
    h('div', {}, h('div', { class: 'sb-place' }, `${w.name} · Điểm ${u.u}: ${stop.place}`), h('div', { class: 'sb-say' }, stop.say)));
}

// ---------- Trang tạo nhân vật ----------
const TABS = [
  { k: 'gender', name: 'Em là', icon: '🧒' },
  { k: 'body',   name: 'Dáng',  icon: '📏' },
  { k: 'skin',   name: 'Làn da', icon: '🎨' },
  { k: 'hair',   name: 'Tóc',   icon: '💇' },
  { k: 'face',   name: 'Mắt, miệng', icon: '👀' },
  { k: 'top',    name: 'Áo',    icon: '👕' },
  { k: 'bottom', name: 'Quần, váy', icon: '👖' },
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
  const optGrid = (key, crop, labelOnly) => h('div', { class: 'av-opts' }, ...OPTIONS[key].map(([v, name]) =>
    h('button', { class: 'av-opt' + (cfg[key] === v ? ' on' : ''), onclick: () => { set({ [key]: v }); } },
      labelOnly ? null : thumb({ ...cfg, [key]: v }, crop), h('span', { class: 'av-lab' }, name))));
  const swatches = (key, colors, title) => h('div', { class: 'av-sw-wrap' }, h('div', { class: 'av-sub' }, title),
    h('div', { class: 'av-sw' }, ...colors.map((c, i) => h('button', { class: 'sw' + (cfg[key] === i ? ' on' : ''), style: `background:${c}`, 'aria-label': title + ' ' + (i + 1), onclick: () => set({ [key]: i }) }))));
  const set = patch => { cfg = { ...cfg, ...patch }; draw(); };
  const draw = () => {
    preview.innerHTML = avatarSVG(cfg, { pose: 'wave' });
    tabs.replaceChildren(...TABS.map(t => h('button', { class: 'av-tab' + (t.k === tab ? ' on' : ''), onclick: () => { tab = t.k; draw(); } }, h('span', { class: 'ico' }, t.icon), t.name)));
    let body;
    if (tab === 'gender') body = [h('div', { class: 'av-opts two' }, ...OPTIONS.gender.map(([v, name]) =>
      h('button', { class: 'av-opt big' + (cfg.gender === v ? ' on' : ''), onclick: () => set({ ...PRESETS[v], skin: cfg.skin }) }, thumb({ ...PRESETS[v], skin: cfg.skin }), h('span', { class: 'av-lab' }, name)))),
      h('p', { class: 'hint-txt' }, 'Bạn trai hay bạn gái đều chọn được mọi kiểu tóc, quần áo nhé.')];
    else if (tab === 'body') body = [h('div', { class: 'av-sub' }, 'Vóc dáng'), optGrid('build'), h('div', { class: 'av-sub' }, 'Chiều cao'), optGrid('height')];
    else if (tab === 'skin') body = [h('div', { class: 'av-opts' }, ...SKINS.map((c, i) => h('button', { class: 'av-opt' + (cfg.skin === i ? ' on' : ''), onclick: () => set({ skin: i }) }, thumb({ ...cfg, skin: i }, true))))];
    else if (tab === 'hair') body = [swatches('hairC', HAIR_COLORS, 'Màu tóc'), h('div', { class: 'av-sub' }, 'Kiểu tóc'), optGrid('hair', true)];
    else if (tab === 'face') body = [swatches('eyeC', EYE_COLORS, 'Màu mắt'), h('div', { class: 'av-sub' }, 'Đôi mắt'), optGrid('eyes', true), h('div', { class: 'av-sub' }, 'Miệng'), optGrid('mouth', true)];
    else if (tab === 'top') body = [swatches('topC', CLOTH_COLORS, 'Màu áo'), h('div', { class: 'av-sub' }, 'Kiểu áo'), optGrid('top')];
    else if (tab === 'bottom') body = [cfg.top === 'dress' ? h('p', { class: 'hint-txt' }, 'Em đang mặc váy liền. Chọn kiểu áo khác để thay quần, váy nhé.') : null,
      swatches('botC', CLOTH_COLORS, 'Màu quần, váy'), optGrid('bottom'), swatches('shoeC', CLOTH_COLORS, 'Màu giày')];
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

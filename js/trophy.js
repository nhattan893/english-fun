// TRANG "THÀNH TÍCH CỦA EM" (#/thanh-tich): phòng treo thành tích của bé.
//  - Sân khấu: nhân vật của em đứng trên bục vàng, ngôi sao lớn đếm số sao em đã đạt.
//  - Ba tấm bảng: sao đã đạt, sao đã đổi quà (giáo viên nhập), sao còn lại để đổi.
//  - Tủ huy hiệu theo mốc sao, bức tường huy chương từng unit, cúp ôn thi, những lần đổi quà.
// Số sao tính ở js/stars.js (máy chấm trước, thầy cô chấm lại thì theo điểm thầy cô).
import { backend, summarize } from './backend.js';
import { h, mount, toast } from './ui.js';
import { starBook, MILESTONES } from './stars.js';
import { celebrate } from './celebrate.js';
import { avatarSVG, PRESETS } from './avatar.js';
import { myAvatar } from './world.js';
import { loadStories, storiesReady } from '../content/stories.js';

let X = null;   // { topbar, book() } do app.js truyền vào
export function initTrophy(ctx) { X = ctx; }

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmtDate = t => new Date(t).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric', year: 'numeric' });
const plural = n => n.toLocaleString('vi-VN');

// Nút nhỏ trên thanh đầu trang: 🏆 + số sao, bấm vào mở phòng thành tích
export function trophyLink(total) {
  return h('a', { class: 'trophy-chip', href: '#/thanh-tich', title: 'Thành tích của em' }, h('span', { class: 'tc-ico' }, '🏆'), h('b', {}, plural(total || 0)));
}

// ---------- Hình vẽ (SVG) ----------
const TIER = {
  3: { a: '#FFF3B0', b: '#FFC531', c: '#C98A00', rib: ['#EF5B5B', '#C73A3A'], name: 'Huy chương vàng' },
  2: { a: '#FFFFFF', b: '#C9D3E3', c: '#8090A8', rib: ['#4F7CFF', '#3354C9'], name: 'Huy chương bạc' },
  1: { a: '#FFE0C2', b: '#DE9A5C', c: '#9A5A26', rib: ['#3CC47C', '#23955A'], name: 'Huy chương đồng' },
  0: { a: '#EEF2FA', b: '#D3DAE8', c: '#A9B3C6', rib: ['#C3CBDA', '#A9B3C6'], name: 'Đang học' },
};
let gid = 0;
function medalSVG(tier, label) {
  const t = TIER[tier] || TIER[0]; const id = 'md' + (++gid);
  return `<svg viewBox="0 0 100 140" class="medal-svg" aria-hidden="true">
  <defs><radialGradient id="${id}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${t.a}"/><stop offset=".55" stop-color="${t.b}"/><stop offset="1" stop-color="${t.c}"/></radialGradient></defs>
  <path d="M28 0 L50 52 L36 58 L14 0 Z" fill="${t.rib[0]}"/><path d="M72 0 L50 52 L64 58 L86 0 Z" fill="${t.rib[1]}"/>
  <path d="M22 0 L30 0 L50 48 L46 52 Z" fill="#ffffff55"/>
  <circle cx="50" cy="92" r="40" fill="${t.c}"/>
  <circle cx="50" cy="90" r="38" fill="url(#${id})"/>
  <circle cx="50" cy="90" r="29" fill="none" stroke="${t.c}" stroke-width="2.5" stroke-dasharray="3 4" opacity=".7"/>
  <path d="M50 66 l7 14 15 2 -11 11 3 15 -14 -7 -14 7 3 -15 -11 -11 15 -2z" fill="${tier ? t.c : '#B8C1D3'}" opacity="${tier ? '.35' : '.6'}" transform="translate(0 2)"/>
  <text x="50" y="99" text-anchor="middle" font-size="22" font-weight="900" fill="${tier ? '#3a2600' : '#7C8799'}" font-family="'Baloo 2',sans-serif">${label}</text>
  <ellipse cx="36" cy="72" rx="10" ry="5" fill="#fff" opacity=".55" transform="rotate(-30 36 72)"/>
</svg>`;
}
function bigStarSVG() {
  return `<svg viewBox="0 0 200 190" class="big-star-svg" aria-hidden="true">
  <defs>
    <linearGradient id="bsg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6B8"/><stop offset=".45" stop-color="#FFD23F"/><stop offset="1" stop-color="#F59E00"/></linearGradient>
    <linearGradient id="bse" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E7A500"/><stop offset="1" stop-color="#B86E00"/></linearGradient>
  </defs>
  <path d="M100 8 L126 66 L190 72 L142 115 L156 178 L100 146 L44 178 L58 115 L10 72 L74 66 Z" fill="url(#bse)" transform="translate(0 6)"/>
  <path d="M100 8 L126 66 L190 72 L142 115 L156 178 L100 146 L44 178 L58 115 L10 72 L74 66 Z" fill="url(#bsg)" stroke="#FFF3B0" stroke-width="3" stroke-linejoin="round"/>
  <path d="M100 20 L120 66 L100 60 Z" fill="#fff" opacity=".55"/>
</svg>`;
}
function cupSVG(tier) {
  const t = TIER[tier] || TIER[0]; const id = 'cp' + (++gid);
  return `<svg viewBox="0 0 100 110" class="cup-svg" aria-hidden="true">
  <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${t.c}"/><stop offset=".35" stop-color="${t.a}"/><stop offset=".7" stop-color="${t.b}"/><stop offset="1" stop-color="${t.c}"/></linearGradient></defs>
  <path d="M24 16 Q4 16 6 34 Q8 52 30 54" fill="none" stroke="${t.c}" stroke-width="7"/><path d="M76 16 Q96 16 94 34 Q92 52 70 54" fill="none" stroke="${t.c}" stroke-width="7"/>
  <path d="M22 8 H78 V30 Q78 66 50 70 Q22 66 22 30 Z" fill="url(#${id})"/>
  <rect x="44" y="68" width="12" height="16" fill="${t.c}"/><rect x="28" y="84" width="44" height="10" rx="3" fill="url(#${id})"/><rect x="22" y="94" width="56" height="12" rx="4" fill="#5a3b8f"/>
  <path d="M50 22 l5 10 11 1 -8 8 2 11 -10 -5 -10 5 2 -11 -8 -8 11 -1z" fill="#fff" opacity="${tier ? '.75' : '.4'}"/>
</svg>`;
}

// số đếm chạy từ 0 lên
function countUp(el, to, ms = 1400) {
  if (reduced() || !to) { el.textContent = plural(to); return; }
  const t0 = performance.now();
  const step = now => {
    if (!el.isConnected) return;
    const k = Math.min(1, (now - t0) / ms); const e = 1 - Math.pow(1 - k, 3);
    el.textContent = plural(Math.round(to * e));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
// lấp lánh trên nền
function sparkles(n = 26) {
  const box = h('div', { class: 'tr-sparkles', 'aria-hidden': 'true', 'data-noart': '' });
  for (let i = 0; i < n; i++) {
    const s = h('i'); const z = 6 + Math.random() * 12;
    s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${z}px;height:${z}px;animation-delay:${(Math.random() * 3).toFixed(2)}s;animation-duration:${(2 + Math.random() * 2.5).toFixed(2)}s`;
    box.append(s);
  }
  return box;
}

// ---------- Trang ----------
export async function renderTrophy() {
  const st = backend.currentStudent();
  mount(X.topbar('#/'), h('main', { class: 'trophy-page' }, h('div', { class: 'tr-loading' }, h('div', { class: 'tr-spin' }, '⭐'), h('p', {}, 'Đang mở phòng thành tích...'))));
  let rows = null, red = [], redOk = true;
  try { rows = await backend.myAttempts(); } catch (e) { console.warn(e); }
  try { red = await backend.myRedemptions(); } catch (e) { redOk = false; console.warn(e); }
  // truyện của các lớp em đã học (để tính sao phần truyện)
  const gs = [...new Set((rows || []).map(a => +a.grade))].filter(g => g && !storiesReady(g));
  try { await Promise.all(gs.map(loadStories)); } catch (e) { console.warn(e); }
  if (location.hash.replace(/^#\/?/, '') !== 'thanh-tich') return;       // em đã rời trang
  const book = rows ? starBook(summarize(rows), rows) : X.book();
  if (rows) X.refresh && X.refresh(rows);
  const used = red.reduce((t, r) => t + (r.stars || 0), 0);
  const left = Math.max(0, book.total - used);
  const earned = MILESTONES.filter(m => book.total >= m.n);
  const next = MILESTONES.find(m => book.total < m.n);
  const prevN = earned.length ? earned[earned.length - 1].n : 0;
  const top = earned[earned.length - 1];

  // sân khấu
  const av = h('div', { class: 'tr-av', 'data-noart': '', html: avatarSVG(myAvatar() || PRESETS.boy, { pose: 'cheer' }) });
  const num = h('span', { class: 'tr-num' }, '0');
  const stage = h('section', { class: 'tr-stage' },
    h('div', { class: 'tr-rays', 'aria-hidden': 'true' }), sparkles(),
    h('div', { class: 'tr-ribbon' }, h('span', {}, 'Thành tích của em')),
    h('div', { class: 'tr-hero' },
      h('div', { class: 'tr-figure' }, top ? h('div', { class: 'tr-crown', title: top.name }, '👑') : null, av,
        h('div', { class: 'tr-podium' }, h('div', { class: 'tr-podium-top' }), h('div', { class: 'tr-podium-front' }, h('span', {}, '1')))),
      h('div', { class: 'tr-bigstar' }, h('div', { html: bigStarSVG(), 'data-noart': '' }), h('div', { class: 'tr-bigstar-txt' }, num, h('small', {}, 'sao')))),
    h('div', { class: 'tr-name' }, st.name),
    top ? h('div', { class: 'tr-title' }, 'Danh hiệu: ', h('b', {}, top.name)) : h('div', { class: 'tr-title' }, 'Em học thêm để nhận danh hiệu đầu tiên nhé!'));

  // ba tấm bảng
  const plaque = (cls, ico, label, value, sub) => h('div', { class: 'tr-plaque ' + cls },
    h('div', { class: 'pl-ico' }, ico), h('div', { class: 'pl-v' }, plural(value)), h('div', { class: 'pl-l' }, label), sub ? h('div', { class: 'pl-s' }, sub) : null);
  const plaques = h('section', { class: 'tr-plaques' },
    plaque('pl-earn', '⭐', 'Sao em đã đạt', book.total, 'mỗi unit tối đa 5 sao'),
    plaque('pl-used', '🎁', 'Sao đã đổi quà', used, red.length ? `${red.length} lần đổi quà` : 'chưa đổi lần nào'),
    plaque('pl-left', '💰', 'Sao còn lại để đổi', left, left ? 'Mang đến lớp đổi quà nhé!' : 'Học thêm để có sao nhé!'));

  const pending = book.pending ? h('div', { class: 'tr-pending' }, h('span', { class: 'tp-ico' }, '⏳'),
    h('div', {}, h('b', {}, `${book.pending} bài đang chờ thầy cô chấm`), h('div', {}, 'Máy đã cho sao trước. Thầy cô nghe lại xong, sao của unit sẽ được cập nhật.'))) : null;

  // mốc tiếp theo
  const nextBox = next ? h('div', { class: 'tr-next' },
    h('div', { class: 'tn-badge', style: `--c:${next.color}` }, next.icon),
    h('div', { class: 'tn-body' }, h('div', {}, 'Danh hiệu tiếp theo: ', h('b', {}, next.name)),
      h('div', { class: 'tn-bar' }, h('div', { style: `width:${Math.round(((book.total - prevN) / (next.n - prevN)) * 100)}%` })),
      h('div', { class: 'tn-left' }, `Còn ${plural(next.n - book.total)} sao nữa (mốc ${next.n} sao)`)))
    : h('div', { class: 'tr-next done' }, h('div', { class: 'tn-badge' }, '👑'), h('div', { class: 'tn-body' }, h('b', {}, 'Em đã đạt mọi danh hiệu! Thật tuyệt vời!')));

  // tủ huy hiệu
  const shelf = h('section', { class: 'tr-section' }, h('h2', { class: 'tr-h' }, h('span', {}, '🏅 Tủ huy hiệu')),
    h('div', { class: 'tr-shelf' }, ...MILESTONES.map(m => {
      const got = book.total >= m.n;
      return h('div', { class: 'tr-badge' + (got ? ' got' : ''), style: `--c:${m.color}` },
        h('div', { class: 'bd-disc' }, got ? m.icon : '🔒'), h('div', { class: 'bd-name' }, m.name), h('div', { class: 'bd-n' }, `${m.n} sao`));
    })));

  // bức tường huy chương (mỗi unit một huy chương)
  const sheet = h('div', { class: 'tr-sheet' });
  const openUnit = u => {
    const t = TIER[u.medal];
    sheet.replaceChildren(h('div', { class: 'ts-card' },
      h('button', { class: 'ss-x', onclick: () => sheet.classList.remove('on'), 'aria-label': 'Đóng' }, '✕'),
      h('div', { class: 'ts-medal', 'data-noart': '', html: medalSVG(u.medal, u.unit) }),
      h('div', { class: 'ts-head' }, h('div', { class: 'ts-num' }, `Lớp ${u.grade} · Unit ${u.unit}`), h('div', { class: 'ts-title' }, u.title), h('div', { class: 'ts-tier' }, t.name)),
      h('div', { class: 'ts-total' }, `⭐ Unit này: ${u.stars}/5 sao`),
      h('ul', { class: 'ts-list ts-sum' },
        h('li', {}, h('span', { class: 'ts-ico' }, '🎧'), h('span', { class: 'ts-n' }, 'Nghe-nói'), h('span', { class: 'ts-st' }, ...[1, 2, 3].map(k => h('span', { class: k <= u.base ? 'on' : 'off' }, '★')))),
        ...u.parts.map(p => h('li', {}, h('span', { class: 'ts-ico' }, p.icon), h('span', { class: 'ts-n' }, p.name), h('span', { class: 'ts-st' }, h('span', { class: p.star ? 'on' : 'off' }, '★'))))),
      h('p', { class: 'ts-note' }, 'Các phần em đã làm (sao từng phần giúp em xem mình giỏi phần nào, không cộng thêm):'),
      h('ul', { class: 'ts-list' }, ...u.sections.map(s => h('li', {}, h('span', { class: 'ts-ico' }, s.icon), h('span', { class: 'ts-n' }, s.name),
        s.pending ? h('span', { class: 'ts-wait' }, '⏳ chờ chấm') : h('span', { class: 'ts-st' }, ...[1, 2, 3].map(k => h('span', { class: k <= s.stars ? 'on' : 'off' }, '★')))))),
      h('a', { class: 'big primary', href: `#/unit/${u.grade}/${u.unit}` }, 'Học tiếp unit này ➜')));
    sheet.classList.add('on');
  };
  const wall = h('section', { class: 'tr-section' }, h('h2', { class: 'tr-h' }, h('span', {}, '🎖️ Bức tường huy chương')),
    book.units.length ? h('p', { class: 'tr-hint' }, 'Mỗi unit em học là một huy chương: 🥉 đồng 1-2 sao, 🥈 bạc 3-4 sao, 🥇 vàng 5 sao (3 sao nghe-nói, 1 sao đọc, 1 sao viết). Số sao giống trên bản đồ, và đó là số sao em nhận được. Bấm vào để xem chi tiết.') : null,
    book.units.length ? h('div', { class: 'tr-wall' }, ...book.units.map(u => h('button', { class: 'tr-medal t' + u.medal, onclick: () => openUnit(u) },
      h('div', { class: 'md-pic', 'data-noart': '', html: medalSVG(u.medal, u.unit) }),
      h('div', { class: 'md-t' }, u.title), h('div', { class: 'md-s' }, `⭐ ${u.stars}/5`))))
      : h('div', { class: 'tr-empty' }, h('div', { class: 'big-emoji' }, '🎯'), h('p', {}, 'Bức tường đang chờ huy chương đầu tiên của em. Vào học một unit nhé!'),
        h('a', { class: 'big primary', href: '#/' }, 'Vào học ➜')));

  // cúp ôn thi
  const cups = book.exams.length ? h('section', { class: 'tr-section' }, h('h2', { class: 'tr-h' }, h('span', {}, '🏆 Cúp ôn thi')), h('p', { class: 'tr-hint' }, 'Cúp ôn thi để em xem mình tiến bộ, không cộng vào số sao đổi quà.'),
    h('div', { class: 'tr-cups' }, ...book.exams.map(e => h('div', { class: 'tr-cup t' + e.stars },
      h('div', { class: 'cup-pic', 'data-noart': '', html: cupSVG(e.stars) }),
      h('div', { class: 'cup-t' }, `${e.label} · ${e.name}`), h('div', { class: 'cup-s' }, `Lớp ${e.grade} · ${String(e.ten).replace('.', ',')}/10 · ${'★'.repeat(e.stars) || '—'}`))))) : null;

  // những lần đổi quà
  const gifts = h('section', { class: 'tr-section' }, h('h2', { class: 'tr-h' }, h('span', {}, '🎁 Những lần em đổi quà')),
    !redOk ? h('p', { class: 'tr-hint' }, 'Thầy cô đang chuẩn bị phần đổi quà. Em quay lại sau nhé!')
      : red.length ? h('ul', { class: 'tr-gifts' }, ...red.map(r => h('li', {}, h('span', { class: 'g-ico' }, '🎁'), h('span', { class: 'g-d' }, fmtDate(r.created_at)), h('b', { class: 'g-n' }, `−${plural(r.stars)} sao`))))
      : h('p', { class: 'tr-hint' }, 'Em chưa đổi quà lần nào. Sao em đạt được trên web sẽ được đổi ra sao thật ở lớp để em chọn quà!'));

  mount(X.topbar('#/'), h('main', { class: 'trophy-page' }, stage, plaques, pending, nextBox, shelf, wall, cups, gifts,
    h('div', { class: 'tr-foot' }, h('a', { class: 'big primary', href: '#/' }, '🗺️ Về học tiếp'))), sheet);
  countUp(num, book.total);
  if (book.total > 0 && !reduced()) setTimeout(() => celebrate(true), 600);
  // vừa đạt danh hiệu mới?
  const k = 'eng_trophy_top_' + st.id; const before = Number(localStorage.getItem(k) || 0);
  if (top && top.n > before) { if (before) setTimeout(() => toast(`🎉 Chúc mừng! Em vừa đạt danh hiệu "${top.name}"!`, 4000), 1500); localStorage.setItem(k, top.n); }
}

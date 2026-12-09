// BỐ CỤC TRANH TRUYỆN dùng chung cho máy vẽ tranh (tools/make-unit-art.mjs) và trang web (js/story.js):
// từ mô tả khung truyện (p.art) tính ra chỗ đứng của từng nhân vật, đỉnh đầu (để đuôi bóng nói chỉ vào)
// và chỗ đặt bóng nói, nên không phải đo tay cho từng khung.
//
// p.art = { bg: 'classroom', cast: [[mã nhân vật, x, tư thế?], ...], props: [[hình, x, y, cỡ, 'ring'?], ...], ground? }
//   x: tâm nhân vật theo tranh 400 x 250; tư thế: 'wave' | 'point' | 'cheer' | 'sit'
//   props: đồ vật (emoji, hiện bằng hình 3D) đặt lên tranh; 'ring' = có vòng sáng (đồ vật đang được nói tới)
import { CAST } from '../content/cast.js';

export const GROUND = 240;   // mặt đất mặc định trong tranh
export const ADULT_H = 205;  // chiều cao chuẩn (người lớn) trong tranh

// Hình học của js/avatar.js (khung 200 x 300): đỉnh đầu theo cấu hình nhân vật
function headTopUnits(c) {
  const cfg = c.cfg, adult = !!c.adult;
  const legH = ({ short: 26, medium: 34, tall: 42 }[cfg.height] || 34) + (adult ? 30 : 0);
  const TH = ({ short: 64, medium: 70, tall: 76 }[cfg.height] || 70) + (adult ? 14 : 0);
  const T = 292 - 10 - legH - TH, hs = adult ? 0.82 : 1;
  return T - 46 * hs - 56 * hs;
}

// Chỗ đặt một nhân vật: tỉ lệ s, dịch tx/ty, lật (nhìn sang trái), đỉnh đầu
export function placeFig(id, x, base = GROUND, H = ADULT_H, opts = {}) {
  const c = CAST[id];
  if (!c) return null;
  const s = (H / 300) * 0.86 * (c.scale || 1) * (opts.scale || 1);
  const flip = opts.flip != null ? !!opts.flip : x > 200;   // mặc định: nhìn vào giữa tranh
  const ty = base - 296 * s;
  return { id, x, s, flip, tx: flip ? x + 100 * s : x - 100 * s, ty, head: [x, ty + headTopUnits(c) * s] };
}

export function layoutPanel(art) {
  const base = art.ground || GROUND;
  return (art.cast || []).map(([id, x, pose, o]) => ({ ...placeFig(id, x, base, ADULT_H, o || {}), pose }));
}

// Bóng nói tự động: bóng nằm phía trên, gần người nói, đuôi chỉ vào đỉnh đầu.
// Người dẫn truyện: ô chữ vàng ở góc trên bên trái. Khung có p.spots (đo tay) thì dùng p.spots.
export function autoSpots(p, names) {
  if (p.spots) return p.spots;
  if (!p.art) return null;
  const figs = layoutPanel(p.art);
  const spots = { '': { x: 8, w: 236, top: 6 } };
  const W = 176;
  for (const f of figs) {
    if (!f || !f.id) continue;
    const who = names[f.id] || f.id;
    const [hx, hy] = f.head;
    let x = Math.max(6, Math.min(394 - W, hx - W / 2));
    // đầu cao sát mép trên (người lớn): bóng đặt sang bên cạnh đầu
    if (hy < 100) x = hx < 200 ? Math.min(394 - W, hx + 36) : Math.max(6, hx - 36 - W);
    spots[who] = { x, w: W, top: 6, tip: [hx, Math.max(hy - 2, 4)] };
  }
  return spots;
}

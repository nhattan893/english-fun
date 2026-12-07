// Biểu đồ SVG nhỏ gọn, không cần thư viện ngoài.
// Mỗi điểm/ô có thuộc tính data-tip: rê chuột (hoặc chạm) sẽ hiện chú thích.
import { esc } from './ui.js';

export const COLORS = { me: '#257de0', cls: '#8a8a8a', grid: '#e7e7e7', axis: '#c2c2c2', ink: '#191919', mut: '#666666' };

// ---- chú thích nổi dùng chung ----
let tipEl = null;
function showTip(e, text) {
  if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'viz-tip'; document.body.append(tipEl); }
  tipEl.textContent = text; tipEl.style.display = 'block';
  const x = Math.min(e.clientX + 12, innerWidth - tipEl.offsetWidth - 8), y = e.clientY - tipEl.offsetHeight - 10;
  tipEl.style.left = x + 'px'; tipEl.style.top = (y < 4 ? e.clientY + 16 : y) + 'px';
}
export function enableTips(root) {
  root.addEventListener('pointermove', e => { const t = e.target.closest('[data-tip]'); if (t) showTip(e, t.getAttribute('data-tip')); else if (tipEl) tipEl.style.display = 'none'; });
  root.addEventListener('pointerleave', () => { if (tipEl) tipEl.style.display = 'none'; });
  return root;
}
function el(html) { const d = document.createElement('div'); d.className = 'viz'; d.innerHTML = html; return enableTips(d); }
const legend = items => `<div class="viz-legend">${items.map(([c, l, dash]) => `<span><i style="background:${dash ? 'none' : c};border-top:${dash ? `2px dashed ${c}` : '0'};height:${dash ? 0 : 10}px"></i>${esc(l)}</span>`).join('')}</div>`;
const p100 = v => (v == null ? '—' : Math.round(v * 100) + '%');

// ---- Biểu đồ mạng nhện ----
// axes: [{label, hint}] ; series: [{name, color, values:[0..1|null], dashed}]
export function radar(axes, series, size = 300) {
  const cx = size / 2, cy = size / 2 + 4, R = size / 2 - 58, n = axes.length;
  const pt = (i, v) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / n; return [cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v]; };
  let s = `<svg viewBox="0 0 ${size} ${size}" width="100%" style="max-width:${size + 40}px" role="img" aria-label="Biểu đồ kỹ năng">`;
  for (const lv of [0.25, 0.5, 0.75, 1]) s += `<polygon points="${axes.map((_, i) => pt(i, lv).join(',')).join(' ')}" fill="none" stroke="${COLORS.grid}" stroke-width="1"/>`;
  axes.forEach((ax, i) => {
    const [x, y] = pt(i, 1), [lx, ly] = pt(i, 1.2);
    s += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${COLORS.grid}"/>`;
    const anchor = Math.abs(lx - cx) < 8 ? 'middle' : lx > cx ? 'start' : 'end';
    s += `<text x="${lx}" y="${ly}" text-anchor="${anchor}" dominant-baseline="middle" font-size="12" fill="${COLORS.mut}">${esc(ax.label)}</text>`;
  });
  s += `<text x="${cx + 3}" y="${cy - R / 2}" font-size="9" fill="${COLORS.mut}">50%</text><text x="${cx + 3}" y="${cy - R}" font-size="9" fill="${COLORS.mut}">100%</text>`;
  for (const se of series) {
    const pts = se.values.map((v, i) => pt(i, v ?? 0));
    s += `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${se.dashed ? 'none' : se.color + '22'}" stroke="${se.color}" stroke-width="2" ${se.dashed ? 'stroke-dasharray="5 4"' : ''} stroke-linejoin="round"/>`;
    pts.forEach((p, i) => { s += `<circle cx="${p[0]}" cy="${p[1]}" r="${se.dashed ? 3 : 4.5}" fill="${se.color}" stroke="#fff" stroke-width="2"/><circle cx="${p[0]}" cy="${p[1]}" r="12" fill="transparent" data-tip="${esc(`${se.name} · ${axes[i].label}: ${se.values[i] == null ? 'chưa có dữ liệu' : p100(se.values[i])}`)}"/>`; });
  }
  s += '</svg>';
  return el(s + legend(series.map(se => [se.color, se.name, se.dashed])));
}

// ---- Đường tiến bộ theo tuần ----
// series: [{name,color,dashed,points:[{x:time,y:0..1,label}]}]
export function lineChart(series, { w = 520, hgt = 220, empty = 'Chưa đủ dữ liệu' } = {}) {
  const all = series.flatMap(s => s.points);
  if (!all.length) return el(`<p class="hint">${esc(empty)}</p>`);
  const L = 40, Rr = 14, T = 12, B = 30, xs = [...new Set(all.map(p => p.x))].sort((a, b) => a - b);
  const X = x => (xs.length === 1 ? (L + w - Rr) / 2 : L + ((xs.indexOf(x)) / (xs.length - 1)) * (w - L - Rr));
  const Y = y => T + (1 - y) * (hgt - T - B);
  let s = `<svg viewBox="0 0 ${w} ${hgt}" width="100%" role="img" aria-label="Biểu đồ tiến bộ">`;
  for (const g of [0, 0.25, 0.5, 0.75, 1]) s += `<line x1="${L}" x2="${w - Rr}" y1="${Y(g)}" y2="${Y(g)}" stroke="${g === 0 ? COLORS.axis : COLORS.grid}"/><text x="${L - 6}" y="${Y(g)}" text-anchor="end" dominant-baseline="middle" font-size="10" fill="${COLORS.mut}">${g * 100}%</text>`;
  const step = Math.ceil(xs.length / 8);
  xs.forEach((x, i) => { if (i % step === 0 || i === xs.length - 1) { const d = new Date(x); s += `<text x="${X(x)}" y="${hgt - 10}" text-anchor="middle" font-size="10" fill="${COLORS.mut}">${d.getDate()}/${d.getMonth() + 1}</text>`; } });
  for (const se of series) {
    if (!se.points.length) continue;
    const pts = se.points.map(p => [X(p.x), Y(p.y)]);
    s += `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${se.color}" stroke-width="2" ${se.dashed ? 'stroke-dasharray="5 4"' : ''} stroke-linejoin="round" stroke-linecap="round"/>`;
    se.points.forEach((p, i) => { s += `<circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="${se.dashed ? 3 : 4.5}" fill="${se.color}" stroke="#fff" stroke-width="2"/><circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="12" fill="transparent" data-tip="${esc(`${se.name} · ${p.label || ''}: ${p100(p.y)}`)}"/>`; });
  }
  s += '</svg>';
  return el(s + (series.length > 1 ? legend(series.map(se => [se.color, se.name, se.dashed])) : ''));
}

// ---- Cột: số học sinh hoạt động mỗi ngày ----
export function barChart(data, { w = 520, hgt = 160, max } = {}) {
  const L = 28, Rr = 6, T = 10, B = 26, n = data.length;
  const M = Math.max(1, max ?? Math.max(...data.map(d => d.v)));
  const bw = (w - L - Rr) / n;
  const Y = v => T + (1 - v / M) * (hgt - T - B);
  let s = `<svg viewBox="0 0 ${w} ${hgt}" width="100%" role="img" aria-label="Số học sinh học mỗi ngày">`;
  const ticks = [0, Math.round(M / 2), M].filter((v, i, a) => a.indexOf(v) === i);
  for (const g of ticks) s += `<line x1="${L}" x2="${w - Rr}" y1="${Y(g)}" y2="${Y(g)}" stroke="${g === 0 ? COLORS.axis : COLORS.grid}"/><text x="${L - 5}" y="${Y(g)}" text-anchor="end" dominant-baseline="middle" font-size="10" fill="${COLORS.mut}">${g}</text>`;
  data.forEach((d, i) => {
    const x = L + i * bw + 2, bh = Y(0) - Y(d.v), wd = Math.max(2, bw - 4);
    if (d.v > 0) s += `<path d="M${x},${Y(0)} v${-Math.max(bh - 4, 0)} q0,-4 4,-4 h${wd - 8} q4,0 4,4 v${Math.max(bh - 4, 0)} z" fill="${COLORS.me}"/>`;
    s += `<rect x="${L + i * bw}" y="${T}" width="${bw}" height="${hgt - T - B}" fill="transparent" data-tip="${esc(d.tip)}"/>`;
    if (i % 2 === (n - 1) % 2) s += `<text x="${x + wd / 2}" y="${hgt - 9}" text-anchor="middle" font-size="10" fill="${COLORS.mut}">${esc(d.label)}</text>`;
  });
  return el(s + '</svg>');
}

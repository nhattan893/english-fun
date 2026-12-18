// Pháo giấy mừng khi em hoàn thành (thư viện canvas-confetti, giấy phép ISC, lưu sẵn trong js/vendor/)
// Thư viện chỉ tải khi cần (lúc máy rảnh sau khi mở trang), không làm chậm lần mở web đầu tiên.
let lib = null;
const load = () => (lib = lib || import('./vendor/confetti.module.js').then(m => m.default).catch(e => { lib = null; throw e; }));
if (typeof window !== 'undefined') (window.requestIdleCallback || (f => setTimeout(f, 3000)))(() => load().catch(() => {}));
export function celebrate(big = true) {
  load().then(confetti => run(confetti, big)).catch(e => console.warn(e));
}
function run(confetti, big) {
  try {
    const o = { disableForReducedMotion: true, zIndex: 50, colors: ['#FFCB2E', '#FF7E5F', '#4F7CFF', '#3CC47C', '#FF7EB6'] };
    confetti({ ...o, particleCount: big ? 120 : 60, spread: 80, origin: { y: 0.65 } });
    if (big) setTimeout(() => { confetti({ ...o, particleCount: 50, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } }); confetti({ ...o, particleCount: 50, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } }); }, 250);
  } catch (e) { console.warn(e); }
}

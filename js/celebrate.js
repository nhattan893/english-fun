// Pháo giấy mừng khi em hoàn thành (thư viện canvas-confetti, giấy phép ISC, lưu sẵn trong js/vendor/)
import confetti from './vendor/confetti.module.js';
export function celebrate(big = true) {
  try {
    const o = { disableForReducedMotion: true, zIndex: 50, colors: ['#FFCB2E', '#FF7E5F', '#4F7CFF', '#3CC47C', '#FF7EB6'] };
    confetti({ ...o, particleCount: big ? 120 : 60, spread: 80, origin: { y: 0.65 } });
    if (big) setTimeout(() => { confetti({ ...o, particleCount: 50, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } }); confetti({ ...o, particleCount: 50, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } }); }, 250);
  } catch (e) { console.warn(e); }
}

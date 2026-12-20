// SAO CỦA HỌC SINH: một chỗ tính chung cho trang "Thành tích của em" và bảng giáo viên (đổi sao).
// Quy tắc (người dùng chốt lại 17/12/2026, thread "Tính sao theo unit thay vì từng phần"):
//  - CHỈ tính sao tổng kết của mỗi unit: đúng số sao hiện trên bản đồ.
//  - 20/12/2026 (thread "Thêm phần đọc và viết cho mỗi unit"): mỗi unit tối đa 5 sao thay vì 3:
//    3 sao nghe-nói (unitScore, như cũ) + 1 sao Đọc + 1 sao Viết (lớp 1-2: + 1 sao Nhận mặt chữ + 1 sao Đọc theo).
//    Một phần đọc/viết được sao khi điểm trung bình các bài trong phần đó (bài chưa làm tính 0) từ 60% trở lên.
//    Các phần nhỏ bên trong unit (từ mới, truyện, nhập vai, dự án...) KHÔNG cộng thêm sao; chỉ hiện để xem chi tiết.
//  - Máy chấm cho sao trước. Câu nào thầy cô đã chấm thì lấy điểm thầy cô (summarize trong backend.js).
//  - Ôn thi: vẫn có cúp 0-3 sao theo điểm cao nhất trên thang 10, nhưng KHÔNG cộng vào tổng sao.
//  - Sao còn lại để đổi quà = tổng sao đạt - tổng sao đã quy đổi (giáo viên nhập số sao đã đổi).
import { GRADES, getUnit } from '../content/units.js';
import { getStory, STORY_ACTS, actsOf, useActsOf, storyItemCount } from '../content/stories.js';
import { getProject } from '../content/projects.js';
import { EXAMS, getExam, EXAM_UNIT_BASE, toTen } from '../content/exams.js';
import { stars } from './scorer.js';
import { rwActsOf, rwPartsOf, rwItemCount, isRWAct } from '../content/readwrite.js';

export const UNIT_MAX = 5;          // số sao tối đa của một unit
export const RW_PASS = 0.6;         // điểm trung bình một phần đọc/viết để được 1 sao

export const ACTS = [
  { key: 'words',  icon: '🔤', name: 'Từ mới',            en: 'Words' },
  { key: 'choose', icon: '👂', name: 'Nghe và chọn hình', en: 'Listen and choose' },
  { key: 'repeat', icon: '🗣️', name: 'Nghe và nhắc lại',  en: 'Listen and repeat' },
  { key: 'answer', icon: '💬', name: 'Trả lời câu hỏi',   en: 'Answer the questions' },
];

export function chooseWords(u) {
  const seen = new Set();
  return u.w.map((w, idx) => ({ w, idx })).filter(x => { const k = x.w[2] || x.w[0]; if (seen.has(k)) return false; seen.add(k); return true; });
}
export function itemsOf(unit, act, grade) {
  if (isRWAct(act)) return rwItemCount(grade, unit.u, act);
  if (STORY_ACTS.some(a => a.key === act) || act.startsWith('use_')) return storyItemCount(getStory(grade, unit.u), act);
  if (act === 'words') return unit.w.length;
  if (act === 'choose') return chooseWords(unit).length;
  if (act === 'repeat') return unit.s.length;
  return unit.q.length;
}
export function actScore(progress, grade, unit, act) {
  const p = progress[`${grade}-${unit.u}`]; const a = p && p[act];
  if (!a) return null;
  const n = itemsOf(unit, act, grade); let sum = 0;
  for (let i = 0; i < n; i++) sum += a.items[i] ?? 0;
  return n ? sum / n : 0;
}
// Điểm unit: lấy con đường tốt hơn giữa "Học theo câu chuyện" (nếu unit có truyện) và "Khởi động"
function pathScore(progress, grade, unit, acts) {
  const s = acts.map(a => actScore(progress, grade, unit, a.key));
  if (s.every(x => x == null)) return null;
  return s.reduce((t, x) => t + (x ?? 0), 0) / acts.length;
}
export function unitScore(progress, grade, unit) {
  const a = pathScore(progress, grade, unit, ACTS);
  const b = getStory(grade, unit.u) ? pathScore(progress, grade, unit, STORY_ACTS) : null;
  return a == null ? b : b == null ? a : Math.max(a, b);
}
// Sao của một unit (0-5): 3 sao nghe-nói + mỗi phần đọc/viết 1 sao. started = em đã làm gì đó trong unit.
export function unitStars(progress, grade, unit) {
  const us = unitScore(progress, grade, unit);
  const base = us == null ? 0 : stars(us);
  const parts = rwPartsOf(grade, unit.u).map(p => {
    const sc = p.acts.map(a => actScore(progress, grade, unit, a.key));
    const done = sc.some(x => x != null);
    const avg = sc.reduce((t, x) => t + (x ?? 0), 0) / p.acts.length;
    return { key: p.key, icon: p.icon, name: p.name, done, score: done ? avg : null, star: done && avg >= RW_PASS ? 1 : 0 };
  });
  const total = base + parts.reduce((t, p) => t + p.star, 0);
  return { total, base, parts, started: us != null || parts.some(p => p.done), max: UNIT_MAX };
}
// Huy chương theo số sao của unit: vàng 5, bạc 3-4, đồng 1-2
export const medalTier = n => (n >= 5 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0);

export const examStars = ten => (ten >= 9 ? 3 : ten >= 7 ? 2 : ten >= 5 ? 1 : 0);

const isUnsure = a => a.teacher_score == null && (a.activity === 'write_free' || (typeof a.teacher_note === 'string' && a.teacher_note.startsWith('🎧')));

// Sổ sao của một học sinh. progress = summarize(attempts); attempts = các lượt làm của em (để biết dự án và bài đang chờ chấm)
export function starBook(progress, attempts = []) {
  const units = [], exams = [];
  let total = 0, fullStar = 0;
  // dự án: lấy sao thầy cô cho (cao nhất), chưa chấm thì đang chờ
  const proj = {};
  for (const a of attempts) {
    if (a.activity !== 'project' && a.activity !== 'project_write') continue;
    const k = `${a.grade}-${a.unit}-${a.activity}`;
    const p = (proj[k] = proj[k] || { stars: null, pending: false });
    if (a.teacher_score != null) p.stars = Math.max(p.stars ?? 0, Math.round(a.teacher_score * 3));
    else p.pending = true;
  }
  for (const key of Object.keys(progress)) {
    const [grade, un] = key.split('-').map(Number);
    if (un > EXAM_UNIT_BASE) {
      const meta = EXAMS.find(e => e.id === un - EXAM_UNIT_BASE); const ex = meta && getExam(grade, meta.id);
      if (!ex) continue;
      for (const [part, act, label] of [['speak', 'exam_speak', 'Thi nói'], ['write', 'exam_write', 'Thi viết']]) {
        const a = progress[key][act]; if (!a || !ex[part]) continue;
        const ten = toTen(ex[part].map((_, i) => a.items[i] ?? 0), ex[part].length);
        const n = examStars(ten);
        exams.push({ grade, id: meta.id, name: meta.name, part, label, ten, stars: n });
      }
      continue;
    }
    const u = getUnit(grade, un); if (!u) continue;
    const st = getStory(grade, un);
    const all = [...ACTS, ...(st ? actsOf(st) : []), ...(st ? useActsOf(st) : []), ...rwActsOf(grade, un)];
    const sections = [];
    for (const a of all) {
      const sc = actScore(progress, grade, u, a.key);
      if (sc == null) continue;
      const n = stars(sc); sections.push({ key: a.key, icon: a.icon, name: a.name, stars: n });
    }
    const pj = getProject(grade, un);
    for (const [act, label] of [['project', 'Dự án nói'], ['project_write', 'Dự án viết']]) {
      const p = proj[`${grade}-${un}-${act}`]; if (!pj || !p) continue;
      sections.push({ key: act, icon: act === 'project' ? '🎨' : '✏️', name: label, stars: p.stars ?? 0, pending: p.stars == null && p.pending });
    }
    if (!sections.length) continue;
    // sao của unit = sao tổng kết trên bản đồ (tối đa 5)
    const ust = unitStars(progress, grade, u);
    const n = ust.total;
    total += n; if (n === UNIT_MAX) fullStar++;
    units.push({ grade, unit: un, title: u.t, pic: (u.w.find(w => w[2]) || ['', '', '📘'])[2], stars: n, possible: UNIT_MAX, medal: medalTier(n), base: ust.base, parts: ust.parts, sections });
  }
  units.sort((a, b) => a.grade - b.grade || a.unit - b.unit);
  exams.sort((a, b) => a.grade - b.grade || a.id - b.id || (a.part === 'speak' ? -1 : 1));
  // bài máy không chắc, đang chờ thầy cô nghe lại (có thể làm đổi sao của unit)
  const pending = attempts.filter(isUnsure).length;
  return { total, units, exams, fullStar, pending, medals: units.filter(u => u.medal >= 2).length };
}

// Mốc huy hiệu theo tổng số sao (mỗi unit tối đa 5 sao; một lớp ~20 unit = 100 sao)
export const MILESTONES = [
  { n: 5,    name: 'Ngôi sao nhỏ',      icon: '⭐', color: '#FFC531' },
  { n: 15,   name: 'Ngôi sao sáng',     icon: '🌟', color: '#FFB020' },
  { n: 25,   name: 'Ngôi sao đồng',     icon: '🥉', color: '#D08A4E' },
  { n: 40,   name: 'Ngôi sao bạc',      icon: '🥈', color: '#9AA7BD' },
  { n: 60,   name: 'Ngôi sao vàng',     icon: '🥇', color: '#F5B400' },
  { n: 80,   name: 'Kim cương',         icon: '💎', color: '#4FC3F7' },
  { n: 100,  name: 'Vua tiếng Anh',     icon: '👑', color: '#B57CFF' },
];

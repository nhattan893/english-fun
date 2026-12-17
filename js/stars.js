// SAO CỦA HỌC SINH: một chỗ tính chung cho trang "Thành tích của em" và bảng giáo viên (đổi sao).
// Quy tắc (người dùng chốt lại 17/12/2026, thread "Tính sao theo unit thay vì từng phần"):
//  - CHỈ tính sao tổng kết của mỗi unit: đúng số sao hiện trên bản đồ (0-3 sao/unit, unitScore).
//    Các phần nhỏ bên trong unit (từ mới, truyện, nhập vai, dự án...) KHÔNG cộng thêm sao; chỉ hiện để xem chi tiết.
//  - Máy chấm cho sao trước. Câu nào thầy cô đã chấm thì lấy điểm thầy cô (summarize trong backend.js).
//  - Ôn thi: vẫn có cúp 0-3 sao theo điểm cao nhất trên thang 10, nhưng KHÔNG cộng vào tổng sao.
//  - Sao còn lại để đổi quà = tổng sao đạt - tổng sao đã quy đổi (giáo viên nhập số sao đã đổi).
import { GRADES, getUnit } from '../content/units.js';
import { getStory, STORY_ACTS, actsOf, useActsOf, storyItemCount } from '../content/stories.js';
import { getProject } from '../content/projects.js';
import { EXAMS, getExam, EXAM_UNIT_BASE, toTen } from '../content/exams.js';
import { stars } from './scorer.js';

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
export const examStars = ten => (ten >= 9 ? 3 : ten >= 7 ? 2 : ten >= 5 ? 1 : 0);

const isUnsure = a => a.teacher_score == null && typeof a.teacher_note === 'string' && a.teacher_note.startsWith('🎧');

// Sổ sao của một học sinh. progress = summarize(attempts); attempts = các lượt làm của em (để biết dự án và bài đang chờ chấm)
export function starBook(progress, attempts = []) {
  const units = [], exams = [];
  let total = 0, threeStar = 0;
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
    const all = [...ACTS, ...(st ? actsOf(st) : []), ...(st ? useActsOf(st) : [])];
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
    // sao của unit = sao tổng kết trên bản đồ (tối đa 3)
    const us = unitScore(progress, grade, u);
    const medal = us == null ? 0 : stars(us);
    total += medal; if (medal === 3) threeStar++;
    units.push({ grade, unit: un, title: u.t, pic: (u.w.find(w => w[2]) || ['', '', '📘'])[2], stars: medal, possible: 3, medal, sections });
  }
  units.sort((a, b) => a.grade - b.grade || a.unit - b.unit);
  exams.sort((a, b) => a.grade - b.grade || a.id - b.id || (a.part === 'speak' ? -1 : 1));
  // bài máy không chắc, đang chờ thầy cô nghe lại (có thể làm đổi sao của unit)
  const pending = attempts.filter(isUnsure).length;
  return { total, units, exams, threeStar, pending, medals: units.filter(u => u.medal >= 2).length };
}

// Mốc huy hiệu theo tổng số sao (mỗi unit tối đa 3 sao; một lớp ~20 unit = 60 sao)
export const MILESTONES = [
  { n: 3,    name: 'Ngôi sao nhỏ',      icon: '⭐', color: '#FFC531' },
  { n: 9,    name: 'Ngôi sao sáng',     icon: '🌟', color: '#FFB020' },
  { n: 15,   name: 'Ngôi sao đồng',     icon: '🥉', color: '#D08A4E' },
  { n: 24,   name: 'Ngôi sao bạc',      icon: '🥈', color: '#9AA7BD' },
  { n: 36,   name: 'Ngôi sao vàng',     icon: '🥇', color: '#F5B400' },
  { n: 48,   name: 'Kim cương',         icon: '💎', color: '#4FC3F7' },
  { n: 60,   name: 'Vua tiếng Anh',     icon: '👑', color: '#B57CFF' },
];

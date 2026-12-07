// ĐỀ ÔN THI lớp 3, 4, 5 (Global Success): mỗi lớp 4 đề, mỗi đề có phần THI NÓI và THI VIẾT.
// Đề được dựng tự động từ nội dung các unit trong content/units.js (từ vựng, câu mẫu, câu hỏi),
// theo cách cố định: mọi học sinh cùng lớp làm cùng một đề, làm lại vẫn là đề đó.
// Giáo viên muốn đổi phạm vi đề thì sửa EXAMS bên dưới; muốn đổi câu thì sửa nội dung unit.
//
// Dạng bài phỏng theo đề kiểm tra tiếng Anh tiểu học thường gặp:
//   THI NÓI : Phần 1 Làm quen · Phần 2 Hỏi đáp theo tranh · Phần 3 Đọc to câu
//   THI VIẾT: Phần 1 Nhìn hình viết từ · Phần 2 Sắp xếp từ thành câu · Phần 3 Đọc và điền từ · Phần 4 Viết câu trả lời
//
// Lưu bài làm: dùng chung bảng attempts, unit = 100 + số đề (101..104),
// activity = 'exam_speak' hoặc 'exam_write'. Không cần sửa cơ sở dữ liệu.

import { GRADES } from './units.js';

export const EXAM_GRADES = [3, 4, 5];
export const EXAMS = [
  { id: 1, name: 'Giữa học kỳ 1', en: 'Mid-term test 1', from: 1, to: 5 },
  { id: 2, name: 'Cuối học kỳ 1', en: 'End-of-term test 1', from: 1, to: 10 },
  { id: 3, name: 'Giữa học kỳ 2', en: 'Mid-term test 2', from: 11, to: 15 },
  { id: 4, name: 'Cuối học kỳ 2', en: 'End-of-term test 2', from: 11, to: 20 },
];
export const EXAM_UNIT_BASE = 100;
export const EXAM_ACTS = { exam_speak: 'Ôn thi nói', exam_write: 'Ôn thi viết' };
export const isExamUnit = u => +u > EXAM_UNIT_BASE;
export const examOfUnit = u => EXAMS.find(e => e.id === +u - EXAM_UNIT_BASE) || null;
export const examLabel = u => { const e = examOfUnit(u); return e ? 'Đề ôn ' + e.name : 'Unit ' + u; };

// Câu hỏi làm quen (Phần 1 thi nói)
const NAME_Q = { q: "What's your name?", vi: 'Bạn tên là gì?', pic: '📛', frame: "My name's ___.", model: "My name's Nam.", ideas: [['my name', 'name is', '/\\bi am\\b/']] };
const AGE_Q = { q: 'How old are you?', vi: 'Bạn bao nhiêu tuổi?', pic: '🎂', frame: "I'm ___ years old.", model: "I'm nine years old.", ideas: [['six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']] };
const HELLO = {
  3: [NAME_Q, { q: 'How are you?', vi: 'Bạn có khỏe không?', pic: '😊', frame: '___, thank you.', model: 'Fine, thank you.', ideas: [['fine', 'good', 'great', 'ok', 'okay', 'well']] }, AGE_Q],
  4: [NAME_Q, { q: 'Where are you from?', vi: 'Bạn đến từ đâu?', pic: '🌏', frame: "I'm from ___.", model: "I'm from Viet Nam.", ideas: [['from', 'viet nam', '/\\b(ha noi|hanoi|da nang|danang|hue|sai gon|ho chi minh)\\b/']] }, AGE_Q],
  5: [NAME_Q, { q: 'Where do you live?', vi: 'Bạn sống ở đâu?', pic: '🏠', frame: 'I live in ___.', model: 'I live in Da Nang.', ideas: [['live', 'city', 'countryside', 'town', 'village', 'street', 'house', 'flat', 'viet nam', '/\\b(ha noi|hanoi|da nang|danang|hue|sai gon|ho chi minh|quang nam)\\b/']] }, { q: "What's your favourite subject?", vi: 'Môn học em thích nhất là gì?', pic: '📚', frame: "It's ___.", model: "It's English.", ideas: [['maths', 'math', 'english', 'vietnamese', 'science', 'music', 'art', 'pe', 'p e', 'it', 'i t', 'history', 'geography']] }],
};

// ---------- tiện ích ----------
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function seededShuffle(a, seed) { const r = rng(seed); a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// chọn m phần tử rải đều trong danh sách
function spread(list, m) {
  if (list.length <= m) return list.slice();
  return Array.from({ length: m }, (_, k) => list[Math.round(k * (list.length - 1) / (m - 1 || 1))]);
}
const words = s => s.trim().split(/\s+/);
const toks = s => normWrite(s).split(' ').filter(Boolean);
// chọn m câu khác nhau: ưu tiên mỗi unit một câu, bỏ câu gần trùng (chỉ khác một từ) với câu đã chọn
function pickDistinct(cands, m, seed, used = []) {
  const out = [], seen = used.map(toks);
  const near = t => seen.some(x => { const a = new Set(x); const same = t.filter(w => a.has(w)).length; return same >= Math.max(t.length, x.length) - 1; });
  const pool = seededShuffle(cands, seed);
  for (const pass of [0, 1]) for (const c of pool) {
    if (out.length >= m) break;
    if (out.includes(c)) continue;
    if (pass === 0 && out.some(o => o.unit === c.unit)) continue;
    const t = toks(c.s); if (near(t)) continue;
    out.push(c); seen.push(t);
  }
  return out.sort((a, b) => a.unit - b.unit);
}
// gợi ý hình cho câu hỏi: phần trong ngoặc của lời gợi ý tiếng Việt, ví dụ "(Mary)", "(con mắt)"
export const cueOf = it => ((it.vi || '').match(/\(([^)]*)\)/) || [])[1] || '';
const isEmojiPic = p => p && !/^[A-Za-z0-9\s.,:-]+$/.test(p) && !/\d/.test(p);
// chuẩn hóa chữ viết để so sánh (không phân biệt hoa thường, dấu câu, khoảng trắng thừa)
export const normWrite = s => (s || '').toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
// gợi ý ô chữ: h _ _ _
export const letterHint = w => w.split(' ').map(x => x[0] + ' _'.repeat(Math.max(0, x.length - 1))).join('   ');

// ---------- dựng đề ----------
const cache = {};
export function getExam(grade, id) {
  const key = grade + '-' + id;
  if (cache[key]) return cache[key];
  const meta = EXAMS.find(e => e.id === +id);
  const g = GRADES.find(x => x.grade === +grade);
  if (!meta || !g || !EXAM_GRADES.includes(+grade)) return null;
  const units = g.units.filter(u => u.u >= meta.from && u.u <= meta.to);
  const seed = grade * 100 + id;
  const final = meta.to - meta.from >= 9;

  // ===== THI NÓI =====
  const speak = [];
  const usedQ = new Set();
  // Phần 1: Làm quen
  for (const q of HELLO[grade].slice(0, 2)) { speak.push({ part: 1, kind: 'answer', ...q, unit: null }); usedQ.add(q.q); }
  // Phần 2: Hỏi đáp theo tranh (rải đều các unit trong phạm vi)
  for (const u of spread(units, final ? 6 : 5)) {
    const qs = u.q.map((q, i) => ({ q, i })).filter(x => !usedQ.has(x.q.q));
    if (!qs.length) continue;
    const pick = qs[(u.u + id) % qs.length].q;
    usedQ.add(pick.q);
    speak.push({ part: 2, kind: 'answer', ...pick, unit: u.u });
  }
  // Phần 3: Đọc to câu (không nghe mẫu trước)
  const answered = speak.map(x => x.model);
  const readable = units.flatMap(u => u.s.filter(s => { const n = words(s).length; return n >= 3 && n <= 9 && !/\d/.test(s); }).map(s => ({ s, unit: u.u })));
  const readPick = pickDistinct(readable, 2, seed + 3, answered);
  for (const x of readPick) speak.push({ part: 3, kind: 'read', text: x.s, unit: x.unit });

  // ===== THI VIẾT =====
  const write = [];
  // Phần 1: Nhìn hình viết từ
  const okWord = w => isEmojiPic(w[2]) && w[0].length >= 3 && words(w[0]).length <= 2 && /^[A-Za-z ]+$/.test(w[0]);
  const wordPool = units.map(u => ({ w: seededShuffle(u.w.filter(okWord), seed + u.u)[0], unit: u.u })).filter(x => x.w);
  const usedWords = new Set();
  for (const x of spread(wordPool, final ? 6 : 5)) { usedWords.add(x.w[0].toLowerCase()); write.push({ part: 1, kind: 'word', answer: x.w[0], vi: x.w[1], pic: x.w[2], unit: x.unit }); }
  // Phần 2: Sắp xếp từ thành câu (câu một mệnh đề, 4 đến 8 từ)
  const orderable = units.flatMap(u => u.s.filter(s => {
    const n = words(s).length; const body = s.replace(/[.?!]$/, '');
    return n >= 4 && n <= 8 && !/[.?!]/.test(body) && !/\d/.test(s);
  }).map(s => ({ s, unit: u.u })));
  const usedSent = new Set(readPick.map(r => r.s));
  for (const x of pickDistinct(orderable, final ? 4 : 3, seed + 7, readPick.map(r => r.s))) {
    usedSent.add(x.s);
    const end = (x.s.match(/[.?!]$/) || [''])[0];
    const toks = words(x.s.replace(/[.?!]$/, ''));
    let mixed = seededShuffle(toks, seed + x.s.length);
    if (mixed.join(' ') === toks.join(' ')) mixed = toks.slice().reverse();
    write.push({ part: 2, kind: 'order', answer: toks.join(' '), tokens: mixed, end, unit: x.unit });
  }
  // Phần 3: Đọc và điền từ (câu mẫu có chứa một từ vựng của unit)
  const STOPW = new Set(['have', 'like', 'play', 'with', 'some', 'your', 'going', 'what', 'this', 'that', 'there', 'they', 'does', 'make', 'take', 'well', 'very', 'from', 'about', 'good', 'hills', 'thanks']);
  const blanks = [];
  for (const u of units) {
    const vocab = [...new Set(u.w.flatMap(w => (/^[A-Za-z]{3,}$/.test(w[0]) ? [w[0]].filter(x => !STOPW.has(x.toLowerCase())) : words(w[0]).filter(x => /^[A-Za-z]{4,}$/.test(x) && !STOPW.has(x.toLowerCase())))))]
      .filter(v => !usedWords.has(v.toLowerCase()));
    const sents = [...new Set([...u.s, ...u.q.map(q => q.model)])].filter(s => !usedSent.has(s) && !/\d/.test(s));
    let n = 0;
    for (const s of sents) {
      const hit = vocab.find(v => new RegExp('\\b' + v + '\\b', 'i').test(s) && !blanks.some(b => b.word.toLowerCase() === v.toLowerCase()));
      if (hit) { blanks.push({ s, word: hit, unit: u.u }); if (++n >= 2) break; }
    }
  }
  const blankPick = pickDistinct(blanks, final ? 5 : 4, seed + 11);
  const bank = seededShuffle(blankPick.map(b => b.word.toLowerCase()), seed + 13);
  for (const b of blankPick) {
    const m = b.s.match(new RegExp('\\b' + b.word + '\\b', 'i'));
    write.push({ part: 3, kind: 'blank', before: b.s.slice(0, m.index), after: b.s.slice(m.index + m[0].length), answer: m[0], bank, unit: b.unit });
  }
  // Phần 4: Viết câu trả lời (chấm theo nội dung và đủ ý như phần nói)
  const wq = [];
  for (const u of spread(units.slice().reverse(), grade === 3 ? 2 : 3)) {
    const qs = u.q.filter(q => !usedQ.has(q.q));
    if (qs.length) { const q = qs[(u.u + id + 1) % qs.length]; usedQ.add(q.q); wq.push({ part: 4, kind: 'write', ...q, unit: u.u }); }
  }
  write.push(...wq.reverse());

  speak.forEach((it, i) => { it.index = i; });
  write.forEach((it, i) => { it.index = i; });
  return (cache[key] = { grade: +grade, id: +id, unit: EXAM_UNIT_BASE + +id, ...meta, speak, write });
}

export const SPEAK_PARTS = { 1: 'Phần 1: Làm quen', 2: 'Phần 2: Hỏi đáp theo tranh', 3: 'Phần 3: Đọc to câu' };
export const WRITE_PARTS = { 1: 'Phần 1: Nhìn hình, viết từ', 2: 'Phần 2: Sắp xếp từ thành câu', 3: 'Phần 3: Đọc và điền từ', 4: 'Phần 4: Viết câu trả lời' };

// Đề bài dạng chữ (lưu kèm bài làm để giáo viên đọc lại)
export function itemPrompt(it) {
  if (it.kind === 'answer' || it.kind === 'write') return it.q;
  if (it.kind === 'read') return it.text;
  if (it.kind === 'word') return `${it.pic} ${it.vi}`;
  if (it.kind === 'order') return it.tokens.join(' / ') + (it.end ? ' / ' + it.end : '');
  if (it.kind === 'blank') return `${it.before}____${it.after}`;
  return '';
}
export function itemAnswer(it) {
  if (it.kind === 'answer' || it.kind === 'write') return it.model;
  if (it.kind === 'read') return it.text;
  if (it.kind === 'order') return it.answer + it.end;
  return it.answer;
}

// Điểm hệ 10 từ điểm từng câu (0..1); câu chưa làm tính 0
export const toTen = (scores, n) => (n ? Math.round(scores.reduce((s, x) => s + (x ?? 0), 0) / n * 20) / 2 : 0);

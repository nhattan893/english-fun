// PHÂN TÍCH dữ liệu học tập cho báo cáo giáo viên.
// Chỉ gồm các hàm tính toán thuần (không đụng giao diện), tính từ bảng "attempts"
// (mỗi lần học sinh làm một mục = một dòng). Không cần ghi thêm dữ liệu riêng:
// thời gian học, số buổi, số lần thử... đều suy ra từ thời điểm của các lượt làm.

import { GRADES } from '../content/units.js';
import { EXAMS, EXAM_GRADES, EXAM_ACTS, isExamUnit, getExam, toTen } from '../content/exams.js';
import { getStory, STORY_ACT_NAMES, USE_ACT_NAMES, storyItemCount, storyItemText } from '../content/stories.js';
import { RW_ACT_NAMES, rwActsOf, rwItemCount, rwItemText } from '../content/readwrite.js';

export const PASS = 0.75;            // điểm từ mức này trở lên = "đạt" một mục
export const LEVELS = {              // mức nắm vững một unit / một kỹ năng
  good: { min: 0.8, name: 'Đã vững', icon: '✓' },
  mid:  { min: 0.5, name: 'Đang hình thành', icon: '~' },
  low:  { min: 0,   name: 'Cần hỗ trợ', icon: '!' },
};
export const ACT_NAMES = { words: 'Từ mới', choose: 'Nghe chọn hình', repeat: 'Nhắc lại câu', answer: 'Trả lời câu hỏi', ...STORY_ACT_NAMES, ...USE_ACT_NAMES, ...RW_ACT_NAMES, ...EXAM_ACTS, project: 'Dự án nói', project_write: 'Dự án viết' };
// Hoạt động chạm chọn (không có ghi âm); dòng tổng kết nhiệm vụ (engine 'task') cũng không có ghi âm
export const CLICK_ACTS = ['choose', 'story', 'task_find', 'read_tf', 'read_match', 'kid_look'];
// Bài viết gõ phím (không có ghi âm): thầy cô xem chữ em viết
export const WRITE_ACTS = ['write_copy', 'write_blank', 'write_order', 'write_free'];
export const isWritten = a => a.activity === 'exam_write' || WRITE_ACTS.includes(a.activity);
export const noAudio = a => CLICK_ACTS.includes(a.activity) || WRITE_ACTS.includes(a.activity) || a.engine === 'task';
// Bài viết về em: thầy cô đọc và chấm (máy chỉ đếm câu)
export const needsReading = a => a.activity === 'write_free' && a.teacher_score == null;
// Bản em nộp cho mỗi câu (cùng em, lớp, unit, hoạt động, số câu): bản em chọn (attempts.chosen), chưa chọn thì bản mới nhất.
// Trả về { ids: Set mã bản nộp, multi: Set mã các lượt thuộc câu em đã nói từ 2 lần trở lên }. Mọi lần nói vẫn giữ để nghiên cứu.
export function submitted(attempts) {
  const groups = new Map();
  for (const a of attempts || []) {
    if (noAudio(a) || /^(project|exam_write)/.test(a.activity) || !a.audio_path) continue;
    const k = [a.student_id, a.grade, a.unit, a.activity, a.item_index].join('|');
    (groups.get(k) || groups.set(k, []).get(k)).push(a);
  }
  const ids = new Set(), multi = new Set();
  for (const g of groups.values()) {
    const pick = g.find(a => a.chosen === true) || g.reduce((x, y) => (String(y.created_at) > String(x.created_at) ? y : x));
    ids.add(pick.id);
    if (g.length > 1) g.forEach(a => multi.add(a.id));
  }
  return { ids, multi };
}
export const SKILLS = [
  { key: 'listen',  name: 'Nghe hiểu', acts: ['choose', 'story', 'task_find'],  hint: 'Nghe và chọn hình đúng, nghe hiểu truyện' },
  { key: 'vocab',   name: 'Từ vựng',   acts: ['words', 'wordctx'],   hint: 'Nói đúng từ mới (cả trong câu)' },
  { key: 'pattern', name: 'Mẫu câu',   acts: ['repeat'],  hint: 'Nghe và nhắc lại câu mẫu' },
  { key: 'speak',   name: 'Nói (trả lời)', acts: ['answer', 'roleplay', 'task_tell', 'use_branch', 'use_gap', 'use_help'], hint: 'Trả lời câu hỏi, nói chuyện với nhân vật, làm nhiệm vụ nói, dùng tiếng Anh trong tình huống' },
  { key: 'read',    name: 'Đọc',       acts: ['read_tf', 'read_match', 'kid_look', 'kid_along'], hint: 'Đọc đoạn văn chọn Đúng/Sai, nối câu với tranh (lớp 1-2: nhận mặt chữ, đọc theo)' },
  { key: 'write',   name: 'Viết',      acts: ['write_copy', 'write_blank', 'write_order', 'write_free'], hint: 'Chép từ, điền từ, sắp xếp câu, viết câu về em' },
  { key: 'indep',   name: 'Tự lực',    acts: [],          hint: 'Tỉ lệ câu trả lời không cần bấm gợi ý' },
];
const SPEAK_ACTS = ['words', 'repeat', 'answer', 'roleplay', 'task_tell', 'wordctx', 'use_branch', 'use_gap', 'use_help', 'kid_along'];
const SESSION_GAP = 15 * 60 * 1000;  // nghỉ quá 15 phút = buổi học mới
const DAY = 86400000;

export const levelOf = x => (x == null ? null : x >= LEVELS.good.min ? 'good' : x >= LEVELS.mid.min ? 'mid' : 'low');
// Lượt nói em đã thử 2 lần mà máy chưa nhận ra (ghi chú '🎧 GV nghe lại'), thầy cô chưa chấm
export const needsTeacher = a => a.teacher_score == null && typeof a.teacher_note === 'string' && a.teacher_note.startsWith('🎧 GV nghe lại');
export const scoreOf = a => a.teacher_score ?? a.auto_score ?? null;   // giáo viên chấm lại thì lấy điểm giáo viên
export const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const mean = xs => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
export function weekStart(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }

// ---------- Nội dung bài ----------
export function chooseWords(u) {
  const seen = new Set();
  return u.w.map((w, idx) => ({ w, idx })).filter(x => { const k = x.w[2] || x.w[0]; if (seen.has(k)) return false; seen.add(k); return true; });
}
export const getUnitC = (g, n) => ((GRADES.find(x => x.grade === +g) || { units: [] }).units.find(u => u.u === +n));
export function itemCount(u, act, grade) {
  if (!u) return 0;
  if (STORY_ACT_NAMES[act] || USE_ACT_NAMES[act]) return storyItemCount(getStory(grade, u.u), act);
  if (RW_ACT_NAMES[act]) return rwItemCount(grade, u.u, act);
  return act === 'words' ? u.w.length : act === 'choose' ? chooseWords(u).length : act === 'repeat' ? u.s.length : u.q.length;
}
// Tổng số mục của unit: nếu unit có truyện, lấy con đường dài hơn (học theo truyện / luyện tập)
export function unitTotal(u, grade) {
  const practice = ['words', 'choose', 'repeat', 'answer'].reduce((s, a) => s + itemCount(u, a), 0);
  const story = u && grade && getStory(grade, u.u) ? Object.keys(STORY_ACT_NAMES).reduce((s, a) => s + itemCount(u, a, grade), 0) : 0;
  const rw = u && grade ? rwActsOf(grade, u.u).reduce((s, a) => s + rwItemCount(grade, u.u, a.key), 0) : 0;   // phần đọc - viết làm thêm
  return Math.max(practice, story) + rw;
}
export function itemText(g, n, act, i, fallback) {
  const u = getUnitC(g, n); if (!u) return fallback || '';
  if (STORY_ACT_NAMES[act] || USE_ACT_NAMES[act]) return storyItemText(getStory(g, n), act, i) || fallback || '';
  if (RW_ACT_NAMES[act]) return rwItemText(g, n, act, i) || fallback || '';
  try {
    if (act === 'words') return u.w[i][0];
    if (act === 'choose') return chooseWords(u)[i].w[0];
    if (act === 'repeat') return u.s[i];
    if (act === 'answer') return u.q[i].q;
  } catch { /* mục đã bị sửa trong nội dung */ }
  return fallback || '';
}
export function itemModel(g, n, act, i) {
  const u = getUnitC(g, n);
  if (act === 'answer' && u && u.q[i]) return u.q[i].model;
  return '';
}

// ---------- Phân tích MỘT học sinh ----------
export function analyzeStudent(attempts, now = Date.now()) {
  const list = attempts.slice().sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  const r = { n: list.length, attempts: list };

  // 1. Mức độ tham gia
  const days = new Set(list.map(a => dayKey(a.created_at)));
  r.daysActive = days.size;
  r.first = list.length ? new Date(list[0].created_at).getTime() : null;
  r.last = list.length ? new Date(list[list.length - 1].created_at).getTime() : null;
  r.daysSince = r.last == null ? null : Math.floor((new Date(dayKey(now)) - new Date(dayKey(r.last))) / DAY);
  const sessions = [];
  for (const a of list) {
    const t = new Date(a.created_at).getTime();
    const s = sessions[sessions.length - 1];
    if (s && t - s.end <= SESSION_GAP) { s.end = t; s.n++; } else sessions.push({ start: t, end: t, n: 1 });
  }
  r.sessions = sessions;
  r.minutes = Math.round(sessions.reduce((s, x) => s + (x.end - x.start) / 60000 + 1, 0));   // +1 phút cho mục cuối của buổi
  r.sessions7 = sessions.filter(s => s.start > now - 7 * DAY).length;
  const weeks = r.first == null ? 0 : Math.max(1, Math.ceil((now - weekStart(r.first)) / (7 * DAY)));
  r.sessionsPerWeek = weeks ? sessions.length / weeks : 0;
  let streak = 0;
  if (r.daysSince != null && r.daysSince <= 1) {
    let k = dayKey(r.last);
    while (days.has(k)) { streak++; k = new Date(Date.parse(k) - DAY).toISOString().slice(0, 10); }
  }
  r.streak = streak;

  // Bài ôn thi tính riêng (không trộn vào mức nắm vững theo unit)
  r.exams = examResults(list);
  // Bài dự án cuối unit cũng tính riêng (giáo viên chấm theo tiêu chí trong thẻ "Dự án")
  const learn = list.filter(a => !isExamUnit(a.unit) && a.activity !== 'project' && a.activity !== 'project_write');

  // 2. Từng mục: các lần thử
  const items = {};
  for (const a of learn) {
    const k = `${a.grade}-${a.unit}-${a.activity}-${a.item_index}`;
    const it = (items[k] = items[k] || { key: k, grade: a.grade, unit: a.unit, act: a.activity, i: a.item_index, prompt: a.prompt, tries: [] });
    it.tries.push(a);
  }
  for (const it of Object.values(items)) {
    const sc = it.tries.map(scoreOf);
    const scored = sc.filter(x => x != null);
    it.best = scored.length ? Math.max(...scored) : null;
    it.firstScore = scored.length ? scored[0] : null;
    it.lastScore = scored.length ? scored[scored.length - 1] : null;
    const p = sc.findIndex(x => x != null && x >= PASS);
    it.passTry = p >= 0 ? p + 1 : null;    // lần thử thứ mấy thì đạt
  }
  r.items = items;
  const itemList = Object.values(items);

  // 3. Unit: mức hoàn thành và nắm vững
  r.units = {};
  for (const it of itemList) {
    const k = `${it.grade}-${it.unit}`;
    const u = (r.units[k] = r.units[k] || { grade: it.grade, unit: it.unit, done: 0, scores: [], acts: new Set() });
    u.done++; u.acts.add(it.act);
    if (it.best != null) u.scores.push(it.best);
  }
  for (const u of Object.values(r.units)) {
    const total = unitTotal(getUnitC(u.grade, u.unit), u.grade) || u.done;
    u.total = total;
    u.completion = Math.min(1, u.done / total);
    u.mastery = mean(u.scores);
    u.level = levelOf(u.mastery);
    u.finished = u.completion >= 0.8;
  }

  // 4. Kỹ năng
  r.skills = {};
  for (const s of SKILLS) if (s.acts.length) r.skills[s.key] = mean(itemList.filter(it => s.acts.includes(it.act) && it.best != null).map(it => it.best));
  const ans = learn.filter(a => a.activity === 'answer');
  r.skills.indep = ans.length ? ans.filter(a => !a.support_level).length / ans.length : null;
  r.supportAvg = mean(ans.map(a => a.support_level || 0));
  r.mastery = mean(itemList.filter(it => it.best != null).map(it => it.best));
  r.scoredItems = itemList.filter(it => it.best != null).length;

  // số lần thử để đạt (chỉ phần nói)
  const sp = itemList.filter(it => SPEAK_ACTS.includes(it.act));
  const passed = sp.filter(it => it.passTry);
  r.triesToPass = mean(passed.map(it => it.passTry));
  r.passRate = sp.length ? passed.length / sp.length : null;
  r.unheard = learn.filter(a => !noAudio(a) && a.auto_score == null && a.teacher_score == null).length;

  // 5. Tiến bộ theo tuần (điểm nói trung bình mỗi tuần)
  const wk = {};
  for (const a of learn) {
    if (!SPEAK_ACTS.includes(a.activity)) continue;
    const s = scoreOf(a); if (s == null) continue;
    const w = weekStart(a.created_at); (wk[w] = wk[w] || []).push(s);
  }
  r.weekly = Object.keys(wk).map(Number).sort((a, b) => a - b).map(w => ({ week: w, score: mean(wk[w]), n: wk[w].length }));

  // lần thử đầu so với lần thử sau cùng của cùng một câu
  r.pairs = sp.filter(it => it.tries.filter(t => scoreOf(t) != null).length >= 2).map(it => {
    const sc = it.tries.filter(t => scoreOf(t) != null);
    return { ...it, firstTry: sc[0], lastTry: sc[sc.length - 1], delta: scoreOf(sc[sc.length - 1]) - scoreOf(sc[0]), n: it.tries.length };
  }).sort((a, b) => b.delta - a.delta);
  r.improve = mean(r.pairs.map(p => p.delta));

  // unit hiện tại = unit làm gần nhất
  r.current = learn.length ? { grade: learn[learn.length - 1].grade, unit: learn[learn.length - 1].unit } : null;
  return r;
}

// ---------- Ôn thi ----------
// Kết quả mỗi đề, mỗi phần (nói / viết): điểm hệ 10 theo điểm tốt nhất từng câu, điểm lần làm đầu, số lần làm.
export function examResults(list) {
  const out = {};
  for (const a of list) {
    if (!isExamUnit(a.unit) || !EXAM_ACTS[a.activity]) continue;
    const k = `${a.grade}-${a.unit}-${a.activity}`;
    const e = (out[k] = out[k] || { grade: a.grade, unit: a.unit, id: a.unit - 100, part: a.activity === 'exam_speak' ? 'speak' : 'write', items: {}, last: null });
    (e.items[a.item_index] = e.items[a.item_index] || []).push(a);
    const t = new Date(a.created_at).getTime(); if (e.last == null || t > e.last) e.last = t;
  }
  for (const e of Object.values(out)) {
    const ex = getExam(e.grade, e.id);
    const n = ex ? ex[e.part].length : Object.keys(e.items).length;
    const best = [], first = [];
    let pending = 0, times = 0;
    for (let i = 0; i < n; i++) {
      const tries = e.items[i] || [];
      const sc = tries.map(scoreOf);
      const scored = sc.filter(x => x != null);
      best.push(scored.length ? Math.max(...scored) : 0);
      first.push(sc.length ? sc[0] ?? 0 : 0);
      if (tries.length && !scored.length) pending++;
      times = Math.max(times, tries.length);
    }
    Object.assign(e, { n, best: toTen(best, n), first: toTen(first, n), done: Object.keys(e.items).length, pending, times });
  }
  return out;
}
export { EXAMS, EXAM_GRADES };

// ---------- Nhóm can thiệp và gợi ý ----------
export const GROUPS = {
  support:  { name: 'Cần kèm thêm', icon: '🆘', desc: 'Nghỉ học lâu, chưa bắt đầu hoặc điểm nắm vững thấp' },
  ontrack:  { name: 'Đúng tiến độ', icon: '👍', desc: 'Học đều, kết quả ổn' },
  advanced: { name: 'Có thể giao bài nâng cao', icon: '🚀', desc: 'Nắm vững tốt và tự trả lời được, không cần gợi ý' },
};
export function classify(r) {
  const why = [];
  if (!r.n) return { group: 'support', why: ['Chưa làm bài nào'] };
  if (r.daysSince > 3) why.push(`Đã nghỉ ${r.daysSince} ngày`);
  if (r.mastery != null && r.mastery < 0.5 && r.scoredItems >= 8) why.push(`Nắm vững thấp (${pct(r.mastery)})`);
  const lowUnits = Object.values(r.units).filter(u => u.level === 'low' && u.scores.length >= 4);
  if (lowUnits.length >= 2) why.push(`${lowUnits.length} unit cần hỗ trợ`);
  if (why.length) return { group: 'support', why };
  if (r.mastery >= 0.85 && (r.skills.indep ?? 0) >= 0.6 && r.scoredItems >= 20) return { group: 'advanced', why: [`Nắm vững ${pct(r.mastery)}`, `Tự lực ${pct(r.skills.indep)}`] };
  return { group: 'ontrack', why: r.mastery != null ? [`Nắm vững ${pct(r.mastery)}`] : [] };
}

export function suggestions(r, cls) {
  const out = [];
  if (!r.n) return ['Liên hệ phụ huynh để kiểm tra em đã vào được web chưa (mã đăng nhập, micro, mạng).'];
  if (r.daysSince > 3) out.push(`Nhắc em quay lại học: lần cuối em học cách đây ${r.daysSince} ngày.`);
  const unitList = Object.values(r.units).filter(u => u.level === 'low' && u.scores.length >= 3).sort((a, b) => a.mastery - b.mastery).slice(0, 2);
  for (const u of unitList) {
    const weak = Object.values(r.items).filter(it => it.grade === u.grade && it.unit === u.unit && it.best != null && it.best < PASS)
      .sort((a, b) => a.best - b.best).slice(0, 2).map(it => `“${itemText(it.grade, it.unit, it.act, it.i, it.prompt)}”`);
    out.push(`Ôn lại Lớp ${u.grade} Unit ${u.unit} (${(getUnitC(u.grade, u.unit) || {}).t || ''})${weak.length ? ', nhất là ' + weak.join(' và ') : ''}.`);
  }
  const sk = SKILLS.filter(s => s.acts.length && r.skills[s.key] != null).sort((a, b) => r.skills[a.key] - r.skills[b.key])[0];
  if (sk && r.skills[sk.key] < 0.7) out.push(`Kỹ năng yếu nhất là ${sk.name} (${pct(r.skills[sk.key])}): cho em luyện thêm hoạt động “${ACT_NAMES[sk.acts[0]]}”.`);
  if (r.skills.indep != null && r.skills.indep < 0.4) out.push('Em hay bấm gợi ý khi trả lời: khuyến khích em thử tự nói trước, rồi mới xem gợi ý.');
  if (r.unheard >= 5) out.push(`Máy không nghe được ${r.unheard} bài nói của em: kiểm tra micro, nhắc em nói to và gần máy hơn, rồi nghe và chấm tay các bài này.`);
  if (r.triesToPass != null && r.triesToPass >= 2.5) out.push(`Em cần trung bình ${r.triesToPass.toFixed(1)} lần thử mới đạt một câu: nên cho em nghe lại câu mẫu chậm (nút 🐢) trước khi nói.`);
  const g = classify(r).group;
  if (g === 'advanced') out.push('Em đã vững: có thể giao unit tiếp theo, hoặc yêu cầu trả lời bằng câu dài hơn câu mẫu.');
  if (!out.length) out.push('Em đang học tốt. Tiếp tục theo lộ trình và khen ngợi để giữ thói quen học đều.');
  return out;
}

// ---------- Phân tích CẢ LỚP ----------
export function analyzeClass(students, attempts, now = Date.now()) {
  const by = {};
  for (const a of attempts) (by[a.student_id] = by[a.student_id] || []).push(a);
  const rows = students.map(s => {
    const r = analyzeStudent(by[s.id] || [], now);
    const c = classify(r);
    return { student: s, r, group: c.group, why: c.why };
  });
  const active = rows.filter(x => x.r.n);
  const cls = {
    rows,
    active7: rows.filter(x => x.r.daysSince != null && x.r.daysSince < 7).length,
    sessionsPerWeek: mean(active.map(x => x.r.sessionsPerWeek)),
    minutes: mean(active.map(x => x.r.minutes)),
    mastery: mean(active.filter(x => x.r.mastery != null).map(x => x.r.mastery)),
    skills: {},
    pending: attempts.filter(a => !noAudio(a) && a.activity !== 'exam_write' && a.activity !== 'project' && a.activity !== 'project_write' && a.teacher_score == null && a.audio_path).length,
    review: attempts.filter(needsTeacher).length,
    reading: attempts.filter(needsReading).length,
    projectsPending: attempts.filter(a => (a.activity === 'project' || a.activity === 'project_write') && a.teacher_score == null).length,
  };
  for (const s of SKILLS) cls.skills[s.key] = mean(active.map(x => x.r.skills[s.key]).filter(v => v != null));

  // Học sinh hoạt động theo ngày (14 ngày gần nhất)
  cls.daily = [];
  for (let d = 13; d >= 0; d--) {
    const k = dayKey(now - d * DAY);
    const ids = new Set(attempts.filter(a => dayKey(a.created_at) === k).map(a => a.student_id));
    cls.daily.push({ day: k, students: ids.size });
  }
  // tiến bộ trung bình cả lớp theo tuần
  const wk = {};
  for (const x of active) for (const w of x.r.weekly) (wk[w.week] = wk[w.week] || []).push(w.score);
  cls.weekly = Object.keys(wk).map(Number).sort((a, b) => a - b).map(w => ({ week: w, score: mean(wk[w]) }));

  // Mục cả lớp hay sai nhất
  const agg = {};
  for (const x of active) for (const it of Object.values(x.r.items)) {
    if (it.best == null) continue;
    const g = (agg[`${it.grade}-${it.unit}-${it.act}-${it.i}`] = agg[`${it.grade}-${it.unit}-${it.act}-${it.i}`] || { grade: it.grade, unit: it.unit, act: it.act, i: it.i, prompt: it.prompt, firsts: [], bests: [], students: [] });
    g.firsts.push(it.firstScore); g.bests.push(it.best); g.students.push(x.student.name);
  }
  cls.hardItems = Object.values(agg).filter(g => g.firsts.length >= Math.min(2, active.length))
    .map(g => ({ ...g, first: mean(g.firsts), best: mean(g.bests), failed: g.bests.filter(b => b < PASS).length, text: itemText(g.grade, g.unit, g.act, g.i, g.prompt), model: itemModel(g.grade, g.unit, g.act, g.i) }))
    .filter(g => g.first < 0.9)
    .sort((a, b) => a.first - b.first || a.best - b.best).slice(0, 12);

  // Unit mức lớp: trung bình nắm vững
  cls.units = {};
  for (const x of active) for (const [k, u] of Object.entries(x.r.units)) if (u.mastery != null) (cls.units[k] = cls.units[k] || []).push(u.mastery);
  for (const k of Object.keys(cls.units)) cls.units[k] = { mastery: mean(cls.units[k]), n: cls.units[k].length };
  return cls;
}

export const pct = x => (x == null || isNaN(x) ? '—' : Math.round(x * 100) + '%');
export const fmtDays = n => (n == null ? 'chưa học' : n === 0 ? 'hôm nay' : n === 1 ? 'hôm qua' : `${n} ngày trước`);
export const fmtMin = m => (m == null ? '—' : m < 60 ? `${Math.round(m)} phút` : `${Math.floor(m / 60)} giờ ${Math.round(m % 60)} phút`);

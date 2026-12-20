// ĐÁP ÁN ĐỂ GIÁO VIÊN SO KHI NGHE LẠI BÀI NÓI (thẻ "Chấm bài nói" trong Bảng giáo viên).
// Từ một lượt làm bài (grade, unit, activity, item_index) suy ra từ nội dung unit:
//   ctx    : em đang làm gì, ai hỏi (tiếng Việt)          who  : { name, pic } nhân vật hỏi em
//   pics   : tranh / hình em nhìn thấy khi nói             models: [{ text, stars, note }] các câu được chấp nhận
//   ideas  : các "ý" (từ khóa) máy tìm trong câu em nói    tip  : ghi chú thêm cho giáo viên
// Dùng được cho cả bài đã nộp từ trước (chỉ cần mã câu), không cần sửa cơ sở dữ liệu.
// Số sao của từng câu mẫu được tính bằng chính bộ chấm (scorer.js), nên luôn khớp với cách máy chấm.
import { GRADES } from '../content/units.js';
import { getStory, gapFacts } from '../content/stories.js';
import { CAST } from '../content/cast.js';
import { getExam, isExamUnit, EXAM_UNIT_BASE } from '../content/exams.js';
import { getRW, rwAnswer, isRWAct } from '../content/readwrite.js';
import { scoreAnswer, ynPolarity, normalize, repeatIdeas, stars } from './scorer.js';

const unitOf = (g, n) => ((GRADES.find(x => x.grade === +g) || { units: [] }).units.find(u => u.u === +n)) || null;
const chooseWords = u => { const seen = new Set(); return u.w.filter(w => { const k = w[2] || w[0]; if (seen.has(k)) return false; seen.add(k); return true; }); };
const article = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
const fillTpl = (str, it, host) => String(str || '').replace(/\{a\}/g, it.a || article(it.en)).replace(/\{host\}/g, host).replace(/\{(\w+)\}/g, (m, k) => (it[k] != null ? it[k] : m));
const NUM_IDEA = [['one', 'two', 'three', '… (một số đếm)']];

// ---------- Câu trả lời ngắn cho câu hỏi Có/Không ----------
const NEG = { is: "isn't", are: "aren't", was: "wasn't", were: "weren't", do: "don't", does: "doesn't", did: "didn't", can: "can't", could: "couldn't",
  will: "won't", would: "wouldn't", have: "haven't", has: "hasn't", should: "shouldn't", must: "mustn't" };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
export function shortAnswers(q) {
  const w = normalize(String(q || '').split(/[?!.]/)[0]).split(' ').filter(Boolean);
  let [aux, subj] = w;
  if (!aux || !subj || !NEG[aux] && aux !== 'am') return null;
  let s = subj;
  if (subj === 'you') { s = 'I'; if (aux === 'are') aux = 'am'; if (aux === 'were') aux = 'was'; }
  else if (subj === 'i') { s = 'you'; if (aux === 'am') aux = 'are'; }
  else if (['he', 'she', 'it', 'we', 'they', 'there'].includes(subj)) s = subj;
  else if (['these', 'those'].includes(subj)) s = 'they';
  else if (['this', 'that', 'the', 'a', 'an', 'my', 'your', 'his', 'her', 'its', 'our', 'their'].includes(subj)) s = ['are', 'were'].includes(aux) ? 'they' : 'it';
  else s = cap(subj);   // tên riêng: "Does Mai like...?" -> "Yes, Mai does."
  const neg = aux === 'am' ? "'m not" : ' ' + NEG[aux];
  const yes = `Yes, ${s} ${aux}.`;
  const no = s === 'I' && aux === 'am' ? "No, I'm not." : `No, ${s}${neg}.`;
  return { yes: yes.replace(/ i /, ' I '), no };
}

// Các câu trả lời được chấp nhận, kèm số sao máy cho (chạy thử qua bộ chấm)
function acceptedAnswers(item) {
  const out = [], seen = new Set();
  const add = (text, note) => {
    if (!text || seen.has(normalize(text))) return;
    seen.add(normalize(text));
    const r = scoreAnswer([text], item);
    const st = stars(r.score);
    if (st >= 2) out.push({ text, stars: st, note: note || (r.short ? 'trả lời ngắn, đúng ý' : '') });
  };
  add(item.model);
  const pol = ynPolarity(item);
  if (pol) {
    const sa = shortAnswers(item.q);
    if (sa) { if (pol !== '-') add(sa.yes); if (pol !== '+') add(sa.no); }
    if (pol !== '-') add('Yes.', 'trả lời ngắn, đúng ý');
    if (pol !== '+') add('No.', 'trả lời ngắn, đúng ý');
  }
  out.sort((a, b) => b.stars - a.stars);
  return { list: out, pol };
}
const polTip = pol => (pol === '+' ? 'Câu hỏi Có/Không, đúng ý là CÓ. Em trả lời ngược ý (No, not...) thì không đạt.'
  : pol === '-' ? 'Câu hỏi Có/Không, đúng ý là KHÔNG. Em trả lời "Yes" thì không đạt.'
  : pol === 'any' ? 'Câu hỏi về ý riêng của em: trả lời Có hay Không đều đúng.' : '');

// Hiện "ý" cho dễ đọc: bỏ ký hiệu của biểu thức chính quy ('/\\bi am\\b/' -> 'i am')
export function readableIdeas(ideas) {
  if (!Array.isArray(ideas)) return [];
  return ideas.map(alts => [...new Set(alts.map(a => {
    if (a instanceof RegExp) a = '/' + a.source + '/';
    if (typeof a !== 'string') return null;
    if (!a.startsWith('/')) return a;
    if (/\\d/.test(a)) return '(số)';
    const t = a.replace(/^\/|\/[a-z]*$/g, '').replace(/\\b/g, '').replace(/[\^$()]/g, '');
    return /[\\[\]{}*+?|]/.test(t) ? null : t;
  }).filter(Boolean))]).filter(l => l.length);
}

const castOf = (st, name) => {
  const c = st && st.cast && st.cast[name];
  return c ? { name, pic: c.pic } : name ? { name, pic: null } : null;
};
const castById = id => (CAST[id] ? { name: CAST[id].name, pic: `art:story/cast/${id}-face` } : null);
const model3 = text => (text ? [{ text, stars: 3, note: '' }] : []);

// ---------- Hàm chính ----------
export function answerKey(a) {
  try { return build(a) || fallback(a); } catch (e) { console.warn('answerKey', e); return fallback(a); }
}
function fallback(a) {
  if (!a || !a.expected || a.expected === 'Hoàn thành nhiệm vụ') return null;
  return { ctx: '', who: null, pics: [], models: model3(a.expected), ideas: [], tip: '' };
}
function build(a) {
  const g = +a.grade, n = +a.unit, i = +a.item_index, act = a.activity;
  if (isExamUnit(n)) return examKey(g, n, i, act);
  if (isRWAct(act)) {   // phần đọc - viết (content/readwrite.js)
    const rw = getRW(g, n); if (!rw) return null;
    const ans = rwAnswer(g, n, act, i);
    if (act === 'read_tf') return { ctx: `Em đọc đoạn văn “${rw.passage.title}” rồi chọn Đúng/Sai. Câu trong đoạn văn: “${rw.passage.tf[i].why}”`, pics: [], models: model3(ans), ideas: [], tip: '', click: true };
    if (act === 'read_match') return { ctx: 'Em đọc câu rồi chạm vào tranh đúng.', pics: rw.match[i] ? [rw.match[i].pic] : [], models: model3(ans), ideas: [], tip: '', click: true };
    if (act === 'kid_look') { const w = u && u.w.find(x => x[0] === ans); return { ctx: 'Em nhìn chữ rồi chạm vào hình đúng.', pics: w && w[2] ? [w[2]] : [], models: model3(ans), ideas: [], tip: '', click: true }; }
    if (act === 'kid_along') return { ctx: 'Em nghe cô đọc rồi đọc to theo chữ trên màn hình.', pics: [], models: model3(ans), ideas: readableIdeas(repeatIdeas(ans)), tip: '' };
    return null;
  }
  const u = unitOf(g, n);
  const st = getStory(g, n);
  if (act === 'words' && u && u.w[i]) {
    const w = u.w[i];
    return { ctx: `Em nghe rồi nói từ mới: “${w[0]}” (${w[1]}).`, pics: w[2] ? [w[2]] : [], models: model3(w[0]), ideas: [[w[0]]], tip: '' };
  }
  if (act === 'choose' && u) { const w = chooseWords(u)[i]; return w ? { ctx: `Em nghe từ rồi chạm vào hình đúng (${w[1]}).`, pics: w[2] ? [w[2]] : [], models: model3(w[0]), ideas: [], tip: '', click: true } : null; }
  if (act === 'repeat' && u && u.s[i]) return { ctx: 'Em nghe câu mẫu rồi nhắc lại.', pics: [], models: model3(u.s[i]), ideas: readableIdeas(repeatIdeas(u.s[i])), tip: '' };
  if (act === 'answer' && u && u.q[i]) {
    const q = u.q[i], acc = acceptedAnswers(q);
    return { ctx: 'Em nghe câu hỏi rồi tự trả lời.' + (q.vi ? ' Gợi ý cho em: ' + q.vi : ''), pics: q.pic ? [q.pic] : [], models: acc.list,
      ideas: readableIdeas(q.ideas), tip: polTip(acc.pol) || 'Câu khác vẫn đạt nếu đủ các ý dưới đây.' };
  }
  if (!st) return null;
  if (act === 'roleplay' && st.talk[i]) {
    const t = st.talk[i], acc = acceptedAnswers({ q: t.say, ideas: t.ideas, model: t.model });
    const pics = [];
    const bp = t.board && (t.board[t.point] || t.board[0]);
    if (bp) pics.push(bp[0]);
    else if (t.photo && t.point != null && st.myPhoto && st.myPhoto[t.point]) pics.push(st.myPhoto[t.point][0]);
    const seen = bp ? bp[1] : '';
    const ctx = t.vi || (seen ? `${t.who} chỉ vào hình “${seen}” và hỏi em.` : `${t.who} hỏi em.`);
    return { ctx: ctx + (st.kid ? ' (Lớp 1-2: em thấy sẵn câu mẫu và nghe máy đọc trước khi nói.)' : ''),
      who: castOf(st, t.who), pics, models: acc.list, ideas: readableIdeas(t.ideas), tip: polTip(acc.pol) || (st.kid ? '' : 'Câu khác vẫn đạt nếu đủ các ý dưới đây.') };
  }
  if (act === 'wordctx' && st.words[i]) {
    const w = st.words[i], p = st.panels[w.panel];
    const who = (p && (p.lines || []).find(l => l[1] === w.s) || [])[0];
    return { ctx: `Từ mới “${w.w}” (${w.vi}) trong câu truyện. Em nghe rồi nhắc lại cả câu.`, who: who ? castOf(st, who) : null,
      pics: p && p.img ? [p.img] : [], models: model3(w.s), ideas: readableIdeas(repeatIdeas(w.s)), tip: '' };
  }
  if (act === 'task_tell') return tellKey(st, a, i);
  if (act === 'story' && st.quiz[i]) { const q = st.quiz[i]; return { ctx: `Câu hỏi về truyện: ${q.vi}. Em chạm chọn hình.`, pics: [q.opts[q.a]], models: model3(a.expected), ideas: [], tip: '', click: true }; }
  if (act === 'task_find' && st.find && st.find.items[i]) { const f = st.find, it = f.items[i]; return { ctx: `${f.who || ''} nói, em chạm vào đúng hình.`, pics: [f.photo[it.a][0]], models: model3(f.photo[it.a][1]), ideas: [], tip: '', click: true }; }
  if (act.startsWith('use_')) return useKey(st, a, i, act);
  return null;
}

// Nhiệm vụ nói: em chọn các hình rồi giới thiệu; mục 0 là "đã làm xong nhiệm vụ", mục 1+ là từng câu nói
function tellKey(st, a, i) {
  const T = st.tell; if (!T || i === 0) return null;
  const items = T.items || T.people || [];
  const vi = ((a.prompt || '').match(/\(([^)]*)\)\s*$/) || [])[1];
  const it = items.find(x => x.vi === vi);
  const host = st.tellHost || (st.talk[0] && st.talk[0].who) || '';
  const ask = (a.prompt || '').replace(/\s*\([^)]*\)\s*$/, '');
  const turns = T.turns || [{ ask: "Who's this?", model: "It's my {en}." }, { ask: 'How old is he?', ideas: 'num' }, { ask: 'How old is she?', ideas: 'num' }];
  const t = it && turns.find(x => fillTpl(x.ask, it, host) === ask);
  let ideas = [];
  if (t && it) ideas = t.ideas === 'num' ? NUM_IDEA : Array.isArray(t.ideas) ? t.ideas.map(l => l.map(x => fillTpl(x, it, host))) : it.ideas || [[it.en.toLowerCase()]];
  const c = it && it.who && CAST[it.who];
  const free = t && t.ideas === 'num';
  return { ctx: `${c ? c.name : host} hỏi em về hình em đã chọn${it ? ': ' + it.vi : ''}.` + (free ? ' Em nói số tuổi thật, số nào cũng đúng.' : ''),
    who: c ? castById(it.who) : castOf(st, host), pics: it && it.pic ? [it.pic] : [],
    models: model3(a.expected), ideas: readableIdeas(ideas), tip: free ? 'Câu mẫu chỉ là ví dụ: em nói tuổi khác vẫn đúng.' : '' };
}

// Dùng tiếng Anh: em tự nói, không có câu mẫu cố định -> câu mẫu là một ví dụ, chấm theo ý
function useKey(st, a, i, act) {
  const U = st.use || {};
  const ex = a.expected ? [{ text: a.expected, stars: 3, note: 'ví dụ' }] : [];
  if (act === 'use_branch' && U.branch) {
    const B = U.branch, age = /how old|bao nhiêu tuổi|tuổi/i.test(a.prompt || '');
    const fam = Object.values(B.people).map(p => p.ideas[0][0]);
    return { ctx: age ? B.age.vi : B.vi, who: castById(B.host), pics: [], models: ex,
      ideas: age ? NUM_IDEA : [fam], tip: 'Em được tự chọn người để nói: bất kỳ người thân nào trong danh sách đều đúng.' };
  }
  if (act === 'use_gap' && U.gap) {
    const G = U.gap, F = gapFacts(G);
    if (i >= F.length && G.check) return { ctx: `${G.check.who} hỏi lại em điều em vừa biết.`, who: { name: G.check.who, pic: G.check.pic },
      pics: [], models: model3(G.check.model), ideas: readableIdeas(G.check.ideas), tip: '' };
    const f = F[i], c = f && G.cards[f.card];
    return { ctx: c ? (f.kind === 'who' ? `Em phải HỎI Mai ô ${f.card + 1} là ai (đáp án: ${c.rel}).` : `Em phải HỎI Mai ${c.rel} bao nhiêu tuổi (đáp án: ${c.age}).`) : 'Em hỏi Mai về bức ảnh.',
      who: castById(G.host), pics: c ? [c.pic] : [], models: f && f.kind === 'age' ? model3(c.he ? 'How old is he?' : 'How old is she?') : model3("Who's this?").concat(ex.filter(x => normalize(x.text) !== normalize("Who's this?"))),
      ideas: [], tip: 'Em đặt câu HỎI (không phải trả lời). Mọi câu hỏi hợp lý đều được: ' + G.asks.join(' / ') };
  }
  if (act === 'use_help' && U.help && U.help.steps[i]) {
    const s = U.help.steps[i];
    return { ctx: `Giúp bé Bin: ${s.goal}. ${s.vi}`, who: s.mum ? { name: 'Mẹ Bin', pic: U.help.mum.face } : { name: 'Bin', pic: U.help.bin.cryFace },
      pics: [], models: model3(s.model), ideas: readableIdeas(s.ideas), tip: 'Không có câu mẫu để nhắc lại: em tự nghĩ câu, đủ ý là đạt.' };
  }
  return null;
}

// Ôn thi nói
function examKey(g, n, i, act) {
  if (act !== 'exam_speak') return null;
  const ex = getExam(g, n - EXAM_UNIT_BASE); const it = ex && ex.speak[i]; if (!it) return null;
  if (it.kind === 'read') return { ctx: 'Phần 3: Đọc to câu (không nghe mẫu trước).', pics: [], models: model3(it.text), ideas: readableIdeas(repeatIdeas(it.text)), tip: '' };
  const acc = acceptedAnswers(it);
  return { ctx: (it.part === 1 ? 'Phần 1: Làm quen.' : `Phần 2: Hỏi đáp theo tranh (Unit ${it.unit}).`) + (it.vi ? ' Gợi ý: ' + it.vi : ''),
    pics: it.pic ? [it.pic] : [], models: acc.list, ideas: readableIdeas(it.ideas), tip: polTip(acc.pol) || 'Câu khác vẫn đạt nếu đủ các ý dưới đây.' };
}


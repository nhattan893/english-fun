import { GRADES } from '../content/units.js';

// Chấm điểm theo NỘI DUNG: câu trả lời có đủ các "ý" cần có hay không.
// Không chấm phát âm. Muốn dùng AI trả phí sau này: viết một hàm mới cùng dạng
// score({transcript, item}) -> {score, found, missing, engine} và đổi ACTIVE_SCORER.

const SMALL = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
const TENS = {30:'thirty',40:'forty',50:'fifty',60:'sixty',70:'seventy',80:'eighty',90:'ninety'};

function numWord(n) {
  n = parseInt(n, 10);
  if (n <= 20) return SMALL[n];
  if (TENS[n]) return TENS[n];
  if (n < 100) { const t = Math.floor(n / 10) * 10; return (TENS[t] || 'twenty') + ' ' + SMALL[n % 10]; }
  return String(n);
}

const CONTRACTIONS = [
  [/\bwon't\b/g, 'will not'], [/\bi'm\b/g, 'i am'], [/\b(it|he|she|that|what|who|where|there|here|name)'s\b/g, '$1 is'],
  [/\b(you|we|they)'re\b/g, '$1 are'], [/\bi'd\b/g, 'i would'], [/\b(\w+)n't\b/g, '$1 not'],
  [/\bcannot\b/g, 'can not'], [/\bcan not\b/g, 'can not'], [/\bwon not\b/g, 'will not'],
  [/\bca not\b/g, 'can not'], [/\blet's\b/g, 'let us'], [/\b(\w+)'ll\b/g, '$1 will'],
];

export function normalize(text) {
  let t = (text || '').toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/(\d{1,2}):00\b/g, (_, h) => numWord(h) + " o'clock")
    .replace(/(\d{1,2}):30\b/g, (_, h) => numWord(h) + ' thirty')
    .replace(/(\d),(\d{3})/g, '$1$2')
    .replace(/o'clock/g, 'oclock')
    .replace(/\bvietnam\b/g, 'viet nam');
  for (const [re, rep] of CONTRACTIONS) t = t.replace(re, rep);
  t = t.replace(/\b\d{1,2}\b/g, d => numWord(d));
  t = t.replace(/[^a-z0-9' ]+/g, ' ').replace(/'/g, '').replace(/\s+/g, ' ').trim();
  return t;
}

function stem(w) {
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 4 && /(ches|shes|xes|sses)$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

// ---------- So khớp gần theo âm ----------
// Trẻ phát âm chưa chuẩn nên máy nhận dạng hay nghe ra từ khác gần giống ("Tran Phu" -> "train for").
// Mỗi cụm được đổi thành "mã âm" (bỏ nguyên âm, gộp phụ âm dễ lẫn: ph=f, th=t, sh=s, c=k/s, v=f, z=s...),
// rồi so độ giống của mã âm. Chỉ dùng cho từ đủ dài (mã âm >= 3 phụ âm) và phải cùng âm đầu,
// để những từ ngắn khác nghĩa (cat / cut / cap) KHÔNG bị tính là đúng. Số đếm luôn phải khớp đúng.
export function phon(text) {
  let s = String(text || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!s) return '';
  s = s.replace(/^(kn|gn|wr)/, m => m[1]).replace(/ph/g, 'f').replace(/gh/g, 'g').replace(/ck/g, 'k').replace(/qu/g, 'kw').replace(/q/g, 'k')
    .replace(/th/g, 't').replace(/sh/g, 's').replace(/ch/g, 'j').replace(/wh/g, 'w').replace(/dg/g, 'j')
    .replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/x/g, 'ks').replace(/z/g, 's').replace(/v/g, 'f');
  const head = /[aeiouy]/.test(s[0]) ? 'a' : s[0];
  let out = head;
  for (const ch of s.slice(1).replace(/[aeiouyhw]/g, '')) if (out[out.length - 1] !== ch) out += ch;
  return out;
}
function lev(a, b) {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
  }
  return d[b.length];
}
// trẻ Việt Nam hay nuốt âm cuối (street -> "stree"): thiếu đúng một phụ âm cuối vẫn coi là rất gần
const phonSim = (a, b) => (!a || !b || a[0] !== b[0] ? 0
  : b.length >= 3 && a.length === b.length + 1 && a.startsWith(b) ? 0.85
  : 1 - lev(a, b) / Math.max(a.length, b.length));

// Từ đồng âm hay gặp khi máy nghe số (chỉ theo một chiều: máy nghe "for" khi câu cần "four")
const HOMO = { for: 'four', fore: 'four', to: 'two', too: 'two', won: 'one', ate: 'eight', tree: 'three', free: 'three', sank: 'thank', tank: 'thank', sing: 'thing',
  // máy hay nghe nhầm từ trẻ nói
  yami: 'yummy', yumi: 'yummy', yummie: 'yummy', yammy: 'yummy', yum: 'yummy' };
const NUM_WORDS = new Set([...SMALL, ...Object.values(TENS), 'hundred', 'thousand', 'first', 'second', 'third', 'fourth', 'fifth']);

// Âm tiết tên riêng tiếng Việt (viết không dấu). Một "ý" mà mọi cách nói đều là tên tiếng Việt
// (Tran Phu, Hoa Binh, Le Loi...) là "ô tự do": máy nhận dạng tiếng Anh gần như không nghe đúng tên tiếng Việt,
// nên em nói tên gì ở chỗ đó cũng được tính, miễn phần tiếng Anh của câu đúng. Việt Nam không thuộc nhóm này.
const VN_SYL = new Set(('an anh ba bac bai ban banh ben bien binh bui cam can chau chi chung cho cuong da dai dang dat dien dinh do doan dong duc dung duong gia giang giong ha hai hang hanh hao hau hien hieu hoa hoai hoan hoang hoi hong hue hung huong huy huynh ke khanh khoa kiem kien ky lai lam lan lat le lien linh loc loi long luan ly mai minh mon my nam nang nga ngan nghia ngo ngoc nguyen nha nhat nhi nhon nhu noi oanh phan phat pho phong phu phuc phuong quan quang quoc quy quynh sai son ta tam tan tau tay thach thai thang thanh thao thi thinh tho thu thuy tien tinh toan trang tran tri trinh trong truc trung tu tuan tuyet uyen van viet vinh vo vu vung vy xuan yen').split(' '));
// các âm tiết trên trùng với từ tiếng Anh thường gặp: một mình chúng không đủ để coi là tên tiếng Việt
const VN_EN = new Set('an ban ben can cho do gia ha hang hue hung kiem lai lam lan lat le long mai may mon my nam sai son ta tan tau tay thi tho thu tu van viet vo'.split(' '));
const VN_NOT = /\bviet ?nam(ese)?\b/;
export function isVnName(alt) {
  if (alt.startsWith('/')) return false;
  const n = normalize(alt);
  if (!n || VN_NOT.test(n)) return false;
  const ws = n.split(' ');
  return ws.every(w => VN_SYL.has(w)) && ws.some(w => !VN_EN.has(w));
}
// Từ vựng của cả chương trình (lớp 1-5). Khi máy nghe ra một từ CÓ trong sách mà khác từ cần nói
// (shirt / short, farm / farmer), đó là em nói từ khác chứ không phải phát âm chưa chuẩn: không khớp gần.
let VOCAB = null;
function vocab() {
  if (VOCAB) return VOCAB;
  VOCAB = new Set();
  for (const g of GRADES) for (const u of g.units || []) for (const w of u.w || []) for (const x of normalize(w[0]).split(' ')) if (x) VOCAB.add(stem(x));
  return VOCAB;
}
const isVnIdea = alts => alts.length > 0 && alts.every(isVnName);

// Tìm một cách nói (alt) trong lời nói. Trả về { credit 0..1, kind: 'exact' | 'near', from, to } hoặc null.
function matchOne(normText, stemWords, alt, vn) {
  if (alt.startsWith('/')) {
    const body = alt.slice(1, alt.lastIndexOf('/') > 0 ? alt.lastIndexOf('/') : undefined);
    try { return new RegExp(body).test(normText) ? { credit: 1, kind: 'exact', from: -1, to: -1 } : null; } catch { return null; }
  }
  const a = normalize(alt).split(' ').filter(Boolean).map(stem);
  if (!a.length) return null;
  // 1) khớp đúng: chuỗi từ liên tiếp; từ >= 3 chữ cái khớp theo tiền tố (rain -> rainy); từ đồng âm của số
  for (let i = 0; i + a.length <= stemWords.length; i++) {
    let ok = true;
    for (let j = 0; j < a.length; j++) {
      const w = stemWords[i + j], x = a[j];
      if (w === x || HOMO[w] === x) continue;
      if (x.length >= 3 && w.startsWith(x)) continue;
      ok = false; break;
    }
    if (ok) return { credit: 1, kind: 'exact', from: i, to: i + a.length };
  }
  // 2) khớp gần theo âm (không áp dụng cho số đếm)
  if (a.some(w => NUM_WORDS.has(w))) return null;
  const key = phon(a.join(''));
  if (key.length < 3) return null;
  const need = vn ? 0.6 : 0.8;
  let best = null;
  for (let len = Math.max(1, a.length - 1); len <= a.length + 1; len++) {
    for (let i = 0; i + len <= stemWords.length; i++) {
      const win = stemWords.slice(i, i + len);
      if (win.some(w => NUM_WORDS.has(w))) continue;
      if (!vn && len === 1 && vocab().has(win[0])) continue;
      const sim = phonSim(key, phon(win.join('')));
      if (sim >= need && (!best || sim > best.sim)) best = { sim, from: i, to: i + len };
    }
  }
  // tên tiếng Việt nghe gần đúng: tính trọn; từ tiếng Anh nghe gần đúng: tính 0,8 (2 sao, để em còn cố nói rõ hơn)
  return best ? { credit: vn ? 1 : 0.8, kind: 'near', from: best.from, to: best.to } : null;
}

// Chấm một lời nói theo các "ý". Trả về { score, found, missing, near, free }
const FILL = new Set(['a', 'an', 'the', 'is', 'am', 'are', 'it', 'its', 'i', 'he', 'she', 'they', 'we', 'you', 'my', 'his', 'her', 'and', 'uh', 'um', 'er', 'oh', 'ah', 'yes', 'no', 'ok', 'okay']);
function scoreOne(tr, ideas) {
  const n = normalize(tr);
  const sw = n.split(' ').filter(Boolean).map(stem);
  const used = new Array(sw.length).fill(false);
  const credit = new Array(ideas.length).fill(0), near = [], free = [], slots = [];
  ideas.forEach((alts, i) => {
    const vn = isVnIdea(alts);
    let m = null;
    for (const a of alts) { const r = matchOne(n, sw, a, vn); if (r && (!m || r.credit > m.credit || (r.kind === 'exact' && m.kind !== 'exact'))) m = r; if (m && m.kind === 'exact') break; }
    if (m) { credit[i] = m.credit; if (m.kind === 'near') near.push(i); for (let k = m.from; k < m.to; k++) if (k >= 0) used[k] = true; }
    else if (vn) slots.push(i);
  });
  // ô tự do (tên tiếng Việt): được tính khi MỌI ý còn lại (phần tiếng Anh, số nhà...) đã đúng và em có nói thêm từ ở chỗ tên.
  // Nhờ vậy nói sai số nhà hay sai phần tiếng Anh thì ô tên không cứu được câu.
  const others = credit.filter((_, i) => !slots.includes(i));
  if (slots.length && others.length && others.every(c => c > 0)) {
    const extra = sw.filter((w, k) => !used[k] && !FILL.has(w) && !NUM_WORDS.has(w)).length;
    if (extra) for (const i of slots) { credit[i] = 1; free.push(i); }
  }
  const found = [], missing = [];
  credit.forEach((c, i) => (c > 0 ? found : missing).push(i));
  const score = ideas.length ? credit.reduce((s, c) => s + c, 0) / ideas.length : 0;
  return { score, found, missing, near, free };
}

// Chấm câu trả lời có các "ý" (ideas). transcripts: các cách máy nghe được; lấy cách gần câu mẫu nhất.
export function scoreIdeas(transcripts, ideas) {
  const list = (Array.isArray(transcripts) ? transcripts : [transcripts]).filter(Boolean);
  let best = { score: 0, found: [], missing: ideas.map((_, i) => i), near: [], free: [], transcript: list[0] || '' };
  for (const tr of list) {
    const r = scoreOne(tr, ideas);
    if (r.score > best.score) best = { ...r, transcript: tr };
  }
  return best;
}

// Chấm câu TRẢ LỜI: như scoreIdeas, nhưng không cho điểm khi
//  - học sinh chỉ đọc lại câu hỏi (lời nói gần như trùng câu hỏi, không thêm từ mới), hoặc
//  - học sinh nói "I don't know" / "no idea".
const NO_IDEA = /\b(do not know|dont know|no idea|not sure)\b/;
export function isParrot(transcript, question) {
  const t = normalize(transcript).split(' ').filter(Boolean).map(stem);
  const q = new Set(normalize(question).split(' ').filter(Boolean).map(stem));
  if (!t.length || !q.size) return false;
  if (t.some(w => !q.has(w))) return false;           // có từ mới => là câu trả lời thật
  // đọc lại gần đúng thứ tự câu hỏi (chuỗi con chung dài nhất >= 80% câu hỏi)
  const qa = normalize(question).split(' ').filter(Boolean).map(stem);
  const L = Array.from({ length: t.length + 1 }, () => new Array(qa.length + 1).fill(0));
  for (let i = 1; i <= t.length; i++) for (let j = 1; j <= qa.length; j++)
    L[i][j] = t[i - 1] === qa[j - 1] ? L[i - 1][j - 1] + 1 : Math.max(L[i - 1][j], L[i][j - 1]);
  return L[t.length][qa.length] / qa.length >= 0.8;
}
export function scoreAnswer(transcripts, item) {
  const list = (Array.isArray(transcripts) ? transcripts : [transcripts]).filter(Boolean);
  // câu mẫu trùng câu nhân vật nói ("Touch your head!" -> "Touch your head."): nói lại là đúng, không tính là đọc lại câu hỏi
  const echoOk = !!item.model && isParrot(item.model, item.q);
  const ok = list.filter(tr => !NO_IDEA.test(normalize(tr)) && (echoOk || !isParrot(tr, item.q)));
  if (!ok.length) return { score: 0, found: [], missing: item.ideas.map((_, i) => i), transcript: list[0] || '', rejected: list.length ? 'parrot' : null };
  const pol = ynPolarity(item);
  if (!pol) return scoreIdeas(ok, item.ideas);
  // Câu hỏi Có/Không: chấm từng cách nghe theo đúng ý (Có hay Không), rồi lấy cách tốt nhất
  let best = null;
  for (const tr of ok) {
    const r = scoreYesNo(tr, item, pol);
    if (!best || r.score > best.score) best = r;
  }
  return best;
}

// ---------- Câu hỏi Có/Không (Is the pasta yummy? / Can she cook? / Do you like...?) ----------
// Giao tiếp: đúng ý là đạt. Với câu hỏi Có/Không, các cách sau đều được tính:
//   "Yes." (trả lời ngắn, đúng ý)                      -> 2 sao (đạt), kèm gợi ý nói cả câu
//   "Yes, it is." (câu trả lời ngắn đầy đủ, đổi chủ ngữ) -> 3 sao
//   "The pasta is yummy." (nói lại ý của câu hỏi)        -> 3 sao (như trước)
// Nhưng trả lời NGƯỢC ý thì không được tính: "No" / "It isn't yummy" khi đúng là "Yes", và ngược lại.
// Câu hỏi hỏi ý riêng của em (Do you like...? ý có cả yes lẫn no) thì Có hay Không đều đúng.
const AUX = 'is am are was were do does did can could will would have has may might shall should must';
const AUX_SET = new Set(AUX.split(' '));
const YN_Q = new RegExp('^(' + AUX.replace(/ /g, '|') + ')\\b');
const YES_RE = /\b(yes|yeah|yep|yup|of course)\b/;
const NEG_RE = /\b(no|not|nope|never)\b/;
const PRON = 'i|you|he|she|it|we|they|there|this|that';
// "yes it is", "no i do not", "yes she can", "yes there is"...
const SHORT_RE = new RegExp('\\b(' + PRON + ') (' + AUX.replace(/ /g, '|') + ')\\b');
const words = t => normalize(t).split(' ').filter(Boolean).map(stem);

// Câu hỏi này cần trả lời Có ('+'), Không ('-'), tùy em ('any'), hay không phải câu hỏi Có/Không (null)
export function ynPolarity(item) {
  const q = normalize(String(item.q || '').split(/[?!.]/)[0]);
  if (!YN_Q.test(q) || /\bor\b/.test(q)) return null;       // "Is the door big or small?" không phải câu Có/Không
  const alts = item.ideas.map(l => l.filter(a => typeof a === 'string' && !a.startsWith('/')).map(normalize));
  const hasYes = alts.some(l => l.some(a => YES_RE.test(a)));
  const hasNeg = alts.some(l => l.some(a => NEG_RE.test(a) || /\bsorry\b/.test(a)));   // lời mời: Sorry, I can't cũng là một cách đáp
  if (hasYes && hasNeg) return 'any';
  if (hasYes) return '+';
  if (hasNeg) return '-';
  if (item.model) {
    const m = normalize(item.model);
    if (YES_RE.test(m)) return '+';
    if (NEG_RE.test(m)) return '-';
  }
  // không có yes/no trong ý: chỉ coi là câu Có/Không khi ý cần nói nằm sẵn trong câu hỏi ("yummy" trong "Is the pasta yummy?")
  return alts.length && alts.every(l => l.some(a => isEcho(a, q))) ? '+' : null;
}
// một cách nói có nằm sẵn trong câu hỏi không (hoặc chỉ là trợ động từ: can, did, was...)
function isEcho(alt, q) {
  const a = words(alt), qs = new Set(words(q));
  return a.length > 0 && a.every(w => qs.has(w) || AUX_SET.has(w));
}
const PRON_SET = new Set(PRON.split('|').concat(['me', 'my', 'your', 'his', 'her', 'our', 'their']));
function isStatement(n, q) {
  const qw = words(String(q || '').split(/[?!.]/)[0]);
  // bỏ trợ động từ đứng đầu câu hỏi; động từ chính phía sau (have, like, ride...) vẫn phải có
  const qs = qw.slice(1).filter(w => !['is', 'am', 'are', 'was', 'were'].includes(w) && !FILL.has(w) && !STOP.has(w) && !PRON_SET.has(w));
  const t = n.split(' ').filter(Boolean).map(stem);
  if (!qs.length || !t.some(w => AUX_SET.has(w) || PRON_SET.has(w) || w === 'the')) return false;
  // chủ ngữ phải đúng người được hỏi: hỏi "you" -> em nói "I/we"; hỏi "she" -> "she"; hỏi "this/that/it/the pasta" -> "it/this/that/the..."
  const subj = qw[1], first = t.find(w => PRON_SET.has(w) || w === 'the');
  const want = subj === 'you' ? ['i', 'we'] : ['he', 'she', 'they', 'we', 'i'].includes(subj) ? [subj] : ['it', 'this', 'that', 'the', 'there', 'they'];
  if (!first || !want.includes(first)) return false;
  // từ chính khớp đúng (cho phép thêm -s, -ed: plant -> planted); "cook" không khớp "cooking"
  return qs.every(w => t.some(x => x === w || x === w + 'ed' || x === w + 'd' || HOMO[x] === w));
}
const AUX_FAM = { is: 'be', am: 'be', are: 'be', was: 'was', were: 'was', do: 'do', does: 'do', did: 'did', can: 'can', could: 'can', may: 'can',
  will: 'will', would: 'would', have: 'have', has: 'have', shall: 'will', should: 'should', might: 'can', must: 'must' };
function shortMatches(n, q) {
  const fam = AUX_FAM[words(String(q || ''))[0]];
  const m = n.match(new RegExp('\\b(' + PRON + ') (' + AUX.replace(/ /g, '|') + ')\\b', 'g')) || [];
  return m.some(x => AUX_FAM[x.split(' ')[1]] === fam || (fam === 'can' && x.endsWith(' can')));
}
function scoreYesNo(tr, item, pol) {
  const base = scoreIdeas([tr], item.ideas);
  const n = normalize(tr);
  const yes = YES_RE.test(n), neg = NEG_RE.test(n);
  // trả lời ngược ý: không tính
  if ((pol === '+' && neg) || (pol === '-' && yes && !neg)) return { ...base, score: 0, found: [], missing: item.ideas.map((_, i) => i), rejected: 'opposite' };
  if (base.score >= 1) return base;
  // em nói thành câu kể, đủ các từ chính của câu hỏi: "She can cook." / "I like the zoo." / "That is not Bill."
  if (isStatement(n, item.q) && (pol === 'any' || (pol === '-') === neg))
    return { ...base, score: 1, found: item.ideas.map((_, i) => i), missing: [] };
  // "Sorry, I can't" không phải là "No" cho câu "Is that Bill?": chữ phủ định phải là "no", hoặc câu ngắn cùng trợ động từ với câu hỏi
  const sNeg = /\b(no|nope)\b/.test(n) || (neg && shortMatches(n, item.q));
  const said = pol === '+' ? yes : pol === '-' ? sNeg : (yes || sNeg);
  if (!said) return base;
  // câu ngắn sai trợ động từ ("Yes, she is." cho câu "Can you swim?") thường là em nói câu của bài khác: không cộng
  if (SHORT_RE.test(n) && !shortMatches(n, item.q)) return base;
  // đã nói đúng Có/Không. Câu ngắn đầy đủ ("Yes, it is.") và mọi ý còn thiếu chỉ là ý có sẵn trong câu hỏi -> trọn điểm
  const q = normalize(String(item.q || '').split(/[?!.]/)[0]);
  const restEcho = base.missing.every(i => item.ideas[i].some(a => typeof a === 'string' && !a.startsWith('/') && (isEcho(a, q) || YES_RE.test(normalize(a)) || NEG_RE.test(normalize(a)))));
  const full = shortMatches(n, item.q) && restEcho;
  const score = Math.max(base.score, full ? 1 : 0.8);
  if (score <= base.score) return base;
  return { ...base, score, found: item.ideas.map((_, i) => i), missing: [], short: !full, full: item.model || null };
}

// Chấm câu nhắc lại: tỉ lệ từ nội dung của câu mẫu xuất hiện trong lời nói
const STOP = new Set(['a','an','the','is','am','are','i','you','he','she','it','we','they','to','of','and','my','your','his','her','do','does','at','in','on','this','that','please','be','with','some','there','not','for','what','s']);
export function scoreRepeat(transcripts, sentence) {
  return scoreIdeas(transcripts, repeatIdeas(sentence));
}
// Các từ chính máy tìm khi chấm câu nhắc lại (bỏ từ nhỏ như a, the, is...)
export function repeatIdeas(sentence) {
  const all = normalize(sentence).split(' ').filter(Boolean);
  // gộp các âm tiết tên tiếng Việt liền nhau thành một ý (Tran Phu -> "tran phu")
  const groups = [];
  for (const w of all) {
    const last = groups[groups.length - 1];
    if (VN_SYL.has(w) && last && last.vn) last.w.push(w);
    else groups.push({ w: [w], vn: VN_SYL.has(w) });
  }
  const phrases = groups.map(g => (g.vn && isVnName(g.w.join(' ')) ? g.w.join(' ') : null) || g.w).flat();
  const target = phrases.filter(w => w && (w.includes(' ') || !STOP.has(w))).map(w => (w.includes(' ') ? w : stem(w)));
  const words = target.length ? target : all.map(stem);
  return [...new Set(words)].map(w => [w]);
}

// Chấm một từ: có nói ra từ đó không
export function scoreWord(transcripts, word) {
  return scoreIdeas(transcripts, [[word, word.replace(/[\s-]+/g, '')]]);
}

// Ghi chú gắn vào lượt nói khi em đã thử 2 lần mà máy chưa nhận ra: thầy cô nghe lại và chấm tay
export const REVIEW_NOTE = '🎧 GV nghe lại';
export const needsReview = (sc, tries) => sc != null && sc < 0.6 && tries >= 2;
export const reviewNote = tries => `${REVIEW_NOTE}: em đã thử ${tries} lần, máy chưa nhận ra`;

// ---------- Máy KHÔNG CHẮC: nghe ra câu gần giống câu mẫu theo âm, nhưng chưa đủ để chấm đạt ----------
// Ví dụ: câu mẫu "It's a kitten", máy nghe "If a king can". Trẻ nói chưa rõ / micro kém nên máy nghe ra từ lạ.
// Khi đó KHÔNG đổi điểm máy (auto_score giữ nguyên, bộ chấm không nới), chỉ đổi cách đối xử với em:
// không báo "chưa đúng", em được khen cố gắng và đi tiếp; bài chuyển sang "🎧 GV nghe lại", điểm cuối là điểm thầy cô chấm.
// Điều kiện chặt (mọi điều kiện đều phải đúng):
//  - máy chấm chưa đạt (< 0,6) và không phải đọc lại câu hỏi / nói "I don't know" / trả lời ngược ý Có-Không;
//  - số từ máy nghe gần bằng câu mẫu (em có nói cả câu, không phải một tiếng);
//  - MỖI từ chính của câu mẫu đều có một chỗ trong lời nói giống theo âm (cùng âm đầu, mã âm giống >= 0,66);
//  - chỗ giống đó không phải là một từ khác CÓ trong sách (kite thay cho kitten = em nói từ khác, không phải máy nghe nhầm);
//  - từ chính ngắn (cat, Mai, lake) phải nghe đúng, không đoán theo âm; câu có số đếm thì số phải nói đúng.
let BOOK = null;
function bookWords() {   // các từ có trong sách (kite, kitten, playing, badminton...), trừ từ nhỏ (a, the, is, can...)
  if (BOOK) return BOOK;
  BOOK = new Set([...vocab()].filter(w => !STOP.has(w) && !FILL.has(w) && !AUX_SET.has(w)));
  return BOOK;
}
const UNSURE_MIN = 0.66;
const EDGE = new Set([...STOP, ...FILL]);
const WH = new Set(['what', 'when', 'where', 'who', 'whose', 'which', 'why', 'how']);
function keyWords(target) {
  const ws = normalize(target).split(' ').filter(Boolean).map(stem);
  return { all: ws, keys: [...new Set(ws.filter(w => !STOP.has(w) && !FILL.has(w) && w.length >= 3))] };
}
function soundsLikeOne(tr, target) {
  const { all, keys } = keyWords(target);
  if (!keys.length || keys.some(w => NUM_WORDS.has(w))) return false;
  const tn = normalize(target), hn = normalize(tr);
  const hw = hn.split(' ').filter(Boolean).map(stem);
  if (!hw.length || hw.length < Math.ceil(all.length / 2) || hw.length > (all.length === 1 ? 3 : Math.floor(all.length * 1.5) + 1)) return false;
  if (hw.some(w => NUM_WORDS.has(w))) return false;
  // Có / Không ngược nhau là em nói ý khác, không phải máy nghe nhầm
  if ((YES_RE.test(tn) && NEG_RE.test(hn)) || (NEG_RE.test(tn) && YES_RE.test(hn))) return false;
  const tset = new Set(all);
  let sum = 0, loose = 0;
  for (const k of keys) {
    const kp = phon(k);
    const short = kp.length < 3;     // từ chính ngắn (cat, Mai, lake): phải nghe đúng, không đoán theo âm
    let best = 0, exact = false;
    for (let len = 1; len <= 3 && !exact; len++) for (let i = 0; i + len <= hw.length; i++) {
      const win = hw.slice(i, i + len);
      if (len === 1 && (win[0] === k || HOMO[win[0]] === k)) { best = 1; exact = true; break; }
      if (short) continue;
      if (EDGE.has(win[0]) || EDGE.has(win[len - 1])) continue;   // từ nhỏ (a, yes, I...) không tính là âm giống, chỉ được nằm giữa: croc-a-dial
      if (win.some(w => tset.has(w) || bookWords().has(w) || WH.has(w) || (VN_SYL.has(w) && !VN_EN.has(w)))) continue;   // chỉ so với âm lạ: không phải từ của câu mẫu, từ khác của sách (kite thay cho kitten), từ để hỏi, tên riêng tiếng Việt
      const wp = phon(win.join(''));
      if (!wp || wp[0] !== kp[0]) continue;
      if (kp[0] === 'a' && wp[1] !== kp[1]) continue;                 // từ bắt đầu bằng nguyên âm: phụ âm đầu tiên cũng phải giống
      best = Math.max(best, 1 - lev(kp, wp) / Math.max(kp.length, wp.length));
    }
    if (best < UNSURE_MIN) return false;
    if (!exact) loose++;
    sum += best;
  }
  // phải có ít nhất một từ chính máy nghe thành từ lạ gần giống: nếu mọi từ chính đều nghe đúng mà vẫn chưa đạt,
  // thì chỗ sai nằm ở ý khác (Hi / Bye, Yes / No...), không phải do máy nghe kém
  return loose > 0 && sum / keys.length >= UNSURE_MIN;
}
// transcripts: các cách máy nghe; targets: câu mẫu (một câu hoặc danh sách câu được chấp nhận); res: kết quả bộ chấm
export function machineUnsure(res, transcripts, targets) {
  if (!res || res.score == null || res.score >= 0.6 || res.rejected) return false;
  const list = (Array.isArray(transcripts) ? transcripts : [transcripts]).filter(Boolean);
  const tg = (Array.isArray(targets) ? targets : [targets]).filter(Boolean);
  if (!list.length || !tg.length || list.some(t => NO_IDEA.test(normalize(t)))) return false;
  return list.some(tr => tg.some(t => soundsLikeOne(tr, t)));
}
export const UNSURE_TAG = 'máy nghe chưa chắc';
export const unsureNote = () => `${REVIEW_NOTE}: ${UNSURE_TAG} (câu máy nghe được gần giống câu mẫu theo âm)`;
// Ghi chú cho thầy cô (hoặc null): máy không chắc, hoặc em đã thử 2 lần mà máy chưa nhận ra
export const reviewFor = (sc, tries, unsure) => (unsure ? unsureNote() : needsReview(sc, tries) ? reviewNote(tries) : null);

// 0..1 -> số sao 0..3
export function stars(score) {
  if (score >= 0.99) return 3;
  if (score >= 0.6) return 2;
  if (score > 0) return 1;
  return 0;
}

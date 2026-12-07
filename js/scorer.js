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

function matchOne(normText, stemWords, alt) {
  if (alt.startsWith('/')) {
    const body = alt.slice(1, alt.lastIndexOf('/') > 0 ? alt.lastIndexOf('/') : undefined);
    try { return new RegExp(body).test(normText); } catch { return false; }
  }
  const a = normalize(alt).split(' ').filter(Boolean).map(stem);
  if (!a.length) return false;
  // tìm chuỗi từ liên tiếp; từ đơn >=3 chữ cái được khớp theo tiền tố (rain -> rainy)
  for (let i = 0; i + a.length <= stemWords.length; i++) {
    let ok = true;
    for (let j = 0; j < a.length; j++) {
      const w = stemWords[i + j], x = a[j];
      if (w === x) continue;
      if (x.length >= 3 && w.startsWith(x)) continue;
      ok = false; break;
    }
    if (ok) return true;
  }
  return false;
}

// Chấm câu trả lời có các "ý" (ideas)
export function scoreIdeas(transcripts, ideas) {
  const list = (Array.isArray(transcripts) ? transcripts : [transcripts]).filter(Boolean);
  let best = { score: 0, found: [], missing: ideas.map((_, i) => i), transcript: list[0] || '' };
  for (const tr of list) {
    const n = normalize(tr);
    const sw = n.split(' ').filter(Boolean).map(stem);
    const found = [], missing = [];
    ideas.forEach((alts, i) => (alts.some(a => matchOne(n, sw, a)) ? found : missing).push(i));
    const score = ideas.length ? found.length / ideas.length : 0;
    if (score > best.score) best = { score, found, missing, transcript: tr };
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
  const ok = list.filter(tr => !NO_IDEA.test(normalize(tr)) && !isParrot(tr, item.q));
  if (!ok.length) return { score: 0, found: [], missing: item.ideas.map((_, i) => i), transcript: list[0] || '', rejected: list.length ? 'parrot' : null };
  return scoreIdeas(ok, item.ideas);
}

// Chấm câu nhắc lại: tỉ lệ từ nội dung của câu mẫu xuất hiện trong lời nói
const STOP = new Set(['a','an','the','is','am','are','i','you','he','she','it','we','they','to','of','and','my','your','his','her','do','does','at','in','on','this','that','please','be','with','some','there','not','for','what','s']);
export function scoreRepeat(transcripts, sentence) {
  const target = normalize(sentence).split(' ').filter(w => w && !STOP.has(w)).map(stem);
  const words = target.length ? target : normalize(sentence).split(' ').map(stem);
  const ideas = [...new Set(words)].map(w => [w]);
  return scoreIdeas(transcripts, ideas);
}

// Chấm một từ: có nói ra từ đó không
export function scoreWord(transcripts, word) {
  return scoreIdeas(transcripts, [[word, word.replace(/[\s-]+/g, '')]]);
}

// 0..1 -> số sao 0..3
export function stars(score) {
  if (score >= 0.99) return 3;
  if (score >= 0.6) return 2;
  if (score > 0) return 1;
  return 0;
}

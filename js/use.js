// DÙNG TIẾNG ANH (bản mẫu Lớp 3 Unit 11, 12/2026): em nói vì CẦN nói, không phải vì được bảo nhắc lại.
//   1. use_branch  Hội thoại rẽ nhánh: em tự chọn điều mình nói, câu chuyện đi tiếp theo đúng điều đó.
//   2. use_gap     Hỏi để biết (lỗ hổng thông tin): em không thấy ảnh, phải hỏi nhân vật mới biết.
//   3. use_help    Giúp nhân vật giải quyết vấn đề: em dùng câu đã học để giúp bạn nhỏ bị lạc.
// Nội dung: st.use trong content/stories.js. Bài làm lưu vào bảng attempts như mọi hoạt động khác (không cần sửa cơ sở dữ liệu).
// Chấm theo NỘI DUNG (đủ ý), không chấm phát âm; nhân vật phản hồi theo ý em nói, không hiện sao sau từng câu.
import { useActsOf, gapFacts, getStory } from '../content/stories.js';
import { CAST } from '../content/cast.js';
import { backend } from './backend.js';
import { say, beep } from './speech.js';
import { scoreIdeas, scoreAnswer, normalize, stars, reviewNote, needsReview } from './scorer.js';
import { h, mount, starsEl, toast } from './ui.js';

let X = null;   // { topbar, micButton, record, progress(), storyCount() } do app.js truyền vào
export function initUse(ctx) { X = ctx; }

const back = (grade, u) => `#/unit/${grade}/${u.u}`;
const wait = ms => new Promise(r => setTimeout(r, ms));
const castPic = id => `art:story/cast/${id}-face`;
const castVoice = id => ({ voice: (CAST[id] || {}).voice || 'teacher', pitch: (CAST[id] || {}).pitch || 1 });
const NUMS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

async function save(row, r) {
  X.record(row);
  try { await backend.saveAttempt(row, r); } catch (e) { console.warn(e); toast('Chưa lưu được, em kiểm tra mạng nhé.'); }
}
const bubble = (side, pic, text, extra) => h('div', { class: 'msg ' + side }, h('span', { class: 'av' }, pic), h('div', { class: 'tx' }, text, extra || null));
const reviewMsg = () => h('p', { class: 'review-msg' }, '🎧 Không sao đâu! Thầy cô sẽ nghe lại bài nói của em.');

// Chọn ý khớp nhất trong nhiều nhóm: cats = { khóa: ideas } -> { key, score, transcript } hoặc null
function bestCat(transcripts, cats) {
  let best = null;
  for (const [key, ideas] of Object.entries(cats)) {
    const r = scoreIdeas(transcripts, ideas);
    if (r.score >= 0.6 && (!best || r.score > best.score)) best = { key, score: r.score, transcript: r.transcript };
  }
  return best;
}
// Số đếm đầu tiên em nói (máy nghe "10" cũng được đổi thành "ten")
function findNumber(transcripts) {
  for (const tr of transcripts) {
    const ws = normalize(tr).split(' ');
    for (const w of ws) { const k = NUMS.indexOf(w); if (k >= 0) return { n: k + 1, word: w, transcript: tr }; }
  }
  return null;
}
const anyMatch = (transcripts, re) => transcripts.find(tr => re.test(normalize(tr))) || null;

// ---------- Một lượt nói dùng chung: gợi ý 3 mức, micro, đếm số lần thử, sau 2 lần chưa được thì có lối đi tiếp ----------
// o: { act, grade, u, index(), prompt(), expected, hints: () => ({ vi, frame, model }), judge(transcripts) -> res,
//      onOk(res), onMiss(res, tries), fallback: () => [nút...] | null, canSpeak() -> true | 'lời nhắc' }
function speakBox(o) {
  let support = 0, tries = 0;
  const out = h('div', { class: 'result' });
  const hintBox = h('div', { class: 'hints' });
  const showHint = lv => {
    support = Math.max(support, lv);
    const t = o.hints();
    hintBox.replaceChildren(...[h('p', {}, '💡 ' + t.vi), lv >= 2 ? h('p', { class: 'frame' }, '✏️ ' + t.frame) : null, lv >= 3 ? h('p', { class: 'model' }, '🔊 ' + t.model) : null].filter(Boolean));
    if (lv >= 3) say(t.model);
  };
  const onDone = async r => {
    if (o.canSpeak) { const c = o.canSpeak(); if (c !== true) { out.replaceChildren(h('p', { class: 'fb s0' }, c)); return; } }
    if (r.silent === true && !r.transcripts.length) { out.replaceChildren(h('p', { class: 'fb s0' }, '🔇 Máy chưa thu được tiếng của em. Em nói to hơn nhé.')); return; }
    const list = r.transcripts || [];
    const res = list.length ? o.judge(list) : { ok: null };   // ok null: máy không nghe được chữ, thầy cô nghe sau
    const sc = res.ok == null ? null : res.ok ? (res.score ?? 1) : (res.partial ?? 0);
    if (res.ok === false && !res.soft) tries++;
    if (!res.nosave) await save({ grade: o.grade, unit: o.u.u, activity: o.act, item_index: res.index ?? o.index(), prompt: o.prompt(), expected: res.expected || o.expected(),
      transcript: res.transcript || list[0] || null, alternatives: list.length ? list : null, engine: r.engine || 'none',
      auto_score: sc, support_level: support, duration_ms: r.durationMs,
      ...(res.ok === false && !res.soft && needsReview(sc, tries) ? { teacher_note: reviewNote(tries) } : {}) }, r);
    out.replaceChildren();
    if (res.ok) { beep(true); return o.onOk(res, list[0]); }
    if (res.ok == null) {   // máy không nghe ra chữ (máy không có nhận dạng giọng nói): bài nói đã lưu, em chạm để đi tiếp
      const fb = o.fallback ? o.fallback() : null;
      out.replaceChildren(h('div', { class: 'fb pending' }, h('p', {}, '📨 Đã lưu bài nói của em, thầy cô sẽ nghe sau. Em chạm để đi tiếp nhé:'), fb ? h('div', { class: 'row center wrap' }, ...fb) : null));
      return;
    }
    if (res.soft) return o.onMiss(res, tries);   // câu em nói có nghĩa nhưng chưa đúng nhiệm vụ: nhân vật đáp lại, không tính là sai
    beep(false);
    const heard = res.transcript || list[0];
    o.onMiss(res, tries);
    const fb = tries >= 2 && o.fallback ? o.fallback() : null;
    out.replaceChildren(h('div', { class: 'fb s0 use-miss' },
      heard ? h('p', { class: 'heard' }, 'Máy nghe được: “' + heard + '”') : null,
      tries === 1 ? h('p', { class: 'tip' }, 'Em bấm “Gợi ý” nếu cần nhé.') : null,
      fb ? reviewMsg() : null, fb ? h('div', { class: 'row center wrap' }, ...fb) : null));
  };
  return h('div', { class: 'use-speak' },
    h('div', { class: 'row hint-row' },
      h('button', { class: 'hint', onclick: () => showHint(1) }, 'Gợi ý 1'),
      h('button', { class: 'hint', onclick: () => showHint(2) }, 'Gợi ý 2'),
      h('button', { class: 'hint', onclick: () => showHint(3) }, 'Gợi ý 3')),
    hintBox, X.micButton(onDone, { model: () => o.hints().model, onModel: () => { support = 3; } }), out);
}

// Chuỗi lời nói của nhân vật: hiện bóng rồi đọc, lần lượt
async function speakLines(addMsg, lines) {
  for (const [pic, text, voice] of lines) { addMsg(bubble('them', pic, text)); await say(text, false, voice); await wait(200); }
}

function intro(grade, u, icon, title, en, text, start) {
  mount(X.topbar(back(grade, u)), h('main', { class: 'center-page' },
    h('div', { class: 'big-emoji' }, icon), h('h2', {}, title), h('p', { class: 'hint' }, en),
    h('p', {}, text),
    h('button', { class: 'big primary', onclick: start }, '▶ Bắt đầu')));
}
const head = (icon, title, n, of) => [h('div', { class: 'act-head' }, `${icon} ${title}`, of ? h('span', { class: 'count' }, `${n}/${of}`) : null),
  h('div', { class: 'bar' }, h('div', { style: `width:${of ? (n / of) * 100 : 0}%` }))];

// =====================================================================================
// 1. HỘI THOẠI RẼ NHÁNH: Ngày hội gia đình
// =====================================================================================
export function renderBranch(grade, u, st) {
  const B = st.use.branch; const hostV = castVoice(B.host), hostPic = castPic(B.host);
  const people = [];          // [{ key, pic, age }]
  let slot = 0, phase = 'who', log = [], photoMode = false;
  const P = B.people;
  const cats = Object.fromEntries(Object.entries(P).map(([k, p]) => [k, p.ideas]));
  const curLine = () => (phase === 'who' ? B.asks[slot] : (P[people[slot].key].he ? 'How old is he?' : 'How old is she?'));
  const fig = (pic, cls = '') => h('div', { class: 'use-fig ' + cls }, pic);
  const stage = () => h('div', { class: 'use-stage fam-day' + (photoMode ? ' photo-mode' : '') },
    h('div', { class: 'use-banner' }, '🎈 FAMILY DAY 🎈'),
    h('div', { class: 'use-row' },
      photoMode ? null : fig(`art:story/use/${B.host}`, 'host'),
      fig(B.me, 'me'),
      ...B.asks.map((_, i) => {
        const p = people[i];
        if (p) return h('div', { class: 'use-fig fam' + (P[p.key].pet ? ' pet' : '') + (i === slot && !photoMode ? ' new' : '') }, p.pic,
          p.age ? h('span', { class: 'age' }, p.age) : null);
        if (photoMode) return null;
        return h('div', { class: 'use-fig slot' + (i === slot ? ' on' : '') }, h('span', { class: 'q' }, '?'));
      })),
    photoMode ? h('div', { class: 'flash' }) : null);
  let msgs = null;
  const addMsg = m => { log.push(m); if (msgs) { msgs.append(m); while (msgs.children.length > 4) msgs.firstChild.remove(); m.scrollIntoView({ block: 'nearest' }); } };

  const draw = (talking = false) => {
    msgs = h('div', { class: 'chat' }, ...log.slice(-3));
    mount(X.topbar(back(grade, u)), h('main', {},
      ...head('🎪', B.title, slot, B.asks.length),
      stage(), msgs,
      talking ? null : h('div', {},
        h('div', { class: 'chat' }, bubble('them now', hostPic, curLine(), h('button', { class: 'mini', onclick: () => say(curLine(), false, hostV) }, '🔊'))),
        speakBox(phase === 'who' ? whoTurn() : ageTurn()))));
  };
  const next = async () => {
    slot++; phase = 'who';
    if (slot >= B.asks.length) return finish();
    draw(); await wait(250); say(curLine(), false, hostV);
  };
  // em nói người đi cùng là ai -> người đó hiện ra; cô Hoa đáp lại theo đúng người đó
  const choose = async (key, heard) => {
    const p = P[key];
    const same = people.filter(x => x.key === key).length;
    people[slot] = { key, pic: p.pics[same % p.pics.length] };
    log.push(bubble('them', hostPic, curLine()), bubble('me', '🙂', heard || `It's my ${key}.`));
    draw(true);
    if (p.pet) {
      await speakLines(addMsg, [[hostPic, B.reply[key], hostV]]);
      await speakLines(addMsg, [[p.pics[0], key === 'cat' ? 'Meow!' : 'Woof woof!', { voice: 'teacher' }]]);
      return next();
    }
    if (p.adult) {
      await speakLines(addMsg, [[hostPic, B.reply.adult, hostV]]);
      if (p.back) await speakLines(addMsg, [[p.pics[0], p.back[1], { voice: p.back[0] }]]);
      return next();
    }
    await speakLines(addMsg, [[hostPic, p.he ? B.reply.he : B.reply.she, hostV]]);
    phase = 'age'; draw();
  };
  const whoTurn = () => ({
    act: 'use_branch', grade, u, index: () => slot, prompt: curLine, expected: () => B.model,
    hints: () => ({ vi: B.vi, frame: B.frame, model: B.model }),
    judge: list => {
      const b = bestCat(list, cats);
      if (b) return { ok: true, key: b.key, score: b.score, transcript: b.transcript, expected: `It's my ${b.key}.` };
      const hi = anyMatch(list, /\b(hello|hi|hey|good morning|good afternoon)\b/);
      return hi ? { ok: false, soft: true, kind: 'hello', partial: 0.5, transcript: hi } : { ok: false };
    },
    onOk: res => choose(res.key, res.transcript),
    onMiss: res => {
      if (res.kind === 'hello') { addMsg(bubble('me', '🙂', res.transcript)); addMsg(bubble('them', hostPic, B.hello)); return say(B.hello, false, hostV); }
      say(B.sorry, false, hostV);
    },
    fallback: () => Object.entries(P).map(([k, p]) => h('button', { class: 'pick-fam', onclick: () => choose(k) }, p.pics[0], h('small', {}, p.vi))),
  });
  const ageTurn = () => ({
    act: 'use_branch', grade, u, index: () => slot, prompt: curLine, expected: () => B.age.model,
    hints: () => ({ vi: B.age.vi, frame: B.age.frame, model: P[people[slot].key].he ? "He's ten." : "She's ten." }),
    judge: list => { const n = findNumber(list); return n ? { ok: true, n: n.n, transcript: n.transcript } : { ok: false }; },
    onOk: res => setAge(res.n, res.transcript),
    onMiss: () => say(B.age.sorry, false, hostV),
    fallback: () => [h('button', { class: 'big primary', onclick: () => setAge(null) }, 'Đi tiếp ➜')],
  });
  const setAge = async (n, heard) => {
    const me = people[slot], p = P[me.key];
    if (n) {
      me.age = n;
      if (p.little && n <= 6) me.pic = p.little;                         // em bé thì hiện hình em bé
      else if (p.little && me.pic === p.little && n > 6) me.pic = p.pics[0];
    }
    log.push(bubble('them', hostPic, curLine()), bubble('me', '🙂', heard || '🎤'));
    draw(true);
    await speakLines(addMsg, [[hostPic, B.age.ok, hostV]]);
    if (p.back) await speakLines(addMsg, [[me.pic, p.back[1], { voice: p.back[0] }]]);
    next();
  };
  const finish = async () => {
    draw(true);
    await speakLines(addMsg, [[hostPic, B.end[0], hostV]]);
    photoMode = true; log = []; draw(true);
    beep(true);
    await speakLines(addMsg, [[hostPic, B.end[1], hostV]]);
    await wait(400);
    await speakLines(addMsg, [[hostPic, B.end[2], hostV]]);
    const names = people.map(p => P[p.key].vi + (p.age ? ` (${p.age})` : '')).join(', ');
    done(grade, u, 'use_branch', h('div', {}, stage(), h('p', { class: 'tip' }, `Ảnh gia đình em ở Ngày hội: em, ${names}. Câu chuyện của mỗi bạn sẽ khác nhau, vì mỗi bạn kể về gia đình mình.`)));
  };
  intro(grade, u, '🎪', B.title, B.en, B.intro, async () => { draw(); await wait(250); say(curLine(), false, hostV); });
}

// =====================================================================================
// 2. HỎI ĐỂ BIẾT (lỗ hổng thông tin): Ảnh bí mật của Mai
// =====================================================================================
export function renderGap(grade, u, st) {
  const G = st.use.gap; const hostV = castVoice(G.host), hostPic = castPic(G.host);
  const F = gapFacts(G);
  const known = G.cards.map(() => ({ who: false, age: false, name: false }));
  let sel = -1, log = [], checking = false;
  const factIdx = (card, kind) => F.findIndex(f => f.card === card && f.kind === kind);
  const nKnown = () => F.filter(f => known[f.card][f.kind]).length;
  const allKnown = () => nKnown() === F.length;
  const fam = Object.fromEntries(['father', 'mother', 'brother', 'sister'].map(k => [k, [[k, ...({ father: ['dad', 'daddy'], mother: ['mom', 'mum', 'mommy', 'mummy'] }[k] || [])]]]));
  let msgs = null;
  const addMsg = m => { log.push(m); if (msgs) { msgs.append(m); while (msgs.children.length > 3) msgs.firstChild.remove(); } };

  const photo = () => h('div', { class: 'photo use-secret' }, h('div', { class: 'photo-in' }, ...G.cards.map((c, i) => {
    const k = known[i];
    return h('button', { class: 'person secret' + (i === sel ? ' on' : '') + (k.who ? ' shown' : ''), onclick: () => { if (checking) return; sel = i; draw(); } },
      h('span', { class: 'face' }, k.who ? c.pic : h('span', { class: 'mystery' }, '?')),
      k.age || c.must ? h('span', { class: 'age' + (k.age ? '' : ' unk') }, k.age ? c.n : '?') : null,
      h('span', { class: 'rel' }, (k.who ? c.rel : `#${i + 1}`) + (k.name ? ' · ' + c.name : '')));
  })));
  const draw = () => {
    msgs = h('div', { class: 'chat' }, ...log.slice(-3));
    const C = G.check;
    mount(X.topbar(back(grade, u)), h('main', {},
      ...head('🕵️', G.title, nKnown(), F.length),
      h('p', { class: 'use-goal' }, checking ? `🎯 Ben chưa biết gia đình Mai. Em biết rồi: em trả lời Ben nhé!` : `🎯 Em hỏi Mai để biết từng người là ai, bao nhiêu tuổi (hỏi thêm tên cũng được). Em đã biết ${nKnown()}/${F.length} điều.`),
      photo(), msgs,
      checking
        ? h('div', {}, h('div', { class: 'chat' }, bubble('them now', C.pic, C.q, h('button', { class: 'mini', onclick: () => say(C.q, false, { voice: C.voice }) }, '🔊'))), speakBox(checkTurn()))
        : h('div', {},
          sel < 0 ? h('div', { class: 'chat' }, bubble('them now', hostPic, G.say.pick, h('button', { class: 'mini', onclick: () => say(G.say.pick, false, hostV) }, '🔊')))
            : h('p', { class: 'use-goal small' }, `👉 Em đang chọn ô #${sel + 1}. Em hỏi Mai đi!`),
          speakBox(askTurn()))));
  };
  const answer = async (heard, text) => {
    log.push(bubble('me', '🙂', heard));
    draw();
    await speakLines(addMsg, [[hostPic, text, hostV]]);
    if (allKnown() && !checking) {
      await speakLines(addMsg, [[hostPic, G.say.done, hostV]]);
      if (G.check) { checking = true; sel = -1; draw(); await wait(200); say(G.check.q, false, { voice: G.check.voice }); }
      else done(grade, u, 'use_gap', photo());
    }
  };
  // Hiểu câu hỏi của em. Máy nghe trẻ nói thường thiếu chữ ("What his name", "how old he"), nên chỉ cần từ khóa:
  //   hỏi chính Mai (your name / how old are you) · ai (who) · tên (name) · mấy tuổi (old / age / how) · đoán "Is it your sister?" · chào
  const ABOUT = /\b(he|she|his|her|this|that|it|father|mother|brother|sister|dad|mum|mom)\b/;
  const judgeAsk = list => {
    const c = sel >= 0 ? G.cards[sel] : null;
    const whoIx = sel >= 0 ? factIdx(sel, 'who') : 0;
    const me = list.find(tr => { const n = normalize(tr); return !ABOUT.test(n) && /\b(your name|how old are you|old are you)\b/.test(n); });
    if (me) return { ok: true, soft: true, kind: /name/.test(normalize(me)) ? 'myName' : 'myAge', score: 0.5, nosave: sel < 0, transcript: me, index: whoIx };
    if (!c) {
      const hi = anyMatch(list, /\b(hello|hi|hey)\b/);
      return hi ? { ok: true, soft: true, nosave: true, kind: 'hello', transcript: hi, index: 0 } : { ok: false, soft: true, nosave: true, kind: 'pick', transcript: list[0], index: 0 };
    }
    const w = anyMatch(list, /\bwho\b/);
    if (w) return { ok: true, kind: 'who', transcript: w, index: whoIx, expected: "Who's this?" };
    const nm = anyMatch(list, /\bname\b/);
    if (nm) return { ok: true, kind: 'name', transcript: nm, index: whoIx, expected: c.he ? "What's his name?" : "What's her name?" };
    const a = anyMatch(list, /\b(how old|old|age)\b|\bhow\b/);
    if (a) return { ok: true, kind: 'age', transcript: a, index: c.must ? factIdx(sel, 'age') : whoIx, expected: c.he ? 'How old is he?' : 'How old is she?' };
    const g = bestCat(list, fam);
    if (g) return { ok: true, kind: 'guess', rel: g.key, transcript: g.transcript, index: whoIx, expected: `Is it your ${c.rel}?` };
    const hi = anyMatch(list, /\b(hello|hi|hey)\b/);
    if (hi) return { ok: true, soft: true, score: 0.5, kind: 'hello', transcript: hi, index: whoIx };
    return { ok: false, index: known[sel].who && c.must ? factIdx(sel, 'age') : whoIx };
  };
  const askTurn = () => ({
    act: 'use_gap', grade, u, index: () => factIdx(Math.max(sel, 0), 'who'), prompt: () => (sel < 0 ? 'Hỏi Mai (chưa chọn ô)' : `Ô ${sel + 1} (${G.cards[sel].rel})`), expected: () => "Who's this?",
    hints: () => {
      const c = G.cards[Math.max(sel, 0)], k = known[Math.max(sel, 0)];
      const model = !k.who ? G.asks[0] : !k.age ? (c.he ? G.asks[1] : G.asks[2]) : !k.name ? (c.he ? G.asks[3] : G.asks[4]) : G.asks[0];
      return { vi: 'Em chạm vào một ô, rồi hỏi Mai bằng tiếng Anh: người đó là ai, bao nhiêu tuổi, tên gì. Em cũng có thể đoán: “Is it your sister?”', frame: "Who's ___? · How old is ___? · What's his / her ___? · Is it your ___?", model };
    },
    judge: judgeAsk,
    onOk: (res, first) => {
      const c = G.cards[sel], k = known[sel];
      if (res.kind === 'myName') return answer(res.transcript, G.say.myName);
      if (res.kind === 'myAge') return answer(res.transcript, G.say.myAge);
      if (res.kind === 'hello') return answer(res.transcript, sel < 0 ? G.say.hello : G.say.hello2);
      if (res.kind === 'who') { k.who = true; return answer(res.transcript || first || '🎤', `It's my ${c.rel}.`); }
      if (res.kind === 'age') { k.age = true; return answer(res.transcript, `${c.he ? 'He' : 'She'}'s ${c.age}.`); }
      if (res.kind === 'name') { k.name = true; return answer(res.transcript, `${c.he ? 'His' : 'Her'} name is ${c.name}.`); }
      if (res.rel === c.rel) { k.who = true; return answer(res.transcript, G.say.yes); }
      return answer(res.transcript, G.say.no);
    },
    onMiss: res => {
      if (res.kind === 'pick') { addMsg(bubble('them', hostPic, G.say.pick)); return say(G.say.pick, false, hostV); }
      say(G.say.sorry, false, hostV);
    },
    fallback: () => sel < 0 ? null : [h('button', { class: 'big primary', onclick: () => {
      const c = G.cards[sel], k = known[sel];
      if (!k.who) { k.who = true; answer(G.asks[0] + ' (câu mẫu)', `It's my ${c.rel}.`); }
      else if (!k.age) { k.age = true; answer((c.he ? G.asks[1] : G.asks[2]) + ' (câu mẫu)', `${c.he ? 'He' : 'She'}'s ${c.age}.`); }
      else draw();
    } }, 'Nghe câu mẫu và đi tiếp ➜')],
  });
  const checkTurn = () => {
    const C = G.check;
    const finish = async heard => {
      log.push(bubble('them', C.pic, C.q), bubble('me', '🙂', heard)); draw();
      await speakLines(addMsg, [[C.pic, C.ok, { voice: C.voice }]]);
      done(grade, u, 'use_gap', h('div', {}, photo(), h('p', { class: 'tip' }, 'Em đã hỏi để biết cả gia đình Mai, rồi kể lại cho Ben.')));
    };
    return {
      act: 'use_gap', grade, u, index: () => F.length, prompt: () => C.q, expected: () => C.model,
      hints: () => ({ vi: 'Ben hỏi anh trai của Mai bao nhiêu tuổi. Em vừa hỏi Mai rồi: nhìn số trên ảnh nhé.', frame: C.frame, model: C.model }),
      judge: list => { const r = scoreAnswer(list, { q: C.q, ideas: C.ideas }); return r.score >= 0.6 ? { ok: true, score: r.score, transcript: r.transcript } : { ok: false, transcript: r.transcript }; },
      onOk: (res, first) => finish(res.transcript || first || '🎤'),
      onMiss: () => say('Sorry?', false, { voice: C.voice }),
      fallback: () => [h('button', { class: 'big primary', onclick: () => finish(C.model + ' (câu mẫu)') }, 'Đi tiếp ➜')],
    };
  };
  intro(grade, u, '🕵️', G.title, G.en, G.intro, async () => { draw(); await wait(250); say(G.say.pick, false, hostV); });
}

// =====================================================================================
// 3. GIÚP NHÂN VẬT GIẢI QUYẾT VẤN ĐỀ: Giúp bé Bin tìm mẹ
// =====================================================================================
export function renderHelp(grade, u, st) {
  const H = st.use.help; const bin = H.bin;
  const binV = { voice: bin.voice, pitch: 1.3 }, mumV = { voice: H.mum.voice, pitch: 1.05 };
  let si = 0, log = [], sel = -1, found = false, msgs = null;
  const S = () => H.steps[si];
  const binFace = () => (found ? bin.face : bin.cryFace);
  const addMsg = m => { log.push(m); if (msgs) { msgs.append(m); while (msgs.children.length > 4) msgs.firstChild.remove(); } };
  const lastLine = () => (S().mum || S().ask ? S().ask : null);

  const scene = () => {
    const s = S();
    if (s.find) return h('div', { class: 'use-crowd' }, ...H.crowd.map((g, i) =>
      h('button', { class: 'group' + (i === sel ? ' on' : '') + (g.tried ? ' tried' : ''), onclick: () => { sel = i; draw(); } },
        h('span', { class: 'm' }, g.mum), h('span', { class: 'k' }, g.kid, h('span', { class: 'age' }, g.age)))));
    return h('div', { class: 'use-stage fam-day help' },
      h('div', { class: 'use-banner' }, '🎈 FAMILY DAY 🎈'),
      h('div', { class: 'use-row' },
        h('div', { class: 'use-fig me' }, 'art:story/use/me'),
        h('div', { class: 'use-fig kid' + (found ? '' : ' cry') }, found ? bin.happy : bin.cry),
        found ? h('div', { class: 'use-fig host' }, H.mum.pic) : null));
  };
  const draw = (talking = false) => {
    msgs = h('div', { class: 'chat' }, ...log.slice(-4));
    const s = S();
    mount(X.topbar(back(grade, u)), h('main', {},
      ...head('🤝', H.title, si, H.steps.length),
      h('p', { class: 'use-goal' }, `🎯 Nhiệm vụ ${si + 1}/${H.steps.length}: ${s.goal}`),
      scene(),
      s.find ? h('button', { class: 'sound', onclick: () => speakLines(addMsg, s.clue.map(t => [binFace(), t, binV])) }, '🔊 Nghe lại lời Bin') : null,
      msgs,
      talking ? null : speakBox(turn())));
  };
  const step = async () => {
    const s = S(); sel = -1;
    draw(true);
    if (si === 0) { await speakLines(addMsg, [['📖', H.narr, { voice: 'teacher' }], [binFace(), s.other, binV]]); }
    if (s.find) await speakLines(addMsg, s.clue.map(t => [binFace(), t, binV]));
    if (s.mum) await speakLines(addMsg, [[H.mum.face, s.ask, mumV]]);
    else if (s.ask) await speakLines(addMsg, [[binFace(), s.ask, binV]]);
    draw();
  };
  const nextStep = async () => {
    if (si + 1 >= H.steps.length) return done(grade, u, 'use_help', h('div', {}, scene(), h('p', { class: 'tip' }, '🎉 ' + H.end)));
    si++; step();
  };
  const reply = async (heard, lines, then) => {
    log.push(bubble('me', '🙂', heard)); draw(true);
    await speakLines(addMsg, lines);
    if (then) return then();
    draw();
  };
  // Câu hỏi tự nhiên ngoài nhiệm vụ: Bin vẫn trả lời (hỏi tên, tuổi, mẹ ở đâu, chị mấy tuổi), không tính là sai
  const freeAnswer = list => {
    const s = S(); if (s.mum) return null;
    const hit = (re, t) => { const tr = anyMatch(list, re); return tr ? { ok: false, soft: true, kind: 'free', reply: t, partial: 0.5, transcript: tr } : null; };
    return hit(/\b(your )?name\b/, H.free.name) || hit(/\b(how old|old are you)\b/, H.free.age)
      || hit(/\b(sister|how old is she)\b/, H.free.sister) || hit(/\b(where|mother|mom|mum)\b/, H.free.mother) || null;
  };
  const turn = () => {
    const s = S();
    return {
      act: 'use_help', grade, u, index: () => si, prompt: () => (lastLine() || 'Giúp Bin: ' + s.goal), expected: () => s.model,
      canSpeak: () => (!s.find || sel >= 0 ? true : '👆 Em chạm vào một cô trước, rồi hỏi Bin nhé.'),
      hints: () => ({ vi: s.vi, frame: s.frame, model: s.model }),
      judge: list => {
        if (s.find) {
          const r = scoreIdeas(list, s.ideas);
          if (r.score >= 0.6) return { ok: true, kind: 'ask', score: r.score, transcript: r.transcript, expected: s.model };
          const w = anyMatch(list, /\bwho\b/);
          if (w) return { ok: false, soft: true, kind: 'who', partial: 0.5, transcript: w };
          const fr = freeAnswer(list);
          if (fr) return fr;
          return { ok: false };
        }
        const r = lastLine() ? scoreAnswer(list, { q: lastLine(), ideas: s.ideas }) : scoreIdeas(list, s.ideas);
        if (r.score >= 0.6) return { ok: true, score: r.score, transcript: r.transcript };
        const fr = freeAnswer(list);
        if (fr) return fr;
        if (s.greet) { const g = anyMatch(list, /\b(hello|hi|hey|are you ok|dont cry|do not cry)\b/); if (g) return { ok: false, soft: true, kind: 'greet', partial: 0.5, transcript: g }; }
        return { ok: false, transcript: r.transcript };
      },
      onOk: (res, first) => {
        const heard = res.transcript || first || '🎤';
        if (s.find) {
          const g = H.crowd[sel];
          if (g.right) { found = true; return reply(heard, [[bin.face, s.ok, binV]], nextStep); }
          g.tried = true;
          return reply(heard, [[binFace(), s.no, binV]]);
        }
        return reply(heard, [[s.mum ? H.mum.face : binFace(), s.ok, s.mum ? mumV : binV]], nextStep);
      },
      onMiss: res => {
        const t = res.kind === 'free' ? res.reply : res.kind === 'greet' ? s.greet : res.kind === 'who' ? s.who : s.mum ? 'Sorry?' : s.other || 'Sorry?';
        if (res.transcript) addMsg(bubble('me', '🙂', res.transcript));
        addMsg(bubble('them', s.mum ? H.mum.face : binFace(), t));
        say(t, false, s.mum ? mumV : binV);
      },
      fallback: () => [h('button', { class: 'big primary', onclick: () => {
        if (s.find) { found = true; sel = H.crowd.findIndex(g => g.right); return reply(s.model + ' (câu mẫu)', [[bin.face, s.ok, binV]], nextStep); }
        reply(s.model + ' (câu mẫu)', [[s.mum ? H.mum.face : binFace(), s.ok, s.mum ? mumV : binV]], nextStep);
      } }, 'Nghe câu mẫu và đi tiếp ➜')],
    };
  };
  intro(grade, u, '🤝', H.title, H.en, H.intro, step);
}

// ---------- Trang unit: phần "Dùng tiếng Anh" ----------
export function useSection(grade, u, st, actScore) {
  const acts = useActsOf(st);
  if (!acts.length) return null;
  return h('section', { class: 'story-path use-path' },
    h('div', { class: 'path-head' }, h('div', { class: 'path-pic' }, '🗣️'),
      h('div', {}, h('b', {}, 'Dùng tiếng Anh'), h('div', { class: 'hint' }, 'Em tự nói điều em muốn, nhân vật hiểu và làm theo'))),
    h('div', { class: 'acts' }, ...acts.map((a, i) => {
      const sc = actScore(grade, u, a.key);
      return h('a', { class: 'act', href: `#/act/${grade}/${u.u}/${a.key}` },
        h('div', { class: 'step' }, i + 1), h('div', { class: 'icon' }, a.icon),
        h('div', {}, h('div', { class: 'name' }, a.name), h('div', { class: 'en' }, a.en)),
        sc != null ? starsEl(stars(sc)) : h('span', { class: 'new' }, 'Bắt đầu'));
    })));
}

// ---------- Kết thúc một hoạt động ----------
function done(grade, u, act, extra) {
  const p = X.progress()[`${grade}-${u.u}`]; const a = p && p[act];
  const acts = useActsOf(getStory(grade, u.u));
  const nextAct = acts[acts.findIndex(x => x.key === act) + 1];
  const n = X.storyCount(grade, u, act);
  let sum = 0; for (let i = 0; i < n; i++) sum += (a && a.items[i]) ?? 0;
  const sc = n ? sum / n : 0;
  mount(X.topbar(back(grade, u)), h('main', { class: 'center-page' },
    h('div', { class: 'big-emoji' }, '🏆'), h('h2', {}, 'Em đã hoàn thành!'), starsEl(stars(sc)), extra || null,
    h('div', { class: 'nav' },
      h('a', { class: 'big', href: `#/act/${grade}/${u.u}/${act}`, onclick: () => setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 0) }, '↻ Làm lại'),
      nextAct ? h('a', { class: 'big primary', href: `#/act/${grade}/${u.u}/${nextAct.key}` }, 'Tiếp: ' + nextAct.name + ' ➜')
        : h('a', { class: 'big primary', href: back(grade, u) }, 'Về bài học ➜'))));
  beep(true);
}

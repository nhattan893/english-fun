// ĐỌC VÀ VIẾT TRONG MỖI UNIT (bản mẫu Lớp 3 Unit 11 và Lớp 1 Unit 2, 12/2026). Nội dung: content/readwrite.js.
//   Lớp 3-5  Đọc: read_tf (đọc đoạn văn, chọn Đúng/Sai), read_match (đọc câu, nối với tranh)
//            Viết: write_copy (chép từ), write_blank (điền từ), write_order (sắp xếp từ), write_free (viết 2-3 câu về em, GV xem)
//   Lớp 1-2  kid_look (nhìn chữ, chọn hình), kid_along (nghe rồi đọc theo, máy chấm như phần nói)
// Bài làm lưu vào bảng attempts như mọi hoạt động khác (không cần sửa cơ sở dữ liệu).
import { getRW, rwActsOf, rwPartsOf, blankText, blankAnswer, orderParts, scoreFree } from '../content/readwrite.js';
import { normWrite } from '../content/exams.js';
import { backend } from './backend.js';
import { say, beep, stopSpeaking } from './speech.js';
import { scoreRepeat, scoreWord, stars, machineUnsure, reviewFor } from './scorer.js';
import { h, mount, starsEl, toast, shuffle } from './ui.js';
import { letterBoxes, withSpaces } from './exam.js';

let X = null;   // { topbar, micButton, record, progress(), itemsOf() } do app.js truyền vào
export function initRW(ctx) { X = ctx; }

const back = (grade, u) => `#/unit/${grade}/${u.u}`;
const sameText = (a, b) => { const x = normWrite(a), y = normWrite(b); return x === y || x.replace(/ /g, '') === y.replace(/ /g, ''); };
async function save(row, audio = null) {
  X.record(row);
  try { return await backend.saveAttempt(row, audio); } catch (e) { console.warn(e); toast('Chưa lưu được, em kiểm tra mạng nhé.'); }
}
const actOf = (grade, u, key) => rwActsOf(grade, u.u).find(a => a.key === key);
function page(grade, u, key, i, n, ...body) {
  const a = actOf(grade, u, key);
  mount(X.topbar(back(grade, u)), h('main', { class: 'rw-page' },
    h('div', { class: 'act-head' }, h('span', { class: 'ah-t' }, a.icon + ' ' + a.name), n ? h('span', { class: 'count' }, `${Math.min(i + 1, n)}/${n}`) : null),
    n ? h('div', { class: 'bar' }, h('div', { style: `width:${(i / n) * 100}%` })) : null,
    ...body));
}
const fb = (ok, msg) => h('div', { class: 'rw-fb ' + (ok ? 'ok' : 'no') }, h('span', { class: 'ico' }, ok ? '🎉' : '🙂'), h('span', {}, msg));
const nav = (prev, next) => h('div', { class: 'nav' }, prev, next);
const inputAttrs = { autocomplete: 'off', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false' };

// ---------- Trang unit: phần "Đọc và viết" ----------
export function rwSection(grade, u, actScore) {
  const parts = rwPartsOf(grade, u.u);
  if (!parts.length) return null;
  const kid = grade <= 2;
  let k = 0;
  return h('section', { class: 'story-path rw-path' },
    h('div', { class: 'path-head' }, h('div', { class: 'path-pic' }, kid ? '👀' : '📚'),
      h('div', {}, h('b', {}, kid ? 'Nhìn chữ và đọc theo' : 'Đọc và viết'),
        h('div', { class: 'hint' }, kid ? 'Em nhận mặt chữ và đọc to theo cô. Mỗi phần được thêm 1 sao.' : 'Em đọc hiểu và tập viết. Phần Đọc thêm 1 sao, phần Viết thêm 1 sao.'))),
    ...parts.map(p => h('div', { class: 'rw-part' },
      h('div', { class: 'rw-part-h' }, p.icon + ' ' + p.name),
      h('div', { class: 'acts' }, ...p.acts.map(a => {
        const sc = actScore(grade, u, a.key);
        return h('a', { class: 'act', href: `#/act/${grade}/${u.u}/${a.key}` },
          h('div', { class: 'step' }, ++k), h('div', { class: 'icon' }, a.icon),
          h('div', {}, h('div', { class: 'name' }, a.name), h('div', { class: 'en' }, a.en)),
          sc != null ? starsEl(stars(sc)) : h('span', { class: 'new' }, 'Bắt đầu'));
      })))));
}

// ---------- Kết thúc một hoạt động ----------
function done(grade, u, key, extra) {
  const p = X.progress()[`${grade}-${u.u}`]; const a = p && p[key];
  const n = X.itemsOf(grade, u, key);
  let sum = 0; for (let i = 0; i < n; i++) sum += (a && a.items[i]) ?? 0;
  const sc = n ? sum / n : 0;
  const acts = rwActsOf(grade, u.u);
  const nextAct = acts[acts.findIndex(x => x.key === key) + 1];
  mount(X.topbar(back(grade, u)), h('main', { class: 'center-page' },
    h('div', { class: 'big-emoji' }, '🏆'), h('h2', {}, 'Em đã hoàn thành!'), starsEl(stars(sc)), extra || null,
    h('div', { class: 'nav' },
      h('a', { class: 'big', href: `#/act/${grade}/${u.u}/${key}`, onclick: () => setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 0) }, '↻ Làm lại'),
      nextAct ? h('a', { class: 'big primary', href: `#/act/${grade}/${u.u}/${nextAct.key}` }, 'Tiếp: ' + nextAct.name + ' ➜')
        : h('a', { class: 'big primary', href: back(grade, u) }, 'Về bài học ➜'))));
  beep(true);
}

export function renderRW(grade, u, key) {
  const rw = getRW(grade, u.u);
  stopSpeaking();
  ({ read_tf: renderTF, read_match: renderMatch, write_copy: renderCopy, write_blank: renderBlank, write_order: renderOrder,
    write_free: renderFree, kid_look: renderLook, kid_along: renderAlong })[key](grade, u, rw);
}

// =================================================================
// ĐỌC: đoạn văn ngắn, chọn Đúng / Sai
// =================================================================
function renderTF(grade, u, rw) {
  const P = rw.passage, items = P.tf;
  let i = 0, listened = false;
  const show = () => {
    const it = items[i];
    let answered = false;
    const lines = P.text.map(t => h('span', { class: 'rd-line' + (answered && t === it.why ? ' hl' : '') }, t + ' '));
    const text = h('p', { class: 'rd-text' }, ...lines);
    const passage = h('div', { class: 'card passage' },
      h('div', { class: 'rd-title' }, '📖 ' + P.title),
      P.pics ? h('div', { class: 'rd-pics' }, ...P.pics.map(p => h('span', { class: 'rd-pic' }, p))) : null,
      text,
      h('button', { class: 'sound small', onclick: () => { listened = true; say(P.text.join(' ')); } }, '🔊 Nghe đoạn văn (nếu em cần)'));
    const out = h('div', {});
    const btn = (val, label) => h('button', { class: 'tf-btn ' + (val ? 't' : 'f'), onclick: async e => {
      if (answered) return;
      answered = true;
      const ok = val === it.a;
      e.currentTarget.classList.add(ok ? 'right' : 'wrong'); beep(ok);
      lines.forEach((el, k) => el.classList.toggle('hl', P.text[k] === it.why));
      out.replaceChildren(fb(ok, ok ? 'Đúng rồi! Câu in đậm trong đoạn văn cho em biết điều đó.' : `Chưa đúng. Câu trả lời là “${it.a ? 'Đúng' : 'Sai'}”. Em đọc câu in đậm trong đoạn văn nhé.`));
      next.disabled = false; next.classList.add('pulse');
      await save({ grade, unit: u.u, activity: 'read_tf', item_index: i, prompt: it.s, expected: it.a ? 'True' : 'False',
        transcript: val ? 'True' : 'False', engine: 'click', auto_score: ok ? 1 : 0, support_level: listened ? 1 : 0 });
    } }, label);
    const next = h('button', { class: 'big primary', disabled: true, onclick: () => { if (i < items.length - 1) { i++; show(); } else done(grade, u, 'read_tf'); } }, i < items.length - 1 ? 'Câu tiếp ➜' : 'Hoàn thành ✓');
    page(grade, u, 'read_tf', i, items.length, passage,
      h('div', { class: 'card tf-q' }, h('p', { class: 'tip' }, 'Em đọc đoạn văn. Câu dưới đây đúng hay sai?'), h('div', { class: 'en' }, it.s),
        h('div', { class: 'tf-row' }, btn(true, '✓ Đúng · True'), btn(false, '✗ Sai · False'))),
      out, nav(i > 0 ? h('button', { class: 'big', onclick: () => { i--; show(); } }, '←') : null, next));
  };
  show();
}

// =================================================================
// ĐỌC: đọc câu, nối với tranh
// =================================================================
function renderMatch(grade, u, rw) {
  const items = rw.match;
  const picOrder = shuffle(items.map((_, k) => k));
  const sentOrder = shuffle(items.map((_, k) => k));
  const placed = new Set(), tried = new Set();
  let sel = null;
  const out = h('div', {});
  const board = h('div', {});
  const draw = () => {
    const pics = h('div', { class: 'mt-pics' }, ...picOrder.map(k => h('button', { class: 'mt-pic' + (placed.has(k) ? ' done' : ''), disabled: placed.has(k), onclick: e => pick(k, e.currentTarget) },
      h('span', { class: 'pic' }, items[k].pic),
      h('span', { class: 'mt-slot' }, placed.has(k) ? items[k].s : '?'))));
    const sents = h('div', { class: 'mt-sents' }, ...sentOrder.filter(k => !placed.has(k)).map(k => h('button', { class: 'mt-sent' + (sel === k ? ' on' : ''), onclick: () => { sel = k; draw(); } }, items[k].s)));
    board.replaceChildren(
      h('p', { class: 'tip' }, sel == null ? 'Chạm vào một câu, rồi chạm vào tranh đúng với câu đó.' : 'Giờ em chạm vào tranh đúng với câu đã chọn.'),
      sents, pics);
  };
  const pick = async (k, el) => {
    if (sel == null) { toast('Em chạm vào một câu trước nhé.'); return; }
    const s = sel, ok = s === k;
    beep(ok);
    if (!tried.has(s)) {
      tried.add(s);
      save({ grade, unit: u.u, activity: 'read_match', item_index: s, prompt: items[s].s, expected: items[s].s, transcript: ok ? items[s].s : '(tranh khác)', engine: 'click', auto_score: ok ? 1 : 0, support_level: 0 });
    }
    if (!ok) { el.classList.add('wrong'); setTimeout(() => el.classList.remove('wrong'), 400); out.replaceChildren(fb(false, 'Chưa đúng. Em đọc lại câu và nhìn kỹ tranh nhé.')); return; }
    placed.add(k); sel = null;
    out.replaceChildren(fb(true, 'Đúng rồi!'));
    draw();
    if (placed.size === items.length) setTimeout(() => done(grade, u, 'read_match'), 900);
  };
  draw();
  page(grade, u, 'read_match', 0, 0, board, out);
}

// =================================================================
// VIẾT: chép từ (có gợi ý chữ cái đầu)
// =================================================================
function renderCopy(grade, u, rw) {
  const items = rw.copy;
  const ans = items.map(() => '');
  let i = 0;
  const show = () => {
    const it = items[i];
    let checked = false;
    const out = h('div', {});
    const check = async () => {
      const typed = withSpaces(it.w, ans[i]);
      const ok = sameText(typed, it.w);
      beep(ok);
      out.replaceChildren(fb(ok, ok ? 'Đúng rồi! Em viết rất đẹp.' : 'Chưa đúng. Em nhìn kỹ từng chữ cái rồi sửa lại nhé.'));
      if (ok) { next.disabled = false; next.classList.add('pulse'); say(it.w); }
      if (!checked) { checked = true; await save({ grade, unit: u.u, activity: 'write_copy', item_index: i, prompt: it.w, expected: it.w, transcript: typed || null, engine: 'typed', auto_score: ok ? 1 : 0, support_level: 0 }); }
      else if (ok) next.disabled = false;
    };
    const next = h('button', { class: 'big primary', disabled: true, onclick: () => { if (i < items.length - 1) { i++; show(); } else done(grade, u, 'write_copy'); } }, i < items.length - 1 ? 'Từ tiếp ➜' : 'Hoàn thành ✓');
    const skip = h('button', { class: 'small', onclick: () => { next.disabled = false; next.click(); } }, 'Bỏ qua');
    page(grade, u, 'write_copy', i, items.length,
      h('div', { class: 'card word' }, h('div', { class: 'pic' }, it.pic), h('div', { class: 'en copy-model' }, it.w), h('div', { class: 'vi' }, it.vi),
        h('button', { class: 'sound small', onclick: () => say(it.w) }, '🔊 Nghe'),
        letterBoxes({ answer: it.w }, ans[i], v => { ans[i] = v; }),
        h('p', { class: 'tip' }, 'Em nhìn từ ở trên rồi chép lại vào các ô. Chữ cái đầu đã có sẵn gợi ý.'),
        h('button', { class: 'big', onclick: check }, '✓ Kiểm tra')),
      out, nav(skip, next));
  };
  show();
}

// =================================================================
// VIẾT: điền từ vào câu
// =================================================================
function renderBlank(grade, u, rw) {
  const items = rw.blank;
  const bank = shuffle([...new Set([...items.map(b => b.a), ...(rw.bank || [])])]);
  const ans = items.map(() => '');
  let i = 0;
  const show = () => {
    const it = items[i];
    let checked = false;
    const out = h('div', {});
    const inp = h('input', { class: 'wr-input inline', ...inputAttrs, value: ans[i], size: Math.max(6, it.a.length + 2), oninput: e => { ans[i] = e.target.value; }, onkeydown: e => { if (e.key === 'Enter') check(); } });
    const check = async () => {
      const ok = sameText(ans[i], it.a);
      beep(ok);
      out.replaceChildren(fb(ok, ok ? 'Đúng rồi! ' + blankAnswer(it) : 'Chưa đúng. Em đọc câu và nhìn tranh, chọn từ hợp nghĩa nhé.'));
      if (ok) { next.disabled = false; next.classList.add('pulse'); say(blankAnswer(it)); }
      if (!checked) { checked = true; await save({ grade, unit: u.u, activity: 'write_blank', item_index: i, prompt: blankText(it), expected: it.a, transcript: ans[i].trim() || null, engine: 'typed', auto_score: ok ? 1 : 0, support_level: 0 }); }
    };
    const next = h('button', { class: 'big primary', disabled: true, onclick: () => { if (i < items.length - 1) { i++; show(); } else done(grade, u, 'write_blank'); } }, i < items.length - 1 ? 'Câu tiếp ➜' : 'Hoàn thành ✓');
    const skip = h('button', { class: 'small', onclick: () => { next.disabled = false; next.click(); } }, 'Bỏ qua');
    page(grade, u, 'write_blank', i, items.length,
      h('div', { class: 'card sentence' }, h('div', { class: 'pic' }, it.pic, it.cue ? h('div', { class: 'cue' }, '(' + it.cue + ')') : null),
        h('div', { class: 'wbox' }, h('span', { class: 'hint' }, 'Từ cho sẵn: '), ...bank.map(w => h('span', { class: 'wchip' }, w))),
        h('div', { class: 'en blank-line' }, it.before, inp, it.after || ''),
        h('p', { class: 'tip' }, 'Chọn một từ cho sẵn và viết vào chỗ trống.'),
        h('button', { class: 'big', onclick: check }, '✓ Kiểm tra')),
      out, nav(skip, next));
    setTimeout(() => inp.focus(), 50);
  };
  show();
}

// =================================================================
// VIẾT: sắp xếp từ thành câu
// =================================================================
function renderOrder(grade, u, rw) {
  const items = rw.order.map(s => {
    const p = orderParts(s);
    let mixed = shuffle(p.tokens.map((_, k) => k));
    if (mixed.every((x, k) => x === k) && mixed.length > 1) mixed = [...mixed.slice(1), mixed[0]];
    return { s, end: p.end, tokens: mixed.map(k => p.tokens[k]) };
  });
  let i = 0;
  const show = () => {
    const it = items[i];
    const used = [];
    let checked = false;
    const out = h('div', {});
    const line = h('div', { class: 'ord-line' }), bank = h('div', { class: 'ord-bank' });
    const paint = () => {
      line.replaceChildren(...(used.length ? used.map((k, pos) => h('button', { class: 'tok on', onclick: () => { used.splice(pos, 1); paint(); } }, it.tokens[k])) : [h('span', { class: 'hint' }, 'Chạm vào các từ bên dưới theo đúng thứ tự')]),
        ...(it.end ? [h('span', { class: 'tok-end' }, it.end)] : []));
      bank.replaceChildren(...it.tokens.map((t, k) => h('button', { class: 'tok', disabled: used.includes(k), onclick: () => { used.push(k); paint(); } }, t)));
    };
    paint();
    const check = async () => {
      if (used.length < it.tokens.length) { toast('Em dùng hết các từ nhé.'); return; }
      const text = used.map(k => it.tokens[k]).join(' ') + it.end;
      const ok = sameText(text, it.s);
      beep(ok);
      out.replaceChildren(fb(ok, ok ? 'Đúng rồi! ' + it.s : 'Chưa đúng thứ tự. Em chạm vào từ ở trên để bỏ ra rồi xếp lại nhé.'));
      if (ok) { next.disabled = false; next.classList.add('pulse'); say(it.s); }
      if (!checked) { checked = true; await save({ grade, unit: u.u, activity: 'write_order', item_index: i, prompt: it.tokens.join(' / ') + (it.end ? ' / ' + it.end : ''), expected: it.s, transcript: text, engine: 'typed', auto_score: ok ? 1 : 0, support_level: 0 }); }
    };
    const next = h('button', { class: 'big primary', disabled: true, onclick: () => { if (i < items.length - 1) { i++; show(); } else done(grade, u, 'write_order'); } }, i < items.length - 1 ? 'Câu tiếp ➜' : 'Hoàn thành ✓');
    const skip = h('button', { class: 'small', onclick: () => { next.disabled = false; next.click(); } }, 'Bỏ qua');
    page(grade, u, 'write_order', i, items.length,
      h('div', { class: 'card sentence' }, h('p', { class: 'tip' }, 'Sắp xếp các từ thành câu đúng.'), line, bank,
        h('div', { class: 'row center' }, h('button', { class: 'small', onclick: () => { used.length = 0; paint(); } }, '↺ Xếp lại'), h('button', { class: 'big', onclick: check }, '✓ Kiểm tra'))),
      out, nav(skip, next));
  };
  show();
}

// =================================================================
// VIẾT: viết 2-3 câu về em (máy đếm câu, thầy cô đọc và chấm)
// =================================================================
export const WRITE_NOTE = '✍️ GV đọc bài viết';
function renderFree(grade, u, rw) {
  const F = rw.free;
  const key = `eng_rw_draft_${grade}-${u.u}`;
  let support = 0;
  const ta = h('textarea', { class: 'wr-input', rows: 4, ...inputAttrs, autocapitalize: 'sentences', placeholder: 'Viết bằng tiếng Anh, ví dụ: This is my ...', oninput: e => { try { localStorage.setItem(key, e.target.value); } catch { /* bỏ qua */ } count(); } });
  try { ta.value = localStorage.getItem(key) || ''; } catch { /* bỏ qua */ }
  const counter = h('p', { class: 'hint' });
  const count = () => { const n = scoreFree(ta.value).n; counter.textContent = n ? `Em đã viết ${n} câu${n >= 2 ? ' 👍' : '. Viết thêm một câu nữa nhé!'}` : 'Mỗi câu có ít nhất 3 từ, kết thúc bằng dấu chấm.'; };
  count();
  const modelBox = h('div', {});
  const submit = async () => {
    const text = ta.value.trim();
    const r = scoreFree(text);
    if (!r.n) { toast('Em viết ít nhất 1 câu (3 từ trở lên) nhé.', 3000); return; }
    if (r.n < 2 && !confirm('Em mới viết 1 câu. Em vẫn muốn nộp bài?')) return;
    btn.disabled = true;
    await save({ grade, unit: u.u, activity: 'write_free', item_index: 0, prompt: F.vi, expected: F.model.join(' '), transcript: text, engine: 'typed', auto_score: r.score, support_level: support, teacher_note: `${WRITE_NOTE}: em viết ${r.n} câu` });
    try { localStorage.removeItem(key); } catch { /* bỏ qua */ }
    done(grade, u, 'write_free', h('div', { class: 'rw-sub' }, h('p', {}, '📨 Bài viết của em đã gửi cho thầy cô:'), h('blockquote', {}, text), h('p', { class: 'hint' }, 'Thầy cô sẽ đọc và chấm. Sao có thể thay đổi sau khi thầy cô chấm.')));
  };
  const btn = h('button', { class: 'big primary', onclick: submit }, '📨 Nộp bài viết');
  page(grade, u, 'write_free', 0, 0,
    h('div', { class: 'card question' }, h('div', { class: 'pic' }, '📝'), h('div', { class: 'vi' }, F.vi),
      h('div', { class: 'rw-frames' }, h('span', { class: 'hint' }, 'Khung câu: '), ...F.frames.map(f => h('span', { class: 'frame' }, '✏️ ' + f))),
      F.words ? h('div', { class: 'wbox' }, h('span', { class: 'hint' }, 'Từ gợi ý: '), ...F.words.map(w => h('span', { class: 'wchip' }, w))) : null,
      ta, counter,
      h('button', { class: 'hint', onclick: () => { support = 3; modelBox.replaceChildren(h('p', { class: 'model' }, '💡 Bài mẫu: ' + F.model.join(' '))); } }, 'Xem bài mẫu'), modelBox),
    h('div', { class: 'nav' }, btn));
}

// =================================================================
// LỚP 1-2: nhìn chữ, chọn hình
// =================================================================
function renderLook(grade, u, rw) {
  const pool = u.w.filter(w => w[2]);
  const items = rw.look.map(word => pool.find(w => w[0] === word)).filter(Boolean);
  let i = 0;
  const show = () => {
    const target = items[i];
    const opts = shuffle([target, ...shuffle(pool.filter(w => w !== target)).slice(0, 3)]);
    let first = true;
    const hint = h('div', { class: 'row center' });
    const grid = h('div', { class: 'choices' }, ...opts.map(o => h('button', { class: 'choice', onclick: e => {
      const ok = o === target;
      e.currentTarget.classList.add(ok ? 'right' : 'wrong'); beep(ok);
      if (first) { first = false; save({ grade, unit: u.u, activity: 'kid_look', item_index: i, prompt: target[0], expected: target[0], transcript: o[0], engine: 'click', auto_score: ok ? 1 : 0, support_level: 0 }); }
      if (ok) { say(target[0]); setTimeout(() => { if (i < items.length - 1) { i++; show(); } else done(grade, u, 'kid_look'); }, 1300); }
      else hint.replaceChildren(h('button', { class: 'sound', onclick: () => say(target[0]) }, '🔊 Nghe từ này'));
    } }, o[2])));
    page(grade, u, 'kid_look', i, items.length,
      h('div', { class: 'card look-word' }, h('p', { class: 'tip' }, 'Con đọc chữ này, rồi chạm vào hình đúng nhé.'), h('div', { class: 'big-word' }, target[0])),
      grid, hint);
  };
  show();
}

// =================================================================
// LỚP 1-2: đọc theo (nghe cô đọc, chữ sáng lên theo; rồi con đọc to)
// =================================================================
function renderAlong(grade, u, rw) {
  const items = rw.along;
  let i = 0;
  const show = () => {
    const text = items[i];
    let tries = 0, timer = null;
    const words = text.split(' ').map(w => h('span', { class: 'ka-w' }, w));
    const big = h('div', { class: 'big-word along' }, ...words.flatMap((w, k) => (k ? [' ', w] : [w])));
    const play = (slow = false) => {
      clearInterval(timer);
      words.forEach(w => w.classList.remove('on'));
      let k = 0; const step = (slow ? 750 : 480);
      words[0].classList.add('on');
      timer = setInterval(() => { k++; if (k >= words.length) { clearInterval(timer); setTimeout(() => words.forEach(w => w.classList.remove('on')), step); return; } words[k].classList.add('on'); }, step);
      say(text, slow);
    };
    const pic = (u.w.find(w => w[2] && new RegExp('\\b' + w[0] + '\\b', 'i').test(text)) || [])[2];
    const out = h('div', { class: 'result' });
    const onDone = async r => {
      if (r.silent === true && !r.transcripts.length) { out.replaceChildren(fb(false, 'Máy chưa nghe thấy tiếng con. Con nói to hơn nhé.')); return; }
      tries++;
      const single = !text.includes(' ');
      const res = r.transcripts.length ? (single ? scoreWord(r.transcripts, text.replace(/[.?!]/g, '')) : scoreRepeat(r.transcripts, text)) : null;
      const sc = res ? res.score : null;
      const unsure = machineUnsure(res, r.transcripts, text);
      const n = sc == null ? null : stars(sc);
      beep(sc == null || sc >= 0.6 || unsure);
      out.replaceChildren(h('div', { class: 'fb s' + (n ?? 2) },
        h('div', { class: 'big-emoji' }, sc == null || unsure ? '👂' : n === 3 ? '🎉' : n === 2 ? '👍' : '💪'),
        n != null && !unsure ? starsEl(n) : null,
        h('p', { class: 'msg' }, sc == null || unsure ? 'Con đã đọc rồi, giỏi lắm! Thầy cô sẽ nghe lại nhé.' : n === 3 ? 'Tuyệt vời!' : n === 2 ? 'Giỏi lắm!' : 'Con nghe lại rồi đọc lần nữa nhé.')));
      const row = { grade, unit: u.u, activity: 'kid_along', item_index: i, prompt: text, expected: text, transcript: res ? res.transcript : (r.transcripts[0] || null),
        alternatives: r.transcripts.length ? r.transcripts : null, engine: r.engine || 'none', auto_score: sc, support_level: 0, duration_ms: r.durationMs };
      const note = reviewFor(sc, tries, unsure); if (note) row.teacher_note = note;
      next.classList.add('pulse');
      await save(row, r);
    };
    const next = h('button', { class: 'big primary', onclick: () => { clearInterval(timer); if (i < items.length - 1) { i++; show(); } else done(grade, u, 'kid_along'); } }, i < items.length - 1 ? 'Tiếp theo ➜' : 'Hoàn thành ✓');
    page(grade, u, 'kid_along', i, items.length,
      h('div', { class: 'card sentence along-card' }, pic ? h('div', { class: 'pic' }, pic) : null, big,
        h('div', { class: 'row' }, h('button', { class: 'sound', onclick: () => play() }, '🔊 Nghe cô đọc'), h('button', { class: 'sound slow', onclick: () => play(true) }, '🐢 Chậm')),
        h('p', { class: 'tip' }, 'Con nghe cô đọc, nhìn chữ sáng lên. Rồi bấm micro và đọc to theo.')),
      X.micButton(onDone, { model: () => text }), out,
      nav(i > 0 ? h('button', { class: 'big', onclick: () => { clearInterval(timer); i--; show(); } }, '←') : null, next));
    setTimeout(() => play(), 400);
  };
  show();
}

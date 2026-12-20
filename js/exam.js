// ÔN THI (lớp 3, 4, 5): mỗi đề có THI NÓI (ghi âm, máy chấm ngay từng câu) và THI VIẾT (làm hết rồi nộp, máy chấm tự động).
// Nội dung đề: content/exams.js. Bài làm lưu vào bảng attempts như các hoạt động khác.
import { EXAMS, getExam, SPEAK_PARTS, WRITE_PARTS, normWrite, cueOf, itemPrompt, itemAnswer, toTen } from '../content/exams.js';
import { backend } from './backend.js';
import { say, beep } from './speech.js';
import { scoreAnswer, scoreRepeat, stars, reviewFor, machineUnsure } from './scorer.js';
import { h, mount, starsEl, toast } from './ui.js';

let X = null;   // { topbar, micButton, feedback, progress(), record, banners() } do app.js truyền vào
export function initExam(ctx) { X = ctx; }

const ACT = { speak: 'exam_speak', write: 'exam_write' };
const fmt10 = v => (v == null ? '—' : String(v).replace('.', ','));

// Điểm tốt nhất từng câu của một phần thi (theo dữ liệu tiến độ của học sinh)
function bestItems(grade, exam, part) {
  const p = X.progress()[`${grade}-${exam.unit}`];
  const a = p && p[ACT[part]];
  return a ? a.items : null;
}
export function examScore(grade, exam, part) {
  const items = bestItems(grade, exam, part);
  if (!items) return null;
  const list = exam[part];
  return toTen(list.map((_, i) => items[i] ?? 0), list.length);
}

// ---------- Danh sách đề ----------
export function renderExamList(grade, allowedExamGrades) {
  const tabs = allowedExamGrades.length > 1 ? h('div', { class: 'tabs' }, ...allowedExamGrades.map(g =>
    h('a', { class: 'tabbtn' + (g === grade ? ' on' : ''), href: '#/exams/' + g }, 'Lớp ' + g))) : null;
  const cards = EXAMS.map(meta => {
    const ex = getExam(grade, meta.id);
    const btn = (part, icon, label) => {
      const sc = examScore(grade, ex, part);
      return h('a', { class: 'exam-btn' + (sc != null ? ' done' : ''), href: `#/exam/${grade}/${meta.id}/${part}` },
        h('span', { class: 'ico' }, icon), h('span', { class: 'lbl' }, label),
        h('span', { class: 'sc' }, sc != null ? fmt10(sc) + ' điểm' : 'Chưa làm'));
    };
    return h('div', { class: 'exam-card' },
      h('div', { class: 'exam-name' }, h('b', {}, 'Đề ôn ' + meta.name), h('span', { class: 'hint' }, ` · Unit ${meta.from}–${meta.to}`)),
      h('div', { class: 'exam-btns' }, btn('speak', '🗣️', 'Thi nói'), btn('write', '✍️', 'Thi viết')));
  });
  mount(X.topbar('#/'), ...X.banners(), h('main', {},
    h('h2', { class: 'hello' }, '📝 Ôn thi tiếng Anh'),
    h('p', { class: 'hint' }, 'Mỗi đề có phần thi nói và phần thi viết. Em làm lại bao nhiêu lần cũng được, điểm cao nhất được giữ lại.'),
    tabs, h('div', { class: 'exam-list' }, ...cards)));
}

// ---------- Khung chung ----------
function head(grade, ex, part, partName, i, n) {
  return [
    h('div', { class: 'act-head' }, (part === 'speak' ? '🗣️ Thi nói' : '✍️ Thi viết') + ' · ' + ex.name, h('span', { class: 'count' }, `${i + 1}/${n}`)),
    h('div', { class: 'bar' }, h('div', { style: `width:${(i / n) * 100}%` })),
    h('div', { class: 'part-name' }, partName),
  ];
}
function intro(grade, ex, part, start) {
  const parts = part === 'speak' ? SPEAK_PARTS : WRITE_PARTS;
  const items = ex[part];
  mount(X.topbar('#/exams/' + grade), ...X.banners(), h('main', { class: 'center-page' },
    h('div', { class: 'big-emoji' }, part === 'speak' ? '🗣️' : '✍️'),
    h('h2', {}, `${part === 'speak' ? 'Thi nói' : 'Thi viết'} · Đề ôn ${ex.name}`),
    h('p', { class: 'hint' }, `Lớp ${grade} · Unit ${ex.from}–${ex.to} · ${items.length} câu`),
    h('ul', { class: 'part-list' }, ...Object.entries(parts).filter(([k]) => items.some(it => it.part === +k))
      .map(([k, name]) => h('li', {}, name, h('span', { class: 'hint' }, ` (${items.filter(it => it.part === +k).length} câu)`)))),
    h('p', {}, part === 'speak' ? 'Em nghe câu hỏi, bấm micro rồi trả lời bằng tiếng Anh. Máy chấm ngay, em được nói lại nếu chưa đúng.'
      : 'Em làm hết các câu rồi bấm "Nộp bài". Máy sẽ chấm và cho em xem đáp án.'),
    h('button', { class: 'big primary', onclick: start }, '▶ Bắt đầu')));
}
const picBox = it => h('div', { class: 'pic' }, it.pic || '💬', cueOf(it) ? h('div', { class: 'cue' }, '(' + cueOf(it) + ')') : null);

// =================================================================
// THI NÓI
// =================================================================
export function renderExamSpeak(grade, id) {
  const ex = getExam(grade, id); if (!ex) return false;
  const items = ex.speak;
  let i = 0;
  const show = () => {
    const it = items[i];
    const out = h('div', { class: 'result' });
    let card, tries = 0;
    if (it.kind === 'answer') {
      card = h('div', { class: 'card question' }, picBox(it), h('div', { class: 'en' }, it.q),
        h('div', { class: 'row' }, h('button', { class: 'sound', onclick: () => say(it.q) }, '🔊 Nghe câu hỏi'), h('button', { class: 'sound slow', onclick: () => say(it.q, true) }, '🐢 Chậm')));
    } else {
      card = h('div', { class: 'card sentence' }, h('div', { class: 'pic' }, '📖'), h('div', { class: 'en' }, it.text), h('p', { class: 'tip' }, 'Em đọc to câu này (không có mẫu để nghe).'));
    }
    const onDone = async r => {
      if (r.silent === true && !r.transcripts.length) {
        out.replaceChildren(h('div', { class: 'fb s0' }, h('div', { class: 'big-emoji' }, '🔇'), h('p', { class: 'msg' }, 'Máy chưa thu được tiếng của em. Em nói to, gần micro hơn rồi thử lại nhé.')));
        return;
      }
      tries++;
      const res = r.transcripts.length ? (it.kind === 'read' ? scoreRepeat(r.transcripts, it.text) : scoreAnswer(r.transcripts, it)) : null;
      const sc = res ? res.score : null;
      const unsure = machineUnsure(res, r.transcripts, it.kind === 'read' ? it.text : it.model);
      out.replaceChildren(X.feedback(r, sc, null, res, tries, unsure));
      const row = { grade, unit: ex.unit, activity: ACT.speak, item_index: i, prompt: itemPrompt(it), expected: itemAnswer(it),
        transcript: res ? res.transcript : (r.transcripts[0] || null), alternatives: r.transcripts.length ? r.transcripts : null,
        engine: r.engine || 'none', auto_score: sc, support_level: 0, duration_ms: r.durationMs };
      const note = reviewFor(sc, tries, unsure);
      if (note) row.teacher_note = note;
      X.record(row);
      next.classList.add('pulse');
      try { await backend.saveAttempt(row, r); } catch (e) { console.warn(e); toast('Chưa lưu được, em kiểm tra mạng nhé.'); }
    };
    const next = h('button', { class: 'big primary', onclick: () => { if (i < items.length - 1) { i++; show(); } else speakResult(grade, ex); } }, i < items.length - 1 ? 'Câu tiếp ➜' : 'Xem điểm ✓');
    const prev = i > 0 ? h('button', { class: 'big', onclick: () => { i--; show(); } }, '←') : null;
    mount(X.topbar('#/exams/' + grade), h('main', {}, ...head(grade, ex, 'speak', SPEAK_PARTS[it.part], i, items.length),
      card, X.micButton(onDone), out, h('div', { class: 'nav' }, prev, next)));
    if (it.kind === 'answer') setTimeout(() => say(it.q), 300);
  };
  intro(grade, ex, 'speak', show);
  return true;
}

function speakResult(grade, ex) {
  const items = bestItems(grade, ex, 'speak') || {};
  const list = ex.speak;
  const score = toTen(list.map((_, i) => items[i] ?? 0), list.length);
  const skipped = list.filter((_, i) => items[i] == null).length;
  resultPage(grade, ex, 'speak', score, list.map((it, i) => ({
    it, ok: items[i], text: it.kind === 'read' ? it.text : it.q, answer: it.kind === 'read' ? null : it.model,
  })), skipped ? `Em còn ${skipped} câu chưa nói (tính 0 điểm).` : '');
}

// =================================================================
// THI VIẾT
// =================================================================
export function renderExamWrite(grade, id) {
  const ex = getExam(grade, id); if (!ex) return false;
  const items = ex.write;
  const ans = items.map(it => (it.kind === 'order' ? [] : ''));
  let i = 0;
  const show = () => {
    const it = items[i];
    const inputAttrs = { autocomplete: 'off', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false' };
    let card;
    if (it.kind === 'word') {
      card = h('div', { class: 'card word' }, h('div', { class: 'pic' }, it.pic), h('div', { class: 'vi' }, it.vi), letterBoxes(it, ans[i], v => { ans[i] = v; }),
        h('p', { class: 'tip' }, 'Chạm vào các ô rồi gõ từng chữ cái.'));
    } else if (it.kind === 'order') {
      const line = h('div', { class: 'ord-line' }), bank = h('div', { class: 'ord-bank' });
      const paint = () => {
        const used = ans[i];
        line.replaceChildren(...(used.length ? used.map((k, pos) => h('button', { class: 'tok on', onclick: () => { used.splice(pos, 1); paint(); } }, it.tokens[k])) : [h('span', { class: 'hint' }, 'Chạm vào các từ bên dưới theo đúng thứ tự')]),
          ...(it.end ? [h('span', { class: 'tok-end' }, it.end)] : []));
        bank.replaceChildren(...it.tokens.map((t, k) => h('button', { class: 'tok', disabled: used.includes(k), onclick: () => { used.push(k); paint(); } }, t)));
      };
      paint();
      card = h('div', { class: 'card sentence' }, h('p', { class: 'tip' }, 'Sắp xếp các từ thành câu đúng.'), line, bank,
        h('button', { class: 'small', onclick: () => { ans[i] = []; show(); } }, '↺ Làm lại câu này'));
    } else if (it.kind === 'blank') {
      const inp = h('input', { class: 'wr-input inline', ...inputAttrs, value: ans[i], size: Math.max(6, it.answer.length + 2), oninput: e => { ans[i] = e.target.value; } });
      card = h('div', { class: 'card sentence' }, h('div', { class: 'wbox' }, h('span', { class: 'hint' }, 'Từ cho sẵn: '), ...it.bank.map(w => h('span', { class: 'wchip' }, w))),
        h('div', { class: 'en blank-line' }, it.before, inp, it.after), h('p', { class: 'tip' }, 'Chọn một từ cho sẵn và viết vào chỗ trống.'));
      setTimeout(() => inp.focus(), 50);
    } else {
      const ta = h('textarea', { class: 'wr-input', rows: 2, ...inputAttrs, placeholder: 'Viết câu trả lời bằng tiếng Anh', oninput: e => { ans[i] = e.target.value; } });
      ta.value = ans[i];
      card = h('div', { class: 'card question' }, picBox(it), h('div', { class: 'en' }, it.q),
        grade === 3 ? h('p', { class: 'frame' }, '✏️ ' + it.frame) : null, ta);
      setTimeout(() => ta.focus(), 50);
    }
    const last = i === items.length - 1;
    const next = h('button', { class: 'big primary', onclick: () => { if (!last) { i++; show(); } else submit(); } }, last ? 'Nộp bài ✓' : 'Câu tiếp ➜');
    const prev = i > 0 ? h('button', { class: 'big', onclick: () => { i--; show(); } }, '←') : null;
    mount(X.topbar('#/exams/' + grade), h('main', {}, ...head(grade, ex, 'write', WRITE_PARTS[it.part], i, items.length), card, h('div', { class: 'nav' }, prev, next)));
  };
  const textOf = (it, a) => (it.kind === 'order' ? a.map(k => it.tokens[k]).join(' ') : it.kind === 'word' ? withSpaces(it.answer, a) : String(a || '').trim());
  const scoreOf = (it, text) => {
    if (!text) return 0;
    if (it.kind === 'write') return scoreAnswer([text], it).score;
    const a = normWrite(text), b = normWrite(it.answer);
    return a === b || a.replace(/ /g, '') === b.replace(/ /g, '') ? 1 : 0;
  };
  const submit = async () => {
    const empty = items.filter((it, k) => !textOf(it, ans[k])).length;
    if (empty && !confirm(`Em còn ${empty} câu chưa làm. Em vẫn muốn nộp bài?`)) return;
    const res = items.map((it, k) => { const text = textOf(it, ans[k]); return { it, text, ok: scoreOf(it, text) }; });
    let failed = 0;
    for (const [k, r] of res.entries()) {
      const row = { grade, unit: ex.unit, activity: ACT.write, item_index: k, prompt: itemPrompt(r.it), expected: itemAnswer(r.it),
        transcript: r.text || null, engine: 'typed', auto_score: r.ok, support_level: 0 };
      X.record(row);
      try { await backend.saveAttempt(row, null); } catch (e) { console.warn(e); failed++; }
    }
    if (failed) toast('Có bài chưa lưu được, em kiểm tra mạng nhé.', 4000);
    const score = toTen(res.map(r => r.ok), res.length);
    resultPage(grade, ex, 'write', score, res.map(r => ({ it: r.it, ok: r.ok, text: itemPrompt(r.it), mine: r.text, answer: itemAnswer(r.it) })), '');
  };
  intro(grade, ex, 'write', show);
  return true;
}

// ---------- Ô chữ cho "Nhìn hình, viết từ": mỗi chữ cái một ô, học sinh gõ thẳng vào ô ----------
// Một ô nhập trong suốt phủ lên các ô chữ (bàn phím điện thoại hoạt động bình thường); chữ gõ vào hiện lần lượt trong từng ô.
// Ô đầu hiện mờ chữ cái đầu làm gợi ý, gõ đè lên được.
const lettersOf = w => w.replace(/[^A-Za-z]/g, '');
export function withSpaces(answer, typed) {
  const t = lettersOf(String(typed || '')); let k = 0, out = '';
  for (const ch of answer) { if (ch === ' ') { out += ' '; continue; } if (k < t.length) out += t[k++]; }
  return out.trim();
}
export function letterBoxes(it, value, onChange) {
  const total = lettersOf(it.answer).length;
  const inp = h('input', { class: 'lb-input', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false', maxlength: total * 2, inputmode: 'text', 'aria-label': 'Viết từ tiếng Anh' });
  inp.value = lettersOf(value || '').slice(0, total);
  const groups = h('div', { class: 'lb-groups' });
  const paint = () => {
    const v = inp.value, focused = document.activeElement === inp;
    let k = 0;
    groups.replaceChildren(...it.answer.split(' ').map(word => h('div', { class: 'lb-word' }, ...lettersOf(word).split('').map(() => {
      const idx = k++, ch = v[idx];
      return h('span', { class: 'lb' + (ch ? ' full' : '') + (focused && (idx === v.length || (idx === total - 1 && v.length === total)) ? ' cur' : '') + (!ch && idx === 0 ? ' hint' : '') },
        ch || (idx === 0 ? it.answer[0] : ''));
    }))));
  };
  inp.addEventListener('input', () => { inp.value = lettersOf(inp.value).slice(0, total); onChange(inp.value); paint(); });
  inp.addEventListener('focus', paint); inp.addEventListener('blur', paint);
  paint();
  setTimeout(() => inp.focus(), 50);
  return h('div', { class: 'lb-wrap', onclick: () => inp.focus() }, groups, inp);
}

// ---------- Trang kết quả ----------
function resultPage(grade, ex, part, score, rows, note) {
  const best = examScore(grade, ex, part);
  const n = score >= 9 ? 3 : score >= 7 ? 2 : score >= 5 ? 1 : 0;
  beep(n >= 2);
  const parts = part === 'speak' ? SPEAK_PARTS : WRITE_PARTS;
  const mark = v => (v == null ? h('span', { class: 'mk none' }, '–') : v >= 0.99 ? h('span', { class: 'mk ok' }, '✓') : v > 0 ? h('span', { class: 'mk half' }, '½') : h('span', { class: 'mk bad' }, '✗'));
  const review = Object.entries(parts).map(([k, name]) => {
    const rs = rows.filter(r => r.it.part === +k); if (!rs.length) return null;
    return h('div', { class: 'rv-part' }, h('div', { class: 'part-name' }, name), ...rs.map(r => h('div', { class: 'rv' }, mark(r.ok),
      h('div', {}, h('div', {}, r.text),
        part === 'write' ? h('div', { class: 'hint' }, 'Em viết: ', h('b', {}, r.mine || '(bỏ trống)')) : null,
        r.answer && (r.ok == null || r.ok < 0.99) ? h('div', { class: 'rv-ans' }, (part === 'write' && r.it.kind !== 'write' ? 'Đáp án: ' : 'Câu mẫu: ') + r.answer) : null))));
  });
  mount(X.topbar('#/exams/' + grade), h('main', { class: 'center-page' },
    h('div', { class: 'big-emoji' }, n === 3 ? '🏆' : n >= 1 ? '👍' : '💪'),
    h('h2', {}, `${part === 'speak' ? 'Thi nói' : 'Thi viết'}: ${fmt10(score)} / 10 điểm`), starsEl(n),
    best != null && best > score ? h('p', { class: 'hint' }, `Điểm cao nhất của em: ${fmt10(best)} / 10`) : null,
    note ? h('p', { class: 'hint' }, note) : null,
    part === 'speak' ? h('p', { class: 'hint' }, 'Thầy cô sẽ nghe lại bài nói và có thể chấm lại.') : null,
    h('div', { class: 'review' }, ...review.filter(Boolean)),
    h('div', { class: 'nav' },
      h('a', { class: 'big', href: `#/exam/${grade}/${ex.id}/${part}`, onclick: () => setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 0) }, '↻ Làm lại'),
      h('a', { class: 'big primary', href: '#/exams/' + grade }, 'Chọn đề khác ➜'))));
}

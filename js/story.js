// HỌC THEO NGỮ CẢNH: xem truyện, nói chuyện với nhân vật, làm nhiệm vụ, học từ trong câu.
// Nội dung: content/stories.js. Bài làm lưu vào bảng attempts như các hoạt động khác
// (activity: story, roleplay, task_find, task_tell, wordctx), không cần sửa cơ sở dữ liệu.
import { STORY_ACTS, actsOf, getStory } from '../content/stories.js';
import { autoSpots } from './story-layout.js';
import { CAST } from '../content/cast.js';
import { backend } from './backend.js';
import { say, beep } from './speech.js';
import { scoreAnswer, scoreIdeas, scoreRepeat, stars, reviewFor, machineUnsure } from './scorer.js';
import { h, mount, starsEl, toast } from './ui.js';

let X = null;   // { topbar, micButton, feedback, record, progress() } do app.js truyền vào
export function initStory(ctx) { X = ctx; }

const NUMS = ['one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
const pitchOf = (st, who) => (st.cast[who] || {}).pitch || 1;
// giọng đọc của nhân vật: file tạo sẵn (voice), dự phòng máy đọc với độ cao giọng (pitch)
const vo = (st, who) => ({ voice: (st.cast[who] || {}).voice, pitch: pitchOf(st, who) });
const picOf = (st, who) => (st.cast[who] || {}).pic || '🙂';
const back = (grade, u) => `#/unit/${grade}/${u.u}`;

async function save(row, r) {
  X.record(row);
  try { await backend.saveAttempt(row, r); } catch (e) { console.warn(e); toast('Chưa lưu được, em kiểm tra mạng nhé.'); }
}

// ---------- Bức ảnh (gia đình) ----------
function photoEl(people, point, onPick) {
  return h('div', { class: 'photo' + (onPick ? ' pick' : '') },
    h('div', { class: 'photo-in' }, ...people.map((p, i) => {
      const el = h(onPick ? 'button' : 'div', { class: 'person' + (i === point ? ' on' : ''), onclick: onPick ? e => onPick(i, e.currentTarget) : null },
        h('span', { class: 'face' }, p[0]),
        p[2] ? h('span', { class: 'age' }, p[2]) : null,
        i === point ? h('span', { class: 'finger' }, '👆') : null);
      return el;
    })));
}

// ---------- Khung truyện ----------
// Khung có tranh vẽ (p.img) thì hiện tranh; khung cũ thì ghép từ hình nhỏ (cảnh, ảnh, nhân vật)
const castEl = (st, p) => h('div', { class: 'cast' }, ...p.show.map(n => h('div', { class: 'char' }, h('span', { class: 'pic' }, picOf(st, n)), h('span', { class: 'nm' }, n))));
// Tranh của khung: ảnh vẽ sẵn + đồ vật (p.art.props) đặt lên trên, tính theo tranh 400 x 250
function artBox(p) {
  const props = (p.art && p.art.props) || [];
  const pct = (v, of) => (v / of * 100).toFixed(2) + '%';
  return h('div', { class: 'panel-art' + (props.length ? ' has-props' : '') }, p.img,
    props.length ? h('div', { class: 'props-layer' }, ...props.map(([pic, x, y, size = 44, fx]) =>
      h('span', { class: 'prop' + (fx === 'ring' ? ' ring' : ''), style: `left:${pct(x - size / 2, 400)};top:${pct(y - size / 2, 250)};width:${pct(size, 400)}` }, pic))) : null);
}
function panelPic(st, p) {
  if (p.img) return [artBox(p)];
  return [p.scene ? h('div', { class: 'scene' }, p.scene) : null, p.photo ? photoEl(st.photo, p.point) : null, castEl(st, p)];
}
// Tên dễ đọc của một lựa chọn hình (để lưu vào bài làm): 'art:story/3-11/tom' -> 'tom'
const picLabel = o => String(o).replace(/^art:.*\//, '');
// ctl (tùy chọn): nút điều khiển nằm ngay trong khung truyện
//   { prev, next, nextLabel (chữ cho nút cuối, ví dụ 'Câu hỏi'), count ('3/7'), tools: [nút...] }
function panelEl(st, p, showVi, active, ctl) {
  const arrow = (side, fn, label) => fn ? h('button', { class: 'pnav ' + side + (label ? ' txt' : ''), 'aria-label': side === 'prev' ? 'Khung trước' : 'Khung sau', onclick: fn }, label || (side === 'prev' ? '‹' : '›')) : null;
  const navs = ctl ? [arrow('prev', ctl.prev), ctl.count ? h('span', { class: 'pcount' }, ctl.count) : null, arrow('next', ctl.next, ctl.nextLabel)] : [];
  const pic = panelPic(st, p);
  // Bóng nói trên tranh: hiện câu đang đọc (hoặc câu vừa đọc/vừa chạm); dòng chữ dưới tranh vẫn giữ để đọc lại và xem nghĩa
  // (nghĩa tiếng Việt chỉ hiện ở dòng chữ dưới tranh, để bóng nói gọn, không che tranh)
  const spots = p.img ? autoSpots(p, st.names || {}) : null;
  const sb = spots ? speechLayer(st, p, spots) : null;
  if (sb) { pic[0].append(sb.layer); sb.show(active >= 0 ? active : (ctl && ctl.shown) || 0, active >= 0); }
  const sayLine = async i => {
    const [who, en] = p.lines[i];
    if (sb) sb.show(i, true);
    if (ctl && ctl.onShow) ctl.onShow(i);
    lineBtns.forEach((b, k) => b.classList.toggle('on', k === i));
    await say(en, false, vo(st, who));
    if (sb) sb.quiet(i);
  };
  if (sb) sb.onTap = sayLine;
  const lineBtns = p.lines.map(([who, en, vi], i) =>
    h('button', { class: 'bubble' + (who ? '' : ' narr') + (i === active ? ' on' : ''), onclick: () => sayLine(i) },
      who ? h('b', {}, who + ': ') : null, en,
      showVi ? h('span', { class: 'vi' }, vi) : null));
  return h('div', { class: 'panel' + (ctl ? ' has-ctl' : '') + (sb ? ' has-sb' : ''), style: `background:${p.bg || '#fff'}` },
    p.img ? h('div', { class: 'panel-stage' }, ...pic, ...navs) : pic,
    h('div', { class: 'lines' }, ...lineBtns),
    ctl ? h('div', { class: 'panel-tools' }, ...(ctl.tools || []), ...(p.img ? [] : navs)) : null);
}

// Lớp bóng nói phủ lên tranh. Vị trí lấy từ p.spots (đơn vị theo tranh 400 x 250, xem content/stories.js).
// Đuôi bóng vẽ bằng SVG sau khi bóng có kích thước thật, nên chữ dài/ngắn hay màn to/nhỏ đều chỉ đúng người nói.
const SVGNS = 'http://www.w3.org/2000/svg';
function speechLayer(st, p, spots) {
  const layer = h('div', { class: 'sb-layer' });
  const tail = document.createElementNS(SVGNS, 'svg');
  tail.setAttribute('class', 'sb-tail'); tail.setAttribute('viewBox', '0 0 400 250'); tail.setAttribute('preserveAspectRatio', 'none');
  layer.append(tail);
  let cur = -1, box = null;
  const ro = window.ResizeObserver ? new ResizeObserver(() => drawTail()) : null;
  const api = { layer, onTap: null };
  const pct = (v, of) => (v / of * 100).toFixed(2) + '%';
  const drawTail = () => {
    tail.replaceChildren();
    const sp = cur >= 0 && spots[p.lines[cur][0]];
    if (!box || !sp || !sp.tip || !layer.clientWidth) return;
    const k = 400 / layer.clientWidth;
    const L = box.offsetLeft * k, T = box.offsetTop * k, R = L + box.offsetWidth * k, B = T + box.offsetHeight * k;
    const [tx, ty] = sp.tip, cl = (v, a, b) => Math.max(a, Math.min(b, v)), in_ = 4, hw = 9;
    let a, b;   // hai chân đuôi (nằm khuất bên trong bóng)
    if (ty > B) { const x = cl(tx, L + 22, R - 22); a = [x - hw, B - in_]; b = [x + hw, B - in_]; }
    else if (ty < T) { const x = cl(tx, L + 22, R - 22); a = [x - hw, T + in_]; b = [x + hw, T + in_]; }
    else if (tx < L) { const y = cl(ty, T + 14, B - 14); a = [L + in_, y - hw * 0.8]; b = [L + in_, y + hw * 0.8]; }
    else { const y = cl(ty, T + 14, B - 14); a = [R - in_, y - hw * 0.8]; b = [R - in_, y + hw * 0.8]; }
    const path = document.createElementNS(SVGNS, 'path');
    path.setAttribute('d', `M${a[0]} ${a[1]} Q${(a[0] + tx) / 2} ${(a[1] + ty) / 2 - 2} ${tx} ${ty} Q${(b[0] + tx) / 2} ${(b[1] + ty) / 2 + 2} ${b[0]} ${b[1]} Z`);
    path.setAttribute('class', 'sb-tail-p' + (box.classList.contains('talk') ? ' talk' : ''));
    path.setAttribute('vector-effect', 'non-scaling-stroke');
    tail.append(path);
  };
  api.show = (i, talking) => {
    if (i < 0 || i >= p.lines.length) return;
    const [who, en] = p.lines[i];
    const sp = spots[who];
    if (!sp) { if (box) box.remove(); box = null; cur = -1; drawTail(); return; }
    if (i !== cur || !box) {
      if (box) box.remove();
      // câu dài: bóng rộng ra (giữ tâm trên đầu người nói) để không cao quá, che mặt nhân vật
      let bx = sp.x, bw = sp.w;
      if (!p.spots && who && en.length > 30) {
        bw = Math.min(268, sp.w + (en.length - 30) * 2.6);
        const side = sp.tip && sp.x > sp.tip[0] ? 'r' : sp.tip && sp.x + sp.w < sp.tip[0] ? 'l' : '';
        bx = side === 'r' ? sp.x : side === 'l' ? sp.x + sp.w - bw : (sp.tip ? sp.tip[0] - bw / 2 : sp.x);
        bx = Math.max(6, Math.min(394 - bw, bx));
      }
      const style = [`left:${pct(bx, 400)}`, `width:${pct(bw, 400)}`, sp.bot != null ? `bottom:${pct(250 - sp.bot, 250)}` : `top:${pct(sp.top || 0, 250)}`].join(';');
      box = h('button', { class: 'sb' + (who ? '' : ' narr'), style, 'aria-label': 'Nghe lại câu này', onclick: () => api.onTap && api.onTap(i) },
        who && new Set(p.lines.map(l => l[0]).filter(n => n)).size > 1 ? h('span', { class: 'sb-who' }, who) : null,
        h('span', { class: 'sb-en' }, en));
      layer.append(box);
      if (ro) ro.observe(box);
      cur = i;
    }
    box.classList.toggle('talk', !!talking);
    requestAnimationFrame(drawTail);
  };
  api.quiet = i => { if (i === cur && box) { box.classList.remove('talk'); drawTail(); } };
  if (ro) ro.observe(layer);
  return api;
}

// ---------- Truyện thu gọn: hiện phía trên câu hỏi để em nghe/đọc lại khi trả lời ----------
// Dùng chung cho mọi unit có truyện (chỉ cần st.panels). Có thể gập/mở; máy nhớ lựa chọn của em.
let recapOpen = true, recapRun = 0;
export function storyRecap(st, stopOthers) {
  let pi = 0, showVi = false, shown = 0;
  const box = h('div', { class: 'recap' + (recapOpen ? ' open' : '') });
  const stop = () => { recapRun++; };
  const playFrom = async (start, all) => {
    const my = ++recapRun; if (stopOthers) stopOthers();
    for (let k = start; k < (all ? st.panels.length : start + 1); k++) {
      if (my !== recapRun) return;
      pi = k; shown = 0;
      const p = st.panels[k];
      for (let i = 0; i < p.lines.length; i++) {
        if (my !== recapRun) return;
        draw(i);
        await say(p.lines[i][1], false, vo(st, p.lines[i][0]));
        await new Promise(r => setTimeout(r, 250));
      }
    }
    if (my === recapRun) draw(-1);
  };
  const draw = active => {
    const n = st.panels.length;
    if (active >= 0) shown = active;
    const body = recapOpen ? h('div', { class: 'recap-body' },
      panelEl(st, st.panels[pi], showVi, active, {
        prev: pi > 0 ? () => { stop(); pi--; shown = 0; draw(-1); } : null,
        next: pi < n - 1 ? () => { stop(); pi++; shown = 0; draw(-1); } : null,
        count: `${pi + 1}/${n}`, shown, onShow: i => { shown = i; },
        tools: [h('button', { class: 'sound', onclick: () => playFrom(pi, false) }, '🔊 Khung này'),
          h('button', { class: 'sound', onclick: () => playFrom(0, true) }, '▶ Cả truyện'),
          h('button', { class: 'sound' + (showVi ? ' on' : ''), onclick: () => { showVi = !showVi; draw(active); } }, showVi ? '🙈 Ẩn nghĩa' : '🇻🇳 Nghĩa')] })) : null;
    box.className = 'recap' + (recapOpen ? ' open' : '');
    box.replaceChildren(
      h('button', { class: 'recap-head', onclick: () => { recapOpen = !recapOpen; if (!recapOpen) stop(); draw(-1); } },
        h('span', {}, '📖 Truyện: ' + st.title), h('span', { class: 'tog' }, recapOpen ? 'Thu gọn ▲' : 'Mở truyện ▼')),
      ...(body ? [body] : []));
  };
  draw(-1);
  box.stop = stop;
  return box;
}

// ---------- Trang unit: phần học theo câu chuyện ----------
export function storySection(grade, u, st, actScore) {
  return h('section', { class: 'story-path' },
    h('div', { class: 'path-head' }, h('div', { class: 'path-pic' }, '🌱'),
      h('div', {}, h('b', {}, 'Học theo câu chuyện'), h('div', { class: 'hint' }, `“${st.title}” · nghe, hiểu, rồi dùng tiếng Anh`))),
    h('div', { class: 'acts' }, ...actsOf(st).map((a, i) => {
      const sc = actScore(grade, u, a.key);
      return h('a', { class: 'act', href: `#/act/${grade}/${u.u}/${a.key}` },
        h('div', { class: 'step' }, i + 1), h('div', { class: 'icon' }, a.icon),
        h('div', {}, h('div', { class: 'name' }, a.name), h('div', { class: 'en' }, a.en)),
        sc != null ? starsEl(stars(sc)) : h('span', { class: 'new' }, 'Bắt đầu'));
    })));
}

// ---------- 1. Xem truyện + hiểu truyện ----------
export function renderStory(grade, u, st) {
  let pi = 0, showVi = false, playing = 0, shown = 0;
  const playPanel = async () => {
    const my = ++playing;
    const p = st.panels[pi];
    for (let i = 0; i < p.lines.length; i++) {
      if (my !== playing) return;
      draw(i);
      await say(p.lines[i][1], false, vo(st, p.lines[i][0]));
      await new Promise(r => setTimeout(r, 250));
    }
    if (my === playing) { draw(-1); nextBtn && nextBtn.classList.add('pulse'); }
  };
  let nextBtn = null;
  const draw = active => {
    const last = pi === st.panels.length - 1;
    if (active >= 0) shown = active;
    const goNext = () => { playing++; if (last) return quizIntro(); pi++; shown = 0; draw(-1); playPanel(); };
    const panel = panelEl(st, st.panels[pi], showVi, active, {
      shown, onShow: i => { shown = i; },
      prev: pi > 0 ? () => { playing++; pi--; shown = 0; draw(-1); playPanel(); } : null,
      next: goNext, nextLabel: last ? 'Câu hỏi ›' : null,
      tools: [h('button', { class: 'sound', onclick: playPanel }, '🔊 Nghe lại'),
        h('button', { class: 'sound' + (showVi ? ' on' : ''), onclick: () => { showVi = !showVi; draw(active); } }, showVi ? '🙈 Ẩn nghĩa' : '🇻🇳 Xem nghĩa')] });
    nextBtn = panel.querySelector('.pnav.next');
    mount(X.topbar(back(grade, u)), h('main', {},
      h('div', { class: 'act-head' }, '📖 ' + st.title, h('span', { class: 'count' }, `${pi + 1}/${st.panels.length}`)),
      h('div', { class: 'bar' }, h('div', { style: `width:${((pi + 1) / st.panels.length) * 100}%` })),
      panel,
      h('p', { class: 'tip' }, 'Nhìn hình và nghe. Chạm vào bóng nói hoặc câu bên dưới để nghe lại. Bấm › để sang khung sau.')));
  };
  const quizIntro = () => mount(X.topbar(back(grade, u)), h('main', { class: 'center-page' },
    h('div', { class: 'big-emoji' }, '🤔'), h('h2', {}, 'Em hiểu truyện không?'),
    h('p', {}, `Nghe câu hỏi về truyện, rồi chạm vào hình đúng. Có ${st.quiz.length} câu.`),
    h('div', { class: 'nav' }, h('button', { class: 'big', onclick: () => { pi = 0; shown = 0; draw(-1); playPanel(); } }, '↻ Xem lại truyện'),
      h('button', { class: 'big primary', onclick: () => quiz(0) }, '▶ Bắt đầu'))));
  const quiz = qi => {
    const q = st.quiz[qi]; let first = true;
    let recap = null;
    const ask = () => { recap && recap.stop(); return say(q.q, false, vo(st, '')); };
    recap = storyRecap(st);
    mount(X.topbar(back(grade, u)), h('main', {},
      h('div', { class: 'act-head' }, '🤔 Hiểu truyện', h('span', { class: 'count' }, `${qi + 1}/${st.quiz.length}`)),
      h('div', { class: 'bar' }, h('div', { style: `width:${(qi / st.quiz.length) * 100}%` })),
      recap,
      h('div', { class: 'card question' }, h('div', { class: 'en' }, q.q),
        h('div', { class: 'row' }, h('button', { class: 'sound', onclick: ask }, '🔊 Nghe câu hỏi'),
          h('button', { class: 'hint', onclick: e => { e.currentTarget.replaceWith(h('p', {}, '💡 ' + q.vi)); } }, 'Gợi ý'))),
      h('div', { class: 'choices' }, ...q.opts.map((o, i) => h('button', { class: 'choice', onclick: e => {
        const ok = i === q.a; e.currentTarget.classList.add(ok ? 'right' : 'wrong'); beep(ok);
        if (first) { first = false; save({ grade, unit: u.u, activity: 'story', item_index: qi, prompt: q.q, expected: picLabel(q.opts[q.a]), transcript: picLabel(o), engine: 'click', auto_score: ok ? 1 : 0, support_level: 0 }, null); }
        if (ok) setTimeout(() => (qi < st.quiz.length - 1 ? quiz(qi + 1) : done(grade, u, 'story')), 900);
        else setTimeout(ask, 500);
      } }, o)))));
    setTimeout(ask, 300);
  };
  mount(X.topbar(back(grade, u)), h('main', { class: 'center-page' },
    h('div', { class: 'big-emoji' }, '📖'), h('h2', {}, st.title), h('p', { class: 'hint' }, st.vi),
    h('p', {}, 'Em xem truyện và nghe các bạn nói chuyện nhé. Chưa cần hiểu hết từng từ: hãy nhìn hình để đoán.'),
    h('button', { class: 'big primary', onclick: () => { draw(-1); playPanel(); } }, '▶ Xem truyện')));
}

// Lớp 1-2: ô "Em nói theo" (câu mẫu hiện sẵn, chạm để nghe lại)
function kidSay(model, play) {
  return h('button', { class: 'kid-say', onclick: play }, h('span', { class: 'ks-ic' }, '🗣️'), h('span', {}, h('small', {}, 'Em nói theo:'), h('b', {}, model)), h('span', { class: 'ks-ic' }, '🔊'));
}

// Sau 2 lần máy chưa nhận ra: em vẫn đi tiếp, bài nói đã lưu để thầy cô nghe lại
const reviewMsg = () => h('p', { class: 'review-msg' }, '🎧 Không sao đâu! Thầy cô sẽ nghe lại bài nói của em. Em đi tiếp nhé.');

// ---------- Khung hội thoại dùng chung ----------
function chatBubble(side, pic, text, extra) {
  return h('div', { class: 'msg ' + side }, h('span', { class: 'av' }, pic), h('div', { class: 'tx' }, text, extra || null));
}

// ---------- 2. Nói chuyện với nhân vật (nhập vai) ----------
export function renderRoleplay(grade, u, st) {
  const log = [];        // các tin nhắn đã nói xong
  let ti = 0;
  const turn = () => {
    const t = st.talk[ti]; const who = t.who; let support = 0, tries = 0;
    const out = h('div', { class: 'result' });
    const hintBox = h('div', { class: 'hints' });
    const lucyLine = () => say(t.say, false, vo(st, who));
    // Lớp 1-2: bé chưa đọc tốt -> hiện sẵn câu mẫu, máy đọc câu hỏi rồi đọc câu mẫu để bé nói theo
    const kidModel = () => say(t.model);
    const askKid = async () => { await lucyLine(); await new Promise(r => setTimeout(r, 350)); await kidModel(); };
    const onDone = async r => {
      if (r.silent === true && !r.transcripts.length) { out.replaceChildren(h('p', { class: 'fb s0' }, '🔇 Máy chưa thu được tiếng của em. Em nói to hơn nhé.')); return; }
      tries++;
      const res = r.transcripts.length ? scoreAnswer(r.transcripts, { q: t.say, ideas: t.ideas, model: t.model }) : null;
      const sc = res ? res.score : null;
      const unsure = machineUnsure(res, r.transcripts, t.model);
      const note = reviewFor(sc, tries, unsure);
      await save({ grade, unit: u.u, activity: 'roleplay', item_index: ti, prompt: t.say, expected: t.model,
        transcript: res ? res.transcript : (r.transcripts[0] || null), alternatives: r.transcripts.length ? r.transcripts : null,
        engine: r.engine || 'none', auto_score: sc, support_level: support, duration_ms: r.durationMs,
        ...(note ? { teacher_note: note } : {}) }, r);
      const heard = (res && res.transcript) || r.transcripts[0];
      // hiểu được ý, hoặc máy không chấm được / máy nghe chưa chắc: em đi tiếp, thầy cô nghe lại sau
      if (sc == null || sc >= 0.6 || unsure) {
        beep(true);
        log.push(chatBubble('them', picOf(st, who), t.say), unsure
          ? chatBubble('me', '🙂', '🎤 Em đã nói xong!', h('span', { class: 'badge-review' }, '🎧 thầy cô nghe lại'))
          : chatBubble('me', '🙂', heard || '🎤 (đã ghi âm)', sc != null ? starsEl(stars(sc)) : null));
        if (unsure) toast('👂 Máy nghe chưa rõ lắm, thầy cô sẽ nghe lại. Em giỏi lắm!', 3500);
        log.push(chatBubble('them', picOf(st, who), t.reply));
        draw(true);
        await say(t.reply, false, vo(st, who));
        if (ti < st.talk.length - 1) { ti++; turn(); } else done(grade, u, 'roleplay');
        return;
      }
      beep(false);
      out.replaceChildren(h('div', { class: 'fb s0' },
        h('p', { class: 'msg' }, res && res.rejected === 'parrot' && !st.kid ? `🙂 Em vừa nhắc lại câu của ${who}. Em hãy trả lời ${who} nhé!` : `🤔 ${who} chưa hiểu em nói gì. Em thử lại nhé!`),
        heard ? h('p', { class: 'heard' }, 'Máy nghe được: “' + heard + '”') : null,
        tries >= 2 ? reviewMsg() : null,
        tries >= 2 ? h('div', { class: 'row center' },
          h('button', { class: 'hint', onclick: () => { support = 3; say(t.model); toast(t.model, 3500); } }, '🔊 Nghe câu mẫu'),
          h('button', { class: 'big primary', onclick: () => { log.push(chatBubble('them', picOf(st, who), t.say), chatBubble('me', '🙂', t.model + ' (câu mẫu)')); if (ti < st.talk.length - 1) { ti++; turn(); } else done(grade, u, 'roleplay'); } }, 'Đi tiếp ➜')) : null));
    };
    const draw = (waiting = false) => mount(X.topbar(back(grade, u)), h('main', {},
      h('div', { class: 'act-head' }, `🎭 Nói chuyện với ${who}`, h('span', { class: 'count' }, `${ti + 1}/${st.talk.length}`)),
      h('div', { class: 'bar' }, h('div', { style: `width:${(ti / st.talk.length) * 100}%` })),
      h('div', { class: 'chat' }, ...log.slice(-4),
        waiting ? null : chatBubble('them now', picOf(st, who), t.say, h('button', { class: 'mini', onclick: lucyLine }, '🔊'))),
      waiting ? null : h('div', {},
        t.board ? photoEl(t.board, t.point ?? -1)
          : t.photo ? h('div', {}, h('p', { class: 'tip' }, st.myPhotoLabel || '📷 Ảnh gia đình em'), photoEl(st.myPhoto, t.point)) : null,
        st.kid ? kidSay(t.model, kidModel) : h('div', { class: 'row hint-row' },
          h('button', { class: 'hint', onclick: () => { support = Math.max(support, 1); hintBox.replaceChildren(h('p', {}, '💡 ' + t.vi)); } }, 'Gợi ý 1'),
          h('button', { class: 'hint', onclick: () => { support = Math.max(support, 2); hintBox.replaceChildren(h('p', {}, '💡 ' + t.vi), h('p', { class: 'frame' }, '✏️ ' + t.frame)); } }, 'Gợi ý 2'),
          h('button', { class: 'hint', onclick: () => { support = 3; hintBox.replaceChildren(h('p', {}, '💡 ' + t.vi), h('p', { class: 'frame' }, '✏️ ' + t.frame), h('p', { class: 'model' }, '🔊 ' + t.model)); say(t.model); } }, 'Gợi ý 3')),
        hintBox, X.micButton(onDone, { model: () => t.model, onModel: () => { support = 3; } }), out)));
    draw();
    if (st.kid) support = 3;
    setTimeout(() => { const c = document.querySelector('.chat'); c && c.scrollIntoView({ block: 'end' }); (st.kid ? askKid : lucyLine)(); }, 300);
  };
  mount(X.topbar(back(grade, u)), h('main', { class: 'center-page' },
    h('div', { class: 'big-emoji' }, picOf(st, st.talk[0].who)), h('h2', {}, `Nói chuyện với ${st.talk[0].who}`),
    h('p', {}, st.talkIntro || `${st.talk[0].who} đến nhà em chơi và xem ảnh gia đình em. Em nghe bạn ấy hỏi rồi bấm micro để trả lời nhé.`),
    h('button', { class: 'big primary', onclick: turn }, '▶ Bắt đầu')));
}

// ---------- 3. Nhiệm vụ nghe: chạm đúng người trong ảnh ----------
export function renderFind(grade, u, st) {
  const f = st.find; let k = 0;
  const show = () => {
    const it = f.items[k]; let first = true;
    const speak = () => say(it.say, false, { voice: f.voice, pitch: f.pitch });
    const bubble = h('div', { class: 'tx' }, it.say, h('button', { class: 'mini', onclick: speak }, '🔊'));
    mount(X.topbar(back(grade, u)), h('main', {},
      h('div', { class: 'act-head' }, '🔍 ' + (f.title || 'Tìm người trong ảnh'), h('span', { class: 'count' }, `${k + 1}/${f.items.length}`)),
      h('div', { class: 'bar' }, h('div', { style: `width:${(k / f.items.length) * 100}%` })),
      h('p', { class: 'tip' }, f.intro),
      h('div', { class: 'chat' }, h('div', { class: 'msg them now' }, h('span', { class: 'av' }, f.pic), bubble)),
      photoEl(f.photo, -1, (i, el) => {
        const ok = i === it.a; el.classList.add(ok ? 'right' : 'wrong'); beep(ok);
        if (first) { first = false; save({ grade, unit: u.u, activity: 'task_find', item_index: k, prompt: it.say, expected: f.photo[it.a][1], transcript: f.photo[i][1], engine: 'click', auto_score: ok ? 1 : 0, support_level: 0 }, null); }
        if (ok) {
          bubble.replaceChildren(it.ok);
          say(it.ok, false, { voice: f.voice, pitch: f.pitch }).then(() => (k < f.items.length - 1 ? (k++, show()) : done(grade, u, 'task_find')));
        } else setTimeout(speak, 500);
      })));
    setTimeout(speak, 300);
  };
  mount(X.topbar(back(grade, u)), h('main', { class: 'center-page' },
    h('div', { class: 'big-emoji' }, '🔍'), h('h2', {}, 'Nhiệm vụ: ' + (f.title || 'Tìm người trong ảnh')), h('p', {}, f.intro),
    h('button', { class: 'big primary', onclick: show }, '▶ Bắt đầu')));
}

// ---------- 4. Nhiệm vụ nói: em chọn hình của mình rồi nói về từng hình ----------
// st.tell = { title, pickTitle, intro, items: [{ pic, en, vi, ideas? }], turns: [{ ask, frame, model, vi, ideas?, if?, ok? }], ok, end }
//   Trong turns: {en} = từ tiếng Anh, {a} = "a/an + từ", {vi} = nghĩa, {host} = tên nhân vật, {n}... = trường khác của hình; ideas: 'item' (mặc định) | 'num' | danh sách
//   if: 'he' | 'she' (chỉ hỏi với hình có he/she). Truyện cũ (Lớp 3 Unit 11) dùng people: tự đổi sang dạng này.
function tellSpec(T) {
  if (T.items) return T;
  return { title: 'Giới thiệu gia đình em', pickTitle: '📸 Ảnh gia đình em', intro: T.intro, items: T.people, ok: 'Oh, I see!', end: 'Thank you! I like your family!',
    turns: [{ ask: "Who's this?", model: "It's my {en}.", frame: "It's my ___.", vi: '{host} hỏi đây là ai ({vi} của em).' },
      { if: 'he', ask: 'How old is he?', ideas: 'num', model: "He's ten.", frame: "He's ___.", vi: '{host} hỏi {vi} em bao nhiêu tuổi.', ok: 'Wow! Nice!' },
      { if: 'she', ask: 'How old is she?', ideas: 'num', model: "She's ten.", frame: "She's ___.", vi: '{host} hỏi {vi} em bao nhiêu tuổi.', ok: 'Wow! Nice!' }] };
}
const article = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
export function fillTpl(str, it, host) {
  // {a} = "a/an + từ", {host} = tên nhân vật, {tên trường khác} = trường đó của hình (ví dụ {n} = tuổi)
  return String(str || '').replace(/\{a\}/g, it.a || article(it.en)).replace(/\{host\}/g, host).replace(/\{(\w+)\}/g, (m, k) => (it[k] != null ? it[k] : m));
}
export function renderTell(grade, u, st) {
  const T = tellSpec(st.tell); const host = st.tellHost || st.talk[0].who; const hp = vo(st, host);
  const picked = new Set();
  const choose = () => {
    const grid = h('div', { class: 'choices six' }, ...T.items.map((p, i) => h('button', { class: 'choice' + (picked.has(i) ? ' right' : ''), onclick: e => {
      picked.has(i) ? picked.delete(i) : picked.add(i); e.currentTarget.classList.toggle('right'); go.disabled = !picked.size;
    } }, p.pic, h('span', { class: 'cap' }, p.vi))));
    const go = h('button', { class: 'big primary', onclick: () => talk([...picked].sort((a, b) => a - b)) }, 'Xong, giới thiệu thôi ➜');
    go.disabled = !picked.size;
    mount(X.topbar(back(grade, u)), h('main', {},
      h('div', { class: 'act-head' }, T.pickTitle || ('📸 ' + T.title)), h('p', { class: 'tip' }, T.intro), grid, h('div', { class: 'nav' }, go)));
  };
  const talk = list => {
    const turns = [];
    list.forEach(i => {
      const it = T.items[i];
      T.turns.forEach((t, ti) => {
        if (t.if === 'he' && !it.he) return;
        if (t.if === 'she' && !it.she) return;
        const c = it.who && CAST[it.who];   // hình do một nhân vật nói (ví dụ bạn mới chào em): giọng và ảnh của nhân vật đó
        const nm = c ? c.name : host;
        const ideas = t.ideas === 'num' ? [[...NUMS, '/\\b\\d{1,2}\\b/']]
          : Array.isArray(t.ideas) ? t.ideas.map(alts => alts.map(x => fillTpl(x, it, nm)))
          : it.ideas || [[it.en.toLowerCase()]];
        turns.push({ voice: c ? { voice: c.voice, pitch: c.pitch } : hp, pic: c ? `art:story/cast/${it.who}-face` : picOf(st, host), name: nm,
          person: i, first: ti === 0, ask: fillTpl(t.ask, it, nm), ideas, model: fillTpl(t.model, it, nm), frame: fillTpl(t.frame, it, nm), vi: fillTpl(t.vi, it, nm), ok: t.ok || T.ok || 'Oh, I see!' });
      });
    });
    const people = list.map(i => [T.items[i].pic, T.items[i].en]);
    const passed = new Array(turns.length).fill(0);
    const doneSet = new Set();
    let k = 0;
    const step = () => {
      const t = turns[k]; let tries = 0, support = 0;
      const out = h('div', { class: 'result' });
      const hintBox = h('div', { class: 'hints' });
      const ask = () => say(t.ask, false, t.voice);
      const askKid = async () => { await ask(); await new Promise(r => setTimeout(r, 350)); await say(t.model); };
      if (st.kid) support = 3;
      const advance = () => { if (k < turns.length - 1) { k++; step(); } else finish(); };
      const onDone = async r => {
        if (r.silent === true && !r.transcripts.length) { out.replaceChildren(h('p', { class: 'fb s0' }, '🔇 Máy chưa thu được tiếng của em. Em nói to hơn nhé.')); return; }
        tries++;
        const res = r.transcripts.length ? scoreIdeas(r.transcripts, t.ideas) : null;
        const sc = res ? res.score : null;
        const unsure = machineUnsure(res, r.transcripts, t.model);
        const note = reviewFor(sc, tries, unsure);
        save({ grade, unit: u.u, activity: 'task_tell', item_index: 1 + k, prompt: t.ask + ' (' + T.items[t.person].vi + ')', expected: t.model,
          transcript: res ? res.transcript : (r.transcripts[0] || null), alternatives: r.transcripts.length ? r.transcripts : null,
          engine: r.engine || 'none', auto_score: sc, support_level: support, duration_ms: r.durationMs,
          ...(note ? { teacher_note: note } : {}) }, r);
        if (sc == null || sc >= 0.6 || unsure) {
          // máy không chấm được: vẫn tính là đã làm nhiệm vụ; máy nghe chưa chắc: em đi tiếp nhưng điểm máy giữ nguyên, thầy cô nghe lại
          passed[k] = sc == null ? 1 : sc; beep(true);
          if (t.first) doneSet.add(list.indexOf(t.person));
          out.replaceChildren(unsure ? h('div', { class: 'fb unsure' }, h('p', { class: 'msg' }, '👂 Em đã nói rồi, giỏi lắm! Máy nghe chưa rõ, thầy cô sẽ nghe lại.'))
            : h('div', { class: 'fb s3' }, h('p', { class: 'msg' }, '👍 ' + (res ? res.transcript : 'Đã ghi âm'))));
          await say(t.ok, false, t.voice);
          advance();
        } else {
          beep(false);
          out.replaceChildren(h('div', { class: 'fb s0' }, h('p', { class: 'msg' }, `🤔 ${t.name} chưa hiểu. Em thử lại nhé!`),
            res && res.transcript ? h('p', { class: 'heard' }, 'Máy nghe được: “' + res.transcript + '”') : null,
            tries >= 2 ? reviewMsg() : null,
            tries >= 2 ? h('button', { class: 'big primary', onclick: advance }, 'Đi tiếp ➜') : null));
        }
      };
      mount(X.topbar(back(grade, u)), h('main', {},
        h('div', { class: 'act-head' }, '📸 ' + T.title, h('span', { class: 'count' }, `${k + 1}/${turns.length}`)),
        h('div', { class: 'bar' }, h('div', { style: `width:${(k / turns.length) * 100}%` })),
        photoEl(people.map((p, i) => [p[0], p[1], doneSet.has(i) ? '✓' : null]), list.indexOf(t.person)),
        h('div', { class: 'chat' }, chatBubble('them now', t.pic, t.ask, h('button', { class: 'mini', onclick: ask }, '🔊'))),
        st.kid ? kidSay(t.model, () => say(t.model)) : h('div', { class: 'row hint-row' },
          h('button', { class: 'hint', onclick: () => { support = Math.max(support, 1); hintBox.replaceChildren(h('p', {}, '💡 ' + t.vi), h('p', { class: 'frame' }, '✏️ ' + t.frame)); } }, 'Gợi ý'),
          h('button', { class: 'hint', onclick: () => { support = 3; hintBox.replaceChildren(h('p', { class: 'model' }, '🔊 ' + t.model)); say(t.model); } }, 'Câu mẫu')),
        hintBox, X.micButton(onDone, { model: () => t.model, onModel: () => { support = 3; } }), out));
      setTimeout(st.kid ? askKid : ask, 300);
    };
    const finish = () => {
      const sc = passed.reduce((s, x) => s + x, 0) / turns.length;
      save({ grade, unit: u.u, activity: 'task_tell', item_index: 0, prompt: T.title + ': ' + list.map(i => T.items[i].vi).join(', '), expected: 'Hoàn thành nhiệm vụ',
        transcript: `Nói được ${passed.filter(Boolean).length}/${turns.length} lượt`, engine: 'task', auto_score: sc, support_level: 0 }, null);
      say(T.end || 'Thank you!', false, hp);
      done(grade, u, 'task_tell', h('div', { class: 'photo-wrap' }, photoEl(people.map(p => [p[0], p[1], '✓']), -1)));
    };
    step();
  };
  choose();
}

// ---------- 5. Từ mới trong câu ----------
export function renderWordCtx(grade, u, st) {
  let i = 0;
  const show = () => {
    const it = st.words[i]; const p = st.panels[it.panel];
    const out = h('div', { class: 'result' });
    const re = new RegExp('(' + it.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'i');
    const parts = it.s.split(re);
    let tries = 0;
    const onDone = async r => {
      if (r.silent === true && !r.transcripts.length) { out.replaceChildren(h('p', { class: 'fb s0' }, '🔇 Máy chưa thu được tiếng của em. Em nói to hơn nhé.')); return; }
      tries++;
      const res = r.transcripts.length ? scoreRepeat(r.transcripts, it.s) : null;
      const sc = res ? res.score : null;
      const unsure = machineUnsure(res, r.transcripts, it.s);
      out.replaceChildren(X.feedback(r, sc, null, res, tries, unsure));
      next.classList.add('pulse');
      const note = reviewFor(sc, tries, unsure);
      save({ grade, unit: u.u, activity: 'wordctx', item_index: i, prompt: it.s, expected: it.s,
        transcript: res ? res.transcript : (r.transcripts[0] || null), alternatives: r.transcripts.length ? r.transcripts : null,
        engine: r.engine || 'none', auto_score: sc, support_level: 0, duration_ms: r.durationMs,
        ...(note ? { teacher_note: note } : {}) }, r);
    };
    const next = h('button', { class: 'big primary', onclick: () => (i < st.words.length - 1 ? (i++, show()) : done(grade, u, 'wordctx')) }, i < st.words.length - 1 ? 'Tiếp theo ➜' : 'Hoàn thành ✓');
    const who = (p.lines.find(l => l[1] === it.s) || [''])[0];
    mount(X.topbar(back(grade, u)), h('main', {},
      h('div', { class: 'act-head' }, '🔤 Từ mới trong câu', h('span', { class: 'count' }, `${i + 1}/${st.words.length}`)),
      h('div', { class: 'bar' }, h('div', { style: `width:${(i / st.words.length) * 100}%` })),
      h('div', { class: 'card ctx', style: `background:${p.bg}` },
        p.img ? artBox(p) : p.photo ? photoEl(st.photo, p.point) : castEl(st, p),
        h('div', { class: 'en' }, who ? h('span', { class: 'who' }, picOf(st, who) + ' ') : null, ...parts.map(x => re.test(x) && x.toLowerCase() === it.w.toLowerCase() ? h('mark', {}, x) : x)),
        h('div', { class: 'vi' }, h('b', {}, it.w), ' = ', it.vi),
        h('div', { class: 'row' }, h('button', { class: 'sound', onclick: () => say(it.s, false, vo(st, who)) }, '🔊 Nghe câu'),
          h('button', { class: 'sound slow', onclick: () => say(it.s, true) }, '🐢 Chậm'),
          h('button', { class: 'sound', onclick: () => say(it.w) }, '🔊 Từ')),
        h('p', { class: 'tip' }, 'Nghe rồi bấm micro, nói lại cả câu.')),
      X.micButton(onDone, { model: () => ({ text: it.s, ...vo(st, who) }) }), out,
      h('div', { class: 'nav' }, i > 0 ? h('button', { class: 'big', onclick: () => { i--; show(); } }, '←') : null, next)));
    setTimeout(() => say(it.s, false, vo(st, who)), 300);
  };
  show();
}

// ---------- Kết thúc một bước ----------
function done(grade, u, act, extra) {
  const p = X.progress()[`${grade}-${u.u}`]; const a = p && p[act];
  const acts = actsOf(getStory(grade, u.u));
  const idx = acts.findIndex(x => x.key === act);
  const nextAct = acts[idx + 1];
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


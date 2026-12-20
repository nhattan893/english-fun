import { GRADES, getUnit } from '../content/units.js';
import { backend, summarize, flushOffline } from './backend.js';
import { say, beep, stopSpeaking, loadVoicePack, startTake, canRecord, canSpeak, inAppBrowser, isIOSDevice, playBlob, sayModel } from './speech.js';
import { scoreAnswer, scoreRepeat, scoreWord, stars, needsReview, machineUnsure, reviewFor, UNSURE_TAG } from './scorer.js';
import { h, mount, starsEl, toast, shuffle } from './ui.js';
// Trang giáo viên (nhiều file, ~200 KB) chỉ tải khi mở #/teacher: học sinh không phải tải phần này
const renderTeacher = () => import('./teacher.js').then(m => m.renderTeacher()).catch(e => { console.error(e); toast('Không tải được trang giáo viên. Kiểm tra mạng rồi tải lại trang nhé.', 4000); });
import { EXAM_GRADES } from '../content/exams.js';
import { initExam, renderExamList, renderExamSpeak, renderExamWrite } from './exam.js';
import { getStory, STORY_ACTS, actsOf, storyItemCount, loadStories, storiesReady, loadAllStories } from '../content/stories.js';
import { initStory, storySection, renderStory, renderRoleplay, renderFind, renderTell, renderWordCtx } from './story.js';
import { initUse, useSection, renderBranch, renderGap, renderHelp } from './use.js';
import { getProject } from '../content/projects.js';
import { initProject, projectCard, renderProject } from './project.js';
import { initProjectWrite, renderProjectWrite } from './project-write.js';
import { getWorld } from '../content/worlds.js';
import { celebrate } from './celebrate.js';
import { syncFeedbackFab, bannerSlot } from './feedback.js';
import { renderDriveCheck } from './drive-check.js';
import { startTimeLimit, stopTimeLimit, blocked as timeBlocked, renderRest } from './time-limit.js';
import { initWorld, worldHome, renderAvatarMaker, avatarMini, stopHeader } from './world.js';
import { ACTS, chooseWords, itemsOf, actScore as actScoreBase, unitScore as unitScoreBase, unitStars as unitStarsBase, UNIT_MAX } from './stars.js';
import { isRWAct, rwActsOf } from '../content/readwrite.js';
import { initRW, rwSection, renderRW } from './readwrite.js';
import { initTrophy, renderTrophy, trophyLink } from './trophy.js';
import { starBook } from './stars.js';

let progress = {};
let myRows = [];          // các lượt làm của em (để tính sao dự án, bài chờ chấm)
const state = { grade: Number(localStorage.getItem('eng_grade')) || 3, list: localStorage.getItem('eng_view') === 'list' };

// Khối lớp học sinh được học: do giáo viên chỉ định (1 đến 5). Chưa chỉ định thì học được tất cả.
function allowedGrades() {
  const st = backend.currentStudent();
  const g = st && Number(st.grade);
  return GRADES.some(x => x.grade === g) ? [g] : GRADES.map(x => x.grade);
}
const canOpen = grade => allowedGrades().includes(grade);

// ---------- Tiến độ (cách tính sao dùng chung: js/stars.js) ----------
const actScore = (grade, unit, act) => actScoreBase(progress, grade, unit, act);
const unitScore = (grade, unit) => unitScoreBase(progress, grade, unit);
const unitStars = (grade, unit) => unitStarsBase(progress, grade, unit);
function record(a) {
  const k = `${a.grade}-${a.unit}`;
  progress[k] = progress[k] || {};
  const act = (progress[k][a.activity] = progress[k][a.activity] || { items: {}, count: 0 });
  const sc = a.auto_score ?? 0.5; act.count++;
  if ((act.items[a.item_index] ?? -1) < sc) act.items[a.item_index] = sc;
}

// ---------- Khung trang ----------
function topbar(back) {
  const st = backend.currentStudent();
  return h('header', { class: 'top' },
    back ? h('a', { class: 'back', href: back }, '←') : h('span', { class: 'logo' }, '🦉'),
    h('div', { class: 'title' }, 'English Fun'),
    st ? trophyLink(starBook(progress, myRows).total) : null,
    st ? h('a', { class: 'me-link', href: '#/avatar', title: 'Nhân vật của em' }, avatarMini()) : null,
    st ? h('button', { class: 'who', onclick: async () => { if (confirm('Đăng xuất?')) { stopTimeLimit(); await backend.logout(); location.hash = '#/'; route(); } } }, st.name) : null);
}
// Mở web từ Zalo/Facebook: micro thường bị chặn. Nhắc mở bằng Safari/Chrome.
function inAppBanner() {
  if (!inAppBrowser && canRecord) return null;
  const app = isIOSDevice ? 'Safari' : 'Chrome';
  return h('div', { class: 'demo warn-mic' }, `⚠️ Trình duyệt này chưa cho ghi âm. Hãy bấm nút "…" hoặc "⋮" ở góc màn hình, chọn "Mở bằng ${app}" (hoặc chép địa chỉ web dán vào ${app}).`);
}
function demoBanner() {
  return backend.mode === 'demo' ? h('div', { class: 'demo' }, 'Đang ở chế độ dùng thử: bài làm chỉ lưu trên máy này.') : null;
}

// ---------- Đăng nhập học sinh ----------
function renderLogin() {
  const input = h('input', { class: 'code', maxlength: 8, placeholder: 'MÃ CỦA EM', autocomplete: 'off', autocapitalize: 'characters', inputmode: 'text' });
  const msg = h('p', { class: 'err' });
  const go = async () => {
    msg.textContent = '';
    if (!input.value.trim()) { msg.textContent = 'Em hãy nhập mã do thầy cô gửi nhé.'; return; }
    btn.disabled = true; btn.textContent = 'Đang vào...';
    try { await backend.studentLogin(input.value); await loadProgress(); flushOffline(backend).catch(console.warn); await startTimeLimit(route); location.hash = '#/'; route(); }
    catch (e) { msg.textContent = e.message === 'invalid_code' ? 'Mã chưa đúng. Em kiểm tra lại nhé!' : e.message === 'too_many_tries' ? 'Em nhập sai nhiều lần quá. Em đợi 1 tiếng rồi thử lại, hoặc nhờ thầy cô kiểm tra mã nhé.' : 'Có lỗi: ' + e.message; }
    finally { btn.disabled = false; btn.textContent = 'Vào học ➜'; }
  };
  input.addEventListener('keydown', e => e.key === 'Enter' && go());
  const btn = h('button', { class: 'big primary', onclick: go }, 'Vào học ➜');
  mount(h('div', { class: 'login' },
    h('div', { class: 'mascot' }, '🦉'),
    h('h1', {}, 'English Fun'),
    h('p', {}, 'Học tiếng Anh vui mỗi ngày'),
    demoBanner(), inAppBanner(),
    input, btn, msg,
    backend.mode === 'demo' ? h('p', { class: 'hint' }, 'Thử ngay với mã: DEMO') : null,
    h('a', { class: 'teacher-link', href: '#/teacher' }, 'Dành cho giáo viên')));
  input.focus();
}

// ---------- Trang chủ: chọn lớp, chọn unit ----------
function renderHome() {
  const allowed = allowedGrades();
  if (!allowed.includes(state.grade)) state.grade = allowed[0];
  const g = GRADES.find(x => x.grade === state.grade);
  const tabs = allowed.length === 1 ? h('div', { class: 'tabs' }, h('button', { class: 'on' }, 'Lớp ' + g.grade))
    : h('div', { class: 'tabs' }, ...GRADES.map(x =>
    h('button', { class: x.grade === state.grade ? 'on' : '', onclick: () => { state.grade = x.grade; localStorage.setItem('eng_grade', x.grade); loadStories(x.grade).then(renderHome); } }, 'Lớp ' + x.grade)));
  const grid = h('div', { class: 'units' }, ...g.units.map(u => {
    const us = unitStars(g.grade, u);
    return h('a', { class: 'unit' + (us.started ? ' started' : ''), href: `#/unit/${g.grade}/${u.u}` },
      h('div', { class: 'num' }, 'Unit ' + u.u, getStory(g.grade, u.u) ? h('span', { class: 'story-tag' }, '📖 Truyện') : null),
      h('div', { class: 'pic' }, (u.w.find(w => w[2]) || ['', '', '📘'])[2]),
      h('div', { class: 'name' }, u.t),
      us.started ? starsEl(us.total, UNIT_MAX) : h('span', { class: 'new' }, 'Chưa học'));
  }));
  const world = getWorld(g.grade);
  const viewBtn = world ? h('button', { class: 'view-toggle', onclick: () => { state.list = !state.list; localStorage.setItem('eng_view', state.list ? 'list' : 'map'); renderHome(); } },
    state.list ? '🗺️ Xem bản đồ' : '📋 Xem dạng danh sách') : null;
  const examLink = EXAM_GRADES.includes(g.grade) ? h('a', { class: 'exam-banner', href: '#/exams/' + g.grade },
    h('span', { class: 'ico' }, '📝'), h('div', {}, h('b', {}, 'Ôn thi Lớp ' + g.grade), h('div', { class: 'hint' }, 'Thi nói và thi viết · 4 đề giữa kỳ, cuối kỳ')), h('span', { class: 'go' }, '➜')) : null;
  if (world && !state.list) return worldHome(g.grade, g.units, { banners: [demoBanner(), inAppBanner(), bannerSlot()], tabs: allowed.length > 1 ? tabs : null, below: [examLink, viewBtn] });
  mount(topbar(), demoBanner(), inAppBanner(), bannerSlot(), h('main', {}, h('h2', { class: 'hello' }, `Chào ${backend.currentStudent().name}! Hôm nay học bài nào?`), tabs, examLink, viewBtn, grid));
}

// ---------- Trang unit ----------
function renderUnit(grade, n) {
  const u = getUnit(grade, n); if (!u) return renderHome();
  const st = getStory(grade, u.u);
  const pj = getProject(grade, u.u);
  mount(topbar('#/'), h('main', {},
    h('div', { class: 'unit-head' }, h('div', { class: 'num' }, `Lớp ${grade} · Unit ${u.u}`), h('h1', {}, u.t)),
    stopHeader(grade, u),
    unitStarBar(grade, u),
    // Khởi động đứng đầu: học từ và mẫu câu trước, rồi mới vào truyện (người dùng chọn 15/12).
    st ? h('div', { class: 'path-head warmup' }, h('div', { class: 'path-pic' }, '🔤'), h('div', {}, h('b', {}, 'Khởi động: Học từ và mẫu câu'), h('div', { class: 'hint' }, 'Làm trước để hiểu truyện dễ hơn'))) : null,
    h('div', { class: 'acts' + (st ? ' compact' : '') }, ...ACTS.map((a, i) => {
      const sc = actScore(grade, u, a.key);
      return h('a', { class: 'act', href: `#/act/${grade}/${n}/${a.key}` },
        h('div', { class: 'step' }, i + 1), h('div', { class: 'icon' }, a.icon),
        h('div', {}, h('div', { class: 'name' }, a.name), h('div', { class: 'en' }, a.en)),
        sc != null ? starsEl(stars(sc)) : h('span', { class: 'new' }, 'Bắt đầu'));
    })),
    st ? storySection(grade, u, st, actScore) : null,
    st ? useSection(grade, u, st, actScore) : null,
    rwSection(grade, u, actScore),
    pj ? projectCard(grade, u, pj, projectDone(grade, u)) : null));
}
// Dải "Sao của unit": 5 sao = 3 sao nghe-nói + 1 sao đọc + 1 sao viết (lớp 1-2: nhận mặt chữ, đọc theo)
function unitStarBar(grade, u) {
  const us = unitStars(grade, u);
  if (!us.parts.length) return null;
  const chip = (icon, name, got, max) => h('span', { class: 'usb-chip' + (got >= max ? ' full' : '') }, icon + ' ' + name + ' ', starsEl(got, max));
  return h('div', { class: 'unit-starbar' },
    h('div', { class: 'usb-total' }, h('b', {}, 'Sao của unit: '), starsEl(us.total, UNIT_MAX)),
    h('div', { class: 'usb-parts' }, chip('🎧', 'Nghe-nói', us.base, 3), ...us.parts.map(p => chip(p.icon, p.name, p.star, 1))));
}
const projectDone = (grade, u) => { const p = progress[`${grade}-${u.u}`] || {}; return { speak: !!p.project, write: !!p.project_write }; };

// ---------- Nút micro dùng chung ----------
// Sau mỗi lần nói, dưới micro hiện "Nghe lại giọng con" và "Nghe mẫu" để bé tự so và nói lại.
// Bé nói lại bao nhiêu lần cũng được, rồi chọn bản ưng nhất để nộp cho thầy cô (mặc định là bản mới nhất).
// Mọi lần nói vẫn được lưu (cho nghiên cứu); bản nộp chỉ được đánh dấu (attempts.chosen).
// opts.model: () => câu mẫu (chuỗi, hoặc { text, voice, pitch }); không có thì ẩn nút "Nghe mẫu" (ví dụ khi thi).
// opts.onModel: gọi khi bé bấm "Nghe mẫu" (ví dụ ghi nhận bé đã nghe câu trả lời mẫu).
let chooseOk = true;      // máy chủ chưa chạy SQL "chọn bản nộp" thì thôi không gửi nữa
function micButton(onDone, opts = {}) {
  let take = null;
  const takes = [];       // các lần nói có tiếng của câu này: { n, blob, id, sc, chosen }
  const label = h('span', {}, 'Bấm để nói');
  const btn = h('button', { class: 'mic' }, h('span', { class: 'ico' }, '🎤'), label);
  const panel = h('div', { class: 'replay' });
  const choose = (t, send = true) => {
    takes.forEach(x => { x.chosen = x === t; });
    draw();
    if (send && t.id && chooseOk) backend.chooseAttempt(t.id).catch(e => { if (e.message === 'need_sql') chooseOk = false; console.warn(e); });
  };
  const playMe = (t, el) => {
    el.classList.add('playing');
    playBlob(t.blob).then(ok => { el.classList.remove('playing'); if (ok === false) toast('Chưa phát lại được. Em thử bấm lần nữa nhé.'); });
  };
  const draw = () => {
    const last = takes[takes.length - 1];
    if (!last) { panel.replaceChildren(); return; }
    const m = opts.model && opts.model();
    const mt = m && (typeof m === 'string' ? { text: m } : m);
    const shown = takes.slice(-6);
    panel.replaceChildren(
      h('div', { class: 'replay-row' },
        h('button', { class: 'sound me', onclick: e => playMe(last, e.currentTarget) }, '▶️ Nghe lại giọng con'),
        mt && mt.text ? h('button', { class: 'sound', onclick: () => { opts.onModel && opts.onModel(); sayModel(mt.text, mt); } }, '🔊 Nghe mẫu') : null),
      takes.length < 2 ? h('p', { class: 'tip' }, 'Con nghe lại giọng mình. Chưa ưng thì bấm micro nói lại nhé!')
        : h('div', { class: 'takes' }, h('p', { class: 'tip' }, 'Con chọn bản ưng nhất để nộp cho thầy cô:'),
          ...shown.map(t => h('div', { class: 'take' + (t.chosen ? ' on' : '') },
            h('button', { class: 'mini', 'aria-label': 'Nghe lần ' + t.n, onclick: e => playMe(t, e.currentTarget) }, '▶️'),
            h('span', { class: 'n' }, 'Lần ' + t.n),
            t.unsure ? h('span', { class: 'hint', title: 'Thầy cô sẽ nghe lại' }, '🎧') : t.sc != null ? starsEl(stars(t.sc)) : h('span', { class: 'hint' }, '📨'),
            t.chosen ? h('span', { class: 'chosen' }, '✅ Bài nộp') : h('button', { class: 'small pick', onclick: () => choose(t) }, 'Nộp bản này')))));
  };
  const stop = async () => {
    if (!take) return;
    const t = take; take = null;
    btn.classList.remove('rec'); btn.classList.add('wait'); btn.disabled = true; label.textContent = 'Đang nghe...';
    const r = await t.stop();
    btn.classList.remove('wait'); btn.disabled = false; label.textContent = takes.length ? 'Nói lại' : 'Bấm để nói';
    if (!r) return;
    if (r.blob && r.blob.size && !(r.silent === true && !r.transcripts.length)) {
      const tk = { n: takes.length + 1, blob: r.blob, id: null, sc: null, chosen: false };
      takes.push(tk);
      label.textContent = 'Nói lại';
      choose(tk, false);
      // backend báo khi đã lưu: có mã lượt nói và điểm máy chấm; bản mới nhất là bản nộp nếu bé chưa chọn bản khác
      r.onSaved = row => { tk.id = row && row.id; tk.sc = row ? row.auto_score ?? null : null; tk.unsure = !!(row && String(row.teacher_note || '').includes(UNSURE_TAG)); if (tk.chosen) choose(tk); else draw(); };
    }
    onDone(r);
  };
  btn.addEventListener('click', async () => {
    if (take) return stop();
    if (!canRecord) { toast(inAppBrowser || isIOSDevice ? 'Máy này chưa ghi âm được ở đây. Hãy mở web bằng ' + (isIOSDevice ? 'Safari' : 'Chrome') + ' nhé.' : 'Máy này chưa ghi âm được. Em thử bằng Chrome hoặc Safari nhé.', 5000); return; }
    stopSpeaking();
    try {
      take = await startTake({ maxMs: 12000, onAutoStop: stop });
      btn.classList.add('rec'); label.textContent = 'Đang ghi... bấm để dừng';
    } catch (e) {
      take = null;
      toast(/denied|NotAllowed|Permission/i.test(e.name + e.message) ? (isIOSDevice ? 'Web chưa được dùng micro. Trên iPhone: vào Cài đặt > Safari > Micrô, chọn "Cho phép" (hoặc bấm "aA" trên thanh địa chỉ > Cài đặt trang web > Micrô), rồi tải lại trang.' : 'Em cần cho phép dùng micro (bấm "Cho phép") nhé.') : 'Không mở được micro: ' + e.message, 7000);
    }
  });
  const frag = document.createDocumentFragment();
  frag.append(btn, panel);
  return frag;
}

// Sau 2 lần máy chưa nhận ra: không để em bị kẹt. Bài nói đã lưu, thầy cô sẽ nghe lại và chấm.
const reviewMsg = () => h('p', { class: 'review-msg' }, '🎧 Không sao đâu! Thầy cô sẽ nghe lại bài nói của em. Em đi tiếp nhé.');

// Máy không chắc (câu nghe được gần giống câu mẫu theo âm, nhưng chưa đủ để chấm đạt): không báo "chưa đúng".
// Em được khen vì đã nói, đi tiếp; thầy cô nghe lại và chấm. Điểm máy vẫn giữ nguyên trong dữ liệu.
const unsureMsg = () => h('p', { class: 'review-msg' }, '🎧 Máy nghe chưa rõ lắm, nên thầy cô sẽ nghe lại bài nói của em. Em đi tiếp nhé!');
const unsureFb = () => {
  beep(true);
  return h('div', { class: 'fb unsure' }, h('div', { class: 'big-emoji' }, '👂'), h('p', { class: 'msg' }, 'Em đã nói rồi, giỏi lắm!'), unsureMsg());
};

function feedback(result, sc, extra, res, tries = 0, unsure = false) {
  const heard = (res && res.transcript) || result.transcripts[0];
  if (sc == null) {
    return h('div', { class: 'fb pending' }, h('div', { class: 'big-emoji' }, '📨'),
      h('p', {}, 'Đã lưu bài nói của em! Thầy cô sẽ nghe và chấm nhé.'));
  }
  if (unsure) return unsureFb();
  const n = stars(sc);
  const msg = n === 3 ? ['🎉', 'Tuyệt vời!'] : n === 2 && res && res.short ? ['👍', 'Đúng ý rồi! ' + (res.full ? `Em thử nói cả câu “${res.full}” để được 3 sao nhé.` : 'Em thử nói cả câu để được 3 sao nhé.')]
    : n === 2 ? ['👍', 'Giỏi lắm! Gần đúng rồi.'] : n === 1 ? ['💪', 'Cố lên! Em thử lại nhé.']
    : res && res.rejected === 'parrot' ? ['🙂', 'Em vừa đọc lại câu hỏi. Em hãy trả lời câu hỏi nhé!']
    : heard ? ['🙂', 'Chưa đúng rồi. Em nghe lại và thử lần nữa nhé.'] : ['🙂', 'Máy chưa nghe rõ. Em nói lại to hơn nhé.'];
  beep(n >= 2);
  return h('div', { class: 'fb s' + n }, h('div', { class: 'big-emoji' }, msg[0]), starsEl(n), h('p', { class: 'msg' }, msg[1]),
    heard ? h('p', { class: 'heard' }, 'Máy nghe được: “' + heard + '”') : null, extra || null, needsReview(sc, tries) ? reviewMsg() : null);
}

const speakBtn = (text, label = '🔊 Nghe') => h('button', { class: 'sound', onclick: () => say(text) }, label);
const slowBtn = text => h('button', { class: 'sound slow', onclick: () => say(text, true) }, '🐢 Chậm');

// Hình cho câu nhắc lại: lấy hình của từ mới đầu tiên có trong câu (giúp HS lớp 1-2 chưa đọc tốt)
function sentencePic(u, text) {
  const words = ' ' + text.toLowerCase().replace(/[^a-z0-9 -]+/g, ' ').replace(/\s+/g, ' ') + ' ';
  const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const hit = u.w.find(w => w[2] && !/^[A-Za-z\s.,-]+$/.test(w[2])   // bỏ qua "hình" chỉ là chữ cái
    && new RegExp(' ' + esc(w[0].toLowerCase().replace(/[^a-z0-9 -]+/g, ' ').trim()) + '(s|es)? ').test(words));
  return hit ? hit[2] : '🗣️';
}

// ---------- Hoạt động nói (từ mới / nhắc lại / trả lời) ----------
function renderSpeakAct(grade, u, act) {
  const items = act === 'words' ? u.w : act === 'repeat' ? u.s : u.q;
  let i = 0;
  const show = () => {
    const it = items[i];
    let support = 0, tries = 0;
    const out = h('div', { class: 'result' });
    let card, prompt, expected, speakText;
    if (act === 'words') {
      prompt = it[0]; expected = it[0]; speakText = it[0];
      card = h('div', { class: 'card word' }, h('div', { class: 'pic' }, it[2] || '🔤'), h('div', { class: 'en' }, it[0]), h('div', { class: 'vi' }, it[1]),
        h('div', { class: 'row' }, speakBtn(it[0]), slowBtn(it[0])));
    } else if (act === 'repeat') {
      prompt = it; expected = it; speakText = it;
      card = h('div', { class: 'card sentence' }, h('div', { class: 'pic' }, sentencePic(u, it)), h('div', { class: 'en' }, it),
        h('div', { class: 'row' }, speakBtn(it), slowBtn(it)), h('p', { class: 'tip' }, 'Nghe rồi bấm micro, nói lại câu này.'));
    } else {
      prompt = it.q; expected = it.model; speakText = it.q;
      const hintBox = h('div', { class: 'hints' });
      const hintBtns = h('div', { class: 'row hint-row' },
        h('button', { class: 'hint', onclick: () => { support = Math.max(support, 1); hintBox.replaceChildren(h('p', {}, '💡 ' + it.vi)); } }, 'Gợi ý 1'),
        h('button', { class: 'hint', onclick: () => { support = Math.max(support, 2); hintBox.replaceChildren(h('p', {}, '💡 ' + it.vi), h('p', { class: 'frame' }, '✏️ ' + it.frame)); } }, 'Gợi ý 2'),
        h('button', { class: 'hint', onclick: () => { support = 3; hintBox.replaceChildren(h('p', {}, '💡 ' + it.vi), h('p', { class: 'frame' }, '✏️ ' + it.frame), h('p', { class: 'model' }, '🔊 ' + it.model)); say(it.model); } }, 'Gợi ý 3'));
      card = h('div', { class: 'card question' }, h('div', { class: 'pic' }, it.pic || '💬'), h('div', { class: 'en' }, it.q),
        h('div', { class: 'row' }, speakBtn(it.q, '🔊 Nghe câu hỏi'), slowBtn(it.q)), hintBtns, hintBox);
    }
    const onDone = async r => {
      if (r.silent === true && !r.transcripts.length) {
        out.replaceChildren(h('div', { class: 'fb s0' }, h('div', { class: 'big-emoji' }, '🔇'),
          h('p', { class: 'msg' }, 'Máy chưa thu được tiếng của em. Em nói to, gần micro hơn rồi thử lại nhé.')));
        return;
      }
      tries++;
      let res = null;
      if (r.transcripts.length) {
        res = act === 'words' ? scoreWord(r.transcripts, it[0]) : act === 'repeat' ? scoreRepeat(r.transcripts, it) : scoreAnswer(r.transcripts, it);
      }
      const sc = res ? res.score : null;
      const unsure = machineUnsure(res, r.transcripts, act === 'words' ? it[0] : act === 'repeat' ? it : it.model);
      const extra = act === 'answer' && sc != null && sc < 1 && support < 3
        ? h('button', { class: 'hint', onclick: () => { support = 3; say(it.model); toast(it.model, 3500); } }, '🔊 Nghe câu mẫu') : null;
      out.replaceChildren(feedback(r, sc, extra, res, tries, unsure));
      const row = { grade, unit: u.u, activity: act, item_index: i, prompt, expected,
        transcript: res ? res.transcript : (r.transcripts[0] || null), alternatives: r.transcripts.length ? r.transcripts : null,
        engine: r.engine || 'none', auto_score: sc, support_level: support, duration_ms: r.durationMs };
      const note = reviewFor(sc, tries, unsure);
      if (note) row.teacher_note = note;
      record(row);
      next.classList.add('pulse');
      try { await backend.saveAttempt(row, r); } catch (e) { console.warn(e); toast('Chưa lưu được, em kiểm tra mạng nhé.'); }
    };
    const next = h('button', { class: 'big primary', onclick: () => { if (i < items.length - 1) { i++; show(); } else finish(); } }, i < items.length - 1 ? 'Tiếp theo ➜' : 'Hoàn thành ✓');
    const prev = i > 0 ? h('button', { class: 'big', onclick: () => { i--; show(); } }, '←') : null;
    mount(topbar(`#/unit/${grade}/${u.u}`),
      h('main', {}, h('div', { class: 'act-head' }, ACTS.find(a => a.key === act).icon + ' ' + ACTS.find(a => a.key === act).name, h('span', { class: 'count' }, `${i + 1}/${items.length}`)),
        h('div', { class: 'bar' }, h('div', { style: `width:${(i / items.length) * 100}%` })),
        card, micButton(onDone, { model: () => (act === 'words' ? it[0] : act === 'repeat' ? it : it.model), onModel: () => { if (act === 'answer') support = 3; } }), out, h('div', { class: 'nav' }, prev, next)));
    setTimeout(() => say(speakText), 300);
  };
  const finish = () => renderDone(grade, u, act);
  show();
}

// ---------- Nghe và chọn hình ----------
function renderChoose(grade, u) {
  const pool = chooseWords(u);
  const rounds = shuffle(pool);
  let r = 0;
  const show = () => {
    const target = rounds[r];
    const opts = shuffle([target, ...shuffle(pool.filter(x => x !== target)).slice(0, 3)]);
    let firstTry = true;
    const grid = h('div', { class: 'choices' }, ...opts.map(o => h('button', { class: 'choice' + (o.w[2] ? '' : ' text'), onclick: async e => {
      const ok = o === target;
      e.currentTarget.classList.add(ok ? 'right' : 'wrong'); beep(ok);
      if (firstTry) {
        firstTry = false;
        const row = { grade, unit: u.u, activity: 'choose', item_index: pool.indexOf(target), prompt: target.w[0], expected: target.w[0], transcript: o.w[0], engine: 'click', auto_score: ok ? 1 : 0, support_level: 0 };
        record(row); backend.saveAttempt(row, null).catch(console.warn);
      }
      if (ok) { setTimeout(() => { if (r < rounds.length - 1) { r++; show(); } else renderDone(grade, u, 'choose'); }, 900); }
      else setTimeout(() => say(target.w[0]), 500);
    } }, o.w[2] || o.w[0])));
    mount(topbar(`#/unit/${grade}/${u.u}`),
      h('main', {}, h('div', { class: 'act-head' }, '👂 Nghe và chọn hình', h('span', { class: 'count' }, `${r + 1}/${rounds.length}`)),
        h('div', { class: 'bar' }, h('div', { style: `width:${(r / rounds.length) * 100}%` })),
        h('div', { class: 'row center' }, h('button', { class: 'sound huge', onclick: () => say(target.w[0]) }, '🔊 Nghe'), slowBtn(target.w[0])),
        grid));
    setTimeout(() => say(target.w[0]), 400);
  };
  // lần đầu cần một cú chạm để trình duyệt cho phép phát âm thanh
  mount(topbar(`#/unit/${grade}/${u.u}`), h('main', { class: 'center-page' },
    h('div', { class: 'big-emoji' }, '👂'), h('h2', {}, 'Nghe và chọn hình đúng'),
    h('p', {}, 'Em nghe từ tiếng Anh, rồi chạm vào hình đúng.'),
    h('button', { class: 'big primary', onclick: show }, '▶ Bắt đầu')));
}

// ---------- Kết thúc hoạt động ----------
function renderDone(grade, u, act) {
  const sc = actScore(grade, u, act) ?? 0;
  const idx = ACTS.findIndex(a => a.key === act);
  // Xong phần khởi động thì đi tiếp sang truyện (nếu unit có truyện)
  const st = getStory(grade, u.u);
  const nextAct = ACTS[idx + 1] || (st ? actsOf(st)[0] : null);
  mount(topbar(`#/unit/${grade}/${u.u}`), h('main', { class: 'center-page' },
    h('div', { class: 'big-emoji' }, '🏆'), h('h2', {}, 'Em đã hoàn thành!'), starsEl(stars(sc)),
    h('div', { class: 'nav' },
      h('a', { class: 'big', href: `#/act/${grade}/${u.u}/${act}`, onclick: () => setTimeout(route, 0) }, '↻ Làm lại'),
      nextAct ? h('a', { class: 'big primary', href: `#/act/${grade}/${u.u}/${nextAct.key}` }, 'Tiếp: ' + nextAct.name + ' ➜')
              : h('a', { class: 'big primary', href: '#/' }, 'Chọn bài khác ➜'))));
  beep(true);
  if (sc >= 0.6) celebrate(stars(sc) === 3);
}

// ---------- Điều hướng ----------
async function loadProgress() {
  try { myRows = await backend.myAttempts(); progress = summarize(myRows); } catch (e) { console.warn(e); }
}

let allLoaded = false; const triedLoad = new Set();   // tải hỏng (mất mạng) thì vẫn mở trang, chỉ thiếu truyện
function route() {
  syncFeedbackFab();
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  // Truyện của từng lớp nằm ở file riêng: tải xong rồi mới dựng trang (giáo viên cần đủ mọi lớp cho báo cáo)
  if (parts[0] === 'teacher' && !allLoaded) return loadAllStories().then(() => { allLoaded = true; route(); });
  const need = parts[0] === 'unit' || parts[0] === 'act' ? [+parts[1]] : backend.currentStudent() ? [...new Set([...allowedGrades().slice(0, 1), state.grade])] : [];
  const missing = need.filter(g => !storiesReady(g) && !triedLoad.has(g));
  if (missing.length) return Promise.all(missing.map(loadStories)).then(() => { missing.forEach(g => triedLoad.add(g)); route(); });
  if (parts[0] === 'teacher') return renderTeacher();
  if (parts[0] === 'kiem-tra-drive') return renderDriveCheck(topbar);
  if (!backend.currentStudent()) return renderLogin();
  const rest = timeBlocked();                                   // hết giờ học: màn hình nghỉ
  if (rest) { stopSpeaking(); return renderRest(rest, topbar, route); }
  if (parts[0] === 'avatar') return renderAvatarMaker();
  if (parts[0] === 'thanh-tich') return renderTrophy();
  if ((parts[0] === 'exams' || parts[0] === 'exam') && !(canOpen(+parts[1]) && EXAM_GRADES.includes(+parts[1]))) {
    history.replaceState(null, '', '#/'); return renderHome();
  }
  if (parts[0] === 'exams') return renderExamList(+parts[1], allowedGrades().filter(g => EXAM_GRADES.includes(g)));
  if (parts[0] === 'exam') {
    const ok = parts[3] === 'write' ? renderExamWrite(+parts[1], +parts[2]) : renderExamSpeak(+parts[1], +parts[2]);
    if (!ok) { history.replaceState(null, '', '#/exams/' + parts[1]); return renderExamList(+parts[1], allowedGrades().filter(g => EXAM_GRADES.includes(g))); }
    return;
  }
  if ((parts[0] === 'unit' || parts[0] === 'act') && !canOpen(+parts[1])) {
    toast('Bài này không thuộc lớp của em. Em học bài Lớp ' + allowedGrades()[0] + ' nhé!', 3500);
    history.replaceState(null, '', '#/'); return renderHome();
  }
  if ((parts[0] === 'unit' || parts[0] === 'act') && getUnit(+parts[1], +parts[2])) loadVoicePack(`${+parts[1]}-${+parts[2]}`);   // giọng đọc tạo sẵn của unit (nếu có)
  if (parts[0] === 'unit') return renderUnit(+parts[1], +parts[2]);
  if (parts[0] === 'act') {
    const grade = +parts[1], u = getUnit(grade, +parts[2]);
    if (!u) return renderHome();
    if (parts[3] === 'choose') return renderChoose(grade, u);
    if (isRWAct(parts[3])) return rwActsOf(grade, u.u).some(a => a.key === parts[3]) ? renderRW(grade, u, parts[3]) : renderUnit(grade, u.u);
    if (parts[3] === 'project_write') { const pj = getProject(grade, u.u); return pj && pj.writing ? renderProjectWrite(grade, u, pj) : renderUnit(grade, u.u); }
    if (parts[3] === 'project') { const pj = getProject(grade, u.u); return pj ? renderProject(grade, u, pj) : renderUnit(grade, u.u); }
    const st = getStory(grade, u.u);
    const storyR = { story: renderStory, roleplay: renderRoleplay, task_find: renderFind, task_tell: renderTell, wordctx: renderWordCtx,
      use_branch: st && st.use && st.use.branch ? renderBranch : null, use_gap: st && st.use && st.use.gap ? renderGap : null, use_help: st && st.use && st.use.help ? renderHelp : null }[parts[3]];
    if (storyR) return st ? storyR(grade, u, st) : renderUnit(grade, u.u);
    if (!ACTS.some(a => a.key === parts[3])) return renderUnit(grade, u.u);
    return renderSpeakAct(grade, u, parts[3]);
  }
  renderHome();
}

initStory({ topbar, micButton, feedback, record, progress: () => progress, storyCount: (grade, u, act) => itemsOf(u, act, grade) });
initUse({ topbar, micButton, record, progress: () => progress, storyCount: (grade, u, act) => itemsOf(u, act, grade) });
initProject({ topbar, record });
initProjectWrite({ topbar, record });
initRW({ topbar, micButton, record, progress: () => progress, itemsOf: (grade, u, act) => itemsOf(u, act, grade) });
initWorld({ topbar, unitScore, unitStars, stars, student: () => backend.currentStudent() });
initTrophy({ topbar, book: () => starBook(progress, myRows), refresh: rows => { myRows = rows; progress = summarize(rows); } });
initExam({ topbar, micButton, feedback, record, progress: () => progress, banners: () => [demoBanner(), inAppBanner()].filter(Boolean) });
window.addEventListener('hashchange', route);
window.addEventListener('online', () => { if (backend.currentStudent()) flushOffline(backend).catch(console.warn); });
(async () => {
  try { await backend.init(); } catch (e) { console.error(e); }
  if (backend.currentStudent()) {
    try { await backend.refreshStudent(); } catch (e) { console.warn(e); }   // lấy khối lớp mới nhất
    if (backend.currentStudent()) { await loadProgress(); flushOffline(backend).catch(console.warn); await startTimeLimit(route); }
  }
  if (!canSpeak) toast('Máy này chưa đọc được tiếng Anh. Em thử bằng Chrome nhé.', 4000);
  route();
})();

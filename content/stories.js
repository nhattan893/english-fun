// HỌC THEO NGỮ CẢNH (bản mẫu 12/2026): mỗi unit có một câu chuyện và các hoạt động dùng ngôn ngữ thật.
// Thứ tự học: 1) xem truyện, hiểu qua hình  2) nói chuyện với nhân vật  3) nhiệm vụ nghe  4) nhiệm vụ nói
// 5) từ mới, luôn nằm trong câu của truyện. Phần luyện tập cũ của unit vẫn giữ ở mục "Luyện thêm".
//
// Mỗi câu chuyện, theo khóa "lớp-unit":
//   cast:   nhân vật { tên: { pic: hình, voice: giọng đọc tạo sẵn (tools/voices/voices.json), pitch: độ cao giọng máy đọc dự phòng (trẻ em cao hơn) } }
//   photo:  (tuỳ chọn) bức ảnh dùng trong truyện: danh sách người [hình, tên tiếng Anh, tuổi (có thể bỏ trống)]
//   panels: các khung truyện { bg: màu nền, img: tranh của khung (tools/make-story-art.mjs; có img thì không dùng scene/show), scene: đồ vật trang trí, show: nhân vật xuất hiện,
//           photo: true nếu khung có bức ảnh, point: số thứ tự người đang được chỉ trong ảnh,
//           lines: [người nói, câu tiếng Anh, nghĩa tiếng Việt] ("" là người dẫn truyện) }
//   quiz:   câu hỏi hiểu truyện, chạm vào hình đúng { q, vi, opts: [hình...], a: số thứ tự đáp án }
//   talk:   hội thoại nhập vai: nhân vật nói, học sinh đáp
//           { who, say, vi (tình huống), point (người trong ảnh của em), frame, model, ideas, reply (nhân vật đáp lại) }
//   find:   nhiệm vụ nghe: nhân vật nói, em chạm đúng người trong ảnh { who, photo, items: [{ say, a, ok }] }
//   tell:   nhiệm vụ nói: em chọn người trong gia đình rồi giới thiệu từng người
//   words:  từ mới trong câu { w, vi, s (câu trong truyện), panel (khung truyện có câu đó) }

// Bóng nói trên tranh (spots): chỗ đặt bóng của từng nhân vật, tính theo tranh 400 x 250.
//   x, w: mép trái và bề rộng bóng; top: mép trên, hoặc bot: mép dưới (bóng mọc lên phía trên đầu);
//   tip: điểm đuôi bóng chỉ vào (đầu nhân vật). Người dẫn truyện ('') hiện thành ô chữ vàng, không có đuôi.
// Khung 1-5: ảnh treo kín phía trên nên bóng nằm ở khoảng trống giữa Ben và Lucy, đuôi chỉ sang hai bên.
const S_WALL = { Ben: { x: 104, w: 196, top: 160, tip: [90, 166] }, Lucy: { x: 104, w: 196, top: 160, tip: [312, 172] } };

import { CAST } from './cast.js';
import { PROJECTS } from './projects.js';

export const STORIES = {
  '3-11': {
    title: "Lucy's family photo", vi: 'Bức ảnh gia đình của Lucy',
    cast: {
      '':    { pic: '📖', pitch: 1, voice: 'teacher' },
      Lucy:  { pic: 'art:story/3-11/lucy-face', pitch: 1.35, voice: 'lucy' },
      Ben:   { pic: 'art:story/3-11/ben-face', pitch: 1.15, voice: 'ben' },
      Tom:   { pic: 'art:story/3-11/tom-face', pitch: 0.95, voice: 'tom' },
    },
    // Ảnh trong truyện không ghi tuổi (để câu hỏi "Who is fourteen?" không bị lộ đáp án)
    photo: [['art:story/3-11/father', 'father'], ['art:story/3-11/mother', 'mother'], ['art:story/3-11/tom', 'brother'], ['art:story/3-11/anna', 'sister'], ['art:story/3-11/kitty', 'cat']],
    panels: [
      { bg: '#ffe9d6', img: 'art:story/3-11/p0', spots: { '': { x: 8, w: 230, top: 8 }, Ben: { x: 10, w: 180, bot: 92, tip: [118, 110] }, Lucy: { x: 200, w: 192, bot: 96, tip: [262, 114] } },
        scene: '🛋️ 🪴 🖼️', show: ['Lucy', 'Ben'],
        lines: [['', "Ben is at Lucy's house.", 'Ben đến nhà Lucy chơi.'],
                ['Lucy', 'Look, Ben! This is my family photo.', 'Xem này Ben! Đây là ảnh gia đình mình.'],
                ['Ben', 'Wow! Nice photo!', 'Ồ! Ảnh đẹp quá!']] },
      { bg: '#e3f0ff', img: 'art:story/3-11/p1', spots: S_WALL, show: ['Ben', 'Lucy'], photo: true, point: 0,
        lines: [['Ben', "Who's this?", 'Đây là ai?'],
                ['Lucy', "It's my father.", 'Đó là bố mình.']] },
      { bg: '#fde4ef', img: 'art:story/3-11/p2', spots: S_WALL, show: ['Ben', 'Lucy'], photo: true, point: 1,
        lines: [['Ben', "And who's that?", 'Còn kia là ai?'],
                ['Lucy', "It's my mother.", 'Đó là mẹ mình.']] },
      { bg: '#e4f7e9', img: 'art:story/3-11/p3', spots: S_WALL, show: ['Ben', 'Lucy'], photo: true, point: 2,
        lines: [['Ben', "Who's this boy?", 'Bạn trai này là ai?'],
                ['Lucy', "It's my brother, Tom.", 'Đó là anh trai mình, anh Tom.'],
                ['Ben', 'How old is he?', 'Anh ấy bao nhiêu tuổi?'],
                ['Lucy', "He's fourteen.", 'Anh ấy mười bốn tuổi.']] },
      { bg: '#fff6d6', img: 'art:story/3-11/p4', spots: S_WALL, show: ['Ben', 'Lucy'], photo: true, point: 3,
        lines: [['Ben', "Who's that girl?", 'Bạn gái kia là ai?'],
                ['Lucy', "It's my sister, Anna.", 'Đó là chị gái mình, chị Anna.'],
                ['Ben', 'How old is she?', 'Chị ấy bao nhiêu tuổi?'],
                ['Lucy', "She's twelve.", 'Chị ấy mười hai tuổi.']] },
      { bg: '#efe6ff', img: 'art:story/3-11/p5', spots: S_WALL, show: ['Ben', 'Lucy'], photo: true, point: 4,
        lines: [['Ben', "And who's this?", 'Còn đây là ai?'],
                ['Lucy', "Ha ha! It's my cat, Kitty!", 'Ha ha! Đó là con mèo của mình, bé Kitty!'],
                ['Ben', 'Ha ha! Hello, Kitty!', 'Ha ha! Chào Kitty!']] },
      { bg: '#ffe9d6', img: 'art:story/3-11/p6', spots: { Ben: { x: 8, w: 172, bot: 96, tip: [90, 110] }, Lucy: { x: 96, w: 176, bot: 104, tip: [170, 120] }, Tom: { x: 192, w: 200, bot: 84, tip: [322, 100] } },
        scene: '🚪 🛋️ 🐱', show: ['Lucy', 'Ben', 'Tom'],
        lines: [['Tom', 'Hello, Ben!', 'Chào Ben!'],
                ['Ben', "Hi, Tom! You're fourteen!", 'Chào anh Tom! Anh mười bốn tuổi!'],
                ['Tom', 'Yes, I am!', 'Đúng rồi!']] },
    ],
    quiz: [
      { q: 'Who is fourteen?', vi: 'Ai mười bốn tuổi?', opts: ['art:story/3-11/father', 'art:story/3-11/mother', 'art:story/3-11/tom', 'art:story/3-11/anna'], a: 2 },
      { q: 'Who is twelve?', vi: 'Ai mười hai tuổi?', opts: ['art:story/3-11/tom', 'art:story/3-11/anna', 'art:story/3-11/mother', 'art:story/3-11/kitty'], a: 1 },
      { q: "Who is Lucy's father?", vi: 'Ai là bố của Lucy?', opts: ['art:story/3-11/tom', 'art:story/3-11/father', 'art:story/3-11/kitty', 'art:story/3-11/ben'], a: 1 },
      { q: 'Who is Kitty?', vi: 'Kitty là ai?', opts: ['art:story/3-11/anna', 'art:story/3-11/mother', 'art:story/3-11/kitty', 'art:story/3-11/tom'], a: 2 },
    ],
    // Lucy hỏi em về bức ảnh gia đình của EM
    myPhoto: [['art:story/3-11/fam-father', 'father'], ['art:story/3-11/fam-mother', 'mother'], ['art:story/3-11/fam-sister', 'sister', 12], ['art:story/3-11/me', 'me']],
    talk: [
      { who: 'Lucy', say: "Hi! I'm Lucy. What's your name?", vi: 'Lucy chào và hỏi tên em.',
        frame: "My name's ___.", model: "My name's Mai.", ideas: [['my name', 'name is', '/\\bi am\\b/']],
        reply: 'Nice to meet you!' },
      { who: 'Lucy', say: 'Is this your family photo?', vi: 'Lucy nhìn thấy ảnh gia đình em. Em trả lời: đúng rồi.', photo: true,
        frame: 'Yes, it ___.', model: 'Yes, it is.', ideas: [['yes']],
        reply: 'Wow! Nice photo!' },
      { who: 'Lucy', say: "Who's this?", vi: 'Lucy chỉ vào bố em.', photo: true, point: 0,
        frame: "It's my ___.", model: "It's my father.", ideas: [['father', 'dad', 'daddy']],
        reply: 'Oh, your father! Hello!' },
      { who: 'Lucy', say: "And who's that?", vi: 'Lucy chỉ vào mẹ em.', photo: true, point: 1,
        frame: "It's my ___.", model: "It's my mother.", ideas: [['mother', 'mom', 'mum', 'mommy', 'mummy']],
        reply: 'Your mother! She is nice.' },
      { who: 'Lucy', say: "Who's this girl?", vi: 'Lucy chỉ vào chị gái em.', photo: true, point: 2,
        frame: "It's my ___.", model: "It's my sister.", ideas: [['sister']],
        reply: 'Oh, your sister!' },
      { who: 'Lucy', say: 'How old is she?', vi: 'Lucy hỏi chị gái em bao nhiêu tuổi (nhìn số trên ảnh).', photo: true, point: 2,
        frame: "She's ___.", model: "She's twelve.", ideas: [['twelve', '12']],
        reply: 'Twelve! My sister is twelve, too!' },
      { who: 'Lucy', say: 'I like your family. Goodbye!', vi: 'Lucy chào tạm biệt em.',
        frame: '___!', model: 'Goodbye, Lucy!', ideas: [['bye', 'goodbye', 'see you', 'thank']],
        reply: 'Bye bye!' },
    ],
    find: {
      who: 'Nam', pic: 'art:story/3-11/nam-face', pitch: 1.2, voice: 'nam', intro: 'Nam cho em xem ảnh gia đình bạn ấy. Nghe Nam nói rồi chạm vào đúng người.',
      photo: [['art:story/3-11/nam-father', 'father'], ['art:story/3-11/nam-mother', 'mother'], ['art:story/3-11/nam-brother', 'brother'], ['art:story/3-11/nam-sister', 'sister'], ['art:story/3-11/nam', 'Nam']],
      items: [
        { say: 'This is my family. Find my mother!', a: 1, ok: "Yes! It's my mother." },
        { say: 'My brother is fourteen. Find my brother!', a: 2, ok: "Yes! He's fourteen." },
        { say: 'My sister is twelve. Find my sister!', a: 3, ok: "That's right! She's twelve." },
        { say: 'Find my father!', a: 0, ok: "Yes! It's my father." },
        { say: "And I'm eight. Find me!", a: 4, ok: "Ha ha! That's me!" },
      ],
    },
    tell: {
      intro: 'Em làm ảnh gia đình mình rồi giới thiệu cho Lucy nhé! Chạm để chọn những người trong gia đình em.',
      people: [
        { pic: 'art:story/3-11/fam-father', en: 'father', vi: 'bố', ideas: [['father', 'dad', 'daddy']] },
        { pic: 'art:story/3-11/fam-mother', en: 'mother', vi: 'mẹ', ideas: [['mother', 'mom', 'mum', 'mommy', 'mummy']] },
        { pic: 'art:story/3-11/fam-brother', en: 'brother', vi: 'anh trai', ideas: [['brother']], he: true },
        { pic: 'art:story/3-11/fam-lbrother', en: 'brother', vi: 'em trai', ideas: [['brother']], he: true },
        { pic: 'art:story/3-11/fam-sister', en: 'sister', vi: 'chị gái', ideas: [['sister']], she: true },
        { pic: 'art:story/3-11/fam-baby', en: 'sister', vi: 'em gái', ideas: [['sister']], she: true },
      ],
    },
    words: [
      { w: 'family', vi: 'gia đình', s: 'This is my family photo.', panel: 0 },
      { w: 'photo', vi: 'bức ảnh', s: 'Wow! Nice photo!', panel: 0 },
      { w: 'father', vi: 'bố', s: "It's my father.", panel: 1 },
      { w: 'mother', vi: 'mẹ', s: "It's my mother.", panel: 2 },
      { w: 'brother', vi: 'anh, em trai', s: "It's my brother, Tom.", panel: 3 },
      { w: 'fourteen', vi: 'mười bốn', s: "He's fourteen.", panel: 3 },
      { w: 'sister', vi: 'chị, em gái', s: "It's my sister, Anna.", panel: 4 },
      { w: 'twelve', vi: 'mười hai', s: "She's twelve.", panel: 4 },
    ],
  },
};

export const getStory = (grade, unit) => STORIES[`${grade}-${unit}`] || null;

// ---------- Truyện của các unit khác: mỗi lớp một file, chỉ tải khi cần (đỡ nặng cho điện thoại) ----------
// content/stories-g3.js ... mỗi file xuất STORIES (truyện) và PROJECTS (dự án cuối unit) của lớp đó.
// Truyện mới viết gọn: cast: ['mai', 'ben'] (mã nhân vật trong content/cast.js), khung có art (xem js/story-layout.js).
const LOADERS = {
  1: () => import('./stories-g1.js'), 2: () => import('./stories-g2.js'),
  3: () => import('./stories-g3.js'),
  4: () => import('./stories-g4.js'), 5: () => import('./stories-g5.js'),
};
const loaded = {}, ready = new Set();
export const storyGrades = Object.keys(LOADERS).map(Number);
export function loadStories(grade) {
  if (!LOADERS[grade]) return Promise.resolve();
  if (!loaded[grade]) loaded[grade] = LOADERS[grade]().then(m => {
    for (const [k, st] of Object.entries(m.STORIES || {})) STORIES[k] = normalizeStory(k, st);
    Object.assign(PROJECTS, m.PROJECTS || {});
    ready.add(grade);
  }).catch(e => { console.warn('Chưa tải được truyện lớp ' + grade, e); delete loaded[grade]; });
  return loaded[grade];
}
export const storiesReady = grade => !LOADERS[grade] || ready.has(grade);
export const loadAllStories = () => Promise.all(storyGrades.map(loadStories));

// Chuẩn hóa truyện viết gọn: cast dạng danh sách mã -> { tên: { pic, voice, pitch, id } }; khung có art -> img
export function normalizeStory(key, st) {
  if (Array.isArray(st.cast)) {
    const cast = { '': { pic: '📖', pitch: 1, voice: 'teacher' } }, names = {};
    for (const id of st.cast) {
      const c = CAST[id]; if (!c) continue;
      cast[c.name] = { pic: `art:story/cast/${id}-face`, voice: c.voice, pitch: c.pitch, id };
      names[id] = c.name;
    }
    st.cast = cast; st.names = names;
  }
  if (+key.split('-')[0] <= 2) st.kid = true;   // Lớp 1-2: bản rút gọn cho bé (nói theo câu mẫu, chạm hình)
  if (st.kid && !st.kidScaled) {   // đồ vật trên tranh to hơn cho bé dễ thấy
    st.kidScaled = true;
    st.panels.forEach(p => (p.art && p.art.props || []).forEach(pr => { pr[3] = Math.round((pr[3] || 44) * 1.35); }));
  }
  st.panels.forEach((p, i) => { if (p.art && !p.img) p.img = `art:story/${key}/p${i}`; });
  if (st.find && st.find.who && !st.find.pic) {
    const c = CAST[st.find.who];
    if (c) Object.assign(st.find, { pic: `art:story/cast/${st.find.who}-face`, voice: c.voice, pitch: c.pitch, who: c.name });
  }
  return st;
}

// Các bước học theo ngữ cảnh (khóa "activity" lưu trong bảng attempts)
export const STORY_ACTS = [
  { key: 'story',     icon: '📖', name: 'Xem truyện',               en: 'Story' },
  { key: 'roleplay',  icon: '🎭', name: 'Nói chuyện với Lucy',      en: 'Talk' },
  { key: 'task_find', icon: '🔍', name: 'Nhiệm vụ: Tìm người trong ảnh', en: 'Listening task' },
  { key: 'task_tell', icon: '📸', name: 'Nhiệm vụ: Giới thiệu gia đình em', en: 'Speaking task' },
  { key: 'wordctx',   icon: '🔤', name: 'Từ mới trong câu',         en: 'Words in sentences' },
];
// Tên các bước theo từng truyện (st.acts ghi đè tên mặc định), ví dụ acts: { task_find: 'Nhiệm vụ: Tìm đồ vật' }
export function actsOf(st) {
  const o = (st && st.acts) || {};
  return STORY_ACTS.map(a => ({ ...a, name: o[a.key] || (a.key === 'roleplay' && st ? 'Nói chuyện với ' + st.talk[0].who : a.name) }));
}
export const STORY_ACT_NAMES = { story: 'Hiểu truyện', roleplay: 'Nhập vai', task_find: 'Nhiệm vụ nghe', task_tell: 'Nhiệm vụ nói', wordctx: 'Từ trong câu' };

// Số mục của mỗi bước (để tính tiến độ)
export function storyItemCount(st, act) {
  if (!st) return 0;
  return act === 'story' ? st.quiz.length : act === 'roleplay' ? st.talk.length : act === 'task_find' ? st.find.items.length
    : act === 'task_tell' ? 1 : act === 'wordctx' ? st.words.length : 0;
}
export function storyItemText(st, act, i) {
  try {
    if (act === 'story') return st.quiz[i].q;
    if (act === 'roleplay') return st.talk[i].say;
    if (act === 'task_find') return st.find.items[i].say;
    if (act === 'task_tell') return i === 0 ? (st.tell.title || 'Giới thiệu gia đình em') + ' (hoàn thành nhiệm vụ)' : ((st.tell.turns && st.tell.turns[0].ask) || "Who's this?");
    if (act === 'wordctx') return st.words[i].s;
  } catch { /* nội dung đã sửa */ }
  return '';
}

// Công cụ nhỏ dùng chung khi viết truyện và dự án cho các lớp (content/stories-g*.js).
export const P = id => `art:story/cast/${id}`;   // ảnh một nhân vật (content/cast.js)
export const HI = [['hi', 'hello']], YES = [['yes']], NO = [['no', 'not']];

// Dự án viết gọn: mk() điền sẵn phần giống nhau (số câu, thời lượng, mẹo viết) theo khuôn Lớp 3 Unit 11
export const TIPS = ['Viết hoa chữ cái đầu câu.', 'Cuối câu có dấu chấm (.).', 'Vẽ thêm tranh bên cạnh bài viết cho đẹp.'];
const STK = ['❤️', '🌟', '⭐', '✨', '🌈', '🌸', '🌻', '🎈', '🎀', '😊'];
export function mk(o) {
  const [pAsk, pTip] = o.photo, [wAsk, frames, bank, example, keys] = o.write, [sAsk, steps] = o.present, W = o.writing;
  return {
    title: o.title, vi: o.vi, icon: o.icon, intro: o.intro,
    photo: { ask: pAsk, tip: pTip },
    write: { ask: wAsk, min: 2, frames, bank, example, ideas: [keys.map(k => new RegExp('\\b' + k, 'i'))] },   // từ khóa khớp theo đầu từ (sing -> singing)
    present: { ask: sAsk, maxSec: 60, video: true, steps },
    writing: { title: W.title, vi: W.vi, icon: '✍️', task: { en: W.task[0], vi: W.task[1] }, guide: W.guide.map(([en, vi]) => ({ en, vi })),
      frames: W.frames, bank: W.bank, example: W.example, tips: W.tips || TIPS, stickers: [...W.stickers, ...STK] },
  };
}


// ===== Lớp 1-2: bản rút gọn cho bé (bé chưa đọc tốt): viết gọn một unit =====
// kid({ title, vi, cast, panels, quiz, host, intro?, talk: [[câu hỏi, câu mẫu, ideas, board?, gợi ý TV?]],
//   find: { who, title, intro?, photo, items: [[câu, đáp án]] }, tell: { title, items: [[pic, en, vi, thêm?]], ask, model, vi?, ideas? },
//   words: [[từ, nghĩa, câu, khung]], acts? })
const OKS = ['Good job!', 'Great!', 'Yes!', 'Well done!', 'Super!'];
export function kid(o) {
  const host = o.host;
  return {
    title: o.title, vi: o.vi, cast: o.cast, panels: o.panels, quiz: o.quiz,
    talkIntro: o.intro || `${host} nói chuyện với em. Em nghe rồi bấm micro, nói theo câu mẫu nhé.`,
    talk: o.talk.map(([say, model, ideas, board, vi], i) => ({ who: host, say, vi: vi || '', frame: model, model, ideas, reply: OKS[i % OKS.length],
      ...(board ? { board, point: board.length > 1 ? board.length - 1 : 0 } : {}) })),
    find: { who: o.find.who, title: o.find.title, intro: o.find.intro || 'Nghe rồi chạm vào đúng hình nhé.', photo: o.find.photo,
      items: o.find.items.map(([say, a], i) => ({ say, a, ok: OKS[(i + 1) % OKS.length] })) },
    tellHost: o.tell.host || host,
    tell: { title: o.tell.title, pickTitle: o.tell.pick || ('👆 ' + o.tell.title), intro: o.tell.intro || 'Chạm chọn các hình em thích, rồi nói theo câu mẫu nhé.',
      items: o.tell.items.map(([pic, en, vi, more]) => ({ pic, en, vi, ...(more || {}) })),
      turns: [{ ask: o.tell.ask, frame: o.tell.model, model: o.tell.model, vi: o.tell.vi || '{vi}', ...(o.tell.ideas ? { ideas: o.tell.ideas } : {}) }],
      ok: 'Good job!', end: o.tell.end || 'Well done!' },
    words: o.words.map(([w, vi, s, panel]) => ({ w, vi, s, panel })),
    acts: { task_find: 'Nhiệm vụ: ' + o.find.title, task_tell: 'Nhiệm vụ: ' + o.tell.title, ...(o.acts || {}) },
  };
}
// Dự án cho bé: vẽ hoặc chụp ảnh, rồi quay video nói (không có phần viết)
export function kidProject(o) {
  return { title: o.title, vi: o.vi, icon: o.icon, intro: o.intro,
    photo: { ask: o.photo[0], tip: o.photo[1] },
    present: { ask: o.say[0], maxSec: 45, video: true, steps: o.say[1] } };
}

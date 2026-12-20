// ĐỌC VÀ VIẾT TRONG MỖI UNIT (bản mẫu 12/2026, thread "Thêm phần đọc và viết cho mỗi unit").
// Người dùng chốt (20/12/2026):
//  - Lớp 3-5, ĐỌC: đọc đoạn ngắn rồi chọn Đúng/Sai; đọc câu rồi nối với tranh.
//  - Lớp 3-5, VIẾT: chép từ (có gợi ý chữ cái), điền từ vào câu, sắp xếp từ thành câu, viết 2-3 câu về em. GV xem bài viết trên bảng GV.
//  - Lớp 1-2: chỉ nhận mặt chữ (nhìn chữ, chọn hình) và đọc theo (nghe rồi đọc to). Viết câu bắt đầu từ lớp 3.
//  - Sao của unit tăng từ 3 lên 5: 3 sao nghe-nói (như cũ) + 1 sao đọc + 1 sao viết (lớp 1-2: + 1 sao nhận mặt chữ + 1 sao đọc theo).
// Bản mẫu: Lớp 3 Unit 11 (My family) và Lớp 1 Unit 2 (In the dining room). Unit khác thêm theo cùng khuôn.
//
// Mỗi unit lớp 3-5:
//   passage: { title, pics: [hình], text: [câu], tf: [{ s: câu cần xét, a: true|false, why: câu trong đoạn văn cho biết }] }
//   match:   [{ s: câu, pic: hình }]                   (4 cặp: vừa một lưới 2x2 trên điện thoại)
//   copy:    [{ w: từ, vi: nghĩa, pic: hình }]
//   blank:   [{ pic, cue, before, a: từ cần điền, after }]   (từ cho sẵn = các đáp án + bank)
//   bank:    từ gây nhiễu thêm vào ô "Từ cho sẵn" của phần điền từ
//   order:   [câu]                                     (dấu câu cuối giữ cố định, các từ được xáo trộn)
//   free:    { title, en, vi, frames: [khung câu], model: [câu mẫu], words: [từ gợi ý] }
// Mỗi unit lớp 1-2:
//   look:  [từ]   (từ phải có trong unit.w để lấy hình; hình gây nhiễu lấy từ các từ khác của unit)
//   along: [từ hoặc câu ngắn để đọc theo]

export const READWRITE = {
  '3-11': {
    passage: {
      title: "Mai's family",
      pics: ['art:story/3-11/fam-father', 'art:story/3-11/fam-mother', 'art:story/3-11/fam-brother', 'art:story/3-11/fam-sister', 'art:story/3-11/me'],
      text: ["Hello! I'm Mai.", "I'm nine years old.", 'This is my family photo.', 'This is my father.', 'And this is my mother.',
        'That is my brother, Bao.', "He's fourteen.", 'And that is my sister, Hoa.', "She's twelve.", 'I love my family!'],
      tf: [
        { s: 'Mai is nine years old.', a: true, why: "I'm nine years old." },
        { s: "Bao is Mai's father.", a: false, why: 'That is my brother, Bao.' },
        { s: 'Bao is fourteen.', a: true, why: "He's fourteen." },
        { s: "Hoa is Mai's brother.", a: false, why: 'And that is my sister, Hoa.' },
        { s: 'Hoa is twelve.', a: true, why: "She's twelve." },
      ],
    },
    match: [
      { s: "This is Lucy's father.", pic: 'art:story/3-11/father' },
      { s: "This is Lucy's mother.", pic: 'art:story/3-11/mother' },
      { s: "This is her brother, Tom. He's fourteen.", pic: 'art:story/3-11/tom' },
      { s: "This is her cat, Kitty.", pic: 'art:story/3-11/kitty' },
    ],
    copy: [
      { w: 'family', vi: 'gia đình', pic: 'art:story/3-11/family' },
      { w: 'father', vi: 'bố', pic: 'art:story/3-11/father' },
      { w: 'mother', vi: 'mẹ', pic: 'art:story/3-11/mother' },
      { w: 'brother', vi: 'anh, em trai', pic: 'art:story/3-11/tom' },
      { w: 'sister', vi: 'chị, em gái', pic: 'art:story/3-11/anna' },
    ],
    blank: [
      { pic: 'art:story/3-11/fam-father', before: "Who's this? It's my", a: 'father', after: '.' },
      { pic: 'art:story/3-11/fam-mother', before: "Who's that? It's my", a: 'mother', after: '.' },
      { pic: 'art:story/3-11/tom', cue: '14', before: "How old is he? He's", a: 'fourteen', after: '.' },
      { pic: 'art:story/3-11/anna', cue: '12', before: "How old is she? She's", a: 'twelve', after: '.' },
    ],
    bank: ['brother', 'sister'],
    order: ["Who's that boy?", "It's my brother.", 'How old is she?', 'This is my family photo.'],
    free: {
      title: 'Viết về gia đình em', en: 'Write about your family',
      vi: 'Em viết 2-3 câu giới thiệu người trong gia đình em: đó là ai, bao nhiêu tuổi.',
      frames: ["This is my ___.", "He's ___. / She's ___."],
      model: ['This is my mother.', 'This is my brother.', "He's ten."],
      words: ['father', 'mother', 'brother', 'sister', 'ten', 'twelve', 'fourteen'],
    },
  },

  '1-2': {
    look: ['cat', 'cake', 'car', 'cup'],
    along: ['cat', 'cup', 'A cake.', 'I have a car.', 'I have a cup.'],
  },
};

export const getRW = (grade, unit) => READWRITE[`${grade}-${unit}`] || null;
export const isKidRW = grade => +grade <= 2;

// Các hoạt động (khóa "activity" lưu trong bảng attempts). part = phần được 1 sao.
export const RW_ACTS = [
  { key: 'read_tf',     part: 'read',  icon: '📖', name: 'Đọc đoạn văn: Đúng hay Sai?', en: 'Read and choose True or False', has: rw => rw.passage },
  { key: 'read_match',  part: 'read',  icon: '🖼️', name: 'Đọc câu, nối với tranh',      en: 'Read and match',               has: rw => rw.match },
  { key: 'write_copy',  part: 'write', icon: '✏️', name: 'Chép từ',                     en: 'Copy the words',               has: rw => rw.copy },
  { key: 'write_blank', part: 'write', icon: '🧩', name: 'Điền từ vào câu',             en: 'Fill in the blanks',           has: rw => rw.blank },
  { key: 'write_order', part: 'write', icon: '🔀', name: 'Sắp xếp từ thành câu',        en: 'Put the words in order',       has: rw => rw.order },
  { key: 'write_free',  part: 'write', icon: '📝', name: 'Viết về em',                  en: 'Write about you',              has: rw => rw.free },
  { key: 'kid_look',    part: 'look',  icon: '👀', name: 'Nhìn chữ, chọn hình',         en: 'Look and choose',              has: rw => rw.look },
  { key: 'kid_along',   part: 'along', icon: '📢', name: 'Đọc theo',                    en: 'Read along',                   has: rw => rw.along },
];
// Các phần, mỗi phần 1 sao trong 5 sao của unit
export const RW_PARTS = {
  read:  { icon: '📖', name: 'Đọc',            en: 'Reading' },
  write: { icon: '✍️', name: 'Viết',           en: 'Writing' },
  look:  { icon: '👀', name: 'Nhận mặt chữ',   en: 'Word reading' },
  along: { icon: '📢', name: 'Đọc theo',       en: 'Read along' },
};
export const RW_ACT_NAMES = Object.fromEntries(RW_ACTS.map(a => [a.key, a.name]));
export const isRWAct = act => RW_ACTS.some(a => a.key === act);

export function rwActsOf(grade, unit) {
  const rw = getRW(grade, unit); if (!rw) return [];
  return RW_ACTS.filter(a => a.has(rw)).map(a => (a.key === 'write_free' && rw.free.title ? { ...a, name: rw.free.title, en: rw.free.en || a.en } : a));
}
export function rwPartsOf(grade, unit) {
  const acts = rwActsOf(grade, unit);
  return Object.keys(RW_PARTS).filter(p => acts.some(a => a.part === p)).map(p => ({ key: p, ...RW_PARTS[p], acts: acts.filter(a => a.part === p) }));
}

// Số mục của mỗi hoạt động (để tính tiến độ và sao)
export function rwItemCount(grade, unit, act) {
  const rw = getRW(grade, unit); if (!rw) return 0;
  switch (act) {
    case 'read_tf': return rw.passage ? rw.passage.tf.length : 0;
    case 'read_match': return (rw.match || []).length;
    case 'write_copy': return (rw.copy || []).length;
    case 'write_blank': return (rw.blank || []).length;
    case 'write_order': return (rw.order || []).length;
    case 'write_free': return rw.free ? 1 : 0;
    case 'kid_look': return (rw.look || []).length;
    case 'kid_along': return (rw.along || []).length;
  }
  return 0;
}
// Đề của từng mục (cho bảng giáo viên)
export function rwItemText(grade, unit, act, i) {
  const rw = getRW(grade, unit); if (!rw) return '';
  try {
    switch (act) {
      case 'read_tf': return rw.passage.tf[i].s + ' (Đúng/Sai)';
      case 'read_match': return rw.match[i].s;
      case 'write_copy': return rw.copy[i].w;
      case 'write_blank': return blankText(rw.blank[i]);
      case 'write_order': return rw.order[i];
      case 'write_free': return rw.free.vi;
      case 'kid_look': return rw.look[i];
      case 'kid_along': return rw.along[i];
    }
  } catch { /* nội dung đã sửa */ }
  return '';
}
export const blankText = b => `${b.before} ___${b.after || ''}`.replace(/ ([.?!,])/g, '$1');
export const blankAnswer = b => `${b.before} ${b.a}${b.after || ''}`.replace(/ ([.?!,])/g, '$1');
// Đáp án mẫu (cho bảng giáo viên)
export function rwAnswer(grade, unit, act, i) {
  const rw = getRW(grade, unit); if (!rw) return '';
  try {
    switch (act) {
      case 'read_tf': return rw.passage.tf[i].a ? 'Đúng (True)' : 'Sai (False)';
      case 'read_match': return rw.match[i].s;
      case 'write_copy': return rw.copy[i].w;
      case 'write_blank': return rw.blank[i].a;
      case 'write_order': return rw.order[i];
      case 'write_free': return rw.free.model.join(' ');
      case 'kid_look': return rw.look[i];
      case 'kid_along': return rw.along[i];
    }
  } catch { /* nội dung đã sửa */ }
  return '';
}

// Câu sắp xếp: tách từ, giữ dấu câu cuối cố định
export function orderParts(sentence) {
  const m = /^(.*?)([.?!])?$/.exec(sentence.trim());
  return { tokens: m[1].split(/\s+/).filter(Boolean), end: m[2] || '' };
}

// Chấm bài "Viết về em" tự động (thầy cô xem lại và chấm sau):
// đếm câu tiếng Anh có ít nhất 3 từ. 2 câu trở lên = 1 (đủ), 1 câu = 0,5.
export function scoreFree(text) {
  const sents = String(text || '').split(/[.!?\n]+/).map(s => s.trim()).filter(s => (s.match(/[A-Za-z']+/g) || []).length >= 3);
  return { n: sents.length, score: sents.length >= 2 ? 1 : sents.length === 1 ? 0.5 : 0 };
}

// Mọi câu web đọc to trong phần đọc - viết (tools/voices/collect.mjs tạo giọng sẵn)
export function rwLines(grade, unit) {
  const rw = getRW(grade, unit); if (!rw) return [];
  const out = [];
  if (rw.passage) { out.push(rw.passage.text.join(' ')); rw.passage.text.forEach(t => out.push(t)); rw.passage.tf.forEach(t => out.push(t.s)); }
  (rw.match || []).forEach(m => out.push(m.s));
  (rw.copy || []).forEach(c => out.push(c.w));
  (rw.blank || []).forEach(b => out.push(blankAnswer(b)));
  (rw.order || []).forEach(s => out.push(s));
  if (rw.free) rw.free.model.forEach(s => out.push(s));
  (rw.look || []).forEach(w => out.push(w));
  (rw.along || []).forEach(w => out.push(w));
  return out;
}

// DỰ ÁN CUỐI UNIT (bản mẫu 12/2026): sau khi học xong unit, em làm một sản phẩm của chính mình
// bằng tiếng Anh (học qua dự án): chụp ảnh / vẽ tranh -> viết vài câu -> quay video hoặc ghi âm giới thiệu.
// Giáo viên xem bài trong Bảng giáo viên, chấm theo tiêu chí đơn giản và gửi lời khen cho em.
//
// Mỗi dự án, theo khóa "lớp-unit":
//   title, vi, icon, intro: tên và lời giới thiệu cho em
//   photo:   bước chụp ảnh { ask, tip }  (bỏ đi nếu dự án không cần ảnh)
//   write:   bước viết { ask, min (số câu ít nhất), frames (khung câu), bank (từ gợi ý để chạm chèn), example, ideas (từ khóa: câu nào có ít nhất 1 từ là "đúng chủ đề") }
//   present: bước nói { ask, maxSec (giới hạn độ dài), steps (dàn ý nói), video: true nếu cho quay video }
//   rubric:  (tuỳ chọn) tiêu chí chấm; bỏ trống thì dùng RUBRIC theo khối lớp bên dưới
//
// Mức độ theo khối lớp (để nhân rộng cho các unit khác):
//   Lớp 1-2: chụp ảnh/vẽ + ghi âm 1-2 câu, không bắt buộc viết, tối đa 30 giây
//   Lớp 3-4: "poster nói": ảnh + viết 2-3 câu + video/ghi âm 3-5 câu, tối đa 60 giây
//   Lớp 5:   video 60-90 giây hoặc đoạn văn 5-6 câu

export const PROJECTS = {
  '3-11': {
    title: 'My family poster', vi: 'Poster gia đình em', icon: '🖼️',
    intro: 'Em làm một poster về gia đình mình, rồi quay video giới thiệu poster cho thầy cô và các bạn nhé!',
    photo: {
      ask: 'Chụp ảnh gia đình em, hoặc vẽ tranh gia đình rồi chụp lại bức tranh.',
      tip: 'Ảnh có bố, mẹ, anh chị em... hoặc cả thú cưng cũng được!',
    },
    write: {
      ask: 'Viết 2–3 câu tiếng Anh về bức ảnh của em.',
      min: 2,
      frames: ['This is my family.', 'This is my ___.', "He's ___.", "She's ___."],
      bank: ['This is my', 'family', 'father', 'mother', 'brother', 'sister', "He's", "She's", 'eight', 'nine', 'ten', 'eleven', 'twelve'],
      example: ['This is my family.', 'This is my mother.', "This is my brother. He's ten."],
      ideas: [['family', 'father', 'mother', 'brother', 'sister', 'dad', 'mom', 'mum', 'grandfather', 'grandmother', 'grandpa', 'grandma', 'baby', 'cat', 'dog'],
              [/\bthis is\b/, /\bhe'?s\b|\bhe is\b/, /\bshe'?s\b|\bshe is\b/, /\bmy\b/]],
    },
    present: {
      ask: 'Cầm poster lên và giới thiệu gia đình em. Nói 3–5 câu.',
      maxSec: 60, video: true,
      steps: ["Hello! My name's ___.", 'This is my family.', "This is my ___. He's / She's ___.", 'I love my family. Thank you!'],
    },
    // DỰ ÁN VIẾT: em viết trên giấy theo đề song ngữ, chụp ảnh bài, trang trí trên web rồi nộp
    writing: {
      title: 'My family', vi: 'Gia đình em', icon: '✍️',
      task: { en: 'Write about your family. Write 3–5 sentences.', vi: 'Viết về gia đình em. Viết 3–5 câu.' },
      guide: [
        { en: 'Who is in your family?', vi: 'Gia đình em có những ai?' },
        { en: 'How old are your brothers or sisters?', vi: 'Anh chị em của em bao nhiêu tuổi?' },
        { en: 'Do you love your family?', vi: 'Em có yêu gia đình mình không?' },
      ],
      frames: ['This is my family.', 'This is my ___.', "He's ___. / She's ___.", 'I love my family.'],
      bank: ['family', 'father', 'mother', 'brother', 'sister', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'love'],
      example: ['This is my family.', 'This is my father.', 'This is my mother.', "This is my sister. She's twelve.", 'I love my family.'],
      tips: ['Viết hoa chữ cái đầu câu.', 'Cuối câu có dấu chấm (.).', 'Có thể vẽ thêm tranh gia đình bên cạnh bài viết.'],
      stickers: ['❤️', '🌟', '⭐', '✨', '🌈', '🌸', '🌻', '🌷', '🏠', '🐱', '🐶', '🐰', '🎈', '🎀', '👨', '👩', '👦', '👧', '👶', '👵', '😊', '💐', '🧸', '🎂'],
    },
  },
};

// Tiêu chí chấm mặc định: mỗi tiêu chí 1-3 sao (3 = rất tốt). Ngắn, dễ hiểu với phụ huynh.
export const RUBRIC = {
  low:  [['content', 'Đúng chủ đề'], ['voice', 'Nói rõ, to'], ['effort', 'Cố gắng, sáng tạo']],
  mid:  [['content', 'Đủ ý, đúng chủ đề'], ['language', 'Dùng đúng mẫu câu'], ['voice', 'Nói rõ, tự tin'], ['effort', 'Sáng tạo, cố gắng']],
  high: [['content', 'Đủ ý, đúng chủ đề'], ['language', 'Dùng đúng từ và mẫu câu'], ['voice', 'Nói trôi chảy, tự tin'], ['effort', 'Sáng tạo, trình bày đẹp']],
};
export const rubricOf = (grade, p) => (p && p.rubric) || RUBRIC[grade <= 2 ? 'low' : grade <= 4 ? 'mid' : 'high'];
// Tiêu chí cho dự án viết
export const RUBRIC_WRITE = {
  low:  [['task', 'Đúng đề'], ['hand', 'Chữ viết rõ'], ['design', 'Trình bày, trang trí']],
  mid:  [['task', 'Đúng đề, đủ ý'], ['language', 'Dùng đúng từ và mẫu câu'], ['spelling', 'Chính tả, chữ viết'], ['design', 'Trình bày, trang trí']],
  high: [['task', 'Đúng đề, đủ ý'], ['language', 'Dùng đúng từ và ngữ pháp'], ['spelling', 'Chính tả, dấu câu'], ['design', 'Trình bày, sáng tạo']],
};
export const rubricWriteOf = (grade, w) => (w && w.rubric) || RUBRIC_WRITE[grade <= 2 ? 'low' : grade <= 4 ? 'mid' : 'high'];

// Lời khen chọn nhanh cho giáo viên (em đọc được, có nghĩa tiếng Việt)
export const PRAISE = [
  'Great job! 🌟 (Làm tốt lắm!)',
  'Beautiful poster! 🎨 (Poster đẹp quá!)',
  'Your English is clear! 🗣️ (Em nói tiếng Anh rõ ràng!)',
  'I love your family photo! ❤️ (Cô/thầy rất thích ảnh gia đình em!)',
  'Very creative! 💡 (Rất sáng tạo!)',
  'Beautiful writing! ✏️ (Chữ em viết đẹp quá!)',
  'Great sentences! 📝 (Em viết câu hay lắm!)',
  'Keep trying! 💪 (Cố lên em nhé!)',
];

export const getProject = (grade, unit) => PROJECTS[`${grade}-${unit}`] || null;
export const PROJECT_ACT = 'project';          // dự án nói
export const PROJECT_WRITE_ACT = 'project_write';   // dự án viết
export const isProjectAct = a => a === 'project' || a === 'project_write';

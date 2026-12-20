// HỌC THEO NGỮ CẢNH (bản mẫu 12/2026): mỗi unit có một câu chuyện và các hoạt động dùng ngôn ngữ thật.
// Thứ tự học: 1) xem truyện, hiểu qua hình  2) nói chuyện với nhân vật  3) nhiệm vụ nghe  4) nhiệm vụ nói
// 5) từ mới, luôn nằm trong câu của truyện. Phần luyện tập cũ của unit nay là mục "Khởi động: Học từ và mẫu câu", đứng đầu trang unit.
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
import { registerRW } from './readwrite.js';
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

    // DÙNG TIẾNG ANH (bản mẫu 12/2026): em nói vì cần nói, thế giới trong bài thay đổi theo điều em nói. Xem js/use.js.
    use: {
      // 1. Hội thoại rẽ nhánh: em tự chọn dẫn ai đến Ngày hội gia đình; cô Hoa hỏi tiếp tùy theo người em nói tới
      branch: {
        title: 'Ngày hội gia đình', en: 'Family Day', host: 'ms_hoa', me: 'art:story/use/me',
        intro: 'Hôm nay trường em có Ngày hội gia đình. Cô Hoa đứng ở cổng trường đón mọi người. Em dẫn ai đến? Em muốn nói ai cũng được: bố, mẹ, anh, chị, ông, bà... Câu chuyện sẽ đi theo điều em nói!',
        asks: ["Hello! Welcome to Family Day! Who's this?", "And who's this?", "Who's that?"],
        vi: 'Cô Hoa hỏi người đi cùng em là ai. Em nói người em muốn dẫn đến.',
        frame: "It's my ___.", model: "It's my mother.",
        sorry: "Sorry? Who's this?", hello: "Hello! Who's this?",
        people: {
          father:  { vi: 'bố', ideas: [['father', 'dad', 'daddy']], he: true, adult: true, pics: ['art:story/3-11/fam-father'], back: ['dad', 'Nice to meet you, too!'] },
          mother:  { vi: 'mẹ', ideas: [['mother', 'mom', 'mum', 'mommy', 'mummy']], she: true, adult: true, pics: ['art:story/3-11/fam-mother'], back: ['mum', 'Nice to meet you, too!'] },
          brother: { vi: 'anh / em trai', ideas: [['brother']], he: true, pics: ['art:story/3-11/fam-brother', 'art:story/3-11/fam-lbrother'], little: 'art:story/3-11/fam-lbrother', back: ['tom', 'Hello!'] },
          sister:  { vi: 'chị / em gái', ideas: [['sister']], she: true, pics: ['art:story/3-11/fam-sister', 'art:story/3-11/fam-baby'], little: 'art:story/3-11/fam-baby', back: ['linh', 'Hi!'] },
          grandma: { vi: 'bà', ideas: [['grandma', 'grandmother', 'granny']], she: true, adult: true, pics: ['art:story/use/grandma'], back: ['grandma', 'Nice to meet you, too!'] },
          grandpa: { vi: 'ông', ideas: [['grandpa', 'grandfather', 'granddad']], he: true, adult: true, pics: ['art:story/use/grandpa'], back: ['grandpa', 'Nice to meet you, too!'] },
          cat:     { vi: 'con mèo', ideas: [['cat', 'kitty', 'kitten']], pet: true, pics: ['art:story/3-11/kitty'] },
          dog:     { vi: 'con chó', ideas: [['dog', 'puppy']], pet: true, pics: ['🐶'] },
        },
        // cô Hoa đáp lại tùy người em nói tới
        reply: { adult: 'Hello! Nice to meet you!', he: 'Oh, your brother! How old is he?', she: 'Oh, your sister! How old is she?', cat: 'Ha ha! A cat! Hello, Kitty!', dog: 'Ha ha! A dog! Hello, doggy!' },
        age: { vi: 'Cô Hoa hỏi người đó bao nhiêu tuổi. Em nói tuổi thật của anh / chị / em của em.', frame: "He's ___. / She's ___.", model: "She's ten.", sorry: 'Sorry? How old?', ok: 'Wow! Hello!' },
        end: ["Let's take a family photo!", 'Say cheese!', 'What a nice family! Have fun!'],
      },
      // 2. Lỗ hổng thông tin: Mai có ảnh gia đình, em không thấy. Em phải HỎI mới biết ai là ai, bao nhiêu tuổi.
      gap: {
        title: 'Ảnh bí mật của Mai', en: 'Ask and find out', host: 'mai',
        intro: 'Mai có một bức ảnh gia đình, nhưng em chưa nhìn thấy ai cả! Em chạm vào một ô rồi HỎI Mai bằng tiếng Anh để biết đó là ai, bao nhiêu tuổi, tên gì. Em hỏi gì cũng được, Mai sẽ trả lời đúng điều em hỏi.',
        // mỗi người có tên và tuổi thật, để Mai trả lời được mọi câu hỏi tự nhiên (ai, mấy tuổi, tên gì).
        // Điều BẮT BUỘC phải hỏi: là ai (mọi ô) + tuổi (anh, chị em). Tên và tuổi bố mẹ: em hỏi thêm thì Mai vẫn trả lời.
        cards: [
          { pic: 'art:story/use/mai-father', rel: 'father', he: true, adult: true, name: 'Tuan', age: 'forty', n: 40 },
          { pic: 'art:story/use/mai-sister', rel: 'sister', she: true, name: 'Na', age: 'four', n: 4, must: true },
          { pic: 'art:story/use/mai-mother', rel: 'mother', she: true, adult: true, name: 'Lan', age: 'thirty-five', n: 35 },
          { pic: 'art:story/use/mai-brother', rel: 'brother', he: true, name: 'Bao', age: 'nine', n: 9, must: true },
        ],
        // các câu hỏi em có thể dùng (gợi ý 2, 3); em không cần nói đúng y như vậy
        asks: ["Who's this?", 'How old is he?', 'How old is she?', "What's his name?", "What's her name?", 'Is it your sister?'],
        say: { pick: 'Tap a photo and ask me!', sorry: 'Sorry? Can you ask me again?', yes: 'Yes, it is!', no: "No, it isn't.",
          done: 'Thank you! Now you know my family!', myName: "My name's Mai.", myAge: "I'm eight.", hello: 'Hello! Tap a photo and ask me!', hello2: 'Hello! Ask me a question!' },
        check: { who: 'Ben', voice: 'ben', pic: 'art:story/cast/ben-face', q: "How old is Mai's brother?", ideas: [['nine', '9']], frame: "He's ___.", model: "He's nine.", ok: 'Nine! Thank you!' },
      },
      // 3. Giúp nhân vật giải quyết vấn đề: bé Bin bị lạc mẹ ở Ngày hội. Em dùng câu đã học để giúp Bin.
      help: {
        title: 'Giúp bé Bin tìm mẹ', en: 'Help Bin',
        intro: 'Ở Ngày hội gia đình, có một bạn nhỏ đang khóc vì lạc mẹ. Em hãy giúp bạn ấy nhé! Không có câu mẫu để nhắc lại: em nghĩ xem cần nói gì để giúp bạn.',
        bin: { name: 'Bin', voice: 'minh', cry: 'art:story/use/bin-cry', happy: 'art:story/use/bin', cryFace: 'art:story/use/bin-cry-face', face: 'art:story/use/bin-face' },
        mum: { voice: 'mum', pic: 'art:story/use/bin-mum', face: 'art:story/use/bin-mum-face' },
        narr: 'A little boy is crying.',
        // em hỏi ngoài nhiệm vụ thì Bin vẫn trả lời
        free: { name: "I'm Bin.", age: "I'm five.", sister: 'My sister is ten.', mother: 'My mother is with my sister.' },
        steps: [
          { goal: 'Hỏi tên bạn nhỏ', ideas: [['name', '/\\bwho are you\\b/']], ok: "I'm Bin.", greet: 'Hello...', other: 'Huhu...',
            vi: 'Em muốn biết tên bạn ấy. Em hỏi thế nào?', frame: "What's your ___?", model: "What's your name?" },
          { goal: 'Hỏi xem Bin mấy tuổi', ideas: [['/\\bhow old\\b/', '/\\bold\\b/', 'age']], ok: "I'm five.", other: 'Huhu...',
            vi: 'Em muốn biết Bin mấy tuổi. Em hỏi thế nào?', frame: 'How ___ are you?', model: 'How old are you?' },
          { goal: 'Tìm mẹ của Bin', find: true, clue: ["I can't find my mother!", 'My mother is with my sister.', 'My sister is ten.'],
            ideas: [['mother', 'mom', 'mum', 'mommy', 'mummy']], ok: "Yes! That's my mother! Mum!", no: "No, she isn't.", who: "I don't know.", other: 'Huhu...', pickFirst: 'Tap a mother, then ask me!',
            vi: 'Em chạm vào một cô, rồi hỏi Bin: cô ấy có phải mẹ bạn không?', frame: 'Is she your ___?', model: 'Is she your mother?' },
          { goal: 'Trả lời mẹ của Bin', mum: true, ask: "Oh, Bin! Thank you! What's your name?", ideas: [['name', '/\\bi am\\b/']], ok: 'Thank you so much!',
            vi: 'Mẹ Bin cảm ơn và hỏi tên em.', frame: "My name's ___.", model: "My name's Mai." },
          { goal: 'Chào tạm biệt Bin', ask: 'Bye bye!', ideas: [['bye', 'goodbye', 'see you', 'welcome']], ok: 'Thank you! Bye!',
            vi: 'Bin vui rồi và chào tạm biệt em. Em chào lại Bin nhé.', frame: '___, Bin!', model: 'Goodbye, Bin!' },
        ],
        // nhóm người ở Ngày hội: mẹ + một bạn nhỏ đi cùng (tuổi ghi trên huy hiệu)
        crowd: [
          { mum: 'art:story/use/mum-2', kid: 'art:story/use/kid-girl8', age: 8 },
          { mum: 'art:story/use/mum-3', kid: 'art:story/use/kid-boy10', age: 10 },
          { mum: 'art:story/use/bin-mum', kid: 'art:story/use/bin-sis', age: 10, right: true },
          { mum: 'art:story/use/mum-4', kid: 'art:story/use/kid-girl12', age: 12 },
        ],
        end: 'Bin tìm được mẹ rồi! Em đã dùng tiếng Anh để giúp một bạn nhỏ.',
      },
    },
  },
};

export const getStory = (grade, unit) => STORIES[`${grade}-${unit}`] || null;

// ---------- Truyện của các unit khác: mỗi lớp một file, chỉ tải khi cần (đỡ nặng cho điện thoại) ----------
// content/stories-g3.js ... mỗi file xuất STORIES (truyện) và PROJECTS (dự án cuối unit) của lớp đó.
// Truyện mới viết gọn: cast: ['mai', 'ben'] (mã nhân vật trong content/cast.js), khung có art (xem js/story-layout.js).
// Lớp 3-5 tải kèm phần Đọc và viết của lớp (content/readwrite-g3.js ...), đăng ký vào content/readwrite.js
const withRW = (stories, rw) => Promise.all([stories, rw]).then(([m, r]) => { registerRW(r.READWRITE); return m; });
const LOADERS = {
  1: () => import('./stories-g1.js'), 2: () => import('./stories-g2.js'),
  3: () => withRW(import('./stories-g3.js'), import('./readwrite-g3.js')),
  4: () => withRW(import('./stories-g4.js'), import('./readwrite-g4.js')), 5: () => withRW(import('./stories-g5.js'), import('./readwrite-g5.js')),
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
export const USE_ACT_NAMES = { use_branch: 'Dùng TA: hội thoại rẽ nhánh', use_gap: 'Dùng TA: hỏi để biết', use_help: 'Dùng TA: giúp bạn' };

// ---------- DÙNG TIẾNG ANH (st.use, bản mẫu Lớp 3 Unit 11): em nói vì cần nói, không nhắc lại câu mẫu ----------
// Ba kiểu hoạt động (js/use.js): branch = hội thoại rẽ nhánh, gap = hỏi để biết (lỗ hổng thông tin), help = giúp nhân vật giải quyết vấn đề.
// Không tính vào điểm "Học theo câu chuyện" của unit (là phần làm thêm), nhưng lưu vào bảng attempts và hiện trong báo cáo giáo viên.
export const USE_ACTS = [
  { key: 'use_branch', part: 'branch', icon: '🎪', en: 'Choose your story' },
  { key: 'use_gap',    part: 'gap',    icon: '🕵️', en: 'Ask and find out' },
  { key: 'use_help',   part: 'help',   icon: '🤝', en: 'Help a friend' },
];
export const useActsOf = st => (st && st.use ? USE_ACTS.filter(a => st.use[a.part]).map(a => ({ ...a, name: st.use[a.part].title })) : []);
// Mục được chấm: branch = 3 người em dẫn đến; gap = 6 điều cần hỏi + 1 câu Ben hỏi; help = các bước giúp Bin
export const gapFacts = G => G.cards.flatMap((c, i) => [{ card: i, kind: 'who' }, ...(c.must ? [{ card: i, kind: 'age' }] : [])]);
function useCount(st, act) {
  const U = st && st.use; if (!U) return 0;
  if (act === 'use_branch') return U.branch ? U.branch.asks.length : 0;
  if (act === 'use_gap') return U.gap ? gapFacts(U.gap).length + (U.gap.check ? 1 : 0) : 0;
  if (act === 'use_help') return U.help ? U.help.steps.length : 0;
  return 0;
}
function useText(st, act, i) {
  const U = st.use;
  if (act === 'use_branch') return U.branch.asks[i];
  if (act === 'use_gap') { const F = gapFacts(U.gap); if (i >= F.length) return U.gap.check.q; const f = F[i], c = U.gap.cards[f.card]; return f.kind === 'who' ? `Hỏi: ô ${f.card + 1} là ai? (${c.rel})` : `Hỏi: ${c.rel} bao nhiêu tuổi? (${c.age})`; }
  if (act === 'use_help') return 'Giúp Bin: ' + U.help.steps[i].goal;
  return '';
}
// Mọi câu nhân vật nói trong phần Dùng tiếng Anh, kèm giọng: [vai, câu] (tools/voices/collect.mjs tạo giọng sẵn)
export function useLines(st) {
  const U = st && st.use; const out = []; if (!U) return out;
  const add = (role, t) => { if (t) out.push([role || 'teacher', t]); };
  const voiceOf = id => (CAST[id] || {}).voice || 'teacher';
  if (U.branch) {
    const B = U.branch, v = voiceOf(B.host);
    B.asks.forEach(t => add(v, t)); add(v, B.sorry); add(v, B.hello); add(v, B.age.sorry); add(v, B.age.ok);
    Object.values(B.reply).forEach(t => add(v, t)); B.end.forEach(t => add(v, t));
    Object.values(B.people).forEach(p => p.back && add(p.back[0], p.back[1]));
    add('teacher', B.model); add('teacher', B.age.model); add('teacher', 'Meow!'); add('teacher', 'Woof woof!');
  }
  if (U.gap) {
    const G = U.gap, v = voiceOf(G.host);
    Object.values(G.say).forEach(t => add(v, t));
    G.cards.forEach(c => { add(v, `It's my ${c.rel}.`); if (c.age) add(v, `${c.he ? 'He' : 'She'}'s ${c.age}.`); if (c.name) add(v, `${c.he ? 'His' : 'Her'} name is ${c.name}.`); });
    G.asks.forEach(t => add('teacher', t));
    if (G.check) { add(G.check.voice, 'Sorry?'); add(G.check.voice, G.check.q); add(G.check.voice, G.check.ok); add('teacher', G.check.model); }
  }
  if (U.help) {
    const H = U.help;
    add('teacher', H.narr); Object.values(H.free).forEach(t => add(H.bin.voice, t));
    H.steps.forEach(s => {
      const v = s.mum ? H.mum.voice : H.bin.voice;
      [s.ok, s.greet, s.other, s.no, s.who, s.pickFirst].forEach(t => add(H.bin.voice, t));
      if (s.ok && s.mum) add(H.mum.voice, s.ok);
      (s.clue || []).forEach(t => add(H.bin.voice, t));
      add(v, s.ask); add('teacher', s.model);
    });
    add(H.mum.voice, 'Sorry?');
  }
  return out;
}

// Số mục của mỗi bước (để tính tiến độ)
export function storyItemCount(st, act) {
  if (!st) return 0;
  if (act.startsWith('use_')) return useCount(st, act);
  return act === 'story' ? st.quiz.length : act === 'roleplay' ? st.talk.length : act === 'task_find' ? st.find.items.length
    : act === 'task_tell' ? 1 : act === 'wordctx' ? st.words.length : 0;
}
export function storyItemText(st, act, i) {
  try {
    if (act.startsWith('use_')) return useText(st, act, i);
    if (act === 'story') return st.quiz[i].q;
    if (act === 'roleplay') return st.talk[i].say;
    if (act === 'task_find') return st.find.items[i].say;
    if (act === 'task_tell') return i === 0 ? (st.tell.title || 'Giới thiệu gia đình em') + ' (hoàn thành nhiệm vụ)' : ((st.tell.turns && st.tell.turns[0].ask) || "Who's this?");
    if (act === 'wordctx') return st.words[i].s;
  } catch { /* nội dung đã sửa */ }
  return '';
}

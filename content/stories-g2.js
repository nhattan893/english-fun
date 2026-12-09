// Truyện Lớp 2 (Global Success 2), bản rút gọn cho bé: truyện ngắn, nói theo câu mẫu, chạm hình.
// Viết gọn bằng kid() trong story-kit.js. Tranh: node tools/make-unit-art.mjs 2
import { P, kid, kidProject } from './story-kit.js';

const YN = [['yes', 'no']];

export const STORIES = {
  // ===== Unit 1: At my birthday party =====
  '2-1': kid({ title: 'My birthday party', vi: 'Tiệc sinh nhật của mình', cast: ['lucy', 'ben', 'mum'], host: 'Lucy',
    panels: [
      { bg: '#FFEFF6', art: { bg: 'party', cast: [['lucy', 120, 'cheer'], ['ben', 290, 'wave']] },
        lines: [['Lucy', "It's my birthday party.", 'Hôm nay là tiệc sinh nhật của mình.'], ['Ben', 'Happy birthday, Lucy!', 'Chúc mừng sinh nhật Lucy!']] },
      { bg: '#FFF1D6', art: { bg: 'party', cast: [['ben', 110, 'point'], ['lucy', 290]], props: [['🍕', 175, 150, 40, 'ring'], ['🍝', 230, 150, 40, 'ring']] },
        lines: [['Ben', 'I like pizza.', 'Mình thích bánh pizza.'], ['Lucy', 'I like pasta.', 'Mình thích mì ống.']] },
      { bg: '#FFF6D6', art: { bg: 'party', cast: [['mum', 110], ['lucy', 290, 'cheer']], props: [['🍿', 205, 150, 42, 'ring']] },
        lines: [['Mum', 'Here is some popcorn.', 'Bỏng ngô đây.'], ['Lucy', 'The popcorn is yummy!', 'Bỏng ngô ngon quá!']] },
    ],
    quiz: [
      { q: 'What does Ben like?', vi: 'Ben thích gì?', opts: ['🍝', '🍕', '🍿'], a: 1 },
      { q: 'What does Lucy like?', vi: 'Lucy thích gì?', opts: ['🍝', '🍿', '🍕'], a: 0 },
      { q: 'What is yummy?', vi: 'Món gì ngon?', opts: ['🍕', '🍝', '🍿'], a: 2 },
    ],
    talk: [
      ['What do you like?', 'I like pizza.', [['pizza']], [['🍕', 'pizza']]],
      ['What do you like?', 'I like popcorn.', [['popcorn', 'pop corn']], [['🍿', 'popcorn']]],
      ['Is the pasta yummy?', 'The pasta is yummy.', [['yummy', 'good', 'delicious']], [['🍝', 'pasta']]],
    ],
    find: { who: 'lucy', title: 'Ở bữa tiệc', photo: [['🍝', 'pasta'], ['🍕', 'pizza'], ['🍿', 'popcorn'], ['😋', 'yummy']],
      items: [['I like pizza.', 1], ['Yummy!', 3], ['I like popcorn.', 2], ['I like pasta.', 0]] },
    tell: { title: 'Em thích món gì?', items: [['🍝', 'pasta', 'mì ống'], ['🍕', 'pizza', 'bánh pizza'], ['🍿', 'popcorn', 'bỏng ngô']], ask: 'What do you like?', model: 'I like {en}.' },
    words: [['birthday party', 'tiệc sinh nhật', "It's my birthday party.", 0], ['pizza', 'bánh pizza', 'I like pizza.', 1], ['pasta', 'mì ống', 'I like pasta.', 1], ['yummy', 'ngon', 'The popcorn is yummy!', 2]] }),

  // ===== Unit 2: In the backyard =====
  '2-2': kid({ title: 'Is she flying a kite?', vi: 'Bạn ấy đang thả diều à?', cast: ['mai', 'nam', 'mum'], host: 'Mum',
    panels: [
      { bg: '#E2F0FF', art: { bg: 'garden', cast: [['mai', 120, 'cheer'], ['nam', 290]], props: [['🪁', 205, 120, 40, 'ring']] },
        lines: [['', 'Mai is in the backyard.', 'Mai đang ở sân sau.'], ['Mai', 'Look at my kite!', 'Nhìn diều của mình này!']] },
      { bg: '#E4F6D6', art: { bg: 'garden', cast: [['mum', 90, 'point'], ['mai', 210, 'cheer'], ['nam', 330]], props: [['🪁', 262, 118, 32, 'ring']] },
        lines: [['Mum', 'Is she flying a kite?', 'Bạn ấy đang thả diều phải không?'], ['Nam', 'Yes, she is.', 'Vâng, đúng ạ.']] },
      { bg: '#FFF6D6', art: { bg: 'garden', cast: [['mum', 110], ['nam', 290, 'cheer']], props: [['🐱', 210, 190, 40, 'ring']] },
        lines: [['Mum', 'Is he flying a kite?', 'Bạn ấy đang thả diều phải không?'], ['Nam', "No, he isn't. I'm playing with a kitten.", 'Không ạ. Con đang chơi với mèo con.']] },
    ],
    quiz: [
      { q: 'What is Mai doing?', vi: 'Mai đang làm gì?', opts: ['🚲', '🪁', '🐱'], a: 1 },
      { q: 'Is Mai flying a kite?', vi: 'Mai có đang thả diều không?', opts: ['✅', '❌'], a: 0 },
      { q: 'What is Nam playing with?', vi: 'Nam đang chơi với gì?', opts: ['🪁', '🚲', '🐱'], a: 2 },
    ],
    talk: [
      ['Is she flying a kite?', 'Yes, she is.', [['yes']], [['👧', 'girl'], ['🪁', 'kite']]],
      ['Is he flying a kite?', "No, he isn't.", [['no', 'not']], [['👦', 'boy'], ['🚲', 'bike']]],
      ['What is it?', "It's a kitten.", [['kitten', 'cat', 'kitty']], [['🐱', 'kitten']]],
    ],
    find: { who: 'mum', title: 'Ở sân sau', photo: [['🪁', 'kite'], ['🚲', 'bike'], ['🐱', 'kitten']],
      items: [["He's riding a bike.", 1], ["She's flying a kite.", 0], ["He's playing with a kitten.", 2]] },
    tell: { title: 'Đây là gì?', items: [['🪁', 'kite', 'cái diều'], ['🚲', 'bike', 'xe đạp'], ['🐱', 'kitten', 'mèo con']], ask: 'What is it?', model: "It's {a}." },
    words: [['backyard', 'sân sau', 'Mai is in the backyard.', 0], ['kite', 'cái diều', 'Look at my kite!', 0], ['flying', 'đang thả (diều)', 'Is she flying a kite?', 1], ['kitten', 'mèo con', "No, he isn't. I'm playing with a kitten.", 2]] }),

  // ===== Unit 3: At the seaside =====
  '2-3': kid({ title: "Let's look at the sea", vi: 'Cùng nhìn biển nào', cast: ['tom', 'mary', 'dad'], host: 'Mary',
    panels: [
      { bg: '#E2F0FF', art: { bg: 'beach', cast: [['dad', 110], ['tom', 230, 'cheer'], ['mary', 330]] },
        lines: [['Dad', "It's a sunny day.", 'Hôm nay trời nắng.'], ['Tom', 'I can see the sea!', 'Con thấy biển rồi!']] },
      { bg: '#E2F0FF', art: { bg: 'beach', cast: [['mary', 110, 'point'], ['tom', 290]], props: [['⛵', 210, 95, 46, 'ring']] },
        lines: [['Mary', "Let's look at the sail.", 'Cùng nhìn cánh buồm nào.'], ['Tom', "It's white!", 'Màu trắng!']] },
      { bg: '#FFF1D6', art: { bg: 'beach', cast: [['tom', 110, 'point'], ['mary', 290, 'cheer']], props: [['🏖️', 205, 185, 40, 'ring']] },
        lines: [['Tom', "Let's look at the sand.", 'Cùng nhìn cát nào.'], ['Mary', "Let's play!", 'Cùng chơi nào!']] },
    ],
    quiz: [
      { q: 'How is the weather?', vi: 'Thời tiết thế nào?', opts: ['🌧️', '☀️', '❄️'], a: 1 },
      { q: 'Find the sail.', vi: 'Chạm vào cánh buồm.', opts: ['⛵', '🌊', '🏖️'], a: 0 },
      { q: 'Find the sand.', vi: 'Chạm vào cát.', opts: ['⛵', '🌊', '🏖️'], a: 2 },
    ],
    talk: [
      ['What can you see?', 'I can see the sea.', [['sea', 'ocean', 'water']], [['🌊', 'sea']]],
      ['What can you see?', "Let's look at the sail.", [['sail', 'boat']], [['⛵', 'sail']]],
      ['What can you see?', "Let's look at the sand.", [['sand', 'beach']], [['🏖️', 'sand']]],
    ],
    find: { who: 'dad', title: 'Ở bờ biển', photo: [['🌊', 'sea'], ['🏖️', 'sand'], ['⛵', 'sail'], ['☀️', 'sunny']],
      items: [["Let's look at the sail.", 2], ["It's a sunny day.", 3], ['I can see the sea.', 0], ["Let's look at the sand.", 1]] },
    tell: { title: 'Cùng nhìn nào', items: [['🌊', 'sea', 'biển'], ['🏖️', 'sand', 'cát'], ['⛵', 'sail', 'cánh buồm']], ask: 'What can you see?', model: "Let's look at the {en}." },
    words: [['sunny', 'nắng', "It's a sunny day.", 0], ['sea', 'biển', 'I can see the sea!', 0], ['sail', 'cánh buồm', "Let's look at the sail.", 1], ['sand', 'cát', "Let's look at the sand.", 2]] }),

  // ===== Unit 4: In the countryside =====
  '2-4': kid({ title: 'I can see the rainbow', vi: 'Mình thấy cầu vồng', cast: ['linh', 'minh', 'grandma'], host: 'Linh',
    panels: [
      { bg: '#E4F6D6', art: { bg: 'village', cast: [['grandma', 110], ['linh', 290, 'cheer']] },
        lines: [['Grandma', 'What can you see?', 'Cháu thấy gì?'], ['Linh', 'I can see the road.', 'Cháu thấy con đường.']] },
      { bg: '#E2F0FF', art: { bg: 'village', cast: [['minh', 110, 'point'], ['linh', 290]], props: [['🏞️', 205, 170, 44, 'ring']] },
        lines: [['Minh', 'I can see the river.', 'Mình thấy dòng sông.'], ['Linh', "It's blue!", 'Màu xanh!']] },
      { bg: '#FFF6D6', art: { bg: 'village', cast: [['linh', 110, 'point'], ['minh', 290, 'cheer']], props: [['🌈', 205, 55, 56, 'ring']] },
        lines: [['Linh', 'Look! I can see the rainbow.', 'Nhìn kìa! Mình thấy cầu vồng.'], ['Minh', 'Wow!', 'Ồ!']] },
    ],
    quiz: [
      { q: 'Find the river.', vi: 'Chạm vào dòng sông.', opts: ['🌈', '🏞️', '🛣️'], a: 1 },
      { q: 'Find the rainbow.', vi: 'Chạm vào cầu vồng.', opts: ['🌈', '🏞️', '☀️'], a: 0 },
      { q: 'Find the road.', vi: 'Chạm vào con đường.', opts: ['🌈', '🏞️', '🛣️'], a: 2 },
    ],
    talk: [
      ['What can you see?', 'I can see the rainbow.', [['rainbow']], [['🌈', 'rainbow']]],
      ['What can you see?', 'I can see the river.', [['river']], [['🏞️', 'river']]],
      ['What can you see?', 'I can see the road.', [['road', 'street']], [['🛣️', 'road']]],
    ],
    find: { who: 'grandma', title: 'Ở đồng quê', photo: [['🌈', 'rainbow'], ['🏞️', 'river'], ['🛣️', 'road']],
      items: [['I can see the road.', 2], ['I can see the rainbow.', 0], ['I can see the river.', 1]] },
    tell: { title: 'Em thấy gì?', items: [['🌈', 'rainbow', 'cầu vồng'], ['🏞️', 'river', 'dòng sông'], ['🛣️', 'road', 'con đường']], ask: 'What can you see?', model: 'I can see the {en}.' },
    words: [['road', 'con đường', 'I can see the road.', 0], ['river', 'dòng sông', 'I can see the river.', 1], ['rainbow', 'cầu vồng', 'Look! I can see the rainbow.', 2]] }),

  // ===== Unit 5: In the classroom =====
  '2-5': kid({ title: 'Doing a quiz', vi: 'Làm câu đố', cast: ['mai', 'ben', 'ms_hoa'], host: 'Ms Hoa',
    panels: [
      { bg: '#FFF6E0', art: { bg: 'classroom', cast: [['ms_hoa', 110, 'point'], ['mai', 290]], props: [['🟦', 205, 160, 40, 'ring']] },
        lines: [['Ms Hoa', "What's she doing?", 'Bạn ấy đang làm gì?'], ['', "She's colouring a square.", 'Bạn ấy đang tô màu hình vuông.']] },
      { bg: '#FFF6E0', art: { bg: 'classroom', cast: [['ms_hoa', 110], ['ben', 290]], props: [['📝', 205, 160, 40, 'ring']] },
        lines: [['Ms Hoa', "What's he doing?", 'Bạn ấy đang làm gì?'], ['', "He's doing a quiz.", 'Bạn ấy đang làm câu đố.']] },
      { bg: '#FFEFF6', art: { bg: 'classroom', cast: [['ms_hoa', 110], ['mai', 230, 'cheer'], ['ben', 330]], props: [['❓', 170, 80, 34, 'ring']] },
        lines: [['Ms Hoa', 'A question: what colour is it?', 'Câu hỏi: nó màu gì?'], ['Mai', "It's blue!", 'Màu xanh ạ!']] },
    ],
    quiz: [
      { q: 'What is Mai colouring?', vi: 'Mai đang tô màu hình gì?', opts: ['🔴', '🟦', '🔺'], a: 1 },
      { q: 'What is Ben doing?', vi: 'Ben đang làm gì?', opts: ['📝', '🟦', '⚽'], a: 0 },
      { q: 'Find the question mark.', vi: 'Chạm vào dấu hỏi.', opts: ['📝', '🟦', '❓'], a: 2 },
    ],
    talk: [
      ["What's she doing?", "She's colouring a square.", [['square']], [['👧', 'girl'], ['🟦', 'square']]],
      ["What's he doing?", "He's doing a quiz.", [['quiz']], [['👦', 'boy'], ['📝', 'quiz']]],
      ["What's she doing?", "She's answering a question.", [['question', 'answer']], [['🙋‍♀️', 'girl'], ['❓', 'question']]],
    ],
    find: { who: 'ms_hoa', title: 'Trong lớp học', photo: [['❓', 'question'], ['🟦', 'square'], ['📝', 'quiz']],
      items: [["He's doing a quiz.", 2], ["She's answering a question.", 0], ["She's colouring a square.", 1]] },
    tell: { title: 'Đây là gì?', items: [['❓', 'question', 'câu hỏi'], ['🟦', 'square', 'hình vuông'], ['📝', 'quiz', 'câu đố']], ask: 'What is it?', model: "It's {a}." },
    words: [['square', 'hình vuông', "She's colouring a square.", 0], ['quiz', 'câu đố', "He's doing a quiz.", 1], ['question', 'câu hỏi', 'A question: what colour is it?', 2]] }),

  // ===== Unit 6: On the farm =====
  '2-6': kid({ title: 'Is there a fox?', vi: 'Có con cáo không?', cast: ['nam', 'grandpa'], host: 'Grandpa',
    panels: [
      { bg: '#E4F6D6', art: { bg: 'farm', cast: [['grandpa', 110], ['nam', 290, 'cheer']], props: [['🐂', 205, 175, 52, 'ring']] },
        lines: [['Grandpa', 'Is there an ox?', 'Có con bò không?'], ['Nam', 'Yes, there is!', 'Có ạ!']] },
      { bg: '#FFF6D6', art: { bg: 'farm', cast: [['nam', 110, 'point'], ['grandpa', 290]], props: [['📦', 205, 180, 42, 'ring']] },
        lines: [['Nam', 'Is there a box?', 'Có cái hộp không ạ?'], ['Grandpa', 'Yes, there is.', 'Có đấy.']] },
      { bg: '#E4F6D6', art: { bg: 'farm', cast: [['grandpa', 110, 'point'], ['nam', 290]], props: [['🦊', 205, 185, 40, 'ring']] },
        lines: [['Grandpa', 'Is there a fox?', 'Có con cáo không?'], ['Nam', 'Yes! Look! A fox!', 'Có ạ! Nhìn kìa! Con cáo!']] },
    ],
    quiz: [
      { q: 'Find the ox.', vi: 'Chạm vào con bò.', opts: ['🦊', '🐂', '📦'], a: 1 },
      { q: 'Find the box.', vi: 'Chạm vào cái hộp.', opts: ['📦', '🦊', '🐂'], a: 0 },
      { q: 'Find the fox.', vi: 'Chạm vào con cáo.', opts: ['🐂', '📦', '🦊'], a: 2 },
    ],
    talk: [
      ['Is there a fox?', 'Yes, there is.', [['yes']], [['🦊', 'fox']]],
      ['Is there an ox?', "No, there isn't.", [['no', 'not']], [['📦', 'box']]],
      ['What is it?', "It's an ox.", [['ox', 'cow', 'bull', 'buffalo']], [['🐂', 'ox']]],
    ],
    find: { who: 'grandpa', title: 'Ở trang trại', photo: [['📦', 'box'], ['🦊', 'fox'], ['🐂', 'ox']],
      items: [["There's an ox.", 2], ["There's a box.", 0], ["There's a fox.", 1]] },
    tell: { title: 'Đây là gì?', items: [['📦', 'box', 'cái hộp'], ['🦊', 'fox', 'con cáo'], ['🐂', 'ox', 'con bò']], ask: 'What is it?', model: "It's {a}." },
    words: [['ox', 'con bò', 'Is there an ox?', 0], ['box', 'cái hộp', 'Is there a box?', 1], ['fox', 'con cáo', 'Is there a fox?', 2]] }),

  // ===== Unit 7: In the kitchen =====
  '2-7': kid({ title: 'Pass me the jam, please', vi: 'Đưa con lọ mứt nhé', cast: ['bill', 'mum'], host: 'Mum',
    panels: [
      { bg: '#E3F7EE', art: { bg: 'kitchen', cast: [['bill', 110, 'point'], ['mum', 290]], props: [['🫙', 205, 150, 40, 'ring']] },
        lines: [['Bill', 'Pass me the jam, please.', 'Mẹ đưa con lọ mứt nhé.'], ['Mum', 'Here you are.', 'Đây con.']] },
      { bg: '#FFF6D6', art: { bg: 'kitchen', cast: [['bill', 110, 'point'], ['mum', 290]], props: [['🧃', 205, 150, 40, 'ring']] },
        lines: [['Bill', 'Pass me the juice, please.', 'Mẹ đưa con nước ép nhé.'], ['Mum', 'Here you are.', 'Đây con.']] },
      { bg: '#FFEFF6', art: { bg: 'kitchen', cast: [['mum', 110, 'point'], ['bill', 290, 'cheer']], props: [['🍮', 205, 150, 40, 'ring']] },
        lines: [['Mum', 'And some jelly!', 'Và một ít thạch nữa!'], ['Bill', 'Thank you, Mum!', 'Con cảm ơn mẹ!']] },
    ],
    quiz: [
      { q: 'Find the jam.', vi: 'Chạm vào lọ mứt.', opts: ['🧃', '🫙', '🍮'], a: 1 },
      { q: 'Find the juice.', vi: 'Chạm vào nước ép.', opts: ['🧃', '🍮', '🫙'], a: 0 },
      { q: 'Find the jelly.', vi: 'Chạm vào thạch.', opts: ['🫙', '🧃', '🍮'], a: 2 },
    ],
    talk: [
      ['What do you want?', 'Pass me the juice, please.', [['juice'], ['pass', 'please', 'give']], [['🧃', 'juice']]],
      ['What do you want?', 'Pass me the jelly, please.', [['jelly'], ['pass', 'please', 'give']], [['🍮', 'jelly']]],
      ['Pass me the jam, please.', 'Here you are.', [['here']], [['🫙', 'jam']]],
    ],
    find: { who: 'mum', title: 'Trong bếp', photo: [['🧃', 'juice'], ['🍮', 'jelly'], ['🫙', 'jam']],
      items: [['Pass me the jelly, please.', 1], ['Pass me the jam, please.', 2], ['Pass me the juice, please.', 0]] },
    tell: { title: 'Nhờ mẹ đưa đồ', items: [['🧃', 'juice', 'nước ép'], ['🍮', 'jelly', 'thạch'], ['🫙', 'jam', 'mứt']], ask: 'What do you want?', model: 'Pass me the {en}, please.', ideas: [['{en}']] },
    words: [['jam', 'mứt', 'Pass me the jam, please.', 0], ['Here you are', 'đây ạ (khi đưa đồ)', 'Here you are.', 0], ['juice', 'nước ép', 'Pass me the juice, please.', 1], ['jelly', 'thạch', 'And some jelly!', 2]] }),

  // ===== Unit 8: In the village =====
  '2-8': kid({ title: 'Can you draw a van?', vi: 'Bạn vẽ được xe tải nhỏ không?', cast: ['tom', 'linh'], host: 'Linh',
    panels: [
      { bg: '#E4F6D6', art: { bg: 'village', cast: [['tom', 110, 'point'], ['linh', 290]], props: [['🚐', 205, 175, 50, 'ring']] },
        lines: [['Tom', 'Can you draw a van?', 'Bạn vẽ được xe tải nhỏ không?'], ['Linh', 'Yes, I can.', 'Được chứ.']] },
      { bg: '#FFF6D6', art: { bg: 'village', cast: [['linh', 110, 'point'], ['tom', 290]], props: [['🏐', 205, 175, 40, 'ring']] },
        lines: [['Linh', 'Can you draw a volleyball?', 'Bạn vẽ được quả bóng chuyền không?'], ['Tom', "No, I can't.", 'Mình không vẽ được.']] },
      { bg: '#E2F0FF', art: { bg: 'village', cast: [['tom', 110, 'cheer'], ['linh', 290, 'cheer']], props: [['🏘️', 205, 150, 46, 'ring']] },
        lines: [['Linh', 'Look! I can draw a village.', 'Nhìn này! Mình vẽ được ngôi làng.'], ['Tom', 'Great!', 'Tuyệt quá!']] },
    ],
    quiz: [
      { q: 'Can Linh draw a van?', vi: 'Linh vẽ được xe tải nhỏ không?', opts: ['❌', '✅'], a: 1 },
      { q: 'Can Tom draw a volleyball?', vi: 'Tom vẽ được bóng chuyền không?', opts: ['❌', '✅'], a: 0 },
      { q: 'What can Linh draw?', vi: 'Linh vẽ được gì?', opts: ['🏐', '🚐', '🏘️'], a: 2 },
    ],
    talk: [
      ['Can you draw a van?', 'Yes, I can.', YN, [['🚐', 'van']]],
      ['What is it?', "It's a volleyball.", [['volleyball', 'volley', 'ball']], [['🏐', 'volleyball']]],
      ['What is it?', "It's a village.", [['village']], [['🏘️', 'village']]],
    ],
    find: { who: 'linh', title: 'Ở ngôi làng', photo: [['🏘️', 'village'], ['🚐', 'van'], ['🏐', 'volleyball']],
      items: [['Can you draw a volleyball?', 2], ['Can you draw a van?', 1], ['Can you draw a village?', 0]] },
    tell: { title: 'Em vẽ được không?', items: [['🚐', 'van', 'xe tải nhỏ'], ['🏐', 'volleyball', 'bóng chuyền'], ['🏘️', 'village', 'ngôi làng']], ask: 'Can you draw {a}?', model: 'Yes, I can.', ideas: YN },
    words: [['van', 'xe tải nhỏ', 'Can you draw a van?', 0], ['volleyball', 'bóng chuyền', 'Can you draw a volleyball?', 1], ['village', 'ngôi làng', 'Look! I can draw a village.', 2]] }),

  // ===== Unit 9: In the grocery store =====
  '2-9': kid({ title: 'I want some yogurt', vi: 'Mình muốn sữa chua', cast: ['mai', 'mum', 'seller'], host: 'Mum',
    panels: [
      { bg: '#FFF1D6', art: { bg: 'shop', cast: [['mum', 110], ['mai', 290, 'point']], props: [['🥣', 205, 155, 40, 'ring']] },
        lines: [['Mum', 'What do you want?', 'Con muốn gì?'], ['Mai', 'I want some yogurt.', 'Con muốn sữa chua.']] },
      { bg: '#FFF6E0', art: { bg: 'shop', cast: [['seller', 110], ['mum', 290]], props: [['🍠', 205, 160, 40, 'ring']] },
        lines: [['Shop assistant', 'What do you want?', 'Chị muốn mua gì?'], ['Mum', 'I want some yams.', 'Tôi muốn mua khoai sọ.']] },
      { bg: '#E2F0FF', art: { bg: 'shop', cast: [['mai', 110, 'cheer'], ['mum', 290]], props: [['🪀', 205, 150, 40, 'ring']] },
        lines: [['Mai', 'I want some yo-yos!', 'Con muốn mấy cái yo-yo!'], ['Mum', 'OK.', 'Được.']] },
    ],
    quiz: [
      { q: 'What does Mai want first?', vi: 'Đầu tiên Mai muốn gì?', opts: ['🍠', '🥣', '🪀'], a: 1 },
      { q: 'What does Mum want?', vi: 'Mẹ muốn gì?', opts: ['🍠', '🪀', '🥣'], a: 0 },
      { q: 'What toy does Mai want?', vi: 'Mai muốn đồ chơi gì?', opts: ['🥣', '🍠', '🪀'], a: 2 },
    ],
    talk: [
      ['What do you want?', 'I want some yams.', [['yam']], [['🍠', 'yams']]],
      ['What do you want?', 'I want some yogurt.', [['yogurt', 'yoghurt']], [['🥣', 'yogurt']]],
      ['What do you want?', 'I want some yo-yos.', [['yo', 'yoyo']], [['🪀', 'yo-yos']]],
    ],
    find: { who: 'mum', title: 'Ở cửa hàng', photo: [['🥣', 'yogurt'], ['🍠', 'yams'], ['🪀', 'yo-yos']],
      items: [['I want some yo-yos.', 2], ['I want some yogurt.', 0], ['I want some yams.', 1]] },
    tell: { title: 'Em muốn gì?', items: [['🥣', 'yogurt', 'sữa chua', { k: 'yog' }], ['🍠', 'yams', 'khoai sọ', { k: 'yam' }], ['🪀', 'yo-yos', 'yo-yo', { k: 'yo' }]], ask: 'What do you want?', model: 'I want some {en}.', ideas: [['{k}']] },
    words: [['yogurt', 'sữa chua', 'I want some yogurt.', 0], ['yams', 'khoai sọ', 'I want some yams.', 1], ['yo-yos', 'cái yo-yo', 'I want some yo-yos!', 2]] }),

  // ===== Unit 10: At the zoo =====
  '2-10': kid({ title: 'Do you like the zebra?', vi: 'Bạn thích ngựa vằn không?', cast: ['ben', 'lucy', 'keeper'], host: 'Lucy',
    panels: [
      { bg: '#E4F6D6', art: { bg: 'zoo', cast: [['ben', 110, 'cheer'], ['lucy', 290]] },
        lines: [['Lucy', 'Do you like the zoo?', 'Bạn thích vườn thú không?'], ['Ben', 'Yes, I do!', 'Có chứ!']] },
      { bg: '#FFF6D6', art: { bg: 'zoo', cast: [['lucy', 110, 'point'], ['ben', 290]], props: [['🦓', 205, 170, 54, 'ring']] },
        lines: [['Lucy', 'Do you like the zebra?', 'Bạn thích ngựa vằn không?'], ['Ben', 'Yes, I do.', 'Có.']] },
      { bg: '#E4F6D6', art: { bg: 'zoo', cast: [['keeper', 110, 'point'], ['ben', 290]], props: [['🐃', 205, 175, 52, 'ring']] },
        lines: [['Zookeeper', 'This is a zebu. Do you like the zebu?', 'Đây là bò u. Cháu thích bò u không?'], ['Ben', "No, I don't.", 'Cháu không thích ạ.']] },
    ],
    quiz: [
      { q: 'Does Ben like the zoo?', vi: 'Ben có thích vườn thú không?', opts: ['❌', '✅'], a: 1 },
      { q: 'Find the zebra.', vi: 'Chạm vào ngựa vằn.', opts: ['🦓', '🐃', '🐴'], a: 0 },
      { q: 'Find the zebu.', vi: 'Chạm vào bò u.', opts: ['🦓', '🐴', '🐃'], a: 2 },
    ],
    talk: [
      ['Do you like the zebra?', 'Yes, I do.', YN, [['🦓', 'zebra']]],
      ['What is it?', "It's a zebra.", [['zebra']], [['🦓', 'zebra']]],
      ['Do you like the zoo?', 'Yes, I do.', YN, [['🐾', 'zoo']]],
    ],
    find: { who: 'lucy', title: 'Ở vườn thú', photo: [['🐾', 'zoo'], ['🦓', 'zebra'], ['🐃', 'zebu']],
      items: [['Do you like the zebu?', 2], ['Do you like the zebra?', 1], ['Do you like the zoo?', 0]] },
    tell: { title: 'Em có thích không?', items: [['🦓', 'zebra', 'ngựa vằn'], ['🐃', 'zebu', 'bò u'], ['🐒', 'monkey', 'con khỉ'], ['🐯', 'tiger', 'con hổ']], ask: 'Do you like the {en}?', model: 'Yes, I do.', ideas: YN },
    words: [['zoo', 'vườn thú', 'Do you like the zoo?', 0], ['zebra', 'ngựa vằn', 'Do you like the zebra?', 1], ['zebu', 'bò u', 'This is a zebu. Do you like the zebu?', 2]] }),

  // ===== Unit 11: In the playground =====
  '2-11': kid({ title: "They're sliding!", vi: 'Các bạn đang trượt!', cast: ['nam', 'mai', 'bill'], host: 'Bill',
    panels: [
      { bg: '#E4F6D6', art: { bg: 'playground', cast: [['bill', 110, 'point'], ['nam', 230, 'cheer'], ['mai', 330, 'cheer']] },
        lines: [['', 'In the playground.', 'Ở sân chơi.'], ['Bill', "Look! They're sliding.", 'Nhìn kìa! Các bạn đang trượt cầu trượt.']] },
      { bg: '#FFF6D6', art: { bg: 'playground', cast: [['nam', 120, 'cheer'], ['mai', 290, 'cheer']], props: [['🚴', 205, 175, 46, 'ring']] },
        lines: [['', "They're riding bikes.", 'Các bạn đang đạp xe.'], ['Mai', 'Yay!', 'Hay quá!']] },
      { bg: '#E2F0FF', art: { bg: 'playground', cast: [['bill', 110], ['nam', 290, 'cheer']], props: [['🚗', 205, 180, 44, 'ring']] },
        lines: [['Nam', "Now they're driving cars!", 'Bây giờ các bạn đang lái ô tô!'], ['Bill', 'Beep, beep!', 'Bim bim!']] },
    ],
    quiz: [
      { q: 'What are they doing first?', vi: 'Đầu tiên các bạn làm gì?', opts: ['🚴', '🛝', '🚗'], a: 1 },
      { q: 'Find: riding bikes.', vi: 'Chạm vào hình đạp xe.', opts: ['🚴', '🚗', '🛝'], a: 0 },
      { q: 'Find: driving cars.', vi: 'Chạm vào hình lái ô tô.', opts: ['🛝', '🚴', '🚗'], a: 2 },
    ],
    talk: [
      ['What are they doing?', "They're riding bikes.", [['rid', 'bike', 'cycl']], [['🚴', 'riding bikes']]],
      ['What are they doing?', "They're sliding.", [['slid', 'slide']], [['🛝', 'sliding']]],
      ['What are they doing?', "They're driving cars.", [['driv', 'car']], [['🚗', 'driving cars']]],
    ],
    find: { who: 'bill', title: 'Ở sân chơi', photo: [['🛝', 'sliding'], ['🚴', 'riding bikes'], ['🚗', 'driving cars']],
      items: [["They're driving cars.", 2], ["They're sliding.", 0], ["They're riding bikes.", 1]] },
    tell: { title: 'Các bạn đang làm gì?', items: [['🛝', 'sliding', 'trượt cầu trượt', { k: 'slid' }], ['🚴', 'riding bikes', 'đạp xe', { k: 'rid' }], ['🚗', 'driving cars', 'lái ô tô', { k: 'driv' }]], ask: 'What are they doing?', model: "They're {en}.", ideas: [['{k}']] },
    words: [['playground', 'sân chơi', 'In the playground.', 0], ['sliding', 'trượt cầu trượt', "Look! They're sliding.", 0], ['riding bikes', 'đạp xe', "They're riding bikes.", 1], ['driving cars', 'lái ô tô', "Now they're driving cars!", 2]] }),

  // ===== Unit 12: At the café =====
  '2-12': kid({ title: 'The cake is on the table', vi: 'Cái bánh ở trên bàn', cast: ['mary', 'tom', 'seller'], host: 'Mary',
    panels: [
      { bg: '#FFF1D6', art: { bg: 'cafe', cast: [['seller', 110], ['mary', 290, 'cheer']], props: [['🍰', 205, 150, 40, 'ring']] },
        lines: [['Shop assistant', 'Here you are.', 'Của cháu đây.'], ['Mary', 'The cake is on the table.', 'Cái bánh ở trên bàn.']] },
      { bg: '#FFF6D6', art: { bg: 'cafe', cast: [['tom', 110, 'point'], ['mary', 290]], props: [['🍇', 205, 150, 40, 'ring']] },
        lines: [['Tom', 'The grapes are on the table.', 'Những quả nho ở trên bàn.'], ['Mary', 'Yummy!', 'Ngon quá!']] },
      { bg: '#E2F0FF', art: { bg: 'cafe', cast: [['mary', 110, 'point'], ['tom', 290, 'cheer']], props: [['🍌', 180, 150, 36], ['🍎', 225, 150, 36]] },
        lines: [['Mary', 'The bananas are on the table.', 'Những quả chuối ở trên bàn.'], ['Tom', 'The apple is on the table!', 'Quả táo ở trên bàn!']] },
    ],
    quiz: [
      { q: 'Find the cake.', vi: 'Chạm vào cái bánh.', opts: ['🍇', '🍰', '🍌'], a: 1 },
      { q: 'Find the grapes.', vi: 'Chạm vào chùm nho.', opts: ['🍇', '🍎', '🍰'], a: 0 },
      { q: 'Where is the cake?', vi: 'Cái bánh ở đâu?', opts: ['🛏️', '🚪', '🍽️'], a: 2 },
    ],
    talk: [
      ['Where is the cake?', 'The cake is on the table.', [['table']], [['🍰', 'cake']]],
      ['What is on the table?', 'The grapes are on the table.', [['grape']], [['🍇', 'grapes']]],
      ['What is on the table?', 'The bananas are on the table.', [['banana']], [['🍌', 'bananas']]],
    ],
    find: { who: 'mary', title: 'Trên bàn có gì?', photo: [['🍰', 'cake'], ['🍇', 'grapes'], ['🍌', 'bananas'], ['🍎', 'apple']],
      items: [['The grapes are on the table.', 1], ['The apple is on the table.', 3], ['The cake is on the table.', 0], ['The bananas are on the table.', 2]] },
    tell: { title: 'Trên bàn có gì?', items: [['🍰', 'cake', 'cái bánh', { v: 'is' }], ['🍇', 'grapes', 'quả nho', { v: 'are' }], ['🍌', 'bananas', 'quả chuối', { v: 'are' }], ['🍎', 'apple', 'quả táo', { v: 'is' }]],
      ask: 'What is on the table?', model: 'The {en} {v} on the table.' },
    words: [['cake', 'cái bánh', 'The cake is on the table.', 0], ['table', 'cái bàn', 'The cake is on the table.', 0], ['grapes', 'quả nho', 'The grapes are on the table.', 1]] }),

  // ===== Unit 13: In the maths class =====
  '2-13': kid({ title: 'What number is it?', vi: 'Đây là số mấy?', cast: ['minh', 'linh', 'mr_long'], host: 'Mr Long',
    panels: [
      { bg: '#FFF6E0', art: { bg: 'classroom', cast: [['mr_long', 110, 'point'], ['minh', 290]], props: [['🔢', 170, 90, 36]] },
        lines: [['Mr Long', 'What number is it?', 'Đây là số mấy?'], ['Minh', "It's eleven.", 'Số mười một ạ.']] },
      { bg: '#FFF6E0', art: { bg: 'classroom', cast: [['mr_long', 110], ['linh', 290, 'cheer']] },
        lines: [['Mr Long', 'And this one?', 'Còn số này?'], ['Linh', "It's twelve.", 'Số mười hai ạ.']] },
      { bg: '#FFEFF6', art: { bg: 'classroom', cast: [['minh', 110, 'cheer'], ['linh', 290, 'cheer']] },
        lines: [['Minh', "It's thirteen.", 'Số mười ba.'], ['Linh', 'Fourteen, fifteen!', 'Mười bốn, mười lăm!']] },
    ],
    quiz: [
      { q: 'Eleven. Find the number.', vi: 'Mười một. Chạm vào số đúng.', opts: ['12', '11', '15'], a: 1 },
      { q: 'Twelve. Find the number.', vi: 'Mười hai. Chạm vào số đúng.', opts: ['12', '13', '14'], a: 0 },
      { q: 'Fifteen. Find the number.', vi: 'Mười lăm. Chạm vào số đúng.', opts: ['11', '13', '15'], a: 2 },
    ],
    talk: [
      ['What number is it?', "It's twelve.", [['twelve', '12']], [['12', 'twelve']]],
      ['What number is it?', "It's fourteen.", [['fourteen', '14']], [['14', 'fourteen']]],
      ['What number is it?', "It's eleven.", [['eleven', '11']], [['11', 'eleven']]],
    ],
    find: { who: 'mr_long', title: 'Số mấy?', photo: [['11', 'eleven'], ['12', 'twelve'], ['13', 'thirteen'], ['14', 'fourteen'], ['15', 'fifteen']],
      items: [["It's thirteen.", 2], ["It's eleven.", 0], ["It's fifteen.", 4], ["It's twelve.", 1], ["It's fourteen.", 3]] },
    tell: { title: 'Đọc số', items: [['11', 'eleven', 'số 11'], ['12', 'twelve', 'số 12'], ['13', 'thirteen', 'số 13'], ['14', 'fourteen', 'số 14'], ['15', 'fifteen', 'số 15']], ask: 'What number is it?', model: "It's {en}.", ideas: 'num' },
    words: [['number', 'con số', 'What number is it?', 0], ['eleven', 'số mười một', "It's eleven.", 0], ['twelve', 'số mười hai', "It's twelve.", 1], ['thirteen', 'số mười ba', "It's thirteen.", 2]] }),

  // ===== Unit 14: At home =====
  '2-14': kid({ title: 'How old is your brother?', vi: 'Anh của bạn bao nhiêu tuổi?', cast: ['lucy', 'ben', 'grandma'], host: 'Ben',
    panels: [
      { bg: '#FFF6E0', art: { bg: 'living', cast: [['ben', 110, 'point'], ['lucy', 290]], props: [['🖼️', 205, 105, 38, 'ring']] },
        lines: [['Ben', 'How old is your brother?', 'Anh của bạn bao nhiêu tuổi?'], ['Lucy', "He's nineteen.", 'Anh ấy mười chín tuổi.']] },
      { bg: '#FFEFF6', art: { bg: 'living', cast: [['ben', 110], ['lucy', 290, 'point']], props: [['🖼️', 205, 105, 38, 'ring']] },
        lines: [['Ben', 'How old is your sister?', 'Chị của bạn bao nhiêu tuổi?'], ['Lucy', "She's seventeen.", 'Chị ấy mười bảy tuổi.']] },
      { bg: '#FFF1D6', art: { bg: 'living', cast: [['grandma', 110, 'wave'], ['lucy', 290, 'cheer']] },
        lines: [['Lucy', 'This is my grandmother.', 'Đây là bà của mình.'], ['Grandma', 'Hello, Ben!', 'Chào cháu Ben!']] },
    ],
    quiz: [
      { q: 'Find the brother.', vi: 'Chạm vào anh trai.', opts: ['👧', '👦', '👵'], a: 1 },
      { q: 'Find the sister.', vi: 'Chạm vào chị gái.', opts: ['👧', '👵', '👦'], a: 0 },
      { q: "Find Lucy's grandmother.", vi: 'Chạm vào bà của Lucy.', opts: [P('lucy'), P('ben'), P('grandma')], a: 2 },
    ],
    talk: [
      ['How old is your brother?', "He's sixteen.", [['sixteen', '16']], [['👦', '16']]],
      ['How old is your sister?', "She's eighteen.", [['eighteen', '18']], [['👧', '18']]],
      ['Who is she?', "She's my grandmother.", [['grandmother', 'grandma', 'granny']], [['👵', 'grandmother']]],
    ],
    find: { who: 'ben', title: 'Gia đình', photo: [['👧', 'sister'], ['👦', 'brother'], ['👵', 'grandmother']],
      items: [["She's my grandmother.", 2], ["He's my brother.", 1], ["She's my sister.", 0]] },
    tell: { title: 'Gia đình em', items: [['👦', 'brother', 'anh, em trai', { p: 'He' }], ['👧', 'sister', 'chị, em gái', { p: 'She' }], ['👵', 'grandmother', 'bà', { p: 'She' }]], ask: 'Who is this?', model: '{p} is my {en}.' },
    words: [['brother', 'anh, em trai', 'How old is your brother?', 0], ['sister', 'chị, em gái', 'How old is your sister?', 1], ['grandmother', 'bà', 'This is my grandmother.', 2]] }),

  // ===== Unit 15: In the clothes shop =====
  '2-15': kid({ title: 'Where are the shoes?', vi: 'Đôi giày ở đâu?', cast: ['mai', 'mum', 'seller'], host: 'Mai',
    panels: [
      { bg: '#FFEFF6', art: { bg: 'mall', cast: [['mai', 110, 'cheer'], ['mum', 290]] },
        lines: [['Mai', 'I like shoes.', 'Con thích giày.'], ['Mum', 'Where are the shoes?', 'Giày ở đâu nhỉ?']] },
      { bg: '#FFF6D6', art: { bg: 'mall', cast: [['seller', 110, 'point'], ['mai', 290]], props: [['👟', 205, 180, 42, 'ring']] },
        lines: [['Shop assistant', 'Over there.', 'Ở đằng kia.'], ['Mai', 'Thank you!', 'Cháu cảm ơn!']] },
      { bg: '#E2F0FF', art: { bg: 'mall', cast: [['mum', 110, 'point'], ['mai', 290]], props: [['👔', 180, 140, 38, 'ring'], ['🩳', 228, 145, 38, 'ring']] },
        lines: [['Mum', 'Where are the shirts?', 'Áo sơ mi ở đâu?'], ['Mai', 'Over there. And the shorts!', 'Ở đằng kia ạ. Cả quần soóc nữa!']] },
    ],
    quiz: [
      { q: 'What does Mai like?', vi: 'Mai thích gì?', opts: ['👔', '👟', '🩳'], a: 1 },
      { q: 'Find the shirt.', vi: 'Chạm vào áo sơ mi.', opts: ['👔', '🩳', '👟'], a: 0 },
      { q: 'Find the shorts.', vi: 'Chạm vào quần soóc.', opts: ['👟', '👔', '🩳'], a: 2 },
    ],
    talk: [
      ['Where are the shoes?', 'Over there.', [['there', 'here']], [['👟', 'shoes']]],
      ['What do you like?', 'I like shorts.', [['short']], [['🩳', 'shorts']]],
      ['What do you like?', 'I like shirts.', [['shirt']], [['👔', 'shirts']]],
    ],
    find: { who: 'mai', title: 'Ở cửa hàng quần áo', photo: [['👔', 'shirts'], ['🩳', 'shorts'], ['👟', 'shoes']],
      items: [['Where are the shorts?', 1], ['I like shoes.', 2], ['Where are the shirts?', 0]] },
    tell: { title: 'Em thích gì?', items: [['👔', 'shirts', 'áo sơ mi'], ['🩳', 'shorts', 'quần soóc'], ['👟', 'shoes', 'đôi giày']], ask: 'What do you like?', model: 'I like {en}.' },
    words: [['shoes', 'đôi giày', 'I like shoes.', 0], ['Over there', 'ở đằng kia', 'Over there.', 1], ['shirts', 'áo sơ mi', 'Where are the shirts?', 2], ['shorts', 'quần soóc', 'Over there. And the shorts!', 2]] }),

  // ===== Unit 16: At the campsite =====
  '2-16': kid({ title: 'In the tent', vi: 'Ở trong lều', cast: ['nam', 'dad'], host: 'Dad',
    panels: [
      { bg: '#E4F6D6', art: { bg: 'camp', cast: [['dad', 110, 'point'], ['nam', 290, 'cheer']] },
        lines: [['Dad', 'Look! Our tent.', 'Nhìn này! Lều của nhà mình.'], ['Nam', 'Yay! A big tent!', 'Hay quá! Lều to quá!']] },
      { bg: '#FFF6D6', art: { bg: 'camp', cast: [['dad', 110], ['nam', 290, 'point']], props: [['🫖', 205, 165, 38, 'ring']] },
        lines: [['Nam', 'The teapot is on the table.', 'Ấm trà ở trên bàn.'], ['Dad', 'Good!', 'Giỏi lắm!']] },
      { bg: '#2E2A4F', art: { bg: 'camp', cast: [['dad', 110], ['nam', 290]], props: [['🛌', 232, 150, 28, 'ring']] },
        lines: [['Dad', 'Is the blanket near the tent?', 'Cái chăn ở gần lều à?'], ['Nam', "No, it isn't. It's in the tent.", 'Không ạ. Nó ở trong lều.']] },
    ],
    quiz: [
      { q: 'Find the tent.', vi: 'Chạm vào cái lều.', opts: ['🫖', '⛺', '🛌'], a: 1 },
      { q: 'Find the teapot.', vi: 'Chạm vào ấm trà.', opts: ['🫖', '⛺', '☕'], a: 0 },
      { q: 'Where is the blanket?', vi: 'Cái chăn ở đâu?', opts: ['🍽️', '🌳', '⛺'], a: 2 },
    ],
    talk: [
      ['Where is the blanket?', "It's in the tent.", [['tent']], [['🛌', 'blanket'], ['⛺', 'tent']]],
      ['Where is the teapot?', "It's on the table.", [['table']], [['🫖', 'teapot']]],
      ['What is it?', "It's a tent.", [['tent']], [['⛺', 'tent']]],
    ],
    find: { who: 'dad', title: 'Ở khu cắm trại', photo: [['⛺', 'tent'], ['🫖', 'teapot'], ['🛌', 'blanket']],
      items: [["It's a teapot.", 1], ["It's a blanket.", 2], ["It's a tent.", 0]] },
    tell: { title: 'Đây là gì?', items: [['⛺', 'tent', 'cái lều'], ['🫖', 'teapot', 'ấm trà'], ['🛌', 'blanket', 'cái chăn']], ask: 'What is it?', model: "It's {a}." },
    words: [['tent', 'cái lều', 'Look! Our tent.', 0], ['teapot', 'ấm trà', 'The teapot is on the table.', 1], ['blanket', 'cái chăn', 'Is the blanket near the tent?', 2]] }),
};

// ===== Dự án cuối unit cho bé: vẽ hoặc chụp ảnh, rồi quay video nói (không có phần viết) =====
const kp = (title, vi, icon, intro, photo, steps) => kidProject({ title, vi, icon, intro, photo: [photo, 'Nhờ bố mẹ chụp giúp em nhé.'], say: ['Cầm tranh lên và nói theo các câu mẫu.', steps] });
export const PROJECTS = {
  '2-1': kp('My party food', 'Món ăn ở tiệc', '🍕', 'Em vẽ món ăn em thích ở bữa tiệc, rồi quay video nói nhé!', 'Vẽ hoặc chụp ảnh món ăn em thích.', ["It's my birthday party.", 'I like pizza.', 'The popcorn is yummy.']),
  '2-2': kp('In my backyard', 'Ở sân nhà em', '🪁', 'Em vẽ bạn bè đang chơi ở sân, rồi quay video nói nhé!', 'Vẽ bạn đang thả diều hoặc đạp xe.', ["She's flying a kite.", "He's riding a bike.", "It's a kitten."]),
  '2-3': kp('At the seaside', 'Ở bờ biển', '⛵', 'Em vẽ biển, cát và cánh buồm, rồi quay video nói nhé!', 'Vẽ cảnh biển.', ["It's a sunny day.", "Let's look at the sea.", "Let's look at the sail."]),
  '2-4': kp('In the countryside', 'Ở đồng quê', '🌈', 'Em vẽ đồng quê có cầu vồng, dòng sông, con đường, rồi quay video nói nhé!', 'Vẽ cảnh đồng quê.', ['I can see the rainbow.', 'I can see the river.', 'I can see the road.']),
  '2-5': kp('In my class', 'Trong lớp em', '🟦', 'Em vẽ hình vuông và tô màu, rồi quay video nói nhé!', 'Vẽ và tô màu một hình vuông.', ["I'm colouring a square.", "It's blue.", 'Thank you!']),
  '2-6': kp('On the farm', 'Ở trang trại', '🦊', 'Em vẽ trang trại có con bò, con cáo, cái hộp, rồi quay video nói nhé!', 'Vẽ trang trại của em.', ["There's an ox.", "There's a fox.", "There's a box."]),
  '2-7': kp('In my kitchen', 'Trong bếp nhà em', '🧃', 'Em chụp ảnh nước ép, thạch hoặc mứt, rồi quay video nhờ mẹ đưa nhé!', 'Chụp ảnh đồ ăn trong bếp.', ['Pass me the juice, please.', 'Here you are.', 'Thank you!']),
  '2-8': kp('I can draw', 'Em vẽ được', '🚐', 'Em vẽ xe tải nhỏ hoặc ngôi làng, rồi quay video nói nhé!', 'Vẽ một thứ em vẽ được.', ['I can draw a van.', 'I can draw a village.', 'Look!']),
  '2-9': kp('My shopping', 'Em đi mua sắm', '🛒', 'Em vẽ đồ em muốn mua, rồi quay video nói nhé!', 'Vẽ hoặc chụp ảnh đồ em muốn mua.', ['I want some yogurt.', 'I want some yo-yos.', 'Thank you!']),
  '2-10': kp('Animals I like', 'Con vật em thích', '🦓', 'Em vẽ con vật em thích ở vườn thú, rồi quay video nói nhé!', 'Vẽ con vật em thích.', ['I like the zoo.', 'I like the zebra.', 'Do you like the zebra?']),
  '2-11': kp('In the playground', 'Ở sân chơi', '🛝', 'Em chụp ảnh hoặc vẽ các bạn đang chơi, rồi quay video nói nhé!', 'Vẽ các bạn đang chơi.', ["They're sliding.", "They're riding bikes.", "They're driving cars."]),
  '2-12': kp('On my table', 'Trên bàn nhà em', '🍇', 'Em bày hoa quả lên bàn, chụp ảnh, rồi quay video nói nhé!', 'Bày hoa quả lên bàn rồi chụp ảnh.', ['The grapes are on the table.', 'The cake is on the table.', 'Yummy!']),
  '2-13': kp('My numbers', 'Những con số', '🔢', 'Em viết các số 11 đến 15 thật to, rồi quay video đọc số nhé!', 'Viết các số 11, 12, 13, 14, 15 lên giấy.', ["It's eleven.", "It's twelve.", 'Thirteen, fourteen, fifteen!']),
  '2-14': kp('My family', 'Gia đình em', '👵', 'Em chụp ảnh gia đình, rồi quay video giới thiệu nhé!', 'Chụp ảnh gia đình em hoặc vẽ tranh.', ['This is my brother.', 'This is my sister.', 'This is my grandmother.']),
  '2-15': kp('My clothes', 'Quần áo của em', '👟', 'Em chụp ảnh quần áo, giày của em, rồi quay video nói nhé!', 'Chụp ảnh áo, quần soóc, giày của em.', ['I like shoes.', 'I like shorts.', 'I like shirts.']),
  '2-16': kp('My campsite', 'Khu cắm trại của em', '⛺', 'Em vẽ khu cắm trại có lều, ấm trà, cái chăn, rồi quay video nói nhé!', 'Vẽ khu cắm trại.', ["It's a tent.", 'The teapot is on the table.', 'The blanket is in the tent.']),
};

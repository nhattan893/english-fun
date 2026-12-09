// Truyện Lớp 1 (Global Success 1), bản rút gọn cho bé: truyện ngắn, nói theo câu mẫu, chạm hình.
// Viết gọn bằng kid() trong story-kit.js. Tranh: node tools/make-unit-art.mjs 1
import { P, kid, kidProject } from './story-kit.js';

const Y = [['yes']], N = [['no', 'not']];

export const STORIES = {
  // ===== Unit 1: In the school playground =====
  '1-1': kid({ title: 'Hi, Bill!', vi: 'Chào Bill!', cast: ['bill', 'linh'], host: 'Linh',
    panels: [
      { bg: '#E2F0FF', art: { bg: 'schoolyard', cast: [['bill', 120, 'wave'], ['linh', 280, 'wave']] },
        lines: [['Bill', "Hi, I'm Bill.", 'Chào, mình là Bill.'], ['Linh', "Hi, I'm Linh.", 'Chào, mình là Linh.']] },
      { bg: '#E4F6D6', art: { bg: 'schoolyard', cast: [['bill', 120, 'point'], ['linh', 280]], props: [['⚽', 200, 185, 44, 'ring']] },
        lines: [['Bill', 'Look! A ball.', 'Nhìn kìa! Một quả bóng.'], ['Linh', 'A ball! Yay!', 'Quả bóng! Hay quá!']] },
      { bg: '#FFF6D6', art: { bg: 'schoolyard', cast: [['linh', 110, 'point'], ['bill', 290, 'cheer']], props: [['🚲', 200, 175, 56, 'ring']] },
        lines: [['Linh', 'A bike.', 'Một chiếc xe đạp.'], ['Bill', 'My bike!', 'Xe đạp của mình!']] },
      { bg: '#FFEFF6', art: { bg: 'schoolgate', cast: [['bill', 120, 'wave'], ['linh', 280, 'wave']] },
        lines: [['Linh', 'Bye, Bill.', 'Tạm biệt Bill.'], ['Bill', 'Bye, Linh.', 'Tạm biệt Linh.']] },
    ],
    quiz: [
      { q: "Who says: Hi, I'm Bill?", vi: 'Ai nói: Chào, mình là Bill?', opts: [P('linh'), P('bill')], a: 1 },
      { q: 'Find the ball.', vi: 'Chạm vào quả bóng.', opts: ['🚲', '📖', '⚽'], a: 2 },
      { q: 'Find the bike.', vi: 'Chạm vào xe đạp.', opts: ['🚲', '⚽', '📖'], a: 0 },
    ],
    talk: [
      ["Hi, I'm Linh.", "Hi, I'm Nam.", [['hi', 'hello', 'i am', 'name', "i'm"]]],
      ['What is it?', 'A ball.', [['ball']], [['⚽', 'ball']]],
      ['What is it?', 'A bike.', [['bike', 'bicycle']], [['🚲', 'bike']]],
      ['Bye!', 'Bye, Linh.', [['bye', 'goodbye']]],
    ],
    find: { who: 'bill', title: 'Tìm đồ vật', photo: [['⚽', 'ball'], ['📖', 'book'], ['🚲', 'bike'], ['👋', 'hi'], ['🖐️', 'bye']],
      items: [['A book.', 1], ['A ball.', 0], ['A bike.', 2], ['Hi!', 3], ['Bye!', 4]] },
    tell: { title: 'Đồ vật ở sân trường', items: [['⚽', 'ball', 'quả bóng'], ['📖', 'book', 'quyển sách'], ['🚲', 'bike', 'xe đạp']], ask: 'What is it?', model: 'A {en}.' },
    words: [['Hi', 'xin chào', "Hi, I'm Bill.", 0], ['ball', 'quả bóng', 'Look! A ball.', 1], ['bike', 'xe đạp', 'A bike.', 2], ['Bye', 'tạm biệt', 'Bye, Bill.', 3]] }),

  // ===== Unit 2: In the dining room =====
  '1-2': kid({ title: 'I have a cake', vi: 'Mình có cái bánh', cast: ['mai', 'nam', 'mum'], host: 'Mai',
    panels: [
      { bg: '#FFF1D6', art: { bg: 'dining', cast: [['mai', 120, 'cheer'], ['mum', 290]], props: [['🍰', 205, 150, 44, 'ring']] },
        lines: [['Mai', 'A cake!', 'Một cái bánh!'], ['Mum', 'Yes, a cake.', 'Ừ, một cái bánh.']] },
      { bg: '#FFF6E0', art: { bg: 'dining', cast: [['nam', 120, 'point'], ['mai', 290]], props: [['🐱', 205, 185, 46, 'ring']] },
        lines: [['Nam', 'Look! A cat.', 'Nhìn kìa! Một con mèo.'], ['Mai', 'Hello, cat!', 'Chào mèo!']] },
      { bg: '#E2F0FF', art: { bg: 'dining', cast: [['nam', 120, 'cheer'], ['mai', 290, 'cheer']], props: [['🚗', 182, 165, 36, 'ring'], ['☕', 224, 160, 34, 'ring']] },
        lines: [['Nam', 'I have a car.', 'Mình có một chiếc ô tô.'], ['Mai', 'I have a cup.', 'Mình có một cái cốc.']] },
    ],
    quiz: [
      { q: 'Find the cake.', vi: 'Chạm vào cái bánh.', opts: ['☕', '🍰', '🐱'], a: 1 },
      { q: 'Find the cat.', vi: 'Chạm vào con mèo.', opts: ['🐱', '🚗', '🍰'], a: 0 },
      { q: 'What does Nam have?', vi: 'Nam có gì?', opts: ['☕', '🍰', '🚗'], a: 2 },
    ],
    talk: [
      ['What do you have?', 'I have a cake.', [['cake']], [['🍰', 'cake']]],
      ['What do you have?', 'I have a car.', [['car']], [['🚗', 'car']]],
      ['What is it?', 'A cat.', [['cat', 'kitty']], [['🐱', 'cat']]],
    ],
    find: { who: 'mai', title: 'Tìm đồ vật', photo: [['🍰', 'cake'], ['🚗', 'car'], ['☕', 'cup'], ['🐱', 'cat']],
      items: [['I have a cup.', 2], ['A cat.', 3], ['I have a car.', 1], ['A cake.', 0]] },
    tell: { title: 'Em có gì?', items: [['🍰', 'cake', 'cái bánh'], ['🚗', 'car', 'ô tô'], ['☕', 'cup', 'cái cốc'], ['🐱', 'cat', 'con mèo']], ask: 'What do you have?', model: 'I have {a}.' },
    words: [['cake', 'cái bánh', 'A cake!', 0], ['cat', 'con mèo', 'Look! A cat.', 1], ['car', 'ô tô', 'I have a car.', 2], ['cup', 'cái cốc', 'I have a cup.', 2]] }),

  // ===== Unit 3: At the street market =====
  '1-3': kid({ title: 'My hat', vi: 'Cái mũ của mình', cast: ['lucy', 'ben', 'seller'], host: 'Lucy',
    panels: [
      { bg: '#FFF1D6', art: { bg: 'shopstreet', cast: [['lucy', 110, 'point'], ['seller', 290]], props: [['🍎', 200, 165, 40, 'ring']] },
        lines: [['Lucy', 'An apple, please.', 'Cho cháu một quả táo ạ.'], ['Shop assistant', 'Here you are.', 'Đây cháu.']] },
      { bg: '#FFF6E0', art: { bg: 'shopstreet', cast: [['ben', 110, 'cheer'], ['lucy', 290]], props: [['👒', 200, 150, 44, 'ring']] },
        lines: [['Ben', 'Look! This is my hat.', 'Nhìn này! Đây là mũ của mình.'], ['Lucy', 'Nice hat!', 'Mũ đẹp quá!']] },
      { bg: '#E4F6D6', art: { bg: 'shopstreet', cast: [['lucy', 110, 'cheer'], ['ben', 290]], props: [['👜', 175, 170, 40, 'ring'], ['🥫', 235, 175, 34]] },
        lines: [['Lucy', 'This is my bag.', 'Đây là túi của mình.'], ['Ben', 'And a can!', 'Và một cái lon!']] },
    ],
    quiz: [
      { q: 'Find the apple.', vi: 'Chạm vào quả táo.', opts: ['👒', '🍎', '👜'], a: 1 },
      { q: "Find Ben's hat.", vi: 'Chạm vào mũ của Ben.', opts: ['👒', '🥫', '🍎'], a: 0 },
      { q: "Find Lucy's bag.", vi: 'Chạm vào túi của Lucy.', opts: ['🥫', '👒', '👜'], a: 2 },
    ],
    talk: [
      ['What is this?', 'This is my bag.', [['bag']], [['👜', 'bag']]],
      ['What is this?', 'This is my hat.', [['hat']], [['👒', 'hat']]],
      ['What is this?', 'This is my apple.', [['apple']], [['🍎', 'apple']]],
    ],
    find: { who: 'lucy', title: 'Ở chợ', photo: [['🍎', 'apple'], ['👜', 'bag'], ['🥫', 'can'], ['👒', 'hat']],
      items: [['A can.', 2], ['This is my hat.', 3], ['An apple.', 0], ['This is my bag.', 1]] },
    tell: { title: 'Đồ của em', items: [['👜', 'bag', 'cái túi'], ['👒', 'hat', 'cái mũ'], ['🍎', 'apple', 'quả táo'], ['🥫', 'can', 'cái lon']], ask: 'What is this?', model: 'This is my {en}.' },
    words: [['apple', 'quả táo', 'An apple, please.', 0], ['hat', 'cái mũ', 'Look! This is my hat.', 1], ['bag', 'cái túi', 'This is my bag.', 2], ['can', 'cái lon', 'And a can!', 2]] }),

  // ===== Unit 4: In the bedroom =====
  '1-4': kid({ title: 'This is a dog', vi: 'Đây là con chó', cast: ['tom', 'mary'], host: 'Tom',
    panels: [
      { bg: '#E9E4FF', art: { bg: 'bedroom', cast: [['tom', 110, 'point'], ['mary', 290]], props: [['🐶', 200, 185, 48, 'ring']] },
        lines: [['Tom', 'This is a dog.', 'Đây là con chó.'], ['Mary', 'Hello, dog!', 'Chào cún!']] },
      { bg: '#E9E4FF', art: { bg: 'bedroom', cast: [['mary', 110, 'cheer'], ['tom', 290]], props: [['🦆', 200, 175, 44, 'ring']] },
        lines: [['Mary', 'And this is a duck.', 'Còn đây là con vịt.'], ['Tom', 'Quack, quack!', 'Cạp cạp!']] },
      { bg: '#FFF6E0', art: { bg: 'bedroom', cast: [['tom', 110, 'point'], ['mary', 290, 'point']], props: [['🚪', 176, 112, 36, 'ring'], ['🗄️', 225, 168, 34]] },
        lines: [['Tom', 'This is a door.', 'Đây là cái cửa.'], ['Mary', 'This is a desk.', 'Đây là cái bàn học.']] },
    ],
    quiz: [
      { q: 'Find the dog.', vi: 'Chạm vào con chó.', opts: ['🦆', '🐶', '🚪'], a: 1 },
      { q: 'Find the duck.', vi: 'Chạm vào con vịt.', opts: ['🦆', '🐶', '🐱'], a: 0 },
      { q: 'Find the door.', vi: 'Chạm vào cái cửa.', opts: ['🐶', '🦆', '🚪'], a: 2 },
    ],
    talk: [
      ['What is this?', 'This is a dog.', [['dog', 'puppy']], [['🐶', 'dog']]],
      ['What is this?', 'This is a duck.', [['duck']], [['🦆', 'duck']]],
      ['What is this?', 'This is a door.', [['door']], [['🚪', 'door']]],
    ],
    find: { who: 'tom', title: 'Trong phòng ngủ', photo: [['🐶', 'dog'], ['🦆', 'duck'], ['🚪', 'door'], ['🗄️', 'desk']],
      items: [['This is a duck.', 1], ['This is a desk.', 3], ['This is a dog.', 0], ['This is a door.', 2]] },
    tell: { title: 'Đây là gì?', items: [['🐶', 'dog', 'con chó'], ['🦆', 'duck', 'con vịt'], ['🚪', 'door', 'cái cửa'], ['🗄️', 'desk', 'bàn học']], ask: 'What is this?', model: 'This is {a}.' },
    words: [['dog', 'con chó', 'This is a dog.', 0], ['duck', 'con vịt', 'And this is a duck.', 1], ['door', 'cái cửa', 'This is a door.', 2], ['desk', 'bàn học', 'This is a desk.', 2]] }),

  // ===== Unit 5: At the fish and chip shop =====
  '1-5': kid({ title: 'I like chips', vi: 'Mình thích khoai tây chiên', cast: ['ben', 'lucy', 'seller'], host: 'Ben',
    panels: [
      { bg: '#FFF1D6', art: { bg: 'cafe', cast: [['seller', 110], ['ben', 290]], props: [['🐟', 175, 160, 38, 'ring'], ['🍗', 235, 160, 38]] },
        lines: [['Shop assistant', 'This is fish.', 'Đây là cá.'], ['Ben', 'And this is chicken!', 'Còn đây là thịt gà!']] },
      { bg: '#FFF6D6', art: { bg: 'cafe', cast: [['ben', 110, 'cheer'], ['lucy', 290]], props: [['🍟', 200, 165, 44, 'ring']] },
        lines: [['Ben', 'I like chips.', 'Mình thích khoai tây chiên.'], ['Lucy', 'Me too!', 'Mình cũng thế!']] },
      { bg: '#E2F0FF', art: { bg: 'cafe', cast: [['lucy', 110, 'cheer'], ['ben', 290]], props: [['🥛', 200, 160, 40, 'ring']] },
        lines: [['Lucy', 'I like milk.', 'Mình thích sữa.'], ['Ben', 'Yummy!', 'Ngon quá!']] },
    ],
    quiz: [
      { q: 'Find the fish.', vi: 'Chạm vào con cá.', opts: ['🍗', '🐟', '🥛'], a: 1 },
      { q: 'What does Ben like?', vi: 'Ben thích gì?', opts: ['🍟', '🥛', '🐟'], a: 0 },
      { q: 'What does Lucy like?', vi: 'Lucy thích gì?', opts: ['🍗', '🍟', '🥛'], a: 2 },
    ],
    talk: [
      ['What do you like?', 'I like chips.', [['chip', 'fries']], [['🍟', 'chips']]],
      ['What do you like?', 'I like milk.', [['milk']], [['🥛', 'milk']]],
      ['What is this?', 'This is chicken.', [['chicken']], [['🍗', 'chicken']]],
    ],
    find: { who: 'ben', title: 'Món ăn', photo: [['🐟', 'fish'], ['🍟', 'chips'], ['🥛', 'milk'], ['🍗', 'chicken']],
      items: [['I like milk.', 2], ['This is chicken.', 3], ['I like fish.', 0], ['I like chips.', 1]] },
    tell: { title: 'Em thích món gì?', items: [['🐟', 'fish', 'cá'], ['🍟', 'chips', 'khoai tây chiên'], ['🥛', 'milk', 'sữa'], ['🍗', 'chicken', 'thịt gà']], ask: 'What do you like?', model: 'I like {en}.' },
    words: [['fish', 'cá', 'This is fish.', 0], ['chicken', 'thịt gà', 'And this is chicken!', 0], ['chips', 'khoai tây chiên', 'I like chips.', 1], ['milk', 'sữa', 'I like milk.', 2]] }),

  // ===== Unit 6: In the classroom =====
  '1-6': kid({ title: 'A red pencil', vi: 'Bút chì màu đỏ', cast: ['nam', 'linh', 'ms_hoa'], host: 'Linh',
    panels: [
      { bg: '#FFF6E0', art: { bg: 'classroom', cast: [['nam', 110, 'cheer'], ['linh', 290]], props: [['✏️', 200, 160, 42, 'ring']] },
        lines: [['Nam', 'I have a red pencil.', 'Mình có bút chì màu đỏ.'], ['Linh', 'Nice!', 'Đẹp quá!']] },
      { bg: '#FFF6E0', art: { bg: 'classroom', cast: [['linh', 110, 'point'], ['nam', 290]], props: [['🖊️', 200, 160, 42, 'ring']] },
        lines: [['Linh', "It's a red pen.", 'Đây là bút mực màu đỏ.'], ['Nam', 'Red, red, red!', 'Đỏ, đỏ, đỏ!']] },
      { bg: '#FFEFF6', art: { bg: 'classroom', cast: [['ms_hoa', 110, 'point'], ['linh', 230], ['nam', 330]], props: [['🔔', 170, 110, 40, 'ring']] },
        lines: [['Ms Hoa', "It's a red bell. Ding dong!", 'Đây là cái chuông màu đỏ. Reng reng!'], ['Linh', 'Ding dong!', 'Reng reng!']] },
    ],
    quiz: [
      { q: 'Find the pencil.', vi: 'Chạm vào bút chì.', opts: ['🔔', '✏️', '🖊️'], a: 1 },
      { q: 'Find the bell.', vi: 'Chạm vào cái chuông.', opts: ['🔔', '🖊️', '✏️'], a: 0 },
      { q: 'Find red.', vi: 'Chạm vào màu đỏ.', opts: ['🔵', '🟢', '🔴'], a: 2 },
    ],
    talk: [
      ['What is it?', "It's a red pencil.", [['pencil']], [['✏️', 'pencil']]],
      ['What is it?', "It's a red bell.", [['bell']], [['🔔', 'bell']]],
      ['What colour is it?', "It's red.", [['red']], [['🔴', 'red']]],
    ],
    find: { who: 'linh', title: 'Đồ dùng học tập', photo: [['✏️', 'pencil'], ['🖊️', 'pen'], ['🔔', 'bell'], ['🔴', 'red']],
      items: [["It's a red pen.", 1], ['I have a red bell.', 2], ['Red!', 3], ['I have a red pencil.', 0]] },
    tell: { title: 'Đồ màu đỏ của em', items: [['✏️', 'pencil', 'bút chì'], ['🖊️', 'pen', 'bút mực'], ['🔔', 'bell', 'cái chuông'], ['🎒', 'bag', 'cái cặp']], ask: 'What is it?', model: "It's a red {en}." },
    words: [['pencil', 'bút chì', 'I have a red pencil.', 0], ['pen', 'bút mực', "It's a red pen.", 1], ['red', 'màu đỏ', "It's a red pen.", 1], ['bell', 'cái chuông', "It's a red bell. Ding dong!", 2]] }),

  // ===== Unit 7: In the garden =====
  '1-7': kid({ title: "There's a goat!", vi: 'Có con dê!', cast: ['mai', 'grandpa', 'linh'], host: 'Mai',
    panels: [
      { bg: '#E4F6D6', art: { bg: 'garden', cast: [['grandpa', 110], ['mai', 290, 'cheer']], props: [['🌻', 200, 150, 40]] },
        lines: [['Grandpa', 'This is my garden.', 'Đây là khu vườn của ông.'], ['Mai', 'Wow!', 'Ồ!']] },
      { bg: '#E4F6D6', art: { bg: 'garden', cast: [['mai', 110, 'point'], ['grandpa', 290]], props: [['🚧', 200, 160, 44, 'ring']] },
        lines: [['Mai', "There's a gate.", 'Có một cái cổng.'], ['Grandpa', 'Yes!', 'Đúng rồi!']] },
      { bg: '#FFF6D6', art: { bg: 'garden', cast: [['mai', 110, 'cheer'], ['linh', 290, 'wave']], props: [['🐐', 205, 180, 50, 'ring']] },
        lines: [['Mai', "There's a girl. Hi, Linh!", 'Có một bạn gái. Chào Linh!'], ['Linh', "Look! There's a goat!", 'Nhìn kìa! Có con dê!']] },
    ],
    quiz: [
      { q: 'Find the gate.', vi: 'Chạm vào cái cổng.', opts: ['🐐', '🚧', '🌻'], a: 1 },
      { q: 'Find the goat.', vi: 'Chạm vào con dê.', opts: ['🐐', '🐶', '🦆'], a: 0 },
      { q: 'Find the girl.', vi: 'Chạm vào bạn gái.', opts: ['👨', '👦', '👧'], a: 2 },
    ],
    talk: [
      ['What can you see?', "There's a goat.", [['goat']], [['🐐', 'goat']]],
      ['What can you see?', "There's a girl.", [['girl']], [['👧', 'girl']]],
      ['What can you see?', "There's a gate.", [['gate']], [['🚧', 'gate']]],
    ],
    find: { who: 'grandpa', title: 'Trong vườn', photo: [['🌻', 'garden'], ['🚧', 'gate'], ['👧', 'girl'], ['🐐', 'goat']],
      items: [["There's a goat.", 3], ["There's a gate.", 1], ["There's a girl.", 2], ['This is my garden.', 0]] },
    tell: { title: 'Em thấy gì trong vườn?', items: [['🐐', 'goat', 'con dê'], ['🚧', 'gate', 'cái cổng'], ['👧', 'girl', 'bạn gái'], ['🌻', 'flower', 'bông hoa']], ask: 'What can you see?', model: "There's {a}." },
    words: [['garden', 'khu vườn', 'This is my garden.', 0], ['gate', 'cái cổng', "There's a gate.", 1], ['girl', 'bạn gái', "There's a girl. Hi, Linh!", 2], ['goat', 'con dê', "Look! There's a goat!", 2]] }),

  // ===== Unit 8: In the park =====
  '1-8': kid({ title: 'Touch your head!', vi: 'Chạm vào đầu!', cast: ['ben', 'mary', 'keeper'], host: 'Mary',
    panels: [
      { bg: '#E4F6D6', art: { bg: 'park', cast: [['ben', 110, 'point'], ['mary', 290]], props: [['🐴', 205, 175, 56, 'ring']] },
        lines: [['Ben', "Look! It's a horse.", 'Nhìn kìa! Một con ngựa.'], ['Mary', 'Hello, horse!', 'Chào ngựa!']] },
      { bg: '#E4F6D6', art: { bg: 'park', cast: [['mary', 110, 'cheer'], ['ben', 290, 'cheer']] },
        lines: [['Mary', 'Touch your head.', 'Chạm vào đầu.'], ['Ben', 'Head!', 'Đầu!']] },
      { bg: '#FFF6D6', art: { bg: 'park', cast: [['mary', 110, 'cheer'], ['ben', 290, 'wave']], props: [['✋', 200, 120, 40, 'ring']] },
        lines: [['Mary', 'Touch your hand.', 'Chạm vào tay.'], ['Ben', 'Touch your hair!', 'Chạm vào tóc!']] },
    ],
    quiz: [
      { q: 'Find the horse.', vi: 'Chạm vào con ngựa.', opts: ['🐐', '🐴', '🐶'], a: 1 },
      { q: 'Find the hand.', vi: 'Chạm vào bàn tay.', opts: ['✋', '🦶', '🙆'], a: 0 },
      { q: 'Find the hair.', vi: 'Chạm vào tóc.', opts: ['✋', '🐴', '💇'], a: 2 },
    ],
    talk: [
      ['What is it?', "It's a horse.", [['horse']], [['🐴', 'horse']]],
      ['What is it?', "It's a hand.", [['hand']], [['✋', 'hand']]],
      ['Touch your head!', 'Touch your head.', [['head']], [['🙆', 'head']]],
    ],
    find: { who: 'mary', title: 'Chạm vào đâu?', photo: [['🙆', 'head'], ['✋', 'hand'], ['💇', 'hair'], ['🐴', 'horse']],
      items: [['Touch your hair.', 2], ["It's a horse.", 3], ['Touch your head.', 0], ['Touch your hand.', 1]] },
    tell: { title: 'Chạm và nói', items: [['🙆', 'head', 'đầu'], ['✋', 'hand', 'tay'], ['💇', 'hair', 'tóc']], ask: 'Touch your {en}!', model: 'Touch your {en}.' },
    words: [['horse', 'con ngựa', "Look! It's a horse.", 0], ['head', 'cái đầu', 'Touch your head.', 1], ['hand', 'bàn tay', 'Touch your hand.', 2], ['hair', 'tóc', 'Touch your hair!', 2]] }),

  // ===== Unit 9: In the shop =====
  '1-9': kid({ title: 'How many clocks?', vi: 'Có mấy cái đồng hồ?', cast: ['nam', 'mum', 'seller'], host: 'Nam',
    panels: [
      { bg: '#FFF1D6', art: { bg: 'shop', cast: [['nam', 110, 'point'], ['mum', 290]], props: [['🕰️', 178, 110, 34, 'ring'], ['🕰️', 222, 110, 34, 'ring']] },
        lines: [['Mum', 'How many clocks?', 'Có mấy cái đồng hồ?'], ['Nam', 'Two.', 'Hai cái.']] },
      { bg: '#FFF6E0', art: { bg: 'shop', cast: [['nam', 110, 'cheer'], ['seller', 290]], props: [['🔒', 165, 150, 30], ['🔒', 200, 150, 30], ['🔒', 235, 150, 30]] },
        lines: [['Shop assistant', 'How many locks?', 'Có mấy cái ổ khóa?'], ['Nam', 'Three.', 'Ba cái.']] },
      { bg: '#E2F0FF', art: { bg: 'shop', cast: [['mum', 110, 'point'], ['nam', 290]], props: [['🍲', 180, 165, 34], ['🍲', 222, 165, 34]] },
        lines: [['Mum', 'There are two pots.', 'Có hai cái nồi.'], ['Nam', 'One, two!', 'Một, hai!']] },
    ],
    quiz: [
      { q: 'How many clocks? Two.', vi: 'Có hai cái đồng hồ. Chạm vào hình đúng.', opts: ['🕰️', '🕰️🕰️', '🕰️🕰️🕰️'], a: 1 },
      { q: 'How many locks? Three.', vi: 'Có ba cái ổ khóa. Chạm vào hình đúng.', opts: ['🔒🔒🔒', '🔒', '🔒🔒'], a: 0 },
      { q: 'Find the pot.', vi: 'Chạm vào cái nồi.', opts: ['🔒', '🕰️', '🍲'], a: 2 },
    ],
    talk: [
      ['How many clocks?', 'Two.', [['two', '2']], [['🕰️🕰️', 'clocks']]],
      ['How many locks?', 'Three.', [['three', '3']], [['🔒🔒🔒', 'locks']]],
      ['How many pots?', 'Four.', [['four', '4']], [['🍲🍲🍲🍲', 'pots']]],
    ],
    find: { who: 'nam', title: 'Ở cửa hàng', photo: [['🕰️', 'clock'], ['🔒', 'lock'], ['🧹', 'mop'], ['🍲', 'pot']],
      items: [['A mop.', 2], ['A clock.', 0], ['A pot.', 3], ['A lock.', 1]] },
    tell: { title: 'Đếm đồ vật', items: [['🕰️🕰️', 'clocks', 'đồng hồ: 2', { n: 'Two' }], ['🔒🔒🔒', 'locks', 'ổ khóa: 3', { n: 'Three' }], ['🧹🧹🧹🧹', 'mops', 'cây lau nhà: 4', { n: 'Four' }], ['🍲', 'pots', 'cái nồi: 1', { n: 'One' }]],
      ask: 'How many {en}?', model: '{n}.', ideas: 'num' },
    words: [['clocks', 'đồng hồ', 'How many clocks?', 0], ['Two', 'hai', 'Two.', 0], ['locks', 'ổ khóa', 'How many locks?', 1], ['pots', 'cái nồi', 'There are two pots.', 2]] }),

  // ===== Unit 10: At the zoo =====
  '1-10': kid({ title: "That's a monkey!", vi: 'Kia là con khỉ!', cast: ['linh', 'mum', 'keeper'], host: 'Linh',
    panels: [
      { bg: '#E4F6D6', art: { bg: 'zoo', cast: [['linh', 110, 'point'], ['mum', 290]], props: [['🐒', 205, 120, 50, 'ring']] },
        lines: [['Linh', "That's a monkey!", 'Kia là con khỉ!'], ['Mum', 'Yes. A funny monkey.', 'Ừ. Con khỉ vui nhộn.']] },
      { bg: '#FFF6D6', art: { bg: 'zoo', cast: [['keeper', 110], ['linh', 290, 'cheer']], props: [['🥭', 205, 160, 40, 'ring']] },
        lines: [['Zookeeper', "There's a mango.", 'Có một quả xoài.'], ['Linh', 'For the monkey!', 'Cho con khỉ!']] },
      { bg: '#E4F6D6', art: { bg: 'zoo', cast: [['linh', 110, 'point'], ['mum', 290]], props: [['🐭', 205, 190, 36, 'ring']] },
        lines: [['Linh', "Look! That's a mouse.", 'Nhìn kìa! Kia là con chuột.'], ['Mum', 'Ha! A little mouse.', 'A! Một chú chuột nhỏ.']] },
    ],
    quiz: [
      { q: 'Find the monkey.', vi: 'Chạm vào con khỉ.', opts: ['🐭', '🐒', '🐴'], a: 1 },
      { q: 'Find the mango.', vi: 'Chạm vào quả xoài.', opts: ['🥭', '🍎', '🍋'], a: 0 },
      { q: 'Find the mouse.', vi: 'Chạm vào con chuột.', opts: ['🐒', '🐱', '🐭'], a: 2 },
    ],
    talk: [
      ['What is that?', "That's a monkey.", [['monkey']], [['🐒', 'monkey']]],
      ['What is that?', "That's a mouse.", [['mouse']], [['🐭', 'mouse']]],
      ['What is that?', "That's a mango.", [['mango']], [['🥭', 'mango']]],
    ],
    find: { who: 'linh', title: 'Ở vườn thú', photo: [['🐒', 'monkey'], ['🐭', 'mouse'], ['🥭', 'mango'], ['👩', 'mother']],
      items: [["That's a mango.", 2], ["That's my mother.", 3], ["That's a mouse.", 1], ["That's a monkey.", 0]] },
    tell: { title: 'Kia là gì?', items: [['🐒', 'monkey', 'con khỉ'], ['🐭', 'mouse', 'con chuột'], ['🥭', 'mango', 'quả xoài']], ask: 'What is that?', model: "That's {a}." },
    words: [['monkey', 'con khỉ', "That's a monkey!", 0], ['mango', 'quả xoài', "There's a mango.", 1], ['mouse', 'con chuột', "Look! That's a mouse.", 2]] }),

  // ===== Unit 11: At the bus stop =====
  '1-11': kid({ title: 'Look at the bus!', vi: 'Nhìn xe buýt kìa!', cast: ['bill', 'mai'], host: 'Mai',
    panels: [
      { bg: '#E2F0FF', art: { bg: 'busstop', cast: [['bill', 110, 'point'], ['mai', 290]], props: [['☀️', 52, 48, 36]] },
        lines: [['Bill', 'Look at the sun.', 'Nhìn mặt trời kìa.'], ['Mai', "It's hot!", 'Nóng quá!']] },
      { bg: '#FFF6D6', art: { bg: 'busstop', cast: [['mai', 110, 'point'], ['bill', 290]], props: [['🚚', 205, 165, 54, 'ring']] },
        lines: [['Mai', 'Look at the truck.', 'Nhìn xe tải kìa.'], ['Bill', 'A big truck!', 'Xe tải to quá!']] },
      { bg: '#E2F0FF', art: { bg: 'busstop', cast: [['bill', 110, 'cheer'], ['mai', 290, 'cheer']], props: [['🚌', 205, 160, 56, 'ring']] },
        lines: [['Bill', 'Look at the bus!', 'Nhìn xe buýt kìa!'], ['Mai', "Bill is running. He's running!", 'Bill đang chạy. Bạn ấy đang chạy!']] },
    ],
    quiz: [
      { q: 'Find the sun.', vi: 'Chạm vào mặt trời.', opts: ['🚌', '☀️', '🚚'], a: 1 },
      { q: 'Find the truck.', vi: 'Chạm vào xe tải.', opts: ['🚚', '🚌', '🚲'], a: 0 },
      { q: 'What is Bill doing?', vi: 'Bill đang làm gì?', opts: ['🛌', '🍽️', '🏃'], a: 2 },
    ],
    talk: [
      ['What is it?', 'Look at the bus.', [['bus']], [['🚌', 'bus']]],
      ['What is he doing?', "He's running.", [['run']], [['🏃', 'running']]],
      ['What is it?', 'Look at the truck.', [['truck', 'lorry']], [['🚚', 'truck']]],
    ],
    find: { who: 'mai', title: 'Ở trạm xe buýt', photo: [['🚌', 'bus'], ['☀️', 'sun'], ['🚚', 'truck'], ['🏃', 'running']],
      items: [['Look at the truck.', 2], ["He's running.", 3], ['Look at the bus.', 0], ['Look at the sun.', 1]] },
    tell: { title: 'Nhìn kìa!', items: [['🚌', 'bus', 'xe buýt'], ['☀️', 'sun', 'mặt trời'], ['🚚', 'truck', 'xe tải']], ask: 'What can you see?', model: 'Look at the {en}.' },
    words: [['sun', 'mặt trời', 'Look at the sun.', 0], ['truck', 'xe tải', 'Look at the truck.', 1], ['bus', 'xe buýt', 'Look at the bus!', 2], ['running', 'đang chạy', "Bill is running. He's running!", 2]] }),

  // ===== Unit 12: At the lake =====
  '1-12': kid({ title: 'Look at Lucy!', vi: 'Nhìn Lucy kìa!', cast: ['lucy', 'tom'], host: 'Tom',
    panels: [
      { bg: '#E2F0FF', art: { bg: 'lakeside', cast: [['tom', 110, 'point'], ['lucy', 290, 'wave']] },
        lines: [['Tom', 'Look at the lake.', 'Nhìn cái hồ kìa.'], ['Lucy', "It's big!", 'To quá!']] },
      { bg: '#E4F6D6', art: { bg: 'lakeside', cast: [['lucy', 110, 'point'], ['tom', 290]], props: [['🍃', 205, 120, 40, 'ring']] },
        lines: [['Lucy', 'Look at the leaf.', 'Nhìn chiếc lá kìa.'], ['Tom', 'A green leaf!', 'Chiếc lá xanh!']] },
      { bg: '#FFF6D6', art: { bg: 'lakeside', cast: [['tom', 110, 'point'], ['lucy', 290, 'cheer']], props: [['🍋', 205, 165, 40, 'ring']] },
        lines: [['Tom', 'Look at Lucy!', 'Nhìn Lucy kìa!'], ['Lucy', 'Look at the lemons!', 'Nhìn những quả chanh này!']] },
    ],
    quiz: [
      { q: 'Find the leaf.', vi: 'Chạm vào chiếc lá.', opts: ['🍋', '🍃', '🏞️'], a: 1 },
      { q: 'Find the lemons.', vi: 'Chạm vào quả chanh.', opts: ['🍋', '🍎', '🥭'], a: 0 },
      { q: 'Find Lucy.', vi: 'Chạm vào Lucy.', opts: [P('tom'), P('mary'), P('lucy')], a: 2 },
    ],
    talk: [
      ['What can you see?', 'Look at the lemons.', [['lemon']], [['🍋', 'lemons']]],
      ['What can you see?', 'Look at the lake.', [['lake']], [['🏞️', 'lake']]],
      ['What can you see?', 'Look at the leaf.', [['leaf', 'leaves']], [['🍃', 'leaf']]],
    ],
    find: { who: 'tom', title: 'Bên hồ', photo: [['🏞️', 'lake'], ['🍃', 'leaf'], ['🍋', 'lemons'], [P('lucy'), 'Lucy']],
      items: [['Look at the leaf.', 1], ['Look at Lucy.', 3], ['Look at the lake.', 0], ['Look at the lemons.', 2]] },
    tell: { title: 'Nhìn kìa!', items: [['🏞️', 'lake', 'cái hồ'], ['🍃', 'leaf', 'chiếc lá'], ['🍋', 'lemons', 'quả chanh']], ask: 'What can you see?', model: 'Look at the {en}.' },
    words: [['lake', 'cái hồ', 'Look at the lake.', 0], ['leaf', 'chiếc lá', 'Look at the leaf.', 1], ['Lucy', 'bạn Lucy', 'Look at Lucy!', 2], ['lemons', 'những quả chanh', 'Look at the lemons!', 2]] }),

  // ===== Unit 13: In the school canteen =====
  '1-13': kid({ title: 'I like noodles', vi: 'Mình thích mì', cast: ['nam', 'mai'], host: 'Mai',
    panels: [
      { bg: '#FFF1D6', art: { bg: 'dining', cast: [['nam', 110, 'cheer'], ['mai', 290]], props: [['🍜', 200, 150, 44, 'ring']] },
        lines: [['Nam', 'I like noodles.', 'Mình thích mì.'], ['Mai', 'Me too!', 'Mình cũng thế!']] },
      { bg: '#FFF6D6', art: { bg: 'dining', cast: [['nam', 110], ['mai', 290, 'cheer']], props: [['🍌', 205, 150, 42, 'ring']] },
        lines: [['', "Mai is having bananas. She's having bananas.", 'Mai đang ăn chuối.'], ['Mai', 'Yummy!', 'Ngon quá!']] },
      { bg: '#FFF1D6', art: { bg: 'dining', cast: [['nam', 110, 'cheer'], ['mai', 290]], props: [['🥜', 200, 150, 38, 'ring']] },
        lines: [['Mai', "Nam is having nuts. He's having nuts.", 'Nam đang ăn lạc.'], ['Nam', 'Crunch, crunch!', 'Giòn quá!']] },
    ],
    quiz: [
      { q: 'What does Nam like?', vi: 'Nam thích gì?', opts: ['🍌', '🍜', '🥜'], a: 1 },
      { q: 'What is Mai having?', vi: 'Mai đang ăn gì?', opts: ['🍌', '🥜', '🍜'], a: 0 },
      { q: 'What is Nam having?', vi: 'Nam đang ăn gì?', opts: ['🍜', '🍌', '🥜'], a: 2 },
    ],
    talk: [
      ['What is she having?', "She's having bananas.", [['banana']], [[P('mai'), 'Mai'], ['🍌', 'bananas']]],
      ['What is he having?', "He's having nuts.", [['nut']], [[P('nam'), 'Nam'], ['🥜', 'nuts']]],
      ['What do you like?', 'I like noodles.', [['noodle']], [['🍜', 'noodles']]],
    ],
    find: { who: 'mai', title: 'Ở căng tin', photo: [['🍜', 'noodles'], ['🍌', 'bananas'], ['🥜', 'nuts']],
      items: [["He's having nuts.", 2], ['I like noodles.', 0], ["She's having bananas.", 1]] },
    tell: { title: 'Em thích món gì?', items: [['🍜', 'noodles', 'mì'], ['🍌', 'bananas', 'chuối'], ['🥜', 'nuts', 'các loại hạt']], ask: 'What do you like?', model: 'I like {en}.' },
    words: [['noodles', 'mì sợi', 'I like noodles.', 0], ['bananas', 'những quả chuối', "Mai is having bananas. She's having bananas.", 1], ['nuts', 'các loại hạt', "Nam is having nuts. He's having nuts.", 2]] }),

  // ===== Unit 14: In the toy shop =====
  '1-14': kid({ title: 'I can see a teddy bear', vi: 'Mình thấy gấu bông', cast: ['lucy', 'ben', 'seller'], host: 'Ben',
    panels: [
      { bg: '#FFEFF6', art: { bg: 'toyshop', cast: [['lucy', 110, 'point'], ['ben', 290]], props: [['🧸', 205, 150, 46, 'ring']] },
        lines: [['Lucy', 'I can see a teddy bear.', 'Mình thấy một con gấu bông.'], ['Ben', 'It\'s cute!', 'Dễ thương quá!']] },
      { bg: '#FFF6D6', art: { bg: 'toyshop', cast: [['ben', 110, 'point'], ['lucy', 290]], props: [['🐯', 180, 155, 40, 'ring'], ['🐢', 232, 170, 36, 'ring']] },
        lines: [['Ben', 'I can see a tiger.', 'Mình thấy một con hổ.'], ['Lucy', 'I can see a turtle.', 'Mình thấy một con rùa.']] },
      { bg: '#E2F0FF', art: { bg: 'toyshop', cast: [['seller', 110], ['ben', 290, 'cheer']], props: [['🪀', 205, 160, 40, 'ring']] },
        lines: [['Shop assistant', 'Look! A top.', 'Nhìn này! Một con quay.'], ['Ben', 'I can see a top!', 'Mình thấy con quay!']] },
    ],
    quiz: [
      { q: 'Find the teddy bear.', vi: 'Chạm vào con gấu bông.', opts: ['🐯', '🧸', '🐢'], a: 1 },
      { q: 'Find the turtle.', vi: 'Chạm vào con rùa.', opts: ['🐢', '🐯', '🧸'], a: 0 },
      { q: 'Find the tiger.', vi: 'Chạm vào con hổ.', opts: ['🧸', '🐢', '🐯'], a: 2 },
    ],
    talk: [
      ['What can you see?', 'I can see a teddy bear.', [['teddy', 'bear']], [['🧸', 'teddy bear']]],
      ['What can you see?', 'I can see a tiger.', [['tiger']], [['🐯', 'tiger']]],
      ['What can you see?', 'I can see a turtle.', [['turtle', 'tortoise']], [['🐢', 'turtle']]],
    ],
    find: { who: 'ben', title: 'Ở cửa hàng đồ chơi', photo: [['🧸', 'teddy bear'], ['🐯', 'tiger'], ['🐢', 'turtle'], ['🪀', 'top']],
      items: [['I can see a turtle.', 2], ['I can see a top.', 3], ['I can see a teddy bear.', 0], ['I can see a tiger.', 1]] },
    tell: { title: 'Em thấy đồ chơi gì?', items: [['🧸', 'teddy bear', 'gấu bông'], ['🐯', 'tiger', 'con hổ'], ['🐢', 'turtle', 'con rùa'], ['🪀', 'top', 'con quay']], ask: 'What can you see?', model: 'I can see {a}.' },
    words: [['teddy bear', 'gấu bông', 'I can see a teddy bear.', 0], ['tiger', 'con hổ', 'I can see a tiger.', 1], ['turtle', 'con rùa', 'I can see a turtle.', 1], ['top', 'con quay', 'I can see a top!', 2]] }),

  // ===== Unit 15: At the football match =====
  '1-15': kid({ title: "That's my father!", vi: 'Kia là bố mình!', cast: ['minh', 'dad', 'linh'], host: 'Linh',
    panels: [
      { bg: '#E4F6D6', art: { bg: 'field', cast: [['minh', 110, 'point'], ['linh', 290]], props: [['⚽', 205, 190, 36, 'ring']] },
        lines: [['Minh', "Look! That's my father.", 'Nhìn kìa! Kia là bố mình.'], ['Linh', 'He likes football!', 'Bố bạn thích bóng đá!']] },
      { bg: '#E4F6D6', art: { bg: 'field', cast: [['dad', 120, 'cheer'], ['minh', 290]], props: [['🦶', 205, 190, 36, 'ring']] },
        lines: [['Dad', "Kick it! It's a foot.", 'Sút đi! Đây là bàn chân.'], ['Minh', 'Goal!', 'Vào!']] },
      { bg: '#FFF6D6', art: { bg: 'field', cast: [['linh', 110, 'point'], ['minh', 290, 'cheer']] },
        lines: [['Linh', 'Point to your face.', 'Chỉ vào mặt bạn.'], ['Minh', 'Point to your foot!', 'Chỉ vào chân bạn!']] },
    ],
    quiz: [
      { q: "Find Minh's father.", vi: 'Chạm vào bố của Minh.', opts: [P('minh'), P('dad'), P('linh')], a: 1 },
      { q: 'Find the foot.', vi: 'Chạm vào bàn chân.', opts: ['🦶', '✋', '🙂'], a: 0 },
      { q: 'Find the face.', vi: 'Chạm vào khuôn mặt.', opts: ['🦶', '⚽', '🙂'], a: 2 },
    ],
    talk: [
      ['What is it?', "It's a foot.", [['foot', 'feet']], [['🦶', 'foot']]],
      ['Who is that?', "That's my father.", [['father', 'dad']], [['👨', 'father']]],
      ['Point to your face!', 'Point to your face.', [['face']], [['🙂', 'face']]],
    ],
    find: { who: 'linh', title: 'Ở trận bóng', photo: [['🦶', 'foot'], ['🙂', 'face'], ['👨', 'father'], ['⚽', 'football']],
      items: [['Point to your face.', 1], ["That's my father.", 2], ['I like football.', 3], ['Point to your foot.', 0]] },
    tell: { title: 'Chỉ và nói', items: [['🙂', 'face', 'khuôn mặt'], ['🦶', 'foot', 'bàn chân'], ['✋', 'hand', 'bàn tay']], ask: 'Point to your {en}!', model: 'Point to your {en}.' },
    words: [['father', 'bố', "Look! That's my father.", 0], ['football', 'bóng đá', 'He likes football!', 0], ['foot', 'bàn chân', "Kick it! It's a foot.", 1], ['face', 'khuôn mặt', 'Point to your face.', 2]] }),

  // ===== Unit 16: At home =====
  '1-16': kid({ title: 'How many windows?', vi: 'Có mấy cái cửa sổ?', cast: ['mai', 'mum'], host: 'Mum',
    panels: [
      { bg: '#FFF6E0', art: { bg: 'living', cast: [['mum', 110, 'point'], ['mai', 290]] },
        lines: [['Mum', 'How many windows?', 'Có mấy cái cửa sổ?'], ['Mai', 'One, two. Two windows!', 'Một, hai. Hai cái cửa sổ!']] },
      { bg: '#E2F0FF', art: { bg: 'kitchen', cast: [['mum', 110], ['mai', 290, 'cheer']], props: [['🧼', 205, 150, 40, 'ring']] },
        lines: [['', 'Mum is washing the cups.', 'Mẹ đang rửa cốc.'], ['Mai', 'Water, water!', 'Nước, nước!']] },
      { bg: '#FFF6E0', art: { bg: 'living', cast: [['mai', 110, 'cheer'], ['mum', 290]], props: [['🖊️', 168, 140, 20], ['🖊️', 189, 140, 20], ['🖊️', 210, 140, 20], ['🖊️', 231, 140, 20], ['🖊️', 168, 166, 20], ['🖊️', 189, 166, 20], ['🖊️', 210, 166, 20], ['🖊️', 231, 166, 20]] },
        lines: [['Mum', 'How many pens? Eight.', 'Có mấy cái bút? Tám cái.'], ['Mai', 'Nine, ten!', 'Chín, mười!']] },
    ],
    quiz: [
      { q: 'Six. Find the number.', vi: 'Số sáu. Chạm vào số đúng.', opts: ['5️⃣', '6️⃣', '8️⃣'], a: 1 },
      { q: 'What is Mum washing?', vi: 'Mẹ đang rửa gì?', opts: ['☕', '🪟', '🖊️'], a: 0 },
      { q: 'How many pens? Eight.', vi: 'Có tám cái bút. Chạm vào số đúng.', opts: ['6️⃣', '7️⃣', '8️⃣'], a: 2 },
    ],
    talk: [
      ['How many windows?', 'Six.', [['six', '6']], [['🪟🪟🪟🪟🪟🪟', 'windows']]],
      ['How many pens?', 'Seven.', [['seven', '7']], [['🖊️🖊️🖊️🖊️🖊️🖊️🖊️', 'pens']]],
      ['How many lemons?', 'Ten.', [['ten', '10']], [['🍋🍋🍋🍋🍋🍋🍋🍋🍋🍋', 'lemons']]],
    ],
    find: { who: 'mum', title: 'Số mấy?', photo: [['6️⃣', 'six'], ['7️⃣', 'seven'], ['8️⃣', 'eight'], ['9️⃣', 'nine'], ['🔟', 'ten']],
      items: [['Eight.', 2], ['Six.', 0], ['Ten.', 4], ['Seven.', 1], ['Nine.', 3]] },
    tell: { title: 'Cùng đếm', items: [['6️⃣', 'six', 'số 6'], ['7️⃣', 'seven', 'số 7'], ['8️⃣', 'eight', 'số 8'], ['9️⃣', 'nine', 'số 9'], ['🔟', 'ten', 'số 10']], ask: 'What number is it?', model: "It's {en}.", ideas: 'num' },
    words: [['windows', 'cửa sổ', 'How many windows?', 0], ['washing', 'đang rửa', 'Mum is washing the cups.', 1], ['Water', 'nước', 'Water, water!', 1], ['Eight', 'số tám', 'How many pens? Eight.', 2]] }),
};

// ===== Dự án cuối unit cho bé: vẽ hoặc chụp ảnh, rồi quay video nói (không có phần viết) =====
const kp = (title, vi, icon, intro, photo, steps) => kidProject({ title, vi, icon, intro, photo: [photo, 'Nhờ bố mẹ chụp giúp em nhé.'], say: ['Cầm tranh lên và nói theo các câu mẫu.', steps] });
export const PROJECTS = {
  '1-1': kp('My things', 'Đồ vật của em', '⚽', 'Em vẽ quả bóng, quyển sách hoặc xe đạp của em, rồi quay video chào và giới thiệu nhé!', 'Vẽ đồ chơi của em hoặc chụp ảnh đồ chơi thật.', ["Hi, I'm ___.", 'A ball.', 'A bike.', 'Bye!']),
  '1-2': kp('I have...', 'Em có...', '🍰', 'Em vẽ những thứ em có (bánh, ô tô, cốc, mèo), rồi quay video nói nhé!', 'Vẽ hoặc chụp ảnh những thứ em có.', ['I have a cake.', 'I have a car.', 'I have a cat.']),
  '1-3': kp('My bag and hat', 'Túi và mũ của em', '👒', 'Em chụp ảnh túi, mũ của em, rồi quay video giới thiệu nhé!', 'Chụp ảnh túi, mũ hoặc quả táo của em.', ['This is my bag.', 'This is my hat.', 'This is my apple.']),
  '1-4': kp('My bedroom', 'Phòng ngủ của em', '🚪', 'Em vẽ phòng ngủ của em (cửa, bàn học, thú cưng), rồi quay video giới thiệu nhé!', 'Vẽ phòng ngủ của em.', ['This is a door.', 'This is a desk.', 'This is a dog.']),
  '1-5': kp('Food I like', 'Món em thích', '🍟', 'Em vẽ các món em thích, rồi quay video nói nhé!', 'Vẽ hoặc chụp ảnh món ăn em thích.', ['I like chips.', 'I like milk.', 'I like fish.']),
  '1-6': kp('Red things', 'Đồ màu đỏ', '🔴', 'Em tìm đồ màu đỏ trong nhà, chụp ảnh, rồi quay video nói nhé!', 'Chụp ảnh 2–3 đồ màu đỏ.', ["It's a red pencil.", "It's a red pen.", "It's a red bag."]),
  '1-7': kp('My garden', 'Khu vườn của em', '🌻', 'Em vẽ một khu vườn (cổng, con dê, bạn gái...), rồi quay video nói nhé!', 'Vẽ khu vườn của em.', ["There's a gate.", "There's a goat.", "There's a girl."]),
  '1-8': kp('Touch and say', 'Chạm và nói', '✋', 'Em quay video vừa chạm vừa nói nhé!', 'Vẽ em và chỉ vào đầu, tay, tóc.', ['Touch your head.', 'Touch your hand.', 'Touch your hair.']),
  '1-9': kp('Count with me', 'Đếm cùng em', '🕰️', 'Em bày đồ vật, đếm và quay video nói nhé!', 'Bày 2–4 đồ vật giống nhau rồi chụp ảnh.', ['How many clocks?', 'Two.', 'Three.']),
  '1-10': kp('At the zoo', 'Ở vườn thú', '🐒', 'Em vẽ con vật ở vườn thú, rồi quay video nói nhé!', 'Vẽ con khỉ, con chuột hoặc quả xoài.', ["That's a monkey.", "That's a mouse.", "That's a mango."]),
  '1-11': kp('On the road', 'Trên đường', '🚌', 'Em vẽ xe buýt, xe tải và mặt trời, rồi quay video nói nhé!', 'Vẽ đường phố có xe buýt, xe tải.', ['Look at the bus.', 'Look at the truck.', 'Look at the sun.']),
  '1-12': kp('At the lake', 'Bên hồ', '🍋', 'Em vẽ cái hồ, chiếc lá, quả chanh, rồi quay video nói nhé!', 'Vẽ cảnh bên hồ.', ['Look at the lake.', 'Look at the leaf.', 'Look at the lemons.']),
  '1-13': kp('My lunch', 'Bữa trưa của em', '🍜', 'Em chụp ảnh bữa ăn của em, rồi quay video nói nhé!', 'Chụp ảnh món em đang ăn.', ['I like noodles.', 'I like bananas.', 'Yummy!']),
  '1-14': kp('My toys', 'Đồ chơi của em', '🧸', 'Em chụp ảnh đồ chơi của em, rồi quay video nói nhé!', 'Chụp ảnh 2–3 đồ chơi của em.', ['I can see a teddy bear.', 'I can see a tiger.', 'I can see a top.']),
  '1-15': kp('My family and me', 'Gia đình và em', '👨', 'Em chụp ảnh với bố, rồi quay video vừa chỉ vừa nói nhé!', 'Chụp ảnh em với bố hoặc vẽ tranh.', ["That's my father.", 'Point to your face.', 'Point to your foot.']),
  '1-16': kp('Count to ten', 'Đếm đến mười', '🔟', 'Em đếm đồ vật trong nhà, rồi quay video nói nhé!', 'Chụp ảnh cửa sổ hoặc bút trong nhà em.', ['How many windows?', 'Six.', 'One, two, three... ten!']),
};

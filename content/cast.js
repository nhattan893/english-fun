// NHÂN VẬT DÙNG CHUNG cho truyện của mọi unit (vẽ bằng js/avatar.js, cùng phong cách Thế giới học tập).
// Một nhân vật xuất hiện ở nhiều unit trông giống nhau: em nhận ra bạn cũ, như đọc một bộ truyện.
//
// Mỗi nhân vật: name (tên hiện trong truyện), cfg (hình vẽ, xem js/avatar.js), adult (người lớn),
//   scale (cao/thấp hơn bình thường), voice (giọng đọc tạo sẵn, tools/voices/voices.json), pitch (giọng máy đọc dự phòng)
// Truyện dùng nhân vật bằng mã, ví dụ cast: ['mai', 'ben'] trong content/stories-g3.js.

const kid = o => ({ gender: 'boy', build: 'normal', height: 'medium', skin: 1, hair: 'short', hairC: 0, eyes: 'round', eyeC: 0, mouth: 'smile', top: 'tshirt', topC: 5, bottom: 'shorts', botC: 10, shoeC: 0, acc: 'none', ...o });
const VN = { skin: 2, hairC: 0, eyeC: 0 };

export const CAST = {
  // Các bạn nhỏ (8-10 tuổi)
  lucy:  { name: 'Lucy', voice: 'lucy', pitch: 1.35, cfg: kid({ gender: 'girl', hair: 'twin', hairC: 3, skin: 0, eyes: 'big', eyeC: 1, top: 'dress', topC: 7, bottom: 'skirt', botC: 7, shoeC: 0, acc: 'bow', height: 'short' }) },
  ben:   { name: 'Ben', voice: 'ben', pitch: 1.15, cfg: kid({ hair: 'spiky', hairC: 2, skin: 1, top: 'striped', topC: 5, bottom: 'shorts', botC: 10, shoeC: 2, height: 'short' }) },
  mai:   { name: 'Mai', voice: 'mai', pitch: 1.3, cfg: kid({ ...VN, gender: 'girl', hair: 'ponytail', eyes: 'big', top: 'tshirt', topC: 0, bottom: 'skirt', botC: 5, shoeC: 7, acc: 'flower', height: 'short' }) },
  nam:   { name: 'Nam', voice: 'nam', pitch: 1.2, cfg: kid({ ...VN, hair: 'short', top: 'tshirt', topC: 1, bottom: 'shorts', botC: 10, shoeC: 5, height: 'short' }) },
  linh:  { name: 'Linh', voice: 'linh', pitch: 1.3, cfg: kid({ ...VN, gender: 'girl', hair: 'bob', eyes: 'big', top: 'striped', topC: 4, bottom: 'skirt', botC: 6, shoeC: 4, acc: 'headband', height: 'short' }) },
  minh:  { name: 'Minh', voice: 'minh', pitch: 1.15, cfg: kid({ ...VN, hair: 'spiky', top: 'hoodie', topC: 3, bottom: 'pants', botC: 10, shoeC: 0, height: 'short', acc: 'glasses' }) },
  mary:  { name: 'Mary', voice: 'mary', pitch: 1.35, cfg: kid({ gender: 'girl', hair: 'long', hairC: 4, skin: 0, eyes: 'big', eyeC: 2, top: 'long', topC: 6, bottom: 'skirt', botC: 6, shoeC: 7, acc: 'none', height: 'short' }) },
  bill:  { name: 'Bill', voice: 'bill', pitch: 1.15, cfg: kid({ hair: 'curly', hairC: 1, skin: 3, top: 'tshirt', topC: 3, bottom: 'shorts', botC: 5, shoeC: 1, height: 'short', build: 'round' }) },
  tom:   { name: 'Tom', voice: 'tom', pitch: 0.95, scale: 1.04, cfg: kid({ hair: 'side', hairC: 3, skin: 0, eyeC: 1, top: 'hoodie', topC: 3, bottom: 'pants', botC: 10, shoeC: 9, height: 'tall', build: 'slim' }) },
  jack:  { name: 'Jack', voice: 'jack', pitch: 1.15, cfg: kid({ hair: 'short', hairC: 3, skin: 0, eyeC: 1, top: 'tshirt', topC: 2, bottom: 'shorts', botC: 5, shoeC: 3, height: 'medium', acc: 'cap' }) },
  akiko: { name: 'Akiko', voice: 'akiko', pitch: 1.3, cfg: kid({ gender: 'girl', hair: 'bob', hairC: 0, skin: 0, eyes: 'happy', top: 'dress', topC: 6, bottom: 'skirt', botC: 6, shoeC: 7, acc: 'bow', height: 'short' }) },
  hakim: { name: 'Hakim', voice: 'hakim', pitch: 1.15, cfg: kid({ hair: 'short', hairC: 0, skin: 3, top: 'shirt', topC: 4, bottom: 'pants', botC: 10, shoeC: 0, height: 'medium' }) },
  // Người lớn
  mr_long: { name: 'Mr Long', voice: 'mr_long', pitch: 0.85, adult: true, scale: 1.1, cfg: kid({ ...VN, hair: 'side', top: 'shirt', topC: 5, bottom: 'pants', botC: 10, shoeC: 11, acc: 'glasses', height: 'tall' }), opt: { tie: true } },
  ms_hoa:  { name: 'Ms Hoa', voice: 'ms_hoa', pitch: 1.05, adult: true, scale: 1.06, cfg: kid({ ...VN, gender: 'girl', hair: 'long', eyes: 'calm', top: 'long', topC: 7, bottom: 'skirt', botC: 6, shoeC: 0, acc: 'none', height: 'tall' }) },
  mum:     { name: 'Mum', voice: 'mum', pitch: 1.05, adult: true, scale: 1.06, cfg: kid({ ...VN, gender: 'girl', hair: 'bun', eyes: 'calm', top: 'dress', topC: 0, bottom: 'skirt', botC: 0, shoeC: 10, acc: 'none', height: 'tall' }) },
  dad:     { name: 'Dad', voice: 'dad', pitch: 0.85, adult: true, scale: 1.1, cfg: kid({ ...VN, hair: 'short', top: 'shirt', topC: 10, bottom: 'pants', botC: 11, shoeC: 11, height: 'tall' }), opt: { mustache: true } },
  doctor:  { name: 'Doctor', voice: 'ms_hoa', pitch: 1.0, adult: true, scale: 1.06, cfg: kid({ gender: 'girl', hair: 'bun', hairC: 1, skin: 1, eyes: 'calm', top: 'long', topC: 8, bottom: 'pants', botC: 8, shoeC: 8, acc: 'glasses', height: 'tall' }) },
  seller:  { name: 'Shop assistant', voice: 'dad', pitch: 0.9, adult: true, scale: 1.08, cfg: kid({ hair: 'buzz', hairC: 1, skin: 2, top: 'shirt', topC: 2, bottom: 'pants', botC: 10, shoeC: 11, height: 'tall', build: 'round' }) },
  keeper:  { name: 'Zookeeper', voice: 'dad', pitch: 0.9, adult: true, scale: 1.08, cfg: kid({ hair: 'short', hairC: 2, skin: 3, top: 'tshirt', topC: 3, bottom: 'pants', botC: 11, shoeC: 11, height: 'tall', acc: 'cap' }) },
  grandma: { name: 'Grandma', voice: 'grandma', pitch: 1.0, adult: true, scale: 1.0, cfg: kid({ ...VN, gender: 'girl', hair: 'bun', hairC: 7, eyes: 'calm', top: 'long', topC: 4, bottom: 'pants', botC: 10, shoeC: 10, acc: 'glasses', height: 'tall' }) },
  grandpa: { name: 'Grandpa', voice: 'grandpa', pitch: 0.8, adult: true, scale: 1.04, cfg: kid({ ...VN, hair: 'short', hairC: 7, eyes: 'calm', top: 'shirt', topC: 2, bottom: 'pants', botC: 11, shoeC: 11, acc: 'glasses', height: 'tall' }), opt: { mustache: true } },
  police:  { name: 'Policeman', voice: 'police', pitch: 0.85, adult: true, scale: 1.1, cfg: kid({ ...VN, hair: 'short', top: 'shirt', topC: 10, bottom: 'pants', botC: 10, shoeC: 11, acc: 'cap', height: 'tall' }) },
};

export const castOf = id => CAST[id] || null;

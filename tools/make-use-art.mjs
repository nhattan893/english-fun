// Vẽ nhân vật cho phần "Dùng tiếng Anh" (bản mẫu Lớp 3 Unit 11): gia đình Mai (trò hỏi để biết),
// bé Bin bị lạc và những người ở Ngày hội gia đình (trò giúp bạn).
// Chạy: node tools/make-use-art.mjs  -> art/story/use/*.svg  (trong nội dung viết 'art:story/use/bin')
import { writeFileSync, mkdirSync } from 'node:fs';
import { avatarSVG } from '../js/avatar.js';
import { CAST } from '../content/cast.js';

const kid = o => ({ gender: 'boy', build: 'normal', height: 'medium', skin: 2, hair: 'short', hairC: 0, eyes: 'round', eyeC: 0, mouth: 'smile', top: 'tshirt', topC: 5, bottom: 'shorts', botC: 10, shoeC: 0, acc: 'none', ...o });
const girl = o => kid({ gender: 'girl', eyes: 'big', bottom: 'skirt', ...o });

// [cfg, opt] ; opt.adult: người lớn
const PEOPLE = {
  // Gia đình Mai (Mai đã có trong content/cast.js)
  'mai-father': [kid({ hair: 'side', top: 'shirt', topC: 3, bottom: 'pants', botC: 10, shoeC: 11, height: 'tall', acc: 'glasses' }), { adult: true }],
  'mai-mother': [girl({ hair: 'long', eyes: 'calm', top: 'long', topC: 4, bottom: 'skirt', botC: 5, shoeC: 0, height: 'tall' }), { adult: true }],
  'mai-brother': [kid({ hair: 'spiky', top: 'striped', topC: 1, bottom: 'shorts', botC: 10, shoeC: 5, height: 'medium' }), {}],
  'mai-sister': [girl({ hair: 'twin', eyes: 'happy', top: 'dress', topC: 7, bottom: 'skirt', botC: 7, shoeC: 7, acc: 'bow', height: 'short', build: 'round' }), {}],
  // Bé Bin (5 tuổi) và mẹ, chị gái (10 tuổi)
  bin: [kid({ hair: 'buzz', top: 'tshirt', topC: 2, bottom: 'shorts', botC: 5, shoeC: 0, height: 'short', build: 'round', mouth: 'grin', eyes: 'happy' }), {}],
  'bin-cry': [kid({ hair: 'buzz', top: 'tshirt', topC: 2, bottom: 'shorts', botC: 5, shoeC: 0, height: 'short', build: 'round', mouth: 'sad' }), { tears: true }],
  'bin-mum': [girl({ hair: 'bun', eyes: 'calm', top: 'long', topC: 0, bottom: 'pants', botC: 10, shoeC: 10, height: 'tall' }), { adult: true }],
  'bin-sis': [girl({ hair: 'ponytail', top: 'tshirt', topC: 6, bottom: 'skirt', botC: 6, shoeC: 4, acc: 'flower', height: 'medium', build: 'slim' }), {}],
  // Những gia đình khác ở Ngày hội (để em tìm đúng mẹ của Bin)
  'mum-2': [girl({ hair: 'bob', eyes: 'calm', top: 'dress', topC: 4, bottom: 'skirt', botC: 4, shoeC: 0, height: 'tall', acc: 'glasses' }), { adult: true }],
  'mum-3': [girl({ hair: 'long', hairC: 1, eyes: 'calm', top: 'shirt', topC: 2, bottom: 'pants', botC: 10, shoeC: 11, height: 'tall' }), { adult: true }],
  'mum-4': [girl({ hair: 'ponytail', hairC: 1, eyes: 'calm', top: 'long', topC: 9, bottom: 'skirt', botC: 11, shoeC: 10, height: 'tall' }), { adult: true }],
  'kid-boy10': [kid({ hair: 'side', top: 'hoodie', topC: 0, bottom: 'pants', botC: 10, shoeC: 0, height: 'medium' }), {}],
  'kid-girl8': [girl({ hair: 'bob', top: 'striped', topC: 3, bottom: 'skirt', botC: 3, shoeC: 7, acc: 'headband', height: 'short' }), {}],
  'kid-girl12': [girl({ hair: 'long', top: 'tshirt', topC: 5, bottom: 'skirt', botC: 10, shoeC: 4, height: 'tall', build: 'slim' }), {}],
};
// Người lớn trong cảnh (nền trong suốt, cùng tỉ lệ với tranh nhân vật của truyện Unit 11)
for (const id of ['ms_hoa', 'grandma', 'grandpa']) { const c = CAST[id]; PEOPLE[id] = [c.cfg, { adult: c.adult, ...(c.opt || {}) }]; }
PEOPLE.me = [kid({ hair: 'short', top: 'tshirt', topC: 3, bottom: 'shorts', botC: 10, shoeC: 0, height: 'short' }), {}];
// Khung giống tranh art/story/3-11-b (người 200x300 thu vào ô 120x150): mọi người đứng cạnh nhau đúng tỉ lệ
const fit = svg => svg.replace('viewBox="0 0 200 300"', 'viewBox="-18 4 237 296"');
const FACES = ['mai-father', 'mai-mother', 'mai-brother', 'mai-sister', 'bin', 'bin-cry', 'bin-mum'];

const out = new URL('../art/story/use/', import.meta.url);
mkdirSync(out, { recursive: true });
let n = 0;
for (const [id, [cfg, opt]] of Object.entries(PEOPLE)) {
  writeFileSync(new URL(id + '.svg', out), fit(avatarSVG(cfg, opt))); n++;
  if (FACES.includes(id)) { writeFileSync(new URL(id + '-face.svg', out), avatarSVG(cfg, { ...opt, crop: 'head' })); n++; }
}
console.log('Đã vẽ', n, 'hình vào art/story/use/');

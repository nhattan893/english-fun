// Hình nét viền (không tô màu) cho giấy viết in của DỰ ÁN VIẾT, để các em tô màu và vẽ thêm.
// Nguồn: bộ OpenMoji bản "black" (nét đen, nền trắng), giấy phép CC BY-SA 4.0 (openmoji.org).
// Cách chạy:  npm pack openmoji && tar xzf openmoji-*.tgz   rồi   node tools/make-lineart.mjs <thư mục package>
// Kết quả: art/lineart/<mã>.svg và js/lineart-index.js (danh sách hình đã có).
// Chỉ chép hình của các emoji dùng trong dự án viết (nhãn dán + từ vựng của unit) để web nhẹ.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OM = process.argv[2];
if (!OM) { console.error('Cần đường dẫn tới gói openmoji đã giải nén'); process.exit(1); }
const imp = p => import(pathToFileURL(path.join(ROOT, p)).href);

const { getUnit } = await imp('content/units.js');
const { PROJECTS } = await imp('content/projects.js');
for (const g of [1, 2, 3, 4, 5]) Object.assign(PROJECTS, (await imp(`content/stories-g${g}.js`)).PROJECTS || {});
const GENERIC = ['🌈', '🌸', '🌻', '🎈', '⭐', '🎀', '❤️', '😊', '🌟'];   // hình chung, dùng khi unit ít hình chủ đề (giống js/print-sheet.js)

// mã giống js/project-write.js: bỏ FE0F, chữ thường, nối bằng '-'
const key = g => [...g.replace(/️/g, '')].map(c => c.codePointAt(0).toString(16)).join('-');
const data = JSON.parse(fs.readFileSync(path.join(OM, 'data/openmoji.json'), 'utf8'));
const byKey = new Map();
for (const d of data) {
  if (['symbols', 'component', 'extras-openmoji', 'extras-unicode'].includes(d.group)) continue;   // mũi tên, chấm màu, số...: khó tô
  if (d.skintone) continue;
  byKey.set(key(d.emoji), d.hexcode);
}

const want = new Set(GENERIC.map(key));
for (const [k, p] of Object.entries(PROJECTS)) {
  if (!p.writing) continue;
  const [g, u] = k.split('-').map(Number);
  const U = getUnit(g, u) || { w: [] };
  for (const s of [...p.writing.stickers, ...U.w.map(w => w[2])]) {
    if (!s || s.startsWith('art:')) continue;
    for (const one of s.split(/\s+/)) want.add(key(one));
  }
}

const out = path.join(ROOT, 'art/lineart');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const have = [];
for (const k of want) {
  const hex = byKey.get(k); if (!hex) continue;
  const f = path.join(OM, 'black/svg', hex + '.svg'); if (!fs.existsSync(f)) continue;
  // gọn lại: bỏ id, khoảng trắng thừa và số lẻ quá dài
  const svg = fs.readFileSync(f, 'utf8').replace(/ id="[^"]*"/g, '').replace(/>\s+</g, '><')
    .replace(/(\d+\.\d{2})\d+/g, '$1').trim();
  fs.writeFileSync(path.join(out, k + '.svg'), svg);
  have.push(k);
}
have.sort();
fs.writeFileSync(path.join(ROOT, 'js/lineart-index.js'),
  '// Tự tạo bởi tools/make-lineart.mjs: emoji đã có hình nét viền (OpenMoji, CC BY-SA 4.0) trong art/lineart/\n' +
  `export const LINEART = new Set(${JSON.stringify(have)});\n`);
console.log(`Đã chép ${have.length} hình vào art/lineart/`);

# Hình minh họa

- `emoji/`: hình 3D của bộ **Microsoft Fluent Emoji** (giấy phép MIT, xem `emoji/LICENSE`), thu nhỏ còn 160px, định dạng WebP.
  Web tự đổi emoji trong chữ thành hình này (`js/ui.js`, hàm `artify`), nên mọi máy (iPhone, Android, máy tính) thấy cùng một kiểu hình.
  Thêm emoji mới vào nội dung rồi chạy: `python3 tools/fetch-fluent.py <thư mục clone fluentui-emoji>`.
- `scenes/`: tranh vẽ riêng (SVG) cho từ khó minh họa bằng emoji: this, that, Mr, Ms, teacher, friend, eraser, desk, classroom, zoo, skipping.
  Trong nội dung, viết `'art:this'` thay cho emoji. Vẽ lại bằng: `node tools/make-scenes.mjs`.
- Nhân vật của học sinh vẽ bằng mã (`js/avatar.js`), không dùng hình tải về.
- `story/3-11-a/`, `story/3-11-b/`: tranh truyện "Lucy's family photo" (Lớp 3 Unit 11), hai kiểu để so sánh.
  Kiểu a dùng nhân vật của bộ **Open Peeps** (Pablo Stanley, CC0; lấy qua gói react-peeps, MIT), kiểu b vẽ bằng `js/avatar.js`.
  Trong nội dung viết `'art:story/3-11/p0'`; web chọn thư mục theo kiểu tranh (mặc định b, đổi bằng `?tranh=a` trên địa chỉ web).
  Vẽ lại bằng: `node tools/make-story-art.mjs`.
- `kenney/`: nhà, cây, bụi, mây, hàng rào, nền cỏ và nước của **Kenney** (kenney.nl, giấy phép CC0: dùng tự do, không cần ghi tên). Dùng cho bản đồ thế giới (`js/world.js`).
- `lineart/`: hình nét viền (không màu) của bộ **OpenMoji** bản "black" (openmoji.org, giấy phép CC BY-SA 4.0, ghi nguồn ở chân giấy in).
  Dùng trên giấy viết A4 của dự án viết (`js/print-sheet.js`) để các em tô màu, vẽ thêm. Chép lại bằng: `node tools/make-lineart.mjs <gói openmoji>`.
- Phông chữ `fonts/`: **Baloo 2** (SIL Open Font License, xem `fonts/OFL-Baloo2.txt`).
- Pháo giấy: **canvas-confetti** (giấy phép ISC, `js/vendor/`).

## Tranh truyện của mọi unit (12/2026)
- Nhân vật dùng chung: `content/cast.js`, ảnh ở `art/story/cast/` (`<mã>.svg` cả người, `<mã>-face.svg` khuôn mặt).
- Khung truyện mô tả bằng `art` trong `content/stories-g<lớp>.js`; vẽ bằng `node tools/make-unit-art.mjs <lớp>` (cảnh nền ở `tools/story-scenes.mjs`) -> `art/story/<lớp>-<unit>-b/p<số>.svg`.
- Đồ vật trong khung (`props`) là hình Fluent 3D, web đặt lên trên tranh khi chạy.

# Hình minh họa

- `emoji/`: hình 3D của bộ **Microsoft Fluent Emoji** (giấy phép MIT, xem `emoji/LICENSE`), thu nhỏ còn 160px, định dạng WebP.
  Web tự đổi emoji trong chữ thành hình này (`js/ui.js`, hàm `artify`), nên mọi máy (iPhone, Android, máy tính) thấy cùng một kiểu hình.
  Thêm emoji mới vào nội dung rồi chạy: `python3 tools/fetch-fluent.py <thư mục clone fluentui-emoji>`.
- `scenes/`: tranh vẽ riêng (SVG) cho từ khó minh họa bằng emoji: this, that, Mr, Ms, teacher, friend, eraser, desk, classroom, zoo, skipping.
  Trong nội dung, viết `'art:this'` thay cho emoji. Vẽ lại bằng: `node tools/make-scenes.mjs`.
- Nhân vật của học sinh vẽ bằng mã (`js/avatar.js`), không dùng hình tải về.

# English Fun

Web học tiếng Anh nghe-nói cho học sinh tiểu học, theo bộ Global Success lớp 1 đến lớp 5.
Cả 5 lớp bám tên unit, từ vựng, mẫu câu của sách (Lesson 1, 2 từng unit).

- `content/units.js`: từ vựng, câu mẫu, câu hỏi của 92 unit (lớp 1: 16, lớp 2: 16, lớp 3: 20, lớp 4: 20, lớp 5: 20) (giáo viên sửa được)
- `content/exams.js`: đề ôn thi lớp 3, 4, 5 (4 đề mỗi lớp: giữa và cuối mỗi học kỳ; mỗi đề có thi nói và thi viết), dựng tự động từ nội dung unit
- `js/exam.js`: trang ôn thi của học sinh (thi nói ghi âm và chấm ngay; thi viết làm hết rồi nộp, chấm tự động)
- `js/config.js`: địa chỉ và khóa công khai Supabase. Để trống = chế độ dùng thử (mã `DEMO`)
- `supabase/update-2026-12-lop-1-5.sql`: cho phép chọn khối Lớp 1 đến Lớp 5 (chạy một lần, sau `update-2026-12-khoi-lop.sql`)
- `supabase/update-2026-12-phan-hoi.sql`: nút 💬 gửi lời nhắn giọng nói, ba mẹ xác nhận theo yêu cầu của GV, GV trả lời bằng giọng nói (chạy một lần)
- `js/feedback.js`, `js/teacher-feedback.js`: giao diện phần trên (học sinh / thẻ "📣 Phụ huynh" của GV)
- `supabase/update-2026-12-gioi-han-gio.sql`: giới hạn thời gian học (mặc định 30 phút mỗi lần, 60 phút mỗi ngày, nghỉ 30 phút), bảng `study_sessions` đếm phút học thật (chạy một lần)
- `js/time-limit.js`, `js/teacher-time.js`: phần trên ở trang học sinh (nhắc còn 5 phút, màn hình nghỉ) và ở Bảng GV (đặt giới hạn, xem phút học mỗi ngày)
- `supabase/update-2026-12-sua-loi.sql`: giới hạn nhập sai mã học sinh (chạy một lần)
- `supabase/schema.sql`: tạo bảng, quyền truy cập và kho ghi âm (chạy trong Supabase > SQL Editor)
- `content/readwrite.js`, `js/readwrite.js`: phần Đọc và viết của mọi unit. Lớp 3-5 soạn gọn trong `content/readwrite-g3.js`, `-g4.js`, `-g5.js` (tải cùng truyện của lớp); lớp 1-2 tự dựng từ từ vựng và câu mẫu của unit. Lớp 3-5: đọc đoạn văn chọn Đúng/Sai, nối câu với tranh; chép từ, điền từ, sắp xếp câu, viết 2-3 câu về em (GV đọc và chấm). Lớp 1-2: nhìn chữ chọn hình, đọc theo. Mỗi unit tối đa 5 sao: 3 nghe-nói + 1 đọc + 1 viết (js/stars.js)
- `js/scorer.js`: chấm theo nội dung và đủ ý (không chấm phát âm)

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
- `supabase/update-2026-12-sua-loi.sql`: giới hạn nhập sai mã học sinh (chạy một lần)
- `supabase/schema.sql`: tạo bảng, quyền truy cập và kho ghi âm (chạy trong Supabase > SQL Editor)
- `js/scorer.js`: chấm theo nội dung và đủ ý (không chấm phát âm)

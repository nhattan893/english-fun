# English Fun

Web học tiếng Anh nghe-nói cho học sinh tiểu học, theo bộ Global Success lớp 1 đến lớp 5.
Lớp 1, 2, 5 bám tên unit, từ vựng, mẫu câu của sách; lớp 3, 4 soạn mới theo chủ đề. Không chép nguyên văn sách.

- `content/units.js`: từ vựng, câu mẫu, câu hỏi của 92 unit (lớp 1: 16, lớp 2: 16, lớp 3: 20, lớp 4: 20, lớp 5: 20) (giáo viên sửa được)
- `js/config.js`: địa chỉ và khóa công khai Supabase. Để trống = chế độ dùng thử (mã `DEMO`)
- `supabase/update-2026-12-lop-1-5.sql`: cho phép chọn khối Lớp 1 đến Lớp 5 (chạy một lần, sau `update-2026-12-khoi-lop.sql`)
- `supabase/schema.sql`: tạo bảng, quyền truy cập và kho ghi âm (chạy trong Supabase > SQL Editor)
- `js/scorer.js`: chấm theo nội dung và đủ ý (không chấm phát âm)

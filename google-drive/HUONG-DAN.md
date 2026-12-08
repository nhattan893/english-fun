# Bật lưu bài dự án vào Google Drive (khoảng 10 phút, làm một lần)

Web gửi ảnh và video bài dự án tới một "cầu nối" nhỏ chạy trên tài khoản Google của thầy cô.
Cầu nối lưu file vào thư mục **English Fun - Bài của học sinh** trong Google Drive (15 GB miễn phí).
File để riêng tư, chỉ thầy cô xem được.

## Bước 1. Tạo cầu nối

1. Mở **https://script.google.com** và đăng nhập tài khoản Google muốn dùng để lưu bài.
2. Bấm **Dự án mới** (New project).
3. Mở trang https://raw.githubusercontent.com/nhattan893/english-fun/main/google-drive/Code.gs (toàn chữ code), bấm Ctrl + A rồi Ctrl + C.
   Quay lại khung soạn thảo, bấm Ctrl + A rồi Ctrl + V (dán đè lên chữ có sẵn). Phải dán NỘI DUNG code, không phải tên file.
4. Bấm vào chữ "Dự án không có tiêu đề" ở trên cùng, đặt tên là **English Fun Drive**.
5. Bấm biểu tượng đĩa mềm 💾 để lưu.

## Bước 2. Cho phép cầu nối dùng Drive

1. Ở thanh trên cùng có ô chọn hàm (thường đang ghi "doGet"): bấm vào, chọn **setup**, rồi bấm **Chạy** (Run).
2. Google hỏi quyền: bấm **Xem xét quyền** rồi chọn tài khoản của thầy cô.
3. Google báo "Google chưa xác minh ứng dụng này". Đây là bình thường vì đây là ứng dụng của chính thầy cô:
   bấm **Nâng cao** (Advanced), rồi **Đi tới English Fun Drive (không an toàn)**, rồi **Cho phép**.
4. Phía dưới hiện dòng "Thư mục lưu bài: https://drive.google.com/...". Thư mục đã được tạo.

## Bước 3. Đưa cầu nối lên mạng

1. Bấm nút xanh **Triển khai** (Deploy) > **Tùy chọn triển khai mới** (New deployment).
2. Bấm bánh răng ⚙️ NHỎ ở góc trái, ngay cạnh chữ "Chọn loại" (không phải bánh răng to ở giữa), chọn **Ứng dụng web** (Web app).
3. Điền:
   - Mô tả: `English Fun`
   - Thực thi với tư cách: **Tôi** (Me)
   - Người có quyền truy cập: **Bất kỳ ai** (Anyone)
4. Bấm **Triển khai**. Google đưa ra **URL ứng dụng web**, dạng `https://script.google.com/macros/s/.../exec`.
5. Bấm **Sao chép** và gửi địa chỉ này cho Claude (hoặc dán vào `DRIVE_URL` trong `js/config.js`).

"Bất kỳ ai" chỉ có nghĩa là web gọi được cầu nối. Cầu nối vẫn kiểm tra từng lần gửi:
chỉ học sinh và giáo viên đã đăng nhập web English Fun mới gửi được file, và chỉ giáo viên mới xem lại được.

## Kiểm tra

Dán địa chỉ cầu nối vào trình duyệt. Thấy dòng chữ bắt đầu bằng `{"ok":true` là đã chạy.

## Câu hỏi thường gặp

- **Sửa Code.gs sau này thì sao?** Vào Triển khai > Quản lý triển khai > ✏️ > Phiên bản: "Phiên bản mới" > Triển khai. Địa chỉ giữ nguyên.
- **Drive đầy?** Mỗi video 1 phút khoảng 5 MB. 20 học sinh × 20 dự án ≈ 2 GB. Có thể xóa hoặc tải bớt thư mục cũ trong Drive.
- **Tắt cầu nối?** Triển khai > Quản lý triển khai > Lưu trữ. Web sẽ quay về lưu ảnh nhỏ và ghi âm như cũ.

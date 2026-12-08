# Giọng đọc tạo sẵn

Web phát file mp3 tạo sẵn thay cho máy đọc của trình duyệt, nghe tự nhiên hơn và mỗi nhân vật một giọng.
Giọng tạo bằng [Kokoro-82M](https://github.com/thewh1teagle/kokoro-onnx) (mã nguồn mở, Apache 2.0, miễn phí).
Câu nào chưa có file thì web vẫn dùng máy đọc của trình duyệt như cũ (và bỏ chữ "Ha ha").

- `voices.json`: các vai (cô giáo, Lucy, Ben...) và giọng Kokoro của từng vai.
- Nhân vật trong `content/stories.js` chọn vai bằng `voice: 'lucy'`.
- Làm cho unit khác: thêm `voice` cho nhân vật, rồi chạy
  `node tools/voices/collect.mjs 3-12 > /tmp/jobs.json` và
  `MODEL_DIR=/tmp/tts python3 tools/voices/make-voices.py /tmp/jobs.json 3-12`.
- Tiếng cười: nếu có thu âm thật `audio/voice/laugh/<vai>.wav` thì dùng file đó, không thì ghép tiếng cười khúc khích.

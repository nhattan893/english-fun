/**
 * CẦU NỐI GOOGLE DRIVE cho web English Fun.
 * Chạy trên tài khoản Google của giáo viên (Google Apps Script, miễn phí).
 * Nhận ảnh / video bài dự án và ghi âm bài nói từ web và lưu vào thư mục "English Fun - Bài của học sinh" trong Google Drive.
 *
 * An toàn:
 *  - Chỉ nhận file từ học sinh hoặc giáo viên ĐÃ ĐĂNG NHẬP web (kiểm tra với máy chủ Supabase).
 *  - File để riêng tư trong Drive của thầy cô (không chia sẻ công khai).
 *  - Chỉ giáo viên mới lấy lại được file, và chỉ file nằm trong thư mục của web.
 *
 * Cách cài: xem file HUONG-DAN.md. Không cần sửa gì trong file này.
 */

var SUPABASE_URL = 'https://awazqrijzscgavcjysga.supabase.co';
var SUPABASE_KEY = 'sb_publishable_wtd6sLTTgGVzJXnxmPd6IA_YH7R7E6y';   // khóa công khai của web (giống trong js/config.js)
var ROOT_NAME = 'English Fun - Bài của học sinh';
var MAX_BYTES = 40 * 1024 * 1024;                                     // tối đa 40 MB mỗi file

// Mở địa chỉ cầu nối trên trình duyệt để kiểm tra: thấy {"ok":true,...} là chạy được.
function doGet() {
  return out_({ ok: true, app: 'english-fun-drive', version: 2, folder: root_().getUrl() });
}

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    var who = verify_(req.token);
    if (req.action === 'ping') return out_({ ok: true, role: who.role, name: who.name });
    if (req.action === 'upload') return out_(upload_(req, who));
    if (req.action === 'get') {
      if (who.role !== 'teacher') throw new Error('forbidden');
      return out_(get_(req.id));
    }
    throw new Error('unknown_action');
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  }
}

// Chạy hàm này MỘT LẦN trong trình soạn thảo (nút Chạy) để Google hỏi quyền và tạo thư mục.
function setup() {
  var f = root_();
  Logger.log('Thư mục lưu bài: ' + f.getUrl());
}

// ---------- Kiểm tra người gửi ----------
function verify_(token) {
  if (!token) throw new Error('not_signed_in');
  var cache = CacheService.getScriptCache();
  var key = 'v_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token)).slice(0, 40);
  var hit = cache.get(key);
  if (hit) return JSON.parse(hit);
  var who = null;
  // giáo viên: bảng teachers chỉ trả về chính dòng của giáo viên đang đăng nhập
  var t = sb_('teachers?select=id,name', token);
  if (t && t.length === 1) who = { role: 'teacher', id: t[0].id, name: t[0].name };
  if (!who) {
    // học sinh: bảng students chỉ trả về chính dòng của em đang đăng nhập
    var s = sb_('students?select=id,name,grade,active', token);
    if (s && s.length === 1 && s[0].active !== false) who = { role: 'student', id: s[0].id, name: s[0].name, grade: s[0].grade };
  }
  if (!who) throw new Error('not_allowed');
  cache.put(key, JSON.stringify(who), 600);
  return who;
}
function sb_(path, token) {
  var r = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/' + path, {
    headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + token }, muteHttpExceptions: true,
  });
  if (r.getResponseCode() !== 200) return null;
  return JSON.parse(r.getContentText());
}

// ---------- Lưu file ----------
function upload_(req, who) {
  if (!req.data) throw new Error('no_data');
  var bytes = Utilities.base64Decode(req.data);
  if (bytes.length > MAX_BYTES) throw new Error('too_big');
  var mime = String(req.mime || 'application/octet-stream');
  var folder, name;
  var stamp = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyyMMdd-HHmmss');
  var ext = clean_(req.ext || 'bin').slice(0, 5);
  if (who.role === 'student') {
    if (!/^(image|video|audio)\//.test(mime)) throw new Error('bad_type');
    var g = parseInt(req.grade, 10) || who.grade || 0, u = parseInt(req.unit, 10) || 0;
    var me = clean_(who.name) + ' (' + who.id.slice(0, 4) + ')';
    if (req.section === 'speaking') {
      // bài nói thường (bài học, nhập vai, nhiệm vụ nói, ôn thi): Bài nói > Lớp 5 > tên em > Unit 02
      if (!/^audio\//.test(mime) && !/webm|mp4|ogg/.test(mime)) throw new Error('bad_type');
      folder = sub_(root_(), ['Bài nói', 'Lớp ' + g, me, 'Unit ' + (u < 10 ? '0' : '') + u]);
      var item = parseInt(req.item, 10);
      name = 'L' + g + '-U' + u + '-' + clean_(req.kind || 'noi') + (isNaN(item) ? '' : '-c' + (item + 1)) + '-' + stamp + '.' + ext;
    } else {
      folder = sub_(root_(), ['Bài dự án', 'Lớp ' + g, me]);
      name = 'L' + g + '-U' + u + '-' + clean_(req.kind || 'file') + '-' + stamp + '.' + ext;
    }
  } else {
    // giáo viên: lưu trữ ghi âm cũ, theo thư mục con do web gửi
    var parts = String(req.folder || 'Lưu trữ').split('/').map(clean_).filter(String).slice(0, 6);
    folder = sub_(root_(), parts);
    name = clean_(req.name || stamp) || stamp;
    if (!/\.[a-z0-9]{2,5}$/i.test(name)) name += '.' + ext;
  }
  var file = folder.createFile(Utilities.newBlob(bytes, mime, name));
  file.setDescription(('English Fun · gửi bởi ' + who.name + ' (' + who.role + ')' + (req.note ? ' · ' + String(req.note) : '')).slice(0, 500));
  return { ok: true, id: file.getId(), url: file.getUrl(), size: bytes.length };
}

// ---------- Giáo viên xem file ----------
function get_(id) {
  var file = DriveApp.getFileById(String(id));
  if (!insideRoot_(file)) throw new Error('forbidden');
  var blob = file.getBlob();
  return { ok: true, mime: blob.getContentType(), name: file.getName(), data: Utilities.base64Encode(blob.getBytes()) };
}
function insideRoot_(file) {
  var rootId = root_().getId();
  var queue = [], it = file.getParents();
  while (it.hasNext()) queue.push({ f: it.next(), d: 0 });
  while (queue.length) {
    var x = queue.shift();
    if (x.f.getId() === rootId) return true;
    if (x.d > 8) continue;
    var p = x.f.getParents();
    while (p.hasNext()) queue.push({ f: p.next(), d: x.d + 1 });
  }
  return false;
}

// ---------- Thư mục ----------
function root_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('ROOT_ID');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { /* bị xóa: tạo lại */ } }
  var it = DriveApp.getFoldersByName(ROOT_NAME);
  var folder = it.hasNext() ? it.next() : DriveApp.createFolder(ROOT_NAME);
  props.setProperty('ROOT_ID', folder.getId());
  return folder;
}
function sub_(parent, names) {
  var f = parent;
  for (var i = 0; i < names.length; i++) {
    var lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      var it = f.getFoldersByName(names[i]);
      f = it.hasNext() ? it.next() : f.createFolder(names[i]);
    } finally { lock.releaseLock(); }
  }
  return f;
}
function clean_(s) { return String(s || '').replace(/[\\\/:*?"<>|#%\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80); }
function out_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

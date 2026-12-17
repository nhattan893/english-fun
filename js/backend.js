// Lớp "kho dữ liệu". Giao diện dùng chung cho 2 loại:
//  - DemoBackend: lưu trên chính máy đang dùng (để thử khi chưa có máy chủ)
//  - CloudBackend: lưu lên Supabase (dùng thật)
// Muốn đổi sang máy chủ khác sau này: viết một lớp mới có cùng các hàm.

import { CONFIG } from './config.js';
import { driveGet, driveOn, driveUpload } from './media.js';

const LS = 'eng_';
const ls = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(LS + k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem(LS + k, JSON.stringify(v)); },
  del(k) { localStorage.removeItem(LS + k); },
};
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Date.now() + Math.random().toString(16).slice(2));
const CODE_ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 6 }, () => CODE_ALPHA[Math.floor(Math.random() * CODE_ALPHA.length)]).join('');
// kho ghi âm chỉ nhận kiểu gốc (audio/webm, audio/mp4...): bỏ phần ';codecs=...'
const baseMime = t => ((t || '').split(';')[0].trim() || 'audio/webm').replace('audio/x-m4a', 'audio/mp4');
const extOf = mime => (/mp4|m4a|aac/.test(mime) ? 'm4a' : /ogg/.test(mime) ? 'ogg' : 'webm');
// ngày theo giờ Việt Nam (UTC+7), dạng 2026-12-15
const vnDay = t => new Date(t + 7 * 3600e3).toISOString().slice(0, 10);
const device = () => (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'mobile' : 'desktop') + ' ' +
  ((navigator.userAgent.match(/(Edg|Chrome|Firefox|Safari|CriOS|FxiOS)\/[\d.]+/) || [''])[0]);

// ---------- IndexedDB cho ghi âm ở chế độ dùng thử ----------
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('eng_audio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('a');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function idbPut(key, blob) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction('a', 'readwrite'); t.objectStore('a').put(blob, key); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
async function idbDel(key) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction('a', 'readwrite'); t.objectStore('a').delete(key); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
async function idbGet(key) { const db = await idb(); return new Promise((res, rej) => { const r = db.transaction('a').objectStore('a').get(key); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }

// Tổng hợp tiến độ từ danh sách lượt làm.
// Sao mỗi câu: máy chấm trước (lấy lần tốt nhất). Khi thầy cô chấm một lần làm, điểm thầy cô thay cho các lần làm trước đó;
// những lần em làm lại SAU lần được chấm vẫn được máy tính thêm (em luyện tiếp thì sao vẫn tăng được).
export function summarize(attempts) {
  const p = {};
  const list = attempts.slice().sort((x, y) => String(x.created_at || '').localeCompare(String(y.created_at || '')));
  for (const a of list) {
    const k = `${a.grade}-${a.unit}`;
    p[k] = p[k] || {};
    const act = (p[k][a.activity] = p[k][a.activity] || { items: {}, count: 0, byTeacher: {} });
    act.count++;
    const i = a.item_index, prev = act.items[i];
    if (a.teacher_score != null) {
      // nhiều lần cùng được thầy cô chấm: lấy điểm thầy cô cao nhất
      act.items[i] = act.byTeacher[i] ? Math.max(prev, a.teacher_score) : a.teacher_score;
      act.byTeacher[i] = true;
    } else {
      const sc = a.auto_score ?? 0.5;
      if (prev === undefined || sc > prev) act.items[i] = sc;
    }
  }
  return p;
}

// =================================================================
class DemoBackend {
  mode = 'demo';
  async init() {}
  currentStudent() { return ls.get('student', null); }
  async studentLogin(code) {
    const st = ls.get('db_students', []).find(s => s.code === code.trim().toUpperCase());
    if (!st) {
      if (code.trim().toUpperCase() === 'DEMO') {
        const s = { id: 'demo-student', name: 'Bạn nhỏ', grade: null, class_name: 'Lớp thử' };
        ls.set('student', s); return s;
      }
      throw new Error('invalid_code');
    }
    const cls = ls.get('db_classes', []).find(c => c.id === st.class_id);
    const s = { id: st.id, name: st.name, grade: st.grade ?? null, class_name: cls ? cls.name : '' };
    ls.set('student', s); return s;
  }
  async logout() { ls.del('student'); }
  // đọc lại thông tin học sinh (khối lớp có thể vừa được giáo viên đổi)
  async refreshStudent() {
    const cur = this.currentStudent(); if (!cur || cur.id === 'demo-student') return cur;
    const st = ls.get('db_students', []).find(s => s.id === cur.id);
    if (!st || st.active === false) { ls.del('student'); return null; }
    const s = { ...cur, name: st.name, grade: st.grade ?? null }; ls.set('student', s); return s;
  }
  async saveAttempt(a, audio) {
    const st = this.currentStudent();
    const row = { id: uid(), student_id: st.id, created_at: new Date().toISOString(), device: device(), teacher_score: null, ...a };
    if (audio && audio.blob && audio.blob.size) {
      row.audio_path = `${st.id}/${row.id}.${extOf(audio.blob.type)}`;
      await idbPut(row.audio_path, audio.blob);
    }
    const all = ls.get('db_attempts', []); all.push(row); ls.set('db_attempts', all);
    savedHook(audio, row);
    return row;
  }
  // Bé chọn bản ghi âm ưng nhất của một câu để nộp cho thầy cô (các lần nói khác vẫn giữ cho nghiên cứu)
  async chooseAttempt(id) {
    const all = ls.get('db_attempts', []); const r = all.find(x => x.id === id); if (!r) return;
    for (const x of all) if (x.student_id === r.student_id && x.grade === r.grade && x.unit === r.unit && x.activity === r.activity && x.item_index === r.item_index) x.chosen = x.id === id;
    ls.set('db_attempts', all);
  }
  async myAttempts() { const st = this.currentStudent(); return ls.get('db_attempts', []).filter(a => a.student_id === st.id); }

  // --- giáo viên ---
  teacher() { return ls.get('teacher', null); }
  async teacherLogin() { const t = { id: 'demo-teacher', name: 'Giáo viên (dùng thử)', role: 'admin' }; ls.set('teacher', t); this._teachers(); return t; }
  async teacherSignup() { return this.teacherLogin(); }
  async teacherLogout() { ls.del('teacher'); }
  async refreshTeacher() { const t = this.teacher(); if (t && !t.role) { t.role = 'admin'; ls.set('teacher', t); } return t; }
  // --- nhiều giáo viên phụ trách một lớp (chế độ dùng thử: danh sách GV nằm trên máy) ---
  _teachers() {
    const me = this.teacher(), all = ls.get('db_teachers', []);
    if (me && !all.some(t => t.id === me.id)) { all.unshift({ id: me.id, name: me.name, email: 'admin@vi-du.vn', role: me.role || 'admin', created_at: new Date().toISOString() }); ls.set('db_teachers', all); }
    return all;
  }
  _ct() {
    const ct = ls.get('db_class_teachers', null); if (ct) return ct;
    const me = this.teacher(), init = ls.get('db_classes', []).map(c => ({ class_id: c.id, teacher_id: me ? me.id : 'demo-teacher', added_at: c.created_at }));
    ls.set('db_class_teachers', init); return init;
  }
  isAdmin() { const t = this.teacher(); return !!t && t.role === 'admin'; }
  async listClasses() {
    const all = ls.get('db_classes', []); if (this.isAdmin()) return all;
    const me = this.teacher(), mine = new Set(this._ct().filter(x => x.teacher_id === (me && me.id)).map(x => x.class_id));
    return all.filter(c => mine.has(c.id));
  }
  async createClass(name) {
    const me = this.teacher(); if (!this.isAdmin()) throw new Error('not_admin');
    const c = { id: uid(), name, teacher_id: me.id, created_at: new Date().toISOString() }; const all = ls.get('db_classes', []); all.push(c); ls.set('db_classes', all);
    const ct = this._ct(); ct.push({ class_id: c.id, teacher_id: me.id, added_at: c.created_at }); ls.set('db_class_teachers', ct); return c;
  }
  async classTeachers(classId) {
    const ts = this._teachers(), adm = this.isAdmin();
    return this._ct().filter(x => x.class_id === classId).map(x => ts.find(t => t.id === x.teacher_id)).filter(Boolean).map(t => ({ ...t, email: adm ? t.email : null }));
  }
  async teacherNames() { return Object.fromEntries(this._teachers().map(t => [t.id, t.name])); }
  async allTeachers() { if (!this.isAdmin()) throw new Error('not_admin'); return this._teachers(); }
  async addClassTeacher(classId, teacherId) { const ct = this._ct(); if (!ct.some(x => x.class_id === classId && x.teacher_id === teacherId)) ct.push({ class_id: classId, teacher_id: teacherId, added_at: new Date().toISOString() }); ls.set('db_class_teachers', ct); }
  async removeClassTeacher(classId, teacherId) { ls.set('db_class_teachers', this._ct().filter(x => !(x.class_id === classId && x.teacher_id === teacherId))); }
  async inviteCode() { return 'MA-MOI-DUNG-THU'; }
  async listStudents(classId) {
    const sts = ls.get('db_students', []).filter(s => !classId || s.class_id === classId);
    if (!classId || classId === 'demo') return sts.concat(ls.get('db_attempts', []).some(a => a.student_id === 'demo-student') ? [{ id: 'demo-student', name: 'Bạn nhỏ (mã DEMO)', code: 'DEMO', class_id: 'demo' }] : []);
    return sts;
  }
  async addStudents(classId, names, grade = null) {
    const all = ls.get('db_students', []), out = [];
    for (const n of names.map(x => x.trim()).filter(Boolean)) { const s = { id: uid(), class_id: classId, name: n, code: newCode(), grade, active: true }; all.push(s); out.push(s); }
    ls.set('db_students', all); return out;
  }
  async removeStudent(id) { const all = ls.get('db_students', []); for (const s of all) if (s.id === id) s.active = false; ls.set('db_students', all); }
  async restoreStudent(id) { const all = ls.get('db_students', []); for (const s of all) if (s.id === id) s.active = true; ls.set('db_students', all); }
  async setStudentGrade(ids, grade) {
    const all = ls.get('db_students', []);
    for (const s of all) if (ids.includes(s.id)) s.grade = grade;
    ls.set('db_students', all);
  }
  async listAttempts({ studentIds } = {}) {
    let a = ls.get('db_attempts', []);
    if (studentIds) a = a.filter(x => studentIds.includes(x.student_id));
    return a.sort((x, y) => y.created_at.localeCompare(x.created_at));
  }
  async audioUrl(path) {
    if (/^(drive|archived):/.test(path || '')) return null;
    const b = await idbGet(path); return b ? URL.createObjectURL(b) : null;
  }
  // --- dự án cuối unit ---
  async accessToken() { return null; }
  async myProjects(grade, unit, activity = 'project') {
    const st = this.currentStudent();
    return ls.get('db_attempts', []).filter(a => a.student_id === st.id && a.activity === activity && a.grade === grade && a.unit === unit)
      .sort((x, y) => y.created_at.localeCompare(x.created_at));
  }
  async setProjectReview(id, alternatives, score, note) {
    const all = ls.get('db_attempts', []); const r = all.find(x => x.id === id);
    if (r) { r.alternatives = alternatives; r.teacher_score = score; r.teacher_note = note; r.scored_at = new Date().toISOString(); r.scored_by = (this.teacher() || {}).id; }
    ls.set('db_attempts', all);
  }
  // --- dọn dung lượng (chế độ dùng thử: ghi âm nằm trên máy, không cần dọn) ---
  async listRecordings() { return []; }
  async setTeacherScore(id, score, note) {
    const all = ls.get('db_attempts', []); const r = all.find(x => x.id === id);
    if (r) { r.teacher_score = score; r.teacher_note = note ?? r.teacher_note; r.scored_at = new Date().toISOString(); r.scored_by = (this.teacher() || {}).id; }
    ls.set('db_attempts', all);
  }
  // ghi chú / nhận xét của giáo viên cho từng học sinh
  async listNotes(studentIds) { return ls.get('db_notes', []).filter(n => !studentIds || studentIds.includes(n.student_id)).sort((a, b) => b.created_at.localeCompare(a.created_at)); }
  async addNote(studentId, note) { const n = { id: uid(), student_id: studentId, teacher_id: (this.teacher() || {}).id, note, created_at: new Date().toISOString() }; const all = ls.get('db_notes', []); all.push(n); ls.set('db_notes', all); return n; }
  async deleteNote(id) { ls.set('db_notes', ls.get('db_notes', []).filter(n => n.id !== id)); }

  // --- sao đã quy đổi ra quà (giáo viên chỉ nhập số sao; ngày tự ghi) ---
  async listRedemptions(studentIds) { return ls.get('db_redeem', []).filter(r => !studentIds || studentIds.includes(r.student_id)).sort((a, b) => b.created_at.localeCompare(a.created_at)); }
  async addRedemption(studentId, stars) { const r = { id: uid(), student_id: studentId, stars, teacher_id: (this.teacher() || {}).id, created_at: new Date().toISOString() }; const all = ls.get('db_redeem', []); all.push(r); ls.set('db_redeem', all); return r; }
  async deleteRedemption(id) { ls.set('db_redeem', ls.get('db_redeem', []).filter(r => r.id !== id)); }
  async myRedemptions() { const st = this.currentStudent(); return this.listRedemptions([st.id]); }

  // --- phản hồi giọng nói và phụ huynh xác nhận ---
  _classOf(sid) { const st = ls.get('db_students', []).find(s => s.id === sid); return st ? st.class_id : null; }
  async myRequests() {
    const st = this.currentStudent(); const cid = this._classOf(st.id);
    return ls.get('db_requests', []).filter(r => !r.closed && (st.id === 'demo-student' || r.class_id === cid) && (!r.student_ids || r.student_ids.includes(st.id)))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async myMessages() { const st = this.currentStudent(); return ls.get('db_feedback', []).filter(f => f.student_id === st.id).sort((a, b) => b.created_at.localeCompare(a.created_at)); }
  async sendFeedback(row, blob) {
    const st = this.currentStudent();
    return this._putFeedback({ ...row, student_id: st.id }, blob, st.grade);
  }
  async _putFeedback(row, blob, grade) {
    const r = { id: uid(), created_at: new Date().toISOString(), device: device(), seen_at: null, consent: false, ...row };
    if (blob && blob.size) { r.audio_path = `${r.student_id}/${grade || 0}-phanhoi/${r.id}.${extOf(blob.type)}`; await idbPut(r.audio_path, blob); }
    const all = ls.get('db_feedback', []); all.push(r); ls.set('db_feedback', all); return r;
  }
  async listRequests(classId) { return ls.get('db_requests', []).filter(r => r.class_id === classId).sort((a, b) => b.created_at.localeCompare(a.created_at)); }
  async createRequest(req) { const r = { id: uid(), created_at: new Date().toISOString(), closed: false, teacher_id: 'demo-teacher', ...req }; const all = ls.get('db_requests', []); all.push(r); ls.set('db_requests', all); return r; }
  async updateRequest(id, patch) { const all = ls.get('db_requests', []); for (const r of all) if (r.id === id) Object.assign(r, patch); ls.set('db_requests', all); }
  async deleteRequest(id) { ls.set('db_requests', ls.get('db_requests', []).filter(r => r.id !== id)); }
  async listFeedback(studentIds) { return ls.get('db_feedback', []).filter(f => studentIds.includes(f.student_id)).sort((a, b) => b.created_at.localeCompare(a.created_at)); }
  async markSeen(ids) { const all = ls.get('db_feedback', []); const t = new Date().toISOString(); for (const f of all) if (ids.includes(f.id) && !f.seen_at) f.seen_at = t; ls.set('db_feedback', all); }
  async sendReply(student, replyTo, blob, durationMs) {
    return this._putFeedback({ student_id: student.id, kind: 'reply', sender: 'teacher', reply_to: replyTo, duration_ms: durationMs, consent: true }, blob, student.grade);
  }
  // --- giới hạn thời gian học (giống hàm study_beat trên máy chủ) ---
  async studyBeat(sec) {
    const st = this.currentStudent(); if (!st) return null;
    const dbs = ls.get('db_students', []).find(s => s.id === st.id) || {};
    const cls = ls.get('db_classes', []).find(c => c.id === dbs.class_id) || {};
    const pick = (...v) => v.find(x => x != null);
    const lim_s = pick(dbs.limit_session_min, cls.limit_session_min, 30), lim_d = pick(dbs.limit_day_min, cls.limit_day_min, 60), rest = pick(cls.rest_min, 30);
    const all = ls.get('db_study', []), now = Date.now(), today = vnDay(now);
    let add = Math.max(0, Math.min(sec || 0, 90));
    const mine = all.filter(r => r.student_id === st.id).sort((a, b) => b.last_beat.localeCompare(a.last_beat));
    let cur = mine[0], sess = 0;
    if (cur && cur.day === today && now - Date.parse(cur.last_beat) - add * 1000 < Math.max(rest, 1) * 60000) {
      if (add > 0) { add = Math.min(add, Math.ceil((now - Date.parse(cur.last_beat)) / 1000) + 5); cur.seconds += add; cur.last_beat = new Date(now).toISOString(); }
      sess = cur.seconds;
    } else if (add > 0) {
      cur = { id: uid(), student_id: st.id, day: today, started_at: new Date(now).toISOString(), last_beat: new Date(now).toISOString(), seconds: add };
      all.push(cur); sess = add;
    }
    ls.set('db_study', all);
    const day_sec = all.filter(r => r.student_id === st.id && r.day === today).reduce((t, r) => t + r.seconds, 0);
    const rest_until = lim_s > 0 && sess >= lim_s * 60 ? new Date(Date.parse(cur.last_beat) + rest * 60000).toISOString() : null;
    return { session_sec: sess, day_sec, session_min: lim_s, day_min: lim_d, rest_min: rest, rest_until, now: new Date(now).toISOString() };
  }
  async listStudyTime(studentIds) { return ls.get('db_study', []).filter(r => studentIds.includes(r.student_id)); }
  async setClassLimits(classId, patch) { const all = ls.get('db_classes', []); for (const c of all) if (c.id === classId) Object.assign(c, patch); ls.set('db_classes', all); }
  async setStudentLimits(ids, patch) { const all = ls.get('db_students', []); for (const s of all) if (ids.includes(s.id)) Object.assign(s, patch); ls.set('db_students', all); }
}

// =================================================================
class CloudBackend {
  mode = 'cloud';
  async init() {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm');
    this.sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    const { data } = await this.sb.auth.getSession();
    this.session = data.session;
    this.sb.auth.onAuthStateChange((_e, s) => { this.session = s; });
  }
  currentStudent() { return this.session && this.session.user.is_anonymous ? ls.get('student', null) : null; }
  async studentLogin(code) {
    if (!this.session || !this.session.user.is_anonymous) {
      if (this.session) await this.sb.auth.signOut();
      const { data, error } = await this.sb.auth.signInAnonymously();
      if (error) throw error;
      this.session = data.session;
    }
    const { data, error } = await this.sb.rpc('student_login', { p_code: code.trim() });
    if (error) throw new Error(/invalid_code/.test(error.message) ? 'invalid_code' : error.message);
    if (data && data.error) throw new Error(data.error);          // invalid_code | too_many_tries
    ls.set('student', data); return data;
  }
  async logout() { ls.del('student'); await this.sb.auth.signOut(); }
  async refreshStudent() {
    const cur = this.currentStudent(); if (!cur) return null;
    const { data, error } = await this.sb.from('students').select('*').eq('id', cur.id).maybeSingle();
    if (error) { console.warn(error); return cur; }           // mất mạng: dùng thông tin cũ
    if (!data || data.active === false) { await this.logout(); return null; }
    const s = { ...cur, name: data.name, grade: data.grade ?? null }; ls.set('student', s); return s;
  }
  async saveAttempt(a, audio) {
    const st = this.currentStudent();
    // mã lượt nói tạo ngay trên máy: bé chọn được bản nộp kể cả khi lượt nói còn chờ mạng để gửi
    const row = { id: uid(), student_id: st.id, device: device(), ...a };
    if (audio && audio.blob && audio.blob.size) {
      const path = `${st.id}/${a.grade}-${a.unit}/${uid()}.${extOf(audio.blob.type)}`;
      const up = await this.sb.storage.from(CONFIG.AUDIO_BUCKET).upload(path, audio.blob, { contentType: baseMime(audio.blob.type) });
      if (!up.error) { row.audio_path = path; copySpeechToDrive(this, audio.blob, row, st); }
      else {
        console.warn('upload', up.error);
        // mất mạng: giữ ghi âm trên máy để gửi lại sau
        try { await idbPut(path, audio.blob); row.audio_pending = path; } catch (e) { console.warn(e); }
      }
    }
    if (row.audio_pending) { queueOffline(row); savedHook(audio, row); return row; }
    const { data, error } = await this.sb.from('attempts').insert(row).select().single();
    if (error) { queueOffline(row); console.warn(error); savedHook(audio, row); return row; }
    savedHook(audio, data);
    return data;
  }
  async chooseAttempt(id) {
    const { error } = await this.sb.rpc('choose_attempt', { p_id: id });
    if (error) throw (/choose_attempt|function|schema cache/i.test(error.message) ? new Error('need_sql') : error);
  }
  async myAttempts() {
    const st = this.currentStudent();
    // máy chủ trả tối đa 1.000 dòng mỗi lần: lấy từng trang cho đủ
    const out = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await this.sb.from('attempts').select('grade,unit,activity,item_index,auto_score,teacher_score,teacher_note,created_at')
        .eq('student_id', st.id).order('created_at').range(from, from + 999);
      if (error) throw error;
      out.push(...data); if (data.length < 1000) break;
    }
    return out;
  }
  // --- giáo viên ---
  teacher() { return this.session && !this.session.user.is_anonymous ? ls.get('teacher', null) : null; }
  async teacherLogin(email, password) {
    if (this.session) await this.sb.auth.signOut();
    const { data, error } = await this.sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    this.session = data.session;
    const t = await this.sb.from('teachers').select('*').eq('id', data.user.id).maybeSingle();
    if (!t.data) throw new Error('not_teacher');
    ls.set('teacher', t.data); ls.del('student'); return t.data;
  }
  async teacherSignup(email, password, name, invite) {
    if (this.session) await this.sb.auth.signOut();
    // tài khoản đã có (ví dụ đã xác nhận email xong) thì đăng nhập luôn
    const pre = await this.sb.auth.signInWithPassword({ email, password });
    if (pre.data && pre.data.session) {
      this.session = pre.data.session;
    } else {
      const redirect = location.origin + location.pathname + '#/teacher';
      const { data, error } = await this.sb.auth.signUp({ email, password, options: { emailRedirectTo: redirect } });
      if (error) throw error;
      if (!data.session) throw new Error('confirm_email');
      this.session = data.session;
    }
    const r = await this.sb.rpc('register_teacher', { p_name: name, p_invite: invite });
    if (r.error) throw new Error(r.error.message);
    return this.teacherLogin(email, password);
  }
  async teacherLogout() { ls.del('teacher'); await this.sb.auth.signOut(); }
  // đọc lại vai trò (admin / GV) mỗi lần mở bảng giáo viên: admin vừa đổi thì thấy ngay
  async refreshTeacher() {
    const t = this.teacher(); if (!t) return null;
    const { data, error } = await this.sb.from('teachers').select('*').eq('id', t.id).maybeSingle();
    if (error || !data) return t;
    ls.set('teacher', data); return data;
  }
  isAdmin() { const t = this.teacher(); return !!t && t.role === 'admin'; }
  // --- nhiều giáo viên phụ trách một lớp (supabase/update-2026-12-nhieu-gv.sql) ---
  async classTeachers(classId) {
    const { data, error } = await this.sb.rpc('class_teacher_list', { p_class: classId });
    if (error) throw gvErr(error); return data;
  }
  async teacherNames(ids) {
    if (!ids.length) return {};
    const { data, error } = await this.sb.from('teachers').select('id,name').in('id', ids);
    if (error) return {}; return Object.fromEntries(data.map(t => [t.id, t.name]));
  }
  async allTeachers() { const { data, error } = await this.sb.rpc('admin_teachers'); if (error) throw gvErr(error); return data; }
  async addClassTeacher(classId, teacherId) {
    const { error } = await this.sb.from('class_teachers').upsert({ class_id: classId, teacher_id: teacherId }, { onConflict: 'class_id,teacher_id', ignoreDuplicates: true });
    if (error) throw gvErr(error);
  }
  async removeClassTeacher(classId, teacherId) {
    const { error } = await this.sb.from('class_teachers').delete().eq('class_id', classId).eq('teacher_id', teacherId);
    if (error) throw gvErr(error);
  }
  async inviteCode() { const { data, error } = await this.sb.rpc('admin_invite_code'); if (error) throw gvErr(error); return data; }
  async listClasses() { const { data, error } = await this.sb.from('classes').select('*').order('created_at'); if (error) throw error; return data; }
  async createClass(name) { const t = this.teacher(); const { data, error } = await this.sb.from('classes').insert({ name, teacher_id: t.id }).select().single(); if (error) throw error; return data; }
  async listStudents(classId) {
    let q = this.sb.from('students').select('*').order('created_at');
    if (classId) q = q.eq('class_id', classId);
    const { data, error } = await q; if (error) throw error; return data;
  }
  async addStudents(classId, names, grade = null) {
    const { data, error } = await this.sb.rpc('add_students', { p_class: classId, p_names: names, p_grade: grade });
    if (error) { if (/add_students|p_grade|schema cache/i.test(error.message)) throw new Error('need_sql_grade'); throw error; }
    return data;
  }
  async removeStudent(id) { const { error } = await this.sb.from('students').update({ active: false }).eq('id', id); if (error) throw error; }
  async restoreStudent(id) { const { error } = await this.sb.from('students').update({ active: true }).eq('id', id); if (error) throw error; }
  async setStudentGrade(ids, grade) {
    const { error } = await this.sb.from('students').update({ grade }).in('id', ids);
    if (error) { if (/grade|schema cache|column/i.test(error.message)) throw new Error('need_sql_grade'); throw error; }
  }
  async listAttempts({ studentIds } = {}) {
    const out = [];
    for (let from = 0; ; from += 1000) {
      let q = this.sb.from('attempts').select('*').order('created_at', { ascending: false }).range(from, from + 999);
      if (studentIds) q = q.in('student_id', studentIds);
      const { data, error } = await q; if (error) throw error;
      out.push(...data); if (data.length < 1000) break;
    }
    return out;
  }
  async audioUrl(path) {
    if (!path || path.startsWith('archived:')) return null;          // đã tải về máy giáo viên và xóa khỏi máy chủ
    if (path.startsWith('drive:')) {                                  // đã chuyển sang Google Drive
      const b = await driveGet(await this.accessToken(), path.slice(6)); return URL.createObjectURL(b);
    }
    const { data } = await this.sb.storage.from(CONFIG.AUDIO_BUCKET).createSignedUrl(path, 3600); return data && data.signedUrl;
  }
  // --- dự án cuối unit ---
  async accessToken() {
    const { data } = await this.sb.auth.getSession();          // tự làm mới phiên nếu sắp hết hạn
    this.session = data.session || this.session;
    return this.session && this.session.access_token;
  }
  async myProjects(grade, unit, activity = 'project') {
    const st = this.currentStudent();
    const { data, error } = await this.sb.from('attempts').select('*').eq('student_id', st.id).eq('activity', activity)
      .eq('grade', grade).eq('unit', unit).order('created_at', { ascending: false });
    if (error) throw error; return data;
  }
  async setProjectReview(id, alternatives, score, note) {
    const { error } = await this.sb.from('attempts').update({ alternatives, teacher_score: score, teacher_note: note, scored_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
  }
  // --- dọn dung lượng máy chủ: liệt kê ghi âm của các học sinh (mỗi em một thư mục, trong đó mỗi unit một thư mục) ---
  async listRecordings(studentIds, onStep) {
    const B = this.sb.storage.from(CONFIG.AUDIO_BUCKET), out = [];
    const listAll = async prefix => {
      const rows = [];
      for (let off = 0; ; off += 1000) {
        const { data, error } = await B.list(prefix, { limit: 1000, offset: off });
        if (error) throw error; rows.push(...data); if (data.length < 1000) break;
      }
      return rows;
    };
    let k = 0;
    for (const sid of studentIds) {
      onStep && onStep(++k, studentIds.length);
      for (const e of await listAll(sid)) {
        if (e.id) { out.push({ path: `${sid}/${e.name}`, size: (e.metadata && e.metadata.size) || 0, created_at: e.created_at, student_id: sid }); continue; }
        for (const f of await listAll(`${sid}/${e.name}`)) {
          if (f.id) out.push({ path: `${sid}/${e.name}/${f.name}`, size: (f.metadata && f.metadata.size) || 0, created_at: f.created_at, student_id: sid });
        }
      }
    }
    return out;
  }
  async downloadRecording(path) { const { data, error } = await this.sb.storage.from(CONFIG.AUDIO_BUCKET).download(path); if (error) throw error; return data; }
  async removeRecordings(paths) {
    for (let i = 0; i < paths.length; i += 100) {
      const { error } = await this.sb.storage.from(CONFIG.AUDIO_BUCKET).remove(paths.slice(i, i + 100));
      if (error) throw error;
    }
  }
  async setAudioPath(oldPath, newPath) {
    const { error } = await this.sb.from('attempts').update({ audio_path: newPath }).eq('audio_path', oldPath);
    if (error) throw error;
  }
  async setTeacherScore(id, score, note) {
    const patch = { teacher_score: score, scored_at: new Date().toISOString() };
    if (note !== undefined) patch.teacher_note = note;          // chấm lại không xóa nhận xét cũ
    const { error } = await this.sb.from('attempts').update(patch).eq('id', id);
    if (error) throw error;
  }
  async listNotes(studentIds) {
    let q = this.sb.from('student_notes').select('*').order('created_at', { ascending: false });
    if (studentIds) q = q.in('student_id', studentIds);
    const { data, error } = await q;
    if (error) { if (/student_notes|relation|schema cache/i.test(error.message)) throw new Error('need_sql'); throw error; }
    return data;
  }
  async addNote(studentId, note) {
    const { data, error } = await this.sb.from('student_notes').insert({ student_id: studentId, teacher_id: this.teacher().id, note }).select().single();
    if (error) { if (/student_notes|relation|schema cache/i.test(error.message)) throw new Error('need_sql'); throw error; }
    return data;
  }
  async deleteNote(id) { const { error } = await this.sb.from('student_notes').delete().eq('id', id); if (error) throw error; }

  // --- sao đã quy đổi ra quà (bảng star_redemptions: supabase/update-2026-12-doi-sao.sql) ---
  async listRedemptions(studentIds) {
    let q = this.sb.from('star_redemptions').select('*').order('created_at', { ascending: false });
    if (studentIds) q = q.in('student_id', studentIds);
    const { data, error } = await q;
    if (error) { if (/star_redemptions|relation|schema cache/i.test(error.message)) throw new Error('need_sql'); throw error; }
    return data;
  }
  async addRedemption(studentId, stars) {
    const { data, error } = await this.sb.from('star_redemptions').insert({ student_id: studentId, stars }).select().single();
    if (error) { if (/star_redemptions|relation|schema cache/i.test(error.message)) throw new Error('need_sql'); throw error; }
    return data;
  }
  async deleteRedemption(id) { const { error } = await this.sb.from('star_redemptions').delete().eq('id', id); if (error) throw error; }
  async myRedemptions() { const st = this.currentStudent(); return this.listRedemptions([st.id]); }

  // --- phản hồi giọng nói và phụ huynh xác nhận (bảng parent_requests, feedback: supabase/update-2026-12-phan-hoi.sql) ---
  async myRequests() {
    const { data, error } = await this.sb.from('parent_requests').select('*').eq('closed', false).order('created_at', { ascending: false });
    if (error) throw sqlErr(error); return data;
  }
  async myMessages() {
    const st = this.currentStudent();
    const { data, error } = await this.sb.from('feedback').select('*').eq('student_id', st.id).order('created_at', { ascending: false }).limit(200);
    if (error) throw sqlErr(error); return data;
  }
  async _upload(studentId, grade, blob) {
    const path = `${studentId}/${grade || 0}-phanhoi/${uid()}.${extOf(blob.type)}`;
    const up = await this.sb.storage.from(CONFIG.AUDIO_BUCKET).upload(path, blob, { contentType: baseMime(blob.type) });
    if (up.error) throw up.error;
    return path;
  }
  async sendFeedback(row, blob) {
    const st = this.currentStudent();
    const r = { ...row, student_id: st.id, device: device() };
    if (blob && blob.size) r.audio_path = await this._upload(st.id, st.grade, blob);
    const { data, error } = await this.sb.from('feedback').insert(r).select().single();
    if (error) throw sqlErr(error); return data;
  }
  async listRequests(classId) {
    const { data, error } = await this.sb.from('parent_requests').select('*').eq('class_id', classId).order('created_at', { ascending: false });
    if (error) throw sqlErr(error); return data;
  }
  async createRequest(req) {
    const { data, error } = await this.sb.from('parent_requests').insert({ ...req, teacher_id: this.teacher().id }).select().single();
    if (error) throw sqlErr(error); return data;
  }
  async updateRequest(id, patch) { const { error } = await this.sb.from('parent_requests').update(patch).eq('id', id); if (error) throw error; }
  async deleteRequest(id) { const { error } = await this.sb.from('parent_requests').delete().eq('id', id); if (error) throw error; }
  async listFeedback(studentIds) {
    const out = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await this.sb.from('feedback').select('*').in('student_id', studentIds).order('created_at', { ascending: false }).range(from, from + 999);
      if (error) throw sqlErr(error); out.push(...data); if (data.length < 1000) break;
    }
    return out;
  }
  async markSeen(ids) { const { error } = await this.sb.from('feedback').update({ seen_at: new Date().toISOString() }).in('id', ids).is('seen_at', null); if (error) throw error; }
  async sendReply(student, replyTo, blob, durationMs) {
    const path = await this._upload(student.id, student.grade, blob);
    const { data, error } = await this.sb.from('feedback').insert({ student_id: student.id, kind: 'reply', sender: 'teacher', reply_to: replyTo, audio_path: path, duration_ms: durationMs, consent: true, device: device() }).select().single();
    if (error) throw sqlErr(error); return data;
  }
  // --- giới hạn thời gian học (bảng study_sessions, hàm study_beat: supabase/update-2026-12-gioi-han-gio.sql) ---
  async studyBeat(sec) {
    const { data, error } = await this.sb.rpc('study_beat', { p_seconds: Math.round(sec || 0) });
    if (error) throw limitErr(error); return data;
  }
  async listStudyTime(studentIds) {
    const since = new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 10), out = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await this.sb.from('study_sessions').select('student_id,day,seconds,started_at,last_beat').in('student_id', studentIds)
        .gte('day', since).order('started_at').range(from, from + 999);
      if (error) throw limitErr(error); out.push(...data); if (data.length < 1000) break;
    }
    return out;
  }
  async setClassLimits(classId, patch) { const { error } = await this.sb.from('classes').update(patch).eq('id', classId); if (error) throw limitErr(error); }
  async setStudentLimits(ids, patch) { const { error } = await this.sb.from('students').update(patch).in('id', ids); if (error) throw limitErr(error); }
}

// bảng mới chưa được tạo trên máy chủ => báo cần chạy SQL
const limitErr = e => (/study_|limit_|rest_min|schema cache|relation|function/i.test(e.message || '') ? new Error('need_sql_time') : e);
const gvErr = e => (/class_teacher|admin_teachers|admin_invite|schema cache|relation|function/i.test(e.message || '') ? new Error('need_sql_gv') : e);
const sqlErr = e => (/parent_requests|feedback|relation|schema cache/i.test(e.message || '') ? new Error('need_sql') : e);

// Gửi thêm một bản ghi âm bài nói sang Google Drive của giáo viên (thư mục Bài nói > Lớp > tên HS > Unit).
// Bản chính vẫn ở máy chủ Supabase để Bảng giáo viên chạy như cũ; gửi Drive chạy nền, lỗi thì bỏ qua, không làm phiền HS.
// Bài dự án tự gửi Drive riêng (js/project.js) nên không gửi lại ở đây.
function copySpeechToDrive(be, blob, row, st) {
  if (!driveOn || !blob || !blob.size || /^project/.test(row.activity || '')) return;
  (async () => {
    const token = await be.accessToken(); if (!token) throw new Error('not_signed_in');
    await driveUpload(token, blob, {
      section: 'speaking', grade: row.grade, unit: row.unit, kind: row.activity || 'noi', item: row.item_index,
      note: [row.expected || row.prompt, row.transcript && 'Máy nghe: ' + row.transcript, row.auto_score != null && 'Điểm: ' + row.auto_score + '%']
        .filter(Boolean).join(' · ').slice(0, 400),
    });
  })().then(() => logDrive(null), e => { console.warn('drive copy', e); logDrive(e.message || String(e)); });
}
function logDrive(error) {
  try { localStorage.setItem('drive_last', JSON.stringify({ at: Date.now(), error })); } catch { /* bỏ qua */ }
}

// Báo cho nút micro biết lượt nói đã lưu (mã lượt, điểm máy chấm) để hiện trong danh sách "nghe lại, chọn bản nộp"
function savedHook(audio, row) { try { audio && audio.onSaved && audio.onSaved(row); } catch (e) { console.warn(e); } }
// Lưu tạm khi mất mạng, gửi lại sau (không gồm ghi âm)
function queueOffline(row) { const q = ls.get('offline', []); q.push(row); ls.set('offline', q); }
export async function flushOffline(be) {
  if (be.mode !== 'cloud') return;
  const st = be.currentStudent(); if (!st) return;
  const all = ls.get('offline', []); if (!all.length) return;
  // chỉ gửi bài của học sinh đang đăng nhập; bài của bạn khác dùng chung máy được giữ lại tới khi bạn đó vào
  const q = all.filter(r => r.student_id === st.id), others = all.filter(r => r.student_id !== st.id);
  if (!q.length) return;
  // gửi lại ghi âm còn giữ trên máy trước
  for (const row of q) {
    if (!row.audio_pending) continue;
    try {
      const blob = await idbGet(row.audio_pending);
      if (!blob) { delete row.audio_pending; continue; }
      const up = await be.sb.storage.from(CONFIG.AUDIO_BUCKET).upload(row.audio_pending, blob, { contentType: baseMime(blob.type) });
      if (!up.error || /exists|Duplicate/i.test(up.error.message)) { row.audio_path = row.audio_pending; delete row.audio_pending; idbDel(row.audio_path).catch(() => {}); if (!up.error) copySpeechToDrive(be, blob, row, st); }
      else if (/row-level security|violates|403|Unauthorized/i.test(up.error.message + up.error.statusCode)) { delete row.audio_pending; }
    } catch (e) { console.warn(e); }
  }
  const pendingAudio = q.filter(r => r.audio_pending);          // vẫn chưa gửi được ghi âm: giữ lại, thử lần sau
  const ready = q.filter(r => !r.audio_pending);
  if (!ready.length) { ls.set('offline', others.concat(pendingAudio)); return; }
  const { error } = await be.sb.from('attempts').insert(ready);
  if (!error) { ls.set('offline', others.concat(pendingAudio)); return; }
  // gửi từng bài; bài bị từ chối (ví dụ khác khối lớp đã được đổi) thì bỏ, lỗi mạng thì giữ lại
  const keep = others.concat(pendingAudio);
  for (const row of ready) {
    const r = await be.sb.from('attempts').insert(row);
    if (r.error && !/row-level security|violates|42501|duplicate key|23505/i.test(r.error.message + r.error.code)) keep.push(row);
  }
  ls.set('offline', keep);
}

export const backend = CONFIG.SUPABASE_URL ? new CloudBackend() : new DemoBackend();

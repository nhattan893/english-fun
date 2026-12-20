// Gom mọi câu web sẽ đọc to cho một hoặc nhiều unit, kèm giọng (vai) đọc câu đó.
// Chạy: node tools/voices/collect.mjs 3-11 > /tmp/jobs.json   (hoặc cả lớp: node tools/voices/collect.mjs 3)
// Mỗi dòng kết quả: { role, text, pack }. role là tên giọng trong tools/voices/voices.json; pack là unit ("3-11").
import { GRADES } from '../../content/units.js';
import { STORIES, loadStories, useLines } from '../../content/stories.js';
import { PROJECTS, PRAISE } from '../../content/projects.js';
import { CAST } from '../../content/cast.js';
import { rwLines } from '../../content/readwrite.js';

const args = process.argv.slice(2);
await Promise.all([...new Set(args.map(a => +a.split('-')[0]))].map(loadStories));
const keys = args.flatMap(a => a.includes('-') ? [a] : (GRADES.find(x => x.grade === +a) || { units: [] }).units.map(u => `${a}-${u.u}`));
const jobs = [];
let pack = '';
const add = (role, text) => { if (text && /[a-z]/i.test(text)) jobs.push({ role, text, pack }); };
const roleOf = (st, who) => (st.cast[who] || {}).voice || 'teacher';
const article = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
const fill = (str, it, host) => String(str || '').replace(/\{a\}/g, it.a || article(it.en)).replace(/\{host\}/g, host).replace(/\{(\w+)\}/g, (m, k) => (it[k] != null ? it[k] : m));

for (const key of keys) {
  pack = key;
  const [g, n] = key.split('-').map(Number);
  const u = (GRADES.find(x => x.grade === g) || { units: [] }).units.find(x => x.u === n);
  if (u) {   // phần luyện tập của unit: giọng cô giáo
    (u.w || []).forEach(w => add('teacher', w[0]));
    (u.s || []).forEach(s => add('teacher', s));
    (u.q || []).forEach(q => { add('teacher', q.q); add('teacher', q.model); });
  }
  const st = STORIES[key];
  if (st) {
    st.panels.forEach(p => p.lines.forEach(([who, en]) => add(roleOf(st, who), en)));
    st.quiz.forEach(q => add('teacher', q.q));
    st.talk.forEach(t => { add(roleOf(st, t.who), t.say); add(roleOf(st, t.who), t.reply); add('teacher', t.model); });
    const f = st.find; f.items.forEach(it => { add(f.voice || 'teacher', it.say); add(f.voice || 'teacher', it.ok); });
    const hostName = st.tellHost || st.talk[0].who, host = roleOf(st, hostName);
    const T = st.tell;
    if (T.people) {   // Lớp 3 Unit 11 (dạng cũ)
      ["Who's this?", 'How old is he?', 'How old is she?', 'Wow! Nice!', 'Oh, I see!', 'Thank you! I like your family!'].forEach(t => add(host, t));
      T.people.forEach(p => { add('teacher', `It's my ${p.en}.`); add('teacher', p.en); });
      ["He's ten.", "She's ten."].forEach(t => add('teacher', t));
    } else {
      T.items.forEach(it => {
        const c = it.who && CAST[it.who];
        const role = c ? c.voice : host, nm = c ? c.name : hostName;
        T.turns.forEach(t => {
          if ((t.if === 'he' && !it.he) || (t.if === 'she' && !it.she)) return;
          add(role, fill(t.ask, it, nm)); add('teacher', fill(t.model, it, nm)); add(role, t.ok || T.ok || 'Oh, I see!');
        });
      });
      add(host, T.end || 'Thank you!');
    }
    useLines(st).forEach(([role, text]) => add(role, text));   // phần "Dùng tiếng Anh" (st.use)
    st.words.forEach(w => { add('teacher', w.w); add(roleOf(st, (st.panels[w.panel].lines.find(l => l[1] === w.s) || [''])[0]), w.s); add('teacher', w.s); });
  }
  rwLines(g, n).forEach(t => add('teacher', t));   // phần đọc - viết (content/readwrite.js)
  const pj = PROJECTS[key];
  if (pj && pj.writing) {
    const W = pj.writing; add('teacher', W.task.en); W.guide.forEach(x => add('teacher', x.en)); W.bank.forEach(x => add('teacher', x));
  }
  add('teacher', 'Great job! Thank you!');
  PRAISE.forEach(p => add('teacher', p.replace(/\(.*\)|[^\x20-\x7e]/g, '')));
}

const norm = t => t.replace(/\s+/g, ' ').trim();
const seen = new Set();
console.log(JSON.stringify(jobs.map(j => ({ ...j, text: norm(j.text) })).filter(j => !seen.has(j.pack + '|' + j.role + '|' + j.text) && seen.add(j.pack + '|' + j.role + '|' + j.text)), null, 1));

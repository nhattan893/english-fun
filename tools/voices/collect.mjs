// Gom mọi câu web sẽ đọc to cho một unit, kèm giọng (vai) đọc câu đó.
// Chạy: node tools/voices/collect.mjs 3-11 > /tmp/jobs.json
// Mỗi dòng kết quả: { role, text }. role là tên giọng trong tools/voices/voices.json.
import { GRADES } from '../../content/units.js';
import { STORIES } from '../../content/stories.js';
import { PROJECTS, PRAISE } from '../../content/projects.js';

const keys = process.argv.slice(2);
const jobs = [];
const add = (role, text) => { if (text && /[a-z]/i.test(text)) jobs.push({ role, text }); };
const roleOf = (st, who) => (st.cast[who] || {}).voice || 'teacher';

for (const key of keys) {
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
    const host = roleOf(st, st.talk[0].who);
    ["Who's this?", 'How old is he?', 'How old is she?', 'Wow! Nice!', 'Oh, I see!', 'Thank you! I like your family!'].forEach(t => add(host, t));
    st.tell.people.forEach(p => { add('teacher', `It's my ${p.en}.`); add('teacher', p.en); });
    ["He's ten.", "She's ten."].forEach(t => add('teacher', t));
    st.words.forEach(w => { add('teacher', w.w); add(roleOf(st, (st.panels[w.panel].lines.find(l => l[1] === w.s) || [''])[0]), w.s); add('teacher', w.s); });
  }
  const pj = PROJECTS[key];
  if (pj && pj.writing) {
    const W = pj.writing; add('teacher', W.task.en); W.guide.forEach(x => add('teacher', x.en)); W.bank.forEach(x => add('teacher', x));
  }
}
add('teacher', 'Great job! Thank you!');
PRAISE.forEach(p => add('teacher', p.replace(/\(.*\)|[^\x20-\x7e]/g, '')));

const norm = t => t.replace(/\s+/g, ' ').trim();
const seen = new Set();
console.log(JSON.stringify(jobs.map(j => ({ role: j.role, text: norm(j.text) })).filter(j => !seen.has(j.role + '|' + j.text) && seen.add(j.role + '|' + j.text)), null, 1));

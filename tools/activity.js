// Read the learner's activity log (last 14 days) from the sync store, as plain text.
//   node tools/activity.js            → last 2 days, sync code from .env (SYNC_CODE=...)
//   node tools/activity.js 7          → last 7 days
//   node tools/activity.js 2 CODE     → use this sync code instead of .env
// The code is never committed: .env is gitignored, and this repo is public.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const days = Number(process.argv[2]) || 2;
let code = process.argv[3];
if (!code) {
  const env = fs.existsSync(path.join(ROOT, '.env')) ? fs.readFileSync(path.join(ROOT, '.env'), 'utf8') : '';
  code = (env.match(/^SYNC_CODE=(.+)$/m) || [])[1];
}
if (!code) { console.error('No sync code. Put SYNC_CODE=XXXX-XXXX-XXXX-XXXX in .env, or pass it as the second argument.'); process.exit(1); }
code = code.trim().toUpperCase().replace(/[\s-]/g, '');

// Card ids → the question or task, so the log reads as words.
const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'content.js'), 'utf8') + '\nthis.STAGES = STAGES; this.ROLES = ROLES;', ctx);
const CARDS = {}, TITLES = {};
for (const st of ctx.STAGES) for (const l of st.lessons || []) {
  TITLES[l.id] = l.title;
  const n = { recall: 0, code: 0, mcq: 0 }, letter = { recall: 'r', code: 'c', mcq: 'm' };
  for (const s of l.steps) if (letter[s.t]) { n[s.t] += 1; CARDS[`${l.id}:${letter[s.t]}${n[s.t]}`] = { ...s, lesson: l.title }; }
}
const what = (id) => { const c = CARDS[id]; if (!c) return id; return `${c.lesson} · ${(c.q || c.task || '').split('\n')[0].slice(0, 90)}`; };

(async () => {
  const res = await fetch('https://engineer-course-sync.sbmdjordan.workers.dev/sync/' + code, { headers: { Origin: 'http://localhost' } });
  if (!res.ok) { console.error('Sync store said ' + res.status); process.exit(1); }
  const p = await res.json();
  if (!p) { console.error('Nothing stored under that code.'); process.exit(1); }
  const since = Date.now() - days * 864e5;
  const log = Object.values(p.log || {}).filter((e) => e.t >= since).sort((a, b) => a.t - b.t);
  if (!log.length) { console.log(`No activity in the last ${days} day(s).`); return; }

  let day = '';
  for (const e of log) {
    const d = new Date(e.t);
    const dayStr = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    if (dayStr !== day) { day = dayStr; console.log(`\n== ${day}`); }
    const at = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    const where = e.review ? '[review] ' : '';
    let line;
    if (e.k === 'lesson') line = `Finished lesson: ${TITLES[e.lesson] || e.lesson}`;
    else if (e.k === 'mcq') line = `${e.right ? 'RIGHT' : 'WRONG'} question: ${what(e.card)} → picked "${e.picked}"`;
    else if (e.k === 'recall') line = `${e.knew ? 'knew' : "DIDN'T KNOW"}: ${what(e.card)}`;
    else if (e.k === 'review') line = `[review] ${e.knew ? 'knew' : 'MISSED'}: ${what(e.card)}`;
    else if (e.k === 'run') line = `${where}${e.pass ? 'PASSED' : 'FAILED'} exercise: ${what(e.card)}${e.why ? ` (${e.why})` : ''}\n        ${e.code.replace(/\n/g, '\n        ')}`;
    else if (e.k === 'answer') line = `${where}Showed the answer: ${what(e.card)}`;
    else if (e.k === 'skip') line = `Skipped exercise: ${what(e.card)}`;
    else if (e.k === 'tryout') line = `Rated job tryout ${e.role}: ${e.rating}/5`;
    else line = JSON.stringify(e);
    console.log(`  ${at}  ${line}`);
  }
  const due = Object.entries(p.cards || {}).filter(([, c]) => c.box === 0).map(([id]) => id);
  console.log(`\nCards currently at the start (missed or new): ${due.length}`);
})().catch((e) => { console.error(e.message); process.exit(1); });

// Run: node tests/unit.test.js   (from the project folder)
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const SRS = require('../srs.js');

// ---- spaced repetition
assert.strictEqual(SRS.addDays('2026-12-31', 1), '2027-01-01', 'year rollover');
assert.strictEqual(SRS.addDays('2028-02-28', 1), '2028-02-29', 'leap day');
assert.strictEqual(SRS.addDays('2026-03-28', 2), '2026-03-30', 'clock change weekend');
let c = SRS.grade(undefined, true, '2026-12-01');
assert.deepStrictEqual(c, { box: 0, due: '2026-12-02' }, 'new card, knew it → tomorrow');
c = SRS.grade(c, true, '2026-12-02');
assert.deepStrictEqual(c, { box: 1, due: '2026-12-04' }, 'box 1 → 2 days');
c = SRS.grade(c, true, '2026-12-04');
assert.deepStrictEqual(c, { box: 2, due: '2026-12-08' }, 'box 2 → 4 days');
c = SRS.grade(c, false, '2026-12-08');
assert.deepStrictEqual(c, { box: 0, due: '2026-12-09' }, 'missed → back to box 0, tomorrow');
let top = { box: 6, due: '2026-12-01' };
assert.strictEqual(SRS.grade(top, true, '2026-12-01').box, 6, 'top box stays at top');
assert.deepStrictEqual(SRS.dueIds({ a: { due: '2026-12-02' }, b: { due: '2026-11-30' }, c: { due: '2026-12-01' }, d: null }, '2026-12-01'), ['b', 'c'], 'due list, oldest first, bad rows ignored');

// ---- content shape
const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'content.js'), 'utf8') + '\nthis.STAGES = STAGES; this.ROLES = ROLES;', ctx);
const { STAGES, ROLES } = ctx;
const ids = new Set();
for (const st of STAGES) {
  if (st.locked) { assert(st.blurb && st.project, `stage ${st.id} needs blurb and project`); continue; }
  for (const l of st.lessons) {
    assert(!ids.has(l.id), `duplicate lesson id ${l.id}`); ids.add(l.id);
    assert(l.title && l.real && l.steps.length, `lesson ${l.id} incomplete`);
    l.steps.forEach((s, i) => {
      const where = `${l.id} step ${i}`;
      if (s.t === 'learn') assert(s.text, where);
      else if (s.t === 'mcq') assert(s.q && s.options.length >= 2 && s.answer >= 0 && s.answer < s.options.length, where);
      else if (s.t === 'recall') assert(s.q && s.a, where);
      else if (s.t === 'code') assert(s.task && typeof s.starter === 'string' && s.check && s.hint && s.solution, where);
      else assert.fail(`${where}: unknown step type ${s.t}`);
    });
  }
}
const stageIds = STAGES.map((s) => s.id);
for (const r of ROLES) {
  assert(r.title && r.what && r.day.length && r.drains && r.pay && r.hires && r.intro, `role ${r.id} incomplete`);
  assert.deepStrictEqual([...r.learn].sort(), [2, 3, 4, 5], `role ${r.id} learn must list stages 2-5 once each`);
  r.learn.forEach((n) => assert(stageIds.includes(n)));
  r.steps.forEach((s, i) => assert(s.q && s.answer >= 0 && s.answer < s.options.length, `role ${r.id} step ${i}`));
  // Every built stage needs this job's own version of its laptop project.
  for (const st of STAGES.filter((x) => !x.locked)) {
    assert(r.projects && typeof r.projects[st.id] === 'string' && r.projects[st.id].length > 40, `role ${r.id} needs a laptop project for stage ${st.id}`);
  }
}
for (const st of STAGES.filter((x) => !x.locked)) {
  assert(st.project, `stage ${st.id} needs a default laptop project`);
  assert(st.lessons.some((l) => l.steps.some((s) => s.stageProject === st.id)), `stage ${st.id} must show its laptop project somewhere`);
}
// ---- sync merge: newest change per item wins, nothing from either side is lost
const Sync = require('../sync.js');
const phone = { lessons: { a: { done: true, t: 5 } }, cards: { x: { box: 2, due: '2026-12-05', t: 10 }, y: { box: 0, due: '2026-12-02', t: 3 } }, roles: { gtm: { rating: 5, t: 7 } } };
const laptop = { lessons: { b: { done: true, t: 6 } }, cards: { x: { box: 0, due: '2026-12-02', t: 20 }, z: { box: 1, due: '2026-12-03', t: 4 } }, roles: { gtm: { rating: 3, t: 2 } } };
const m1 = Sync.merge(phone, laptop), m2 = Sync.merge(laptop, phone);
assert.deepStrictEqual(m1, m2, 'merge gives the same answer whichever device goes first');
assert.deepStrictEqual(Object.keys(m1.lessons).sort(), ['a', 'b'], 'lessons from both devices kept');
assert.strictEqual(m1.cards.x.t, 20, 'newer card answer wins');
assert(m1.cards.y && m1.cards.z, 'cards only on one side are kept');
assert.strictEqual(m1.roles.gtm.rating, 5, 'newer tryout rating wins');
assert.deepStrictEqual(Sync.merge(phone, null), Sync.merge(phone, { lessons: {}, cards: {}, roles: {} }), 'empty remote is safe');
assert.strictEqual(Sync.merge({ lessons: { a: { done: true } }, cards: {}, roles: {} }, { lessons: { a: { done: true, t: 1 } }, cards: {}, roles: {} }).lessons.a.t, 1, 'old records without t lose to timed ones');
// ---- activity log: both devices' entries kept, trimmed the same way everywhere
const day = 864e5, T = 1_800_000_000_000;
const logA = { lessons: {}, cards: {}, roles: {}, log: { a1: { t: T, k: 'mcq' }, old: { t: T - 15 * day, k: 'run' } } };
const logB = { lessons: {}, cards: {}, roles: {}, log: { b1: { t: T + 1, k: 'run' } } };
const lm = Sync.merge(logA, logB);
assert.deepStrictEqual(Object.keys(lm.log).sort(), ['a1', 'b1'], 'log entries from both kept, older than 14 days dropped');
assert.deepStrictEqual(Sync.merge(logB, logA), lm, 'log merge same either way round');
assert.deepStrictEqual(Sync.merge(phone, laptop).log, {}, 'progress from before the log still merges');
const big = {};
for (let i = 0; i < 600; i++) big['e' + i] = { t: T + i, k: 'run' };
const trimmed = Sync.trimLog(big);
assert.strictEqual(Object.keys(trimmed).length, 500, 'log capped at 500 entries');
assert(trimmed.e599 && !trimmed.e0, 'cap keeps the newest');
assert.deepStrictEqual(Sync.trimLog(null), {}, 'no log is safe');

// ---- review cards: every recall step and exercise has a card id, numbered per kind within its lesson
const cardIds = new Set();
for (const st of STAGES) for (const l of st.lessons || []) {
  const n = { recall: 0, code: 0, mcq: 0 }, letter = { recall: 'r', code: 'c', mcq: 'm' };
  for (const s of l.steps) if (letter[s.t]) { n[s.t] += 1; cardIds.add(`${l.id}:${letter[s.t]}${n[s.t]}`); }
}
assert(cardIds.has('s1-01:r1') && cardIds.has('s1-01:c1') && cardIds.has('s1-01:m1'), 'card ids keep their format (old ids must not change)');
assert(!cardIds.has('s1-01:r3'), 'lesson 1 has exactly two recall cards');

assert.strictEqual(Sync.cleanCode('abcd-efgh-jkmn-pq rs'), 'ABCDEFGHJKMNPQRS', 'code typed loosely is accepted');
assert.strictEqual(Sync.cleanCode('oooo-iiii-llll-0000'), '0000111111110000', 'O, I, L read as 0 and 1');
assert.strictEqual(Sync.cleanCode('too-short'), null, 'short code refused');
assert.strictEqual(Sync.cleanCode('UUUU-UUUU-UUUU-UUUU'), null, 'U is not in the alphabet');

// ---- the server merges exactly like the app (checked async, at the end)
const serverCheck = import('../sync-server/worker.mjs').then((server) => {
  for (const [x, y] of [[phone, laptop], [laptop, phone], [phone, null], [null, laptop], [logA, logB], [logB, phone], [{ lessons: {}, cards: {}, roles: {}, log: big }, logA]]) {
    assert.deepStrictEqual(server.merge(x, y), Sync.merge(x, y), 'server and app merge the same way');
  }
  assert(server.isProgress(phone) && !server.isProgress({ x: 1 }) && !server.isProgress([]), 'server shape check');
  assert(server.isProgress(logA) && !server.isProgress({ ...logA, log: [] }), 'server accepts a log object, refuses a bad one');
});

// ---- offline copy will update on phones
require('child_process').execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'version.js'), '--check'], { stdio: 'inherit' });

serverCheck.then(() => {
  console.log(`unit tests passed: spaced repetition + sync merge (app and server) + ${ids.size} lessons + ${ROLES.length} job tryouts`);
}).catch((e) => { console.error(e); process.exit(1); });

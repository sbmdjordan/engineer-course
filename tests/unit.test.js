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
}
// ---- offline copy will update on phones
require('child_process').execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'version.js'), '--check'], { stdio: 'inherit' });

console.log(`unit tests passed: spaced repetition + ${ids.size} lessons + ${ROLES.length} job tryouts`);

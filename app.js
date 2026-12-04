'use strict';

// ================================================================ helpers
function el(tag, props, ...kids) {
  const n = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) n.append(k.nodeType ? k : String(k));
  return n;
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function inline(s) {
  const codes = [];
  s = esc(s).replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`);
}
function fmt(text) {
  let out = '', list = null;
  const flush = () => { if (list) { out += `</${list}>`; list = null; } };
  for (const raw of String(text).trim().split('\n')) {
    const l = raw.trimEnd();
    let m;
    if ((m = l.match(/^- (.*)/))) { if (list !== 'ul') { flush(); out += '<ul>'; list = 'ul'; } out += `<li>${inline(m[1])}</li>`; }
    else if ((m = l.match(/^\d+\. (.*)/))) { if (list !== 'ol') { flush(); out += '<ol>'; list = 'ol'; } out += `<li>${inline(m[1])}</li>`; }
    else if (!l.trim()) flush();
    else { flush(); out += `<p>${inline(l)}</p>`; }
  }
  flush();
  return out;
}
const prose = (text, cls = 'prose') => el('div', { class: cls, html: fmt(text) });
const codeBlock = (code) => el('pre', { class: 'code-show' }, code);
function toast(msg) {
  const t = el('div', { class: 'toast', role: 'status' }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), 2600);
}
const straightQuotes = (s) => s.replace(/[“”„]/g, '"').replace(/[‘’‚]/g, "'");

// ================================================================ progress (saved on this device)
const KEY = 'ec_progress_v1';
function blank() { return { lessons: {}, cards: {}, roles: {} }; }
function isProgress(s) {
  return s && typeof s === 'object' && ['lessons', 'cards', 'roles'].every((k) => s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]));
}
function loadProgress() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (isProgress(s)) return s;
  } catch (e) { /* fall through */ }
  return blank();
}
let P = loadProgress();
function saveLocal() {
  try { localStorage.setItem(KEY, JSON.stringify(P)); }
  catch (e) { toast("Couldn't save progress on this device"); }
}
function save() { saveLocal(); scheduleSync(); }

// ---- sync between devices (only when a sync code is set)
const syncState = { status: 'off', at: null };
let syncTimer = null, syncing = false, syncAgain = false;
function scheduleSync(delay = 2000) {
  if (!Sync.getCode()) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(runSync, delay);
}
async function runSync() {
  const code = Sync.getCode();
  if (!code) { syncState.status = 'off'; return; }
  if (syncing) { syncAgain = true; return; }
  if (!navigator.onLine) { syncState.status = 'offline'; refreshSyncLine(); return; }
  syncing = true; syncState.status = 'syncing'; refreshSyncLine();
  try {
    const merged = await Sync.run(P, code);
    const before = JSON.stringify(P);
    P = Sync.merge(P, merged); // keeps anything done while the sync was in flight
    if (JSON.stringify(P) !== before) {
      saveLocal();
      if (!location.hash || location.hash === '#/' || location.hash.startsWith('#/sync')) render();
    }
    syncState.status = 'ok'; syncState.at = Date.now();
  } catch (e) {
    syncState.status = navigator.onLine ? 'error' : 'offline';
  }
  syncing = false;
  refreshSyncLine();
  if (syncAgain) { syncAgain = false; scheduleSync(500); }
}
function syncText() {
  if (!Sync.getCode()) return null;
  return { ok: 'Synced with your other devices ✓', syncing: 'Syncing…', offline: 'Will sync when you have internet', error: "Couldn't sync just now. It'll try again.", off: 'Sync is on' }[syncState.status];
}
function refreshSyncLine() {
  document.querySelectorAll('[data-sync-line]').forEach((n) => { n.textContent = syncText() || ''; });
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') scheduleSync(0); });
window.addEventListener('online', () => scheduleSync(0));
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { /* optional */ }

// Review cards. Every recall step and every exercise is one (keyed <lesson>:r<n> and <lesson>:c<n>).
// A question answered wrong in a lesson becomes one too (<lesson>:m<n>), so mistakes come back.
const CARDS = {};
const LESSONS = [];
for (const st of STAGES) for (const lesson of st.lessons || []) {
  LESSONS.push(lesson);
  const n = { recall: 0, code: 0, mcq: 0 };
  const letter = { recall: 'r', code: 'c', mcq: 'm' };
  lesson.steps.forEach((step) => {
    if (!letter[step.t]) return;
    n[step.t] += 1;
    step.cardId = `${lesson.id}:${letter[step.t]}${n[step.t]}`;
    CARDS[step.cardId] = { ...step, lessonTitle: lesson.title };
  });
}
// Exercises from lessons finished before exercises were in reviews: a few join each review, newest lesson first.
const NEW_EXERCISES_PER_REVIEW = 4;
function unseenExercises() {
  return LESSONS.filter((l) => P.lessons[l.id])
    .sort((a, b) => (P.lessons[b.id].t || 0) - (P.lessons[a.id].t || 0))
    .flatMap((l) => l.steps.filter((s) => s.t === 'code').map((s) => s.cardId))
    .filter((id) => !P.cards[id])
    .slice(0, NEW_EXERCISES_PER_REVIEW);
}
const dueCards = () => [...SRS.dueIds(P.cards, SRS.today()).filter((id) => CARDS[id]), ...unseenExercises()];
function gradeCard(id, knewIt) {
  P.cards[id] = { ...SRS.grade(P.cards[id], knewIt, SRS.today()), t: Date.now() };
  save();
}

// Activity log: every answer, run and result, kept 14 days and synced, so it can be read back later.
function logEvent(k, data) {
  const t = Date.now();
  P.log = Sync.trimLog({ ...(P.log || {}), [t.toString(36) + Math.random().toString(36).slice(2, 6)]: { t, k, ...data } });
  save();
}
const clip = (s, n = 400) => (s.length > n ? s.slice(0, n) + '…' : s);

// ================================================================ Python runner
const Py = {
  worker: null, ready: null, state: 'off', seq: 0, pending: new Map(),
  start() {
    this.state = 'starting';
    this.worker = new Worker('py-worker.js');
    this.ready = new Promise((resolve) => {
      this.worker.onmessage = (e) => {
        const m = e.data;
        if (m.type === 'ready') { this.state = 'ready'; resolve(true); }
        else if (m.type === 'bootError') { this.state = 'failed'; resolve(false); }
        else if (m.type === 'result') { const done = this.pending.get(m.id); if (done) { this.pending.delete(m.id); done(m); } }
      };
      this.worker.onerror = () => { this.state = 'failed'; resolve(false); };
    });
  },
  restart() {
    if (this.worker) this.worker.terminate();
    for (const done of this.pending.values()) done({ timeout: true });
    this.pending.clear();
    this.start();
  },
  async run(code, check, limitMs = 5000) {
    if (!this.worker || this.state === 'failed') this.start();
    const ok = await this.ready;
    if (!ok) return { bootFailed: true };
    const id = ++this.seq;
    return new Promise((resolve) => {
      const timer = setTimeout(() => { this.pending.delete(id); resolve({ timeout: true }); this.restart(); }, limitMs);
      this.pending.set(id, (m) => { clearTimeout(timer); resolve(m); });
      this.worker.postMessage({ id, code: straightQuotes(code), check });
    });
  },
};

const ERROR_HINTS = {
  NameError: "Python doesn't know that name. Usually a typo, a capital letter, or text missing its quotes.",
  SyntaxError: "Python can't read this line. Look for a missing bracket, quote, or colon at the end of an if, for or def line.",
  IndentationError: 'The spaces at the start of a line are wrong. Lines inside an if, for or def need 4 spaces in.',
  TabError: 'The spaces at the start of a line are wrong. Use the ⇥ key for 4 spaces.',
  TypeError: "You've mixed things that don't go together, like text + a number. An f-string fixes that one.",
  KeyError: "That key isn't in the dictionary. Check the spelling, capitals included.",
  IndexError: "That position isn't in the list. Remember lists count from 0.",
  ZeroDivisionError: 'Something got divided by zero.',
  ValueError: "The value is the right kind but won't work, like int(\"hello\").",
  AttributeError: "That kind of value doesn't have that ability. Check the spelling after the dot.",
};
function tidyError(msg) {
  const lines = msg.split('\n').filter((l) => l.trim());
  const start = lines.findIndex((l) => l.includes('File "<exec>"'));
  const body = (start >= 0 ? lines.slice(start) : lines.slice(-2)).join('\n').replace(/File "<exec>", /g, '');
  const last = lines[lines.length - 1] || '';
  const type = (last.match(/^(\w+)/) || [])[1] || '';
  const nums = [...msg.matchAll(/File "<exec>", line (\d+)/g)];
  return { body, type, last, line: nums.length ? nums[nums.length - 1][1] : null };
}
function checkMessage(failMsg) {
  const last = failMsg.split('\n').filter((l) => l.trim()).pop() || '';
  if (last.startsWith('AssertionError: ')) return last.slice('AssertionError: '.length);
  const m = last.match(/^NameError: name '(\w+)' is not defined/);
  if (m) return `Couldn't find \`${m[1]}\`. Check it's spelled exactly like that.`;
  return 'Not quite yet. ' + last;
}

// ================================================================ code editor (phone friendly)
function makeEditor(initial) {
  const ta = el('textarea', { class: 'code-input', spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off', autocomplete: 'off', wrap: 'off', 'aria-label': 'Code' });
  ta.value = initial;
  const fit = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 4 + 'px'; };
  function insert(text) {
    ta.focus();
    ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
    fit();
  }
  ta.addEventListener('input', () => {
    if (/[“”„‘’‚]/.test(ta.value)) { // phones swap in curly quotes, which Python can't read
      const pos = ta.selectionStart;
      ta.value = straightQuotes(ta.value);
      ta.setSelectionRange(pos, pos);
    }
    fit();
  });
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { e.preventDefault(); insert('    '); }
    if (e.key === 'Enter' && !e.isComposing) { // keep the indent, add 4 spaces after a colon
      const before = ta.value.slice(0, ta.selectionStart);
      const line = before.slice(before.lastIndexOf('\n') + 1);
      let indent = (line.match(/^ */) || [''])[0];
      if (/:\s*$/.test(line)) indent += '    ';
      e.preventDefault();
      insert('\n' + indent);
    }
  });
  const keys = ['⇥', ':', '(', ')', '"', "'", '[', ']', '{', '}', '=', '_', '.', ',', '+', '*', '<', '>', '#'];
  const bar = el('div', { class: 'keybar', 'aria-label': 'Symbol keys' },
    keys.map((k) => el('button', {
      type: 'button', tabindex: '-1', 'aria-label': k === '⇥' ? 'Indent 4 spaces' : k,
      onmousedown: (e) => e.preventDefault(),
      onclick: () => insert(k === '⇥' ? '    ' : k),
    }, k)));
  requestAnimationFrame(fit);
  return {
    node: el('div', { class: 'editor' }, bar, ta),
    get value() { return straightQuotes(ta.value); },
    set value(v) { ta.value = v; fit(); },
  };
}

// A runnable code box. opts.check makes it an exercise.
function codeRunner(code, opts = {}) {
  const ed = makeEditor(code);
  const outBox = el('div', { class: 'output', 'aria-live': 'polite' });
  const runBtn = el('button', { class: 'btn primary', type: 'button' }, 'Run');
  const row = el('div', { class: 'row' }, runBtn);
  let fails = 0;
  let extra = null; // "Show answer", revealed after two misses

  if (opts.check) {
    const hintBtn = el('button', { class: 'btn ghost', type: 'button' }, 'Hint');
    const resetBtn = el('button', { class: 'btn ghost', type: 'button' }, 'Start over');
    extra = el('button', { class: 'btn ghost wide hidden', type: 'button' }, 'Show answer');
    hintBtn.onclick = () => { hintBtn.replaceWith(el('div', { class: 'hint' }, prose(opts.hint))); };
    resetBtn.onclick = () => { ed.value = code; outBox.replaceChildren(); };
    extra.onclick = () => {
      extra.replaceWith(el('div', { class: 'hint' }, el('p', {}, 'One way to do it. Type it in yourself, then run it:'), codeBlock(opts.solution)));
      opts.onAnswerShown && opts.onAnswerShown();
    };
    row.append(hintBtn, resetBtn);
  }

  runBtn.onclick = async () => {
    runBtn.disabled = true;
    runBtn.textContent = Py.state === 'ready' ? 'Running…' : 'Starting Python…';
    outBox.replaceChildren();
    const r = await Py.run(ed.value, opts.check || null);
    runBtn.disabled = false;
    runBtn.textContent = 'Run';

    if (r.bootFailed) { outBox.append(el('div', { class: 'err' }, el('b', {}, "Python couldn't start."), el('p', {}, 'Close the app fully and open it again.'))); return; }
    if (opts.check && opts.onRun) {
      const why = r.timeout ? 'stopped after 5 seconds' : r.error ? tidyError(r.error).last : r.pass ? null : checkMessage(r.failMsg || '');
      opts.onRun({ code: clip(ed.value), pass: !!r.pass, ...(why ? { why: clip(why, 200) } : {}) });
    }
    if (r.timeout) {
      outBox.append(el('div', { class: 'err' }, el('b', {}, 'Stopped after 5 seconds.'), el('p', {}, "Your code was still running. Usually that's a loop that never ends.")));
      if (opts.check) { fails += 1; opts.onFail && opts.onFail(); if (fails >= 2 && extra) extra.classList.remove('hidden'); }
      return;
    }
    if (r.out) outBox.append(el('div', { class: 'label' }, 'Output'), el('pre', { class: 'out' }, r.out.replace(/\n$/, '')));
    else if (!r.error) outBox.append(el('div', { class: 'muted small' }, 'Ran fine. Nothing was printed.'));
    if (r.error) {
      const e = tidyError(r.error);
      outBox.append(el('div', { class: 'err' },
        el('b', {}, `${e.type || 'Error'}${e.line ? ` on line ${e.line}` : ''}`),
        ERROR_HINTS[e.type] ? el('p', {}, ERROR_HINTS[e.type]) : null,
        el('pre', {}, e.body)));
    }
    if (opts.check) {
      if (r.pass) {
        outBox.append(el('div', { class: 'ok' }, '✓ Correct'));
        opts.onPass && opts.onPass();
      } else {
        fails += 1;
        opts.onFail && opts.onFail();
        if (!r.error && r.failMsg) outBox.append(el('div', { class: 'warn' }, prose(checkMessage(r.failMsg), 'prose tight')));
        if (fails >= 2 && extra) extra.classList.remove('hidden');
      }
    }
  };

  return el('div', { class: 'runner' }, ed.node, row, outBox, opts.check ? extra : null);
}

// ================================================================ shared step widgets
function mcq(step, onDone) {
  const why = el('div', { class: 'why' });
  let answered = false;
  const buttons = step.options.map((opt, i) => el('button', {
    class: 'choice', type: 'button',
    onclick: () => {
      if (answered) return;
      answered = true;
      buttons.forEach((b, j) => {
        b.disabled = true;
        if (j === step.answer) b.classList.add('right');
        else if (j === i) b.classList.add('wrong');
      });
      why.append(el('p', { class: i === step.answer ? 'ok-text' : 'warn-text' }, i === step.answer ? '✓ Right.' : 'Not this one.'));
      if (step.why) why.append(prose(step.why));
      onDone(i === step.answer, i);
    },
  }, opt));
  return [el('h2', { class: 'q' }, el('span', { html: inline(step.q) })), step.code ? codeBlock(step.code) : null, el('div', { class: 'choices' }, buttons), why];
}

function recallCard(card, onGrade, note = 'Answer in your head first. Then check.') {
  const area = el('div', { class: 'recall-area' });
  const show = el('button', { class: 'btn primary wide', type: 'button' }, 'Show answer');
  show.onclick = () => {
    show.remove();
    area.append(
      el('div', { class: 'answer' }, prose(card.a)),
      el('div', { class: 'row two' },
        el('button', { class: 'btn ghost', type: 'button', onclick: () => onGrade(false) }, "Didn't know"),
        el('button', { class: 'btn primary', type: 'button', onclick: () => onGrade(true) }, 'Knew it')));
  };
  area.append(show);
  return [el('h2', { class: 'q' }, el('span', { html: inline(card.q) })), card.code ? codeBlock(card.code) : null, el('p', { class: 'muted small' }, note), area];
}

// ================================================================ views
const main = () => document.getElementById('app');

function viewHome() {
  const s1 = STAGES[0];
  const due = dueCards().length;
  const next = s1.lessons.find((l) => !P.lessons[l.id]);
  const doneCount = s1.lessons.filter((l) => P.lessons[l.id]).length;

  const today = el('section', { class: 'card today' },
    el('h2', {}, 'Today'),
    el('p', { class: 'muted' }, 'Reviews first, then one new lesson. Everything here is phone work, unless it says 💻 On your laptop.'),
    due > 0
      ? el('a', { class: 'btn primary wide', href: '#/review' }, `Review · ${due} due`)
      : el('div', { class: 'muted small' }, 'No reviews due. ✓'),
    next
      ? el('a', { class: `btn ${due > 0 ? 'ghost' : 'primary'} wide`, href: `#/lesson/${next.id}` }, `Next lesson: ${next.title}`)
      : el('p', {}, 'Stage 1 done. Your laptop project is in the last lesson.'),
    Sync.getCode()
      ? el('p', { class: 'muted small sync-line' }, el('a', { href: '#/sync', 'data-sync-line': '' }, syncText()))
      : el('p', { class: 'small sync-line' }, el('a', { href: '#/sync' }, 'Using a phone and a laptop? Keep them in step')));

  const lessons = el('section', { class: 'card' },
    el('h2', {}, `Stage 1 · ${s1.title}`),
    el('p', { class: 'muted small' }, `${s1.blurb} ${doneCount} of ${s1.lessons.length} done.`),
    el('ol', { class: 'list' }, s1.lessons.map((l) => el('li', {},
      el('a', { href: `#/lesson/${l.id}`, class: P.lessons[l.id] ? 'done' : '' },
        el('span', {}, l.title), el('span', { class: 'tick', 'aria-label': P.lessons[l.id] ? 'done' : '' }, P.lessons[l.id] ? '✓' : ''))))));

  // Job tryouts + what they point to
  const rated = ROLES.filter((r) => P.roles[r.id]).sort((a, b) => P.roles[b.id].rating - P.roles[a.id].rating);
  const { top, tied } = leaningFrom(rated);
  const leaning = el('div', { class: 'leaning' });
  if (rated.length >= 3 && !top) {
    leaning.append(
      el('p', {}, 'A tie: ', el('b', {}, tied.map((r) => r.title).join(', ')), ' all scored the same.'),
      el('a', { class: 'btn primary wide', href: '#/pick' }, 'Pick between them'),
      el('p', { class: 'small muted' }, 'Two at a time: which would you rather do most days? About a minute.'));
  } else if (top) {
    const order = top.learn.map((n) => STAGES.find((s) => s.id === n).title);
    const behind = tied.filter((r) => r !== top);
    leaning.append(
      el('p', {}, 'Leaning towards: ', el('b', {}, top.title)),
      behind.length ? el('p', { class: 'small' }, 'Close behind: ' + behind.map((r) => r.title).join(', ') + '.') : null,
      el('p', { class: 'small' }, 'For that job, learn next: ' + order.join(' → ') + '.'),
      el('p', { class: 'small muted' }, 'This is a first signal. To test it properly, build one small real project like that job\'s work on your laptop.'),
      behind.length ? el('p', { class: 'small' }, el('a', { href: '#/pick' }, 'Choose again')) : null);
  } else {
    leaning.append(el('p', { class: 'small muted' }, rated.length ? `Try ${3 - rated.length} more to see a pattern.` : 'Try at least 3 to see which work gives you energy. About 3 minutes each.'));
  }
  const jobs = el('section', { class: 'card' },
    el('h2', {}, 'Try the jobs'),
    el('p', { class: 'muted small' }, 'A normal day, one small task from the job, then: did it give you energy or drain you?'),
    leaning,
    el('ul', { class: 'list' }, ROLES.map((r) => el('li', {},
      el('a', { href: `#/role/${r.id}`, class: P.roles[r.id] ? 'done' : '' },
        el('span', {}, r.title),
        el('span', { class: 'tick' }, P.roles[r.id] ? RATING_SHORT[P.roles[r.id].rating] : ''))))));

  const order = top ? top.learn : [2, 3, 4, 5];
  const later = el('section', { class: 'card' },
    el('h2', {}, 'Coming next'),
    el('p', { class: 'muted small' }, top ? `In the order that matters for ${top.title}. Added once Stage 1 is done.` : 'Added once Stage 1 is done. Your job tryouts decide the order.'),
    el('ul', { class: 'list plain' }, order.map((n) => {
      const st = STAGES.find((s) => s.id === n);
      return el('li', { class: 'later' }, el('b', {}, st.title), el('p', { class: 'small' }, st.blurb), el('p', { class: 'small muted' }, 'Laptop project: ' + st.project));
    })));

  main().replaceChildren(...[installHint()].filter(Boolean), today, lessons, jobs, later,
    el('p', { class: 'center small' }, el('a', { href: '#/backup' }, 'Back up or move my progress')));
}

// The leading job. A tie at the top only resolves once you've picked between those jobs,
// and only if that pick happened after the last time any of them was rated.
function leaningFrom(rated) {
  if (rated.length < 3) return { top: null, tied: [] };
  const best = P.roles[rated[0].id].rating;
  const tied = rated.filter((r) => P.roles[r.id].rating === best);
  if (tied.length === 1) return { top: tied[0], tied };
  const picked = tied.filter((r) => P.roles[r.id].pickedAt).sort((a, b) => P.roles[b.id].pickedAt - P.roles[a.id].pickedAt)[0];
  if (!picked) return { top: null, tied };
  const pickedAt = P.roles[picked.id].pickedAt;
  const fresh = tied.every((r) => r === picked || (P.roles[r.id].ratedAt || P.roles[r.id].t || 0) <= pickedAt);
  return { top: fresh ? picked : null, tied };
}

function currentLeaning() {
  return leaningFrom(ROLES.filter((r) => P.roles[r.id]).sort((a, b) => P.roles[b.id].rating - P.roles[a.id].rating));
}

// A stage's laptop project, done the way the leading job would do it.
function projectFor(stageId) {
  const stage = STAGES.find((s) => s.id === stageId);
  const { top, tied } = currentLeaning();
  const own = top && top.projects && top.projects[stageId];
  return el('div', { class: 'project' },
    el('div', { class: 'label' }, own ? `Your project · built for ${top.title}` : 'Your project'),
    el('p', { class: 'project-text' }, own || stage.project),
    own ? el('p', { class: 'small muted' }, 'Matched to the job leading your tryouts. Change your pick on the home screen and this changes too.')
      : el('p', { class: 'small muted' }, tied.length > 1
        ? 'Pick between your tied jobs on the home screen and this changes to match the winner.'
        : 'Do at least 3 job tryouts and this changes to match the job you lean towards.'));
}

// Knockout between tied jobs: the winner of each pair meets the next one.
let pickState = null;
function viewPick() {
  const rated = ROLES.filter((r) => P.roles[r.id]).sort((a, b) => P.roles[b.id].rating - P.roles[a.id].rating);
  const { tied } = leaningFrom(rated);
  if (tied.length < 2) { location.hash = '#/'; return; }
  if (!pickState) pickState = { champ: tied[0], queue: tied.slice(1), round: 1, rounds: tied.length - 1 };
  const s = pickState;
  const choose = (winner) => {
    s.champ = winner;
    s.queue.shift();
    s.round += 1;
    if (!s.queue.length) {
      const now = Date.now();
      P.roles[winner.id] = { ...P.roles[winner.id], pickedAt: now, t: now };
      save();
      pickState = null;
      toast(`${winner.title} it is`);
      location.hash = '#/';
      return;
    }
    render(); window.scrollTo(0, 0);
  };
  const card = (r) => el('button', { class: 'choice pick', type: 'button', onclick: () => choose(r) },
    el('b', {}, r.title), el('span', { class: 'small muted' }, r.what));
  main().replaceChildren(
    el('div', { class: 'progress' }, el('div', { style: `width:${((s.round - 1) / s.rounds) * 100}%` })),
    el('p', { class: 'crumb' }, el('a', { href: '#/', onclick: () => { pickState = null; } }, '‹ Home'), ` · Pick ${s.round} of ${s.rounds}`),
    el('section', { class: 'card step' },
      el('h2', { class: 'q' }, 'Which would you rather do most days?'),
      el('p', { class: 'muted small' }, 'Go with your gut.'),
      el('div', { class: 'choices' }, card(s.champ), card(s.queue[0]))));
}

const RATING_LABELS = { 1: 'Drained me', 2: 'A bit draining', 3: 'Neutral', 4: 'Some energy', 5: 'Energised me' };
const RATING_SHORT = { 1: 'Drained', 2: 'Bit draining', 3: 'Neutral', 4: 'Some energy', 5: 'Energised' };

function installHint() {
  const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (standalone || /^(localhost|127\.)/.test(location.hostname)) return null;
  return el('section', { class: 'card note' },
    el('b', {}, 'To use it with no internet'),
    el('ol', { class: 'small' },
      el('li', {}, 'Add this page to your home screen. iPhone: Share, then "Add to Home Screen". Android: the ⋮ menu, then "Add to Home screen".'),
      el('li', {}, 'Open it from the home screen while you still have internet, and wait for "Works offline ✓" at the top.'),
      el('li', {}, 'Always use the home-screen version. Your progress is saved there.')));
}

// ---------------------------------------------------------------- lesson
let lessonState = null;
function viewLesson(id) {
  const lesson = LESSONS.find((l) => l.id === id);
  if (!lesson) return viewMissing();
  if (!lessonState || lessonState.id !== id) lessonState = { id, i: 0 };
  const i = lessonState.i;
  const total = lesson.steps.length;

  if (i >= total) {
    if (!P.lessons[id]) { P.lessons[id] = { done: true, date: SRS.today(), t: Date.now() }; save(); logEvent('lesson', { lesson: id }); }
    const nextLesson = LESSONS[LESSONS.indexOf(lesson) + 1];
    main().replaceChildren(
      el('section', { class: 'card' },
        el('h1', {}, '✓ Lesson done'),
        el('p', {}, lesson.title),
        el('div', { class: 'real' }, el('div', { class: 'label' }, 'In real work'), prose(lesson.real)),
        el('p', { class: 'muted small' }, 'Its questions will come back in your reviews, spaced out so they stick.'),
        el('div', { class: 'row two' },
          el('a', { class: 'btn ghost', href: '#/' }, 'Home'),
          nextLesson ? el('a', { class: 'btn primary', href: `#/lesson/${nextLesson.id}`, onclick: () => { lessonState = null; } }, 'Next lesson') : null)));
    return;
  }

  const step = lesson.steps[i];
  const advance = () => { lessonState.i += 1; render(); window.scrollTo(0, 0); };
  const next = el('button', { class: 'btn primary wide', type: 'button', disabled: true }, i === total - 1 ? 'Finish' : 'Continue');
  const enable = () => { next.disabled = false; };
  next.onclick = advance;
  const firstTime = (cardId, knewIt) => { if (!P.cards[cardId]) gradeCard(cardId, knewIt); }; // reviews take it from here

  let body;
  if (step.t === 'learn') {
    body = [
      step.laptop ? el('div', { class: 'laptop' }, '💻 On your laptop', el('span', {}, 'Do this with Claude Code, not on your phone.')) : null,
      step.stageProject ? projectFor(step.stageProject) : null,
      prose(step.text), step.code ? codeRunner(step.code) : null];
    enable();
  } else if (step.t === 'mcq') {
    body = mcq(step, (right, picked) => {
      logEvent('mcq', { card: step.cardId, q: step.q, picked: step.options[picked], right });
      if (!right) firstTime(step.cardId, false); // a wrong answer comes back in reviews tomorrow
      enable();
    });
  } else if (step.t === 'recall') {
    // One tap: grading moves straight on.
    body = recallCard(step, (knewIt) => {
      logEvent('recall', { card: step.cardId, knew: knewIt });
      firstTime(step.cardId, knewIt);
      advance();
    }, 'Answer in your head first, then check. This one comes back in your reviews.');
    next.remove();
  } else if (step.t === 'code') {
    let failed = false, shown = false;
    const skip = el('button', { class: 'btn ghost wide hidden', type: 'button', onclick: () => { logEvent('skip', { card: step.cardId }); firstTime(step.cardId, false); advance(); } }, 'Skip for now');
    body = [el('div', { class: 'label' }, 'Your turn'), prose(step.task),
      codeRunner(step.starter, {
        check: step.check, hint: step.hint, solution: step.solution,
        onRun: (r) => logEvent('run', { card: step.cardId, ...r }),
        onFail: () => { failed = true; },
        onPass: () => { firstTime(step.cardId, !failed && !shown); enable(); },
        onAnswerShown: () => { shown = true; logEvent('answer', { card: step.cardId }); skip.classList.remove('hidden'); },
      }), skip];
  }

  main().replaceChildren(
    el('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': i },
      el('div', { style: `width:${(i / total) * 100}%` })),
    el('p', { class: 'crumb' }, el('a', { href: '#/' }, '‹ Home'), ' · ', lesson.title),
    el('section', { class: 'card step' }, body),
    step.t === 'recall' ? null : next);
}

// ---------------------------------------------------------------- review
let reviewState = null;
function viewReview() {
  if (!reviewState) {
    reviewState = { queue: dueCards().slice(0, 30), requeued: new Set(), knew: 0, missed: 0 };
  }
  const s = reviewState;
  if (!s.queue.length) {
    const msg = s.knew + s.missed === 0 ? 'Nothing due. Come back tomorrow.' : `Done. You knew ${s.knew}. ${s.missed ? `${s.missed} will come back tomorrow.` : ''}`;
    reviewState = null;
    main().replaceChildren(el('section', { class: 'card' }, el('h1', {}, 'Reviews'), el('p', {}, msg), el('a', { class: 'btn primary wide', href: '#/' }, 'Home')));
    return;
  }
  const id = s.queue[0];
  const card = CARDS[id];
  const remaining = s.queue.length;
  const finish = (knewIt) => {
    s.queue.shift();
    if (!s.requeued.has(id)) { // the first answer is the one that counts
      gradeCard(id, knewIt);
      logEvent('review', { card: id, knew: knewIt });
      knewIt ? s.knew++ : s.missed++;
    }
    if (!knewIt && !s.requeued.has(id)) { s.requeued.add(id); s.queue.push(id); } // see it once more before finishing
    render(); window.scrollTo(0, 0);
  };

  let body;
  if (card.t === 'code') {
    // Counts as known only if it ran right with no wrong runs and without seeing the answer.
    let failed = false, shown = false;
    const next = el('button', { class: 'btn primary wide hidden', type: 'button', onclick: () => finish(!failed && !shown) }, 'Next');
    body = [el('div', { class: 'label' }, 'Your turn'), prose(card.task),
      codeRunner(card.starter, {
        check: card.check, hint: card.hint, solution: card.solution,
        onRun: (r) => logEvent('run', { card: id, review: true, ...r }),
        onFail: () => { failed = true; },
        onPass: () => next.classList.remove('hidden'),
        onAnswerShown: () => { shown = true; logEvent('answer', { card: id, review: true }); next.classList.remove('hidden'); },
      }), next];
  } else if (card.t === 'mcq') {
    const next = el('button', { class: 'btn primary wide hidden', type: 'button' }, 'Next');
    body = [...mcq(card, (right) => { next.onclick = () => finish(right); next.classList.remove('hidden'); }), next];
  } else {
    body = recallCard(card, finish);
  }
  main().replaceChildren(
    el('p', { class: 'crumb' }, el('a', { href: '#/', onclick: () => { reviewState = null; } }, '‹ Home'), ` · ${remaining} left`),
    el('section', { class: 'card step' }, el('div', { class: 'label' }, card.lessonTitle), body));
}

// ---------------------------------------------------------------- job tryout
let roleState = null;
function viewRole(id) {
  const role = ROLES.find((r) => r.id === id);
  if (!role) return viewMissing();
  if (!roleState || roleState.id !== id) roleState = { id, i: 0 };
  const i = roleState.i;
  const total = role.steps.length + 2; // intro, tasks, rating
  const next = el('button', { class: 'btn primary wide', type: 'button' }, 'Continue');
  next.onclick = () => { roleState.i += 1; render(); window.scrollTo(0, 0); };
  let body;

  if (i === 0) {
    body = [
      el('h1', {}, role.title),
      el('p', {}, role.what),
      el('div', { class: 'label' }, 'A normal day'),
      el('ul', {}, role.day.map((d) => el('li', {}, d))),
      el('div', { class: 'label' }, 'What some people find draining'),
      el('p', {}, role.drains),
      el('div', { class: 'facts small' },
        el('div', {}, el('b', {}, 'Rough UK pay: '), role.pay, ' (estimate)'),
        el('div', {}, el('b', {}, 'Who hires: '), role.hires)),
    ];
    next.textContent = 'Try the work';
  } else if (i <= role.steps.length) {
    const st = role.steps[i - 1];
    next.disabled = true;
    body = [
      el('div', { class: 'label' }, `Task · ${i} of ${role.steps.length}`),
      i === 1 ? el('p', { class: 'scenario' }, role.intro) : el('p', { class: 'scenario muted small' }, role.intro),
      mcq(st, () => { next.disabled = false; }),
    ];
  } else {
    const prev = P.roles[id] && P.roles[id].rating;
    body = [
      el('h2', {}, `How did that feel?`),
      el('p', { class: 'muted small' }, `Imagine doing ${role.title.toLowerCase()} work most days. Go with your gut.`),
      el('div', { class: 'choices' }, [5, 4, 3, 2, 1].map((n) => el('button', {
        class: `choice${prev === n ? ' right' : ''}`, type: 'button',
        onclick: () => { const now = Date.now(); P.roles[id] = { rating: n, date: SRS.today(), ratedAt: now, t: now }; save(); logEvent('tryout', { role: id, rating: n }); roleState = null; location.hash = '#/'; toast('Saved'); },
      }, RATING_LABELS[n]))),
    ];
    next.remove();
  }

  main().replaceChildren(
    el('div', { class: 'progress' }, el('div', { style: `width:${(i / total) * 100}%` })),
    el('p', { class: 'crumb' }, el('a', { href: '#/', onclick: () => { roleState = null; } }, '‹ Home'), ' · Try the job'),
    el('section', { class: 'card step' }, body),
    ...(i <= role.steps.length ? [next] : []));
}

// ---------------------------------------------------------------- backup
function viewBackup() {
  const out = el('textarea', { class: 'backup', readonly: true, rows: 4, 'aria-label': 'Your progress' }, JSON.stringify(P));
  const inBox = el('textarea', { class: 'backup', rows: 4, placeholder: 'Paste a copied backup here', 'aria-label': 'Backup to restore' });
  main().replaceChildren(
    el('p', { class: 'crumb' }, el('a', { href: '#/' }, '‹ Home')),
    el('section', { class: 'card' },
      el('h1', {}, 'Your progress'),
      el('p', {}, 'Progress is saved on this device only. Copy it into your notes now and then, or to move to another device.'),
      out,
      el('button', { class: 'btn primary wide', type: 'button', onclick: async () => {
        try { await navigator.clipboard.writeText(out.value); toast('Copied'); }
        catch (e) { out.select(); toast('Select all and copy it'); }
      } }, 'Copy my progress')),
    el('section', { class: 'card' },
      el('h2', {}, 'Restore'),
      el('p', { class: 'small muted' }, 'This replaces the progress on this device.'),
      inBox,
      el('button', { class: 'btn ghost wide', type: 'button', onclick: () => {
        let s;
        try { s = JSON.parse(inBox.value.trim()); } catch (e) { s = null; }
        if (!isProgress(s)) { toast("That doesn't look like a backup from this app"); return; }
        if (!confirm('Replace the progress on this device with this backup?')) return;
        P = s; save(); toast('Restored'); location.hash = '#/';
      } }, 'Restore')));
}

// ---------------------------------------------------------------- sync
function viewSync() {
  const code = Sync.getCode();
  const crumb = el('p', { class: 'crumb' }, el('a', { href: '#/' }, '‹ Home'));
  if (code) {
    main().replaceChildren(crumb,
      el('section', { class: 'card' },
        el('h1', {}, 'Sync is on'),
        el('p', {}, 'Your progress stays the same on every device that uses this code.'),
        el('div', { class: 'sync-code' }, Sync.pretty(code)),
        el('button', { class: 'btn ghost wide', type: 'button', onclick: async () => {
          try { await navigator.clipboard.writeText(Sync.pretty(code)); toast('Copied'); } catch (e) { toast('Write it down instead'); }
        } }, 'Copy code'),
        el('div', { class: 'label' }, 'On your other device'),
        el('ol', { class: 'small' },
          el('li', {}, 'Open the course and tap "Keep them in step" on the home screen.'),
          el('li', {}, 'Type the code above into the box, then tap Join.')),
        el('p', { class: 'muted small', 'data-sync-line': '' }, syncText()),
        el('button', { class: 'btn primary wide', type: 'button', onclick: () => runSync() }, 'Sync now')),
      el('p', { class: 'center small' }, el('a', { href: '#/sync', onclick: (e) => {
        e.preventDefault();
        if (!confirm('Stop syncing on this device? Your progress here stays.')) return;
        Sync.setCode(null); syncState.status = 'off'; render();
      } }, 'Stop syncing on this device')));
    return;
  }

  const input = el('input', { class: 'code-field', type: 'text', placeholder: 'XXXX-XXXX-XXXX-XXXX', autocapitalize: 'characters', autocorrect: 'off', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Sync code' });
  const joinBtn = el('button', { class: 'btn ghost wide', type: 'button' }, 'Join');
  joinBtn.onclick = async () => {
    const c = Sync.cleanCode(input.value);
    if (!c) { toast('That code should be 16 letters and numbers'); return; }
    if (!navigator.onLine) { toast('Joining needs internet, just this once'); return; }
    joinBtn.disabled = true; joinBtn.textContent = 'Checking…';
    try {
      const remote = await Sync.request(c, 'GET');
      if (!remote) { toast('No progress found for that code. Check it matches your other device.'); return; }
      Sync.setCode(c);
      await runSync();
      toast('Joined. Your devices are in step.');
      render();
    } catch (e) {
      toast("Couldn't reach sync. Try again in a minute.");
    } finally {
      joinBtn.disabled = false; joinBtn.textContent = 'Join';
    }
  };
  main().replaceChildren(crumb,
    el('section', { class: 'card' },
      el('h1', {}, 'Phone and laptop in step'),
      el('p', {}, 'Turn this on and your lessons, reviews and tryouts stay the same on every device. Each one still works offline, and catches up when it has internet.'),
      el('div', { class: 'label' }, 'First device'),
      el('button', { class: 'btn primary wide', type: 'button', onclick: async () => {
        if (!navigator.onLine) { toast('Starting sync needs internet, just this once'); return; }
        Sync.setCode(Sync.newCode());
        await runSync();
        render();
      } }, 'Start sync on this device'),
      el('div', { class: 'label' }, 'Already started on another device?'),
      el('p', { class: 'small muted' }, 'Type the code it shows. Your progress on both is combined, nothing is lost.'),
      input, joinBtn));
}

function viewMissing() {
  main().replaceChildren(el('section', { class: 'card' }, el('p', {}, "That page doesn't exist."), el('a', { class: 'btn primary wide', href: '#/' }, 'Home')));
}

// ================================================================ router
function render() {
  const [, view, id] = (location.hash || '#/').split('/');
  if (view !== 'lesson') lessonState = lessonState && lessonState.id === id ? lessonState : null;
  if (view !== 'review') reviewState = null;
  if (view !== 'role') roleState = null;
  if (view !== 'pick') pickState = null;
  if (!view) viewHome();
  else if (view === 'lesson') viewLesson(id);
  else if (view === 'review') viewReview();
  else if (view === 'role') viewRole(id);
  else if (view === 'backup') viewBackup();
  else if (view === 'sync') viewSync();
  else if (view === 'pick') viewPick();
  else viewMissing();
}
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

// ================================================================ offline status
const pill = () => document.getElementById('offline');
function setPill(text, cls) { const p = pill(); if (p) { p.textContent = text; p.className = 'pill ' + cls; } }
function askStatus() {
  const c = navigator.serviceWorker && navigator.serviceWorker.controller;
  if (c) c.postMessage({ type: 'status' });
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data && e.data.type === 'status') {
      if (e.data.ready) setPill('Works offline ✓', 'good');
      else { setPill('Saving for offline…', 'wait'); setTimeout(askStatus, 2000); }
    }
  });
  navigator.serviceWorker.addEventListener('controllerchange', askStatus);
  navigator.serviceWorker.register('sw.js').then(() => {
    setPill('Saving for offline…', 'wait');
    askStatus();
    navigator.serviceWorker.ready.then(() => setTimeout(askStatus, 500));
  }).catch(() => setPill('Needs internet', 'bad'));
} else {
  setPill('Needs internet', 'bad');
}

render();
scheduleSync(0);
Py.start(); // warm Python up in the background so the first Run is quick

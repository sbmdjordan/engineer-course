# Engineer Course

An offline phone app that teaches building software from zero, with **job tryouts** that show which building job gives the learner energy. Started 2026-12-01.

## CURRENT FACTS
- **Live:** https://sbmdjordan.github.io/engineer-course/ (public repo `sbmdjordan/engineer-course`, GitHub Pages deployed by Actions).
- **Built so far:** Stage 1 (13 lessons, Python basics) and 9 job tryouts. Stages 2–5 are outlined in the app but have no lessons yet.
- **Which stage gets built next:** the top-rated tryout job's `learn` order (the home screen shows it).

## Decisions (and why)
- **Stage 1 is Python only.** The other AI's roadmap put JavaScript, TypeScript and Python in Stage 1. Teaching two languages at once confuses a beginner, and Python is what automation and AI work uses. JavaScript arrives in Stage 2 (apps), where it's needed.
- **Lessons work on phone or laptop, both offline** (laptop: open the link once in Chrome/Edge, optionally Install from the address bar). Progress is saved per device and kept in step by sync (see Current status); the backup screen is the fallback. **Only steps marked `laptop: true` need the laptop** (they show a "💻 On your laptop" banner).
- **Lessons on either device, projects on the laptop.** Each stage ends with a laptop project built with Claude Code, put on GitHub with a five-line write-up. The projects are what show the skill; the lessons are practice.
- **No accounts.** Progress lives in each device's browser storage. The only server is the tiny sync store, keyed by a sync code. The app works fully without it.
- **Course length (estimate):** Stage 1 about 3 weeks at 20 minutes a day. All five stages with projects about 6 months at an hour a day.
- **This repo is public** (free Pages needs it). Keep career context, pay targets and personal reasoning out of this file; that lives in Claude's private memory (`engineer-course.md`).
- **Laptop projects match the leading job (2026-12-01, his question "how do I make the project match the job?").** Each stage has a default `project`; each job in `ROLES` has `projects: {stageId: text}` (its own version, real data, only what that stage taught). The laptop step marked `stageProject: N` shows the leading job's version automatically, or the default with a nudge to do the tryouts or break the tie. **Unit tests fail if a built stage lacks a version for any job** — so building Stage 2 means writing nine project versions too.
- **No marketing-skills track (2026-12-01).** The course stays on building skills. Don't re-offer one.
- Teaching method he asked for: active recall, doing over theory, spaced repetition. Short, plain, no jargon unless it's defined on the spot.

## Look
Cream pages, white cards with hairline borders, 16px corners, pill buttons in deep green, a navy header and a navy "Today" block, mint as a small accent only, Baloo 2 for headings and Quicksand for text. Fonts are self-hosted in `fonts/` (offline). Dark mode flips to navy pages. Where the palette comes from is in Claude's private memory (`engineer-course.md`). **Never put mint or deep green as body text on cream; no brand name or logo.**

## How it works
- Plain static files, no build step: `index.html`, `style.css`, `app.js` (all screens), `content.js` (all lessons and tryouts; format at its top), `srs.js` (review scheduling), `py-worker.js` (runs Python), `sw.js` (offline copy).
- Python runs in the browser via **Pyodide 0.26.4, self-hosted in `pyodide/`** (~14MB, pinned). It runs in a background worker, so a never-ending loop gets stopped after 5 seconds and Python restarts.
- Exercises: the learner's code runs, then the step's `check` Python runs in the same namespace with `_out`, `_code`, `_run(src)` and `_call(fn, *args)`. A failed `assert` message is shown to him, so **write assert messages in plain English**.
- Reviews (exercises added 2026-12-04, his ask: "I won't get the chance to do them correctly"): every `recall` step is a card `<lesson>:r<n>`, every `code` exercise a card `<lesson>:c<n>`, and an `mcq` answered **wrong** in a lesson becomes a card `<lesson>:m<n>` (right answers don't). Numbering is per kind within the lesson. **Never rename lesson ids or reorder steps of the same kind inside a lesson**, or his scheduled cards orphan. Gaps: 1, 2, 4, 8, 16, 32, 64 days. A miss resets to tomorrow and repeats once in the same session. An exercise counts as known only if it passed with no wrong run and without "Show answer" (he wants exact typing practice). Exercises from lessons finished before 2026-12-04 have no card yet: up to 4 join each review, newest lesson first (`unseenExercises`).
- In lessons, a recall card moves on as soon as he taps Knew it / Didn't know (no extra Continue; he called the repeat screen redundant, 2026-12-04).
- **Activity log (2026-12-04):** every lesson question, recall grade, exercise run (his code, capped 400 chars, plus pass/fail and why), shown answer, skip, review grade, finished lesson and tryout rating goes in `P.log`. It syncs, and is trimmed identically everywhere to the last 14 days and 500 entries. **Read it with `node tools/activity.js [days]`** before answering anything about what he did or got wrong recently; it needs his sync code as `SYNC_CODE=` in `.env` (gitignored; never commit it).
- Tryouts: intro → 2–3 scenario questions → "how did that feel" 1–5. After 3 ratings, home shows his top job and that job's stage order. **A tie at the top never defaults:** home says it's a tie and offers "Pick between them", a two-at-a-time knockout. The winner gets `pickedAt`; re-rating any tied job afterwards reopens the tie. (2026-12-01: Jordan rated four jobs "Energised" and it silently showed GTM because GTM is first in the list.)
- Phone typing aids: symbol key bar, Enter keeps the indent (+4 after a colon), curly quotes are straightened.

## Commands (run from this folder)
- His recent activity: `node tools/activity.js 2` (last 2 days; up to 14).
- Unit tests: `node tests/unit.test.js` (scheduling dates, content shape, offline version up to date).
- Full phone-browser test: `$env:PYTHONIOENCODING="utf-8"; python tests/smoke.py` (local), or append the live URL to test the deployed copy. It checks every exercise's answer passes **and** its starting code is refused, every example runs, endless loops stop, a lesson/review/tryout completes, junk restore is refused, and it works offline. Screenshots go to `tests/shots/`.
- **After changing ANY file: `node tools/version.js`.** It fingerprints every file into `VERSION` in `sw.js`. Without it, phones keep the old copy forever. The unit tests (and so the deploy) fail if you forget.
- Deploy: commit and push to `main`. Actions runs the unit tests, then publishes. A failing test blocks the publish.
- Roll back: `git revert <commit>` then push. Phones pick it up on next open with internet.

## Adding a stage
1. Add lessons to that stage in `content.js` (remove `locked: true`, add `lessons: [...]`). Same step types. JavaScript lessons need a JS runner (run in a worker the same way); none exists yet.
2. Keep each lesson to one idea, one or two exercises, two or three recall cards, and an "In real work" line tied to his actual work (Claude Code, Clay, HubSpot, automations).
3. End the stage with a laptop project (real data, GitHub, five-line write-up): a default `project` on the stage, one version per job in `ROLES[].projects`, and a laptop step with `stageProject: <id>`.
4. `node tools/version.js`, run both tests, push.

## Robustness checklist
Profile (re-run 2026-12-01 when sync added a server): static app on GitHub Pages + a sync store on Cloudflare (free) · Jordan only · no logins · progress holds no personal data · no paid calls · no email · public URLs not meant to be found · low stakes (worst case sync pauses; the app keeps working offline) · incoming: his own typed code (sandboxed worker) and progress JSON to the sync store.
- 1 Add — no secrets in the repo; Cloudflare login is wrangler OAuth on the laptop, not in any file. Checked.
- 2 Skip — no keys exist.
- 3 Already there — no installed dependencies; Pyodide pinned to 0.26.4 and self-hosted; the server has none.
- 4 Add — the sync code is the key to a progress copy: 80 random bits, can't be guessed or listed. Wrong codes read nothing. Tested.
- 5–7 Skip — no logins, no personal data.
- 8 Add — per-IP limit on the sync store (approximate; see Current status). Free plan, so no bill is possible.
- 9 Add — learner code runs in a worker, never in the page; output shown as text, never HTML; restore validates the backup shape; the sync store checks code format, JSON, shape and size. All tested.
- 10–17 Skip — no webhooks, no AI, no outside services, nothing handled twice.
- 18–21 Skip — no database, no images, one user.
- 22 Add — offline-first; one ~14MB download, then no network needed. Tested offline.
- 23 Add — tested at iPhone 13 size; layout is single column, 16px gutters.
- 24 Add — Cloudflare logs on for the sync store.
- 25–30 Skip — single user, low stakes; a sync failure shows on the home screen and fixes itself on the next try.
- 31 Skip — low stakes; tests run before every publish.
- 32 Add — Actions runs unit tests before publishing; failure blocks it.
- 33 Add — date maths for reviews tested (year end, leap day, clock change).
- 34 Add — `tests/smoke.py <live URL>` after each deploy.
- 35 Add — rule: every fixed bug gets a check in `tests/`. Past: stray "null" text (checked in smoke), stale offline copy (version check).
- 36 Add — rollback = `git revert` + push (above).
- 37–38 Add — his progress can't be rebuilt, so the backup screen copies it out; restore tested, junk refused.
- 39 Add — loading ("Starting Python…"), empty reviews, unknown page, plain-English errors. Seen in browser.
- 40–46 Skip — not public-facing, no domain, no sharing, no tracking, no email, no personal data.
- 47 Add — this file.

## Current status
2026-12-01: Stage 1 and tryouts live. Full smoke test passed against the live URL, offline included.

**Sync between devices: LIVE 2026-12-01.** Asked for the same day ("progress doesn't move between devices — make it so").
- How it works: "Start sync on this device" gives a 16-character code; on the other device, type it and tap Join. No accounts. A Cloudflare Worker (`sync-server/worker.mjs`, live at https://engineer-course-sync.sbmdjordan.workers.dev) keeps **one Durable Object per code**. A device PUTs its whole progress, the object merges it with what it holds and returns the result, so there's one round trip and no read-then-write race. Merge = newest change per item wins (every record has `t`; same-moment ties broken identically everywhere), so offline edits on both devices survive. **The same merge exists in `sync.js` (app) and `worker.mjs` (server); a unit test fails if they ever differ.** The app syncs on open, on return to the app, on reconnect, and 2s after any change. Joining checks the code exists first, so a typo can't silently start an empty copy. A store unused for ~13 months deletes itself (alarm).
- 🔴 **Why not KV (the first version, replaced the same day):** KV reads can be up to ~60s stale, so a device could read an old copy and write it back over the other device's newer changes. Nothing was lost permanently, because each device resends its own copy, but the two-device test caught it flip-flopping on its second run. Durable Objects always return the latest copy and handle one request at a time. An unused KV namespace (`SYNC`, id `232523254ae44cf2bb22c016b34d9e46`) is left on the account holding one test record; it's harmless, and deleting it is Jordan's call.
- Cloudflare account: Jordan's personal (sbmdjordan Gmail), free plan, workers.dev subdomain `sbmdjordan`. Logged in on this laptop through wrangler OAuth. Deploy the server with `npx wrangler@4 deploy` from `sync-server/`.
- Server guards, all tested live: unknown path 404, wrong method 405, non-JSON 400, wrong shape 400, over 500KB 413 (raised from 200KB on 2026-12-04 for the activity log). CORS only for the Pages site and localhost. Rate limit 60/min per IP is **approximate** (Cloudflare's limiter fired on 2 of 200 parallel requests, none of 90 sequential ones). The free plan can't bill, so the worst case of abuse is sync pausing for a day; the app itself keeps working offline. Cloudflare logs are on. Test stores exist under codes `TESTDDDDDDDDDDDD` and the smoke test's random codes; they delete themselves after ~13 months.
- Tests: the smoke test runs two separate browsers on one code. Each joins, then both edit while one is offline, then reconnect. Everything from both survives, and a wrong code is refused.

**2026-12-04: exercises in reviews, wrong lesson questions in reviews, one-tap recall, activity log.** Sync server redeployed with the log-aware merge first (old app copies stay compatible: they drop the log locally, the server keeps it). Full smoke test passed locally.

## Next steps
- His sync code is in `.env` (2026-12-04, checked valid). `tools/activity.js` reads his log; it was empty that day because his phone hadn't loaded the update yet.
- Jordan: open the link on his phone, add to home screen, wait for "Works offline ✓", start lesson 1 and do at least 3 tryouts.
- Build Stage 2–5 lessons **in the order his top tryout job gives** (home screen shows it), once he's through Stage 1 or asks.

## Lessons learnt
- 2026-12-01 — `replaceChildren(null)` prints the word "null"; filter before passing. Why: it showed on the home screen.
- 2026-12-01 — Don't order the course around a target job until the tryouts say which. Why: the learner pushed back on a fixed order.
- 2026-12-01 — Never put `overflow: hidden` on a box that contains a `position: sticky` child; the child sticks to the box, not the screen. Why: the symbol keys covered the first line of code from day one, and only a measured check caught it (now in the smoke test).
- 2026-12-01 — Any "top" pick from sorted results must handle ties explicitly. Why: a stable sort quietly made list order the tiebreaker and told the learner GTM was his job.
- 2026-12-04 — In the smoke test, Playwright `get_by_text("Done.")` matches any text containing "done." case-insensitively (the home screen's "6 of 13 done."); check app state instead. Why: the review loop quit before starting.
- 2026-12-01 — For sync, use storage that always returns the latest copy (Durable Objects), not KV. Why: KV's stale reads let one device overwrite the other's newer progress; caught on the second test run, not the first, so run sync tests more than once.

# Engineer Course

An offline phone app that teaches building software from zero, with **job tryouts** that show which building job gives the learner energy. Started 2026-12-01.

## CURRENT FACTS
- **Live:** https://sbmdjordan.github.io/engineer-course/ (public repo `sbmdjordan/engineer-course`, GitHub Pages deployed by Actions).
- **Built so far:** Stage 1 (13 lessons, Python basics) and 9 job tryouts. Stages 2–5 are outlined in the app but have no lessons yet.
- **Which stage gets built next:** the top-rated tryout job's `learn` order (the home screen shows it).

## Decisions (and why)
- **Stage 1 is Python only.** The other AI's roadmap put JavaScript, TypeScript and Python in Stage 1. Teaching two languages at once confuses a beginner, and Python is what automation and AI work uses. JavaScript arrives in Stage 2 (apps), where it's needed.
- **Lessons work on phone or laptop, both offline** (laptop: open the link once in Chrome/Edge, optionally Install from the address bar). Progress is per device; the backup screen moves it. **Only steps marked `laptop: true` need the laptop** (they show a "💻 On your laptop" banner).
- **Lessons on either device, projects on the laptop.** Each stage ends with a laptop project built with Claude Code, put on GitHub with a five-line write-up. **Those projects are the evidence for job applications. The lessons are not.** Told to Jordan 2026-12-01.
- **No backend, no accounts.** Progress lives in the browser storage of whichever device he uses. A backup/restore screen moves it between devices. Keep it that way unless he asks for sync.
- **Course length (estimate):** Stage 1 about 3 weeks at 20 minutes a day. All five stages with projects about 6 months at an hour a day.
- **This repo is public** (free Pages needs it). Keep career context, pay targets and personal reasoning out of this file; that lives in Claude's private memory (`engineer-course.md`).
- Teaching method he asked for: active recall, doing over theory, spaced repetition. Short, plain, no jargon unless it's defined on the spot.

## How it works
- Plain static files, no build step: `index.html`, `style.css`, `app.js` (all screens), `content.js` (all lessons and tryouts; format at its top), `srs.js` (review scheduling), `py-worker.js` (runs Python), `sw.js` (offline copy).
- Python runs in the browser via **Pyodide 0.26.4, self-hosted in `pyodide/`** (~14MB, pinned). It runs in a background worker, so a never-ending loop gets stopped after 5 seconds and Python restarts.
- Exercises: the learner's code runs, then the step's `check` Python runs in the same namespace with `_out`, `_code`, `_run(src)` and `_call(fn, *args)`. A failed `assert` message is shown to him, so **write assert messages in plain English**.
- Reviews: every `recall` step becomes a card keyed `<lesson id>:r<n>`. **Never rename lesson ids or reorder recall steps inside a lesson**, or his scheduled cards orphan. Gaps: 1, 2, 4, 8, 16, 32, 64 days. A miss resets to tomorrow and repeats once in the same session.
- Tryouts: intro → 2–3 scenario questions → "how did that feel" 1–5. After 3 ratings, home shows his top job and that job's stage order.
- Phone typing aids: symbol key bar, Enter keeps the indent (+4 after a colon), curly quotes are straightened.

## Commands (run from this folder)
- Unit tests: `node tests/unit.test.js` (scheduling dates, content shape, offline version up to date).
- Full phone-browser test: `$env:PYTHONIOENCODING="utf-8"; python tests/smoke.py` (local), or append the live URL to test the deployed copy. It checks every exercise's answer passes **and** its starting code is refused, every example runs, endless loops stop, a lesson/review/tryout completes, junk restore is refused, and it works offline. Screenshots go to `tests/shots/`.
- **After changing ANY file: `node tools/version.js`.** It fingerprints every file into `VERSION` in `sw.js`. Without it, phones keep the old copy forever. The unit tests (and so the deploy) fail if you forget.
- Deploy: commit and push to `main`. Actions runs the unit tests, then publishes. A failing test blocks the publish.
- Roll back: `git revert <commit>` then push. Phones pick it up on next open with internet.

## Adding a stage
1. Add lessons to that stage in `content.js` (remove `locked: true`, add `lessons: [...]`). Same step types. JavaScript lessons need a JS runner (run in a worker the same way); none exists yet.
2. Keep each lesson to one idea, one or two exercises, two or three recall cards, and an "In real work" line tied to his actual work (Claude Code, Clay, HubSpot, automations).
3. End the stage with a laptop project framed as evidence (real data, GitHub, five-line write-up).
4. `node tools/version.js`, run both tests, push.

## Robustness checklist
Profile: deployed (static, GitHub Pages) · Jordan only · no logins · progress in his browser only, no personal data · no paid calls · no email · public URL but not meant to be found · low stakes (worst case he loses progress) · incoming: only his own typed code, run in a sandboxed worker.
- 1 Add — no secrets exist; nothing to leak. Checked.
- 2 Skip — no keys.
- 3 Already there — no installed dependencies; Pyodide pinned to 0.26.4 and self-hosted.
- 4–7 Skip — no logins.
- 8 Skip — static host, no server, no paid calls.
- 9 Already there — learner code runs in a worker, never in the page; output shown as text, never HTML; restore validates the backup shape. Tested.
- 10–17 Skip — no webhooks, no AI, no outside services, nothing handled twice.
- 18–21 Skip — no database, no images, one user.
- 22 Add — offline-first; one ~14MB download, then no network needed. Tested offline.
- 23 Add — tested at iPhone 13 size; layout is single column, 16px gutters.
- 24–30 Skip — static, single user, low stakes.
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

**Sync between devices: BUILT, NOT LIVE (uncommitted in the working tree).** Asked for 2026-12-01 ("progress doesn't move between devices — make it so").
- Design: tap "Start sync" on one device to get a 16-character code, then type it on the other. No accounts. A Cloudflare Worker + KV (`sync-server/`) stores one progress copy per code. Merge = newest change per item wins (every record has `t`), so offline edits on both devices survive. `sync.js` = merge + client; app syncs on open, on return to the app, on reconnect, and 2s after any change.
- Blocked on: Jordan finishing `wrangler login` (Cloudflare sign-in opened in his browser, free account). Then: `npx wrangler@4 kv namespace create SYNC` in `sync-server/`, put the id in `wrangler.toml`, `npx wrangler@4 deploy`, set `URL_BASE` in `sync.js` to the real workers.dev URL, `node tools/version.js`, run both tests (the smoke test now includes a two-device sync test), commit, push, smoke the live URL.
- Robustness for this change: the code is the only key (80 random bits); size cap 200KB, shape checked, rate limit 60/min per IP, copies expire after ~13 months unused, Cloudflare logs on. Add to accounts.md once the account exists.

## Next steps
- Jordan: open the link on his phone, add to home screen, wait for "Works offline ✓", start lesson 1 and do at least 3 tryouts.
- Build Stage 2–5 lessons **in the order his top tryout job gives** (home screen shows it), once he's through Stage 1 or asks.

## Lessons learnt
- 2026-12-01 — `replaceChildren(null)` prints the word "null"; filter before passing. Why: it showed on the home screen.
- 2026-12-01 — Don't order the course around a target job until the tryouts say which. Why: the learner pushed back on a fixed order.

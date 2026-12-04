"""End-to-end check in a phone-sized browser.

Local:    python tests/smoke.py
Deployed: python tests/smoke.py https://sbmdjordan.github.io/engineer-course/

Checks: saves for offline, Python runs, every exercise's answer passes and its
starting code fails, endless loops get stopped, a lesson / review / job tryout
can be completed, restore refuses junk, and it all still works with internet off.
"""
import functools
import http.server
import os
import sys
import threading

from playwright.sync_api import sync_playwright, expect

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "tests", "shots")


def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    handler.log_message = lambda *a, **k: None
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{srv.server_address[1]}/"


def rate(page, url, rid, rating):
    page.goto(url + f"#/role/{rid}")
    page.get_by_role("button", name="Try the work").click()
    while page.get_by_role("button", name="Continue").count():
        page.locator(".choice").first.click()
        page.get_by_role("button", name="Continue").click()
    page.get_by_role("button", name=rating).click()


def roles_of(page):
    return set(page.evaluate("Object.keys(P.roles)"))


def sync_test(browser, p, url, ok):
    """Two devices (separate storage) share one sync code, including offline edits on both."""
    a_ctx = browser.new_context(**p.devices["iPhone 13"])
    b_ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    a, b = a_ctx.new_page(), b_ctx.new_page()

    a.goto(url + "#/sync")
    a.get_by_role("button", name="Start sync on this device").click()
    expect(a.locator(".sync-code")).to_be_visible(timeout=20000)
    code = a.locator(".sync-code").inner_text()
    expect(a.get_by_text("Synced with your other devices ✓")).to_be_visible(timeout=20000)
    ok(len(code.replace("-", "")) == 16, "first device gets a 16-character code")
    a.screenshot(path=os.path.join(SHOTS, "sync-on.png"), full_page=True)

    rate(a, url, "gtm", "Energised me")
    a.wait_for_timeout(3500)  # sync runs 2s after a change
    stored = a.evaluate("c => Sync.request(c, 'GET')", code.replace("-", ""))
    ok(any(e.get("k") == "tryout" for e in (stored.get("log") or {}).values()), "activity log reaches the sync store")

    # Wrong code is refused, not silently accepted.
    b.goto(url + "#/sync")
    b.get_by_label("Sync code").fill("ZZZZ-ZZZZ-ZZZZ-ZZZZ")
    b.get_by_role("button", name="Join").click()
    expect(b.get_by_text("No progress found for that code")).to_be_visible(timeout=20000)
    ok(b.evaluate("Sync.getCode()") is None, "wrong code refused")

    # Second device joins (typed loosely, lower case with spaces) and gets the first device's progress.
    rate(b, url, "founder", "Neutral")  # something done on B before joining must survive
    b.goto(url + "#/sync")
    b.get_by_label("Sync code").fill(code.lower().replace("-", " "))
    b.get_by_role("button", name="Join").click()
    expect(b.get_by_text("Joined.")).to_be_visible(timeout=20000)
    ok(roles_of(b) >= {"gtm", "founder"}, "second device has both devices' progress after joining")
    a.evaluate("runSync()")
    a.wait_for_timeout(2500)
    ok(roles_of(a) >= {"gtm", "founder"}, "first device gets what the second did before joining")

    # Both offline-edit, then reconnect: nothing lost.
    a_ctx.set_offline(True)
    rate(a, url, "growth", "Neutral")
    rate(b, url, "internal", "Drained me")
    b.wait_for_timeout(3500)
    a_ctx.set_offline(False)
    a.evaluate("window.dispatchEvent(new Event('online'))")
    a.wait_for_timeout(4000)
    b.evaluate("runSync()")
    b.wait_for_timeout(3000)
    want = {"gtm", "founder", "growth", "internal"}
    ok(roles_of(a) == want, f"first device has everything after reconnecting ({sorted(roles_of(a))})")
    ok(roles_of(b) == want, f"second device has everything after reconnecting ({sorted(roles_of(b))})")
    b.goto(url + "#/")
    expect(b.get_by_text("Synced with your other devices ✓")).to_be_visible(timeout=20000)
    ok(True, "home shows synced")
    a_ctx.close()
    b_ctx.close()


def main():
    url = sys.argv[1] if len(sys.argv) > 1 else serve()
    os.makedirs(SHOTS, exist_ok=True)
    fails = []

    def ok(cond, label):
        print(("PASS " if cond else "FAIL ") + label)
        if not cond:
            fails.append(label)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(**p.devices["iPhone 13"])
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url)
        expect(page.locator("#offline")).to_have_text("Works offline ✓", timeout=60000)
        ok(True, "saved for offline")
        ok("null" not in page.locator("main").inner_text(), "no stray 'null' text on home")
        page.screenshot(path=os.path.join(SHOTS, "home.png"), full_page=True)
        page.evaluate("document.fonts.ready")
        ok(page.evaluate("""document.fonts.check('800 20px "Baloo 2"') && document.fonts.check('500 16px "Quicksand"')
                           && [...document.fonts].some(f => f.family.includes('Baloo') && f.status === 'loaded')"""),
           "brand fonts load from the app's own files")

        # Dark mode renders too (phones in night mode).
        dark = browser.new_context(**p.devices["iPhone 13"], color_scheme="dark")
        dp = dark.new_page()
        dp.goto(url + "#/lesson/s1-03", wait_until="networkidle")
        dp.evaluate("lessonState = {id: 's1-03', i: 9}; render()")
        dp.wait_for_timeout(800)
        dp.screenshot(path=os.path.join(SHOTS, "dark-exercise.png"))
        # The symbol key bar must sit above the code, never on top of it.
        gap = dp.evaluate("""(() => { const b = document.querySelector('.keybar').getBoundingClientRect();
                                      const t = document.querySelector('.code-input').getBoundingClientRect();
                                      return t.top - b.bottom; })()""")
        ok(abs(gap) < 2, f"key bar sits directly above the code (gap {gap:.1f}px)")
        dp.evaluate("location.hash = '#/'")
        dp.wait_for_timeout(800)
        dp.screenshot(path=os.path.join(SHOTS, "dark-home.png"))
        dark.close()

        # Every exercise: the answer passes, the starting code does not (the check can fail).
        results = page.evaluate("""async () => {
            const out = [];
            for (const l of LESSONS) for (const [i, s] of l.steps.entries()) {
                if (s.t !== 'code') continue;
                const good = await Py.run(s.solution, s.check, 15000);
                const bad = await Py.run(s.starter, s.check, 15000);
                out.push({where: `${l.id} step ${i}`, good: !!good.pass, goodErr: good.error || good.failMsg || null, badFails: !bad.pass});
            }
            return out;
        }""")
        for r in results:
            ok(r["good"], f"{r['where']} answer passes" + (f" ({r['goodErr']})" if not r["good"] else ""))
            ok(r["badFails"], f"{r['where']} starting code is refused")

        # Every runnable example in the lessons runs (errors allowed only where the lesson shows one on purpose).
        examples = page.evaluate("""async () => {
            const out = [];
            for (const l of LESSONS) for (const [i, s] of l.steps.entries()) {
                if (s.t !== 'learn' || !s.code) continue;
                const r = await Py.run(s.code, null, 15000);
                out.push({where: `${l.id} step ${i}`, error: r.error ? r.error.split('\\n').filter(Boolean).pop() : null});
            }
            return out;
        }""")
        intended = {"s1-01 step 1", "s1-11 step 0"}
        for r in examples:
            if r["where"] in intended:
                ok(r["error"] is not None, f"{r['where']} shows its error on purpose")
            else:
                ok(r["error"] is None, f"{r['where']} example runs" + (f" ({r['error']})" if r["error"] else ""))

        # An endless loop is stopped, and Python still works afterwards.
        t = page.evaluate("Py.run('while True:\\n    pass', null, 3000)")
        ok(t.get("timeout") is True, "endless loop stopped")
        after = page.evaluate("Py.run('print(1+1)', null, 20000)")
        ok(after.get("out", "").strip() == "2", "Python works again after a stop")

        # Curly quotes typed on a phone still run.
        cq = page.evaluate("Py.run('print(“hi”)', null, 10000)")
        ok(cq.get("out", "").strip() == "hi", "curly phone quotes fixed")

        # Lesson 1 through the screens.
        page.goto(url + "#/lesson/s1-01")
        for _ in range(2):
            page.get_by_role("button", name="Continue").click()
        page.get_by_role("button", name="2 + 2").click()
        page.get_by_role("button", name="Continue").click()
        for n in range(2):
            page.get_by_role("button", name="Show answer").click()
            page.get_by_role("button", name="Knew it").click()  # one tap moves straight on, no extra Continue
            ok(page.evaluate("lessonState.i") == 4 + n, f"recall card {n + 1} moves on in one tap")
        page.locator("textarea.code-input").fill('print("Hello, Busan")')
        page.screenshot(path=os.path.join(SHOTS, "exercise.png"), full_page=True)
        page.get_by_role("button", name="Run").click()
        expect(page.locator(".ok")).to_have_text("✓ Correct", timeout=20000)
        page.get_by_role("button", name="Finish").click()
        expect(page.get_by_role("heading", name="✓ Lesson done")).to_be_visible()
        prog = page.evaluate("JSON.parse(localStorage.getItem('ec_progress_v1'))")
        ok(prog["lessons"].get("s1-01", {}).get("done") is True, "lesson saved as done")
        ok(sorted(prog["cards"]) == ["s1-01:c1", "s1-01:r1", "s1-01:r2"], f"recall questions and the exercise added to reviews ({sorted(prog['cards'])})")
        kinds = sorted({e["k"] for e in prog.get("log", {}).values()})
        ok(kinds == ["lesson", "mcq", "recall", "run"], f"activity log records the lesson ({kinds})")

        # A question answered wrong in a lesson joins the reviews.
        page.goto(url + "#/lesson/s1-02")
        page.evaluate("lessonState = {id: 's1-02', i: 3}; render()")
        page.get_by_role("button", name="40", exact=True).click()
        ok(page.evaluate("!!P.cards['s1-02:m1']"), "wrong lesson question added to reviews")

        # A wrong answer shows the plain-English check message.
        page.goto(url + "#/lesson/s1-03")
        page.evaluate("lessonState = {id: 's1-03', i: 9}; render()")
        page.locator("textarea.code-input").fill('price = 80\nnights = 4\nprint("Total: 320")')
        page.get_by_role("button", name="Run").click()
        expect(page.locator(".warn")).to_contain_text("price * nights", timeout=20000)
        ok(True, "wrong answer gets a plain message")
        page.locator("textarea.code-input").fill('price = 80\nprint(nihgts)')
        page.get_by_role("button", name="Run").click()
        expect(page.locator(".err")).to_contain_text("NameError on line 2", timeout=20000)
        ok(True, "errors show type, line and plain hint")
        page.screenshot(path=os.path.join(SHOTS, "error.png"), full_page=True)

        # Review: make both cards due today and answer them.
        page.evaluate("""() => { const p = JSON.parse(localStorage.getItem('ec_progress_v1'));
            for (const k in p.cards) p.cards[k].due = '2000-01-01';
            localStorage.setItem('ec_progress_v1', JSON.stringify(p)); }""")
        page.goto(url + "#/")
        page.reload()
        page.get_by_role("link", name="Review · 4 due").click()
        # Recall r1: didn't know. Exercise: one wrong run first, so it counts as missed. The rest: right.
        seen = []
        expect(page.get_by_text("4 left")).to_be_visible()
        for _ in range(8):
            if page.evaluate("!reviewState"):
                break
            cid = page.evaluate("reviewState.queue[0]")
            kind = page.evaluate("CARDS[reviewState.queue[0]].t")
            first = cid not in seen
            seen.append(cid)
            if kind == "recall":
                page.get_by_role("button", name="Show answer").click()
                page.get_by_role("button", name="Didn't know" if cid == "s1-01:r1" and first else "Knew it").click()
            elif kind == "code":
                if first:
                    page.locator("textarea.code-input").fill('print("Hello Busan")')
                    page.get_by_role("button", name="Run").click()
                    expect(page.locator(".warn")).to_be_visible(timeout=20000)
                    page.screenshot(path=os.path.join(SHOTS, "review-exercise.png"), full_page=True)
                page.locator("textarea.code-input").fill('print("Hello, Busan")')
                page.get_by_role("button", name="Run").click()
                expect(page.locator(".ok")).to_have_text("✓ Correct", timeout=20000)
                page.get_by_role("button", name="Next").click()
            elif kind == "mcq":
                page.get_by_role("button", name="55", exact=True).click()
                page.get_by_role("button", name="Next").click()
        expect(page.get_by_text("Done. You knew 2.")).to_be_visible()
        ok(seen.count("s1-01:r1") == 2 and seen.count("s1-01:c1") == 2, f"missed recall and exercise both repeat ({seen})")
        ok(page.evaluate("P.cards['s1-01:c1'].box") == 0, "exercise with a wrong run comes back tomorrow")
        ok(page.evaluate("P.cards['s1-02:m1'].box") == 1, "question answered right in review moves on")

        # Lessons finished before exercises were in reviews: their exercises join, a few at a time.
        added = page.evaluate("""() => { P.lessons['s1-02'] = {done: true, t: Date.now()}; P.lessons['s1-03'] = {done: true, t: 1};
                                         return unseenExercises(); }""")
        ok(added[0] == "s1-02:c1" and len(added) <= 4 and "s1-01:c1" not in added, f"older lessons' exercises join reviews, newest first ({added})")
        page.evaluate("delete P.lessons['s1-02']; delete P.lessons['s1-03']; save()")

        # Job tryouts: rate three, see a leaning.
        for rid, rating in (("gtm", "Energised me"), ("growth", "Neutral"), ("fullstack", "Drained me")):
            page.goto(url + f"#/role/{rid}")
            page.get_by_role("button", name="Try the work").click()
            while page.get_by_role("button", name="Continue").count():
                page.locator(".choice").first.click()
                page.get_by_role("button", name="Continue").click()
            ok("null" not in page.locator("main").inner_text(), f"no stray 'null' text on {rid} rating screen")
            page.get_by_role("button", name=rating).click()
        expect(page.get_by_text("Leaning towards:")).to_be_visible()
        ok("GTM Engineer" in page.locator(".leaning").inner_text(), "leaning shows top-rated job")

        # A tie at the top must NOT default to whichever job is first in the list.
        rate(page, url, "aiproduct", "Energised me")
        rate(page, url, "automation", "Energised me")
        lean = page.locator(".leaning").inner_text()
        ok("A tie" in lean and "Leaning towards" not in lean, "a tie asks you to pick instead of defaulting")
        page.get_by_role("link", name="Pick between them").click()
        page.get_by_role("button", name="AI Automation Engineer").click()  # round 1: GTM vs AI Automation
        page.get_by_role("button", name="AI Product Engineer").click()     # round 2: AI Automation vs AI Product
        expect(page.get_by_text("Leaning towards:")).to_be_visible()
        lean = page.locator(".leaning").inner_text()
        ok("Leaning towards: AI Product Engineer" in lean and "Close behind" in lean, "picking breaks the tie")
        # Re-rating one of the tied jobs afterwards re-opens the question rather than keeping a stale pick.
        page.wait_for_timeout(20)
        rate(page, url, "gtm", "Energised me")
        ok("A tie" in page.locator(".leaning").inner_text(), "re-rating a tied job asks again")
        page.get_by_role("link", name="Pick between them").click()
        page.get_by_role("button", name="GTM Engineer").click()
        page.get_by_role("button", name="GTM Engineer").click()
        ok("Leaning towards: GTM Engineer" in page.locator(".leaning").inner_text(), "new pick wins")
        page.screenshot(path=os.path.join(SHOTS, "home-after.png"), full_page=True)

        # Restore refuses junk and keeps progress.
        page.goto(url + "#/backup")
        page.get_by_placeholder("Paste a copied backup here").fill('{"nope": 1}')
        page.get_by_role("button", name="Restore").click()
        expect(page.get_by_text("doesn't look like a backup")).to_be_visible()
        prog = page.evaluate("JSON.parse(localStorage.getItem('ec_progress_v1'))")
        ok(prog["lessons"].get("s1-01") is not None, "junk restore refused, progress kept")

        # The laptop project is clearly marked.
        page.goto(url + "#/lesson/s1-13")
        page.evaluate("lessonState = {id: 's1-13', i: 4}; render()")
        ok(page.locator(".laptop").count() == 1, "laptop project shows the laptop banner")
        proj = page.locator(".project").inner_text().lower()  # the label is shown in capitals
        ok("built for gtm engineer" in proj and "ready to buy" in proj, "laptop project is the version for the leading job")
        page.screenshot(path=os.path.join(SHOTS, "laptop.png"), full_page=True)

        sync_test(browser, p, url, ok)

        # Internet off: the app and Python still work.
        ctx.set_offline(True)
        page.goto(url + "#/lesson/s1-02")
        page.reload()
        off = page.evaluate("Py.run('print(6*7)', null, 30000)")
        ok(off.get("out", "").strip() == "42", "works with internet off")

        ok(not errors, "no page errors" + (f": {errors}" if errors else ""))
        browser.close()

    print(f"\n{'ALL PASSED' if not fails else str(len(fails)) + ' FAILED'}")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()

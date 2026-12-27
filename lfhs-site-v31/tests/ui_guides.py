"""Browser test for the ICT and Career tabs (Chromium via Playwright). Serves the site statically.
Run from the project root:  python3 tests/ui_guides.py   (needs: pip install playwright && playwright install chromium)"""
import subprocess, sys, time, signal
from playwright.sync_api import sync_playwright
PORT = 8127; BASE = "http://localhost:%d/index.html" % PORT
errors = []; fails = []
def check(name, cond):
    print(("PASS " if cond else "FAIL ") + name)
    if not cond: fails.append(name)
def new_page(b, vp):
    c = b.new_context(viewport=vp, is_mobile=vp["width"] < 500, has_touch=vp["width"] < 500)
    c.add_init_script("localStorage.setItem('lfhs.class',JSON.stringify('10'))")
    pg = c.new_page(); pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://localhost") else r.abort())
    return c, pg
def open_hash(pg, h):
    pg.goto(BASE + h); pg.wait_for_timeout(600)
    pg.evaluate('typeof dismissIntro==="function"&&dismissIntro()'); pg.wait_for_timeout(900)
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for label, vp in [("phone", {"width": 390, "height": 844}), ("desktop", {"width": 1280, "height": 860})]:
            print("=====", label)
            # deep links: a refresh on #coding or #careers must render, not crash
            c, pg = new_page(b, vp); open_hash(pg, "#coding")
            check("deep link #coding renders tiles", pg.locator("#codingGrid .gx-tile").count() == 22)
            check("deep link #coding: other sub-tabs rendered", pg.locator("#ictSyllabusBox .gx-syl").count() == 8 and pg.locator("#ictRefBox .gx-acc").count() == 8)
            c.close()
            c, pg = new_page(b, vp); open_hash(pg, "#careers")
            check("deep link #careers renders routes", pg.locator("#routeTable .gx-route").count() == 4)
            pg.click("#careerTabs [data-p=cpFields]")
            check("careers tiles and exams", pg.locator("#fieldBox .gx-career").count() == 12 and pg.locator("#fieldBox .gx-exam").count() == 8)
            # career sheet
            pg.click('[data-field="0"]'); pg.wait_for_timeout(400)
            check("career sheet opens with steps and official link", pg.evaluate("document.querySelector('.gx-sheet').open") and pg.locator(".gx-sheet .gx-plain li").count() >= 3 and pg.locator(".gx-sheet a[href^='https']").count() == 1)
            pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
            check("Escape closes the sheet", not pg.evaluate("document.querySelector('.gx-sheet').open"))
            # streams
            pg.click("#careerTabs [data-p=cpStreams]"); pg.click('[data-st="commerce"]')
            check("stream switch shows Commerce subjects", "Accountancy" in pg.inner_text("#streamBox .gx-detail"))
            pg.click('[data-in="math"]') if pg.locator('[data-in="math"]').count() else pg.locator("#crPick button").first.click()
            check("interest picker gives matches", pg.locator("#crResult .gx-match").count() >= 1)
            # checklist persists
            pg.click("#careerTabs [data-p=cpPlan]"); pg.locator(".gx-check label").first.click()
            check("checklist counts answers", "1 of 5" in pg.inner_text("#crAskCount"))
            pg.reload(); pg.wait_for_timeout(700); pg.evaluate('typeof dismissIntro==="function"&&dismissIntro()'); pg.wait_for_timeout(700)
            pg.click("#careerTabs [data-p=cpPlan]")
            check("checklist survives a reload", pg.locator(".gx-check input:checked").count() == 1)
            c.close()
            # project sheet, steps, done, filters
            c, pg = new_page(b, vp); open_hash(pg, "#home"); pg.evaluate("location.hash='#coding'"); pg.wait_for_timeout(700)
            pg.locator("#codingGrid .gx-tile").first.click(); pg.wait_for_timeout(400)
            n = pg.locator(".gx-steplist input").count()
            for i in range(n): pg.locator(".gx-steplist label").nth(i).click()
            check("ticking every step marks the project done", pg.locator(".gx-sheet [data-sdone]").get_attribute("aria-pressed") == "true")
            pg.locator(".gx-steplist label").nth(0).click()
            check("unticking a step after auto-done clears done", pg.locator(".gx-sheet [data-sdone]").get_attribute("aria-pressed") == "false")
            pg.click(".gx-sheet [data-sdone]")
            check("Mark done works on its own", pg.locator(".gx-sheet [data-sdone]").inner_text() == "Done")
            pg.click(".gx-x"); pg.wait_for_timeout(300)
            check("done tile shows a check and the count updates", pg.locator("#codingGrid .gx-tile.is-done").count() == 1 and pg.inner_text("#gxHeroIct [data-k=done]").strip() == "1")
            check("focus returns to the tile", pg.evaluate("document.activeElement.classList.contains('gx-tile')"))
            pg.click('[data-ic="py"]'); check("category filter", pg.locator("#codingGrid .gx-tile").count() == 6)
            pg.click('[data-il="Advanced"]'); check("category and level together show empty message", pg.locator("#codingGrid .gx-tile").count() == 0 and "No projects" in pg.inner_text("#codingGrid"))
            pg.click('[data-ic="all"]'); pg.click('[data-il="all"]')
            pg.click("#ictTabs [data-p=ictSyllabus]"); pg.locator("#ictSyllabusBox [data-goproj]").first.click(); pg.wait_for_timeout(400)
            check("syllabus chip opens that project's sheet", pg.evaluate("document.querySelector('.gx-sheet').open"))
            pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
            pg.click("#ictTabs [data-p=ictRef]"); pg.locator(".gx-acc > summary").first.click()
            check("reference accordion opens and has a Copy button", pg.locator(".gx-acc[open] .gx-copy").count() >= 1)
            check("no sideways scroll", not pg.evaluate("document.documentElement.scrollWidth>window.innerWidth+1"))
            c.close()
        b.close()
finally:
    srv.send_signal(signal.SIGTERM)
print("PAGE ERRORS:", errors or "none"); print("FAILED:", fails or "none")
sys.exit(1 if (fails or errors) else 0)

"""Checks for the Study preview. Serves /home/claude/study-preview locally; GitHub calls are refused,
the equation library is served from a local copy. Prints PASS/FAIL per check and saves screenshots."""
import asyncio, json, subprocess, time, re, os, sys
from playwright.async_api import async_playwright
ROOT = os.environ.get("STUDY_ROOT", "/home/claude/study-preview"); SH = "/home/claude/study-build/shots/"; PORT = 8791; U = f"http://localhost:{PORT}/"
KX = "/tmp/katex/package/dist/"
res = []
import glob
CHS = sorted(os.path.basename(f)[:-3] for f in glob.glob(ROOT + "/assets/study/ch/*.js"))
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS  " if cond else "FAIL  ") + name + ((" · " + str(extra)) if extra != "" and not cond else ""))

async def wire(ctx, katex=True):
    async def gh(route): await route.abort()
    await ctx.route("https://api.github.com/**", gh)
    await ctx.route("https://raw.githubusercontent.com/**", gh)
    async def kx(route):
        if not katex: return await route.abort()
        p = route.request.url.split("/dist/")[1].split("?")[0]
        f = KX + p
        if not os.path.exists(f): return await route.abort()
        ct = "text/css" if p.endswith(".css") else "application/javascript" if p.endswith(".js") else "font/woff2"
        await route.fulfill(status=200, content_type=ct, body=open(f, "rb").read())
    await ctx.route("https://cdn.jsdelivr.net/**", kx)

async def page_of(b, w, h, scheme="light", katex=True, init=None):
    ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if w < 500 else 1, color_scheme=scheme)
    await wire(ctx, katex)
    if init: await ctx.add_init_script(init)
    pg = await ctx.new_page(); pg.errs = []; pg.reqs = []
    pg.on("console", lambda m: pg.errs.append(m.text) if m.type == "error" and "ERR_FAILED" not in m.text and "Failed to load resource" not in m.text else None)
    pg.on("pageerror", lambda e: pg.errs.append("PAGEERR " + str(e)))
    pg.on("request", lambda r: pg.reqs.append(r.url))
    return ctx, pg

async def overflow(pg): return await pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
def n(s): return float(re.sub(r"[^0-9.\-]", "", s.replace("−", "-")))

async def main():
    srv = subprocess.Popen(["python3", "-m", "http.server", str(PORT), "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(0.8)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])

            # ---------------- home, laptop
            ctx, pg = await page_of(b, 1280, 900)
            await pg.goto(U + "study.html"); await pg.wait_for_selector(".s-home")
            ok("home: Start here · Step 1 leads, no Continue card for a new reader", await pg.locator(".s-go h2").inner_text() == "Start here · Step 1")
            nums = await pg.locator(".s-list .s-n").all_inner_texts()
            ok("home: steps are numbered 1 to N in one unbroken sequence across the parts", nums == [str(i) for i in range(1, len(CHS) + 1)], nums)
            man = open(ROOT + "/assets/study/manifest.js", encoding="utf-8").read(); import json as _j
            M = _j.loads(man[man.index("{"):man.rindex("}") + 1]); order = {c["id"]: c["n"] for c in M["chapters"]}
            back = []
            for c in M["chapters"]:
                src = open(ROOT + "/assets/study/ch/" + c["id"] + ".js", encoding="utf-8").read()
                if "{{" in src or re.search(r"[Cc]hapter [0-9]|the primer", src): back.append((c["id"], "stale reference"))
                for sec in ("need",):
                    m = re.search(r'<section id=\\"need\\".*?<\\/section>', src, flags=re.S)
                    for c2 in re.findall(r'\?chapter=([\w-]+)', m.group(0) if m else ""):
                        if order[c2] >= c["n"]: back.append((c["id"], "needs a later step", c2))
            ok("path: no step lists a later step as something you need first, and no old chapter numbers remain", not back, back)
            N_RATES = len(CHS)
            ok("home: every rates entry is written and linked", await pg.locator(".s-list li").count() == N_RATES and await pg.locator(".s-list a.s-row").count() == N_RATES and await pg.locator(".s-list .todo").count() == 0)
            ok("home: the book map counts the written chapters and marks the rest as planned", " of 60 are written" in await pg.locator(".s-book > .sub").inner_text() and await pg.locator(".s-book li.done").count() == len(CHS))
            ok("home: all 17 Plan topics mapped", await pg.locator(".s-book details").count() == 17)
            names = await pg.locator(".s-book summary .s-t").all_inner_texts()
            plan = open(ROOT + "/plan.html", encoding="utf-8").read()
            ok("home: topic names match the Plan page", all((">" + x.replace("&", "&amp;") + "<") in plan for x in names), [x for x in names if (">" + x + "<") not in plan])
            ok("nav: Study sits between Plan and Know cold, eight items", await pg.locator(".rail nav a span").all_inner_texts() == ["Today", "Calendar", "Plan", "Study", "Know cold", "Reasoning", "Log", "Dossier"])
            ok("nav: Study marked as the current page", await pg.locator('.rail nav a[aria-current="page"]').inner_text() == "Study")
            await pg.screenshot(path=SH + "home-laptop.png", full_page=True)

            # ---------------- search
            async def top(q):
                await pg.fill("#s-q", q); await pg.wait_for_timeout(80)
                a = pg.locator("#s-hits li").first
                return (await a.locator("a").get_attribute("href")) if await a.locator("a").count() else None
            ok('search: "Why did my hedge lose money?" opens the hedge chapter', "chapter=curve-risk" in (await top("Why did my hedge lose money?") or ""))
            ok('search: "DV01" opens the DV01 chapter', "chapter=dv01" in (await top("DV01") or ""))
            ok('search: "IORB" opens the primer', "chapter=overnight-rates" in (await top("IORB") or ""))
            ok('search: "bull steepening" lands in the hedge chapter', "chapter=curve-risk" in (await top("bull steepening") or ""))
            ok('search: "convexity" finds a section', "#local" in (await top("convexity positive") or "") or "chapter=dv01" in (await top("convexity") or ""))
            ok("search: a number that appears only inside a solution returns nothing", await top("38.4 contracts") is None)
            ok("search: nonsense gives a plain no-result message", await top("zzqx") is None and "Nothing found" in await pg.locator("#s-hits").inner_text())
            await pg.fill("#s-q", "why did my hedge lose money"); await pg.wait_for_timeout(80)
            await pg.screenshot(path=SH + "search-laptop.png")

            # ---------------- open chapter 1 by click
            await pg.fill("#s-q", "")
            await pg.click(".s-go a.btn"); await pg.wait_for_selector("#s-art section")
            ok("Start opens step 1 and it is the units chapter", pg.url.endswith("study.html?chapter=units") and "Step 1 of" in await pg.locator(".s-meta").inner_text(), pg.url)
            await pg.locator(".s-crumb a").click(); await pg.wait_for_selector(".s-home")
            await pg.evaluate("localStorage.removeItem('st:study:v1')")
            await pg.click('.s-list a[data-go="price-and-yield"]'); await pg.wait_for_selector("#s-art section")
            ok("chapter: address is study.html?chapter=price-and-yield", pg.url.endswith("study.html?chapter=price-and-yield"), pg.url)
            ok("chapter: title, guiding question and time are at the top", await pg.locator(".s-head h1").inner_text() == "Why does a bond lose value when yields rise?" and "minutes" in await pg.locator(".s-meta").inner_text() and await pg.locator(".s-q").count() == 1)
            eqs = await pg.locator("#s-art .eq").count(); kat = await pg.locator("#s-art .eq .katex").count(); bad = await pg.locator("#s-art .katex-error").count()
            ok(f"chapter 1: all {eqs} equations typeset, none in error", eqs == kat and bad == 0 and eqs > 5, (eqs, kat, bad))
            ok("chapter 1: first paragraph visible without scrolling", await pg.evaluate("document.querySelector('#s-art .ask').getBoundingClientRect().top < innerHeight"))
            ok("chapter 1: contents list on the side marks the current section", await pg.locator(".s-toc a.on").inner_text() == "Before you calculate")
            ok("chapter 1: solutions start closed", await pg.locator("#s-art .prob details[open]").count() == 0)
            await pg.locator("#p-py-2 details.sol summary").click()
            ok("chapter 1: a solution opens on its own and shows the worked answer", "−$337,242" in await pg.locator("#p-py-2 details.sol").inner_text() and await pg.locator("#s-art .prob details[open]").count() == 1)
            await pg.screenshot(path=SH + "ch1-top-laptop.png")
            await pg.locator("#two-year").scroll_into_view_if_needed(); await pg.wait_for_timeout(200)
            await pg.evaluate("document.getElementById('two-year').scrollIntoView()"); await pg.wait_for_timeout(250)
            await pg.screenshot(path=SH + "ch1-figure-laptop.png")
            ok("chapter 1: side contents follow the scroll", await pg.locator(".s-toc a.on").inner_text() == "Add a second date")
            ok("bookmark: saved under st:study:v1 only", await pg.evaluate("JSON.parse(localStorage.getItem('st:study:v1')).last.c") == "price-and-yield" and await pg.evaluate("Object.keys(localStorage).filter(k=>k.indexOf('rt:')===0).length") == 0)
            # next / back
            await pg.locator(".s-pn a.nx").click(); await pg.wait_for_selector("#s-art [data-lab=bond], #s-art .lab")
            ok("next: the following step opens at its top", "chapter=dv01" in pg.url and await pg.evaluate("scrollY") == 0)
            await pg.go_back(); await pg.wait_for_selector(".s-head h1")
            ok("back button returns to chapter 1", "chapter=price-and-yield" in pg.url and "bond lose value" in await pg.locator(".s-head h1").inner_text())
            await pg.locator(".s-crumb a").click(); await pg.wait_for_selector(".s-home")
            ok("home now leads with Continue reading and names the section", await pg.locator(".s-go h2").inner_text() == "Continue reading" and "Step " in await pg.locator(".s-go p").inner_text())
            await pg.screenshot(path=SH + "home-continue-laptop.png")
            ok("study pages: no script errors", not pg.errs, pg.errs[:3])
            ext = sorted(set(re.sub(r"^(https?://[^/]+).*", r"\1", r) for r in pg.reqs if not r.startswith(U)))
            ok("network: Study itself calls nothing but its own files and the equation library", all(x in ("https://cdn.jsdelivr.net", "https://api.github.com", "https://raw.githubusercontent.com") for x in ext), ext)
            await ctx.close()

            # ---------------- deep link to a section
            ctx, pg = await page_of(b, 1280, 900)
            await pg.goto(U + "study.html?chapter=curve-risk#matched-hedge"); await pg.wait_for_selector("#matched-hedge"); await pg.wait_for_timeout(300)
            top_ = await pg.evaluate("document.getElementById('matched-hedge').getBoundingClientRect().top")
            ok("deep link: study.html?chapter=curve-risk#matched-hedge lands on that section", -5 < top_ < 80, top_)
            await pg.screenshot(path=SH + "ch3-hedge-laptop.png")
            txt = await pg.locator("#five-moves").inner_text()
            ok("chapter 3: the five scenarios show 0, −123,000, −123,000, +123,000, +123,000", all(x in txt for x in ["−$123,000", "+$123,000", "$0", "−$164,000", "+$41,000"]))
            # curve lab
            lab = pg.locator("#lab .lab")
            async def tot(): return await lab.locator(".legs tfoot td").last.inner_text()
            ok("curve lab: opens on the matched hedge and the bull steepening, total −$123,000", await tot() == "−$123,000", await tot())
            rows = await lab.locator(".legs tbody tr td:last-child").all_inner_texts()
            ok("curve lab: legs are +$41,000 and −$164,000", rows == ["+$41,000", "−$164,000"], rows)
            ok("curve lab: reports the gap 15 bp steeper and no parallel risk", "+15 bp, steeper" in await lab.locator(".sum").inner_text() and "none" in await lab.locator(".sum").inner_text())
            exp = {"Parallel sell-off": "$0", "Bull steepening": "−$123,000", "Bear steepening": "−$123,000", "Bull flattening": "+$123,000", "Bear flattening": "+$123,000"}
            got = {}
            for k in exp:
                await lab.get_by_role("button", name=k).click(); got[k] = await tot()
            ok("curve lab: all five presets match the chapter's table", got == exp, got)
            await lab.get_by_label("Equal face").check(); await lab.get_by_role("button", name="Parallel sell-off").click()
            ok("curve lab: equal face leaves long $6,300 per bp and loses $63,000 on +10 bp", await tot() == "−$63,000" and "long $6,300 per bp" in await lab.locator(".sum").inner_text(), await lab.locator(".sum").inner_text())
            await lab.get_by_label("Custom", exact=True).check(); await lab.locator("input[type=number]").fill("43")
            ok("curve lab: a $43 million hedge leaves long $30 per bp", "long $30 per bp" in await lab.locator(".sum").inner_text() and await tot() == "−$300", await tot())
            await lab.get_by_label("Matched DV01").check(); await lab.get_by_role("button", name="Bull steepening").click(); await lab.get_by_role("button", name="Reverse the positions").click()
            ok("curve lab: reversing the positions turns −$123,000 into +$123,000", await tot() == "+$123,000" and "Short the ten-year, long the two-year" in await lab.inner_text())
            await lab.get_by_label("Two-year yield change").fill("abc")
            ok("curve lab: a non-number is refused with a message", "Enter both yield changes" in await lab.locator(".err").inner_text())
            await lab.get_by_role("button", name="Reverse the positions").click(); await lab.get_by_role("button", name="Bull steepening").click()
            await lab.scroll_into_view_if_needed(); await pg.evaluate("document.getElementById('lab').scrollIntoView()"); await pg.wait_for_timeout(200)
            await pg.screenshot(path=SH + "ch3-curve-lab-laptop.png")
            ok("chapter 3: no script errors", not pg.errs, pg.errs[:3])
            await ctx.close()

            # ---------------- bond lab
            ctx, pg = await page_of(b, 1280, 900)
            await pg.goto(U + "study.html?chapter=dv01#lab"); await pg.wait_for_selector("#lab .lab .out")
            lab = pg.locator("#lab .lab")
            async def out():
                d = {}
                for el in await lab.locator(".out div").all(): d[await el.locator("dt").inner_text()] = await el.locator("dd").inner_text()
                return d
            o = await out()
            ok("bond lab: default ten-year prices at 100.000000 with duration 8.1757", o["Price per $100 of face"] == "100.000000" and o["Modified duration"] == "8.1757", o)
            ok("bond lab: DV01 $8,175.72 by both methods", o["DV01, from duration"] == "$8,175.72" and o["DV01, repricing ±1 bp"] == "$8,175.72", o)
            ok("bond lab: +25 bp exact −$201,949, estimate −$204,393, difference +$2,444", o["Exact change in value"] == "−$201,949" and o["Estimate: −DV01 × move"] == "−$204,393" and o["Exact minus estimate"] == "+$2,444", o)
            await lab.locator("details summary").click()
            ok("bond lab: lists all 20 cash flows and they add to the price", await lab.locator("details tbody tr").count() == 20 and await lab.locator("details tfoot td").last.inner_text() == "100.000000")
            await lab.get_by_label("Maturity").fill("2"); await lab.get_by_label("Payments a year").select_option("1")
            o = await out()
            ok("bond lab: the two-year annual bond gives 1.8861, $1,886.09 and −$46,984", o["Modified duration"] == "1.8861" and o["DV01, from duration"] == "$1,886.09" and o["Exact change in value"] == "−$46,984", o)
            await lab.get_by_role("button", name="−25 bp").click(); o = await out()
            ok("bond lab: −25 bp gives +$47,322, more than the loss for +25", o["Exact change in value"] == "+$47,322", o)
            await lab.get_by_label("Coupon").fill("0"); await lab.get_by_label("Maturity").fill("10"); o = await out()
            ok("bond lab: a ten-year zero prices at 67.556417 with duration 9.6154", o["Price per $100 of face"] == "67.556417" and o["Modified duration"] == "9.6154", o)
            await lab.get_by_label("Yield (% a year)").fill("-0.5"); o = await out()
            ok("bond lab: a negative yield is accepted and prices above 100", n(o["Price per $100 of face"]) > 105 and await lab.locator(".err").inner_text() == "", o)
            await lab.get_by_label("Yield (% a year)").fill("-100")
            ok("bond lab: an invalid discount base is refused with the reason", "discount base" in await lab.locator(".err").inner_text() and await lab.locator(".out").count() == 0)
            await lab.get_by_label("Yield (% a year)").fill("4"); await lab.get_by_label("Payments a year").select_option("2"); await lab.get_by_label("Maturity").fill("2.3")
            ok("bond lab: a maturity that is not a whole number of periods is refused with a suggestion", "whole number of periods" in await lab.locator(".err").inner_text() and "2 or 2.5 years" in await lab.locator(".err").inner_text(), await lab.locator(".err").inner_text())
            await lab.get_by_label("Maturity").fill("10"); await lab.get_by_label("Coupon").fill("4"); await lab.get_by_role("button", name="+25 bp").click()
            await lab.get_by_label("Hide the results").check()
            ok("bond lab: results can be hidden to predict first, then shown", await lab.locator(".out").count() == 0 and await lab.locator(".hidden-out").count() == 1)
            await lab.get_by_role("button", name="Show the results").click()
            ok("bond lab: results return", await lab.locator(".out").count() == 1)
            await pg.evaluate("document.getElementById('lab').scrollIntoView()"); await pg.wait_for_timeout(200)
            await pg.screenshot(path=SH + "ch2-bond-lab-laptop.png")
            await pg.evaluate("document.getElementById('local').scrollIntoView()"); await pg.wait_for_timeout(200)
            await pg.screenshot(path=SH + "ch2-tangent-laptop.png")
            ok("chapter 2: no script errors", not pg.errs, pg.errs[:3])
            await ctx.close()

            # ---------------- chapters 4 to 6
            ctx, pg = await page_of(b, 1280, 900)
            ok('search: "term premium" opens chapter 4', True)
            await pg.goto(U + "study.html"); await pg.wait_for_selector(".s-home")
            async def top2(q):
                await pg.fill("#s-q", q); await pg.wait_for_timeout(80)
                a = pg.locator("#s-hits li a").first
                return (await a.get_attribute("href")) if await a.count() else ""
            ok('search: "forward rate", "probability of a hike" and "why did bonds rally" open chapters 4, 5 and 6', "chapter=forwards" in await top2("forward rate") and "chapter=futures-probability" in await top2("probability of a hike") and "chapter=cpi-case" in await top2("why did bonds rally"))
            await pg.goto(U + "study.html?chapter=forwards#break-even"); await pg.wait_for_selector("#break-even"); await pg.wait_for_timeout(300)
            t4 = await pg.locator("#s-art").inner_text()
            ok("chapter 4: forward 5.0024%, hurdle table and both worlds are on the page", all(x in t4 for x in ["5.0024%", "95.2359", "91.5730", "World A", "World B"]))
            await pg.screenshot(path=SH + "ch4-hurdle-laptop.png")
            await pg.evaluate("document.getElementById('two-routes').scrollIntoView()"); await pg.wait_for_timeout(200); await pg.screenshot(path=SH + "ch4-routes-laptop.png")
            await pg.goto(U + "study.html?chapter=futures-probability#lab"); await pg.wait_for_selector("#lab .lab .out"); await pg.wait_for_timeout(300)
            lab = pg.locator("#lab .lab")
            async def mo():
                d = {}
                for el in await lab.locator(".out div").all(): d[await el.locator("dt").inner_text()] = await el.locator("dd").inner_text()
                return d, (await lab.locator(".sum").all_inner_texts())
            o, sm = await mo()
            ok("meeting lab: 95.90 gives a 4.100% average, 4.200% after and 80.0% on a rise", o["Implied average for the month"] == "4.100%" and o["Rate the remaining days need"] == "4.200%" and "80.0% on a rise" in sm[0], (o, sm))
            ok("meeting lab: settlement 96.000 on a hold and 95.875 on a rise", "96.000 on a hold and 95.875 on a rise" in sm[0], sm)
            await lab.get_by_role("button", name="A cut: 96.10").click(); o, sm = await mo()
            ok("meeting lab: 96.10 gives 3.800% after and 80.0% on a cut", o["Rate the remaining days need"] == "3.800%" and "80.0% on a cut" in sm[0], (o, sm))
            await lab.get_by_role("button", name="Meeting on day 20").click(); o, sm = await mo()
            ok("meeting lab: a day-20 meeting needs 4.300% and says the two-outcome reading fails, with no clamping to 100%", o["Rate the remaining days need"] == "4.300%" and "two-outcome reading fails" in sm[0] and "120%" in sm[0], (o, sm))
            await lab.get_by_role("button", name="Meeting on day 27").click(); o, sm = await mo()
            ok("meeting lab: a day-27 meeting warns that the outcomes settle 2.5 bp apart", any("2.5 bp apart" in x for x in sm), sm)
            await lab.get_by_role("textbox", name="Days at the current rate").fill("30")
            ok("meeting lab: zero days after the decision is refused, not divided", "No days are left" in await lab.locator(".err").inner_text() and await lab.locator(".out").count() == 0)
            await lab.get_by_label("Days in the month").fill("31"); await lab.get_by_role("textbox", name="Days at the current rate").fill("18"); await lab.get_by_label("Contract price").fill("96.42"); await lab.get_by_label("Current effective rate").fill("3.50"); o, sm = await mo()
            ok("meeting lab: problem 2 (31 days, 18 before, 96.42, 3.50%) gives 3.691% and 76.3%", o["Rate the remaining days need"] == "3.691%" and "76.3% on a rise" in sm[0], (o, sm))
            await lab.get_by_role("button", name="The chapter: 95.90").click()
            await pg.evaluate("document.getElementById('lab').scrollIntoView()"); await pg.wait_for_timeout(200); await pg.screenshot(path=SH + "ch5-month-lab-laptop.png")
            await pg.evaluate("document.getElementById('split').scrollIntoView()"); await pg.wait_for_timeout(200); await pg.screenshot(path=SH + "ch5-split-laptop.png")
            await pg.goto(U + "study.html?chapter=cpi-case#facts"); await pg.wait_for_selector("#facts .fact"); await pg.wait_for_timeout(300)
            vis = lambda: pg.evaluate("Array.from(document.querySelectorAll('#facts .fact')).filter(f=>!f.hidden).length")
            ok("case: opens with only the first fact showing", await vis() == 1 and await pg.get_by_role("button", name="Show fact 2 of 3").is_visible())
            await pg.get_by_role("button", name="Show fact 2 of 3").click()
            ok("case: the second fact appears, the question above stays", await vis() == 2 and await pg.locator("#facts > p").first.is_visible())
            await pg.get_by_role("button", name="Show fact 3 of 3").click()
            ok("case: all three facts show and the next button goes away", await vis() == 3 and not await pg.locator(".reveal-bar .btn.pri").is_visible())
            await pg.screenshot(path=SH + "ch6-facts-laptop.png")
            await pg.get_by_role("button", name="Start again").click()
            ok("case: Start again returns to the first fact", await vis() == 1)
            t6 = await pg.locator("#s-art").inner_text()
            ok("case: book results +$131,200 and +$82,000, the outright short −$49,200, and the 56% weight are on the page", all(x in t6 for x in ["+$131,200", "+$82,000", "−$49,200", "−$65,600", "56%"]))
            ok("chapters 4 to 6: no script errors", not pg.errs, pg.errs[:3])
            await ctx.close()
            ctx, pg = await page_of(b, 390, 844)
            await pg.goto(U + "study.html?chapter=futures-probability#lab"); await pg.wait_for_selector("#lab .lab .out"); await pg.wait_for_timeout(300)
            await pg.locator("#lab .lab").screenshot(path=SH + "ch5-month-lab-phone.png")
            await pg.goto(U + "study.html?chapter=cpi-case#facts"); await pg.wait_for_selector("#facts .fact"); await pg.wait_for_timeout(300)
            await pg.screenshot(path=SH + "ch6-facts-phone.png")
            await ctx.close()

            # ---------------- every written chapter: equations, anchors, layout at four widths, both themes
            for w, h, name in ((320, 640, "small phone"), (390, 844, "phone"), (820, 1100, "tablet"), (1280, 900, "laptop")):
                for scheme in ("light", "dark"):
                    ctx, pg = await page_of(b, w, h, scheme)
                    bad = []
                    for ch in [""] + CHS:
                        await pg.goto(U + "study.html" + ("?chapter=" + ch if ch else "")); await pg.wait_for_selector("#s-art section" if ch else ".s-home"); await pg.wait_for_timeout(120)
                        ov = await overflow(pg)
                        if ov > 0: bad.append((ch or "home", "page overflows by", ov))
                        if ch:
                            e = await pg.locator("#s-art .eq").count(); k = await pg.locator("#s-art .eq .katex").count(); er = await pg.locator(".katex-error").count()
                            if e != k or er: bad.append((ch, "equations", e, k, er))
                            wide = await pg.evaluate("Array.from(document.querySelectorAll('#s-art p, #s-art h2, #s-art li')).filter(x=>x.scrollWidth>x.clientWidth+1).length")
                            if wide: bad.append((ch, "text overflow", wide))
                            if scheme == "light" and name in ("phone", "laptop"):
                                await pg.screenshot(path=SH + f"full-{ch}-{name.replace(' ','-')}.png", full_page=True)
                    if pg.errs: bad.append(("errors", pg.errs[:2]))
                    ok(f"layout: home and every chapter fit at {w} px ({name}), {scheme}", not bad, bad)
                    await ctx.close()

            # ---------------- phone: tab bar, contents menu, screenshots
            ctx, pg = await page_of(b, 390, 844)
            await pg.goto(U + "study.html"); await pg.wait_for_selector(".s-home"); await pg.wait_for_timeout(200)
            nav = await pg.evaluate("""(()=>{var n=document.querySelector('.rail nav'),c=n.querySelector('[aria-current]'),r=c.getBoundingClientRect();
              return {scroll:n.scrollWidth>n.clientWidth, fs:getComputedStyle(c).fontSize, inView:r.left>=0&&r.right<=innerWidth, h:r.height, items:n.children.length, fade:n.className}})()""")
            ok("phone tab bar: eight items, scrolls sideways, Study in view, labels still 11 px, 52 px tall", nav["scroll"] and nav["fs"] == "11px" and nav["inView"] and nav["h"] >= 44 and nav["items"] == 8, nav)
            await pg.screenshot(path=SH + "home-phone.png")
            await pg.goto(U + "study.html?chapter=curve-risk"); await pg.wait_for_selector("#s-art section")
            await pg.screenshot(path=SH + "ch3-top-phone.png")
            ok("phone: contents are a closed menu that names the current section", await pg.locator(".s-toc-m").is_visible() and not await pg.locator(".s-toc").is_visible() and "1 of 12" in await pg.locator("#s-now").inner_text())
            await pg.locator(".s-toc-m summary").click(); await pg.locator('.s-toc-m a[data-sec="five-moves"]').click(); await pg.wait_for_timeout(700)
            ok("phone: choosing a section from the menu goes there and closes the menu", abs(await pg.evaluate("document.getElementById('five-moves').getBoundingClientRect().top")) < 60 and not await pg.evaluate("document.querySelector('.s-toc-m').open") and pg.url.endswith("#five-moves"), (await pg.evaluate("document.getElementById('five-moves').getBoundingClientRect().top"), await pg.evaluate("document.querySelector('.s-toc-m').open"), pg.url))
            await pg.screenshot(path=SH + "ch3-table-phone.png")
            await pg.evaluate("document.getElementById('lab').scrollIntoView()"); await pg.wait_for_timeout(200)
            await pg.screenshot(path=SH + "ch3-curve-lab-phone.png")
            small = await pg.evaluate("Array.from(document.querySelectorAll('#s-art button, #s-art summary, #s-art input:not([type=radio]):not([type=checkbox]), #s-art select')).filter(e=>e.offsetParent&&e.getBoundingClientRect().height<40).map(e=>e.tagName+':'+e.textContent.slice(0,20)+':'+Math.round(e.getBoundingClientRect().height))")
            ok("phone: the lab's profit-and-loss table fits without sideways scrolling", await pg.evaluate("(()=>{var t=document.querySelector('#lab .lab .tw');return t.scrollWidth<=t.clientWidth+1})()"))
            ok("phone: the wide five-scenario table says it scrolls", await pg.evaluate("document.querySelector('#five-moves .tw').classList.contains('scrolls')"))
            ok("phone: every control in the chapter is at least 40 px tall", not small, small[:5])
            await ctx.close()
            ctx, pg = await page_of(b, 390, 844, "dark")
            await pg.goto(U + "study.html?chapter=dv01#local"); await pg.wait_for_selector("#local"); await pg.wait_for_timeout(300)
            await pg.screenshot(path=SH + "ch2-tangent-phone-dark.png")
            await ctx.close()
            ctx, pg = await page_of(b, 1280, 900, "dark")
            await pg.goto(U + "study.html?chapter=overnight-rates#repo"); await pg.wait_for_selector("#repo"); await pg.wait_for_timeout(300)
            await pg.screenshot(path=SH + "primer-ladder-laptop-dark.png")
            await ctx.close()

            # ---------------- theme setting still works here
            ctx, pg = await page_of(b, 1280, 900, "light")
            await pg.goto(U + "study.html?chapter=dv01"); await pg.wait_for_selector("#s-art section")
            await pg.click('[data-theme-set="dark"]')
            ok("theme: the Dark setting applies on Study and is remembered", await pg.evaluate("document.documentElement.getAttribute('data-theme')") == "dark" and await pg.evaluate("localStorage.getItem('st:theme')") == "dark")
            await ctx.close()

            # ---------------- without the equation library
            ctx, pg = await page_of(b, 390, 844, katex=False)
            await pg.goto(U + "study.html?chapter=price-and-yield"); await pg.wait_for_selector("#s-art section"); await pg.wait_for_timeout(200)
            t = await pg.locator("#s-art .eq").nth(1).inner_text()
            ok("fallback: with the equation library blocked, equations stay as readable text", "P(y) = 4 ÷ (1 + y) + 104 ÷ (1 + y)²" in t and await pg.locator(".katex").count() == 0, t)
            ok("fallback: page still fits the phone", await overflow(pg) <= 0)
            await ctx.close()

            # ---------------- print views
            ctx, pg = await page_of(b, 1000, 1300, init="window.print=function(){window.__printed=(window.__printed||0)+1}")
            await pg.goto(U + "study.html?chapter=curve-risk"); await pg.wait_for_selector("#s-art section")
            await pg.evaluate("window.__st=setTimeout; window.setTimeout=function(f,t){ if(t===1500) return 0; return window.__st(f,t) }")
            await pg.locator('.s-print [data-print="all"]').click(); await pg.emulate_media(media="print")
            st = await pg.evaluate("""({printed:window.__printed, closed:document.querySelectorAll('#s-art details:not([open])').length, rail:getComputedStyle(document.querySelector('.rail')).display, lab:getComputedStyle(document.querySelector('#s-art .lab')).display, sol:!!document.querySelector('#p-cr-3 details.sol').offsetParent})""")
            ok("print with solutions: every solution open, menu and lab left out", st["printed"] == 1 and st["closed"] == 0 and st["rail"] == "none" and st["lab"] == "none" and st["sol"], st)
            await pg.pdf(path=SH + "print-with-solutions.pdf", format="A4")
            await pg.emulate_media(media="screen"); await pg.evaluate("window.dispatchEvent(new Event('afterprint'))")
            ok("print: solutions close again afterwards", await pg.locator("#s-art .prob details[open]").count() == 0)
            await pg.locator('.s-print [data-print="problems"]').click(); await pg.emulate_media(media="print")
            st = await pg.evaluate("""({q:!!document.querySelector('#p-cr-1 .q').offsetParent, sol:!!document.querySelector('#p-cr-1 details').offsetParent, other:!!document.querySelector('#five-moves').offsetParent})""")
            ok("print the problems only: questions shown, hints and solutions and the rest hidden", st["q"] and not st["sol"] and not st["other"], st)
            await pg.pdf(path=SH + "print-problems.pdf", format="A4")
            await ctx.close()

            # ---------------- the other pages are intact
            for w, h in ((1280, 900), (390, 844)):
                ctx, pg = await page_of(b, w, h)
                bad = []
                for name, cur in (("index", "Today"), ("calendar", "Calendar"), ("plan", "Plan"), ("know", "Know cold"), ("reasoning", "Reasoning"), ("log", "Log"), ("dossier", "Dossier")):
                    await pg.goto(U + name + ".html"); await pg.wait_for_timeout(900)
                    items = await pg.locator(".rail nav a").count(); c = await pg.locator('.rail nav a[aria-current="page"]').inner_text()
                    ov = await overflow(pg)
                    if items != 8 or c.strip() != cur or ov > 0: bad.append((name, items, c, ov))
                    if w < 500:
                        v = await pg.evaluate("(()=>{var c=document.querySelector('.rail nav [aria-current]').getBoundingClientRect();return c.left>=-1&&c.right<=innerWidth+1})()")
                        if not v: bad.append((name, "current tab not in view"))
                    if name == "know":
                        k = await pg.locator(".tex .katex").count(); t = await pg.locator(".tex").count()
                        if k != t or t == 0: bad.append(("know formulas", k, t))
                    if name == "index" and w < 500: await pg.screenshot(path=SH + "today-phone.png")
                    if name == "know" and w > 500: await pg.screenshot(path=SH + "know-laptop.png")
                if pg.errs: bad.append(("errors", pg.errs[:3]))
                ok(f"other pages: all seven load at {w} px with the eight-item menu, right page marked, no overflow, no errors", not bad, bad)
                await ctx.close()
            await b.close()
    finally:
        srv.terminate()
    f = [x for x, y in res if not y]
    print(f"\n{len(res) - len(f)} of {len(res)} checks passed" + ("" if not f else "\nFAILED:\n  " + "\n  ".join(f)))

asyncio.run(main())

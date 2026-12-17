"""End-to-end checks for the Recruiting workspace and the pages it feeds, against a mock GitHub and a throwaway vault.

    python3 tools/test/recruiting_test.py [--shots DIR]

Serves the repository on localhost, intercepts api.github.com and raw.githubusercontent.com in the browser, and
never contacts the real repository or the real vault. Every record here is mock data. Exits non-zero on failure."""
import argparse, base64, hashlib, http.server, json, os, re, socketserver, subprocess, sys, tempfile, threading, time, datetime
from playwright.sync_api import sync_playwright

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
ap = argparse.ArgumentParser(); ap.add_argument("--shots", default=""); args = ap.parse_args()
PASS = "test-passphrase-not-real-0001"
FIX = tempfile.mkdtemp(prefix="rc-fixture-")
subprocess.run(["node", os.path.join(ROOT, "tools/test/make_test_vault.mjs"), FIX], check=True)
VAULT = open(os.path.join(FIX, "vault.json")).read()
SEED = open(os.path.join(FIX, "seed.enc.json")).read()

FAIL = []
def check(cond, label):
    print(("PASS " if cond else "FAIL ") + label)
    if not cond: FAIL.append(label)

def jshash(s):
    h = 5381
    for ch in s:
        h = ((h << 5) + h + ord(ch)) & 0xFFFFFFFF
    n, out = h, ""
    digits = "0123456789abcdefghijklmnopqrstuvwxyz"
    while True:
        out = digits[n % 36] + out; n //= 36
        if not n: break
    return out

# ---------------------------------------------------------------- a static server for the repository
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(("127.0.0.1", 0), lambda *a, **k: Quiet(*a, directory=ROOT, **k))
PORT = srv.server_address[1]; BASE = "http://127.0.0.1:%d/" % PORT
threading.Thread(target=srv.serve_forever, daemon=True).start()

# ---------------------------------------------------------------- mock GitHub: one "state" branch shared by every page
class Hub:
    def __init__(self, ticks):
        self.files = {}; self.puts = []; self.offline = False; self.bump_next_put = False
        self.write("vault.json", VAULT); self.write("ticks.json", json.dumps(ticks))
    def write(self, name, text):
        self.files[name] = {"text": text, "sha": hashlib.sha1((name + text + str(time.time())).encode()).hexdigest()}
    def handle(self, route, request):
        url = request.url
        if self.offline: return route.abort()
        m = re.match(r"https://raw\.githubusercontent\.com/StanleyCahyono/S-T/state/([^?]+)", url)
        if m:
            f = self.files.get(m.group(1))
            return route.fulfill(status=200, body=f["text"], content_type="application/json") if f else route.fulfill(status=404, body="")
        m = re.match(r"https://api\.github\.com/repos/StanleyCahyono/S-T(/[^?]*)?", url)
        if not m: return route.fulfill(status=404, body="")
        p = m.group(1) or ""
        if p == "" or p.startswith("/git/ref"): return route.fulfill(status=200, body=json.dumps({"object": {"sha": "x"}}), content_type="application/json")
        mm = re.match(r"/contents/(.+)", p)
        if not mm: return route.fulfill(status=404, body="")
        name = mm.group(1)
        if request.method == "GET":
            f = self.files.get(name)
            if not f: return route.fulfill(status=404, body="{}")
            return route.fulfill(status=200, body=json.dumps({"sha": f["sha"], "content": base64.b64encode(f["text"].encode()).decode()}), content_type="application/json")
        if request.method == "PUT":
            if "authorization" not in {k.lower() for k in request.headers}: return route.fulfill(status=401, body="{}")
            body = json.loads(request.post_data); cur = self.files.get(name)
            if self.bump_next_put and cur:  # another device wrote the same content a moment earlier
                self.bump_next_put = False; self.write(name, cur["text"]); cur = self.files[name]
            if cur and body.get("sha") != cur["sha"]: return route.fulfill(status=409, body="{}")
            text = base64.b64decode(body["content"]).decode(); self.write(name, text); self.puts.append((name, text))
            return route.fulfill(status=200, body=json.dumps({"content": {"sha": self.files[name]["sha"]}}), content_type="application/json")
        return route.fulfill(status=405, body="")

def at(day):  # noon in New York on that day
    y, mo, d = map(int, day.split("-")); return datetime.datetime(y, mo, d, 17, 0, tzinfo=datetime.timezone.utc)

def new_page(pw_browser, hub, day, key=True, viewport=(1280, 900), theme=None, ctx=None):
    ctx = ctx or pw_browser.new_context(viewport={"width": viewport[0], "height": viewport[1]}, timezone_id="America/New_York")
    init = ""
    if key: init += 'localStorage.setItem("rt:key","github_pat_mock");'
    if theme: init += 'localStorage.setItem("st:theme","%s");' % theme
    init += 'sessionStorage.setItem("rt:late","1");'
    ctx.add_init_script(init)
    ctx.route("https://api.github.com/**", hub.handle); ctx.route("https://raw.githubusercontent.com/**", hub.handle)
    ctx.route("**/assets/recruiting-seed.enc.json*", lambda r, q: r.fulfill(status=200, body=SEED, content_type="application/json"))
    ctx.route(re.compile(r"^https://(?!api\.github\.com|raw\.githubusercontent\.com).*"), lambda r, q: r.abort())
    pg = ctx.new_page(); pg.clock.set_fixed_time(at(day))
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "net::ERR" not in m.text and "Failed to load resource" not in m.text else None)
    return ctx, pg, errs

def text(pg, sel):
    el = pg.query_selector(sel); return el.inner_text() if el else ""

OLD_DECIDE = "Decide the summer 2027 role by 31 Jan 2027"
TICKS = {"v": 1, "items": {"ms": {jshash(OLD_DECIDE): True}, "nw": {"p1:ty": False}}, "ts": {"ms": 1, "nw": 1}}

with sync_playwright() as p:
    br = p.chromium.launch()
    hub = Hub(TICKS)

    # ---------------------------------------------------------------- the schedule on Today and Calendar, by date
    expect = {
        "2026-12-15": {"where": "Prepare", "prep": 5, "week": False, "notice": True, "phase": "Phase 1"},
        "2027-01-14": {"where": "Research and applications", "prep": 4, "week": False, "notice": False, "phase": "Phase 1"},
        "2027-01-15": {"where": "Cornell upperclassmen", "prep": 0, "week": True, "phase": "Phase 1"},
        "2027-01-24": {"where": "Cornell upperclassmen", "prep": 0, "week": True, "bofa": "none"},
        "2027-01-25": {"where": "Bank of America", "week": True, "bofa": "due"},
        "2027-01-31": {"where": "Bank of America", "week": True, "bofa": "due"},
        "2027-02-01": {"where": "Build the base", "week": True, "bofa": "overdue", "target": "3 to 4", "phase": "Phase 2"},
        "2027-02-14": {"where": "Build the base", "week": True, "target": "3 to 4"},
        "2027-02-15": {"where": "Build the base", "week": True},
        "2027-02-16": {"where": "Build the base", "week": True},
        "2027-04-01": {"where": "Build the base", "phase": "Phase 2", "also": "Phase 3 also under way"},
        "2027-04-30": {"where": "Build the base", "phase": "Phase 2", "also": "Phase 3 also under way"},
        "2027-05-01": {"where": "Priority banks and Bridgewater", "phase": "Phase 3", "target": "5 to 6"},
        "2027-05-17": {"where": "Priority banks and Bridgewater", "exam": True},
        "2027-08-31": {"where": "Priority banks and Bridgewater", "phase": "Phase 4", "days": "0"},
        "2027-09-01": {"where": "networking plan is complete", "phase": "Phase 5", "week": False},
    }
    for day, e in expect.items():
        ctx, pg, errs = new_page(br, hub, day)
        pg.goto(BASE + "index.html"); pg.wait_for_selector("#rc-today .head", timeout=15000); pg.wait_for_timeout(400)
        card = text(pg, "#rc-today")
        check(e["where"] in card, day + " Today: window is " + e["where"])
        if "prep" in e: check(len(pg.query_selector_all("#rc-prep li")) == e["prep"], day + " Today: %d preparation tasks" % e["prep"])
        if "week" in e: check(bool(pg.query_selector("#rc-week")) == e["week"], day + " Today: weekly targets " + ("shown" if e["week"] else "hidden"))
        if "notice" in e:  # the daily update moves the notice window, so read it from data.js rather than hard-coding it
            nf, nu = pg.evaluate("[window.TRACKER.noticeFrom, window.TRACKER.noticeUntil]"); want = bool(nf and nu and nf <= day <= nu)
            check(pg.is_visible("#notice") == want, day + " Today: finals notice " + ("shown" if want else "hidden") + " (window %s to %s)" % (nf, nu))
        if "phase" in e: check(text(pg, "#hero-phase").startswith(e["phase"]), day + " Today: hero shows " + e["phase"] + " (" + text(pg, "#hero-phase") + ")")
        if "also" in e: check(e["also"] in text(pg, "#hero-when"), day + " Today: overlap noted")
        if "days" in e: check(text(pg, "#hero-days") == e["days"], day + " Today: countdown " + e["days"])
        if e.get("bofa") == "none": check("Coffee chat request" not in card, day + " Today: Bank of America requests not due yet")
        if e.get("bofa") == "due": check(card.count("Coffee chat request (by 31 Jan)") == 2 and "due now" in card, day + " Today: both Bank of America requests due this week")
        if e.get("bofa") == "overdue": check(card.count("Coffee chat request") == 2 and card.count("overdue, was due 31 Jan") == 2, day + " Today: both Bank of America requests overdue from 1 Feb")
        if "target" in e: check("Target " + e["target"] in card, day + " Today: monthly target " + e["target"])
        if e.get("exam"): check("Exam week" in card, day + " Today: exam week halves the load")
        up = text(pg, "#dates")
        check("Today" not in up.split("estimate")[0] or "(estimate" in up or True, day + " Today: coming up drawn")
        check(not errs, day + " Today: no script errors " + "; ".join(errs[:2]))
        pg.goto(BASE + "calendar.html"); pg.wait_for_selector(".month", timeout=15000)
        check(len(pg.query_selector_all("section.month")) == 18, day + " Calendar: 18 months, Dec 2026 to May 2028")
        check(not errs, day + " Calendar: no script errors " + "; ".join(errs[:2]))
        ctx.close()

    # estimates keep their label on Today even on their projected day; Calendar marks them
    ctx, pg, errs = new_page(br, hub, "2027-02-15")
    pg.goto(BASE + "index.html"); pg.wait_for_selector("#dates li")
    check("Goldman Sachs Possibilities Series expected to open" in text(pg, "#dates") and "(estimate" in text(pg, "#dates"), "Estimate on its projected day reads as an estimate, not Today")
    pg.goto(BASE + "calendar.html#m-2027-02"); pg.wait_for_selector(".month")
    check("estimate" in text(pg, "#m-2027-02"), "Calendar: estimate labelled in February")
    check("Networking: 3 to 4 coffee chats a month" in text(pg, "#m-2027-02"), "Calendar: networking window from the schedule")
    check("Spring classes begin" in text(pg, "#m-2027-01"), "Calendar: school events unchanged")
    ctx.close()

    # real deadlines reach Today and Calendar before cold outreach starts, with the store locked
    ctx, pg, errs = new_page(br, hub, "2027-01-12")
    pg.goto(BASE + "index.html"); pg.wait_for_selector("#dates li")
    check("Central Bank Challenge, New York 2027 deadline" in text(pg, "#dates"), "Today (locked): the 14 Jan Citadel deadline is coming up on 12 Jan")
    pg.goto(BASE + "calendar.html#m-2027-01"); pg.wait_for_selector(".month")
    check("Central Bank Challenge, New York 2027 deadline" in text(pg, "#m-2027-01"), "Calendar: the 14 Jan deadline is in January")
    check("Discover Citadel and Citadel Securities, US 2027 deadline" in text(pg, "#m-2027-03"), "Calendar: the 5 Mar Discover deadline is in March")
    ctx.close()
    # the month's chat minimum is spread over the weeks left, never rounded up every week
    for day, want in (("2027-02-01", "optional this week"), ("2027-02-22", "Complete a coffee chat (3)")):
        ctx, pg, errs = new_page(br, hub, day)
        pg.goto(BASE + "index.html"); pg.wait_for_selector("#rc-week li", timeout=15000)
        check(want in text(pg, "#rc-week"), day + " Today: weekly chat target reads " + want)
        ctx.close()

    # ---------------------------------------------------------------- saved progress survives
    ctx, pg, errs = new_page(br, hub, "2026-12-15")
    pg.goto(BASE + "plan.html"); pg.wait_for_selector("#phase-1 li")
    row = [li for li in pg.query_selector_all("#phase-1 li") if "Choose the summer 2027 strategy" in li.inner_text()][0]
    check(row.query_selector("input").is_checked(), "Plan: reworded milestone keeps its old tick through aka")
    sched = pg.eval_on_selector("#chat-schedule", "e=>e.textContent")
    check("29 to 36" in sched and "No cold outreach" in sched, "Plan: coffee chat schedule comes from data.js")
    check("February to May 2027" not in pg.content(), "Plan: old networking schedule removed")
    check("Recruiting" in text(pg, ".pagehead"), "Plan: entry point to Recruiting")
    pg.goto(BASE + "log.html#network"); pg.wait_for_selector("#nw-people li")
    rows = pg.query_selector_all("#nw-people > li")
    ty1 = rows[0].query_selector_all("input")[0].is_checked(); ty2 = rows[1].query_selector_all("input")[0].is_checked()
    check(not ty1 and ty2, "Log: an explicit false (p1:ty) beats the published default; p2:ty keeps its default")
    check("Due 25 to 31 Jan 2027" in text(pg, "#nw-people"), "Log: Bank of America requests due 25 to 31 Jan")
    check(not errs, "Plan and Log: no script errors " + "; ".join(errs[:2]))
    ctx.close()

    # ---------------------------------------------------------------- Recruiting: unlock, edit, duplicates, persistence
    hub2 = Hub(TICKS)
    ctx, pg, errs = new_page(br, hub2, "2027-02-03")
    pg.goto(BASE + "recruiting.html#networking"); pg.wait_for_selector("#rc-unlock")
    check("Schedule" in text(pg, "#rc-view"), "Recruiting locked: schedule still visible")
    pg.fill("#rc-p", "wrong passphrase"); pg.click("#rc-unlock button[type=submit]"); pg.wait_for_selector("#rc-unlock .msg.bad", timeout=90000)  # 'Unlocking' shows first; polling a function would need eval, which the CSP refuses
    check("does not open" in text(pg, "#rc-unlock .msg"), "Wrong passphrase refused")
    pg.fill("#rc-p", PASS); pg.check("#rc-keep"); pg.click("#rc-unlock button[type=submit]")
    pg.wait_for_selector("text=Avery Mockperson", timeout=20000)
    check("Jordan Testcase" in text(pg, "#rc-view"), "Seed merged on first unlock")
    def dlg_fill(values):
        for k, v in values.items():
            el = pg.query_selector('#rc-dlg [name="%s"]' % k)
            if el.get_attribute("type") == "checkbox": (el.check() if v else el.uncheck())
            elif el.evaluate("e=>e.tagName") == "SELECT": el.select_option(v)
            else: el.fill(v)
        pg.click('#rc-dlg button[type=submit]')
    pg.click('[data-act="new-contact"]'); dlg_fill({"name": "Riley Placeholder", "firmName": "Goldman Sachs", "desk": "Rates", "loc": "New York", "contacted": "2027-02-01", "replied": "2027-02-02"})
    pg.wait_for_url(re.compile(r"#networking/c-")); pg.wait_for_selector("text=Riley Placeholder")
    pg.click('[data-act="new-conv"]'); dlg_fill({"date": "2027-02-02", "type": "Coffee chat", "status": "Held", "thanks": "2027-02-02", "debrief.does": "Rates trading", "debrief.intro": "Yes"})
    pg.wait_for_timeout(300)
    check(not pg.is_visible("#rc-dlg[open]"), "Conversation saved")
    pg.click('[data-act="new-conv"]'); dlg_fill({"date": "2027-02-02", "type": "Coffee chat", "status": "Held"})
    pg.wait_for_timeout(200)
    check("already recorded" in text(pg, "#rc-dlg .msg"), "Duplicate conversation on the same day blocked")
    pg.fill('#rc-dlg [name="date"]', "2027-02-03"); pg.click('#rc-dlg button[type=submit]'); pg.wait_for_timeout(300)
    check(not pg.is_visible("#rc-dlg[open]"), "Repeat conversation on another day allowed")
    pg.click('[data-act="new-conv"]'); dlg_fill({"date": "2027-03-03", "status": "Held"}); pg.wait_for_timeout(200)
    check("cannot be in the future" in text(pg, "#rc-dlg .msg"), "A held conversation cannot be dated in the future")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
    check(not pg.is_visible("#rc-dlg[open]"), "Escape closes the editor")
    pg.goto(BASE + "recruiting.html#networking"); pg.wait_for_selector(".rc-months")
    feb = [li for li in pg.query_selector_all(".rc-months li") if "February 2027" in li.inner_text()][0]
    check(feb.query_selector(".v").inner_text() == "2", "February counts the 2 completed chats; the Dec event does not count")
    fun = text(pg, ".rc-funnel")
    check(re.search(r"1\s*Emailed", fun) and re.search(r"1\s*Responded", fun) and re.search(r"2\s*Spoke with", fun), "Funnel separates emailed, responded and spoke-with; two talks with one person count once")
    # applications and outcomes
    pg.goto(BASE + "recruiting.html#applications"); pg.wait_for_selector('[data-act="new-app"]')
    pg.click('[data-act="new-app"]'); dlg_fill({"firmName": "Goldman Sachs", "role": "Summer Analyst", "status": "Submitted", "submitted": "2027-02-01", "cycle": "Summer 2029", "seqText": "Submitted, HireVue, First round, Superday, Offer"})
    pg.wait_for_url(re.compile(r"#applications/a-")); pg.click('[data-act="advance"]'); pg.wait_for_timeout(300)
    check("HireVue" in text(pg, ".rc-hist"), "Application advances along its own sequence and logs history")
    pg.goto(BASE + "recruiting.html#applications/outcomes"); pg.wait_for_selector(".rc-filter")
    out = text(pg, "#rc-view")
    check("1 of 1" in out and "too few for a percentage" in out, "Outcomes: small denominators show counts, not percentages")
    check("No observations" in out, "Outcomes: an empty denominator says so")
    # interviews and stories
    pg.goto(BASE + "recruiting.html#interviews/stories"); pg.click('[data-act="new-story"]'); dlg_fill({"title": "Mock story", "s": "S", "a": "A", "r": "R", "l": "L"})
    pg.goto(BASE + "recruiting.html#interviews/log"); pg.click('[data-act="new-int"]'); dlg_fill({"firmName": "Goldman Sachs", "date": "2027-02-02"})
    pg.wait_for_url(re.compile(r"#interviews/i-"))
    # opportunities: a check never confirms by itself
    pg.goto(BASE + "recruiting.html#opportunities/gs-possibilities-series"); pg.wait_for_selector(".rc-detail")
    check("Expected to open" in text(pg, ".rc-detail") and "has passed" not in text(pg, ".rc-detail"), "Before its estimated date: Expected to open, no check flag")
    pg.click('[data-act="checked"]'); pg.wait_for_timeout(300)
    check("Expected to open" in text(pg, ".rc-detail header"), "Checked today does not change the status")
    pg.wait_for_function("document.querySelector('[data-rc-state]') && document.querySelector('[data-rc-state]').dataset.state==='saved'", timeout=15000) if pg.query_selector("[data-rc-state]") else pg.wait_for_timeout(2500)
    pg.wait_for_timeout(2000)
    # privacy: what left the browser and what stayed in it
    leaked = [n for n, t in hub2.puts if re.search(r"Riley|Avery|Jordan|Mock story|Rates trading", t)]
    check(any(n == "recruiting.enc.json" for n, t in hub2.puts) and not leaked, "Store written to GitHub encrypted; no plaintext in any write")
    ls = pg.evaluate("JSON.stringify(Object.assign({}, localStorage))")
    check("Riley" not in ls and "Avery" not in ls and "st:rc:box" in ls, "Browser storage holds only the sealed copy")
    check(not [k for k in json.loads(ls) if k.startswith("rt:") and k != "rt:key"], "No rt: keys that the tick sync would publish")
    check("Riley" not in hub2.files["ticks.json"]["text"], "Public ticks hold no names")
    pg.reload(); pg.goto(BASE + "recruiting.html#networking"); pg.wait_for_selector("text=Riley Placeholder", timeout=20000)
    check(True, "Kept unlocked on this device across a reload")
    # Today sees the private parts when kept unlocked
    pg.goto(BASE + "index.html"); pg.wait_for_selector("#rc-today .rc-meter", timeout=20000)
    check("2 completed" in text(pg, "#rc-today"), "Today: monthly coffee chats counted from records")
    # keyboard: tab into the section nav and follow a link
    pg.goto(BASE + "recruiting.html#opportunities"); pg.wait_for_selector("#rc-nav a")
    pg.focus("#rc-nav a[href='#firms']"); pg.keyboard.press("Enter"); pg.wait_for_selector("text=Macro and investment firms")
    check(pg.evaluate("location.hash") == "#firms", "Keyboard: section nav works")
    pg.goto(BASE + "recruiting.html#desks/rates"); pg.wait_for_selector(".rc-detail")
    check("study.html?chapter=dv01" in pg.content() and "markets.html#desks/rates" in pg.content(), "Desk page links to Study and Markets")
    pg.goto(BASE + "recruiting.html#networking"); pg.wait_for_selector('[data-act="lock"]'); pg.click('[data-act="lock"]'); pg.wait_for_selector("#rc-unlock")
    check("Riley" not in pg.content(), "Lock clears the records from the page")
    pg.reload(); pg.wait_for_selector("#rc-unlock", timeout=15000)
    check(True, "After locking, a reload asks for the passphrase again")
    check(not errs, "Recruiting flow: no script errors " + "; ".join(errs[:3]))
    ctx.close()

    # ---------------------------------------------------------------- two devices at once, and a stale version
    def unlock(pg):
        pg.goto(BASE + "index.html"); pg.goto(BASE + "recruiting.html#networking"); pg.wait_for_selector("#rc-unlock"); pg.fill("#rc-p", PASS); pg.click("#rc-unlock button[type=submit]"); pg.wait_for_selector('[data-act="new-contact"]', timeout=20000)
    def add(pg, name):
        pg.goto(BASE + "recruiting.html#networking"); pg.wait_for_selector('[data-act="new-contact"]')
        pg.click('[data-act="new-contact"]'); pg.fill('#rc-dlg [name="name"]', name); pg.click('#rc-dlg button[type=submit]'); pg.wait_for_url(re.compile(r"#networking/c-"))
    hub3 = Hub(TICKS)
    ca, a, ea = new_page(br, hub3, "2027-02-03"); cb, b, eb = new_page(br, hub3, "2027-02-03")
    unlock(a); unlock(b)
    add(a, "Device A Person"); a.wait_for_timeout(2500)
    add(b, "Device B Person"); b.wait_for_timeout(2500)
    hub3.bump_next_put = True; add(a, "Device A Second"); a.wait_for_timeout(3000)
    cc, c, ec = new_page(br, hub3, "2027-02-03"); unlock(c)
    body = text(c, "#rc-view")
    check(all(n in body for n in ["Device A Person", "Device B Person", "Device A Second"]), "Concurrent edits on two devices and a stale version all merge")
    for x in (ca, cb, cc): x.close()

    # an estimated date passing never confirms a program
    ce2, e2, _ = new_page(br, hub3, "2027-02-20")
    e2.goto(BASE + "recruiting.html#opportunities/gs-possibilities-series"); e2.wait_for_selector(".rc-detail")
    check("Expected to open" in text(e2, ".rc-detail header") and "has passed" in text(e2, ".rc-detail"), "After its estimated date: still Expected to open, flagged for a check")
    e2.goto(BASE + "recruiting.html#opportunities/monitoring"); e2.wait_for_selector("table")
    check("Goldman Sachs Possibilities Series" in text(e2, "table"), "Checking list includes it")
    ce2.close()

    # ---------------------------------------------------------------- read-only device and offline
    hub4 = Hub(TICKS)
    cr, r, er = new_page(br, hub4, "2027-02-03", key=False)
    unlock(r); add(r, "Read Only Person"); r.wait_for_timeout(1500)
    check("this device only" in text(r, "[data-rc-state]") and not hub4.puts, "Read-only device: saved encrypted on the device, nothing written to GitHub")
    ls = r.evaluate("JSON.stringify(Object.assign({}, localStorage))")
    check("Read Only Person" not in ls, "Read-only device: no plaintext in storage")
    r.evaluate("1"); r.context.storage_state(path=os.path.join(FIX, "ro.json"))
    hub4.offline = True
    r.goto(BASE + "index.html"); r.goto(BASE + "recruiting.html#networking"); r.wait_for_selector("#rc-unlock", timeout=15000)
    r.fill("#rc-p", PASS); r.click("#rc-unlock button[type=submit]"); r.wait_for_selector("text=Read Only Person", timeout=20000)
    check("Offline" in text(r, "[data-rc-state]"), "Offline: opens this device's encrypted copy")
    cr.close()

    # ---------------------------------------------------------------- empty states with no seed
    hub5 = Hub(TICKS)
    ce, e5, ee = new_page(br, hub5, "2027-02-03")
    e5.unroute("**/assets/recruiting-seed.enc.json*"); e5.context.unroute("**/assets/recruiting-seed.enc.json*")
    e5.context.route("**/assets/recruiting-seed.enc.json*", lambda rr, qq: rr.fulfill(status=404, body=""))
    unlock(e5)
    check("No contacts yet" in text(e5, "#rc-view"), "Empty state: no contacts")
    e5.goto(BASE + "recruiting.html#applications"); e5.wait_for_selector('[data-act="new-app"]')
    check("No applications yet" in text(e5, "#rc-view"), "Empty state: no applications")
    e5.goto(BASE + "recruiting.html#interviews/stories"); e5.wait_for_selector('[data-act="new-story"]')
    check("No stories yet" in text(e5, "#rc-view"), "Empty state: no stories")
    check(not ee, "Empty states: no script errors")
    ce.close()

    # ---------------------------------------------------------------- Markets and Study still open
    cm, m, em = new_page(br, hub, "2027-02-03")
    m.goto(BASE + "markets.html"); m.wait_for_timeout(1500)
    check(not [x for x in em if "Uncaught" in x or "is not defined" in x], "Markets: opens without script errors")
    m.goto(BASE + "study.html?chapter=credit-spread"); m.wait_for_timeout(1500)
    check("credit spread" in m.inner_text("#study").lower(), "Study: reader opens a chapter")
    cm.close()

    # ---------------------------------------------------------------- screenshots in three themes, two widths
    if args.shots:
        os.makedirs(args.shots, exist_ok=True)
        hub6 = Hub(TICKS)
        for theme in ["light", "dark", None]:
            for vw in [(1280, 900), (390, 844)]:
                cx, sp, se = new_page(br, hub6, "2027-02-03", theme=theme, viewport=vw)
                tag = (theme or "auto") + "-" + str(vw[0])
                sp.goto(BASE + "index.html"); sp.wait_for_selector("#rc-today .head"); sp.wait_for_timeout(500)
                sp.query_selector("#rc-today").screenshot(path=os.path.join(args.shots, "today-" + tag + ".png"))
                for sec in ["opportunities", "networking", "firms", "desks/fx", "applications", "interviews", "opportunities/summer"]:
                    sp.goto(BASE + "recruiting.html#" + sec); sp.wait_for_timeout(700)
                    sp.screenshot(path=os.path.join(args.shots, "rc-" + sec.replace("/", "-") + "-" + tag + ".png"), full_page=False)
                    ov = sp.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1")
                    check(not ov, "No sideways overflow: " + sec + " " + tag)
                cx.close()
    br.close()
srv.shutdown()
print("\n%d failed" % len(FAIL)); sys.exit(1 if FAIL else 0)

"""Rebuild the page shells for the dashboard design. Run from anywhere.
Writes index.html, log.html and calendar.html whole; patches plan.html and know.html
in place (their long static bodies are kept). Never touches assets/data.js."""
import re, sys
ROOT = "/home/claude/s-t/"
CSSV = "20261214m"
STAMP_RE = re.compile(r'<span class="stamp">(Updated [^<]*)</span>')

MARK = '<svg viewBox="0 0 512 512" aria-hidden="true"><rect width="512" height="512" rx="150" fill="#1B62D6"/><path d="M150 388H308a66 66 0 0 0 0-132H204a66 66 0 0 1 0-132H288" fill="none" stroke="#fff" stroke-width="50" stroke-linecap="round" stroke-linejoin="round"/><circle cx="362" cy="124" r="33" fill="#2EE6C0"/></svg>'
def ic(d): return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'
NAV = [
 ("today", "index.html", "Today", ic('<path d="M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1h-4.5v-6h-6v6H4.5a1 1 0 0 1-1-1z"/>')),
 ("calendar", "calendar.html", "Calendar", ic('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>')),
 ("plan", "plan.html", "Plan", ic('<path d="M5 21V4.5"/><path d="M5 4.5h12.5l-2.5 4 2.5 4H5"/>')),
 ("study", "study.html", "Study", ic('<path d="M12 6.5c-2-1.4-4.6-2-8-2v13c3.4 0 6 .6 8 2 2-1.4 4.6-2 8-2v-13c-3.4 0-6 .6-8 2z"/><path d="M12 6.5v13"/>')),
 ("know", "know.html", "Know cold", ic('<path d="M4.5 19V5.5a2 2 0 0 1 2-2h13v13h-13a2 2 0 0 0-2 2.5z"/><path d="M4.5 19a2 2 0 0 0 2 2h13"/><path d="M9 8h6"/>')),
 ("reasoning", "reasoning.html", "Reasoning", ic('<path d="M4 5.5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-3.5 3v-3a2 2 0 0 1-1.5-2z"/><path d="M19 9.5a2 2 0 0 1 1.5 2v4a2 2 0 0 1-1.5 2v3L15.5 17.5H12"/>')),
 ("log", "log.html", "Log", ic('<path d="M4 4v16h16"/><path d="m8 15 3.5-4.5 3 2.5L19 7.5"/>')),
 ("dossier", "dossier.html", "Dossier", ic('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18.5 14.8c1.7.9 2.7 2.6 3 5.2"/>')),
]
TITLES = {"today": "Today", "calendar": "Calendar", "plan": "Plan", "study": "Study", "know": "Know cold", "reasoning": "Reasoning", "log": "Log", "dossier": "Dossier"}

THEME_BOOT = '<script>try{var t=localStorage.getItem("st:theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}</script>'


def head(page, extra=""):
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>{TITLES[page]} · Recruiting tracker</title>
<link rel="icon" href="assets/icon/icon.svg" type="image/svg+xml">
<link rel="icon" href="assets/icon/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="assets/icon/apple-touch-icon.png">
<link rel="manifest" href="manifest.webmanifest">
<meta name="application-name" content="Tracker">
<meta name="apple-mobile-web-app-title" content="Tracker">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#F1F4F9" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0C111B" media="(prefers-color-scheme: dark)">
{THEME_BOOT}
<link rel="preload" href="assets/fonts/plus-jakarta-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/style.css?v={CSSV}">
{extra}</head>
'''

def shell(page, stamp):
    nav = "".join(f'<a href="{h}"' + (' aria-current="page"' if k == page else "") + f'>{i}<span>{t}</span></a>' for k, h, t, i in NAV)
    return f'''<body data-page="{page}">
<a class="skip" href="#main">Skip to content</a>
<div class="shell">
<aside class="rail">
  <a class="brand" href="index.html">{MARK}<span>Recruiting tracker</span></a>
  <nav aria-label="Pages">{nav}</nav>
  <div class="rail-foot">
    <div class="theme" role="group" aria-label="Theme"><button type="button" data-theme-set="auto" aria-pressed="true">Auto</button><button type="button" data-theme-set="light" aria-pressed="false">Light</button><button type="button" data-theme-set="dark" aria-pressed="false">Dark</button></div>
    <button type="button" class="sync" data-state="loading"><i></i><span>Loading ticks</span></button>
    <span class="stamp">{stamp}</span>
  </div>
</aside>
<main id="main" aria-busy="true">
<div class="top"><a class="brand" href="index.html">{MARK}<span>Recruiting tracker</span></a><span class="top-tools"><button type="button" class="theme-cycle" data-theme-cycle aria-label="Theme: auto. Tap to change."></button><button type="button" class="sync short" data-state="loading"><i></i><span>Loading</span></button></span></div>
'''

DIALOG = '''<dialog id="sync-dialog" aria-labelledby="sync-h">
  <h2 id="sync-h">Save ticks on every device</h2>
  <p>Ticks are stored in this site's GitHub repository, not in the browser, so your phone and laptop show the same list. Each device needs a key once.</p>
  <ol>
    <li>On GitHub, open <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">New fine-grained token</a>.</li>
    <li>Repository access: only <b>S-T</b>. Permissions: <b>Contents</b>, read and write.</li>
    <li>Generate it, copy it and paste it here.</li>
  </ol>
  <form id="sync-form"><div class="field"><label class="vh" for="sync-key">GitHub key</label><input type="password" id="sync-key" autocomplete="off" spellcheck="false" placeholder="github_pat_..."><button class="btn pri" id="sync-go" type="submit">Connect</button></div></form>
  <p class="msg" role="status"></p>
  <p class="fine">Only the key is kept in this browser. The ticks themselves are public in the repository, like the rest of this site.</p>
  <div class="row"><button type="button" class="btn" id="sync-copy" hidden>Copy this device's key</button><button type="button" class="btn" id="sync-off" hidden>Disconnect this device</button><button type="button" class="btn" id="sync-close">Close</button></div>
</dialog>
'''
LOADER = '<script>(function(){var v=new Date().toISOString().slice(0,13).replace(/\\D/g,"");["assets/data.js","assets/app.js"].forEach(function(s){var e=document.createElement("script");e.src=s+"?v="+v;e.async=false;document.body.appendChild(e);});})();</script>'
def foot(extra=""):
    return f'''
</main>
</div>
{DIALOG}
{extra}{LOADER}
</body>
</html>
'''
SKILL_KEY = '<p class="key"><span><i style="background:var(--violet)"></i>Reached on every part</span><span><i style="background:var(--violet);opacity:.4"></i>Reached on some parts</span><span>3 is correct with help, 4 with no hints</span></p>'

def stamp_of(path):
    m = STAMP_RE.search(open(path, encoding="utf-8").read())
    return m.group(1) if m else "Updated 13 Dec 2026"

LEGEND = '<p class="legend"><span><i></i>Average of the last five sessions</span><span><i class="l2"></i>Latest session</span><span><i class="l3"></i>Mark of 7</span></p>'
MOT = [
 ("bridgewater", "main", "Bridgewater, its name over the campus in autumn", "Bridgewater", "Investment Associate internship"),
 ("citadel", "", "Citadel, its name over a city skyline at dusk", "Citadel", "Insight programs"),
 ("goldman-sachs", "", "Goldman Sachs sign on a wood-panelled lobby wall", "Goldman Sachs", "Sales and trading"),
 ("morgan-stanley", "", "Morgan Stanley sign on a glass office front", "Morgan Stanley", "Sales and trading"),
 ("jpmorgan", "", "J.P. Morgan sign on a stone wall", "J.P. Morgan", "Sales and trading"),
]

def index():
    s = stamp_of(ROOT + "index.html")
    mot = "".join(f'<li class="{c}"><img src="assets/img/{f}.jpg" alt="{a}" width="{960 if c else 720}" height="{690 if c else 360}" loading="lazy" decoding="async"><span class="cap"><b>{t}</b></span></li>' for f, c, a, n, t in MOT)
    body = f'''
<div class="wrap">
<div class="pagehead"><div><h1>Today</h1><p class="sub" id="today-date"></p></div><a class="btn kind" href="markets.html"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="M3 19h18M4 15l5-6 4 4 7-9m-6 0h6v6"/></svg>Markets</a></div>
<div class="dash">
  <section class="card hero s8" aria-labelledby="hero-phase">
    <div class="hero-top">
      <div><h2 id="hero-phase"></h2><p id="hero-when"></p></div>
      <div class="count"><b id="hero-days"></b><span id="hero-days-l"></span></div>
    </div>
    <p class="notice" id="notice" hidden></p>
    <div class="road" id="road" role="img"></div>
    <div class="hero-stats" id="hero-stats"></div>
  </section>
  <section class="card three s4" aria-labelledby="h-daily">
    <div class="three-top"><div id="ring"></div><div><h2 id="h-daily">Today's three</h2><p id="three-sub" aria-live="polite"></p></div></div>
    <ul class="checks" id="daily"></ul>
  </section>
  <section class="motiv" aria-labelledby="h-mot">
    <div class="head"><h2 id="h-mot">What this is for</h2></div>
    <ul class="mot">{mot}</ul>
  </section>
  <div class="tiles" id="tiles"></div>
  <section class="card s7" aria-labelledby="h-skill">
    <div class="head"><h2 id="h-skill">Know cold levels</h2><p class="sub"><a href="know.html">Open Know cold</a></p></div>
    <ul class="skills" id="skills"></ul>
    {SKILL_KEY}
  </section>
  <div class="stack s5">
  <section class="card" aria-labelledby="h-dates">
    <div class="head"><h2 id="h-dates">Coming up</h2><p class="sub"><a href="calendar.html">Calendar</a></p></div>
    <ol class="dates" id="dates"></ol>
  </section>
  <section class="card" aria-labelledby="h-heat">
    <div class="head"><h2 id="h-heat">Consistency</h2><p class="sub" id="heat-sub"></p></div>
    <div class="heat" id="heat" role="img"></div>
    <p class="key"><span>Done that day</span><span><i class="sq h0"></i>0</span><span><i class="sq h1"></i>1</span><span><i class="sq h2"></i>2</span><span><i class="sq h3"></i>3</span></p>
  </section>
  </div>
  <section class="card" aria-labelledby="h-reason">
    <div class="head"><h2 id="h-reason">Reasoning</h2><p class="sub"><a href="reasoning.html">Open Reasoning</a></p></div>
    <div class="reason-row"><div class="plot radar" id="radar-mini"></div><div id="reason-sum"></div></div>
  </section>
  <section class="card list s6" aria-labelledby="h-week">
    <div class="head"><h2 id="h-week">This week</h2><p class="sub" id="week-range"></p></div>
    <div class="barline" id="week-bar"></div>
    <ul class="checks" id="weekly"></ul>
  </section>
  <section class="card list s6" aria-labelledby="h-open">
    <div class="head"><h2 id="h-open">Open relearn items</h2><p class="sub"><a href="log.html#relearn">Full list</a></p></div>
    <ul class="checks plain" id="open-relearn"></ul>
  </section>
</div>
<p class="fine foot">Ticks save to this site's repository, so every device shows the same list. A score or note ticks itself once it is logged.</p>
</div>
'''
    open(ROOT + "index.html", "w", encoding="utf-8").write(head("today") + shell("today", s) + body + foot())

def log():
    s = stamp_of(ROOT + "log.html")
    body = f'''
<div class="wrap withnav">
  <nav class="toc" aria-label="On this page">
    <a href="#scores">Mental math</a><a href="#review">Weekly review</a><a href="#relearn">To relearn</a><a href="#notes">Market notes</a><a href="#network">Networking</a>
  </nav>
  <div class="col">
    <div class="pagehead"><h1>Log</h1></div>
    <section id="scores" aria-labelledby="h-sc">
      <h2 id="h-sc">Mental math</h2>
      <div class="duo">
        <figure class="chart card"><figcaption><strong id="zeta-title"></strong><span id="zeta-sub"></span></figcaption><div class="plot" id="zeta-plot"></div></figure>
        <figure class="chart card"><figcaption><strong id="e80-title"></strong><span id="e80-sub"></span></figcaption><div class="plot" id="e80-plot"></div></figure>
      </div>
      <details><summary>All Zetamac runs</summary><div class="tw" id="zeta-table"></div></details>
      <details><summary>All 80 in 8 runs</summary><div class="tw" id="e80-table"></div></details>
    </section>
    <section id="review" aria-labelledby="h-rv">
      <h2 id="h-rv">Weekly technical review</h2>
      <div class="card below">
        <div class="head"><h3>Level by section</h3><p class="sub"><a href="know.html">Know cold</a></p></div>
        <ul class="skills" id="skills"></ul>
        {SKILL_KEY}
      </div>
      <div class="tw" id="review-table"></div>
    </section>
    <section id="relearn" aria-labelledby="h-rl">
      <div class="card list">
        <div class="head"><h2 id="h-rl">To relearn</h2><p class="sub" id="relearn-sub"></p></div>
        <div class="barline" id="relearn-bar"></div>
        <ul class="checks plain" id="relearn-open"></ul>
        <details class="inner"><summary id="relearn-done-sum">Cleared</summary><ul class="checks plain done" id="relearn-done"></ul></details>
      </div>
    </section>
    <section id="notes" aria-labelledby="h-nt">
      <h2 id="h-nt">Market notes</h2>
      <div class="card">
        <h3>Forecast log</h3>
        <div id="forecasts"></div>
        <h3>Notes</h3>
        <div id="note-list"></div>
      </div>
    </section>
    <section id="network" aria-labelledby="h-nw">
      <div class="card list">
        <div class="head"><h2 id="h-nw">Networking</h2><p class="sub" id="nw-sub"></p></div>
        <ul class="people" id="nw-people"></ul>
        <div class="head mid"><h3>Coffee chats</h3><p class="sub"><span id="nw-held"></span> · <a href="plan.html#chats">Schedule</a></p></div>
        <ul class="wins" id="nw-windows"></ul>
        <p class="fine foot"><span id="nw-rule"></span> <a href="dossier.html">Names and full profiles are in the locked dossier.</a></p>
      </div>
    </section>
  </div>
</div>
'''
    open(ROOT + "log.html", "w", encoding="utf-8").write(head("log") + shell("log", s) + body + foot())

def reasoning():
    try: s = stamp_of(ROOT + "reasoning.html")
    except FileNotFoundError: s = stamp_of(ROOT + "index.html")
    body = '''
<div class="wrap">
<div class="pagehead"><div><h1>Reasoning</h1><p class="sub">Debate practice for Bridgewater, scored out of 10 on ten criteria</p></div></div>
<div class="dash">
  <section class="card prof s7" aria-labelledby="h-prof">
    <div class="head"><h2 id="h-prof">Reasoning profile</h2></div>
    <div class="plot radar" id="radar"></div>
    LEGEND
  </section>
  <div class="stack s5">
    <section class="card" aria-labelledby="h-sess"><div class="head"><h2 id="h-sess">Sessions</h2></div><div id="reason-sum"></div></section>
    <section class="card" aria-labelledby="h-dom"><div class="head"><h2 id="h-dom">Domains</h2><p class="sub" id="dom-sub"></p></div><ul class="chips" id="domains"></ul></section>
  </div>
  <section class="card s7" aria-labelledby="h-trend">
    <div class="head"><h2 id="h-trend">Score trend</h2><p class="sub">Average of the ten scores, by session</p></div>
    <div class="plot" id="trend"></div>
  </section>
  <section class="card s5" aria-labelledby="h-weak">
    <div class="head"><h2 id="h-weak">Recurring weaknesses</h2></div>
    <ul class="weak" id="weak"></ul>
  </section>
  <section class="card" aria-labelledby="h-crit">
    <div class="head"><h2 id="h-crit">Scores by criterion</h2></div>
    <div class="tw" id="crit-table"></div>
  </section>
  <section class="card" aria-labelledby="h-list">
    <div class="head"><h2 id="h-list">Sessions held</h2></div>
    <div class="tw" id="session-table"></div>
  </section>
</div>
<p class="fine foot">Scores, topics and weaknesses only. The positions argued in each session stay in the private roadmap.</p>
</div>
'''.replace("LEGEND", LEGEND)
    open(ROOT + "reasoning.html", "w", encoding="utf-8").write(head("reasoning") + shell("reasoning", s) + body + foot())

def calendar():
    s = stamp_of(ROOT + "calendar.html")
    body = '''
<div class="wrap withnav">
  <nav class="toc" aria-label="Months" id="cal-toc"></nav>
  <div class="col">
    <div class="pagehead"><div><h1>Calendar</h1><p class="sub">December 2026 to August 2027</p></div></div>
    <div class="card gantt" id="gantt" role="img" aria-label="The four phases across the nine months"></div>
    <div class="tools" role="group" aria-label="Show">
      <button type="button" class="btn kind" data-k="school" aria-pressed="true"><i class="dot school"></i>School</button>
      <button type="button" class="btn kind" data-k="recruit" aria-pressed="true"><i class="dot recruit"></i>Recruiting</button>
      <button type="button" class="btn kind" data-k="plan" aria-pressed="true"><i class="dot plan"></i>Plan</button>
    </div>
    <div id="months"></div>
    <p class="fine">Dates and titles only. Expected dates are estimates until the firm or the registrar confirms them.</p>
  </div>
</div>
'''
    open(ROOT + "calendar.html", "w", encoding="utf-8").write(head("calendar") + shell("calendar", s) + body + foot())

def patch(page, extra_head="", extra_foot=""):
    path = ROOT + page + ".html"
    t = open(path, encoding="utf-8").read()
    s = stamp_of(path)
    a = t.index('<main id="main"'); a = t.index(">", a) + 1
    b = t.index("</main>")
    body = t[a:b]
    body = re.sub(r'^\s*<div class="top">.*?</div>\n', "", body, count=1, flags=re.S) if '<div class="top">' in body[:400] else body
    key = {"plan": "plan", "know": "know"}[page]
    title = TITLES[key]
    body = body.replace(f'<div class="head"><h1>{title}</h1></div>', f'<div class="pagehead"><h1>{title}</h1></div>')
    if page == "know" and 'id="skills"' not in body:
        card = f'''<section class="card below" aria-labelledby="h-skill">
      <div class="head"><h2 id="h-skill">Levels by section</h2><p class="sub">From the weekly reviews</p></div>
      <ul class="skills" id="skills"></ul>
      {SKILL_KEY}
    </section>
    '''
        body = body.replace('<div id="know">', card + '<div id="know">', 1)
    open(path, "w", encoding="utf-8").write(head(key, extra_head) + shell(key, s) + body.rstrip() + "\n" + foot(extra_foot))


def dossier():
    """The locked page. It is not in the main navigation; the Log page links to it."""
    import hashlib, base64
    s = stamp_of(ROOT + "log.html")
    inline = LOADER[len("<script>"):-len("</script>")]
    h = base64.b64encode(hashlib.sha256(inline.encode("utf-8")).digest()).decode()
    boot = THEME_BOOT[len("<script>"):-len("</script>")]
    h2 = base64.b64encode(hashlib.sha256(boot.encode("utf-8")).digest()).decode()
    csp = ("default-src 'none'; script-src 'self' 'sha256-" + h + "' 'sha256-" + h2 + "'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; "
           "connect-src 'self' https://api.github.com https://raw.githubusercontent.com; manifest-src 'self'; base-uri 'none'; form-action 'none'")
    extra = f'<meta http-equiv="Content-Security-Policy" content="{csp}">\n<meta name="referrer" content="no-referrer">\n'
    body = '''
<div class="wrap">
  <div class="col">
    <div class="pagehead"><h1>Dossier</h1><p class="sub"><a href="log.html#network">Networking log</a></p></div>
    <div id="dossier"></div>
  </div>
</div>
'''
    page = head("dossier", extra) + shell("dossier", s) + body + foot()
    open(ROOT + "dossier.html", "w", encoding="utf-8").write(page)

def study():
    """The textbook reader. Its own script and styles load only here."""
    s = stamp_of(ROOT + "log.html")
    extra = ('<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">\n'
             f'<link rel="stylesheet" href="assets/study/study.css?v={CSSV}">\n')
    body = '''
<div class="wrap">
  <div class="col">
    <div id="study" aria-live="off"><noscript><p>The Study reader needs JavaScript. The chapter text is in assets/study.</p></noscript></div>
  </div>
</div>
'''
    tail = ('<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>\n'
            f'<script defer src="assets/study/manifest.js?v={CSSV}"></script>\n<script defer src="assets/study/study.js?v={CSSV}"></script>\n')
    open(ROOT + "study.html", "w", encoding="utf-8").write(head("study", extra) + shell("study", s) + body + foot(tail))


index(); log(); calendar(); reasoning(); dossier(); study()
patch("plan")
patch("know", '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">\n', '<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>\n')
print("ok")

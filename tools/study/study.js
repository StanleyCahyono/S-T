/* Study: a textbook reader. Scoped to study.html. Keeps only a reading bookmark, on this device,
   under st:study:v1. It makes no network calls beyond loading its own chapter files. */
(function () {
  "use strict";
  var M = window.STUDY, root = document.getElementById("study");
  if (!M || !root) return;

  var KEY = "st:study:v1";
  var byId = {}; M.chapters.forEach(function (c) { byId[c.id] = c; });
  var written = M.chapters.filter(function (c) { return c.written; });
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function store() { try { var v = JSON.parse(localStorage.getItem(KEY) || "null"); return v && v.v === 1 ? v : { v: 1 }; } catch (e) { return { v: 1 }; } }
  function keep(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* private mode: reading still works */ } }
  var SHORT = { "Rates and the yield curve": "Rates", "Macroeconomics": "Macro" };  // other groups show their full name
  function label(c) { return (SHORT[c.group] || c.group) + " · " + (c.kind === "Primer" ? "Primer" : c.kind + " " + c.n); }

  // ------------------------------------------------------------ route: study.html?chapter=<id>#<section>
  var at = { chapter: null, hash: "" };
  function readUrl() {
    var c = null, h = "";
    try { c = new URLSearchParams(location.search).get("chapter"); } catch (e) {}
    try { h = decodeURIComponent((location.hash || "").slice(1)); } catch (e) {}
    return { chapter: c && byId[c] && byId[c].written ? c : null, hash: h };
  }
  function urlFor(ch, hash) { return location.pathname + (ch ? "?chapter=" + encodeURIComponent(ch) : "") + (hash ? "#" + encodeURIComponent(hash) : ""); }
  function go(ch, hash, replace) {
    at = { chapter: ch || null, hash: hash || "" };
    try { history[replace ? "replaceState" : "pushState"](null, "", urlFor(at.chapter, at.hash)); } catch (e) { /* a sandboxed preview may refuse: the reader still works */ }
    draw();
  }
  window.addEventListener("popstate", function () { at = readUrl(); draw(); });

  var loading = {};
  function loadChapter(id) {
    window.STUDY_CH = window.STUDY_CH || {};
    if (window.STUDY_CH[id]) return Promise.resolve(window.STUDY_CH[id]);
    if (loading[id]) return loading[id];
    loading[id] = new Promise(function (ok, bad) {
      var s = document.createElement("script");
      s.src = "assets/study/ch/" + id + ".js?v=" + M.v;
      s.onload = function () { window.STUDY_CH[id] ? ok(window.STUDY_CH[id]) : bad(new Error("empty")); };
      s.onerror = function () { delete loading[id]; bad(new Error("load")); };
      document.head.appendChild(s);
    });
    return loading[id];
  }

  // ------------------------------------------------------------ search
  var STOP = {}; "a an and are as at be but by can could did do does for from had has have how i if in into is it its me my of on or so than that the their then there this to was what when where which who why will with would you your still".split(" ").forEach(function (w) { STOP[w] = 1; });
  function norm(s) { return String(s).toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9$%.]+/g, " ").replace(/\.(\s|$)/g, " ").replace(/\s+/g, " ").trim(); }
  function stem(w) { return w.length > 4 ? w.replace(/(ing|ed|es|s)$/, "") : w; }
  function toks(q) { return norm(q).split(" ").filter(function (w) { return w.length > 1 && !STOP[w]; }).map(stem); }
  function hasAll(text, ts) { for (var i = 0; i < ts.length; i++) if (text.indexOf(ts[i]) < 0) return false; return true; }
  var INDEX = M.index.map(function (e) { return { e: e, h: norm(e.h), t: norm(e.t) }; });
  function snippet(text, ts) {
    var low = text.toLowerCase(), pos = -1;
    ts.forEach(function (t) { var p = low.indexOf(t); if (p >= 0 && (pos < 0 || p < pos)) pos = p; });
    if (pos < 0) return esc(text.slice(0, 150)) + (text.length > 150 ? "…" : "");
    var a = Math.max(0, pos - 60), b = Math.min(text.length, pos + 110);
    while (a > 0 && text[a] !== " ") a--;
    while (b < text.length && text[b] !== " ") b++;
    var out = esc((a > 0 ? "…" : "") + text.slice(a, b).trim() + (b < text.length ? "…" : ""));
    ts.forEach(function (t) { out = out.replace(new RegExp("(" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[a-z]*)", "gi"), "<mark>$1</mark>"); });
    return out;
  }
  function search(q) {
    var nq = norm(q), ts = toks(q), hits = [];
    if (!ts.length) return hits;
    M.chapters.forEach(function (c) {
      var best = 0;
      (c.aliases || []).forEach(function (a) {
        var na = norm(a), at_ = toks(a), sc = 0;
        if (na === nq) sc = 100;
        else if (na.length > 2 && (nq.indexOf(na) >= 0 || na.indexOf(nq) >= 0)) sc = 70;
        else { var n = 0; ts.forEach(function (t) { if (at_.indexOf(t) >= 0) n++; }); if (n && n / ts.length >= 0.6) sc = 45 * n / ts.length; }
        if (sc > best) best = sc;
      });
      var head = norm(c.title + " " + (c.question || "") + " " + (c.short || ""));
      if (hasAll(head, ts)) best = Math.max(best, 60);
      if (best) hits.push({ sc: best, c: c, s: "", title: c.title, where: label(c) + (c.written ? "" : " · not written yet"), snip: c.written ? esc(c.question) : esc(c.planned) });
    });
    INDEX.forEach(function (x) {
      var c = byId[x.e.c], inH = hasAll(x.h, ts), inT = hasAll(x.t + " " + x.h, ts);
      if (!inH && !inT) return;
      hits.push({ sc: inH ? 30 : 10, c: c, s: x.e.s, title: x.e.h, where: label(c) + " · " + c.title, snip: snippet(x.e.t, ts) });
    });
    hits.sort(function (a, b) { return b.sc - a.sc || a.c.n - b.c.n; });
    return hits.slice(0, 12);
  }

  // ------------------------------------------------------------ home
  var ICON = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>';
  function chapHref(id, hash) { return "study.html?chapter=" + id + (hash ? "#" + hash : ""); }
  function home() {
    document.title = "Study · Recruiting tracker";
    var st = store(), last = st.last && byId[st.last.c] && byId[st.last.c].written ? st.last : null;
    var first = byId["price-and-yield"], h = '<div class="s-home">';
    h += '<div class="pagehead"><h1>Study</h1></div><p class="s-lead">Textbook chapters. Each one builds an idea from a single example, derives the numbers, shows the answer that looks right and is wrong, and ends with problems that have complete solutions.</p>';
    if (last) {
      var lc = byId[last.c], ls = (lc.sections.filter(function (s) { return s.id === last.s; })[0] || {}).t;
      h += '<div class="s-go"><div class="s-go-t"><h2>Continue reading</h2><p>' + esc(label(lc)) + " · " + esc(lc.title) + (ls ? " · " + esc(ls) : "") + '</p></div><a class="btn pri" data-go="' + lc.id + '" data-hash="' + esc(last.s || "") + '" href="' + chapHref(lc.id, last.s) + '">Continue</a></div>';
      h += '<p class="s-quiet"><a data-go="' + first.id + '" href="' + chapHref(first.id) + '">Start from chapter 1</a> · <a data-go="overnight-rates" href="' + chapHref("overnight-rates") + '">Overnight rates refresher</a></p>';
    } else {
      h += '<div class="s-go"><div class="s-go-t"><h2>Start here · ' + esc(first.short || first.title) + '</h2><p>' + esc(first.question) + '</p></div><a class="btn pri" data-go="' + first.id + '" href="' + chapHref(first.id) + '">Start chapter 1</a></div>';
      h += '<p class="s-quiet"><a data-go="overnight-rates" href="' + chapHref("overnight-rates") + '">Need an overnight rates refresher?</a></p>';
    }
    h += '<div class="s-search"><label class="search"><span class="vh">Search the chapters</span>' + ICON + '<input type="search" id="s-q" placeholder="Search: DV01, steepener, why did my hedge lose money?" autocomplete="off" spellcheck="false"></label><p class="s-count" id="s-count" role="status"></p><ul class="s-hits" id="s-hits"></ul></div>';

    M.groups.forEach(function (g, gi) {
      var list = M.chapters.filter(function (c) { return c.group === g.name; }); if (!list.length) return;
      h += '<section class="s-block" aria-labelledby="s-h-g' + gi + '"><h2 id="s-h-g' + gi + '">' + esc(g.name) + '</h2><p class="sub">' + esc(g.sub) + '</p><ul class="s-list">';
      list.forEach(function (c) {
        var n = c.kind === "Primer" ? "0" : String(c.n);
        if (c.written) h += '<li><a class="s-row" data-go="' + c.id + '" href="' + chapHref(c.id) + '"><span class="s-n">' + n + '</span><span class="s-t">' + esc(c.title) + '</span><span class="s-st">' + (c.kind === "Chapter" ? "" : c.kind + " · ") + "about " + c.minutes + " min · " + c.problems + ' problems</span><span class="s-d">' + esc(c.question) + "</span></a></li>";
        else h += '<li><div class="s-row todo"><span class="s-n">' + n + '</span><span class="s-t">' + esc(c.title) + '</span><span class="s-st">Not written yet</span><span class="s-d">' + esc(c.planned) + "</span></div></li>";
      });
      h += "</ul></section>";
    });

    var nW = written.length, nAll = 0; M.book.forEach(function (b) { nAll += b.chapters.length; });
    h += '<section class="s-block s-book" aria-labelledby="s-h-book"><h2 id="s-h-book">The whole book</h2><p class="sub">The 17 topics on the <a href="plan.html#modules">Plan</a>, with the chapters each one needs. ' + nW + " of " + nAll + " are written. The rest are titles only until they are written in full.</p>";
    M.book.forEach(function (b) {
      var done = b.chapters.filter(function (x) { return x.id; }).length;
      h += "<details" + (done ? " open" : "") + '><summary><span class="s-n">' + b.n + '</span><span class="s-t">' + esc(b.name) + '</span><span class="s-st' + (done ? " has" : "") + '">' + (done ? done + " of " + b.chapters.length + " written" : b.chapters.length + " planned") + "</span></summary><ul>";
      b.chapters.forEach(function (x) {
        if (x.id) { var c = byId[x.id]; h += '<li class="done"><a data-go="' + c.id + '" href="' + chapHref(c.id) + '">' + esc(c.title) + '</a><span class="w">Written</span></li>'; }
        else h += "<li><span>" + esc(x.t) + '</span><span class="w">Planned</span></li>';
      });
      h += "</ul>" + (b.know ? '<p class="s-links"><a href="' + b.know + '">Know cold: the short version</a></p>' : "") + "</details>";
    });
    h += "</section>";
    h += '<section class="s-block" aria-labelledby="s-h-cases"><h2 id="s-h-cases">Cases to weave through</h2><p class="sub">Planned. None is written yet.</p><ul class="s-cases">' + M.cases.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></section>";
    h += "</div>";
    root.innerHTML = h;
    wireGo(root);
    var q = $("#s-q"), list = $("#s-hits"), count = $("#s-count");
    q.addEventListener("input", function () {
      var v = q.value.trim();
      if (!v) { list.innerHTML = ""; count.textContent = ""; return; }
      var hits = search(v);
      count.textContent = hits.length ? hits.length + (hits.length === 1 ? " result" : " results") : "";
      list.innerHTML = hits.length ? hits.map(function (x) {
        var inner = "<b>" + esc(x.title) + '</b><span class="s-where">' + esc(x.where) + '</span><span class="s-snip">' + x.snip + "</span>";
        return x.c.written ? '<li><a data-go="' + x.c.id + '" data-hash="' + x.s + '" href="' + chapHref(x.c.id, x.s) + '">' + inner + "</a></li>" : '<li><span class="s-nohit">' + inner + "</span></li>";
      }).join("") : '<li><span class="s-nohit"><b>Nothing found for “' + esc(v) + '”.</b><span class="s-snip">Search covers the written chapters: their titles, headings and text. Try a term such as DV01, duration, IORB or steepening.</span></span></li>';
      wireGo(list);
    });
    if (at.hash) { var t = document.getElementById(at.hash); if (t) jump(t); } else window.scrollTo(0, 0);
  }
  function wireGo(scope) {
    $$("a[data-go]", scope).forEach(function (a) {
      a.addEventListener("click", function (ev) {
        if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
        ev.preventDefault(); go(a.getAttribute("data-go"), a.getAttribute("data-hash") || "");
      });
    });
  }

  // ------------------------------------------------------------ chapter
  var spyOff = null;
  function chapter(c) {
    document.title = c.title + " · Study";
    root.innerHTML = '<p class="sub">Loading the chapter…</p>';
    loadChapter(c.id).then(function (src) {
      if (at.chapter !== c.id) return;
      var i = written.indexOf(c), prev = written[i - 1], next = written[i + 1];
      var toc = "<ol>" + c.sections.map(function (s) { return '<li><a href="#' + s.id + '" data-sec="' + s.id + '">' + esc(s.t) + "</a></li>"; }).join("") + "</ol>";
      var h = '<nav class="s-crumb" aria-label="Breadcrumb"><a href="study.html" data-home>Study</a><span aria-hidden="true">›</span><span>' + esc(c.group) + "</span></nav>";
      h += '<header class="s-head"><h1>' + esc(c.title) + "</h1>" + '<p class="s-q">' + esc(c.question) + '</p><p class="s-meta">' + esc(label(c)) + " · about " + c.minutes + " minutes of reading · " + c.problems + " problems with full solutions</p></header>";
      h += '<details class="s-toc-m"><summary>Contents <span id="s-now"></span></summary>' + toc + "</details>";
      h += '<div class="s-layout"><article class="s-art" id="s-art">' + src + "</article>";
      h += '<aside class="s-toc" aria-label="In this chapter"><h2>In this chapter</h2>' + toc + '<div class="s-tools"><button type="button" data-print="all">Print with solutions</button><button type="button" data-print="problems">Print the problems only</button></div></aside></div>';
      h += '<div class="s-print"><button type="button" data-print="all">Print with solutions</button><button type="button" data-print="problems">Print the problems only</button><p class="msg" id="s-pmsg" role="status"></p></div>';
      h += '<nav class="s-pn" aria-label="Chapters">' +
        (prev ? '<a class="pv" data-go="' + prev.id + '" href="' + chapHref(prev.id) + '"><span>Previous</span><b>' + esc(prev.title) + "</b></a>" : '<a class="none" aria-hidden="true" tabindex="-1"></a>') +
        (next ? '<a class="nx" data-go="' + next.id + '" href="' + chapHref(next.id) + '"><span>Next</span><b>' + esc(next.title) + "</b></a>" : '<a class="nx" data-home href="study.html"><span>End of the written chapters</span><b>Back to the Study contents</b></a>') + "</nav>";
      root.innerHTML = h;
      dress(c);
    }, function () {
      root.innerHTML = '<p class="s-err">This chapter did not load. Check the connection, then <a href="' + chapHref(c.id) + '">try again</a>.</p>';
    });
  }

  function dress(c) {
    var art = $("#s-art");
    // equations: typeset when the library is there, otherwise the plain-text line stays
    $$(".eq[data-tex]", art).forEach(function (el) {
      el.setAttribute("role", "math"); el.setAttribute("aria-label", el.textContent.trim());
      if (window.katex) { try { window.katex.render(el.getAttribute("data-tex"), el, { displayMode: true, throwOnError: true }); } catch (e) { /* keep the text */ } }
    });
    $$("section", art).forEach(function (s) { if ($(".prob", s)) s.classList.add("has-prob"); s.setAttribute("tabindex", "-1"); });
    var tables = $$(".tw", art);
    function fitTables() { tables.forEach(function (tw) { var wide = tw.scrollWidth > tw.clientWidth + 1; tw.classList.toggle("scrolls", wide); if (wide) { tw.setAttribute("tabindex", "0"); tw.setAttribute("role", "region"); tw.setAttribute("aria-label", "Table, scrolls sideways"); } else { tw.removeAttribute("tabindex"); tw.removeAttribute("role"); tw.removeAttribute("aria-label"); } }); }
    fitTables(); window.addEventListener("resize", fitTables);
    // links between chapters stay inside the reader
    $$("a[data-s-link]", art).forEach(function (a) {
      var m = /\?chapter=([\w-]+)(?:#([\w-]+))?/.exec(a.getAttribute("href") || ""); if (!m) return;
      a.setAttribute("href", chapHref(m[1], m[2]));
      a.addEventListener("click", function (ev) { if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return; ev.preventDefault(); go(m[1], m[2] || ""); });
    });
    $$('a[href^="#"]', root).forEach(function (a) {
      a.addEventListener("click", function (ev) {
        var id = a.getAttribute("href").slice(1), t = document.getElementById(id); if (!t) return;
        ev.preventDefault(); at.hash = id;
        try { history.replaceState(null, "", urlFor(at.chapter, id)); } catch (e) {}
        var m = $(".s-toc-m"); if (m && a.closest(".s-toc-m")) m.open = false;
        jump(t);
        try { t.focus({ preventScroll: true }); } catch (e) {}
      });
    });
    $$("a[href^='http']", art).forEach(function (a) { a.target = "_blank"; a.rel = "noopener"; });
    $$("[data-home]", root).forEach(function (a) { a.addEventListener("click", function (ev) { if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return; ev.preventDefault(); go(null, ""); }); });
    wireGo(root);
    $$("[data-print]", root).forEach(function (b) { b.addEventListener("click", function () { printOut(b.getAttribute("data-print")); }); });
    $$("[data-lab]", art).forEach(function (el) { ({ bond: bondLab, curve: curveLab, month: monthLab })[el.getAttribute("data-lab")](el); });
    $$("[data-reveal]", art).forEach(reveal);

    // which section is in view: marks the contents and moves the bookmark
    var secs = c.sections.map(function (s) { return document.getElementById(s.id); }).filter(Boolean), links = $$("[data-sec]", root), now = $("#s-now"), cur = "";
    function pick() {
      var best = secs[0];
      secs.forEach(function (el) { if (el.getBoundingClientRect().top < 140) best = el; });
      if (!best || best.id === cur) return;
      cur = best.id;
      links.forEach(function (a) { var on = a.getAttribute("data-sec") === cur; a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      var k = 0, name = ""; c.sections.forEach(function (s, j) { if (s.id === cur) { k = j + 1; name = s.t; } });
      if (now) now.textContent = k + " of " + c.sections.length + " · " + name;
      var st = store(); st.last = { c: c.id, s: cur, at: new Date().toISOString() }; keep(st);
    }
    var tick = false;
    function onScroll() { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; pick(); }); } }
    if (spyOff) spyOff();
    window.addEventListener("scroll", onScroll, { passive: true });
    spyOff = function () { window.removeEventListener("scroll", onScroll); };

    var target = at.hash && document.getElementById(at.hash);
    if (target) { var d = target.closest("details"); if (d) d.open = true; land(target); } else window.scrollTo(0, 0);
    pick();
  }

  // arrive at a section and stay there while fonts and equations settle, unless the reader has moved
  function jump(el) { try { el.scrollIntoView({ behavior: "instant", block: "start" }); } catch (e) { el.scrollIntoView(); } }
  function land(el) {
    var moved = false, stop = function () { moved = true; };
    jump(el);
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (n) { window.addEventListener(n, stop, { passive: true, once: true }); });
    function again() { if (!moved && document.body.contains(el) && Math.abs(el.getBoundingClientRect().top) > 30) jump(el); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
    window.addEventListener("load", again, { once: true });
    [150, 500, 1200].forEach(function (ms) { setTimeout(again, ms); });
  }

  var reopen = [], rehide = [];
  function printOut(mode) {
    var art = $("#s-art"), msg = $("#s-pmsg"); if (!art) return;
    reopen = [];
    if (mode === "all") $$("details", art).forEach(function (d) { if (!d.open) { d.open = true; reopen.push(d); } });
    $$(".fact[hidden]", art).forEach(function (f) { f.hidden = false; rehide.push(f); });
    document.body.setAttribute("data-print", mode);
    try { window.print(); } catch (e) { if (msg) msg.textContent = "Printing is not available in this view. Open the page in a browser tab and try again."; }
    setTimeout(restore, 1500);
  }
  function restore() { reopen.forEach(function (d) { d.open = false; }); reopen = []; rehide.forEach(function (f) { f.hidden = true; }); rehide = []; document.body.removeAttribute("data-print"); }
  window.addEventListener("afterprint", restore);

  // ------------------------------------------------------------ numbers
  function money(v, dp) {
    var a = Math.abs(v), s = a.toLocaleString("en-US", { minimumFractionDigits: dp || 0, maximumFractionDigits: dp || 0 });
    return (v < 0 && Number(a.toFixed(dp || 0)) !== 0 ? "−$" : "$") + s;
  }
  function signed(v, dp) { var z = Number(Math.abs(v).toFixed(dp || 0)) === 0; return (z ? "" : v > 0 ? "+" : "−") + "$" + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: dp || 0, maximumFractionDigits: dp || 0 }); }
  function cls(v) { return Math.abs(v) < 0.005 ? "" : v > 0 ? "pos" : "neg"; }
  function num(el) { var v = el.value.trim().replace(/,/g, "").replace(/−/g, "-"); return v === "" ? NaN : Number(v); }

  // price per 100 of face on a coupon date, just after a payment; y and c are annual, as decimals and percent of face
  function bond(c, y, years, f) {
    var N = Math.round(years * f), base = 1 + y / f, P = 0, slope = 0, rows = [];
    for (var i = 1; i <= N; i++) {
      var cf = c / f + (i === N ? 100 : 0), pv = cf / Math.pow(base, i);
      P += pv; slope += (i / f) * cf / Math.pow(base, i + 1);
      rows.push({ i: i, t: i / f, cf: cf, pv: pv });
    }
    return { price: P, md: slope / P, rows: rows };
  }

  // ------------------------------------------------------------ bond lab
  function bondLab(el) {
    var id = "bl" + Math.random().toString(36).slice(2, 7);
    function f(name, lab, val, extra) { return '<label class="f">' + lab + '<input inputmode="decimal" id="' + id + name + '" value="' + val + '" autocomplete="off"' + (extra || "") + "></label>"; }
    el.className = "lab";
    el.innerHTML = '<fieldset><legend>The bond</legend><div class="lgrid">' + f("face", "Face value ($)", "10,000,000") + f("cpn", "Coupon (% a year)", "4") + f("mat", "Maturity (years)", "10") +
      '<label class="f">Payments a year<select id="' + id + 'freq"><option value="1">1</option><option value="2" selected>2</option><option value="4">4</option></select></label>' + f("yld", "Yield (% a year)", "4") + f("shock", "Yield change (bp)", "25") + "</div></fieldset>" +
      '<fieldset><legend>Try a yield change</legend><div class="chips">' + [-100, -25, -1, 1, 25, 100].map(function (b) { return '<button type="button" data-bp="' + b + '">' + (b > 0 ? "+" : "−") + Math.abs(b) + " bp</button>"; }).join("") + "</div></fieldset>" +
      '<div class="opt"><label><input type="checkbox" id="' + id + 'hide"> Hide the results so I can predict first</label></div>' +
      '<p class="err" role="alert"></p><div class="res" aria-live="polite"></div>' +
      '<p class="note">Valued on a coupon date, just after a payment, so there is no accrued interest. The yield compounds as often as the bond pays. With a coupon of zero, the number of payments a year sets the compounding only. Negative yields work as long as one plus the yield per period stays positive.</p>';
    var g = function (n) { return document.getElementById(id + n); }, err = $(".err", el), res = $(".res", el), shown = true;
    function fail(msg, field) { err.textContent = msg; res.innerHTML = ""; $$("input", el).forEach(function (i) { i.removeAttribute("aria-invalid"); }); if (field) g(field).setAttribute("aria-invalid", "true"); }
    function run() {
      var face = num(g("face")), c = num(g("cpn")), yrs = num(g("mat")), fr = Number(g("freq").value), y = num(g("yld")), bp = num(g("shock"));
      $$("input", el).forEach(function (i) { i.removeAttribute("aria-invalid"); });
      if (!isFinite(face) || face <= 0) return fail("Enter a face value above zero, in dollars.", "face");
      if (!isFinite(c) || c < 0) return fail("Enter a coupon of zero or more, as a percent of face per year.", "cpn");
      if (!isFinite(yrs) || yrs <= 0) return fail("Enter a maturity above zero, in years.", "mat");
      var N = yrs * fr;
      if (Math.abs(N - Math.round(N)) > 1e-9) { var lo = Math.floor(N) / fr, hi = Math.ceil(N) / fr; return fail("With " + fr + (fr === 1 ? " payment" : " payments") + " a year, the maturity has to be a whole number of periods. Try " + (lo > 0 ? lo + " or " : "") + hi + " years.", "mat"); }
      if (Math.round(N) > 400) return fail("That is more than 400 payments. Shorten the maturity or lower the payments a year.", "mat");
      if (!isFinite(y)) return fail("Enter a yield, as a percent per year. It can be negative.", "yld");
      if (1 + y / 100 / fr <= 0) return fail("The discount base, one plus the yield per period, must be positive. A yield of " + y + "% with " + fr + (fr === 1 ? " payment" : " payments") + " a year makes it " + (1 + y / 100 / fr).toFixed(4) + ", so the price is not defined.", "yld");
      if (!isFinite(bp)) return fail("Enter a yield change in basis points, such as 25 or −25.", "shock");
      var y1 = y / 100 + bp / 1e4;
      if (1 + y1 / fr <= 0) return fail("After that change, one plus the yield per period would not be positive. Use a smaller fall in yield.", "shock");
      err.textContent = "";
      $$("[data-bp]", el).forEach(function (b) { b.setAttribute("aria-pressed", Number(b.getAttribute("data-bp")) === bp ? "true" : "false"); });
      if (!shown) { res.innerHTML = '<div class="hidden-out">Will the value rise or fall? Will the exact change be better or worse for the holder than DV01 × the move?<br><button type="button" class="btn">Show the results</button></div>'; $("button", res).addEventListener("click", function () { shown = true; g("hide").checked = false; run(); }); return; }
      var b0 = bond(c, y / 100, yrs, fr), b1 = bond(c, y1, yrs, fr), units = face / 100, mv = b0.price * units;
      var dv = b0.md * mv * 1e-4, up = bond(c, y / 100 + 1e-4, yrs, fr).price, dn = (1 + (y / 100 - 1e-4) / fr > 0) ? bond(c, y / 100 - 1e-4, yrs, fr).price : NaN;
      var dv2 = isFinite(dn) ? (dn - up) / 2 * units : NaN, exact = (b1.price - b0.price) * units, est = -dv * bp, diff = exact - est;
      function row(k, v, c_) { return "<div><dt>" + k + "</dt><dd" + (c_ ? ' class="' + c_ + '"' : "") + ">" + v + "</dd></div>"; }
      var h = '<dl class="out">' + row("Price per $100 of face", b0.price.toFixed(6)) + row("Market value", money(mv)) + row("Modified duration", b0.md.toFixed(4)) + row("DV01, from duration", money(dv, 2)) + row("DV01, repricing ±1 bp", isFinite(dv2) ? money(dv2, 2) : "n/a") +
        row("Price after " + (bp > 0 ? "+" : bp < 0 ? "−" : "") + Math.abs(bp) + " bp", b1.price.toFixed(6)) + row("Exact change in value", signed(exact), cls(exact)) + row("Estimate: −DV01 × move", signed(est), cls(est)) + row("Exact minus estimate", signed(diff), cls(diff)) + "</dl>";
      h += "<details><summary>The " + b0.rows.length + (b0.rows.length === 1 ? " cash flow" : " cash flows") + '</summary><div class="tw" data-scroll tabindex="0" role="region" aria-label="Cash flows"><table><thead><tr><th class="n">Payment</th><th class="n">Years from now</th><th class="n">Cash per $100</th><th class="n">Value today</th></tr></thead><tbody>' +
        b0.rows.map(function (r) { return '<tr><td class="n">' + r.i + '</td><td class="n">' + r.t.toFixed(2) + '</td><td class="n">' + r.cf.toFixed(4) + '</td><td class="n">' + r.pv.toFixed(6) + "</td></tr>"; }).join("") +
        '</tbody><tfoot><tr><td class="n" colspan="3">Price</td><td class="n">' + b0.price.toFixed(6) + "</td></tr></tfoot></table></div></details>";
      var open = $("details", res) && $("details", res).open;
      res.innerHTML = h; if (open) $("details", res).open = true;
    }
    $$("input,select", el).forEach(function (i) { i.addEventListener("input", run); i.addEventListener("change", run); });
    $$("[data-bp]", el).forEach(function (b) { b.addEventListener("click", function () { g("shock").value = b.getAttribute("data-bp"); run(); }); });
    g("hide").addEventListener("change", function () { shown = !g("hide").checked; run(); });
    run();
  }

  // ------------------------------------------------------------ curve lab
  var PRESETS = [["Parallel sell-off", 10, 10], ["Bull steepening", -20, -5], ["Bear steepening", 5, 20], ["Bull flattening", -5, -20], ["Bear flattening", 20, 5]];
  function curveLab(el) {
    var id = "cl" + Math.random().toString(36).slice(2, 7), K10 = 820, K2 = 190, F10 = 10, rev = false;
    el.className = "lab";
    el.innerHTML = '<fieldset><legend>Size of the two-year leg, against $10 million of the ten-year</legend><div class="opt">' +
      '<label><input type="radio" name="' + id + 'h" value="equal"> Equal face: $10 million</label>' +
      '<label><input type="radio" name="' + id + 'h" value="match" checked> Matched DV01: $43.158 million</label>' +
      '<label><input type="radio" name="' + id + 'h" value="custom"> Custom</label><label class="vh" for="' + id + 'cf">Custom face of the two-year leg, in millions of dollars</label><input type="number" id="' + id + 'cf" value="43" min="0" step="0.5" inputmode="decimal"><span>$ million</span></div></fieldset>' +
      '<fieldset><legend>The move, in basis points</legend><div class="chips">' + PRESETS.map(function (p, i) { return '<button type="button" data-p="' + i + '">' + p[0] + "</button>"; }).join("") + '</div><div class="lgrid" style="margin-top:12px"><label class="f">Two-year yield change (bp)<input inputmode="decimal" id="' + id + 'd2" value="-20"></label><label class="f">Ten-year yield change (bp)<input inputmode="decimal" id="' + id + 'd10" value="-5"></label></div></fieldset>' +
      '<div class="opt"><button type="button" class="btn" id="' + id + 'rev">Reverse the positions</button><span id="' + id + 'pos"></span></div>' +
      '<p class="err" role="alert"></p><div class="res" aria-live="polite"></div>' +
      '<p class="note">Uses the rounded desk numbers from this chapter: $820 per basis point for each $1 million of the ten-year and $190 for each $1 million of the two-year, held constant. Estimates are first-order and leave out convexity, carry, financing and costs. The starting yields in the picture, 4.20% and 4.50%, are illustrative.</p>';
    var g = function (n) { return document.getElementById(id + n); }, err = $(".err", el), res = $(".res", el);
    function run() {
      var mode = ($('input[name="' + id + 'h"]:checked', el) || {}).value, d2 = num(g("d2")), d10 = num(g("d10"));
      var f2 = mode === "equal" ? 10 : mode === "match" ? F10 * K10 / K2 : Number(g("cf").value);
      g("cf").disabled = mode !== "custom";
      if (mode === "custom" && (!isFinite(f2) || f2 < 0)) { err.textContent = "Enter the face of the two-year leg in millions of dollars, zero or more."; res.innerHTML = ""; return; }
      if (!isFinite(d2) || !isFinite(d10)) { err.textContent = "Enter both yield changes in basis points, such as −20 and −5."; res.innerHTML = ""; return; }
      err.textContent = "";
      var s10 = rev ? -1 : 1, s2 = -s10, dv10 = F10 * K10, dv2 = f2 * K2;
      var p10 = -s10 * dv10 * d10, p2 = -s2 * dv2 * d2, tot = p10 + p2, net = s10 * dv10 + s2 * dv2, slope = d10 - d2;
      g("pos").textContent = (s10 > 0 ? "Long" : "Short") + " the ten-year, " + (s2 > 0 ? "long" : "short") + " the two-year";
      $$("[data-p]", el).forEach(function (b) { var p = PRESETS[Number(b.getAttribute("data-p"))]; b.setAttribute("aria-pressed", p[1] === d2 && p[2] === d10 ? "true" : "false"); });
      function bpTxt(v) { return (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v) + " bp"; }
      function leg(name, s, face, dv, d, p) { return "<tr><td>" + name + "<small>" + (s > 0 ? "Long " : "Short ") + "$" + (Math.round(face * 1000) / 1000) + 'm</small></td><td class="n">' + money(dv) + '</td><td class="n">' + bpTxt(d) + '</td><td class="n ' + cls(p) + '">' + signed(p) + "</td></tr>"; }
      var h = '<div class="tw" data-scroll><table class="legs"><thead><tr><th>Leg</th><th class="n">DV01</th><th class="n">Move</th><th class="n">Profit or loss</th></tr></thead><tbody>' +
        leg("Ten-year", s10, F10, dv10, d10, p10) + leg("Two-year", s2, f2, dv2, d2, p2) + '</tbody><tfoot><tr><td colspan="3">Total, before costs and carry</td><td class="n ' + cls(tot) + '">' + signed(tot) + "</td></tr></tfoot></table></div>";
      h += '<p class="sum">Gap between the ten-year and two-year yields: <b>' + (slope === 0 ? "unchanged" : bpTxt(slope) + (slope > 0 ? ", steeper" : ", flatter")) + "</b>. Risk left to a parallel move: <b>" + (Math.abs(net) < 0.5 ? "none" : (net > 0 ? "long " : "short ") + money(Math.abs(net)) + " per bp") + "</b>" + (Math.abs(net) < 0.5 ? "" : ", so the book " + (net > 0 ? "loses" : "gains") + " that much for each basis point both yields rise") + ".</p>";
      h += slopeFig(4.20, 4.50, d2, d10);
      res.innerHTML = h;
    }
    function slopeFig(b2, b10, d2, d10) {
      var a2 = b2 + d2 / 100, a10 = b10 + d10 / 100, lo = Math.min(b2, b10, a2, a10) - 0.12, hi = Math.max(b2, b10, a2, a10) + 0.12, W = 440, H = 200, T = 24, B = 40, xa = 130, xb = 320;
      function Y(v) { return T + (hi - v) / (hi - lo) * (H - T - B); }
      var up2 = a2 >= b2, up10 = a10 >= b10;
      var s = '<figure class="fig"><div class="fig-box"><svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Two-year yield ' + b2.toFixed(2) + "% before and " + a2.toFixed(2) + "% after; ten-year yield " + b10.toFixed(2) + "% before and " + a10.toFixed(2) + '% after">';
      s += '<path class="l1 dash" d="M' + xa + " " + Y(b2).toFixed(1) + " L" + xb + " " + Y(b10).toFixed(1) + '"/><path class="l1" d="M' + xa + " " + Y(a2).toFixed(1) + " L" + xb + " " + Y(a10).toFixed(1) + '"/>';
      s += '<circle class="hollow" cx="' + xa + '" cy="' + Y(b2).toFixed(1) + '" r="5"/><circle class="hollow" cx="' + xb + '" cy="' + Y(b10).toFixed(1) + '" r="5"/><circle class="dot" cx="' + xa + '" cy="' + Y(a2).toFixed(1) + '" r="5"/><circle class="dot" cx="' + xb + '" cy="' + Y(a10).toFixed(1) + '" r="5"/>';
      s += '<text x="' + (xa - 12) + '" y="' + (Y(b2) + (up2 ? 16 : -8)).toFixed(1) + '" text-anchor="end">Before ' + b2.toFixed(2) + '%</text><text class="b" x="' + (xa - 12) + '" y="' + (Y(a2) + (up2 ? -8 : 16)).toFixed(1) + '" text-anchor="end">After ' + a2.toFixed(2) + "%</text>";
      s += '<text x="' + (xb + 12) + '" y="' + (Y(b10) + (up10 ? 16 : -8)).toFixed(1) + '">Before ' + b10.toFixed(2) + '%</text><text class="b" x="' + (xb + 12) + '" y="' + (Y(a10) + (up10 ? -8 : 16)).toFixed(1) + '">After ' + a10.toFixed(2) + "%</text>";
      s += '<text class="mu" x="' + xa + '" y="' + (H - 12) + '" text-anchor="middle">Two-year</text><text class="mu" x="' + xb + '" y="' + (H - 12) + '" text-anchor="middle">Ten-year</text></svg></div><figcaption>Hollow markers and the dashed line are before the move; filled markers and the solid line are after. Each line joins two observed points only.</figcaption></figure>';
      return s;
    }
    $$("input", el).forEach(function (i) { i.addEventListener("input", run); i.addEventListener("change", run); });
    $$("[data-p]", el).forEach(function (b) { b.addEventListener("click", function () { var p = PRESETS[Number(b.getAttribute("data-p"))]; g("d2").value = p[1]; g("d10").value = p[2]; run(); }); });
    g("rev").addEventListener("click", function () { rev = !rev; run(); });
    run();
  }

  // ------------------------------------------------------------ meeting-month lab
  function monthLab(el) {
    var id = "ml" + Math.random().toString(36).slice(2, 7);
    function f(name, lab, val) { return '<label class="f">' + lab + '<input inputmode="decimal" id="' + id + name + '" value="' + val + '" autocomplete="off"></label>'; }
    el.className = "lab";
    el.innerHTML = '<fieldset><legend>The contract and the calendar</legend><div class="lgrid">' + f("px", "Contract price", "95.90") + f("days", "Days in the month", "30") + f("old", "Days at the current rate", "15") + f("r0", "Current effective rate (%)", "4.00") + f("step", "Size of one move (bp)", "25") + "</div></fieldset>" +
      '<fieldset><legend>Try</legend><div class="chips"><button type="button" data-set="95.90,30,15,4.00">The chapter: 95.90</button><button type="button" data-set="96.10,30,15,4.00">A cut: 96.10</button><button type="button" data-set="95.90,30,20,4.00">Meeting on day 20</button><button type="button" data-set="95.98,30,27,4.00">Meeting on day 27</button></div></fieldset>' +
      '<p class="err" role="alert"></p><div class="res" aria-live="polite"></div>' +
      '<p class="note">A stylized contract: every calendar day counts equally, the effective rate sits exactly at the current rate before the decision and moves one for one with it afterwards, only a hold or one move of the chosen size is possible, and the price holds no risk adjustment. The result is a market-implied weight under those assumptions.</p>';
    var g = function (n) { return document.getElementById(id + n); }, err = $(".err", el), res = $(".res", el);
    function fail(msg, field) { err.textContent = msg; res.innerHTML = ""; if (field) g(field).setAttribute("aria-invalid", "true"); }
    function run() {
      var px = num(g("px")), D = num(g("days")), N = num(g("old")), r0 = num(g("r0")), step = num(g("step"));
      $$("input", el).forEach(function (i) { i.removeAttribute("aria-invalid"); });
      if (!isFinite(px) || px <= 0 || px > 110) return fail("Enter a contract price, such as 95.90. It is 100 minus an interest rate in percent.", "px");
      if (!isFinite(D) || D !== Math.round(D) || D < 28 || D > 31) return fail("A month has 28 to 31 days. Enter a whole number.", "days");
      if (!isFinite(N) || N !== Math.round(N) || N < 0) return fail("Enter the number of days at the current rate as a whole number, zero or more.", "old");
      if (N >= D) return fail("No days are left after the decision" + (N > D ? ": that is more days than the month has" : "") + ". Dividing by zero days has no answer, and this month's contract then says nothing about the decision. Use the next month's contract.", "old");
      if (!isFinite(r0)) return fail("Enter the current effective rate in percent, such as 4.00.", "r0");
      if (!isFinite(step) || step <= 0) return fail("Enter the size of one move in basis points, above zero. 25 is usual.", "step");
      err.textContent = "";
      $$("[data-set]", el).forEach(function (b) { var s = b.getAttribute("data-set").split(","); b.setAttribute("aria-pressed", Number(s[0]) === px && Number(s[1]) === D && Number(s[2]) === N && Number(s[3]) === r0 ? "true" : "false"); });
      var M = D - N, avg = 100 - px, after = (D * avg - N * r0) / M, move = (after - r0) * 100, w = Math.abs(move) / step, dir = move >= 0 ? "rise" : "cut";
      var near0 = Math.abs(move) < 0.005;
      function row(k, v) { return "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>"; }
      var h = '<div class="strip" role="img" aria-label="' + N + " days at the current rate, then " + M + ' days after the decision">';
      for (var i = 0; i < D; i++) h += "<i" + (i < N ? "" : ' class="new"') + "></i>";
      h += '</div><dl class="out">' + row("Implied average for the month", avg.toFixed(3) + "%") + row("Days before and after", N + " and " + M) + row("Rate the remaining days need", after.toFixed(3) + "%") + row("Implied move", (near0 ? "0.0" : (move > 0 ? "+" : "−") + Math.abs(move).toFixed(1)) + " bp") + "</dl>";
      var hold = 100 - r0, mv = 100 - (N * r0 + M * (r0 + (move >= 0 ? 1 : -1) * step / 100)) / D;
      if (near0) h += '<p class="sum">The price implies <b>no change</b>: the whole weight is on a hold.</p>';
      else if (w <= 1.0000001) h += '<p class="sum">With only a hold or one ' + dir + " of " + step + " bp possible, the price puts <b>" + (w * 100).toFixed(1) + "% on a " + dir + "</b> and " + ((1 - w) * 100).toFixed(1) + "% on a hold. The contract would settle at " + hold.toFixed(3) + " on a hold and " + mv.toFixed(3) + " on a " + dir + ".</p>";
      else h += '<p class="sum"><b>The two-outcome reading fails here.</b> One ' + dir + " of " + step + " bp would need a weight of " + (w * 100).toFixed(0) + "%, which is impossible. The price asks the remaining " + M + " days for a " + Math.abs(move).toFixed(1) + " bp " + dir + ", more than one move of that size. Either a larger move is partly priced, the price holds a risk adjustment, or the rate before the decision is not what was entered.</p>";
      if (M <= 5 && !near0) h += '<p class="sum">Only ' + M + (M === 1 ? " day is" : " days are") + " left after the decision, so a hold and a move settle just " + (Math.abs(hold - mv) * 100).toFixed(1) + " bp apart. The next month's contract is the better guide.</p>";
      res.innerHTML = h;
    }
    $$("input", el).forEach(function (i) { i.addEventListener("input", run); });
    $$("[data-set]", el).forEach(function (b) { b.addEventListener("click", function () { var s = b.getAttribute("data-set").split(","); g("px").value = s[0]; g("days").value = s[1]; g("old").value = s[2]; g("r0").value = s[3]; run(); }); });
    run();
  }

  // ------------------------------------------------------------ a case told one fact at a time
  function reveal(box) {
    var facts = $$(".fact", box), shown = 1;
    if (facts.length < 2) return;
    var bar = document.createElement("div"); bar.className = "reveal-bar";
    bar.innerHTML = '<button type="button" class="btn pri"></button><button type="button" class="btn" hidden>Start again</button><span role="status"></span>';
    box.appendChild(bar);
    var next = bar.children[0], again = bar.children[1], st = bar.children[2];
    function show(focus) {
      facts.forEach(function (f, i) { f.hidden = i >= shown; });
      next.hidden = shown >= facts.length; again.hidden = shown < 2;
      next.textContent = "Show fact " + (shown + 1) + " of " + facts.length;
      st.textContent = shown >= facts.length ? "All " + facts.length + " facts are showing." : "";
      if (focus) { var f = facts[shown - 1]; f.setAttribute("tabindex", "-1"); try { f.focus({ preventScroll: true }); } catch (e) {} f.scrollIntoView({ block: "nearest" }); }
    }
    next.addEventListener("click", function () { shown++; show(true); });
    again.addEventListener("click", function () { shown = 1; show(true); });
    show(false);
  }

  // ------------------------------------------------------------ start
  function draw() { if (spyOff) { spyOff(); spyOff = null; } if (at.chapter) chapter(byId[at.chapter]); else home(); }
  at = readUrl();
  draw();
  window.STUDY_API = { search: search, bond: bond };
})();

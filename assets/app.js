(function () {
  "use strict";
  var D = window.TRACKER || {};
  var page = document.body.dataset.page;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ---- storage (per browser; never throws)
  var mem = {};
  function load(k, fallback) {
    try { var v = localStorage.getItem("rt:" + k); return v ? JSON.parse(v) : fallback; }
    catch (e) { return k in mem ? mem[k] : fallback; }
  }
  function save(k, v) {
    mem[k] = v;
    try { localStorage.setItem("rt:" + k, JSON.stringify(v)); } catch (e) { /* private mode */ }
  }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function fromIso(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function short(d) { return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear(); }
  var now = new Date(); var today = iso(now);
  var ARROW = '<svg aria-hidden="true" viewBox="0 0 12 12" width="11" height="11"><path d="M3.5 2.5h6v6M9.5 2.5 2.5 9.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ---- ticks that overlay the published state
  function isDone(kind, item) { var o = load(kind, {}); var k = hash(item.t); return k in o ? o[k] : !!item.d; }
  function setDone(kind, item, v) { var o = load(kind, {}); o[hash(item.t)] = v; save(kind, o); }

  function lead(t) {
    var i = t.indexOf(". ");
    return i < 0 ? "<b>" + t + "</b>" : "<b>" + t.slice(0, i + 1) + '</b> <span class="rest">' + t.slice(i + 2) + "</span>";
  }
  function checkRow(html, checked, onChange, extra) {
    var li = document.createElement("li");
    if (checked) li.className = "is-done";
    var id = "c" + Math.random().toString(36).slice(2, 9);
    li.innerHTML = '<label for="' + id + '"><input type="checkbox" id="' + id + '"' + (checked ? " checked" : "") + '><span class="t">' + html + "</span></label>" + (extra || "");
    $("input", li).addEventListener("change", function (e) { li.classList.toggle("is-done", e.target.checked); onChange(e.target.checked); });
    return li;
  }


  // ---- the daily list for any date (Today and the calendar share the same ticks)
  function dayState(d) { return load("d:" + d, {}); }
  function dayCount(d) { var s = dayState(d); return D.daily.filter(function (it) { return s[it.id]; }).length; }
  function markStreak(d) {
    var days = load("streak", []), i = days.indexOf(d), all = dayCount(d) === D.daily.length;
    if (all && i < 0) days.push(d);
    if (!all && i >= 0) days.splice(i, 1);
    save("streak", days.slice(-400));
  }
  function mondayOf(d) { var m = new Date(d); m.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return m; }
  function fillDaily(ul, d, after) {
    var st = dayState(d);
    D.daily.forEach(function (it) {
      var extra = '<span class="min">' + esc(it.min) + "</span>" + (it.u ? '<a class="go" href="' + it.u + '" target="_blank" rel="noopener">' + esc(it.a) + ARROW + "</a>" : "");
      ul.appendChild(checkRow(esc(it.t), !!st[it.id], function (v) { st[it.id] = v; save("d:" + d, st); markStreak(d); if (after) after(); }, extra));
    });
  }
  function fillWeekly(ul, d) {
    var key = "w:" + iso(mondayOf(fromIso(d))), st = load(key, {});
    D.weekly.forEach(function (it) {
      var extra = '<span class="min">' + esc(it.min) + "</span>" + (it.u ? '<a class="go" href="' + it.u + '">' + esc(it.a) + "</a>" : "");
      ul.appendChild(checkRow(esc(it.t), !!st[it.id], function (v) { st[it.id] = v; save(key, st); }, extra));
    });
  }

  // ---- tables: labels for the stacked phone layout, track tags
  function dressTables(root) {
    $$(".tw", root).forEach(function (tw) {
      var t = $("table", tw); if (!t) return;
      var heads = $$("thead th", t).map(function (th) { return th.textContent.trim(); });
      if (!tw.hasAttribute("data-scroll")) tw.classList.add("stack");
      var trackCol = heads.length > 1 && heads[heads.length - 1] === "Track" ? heads.length - 1 : -1;
      $$("tbody tr", t).forEach(function (tr) {
        $$("td", tr).forEach(function (td, i) {
          if (heads[i]) td.setAttribute("data-l", heads[i]);
          if (i === trackCol) {
            var v = td.textContent.trim();
            td.innerHTML = '<span class="tag ' + (v === "Bank" ? "bank" : v === "Bridgewater" ? "bw" : "") + '">' + esc(v) + "</span>";
          }
        });
      });
    });
  }

  function table(heads, rows, numeric) {
    var h = "<table><thead><tr>" + heads.map(function (x, i) { return "<th" + (numeric && numeric[i] ? ' class="n"' : "") + ">" + esc(x) + "</th>"; }).join("") + "</tr></thead><tbody>";
    rows.forEach(function (r) { h += "<tr>" + r.map(function (c, i) { return "<td" + (numeric && numeric[i] ? ' class="n"' : "") + ">" + c + "</td>"; }).join("") + "</tr>"; });
    return h + "</tbody></table>";
  }

  // ---- side nav: mark the section in view, open a closed section on arrival
  function spy() {
    var links = $$(".toc a"); if (!links.length) return;
    var map = {}; links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var targets = Object.keys(map).map(function (id) { return document.getElementById(id); }).filter(Boolean);
    function pick() {
      var best = targets[0];
      targets.forEach(function (el) { if (!el.classList.contains("hide") && el.getBoundingClientRect().top < 130) best = el; });
      links.forEach(function (a) { a.classList.toggle("on", best && a === map[best.id]); });
    }
    var tick = false;
    window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(function () { pick(); tick = false; }); } }, { passive: true });
    pick();
  }
  function openHash() {
    var id = location.hash.slice(1); if (!id) return;
    var el = document.getElementById(id); if (!el) return;
    var d = el.tagName === "DETAILS" ? el : el.closest("details");
    if (d && !d.open) { d.open = true; el.scrollIntoView(); }
  }
  window.addEventListener("hashchange", openHash);

  // ---- numbers shared by Today and Log
  function zetaStats() {
    var z = D.zeta || []; if (!z.length) return null;
    var best = Math.max.apply(null, z.map(function (r) { return r.score; }));
    var lastDay = z[z.length - 1].day;
    var last = z.filter(function (r) { return r.day === lastDay; }).map(function (r) { return r.score; });
    var avg = Math.round(last.reduce(function (a, b) { return a + b; }, 0) / last.length);
    return { best: best, lastDay: lastDay, last: last, avg: avg, n: z.length };
  }
  function relearnSplit() {
    var open = [], done = [];
    (D.relearn || []).forEach(function (it) { (isDone("rl", it) ? done : open).push(it); });
    return { open: open, done: done };
  }
  var PHASE_END = ["2027-01-31", "2027-04-30", "2027-05-31", "2027-08-31", "2028-03-31"];
  function currentPhase() { for (var i = 0; i < PHASE_END.length; i++) if (today <= PHASE_END[i]) return i; return PHASE_END.length - 1; }
  function phaseCount(p) { var n = p.items.filter(function (it) { return isDone("ms", it); }).length; return { done: n, all: p.items.length }; }

  // =================================================================== Today
  function renderToday() {
    $("#today-date").textContent = DAYS[now.getDay()] + ", " + short(now);
    var dKey = "d:" + today, dState = load(dKey, {});
    var list = $("#daily");
    function meter() {
      var n = D.daily.filter(function (it) { return dState[it.id]; }).length;
      var days = load("streak", []);
      var i = days.indexOf(today);
      if (n === D.daily.length && i < 0) days.push(today);
      if (n < D.daily.length && i >= 0) days.splice(i, 1);
      days = days.slice(-400); save("streak", days);
      var run = 0, cur = new Date(now);
      if (days.indexOf(today) < 0) cur.setDate(cur.getDate() - 1);
      while (days.indexOf(iso(cur)) >= 0) { run++; cur.setDate(cur.getDate() - 1); }
      var m = n === D.daily.length ? '<span class="all">All done today.</span>' : "<b>" + n + " of " + D.daily.length + "</b> done today.";
      if (run > 1) m += " " + run + "-day streak.";
      $("#daily-meter").innerHTML = m;
    }
    D.daily.forEach(function (it) {
      var extra = '<span class="min">' + esc(it.min) + "</span>" + (it.u ? '<a class="go" href="' + it.u + '" target="_blank" rel="noopener">' + esc(it.a) + ARROW + "</a>" : "");
      list.appendChild(checkRow(esc(it.t), !!dState[it.id], function (v) { dState[it.id] = v; save(dKey, dState); meter(); }, extra));
    });
    meter();

    var mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    var sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    $("#week-range").textContent = mon.getDate() + " " + MONTHS[mon.getMonth()] + " to " + sun.getDate() + " " + MONTHS[sun.getMonth()];
    var wKey = "w:" + iso(mon), wState = load(wKey, {});
    D.weekly.forEach(function (it) {
      var extra = '<span class="min">' + esc(it.min) + "</span>" + (it.u ? '<a class="go" href="' + it.u + '">' + esc(it.a) + "</a>" : "");
      $("#weekly").appendChild(checkRow(esc(it.t), !!wState[it.id], function (v) { wState[it.id] = v; save(wKey, wState); }, extra));
    });

    var ol = $("#open-relearn");
    function relearn() {
      ol.innerHTML = "";
      var s = relearnSplit();
      if (!s.open.length) { ol.innerHTML = '<li class="empty">Nothing open. New misses from the weekly review land here.</li>'; }
      s.open.forEach(function (it) { ol.appendChild(checkRow(lead(it.t), false, function (v) { setDone("rl", it, v); stand(); })); });
    }
    relearn();

    if (D.notice) { var nt = $("#notice"); nt.textContent = D.notice; nt.hidden = false; }
    var up = (D.calendar || []).filter(function (x) { return (x.e || x.d) >= today; }).sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; }).slice(0, 6);
    $("#dates").innerHTML = up.map(function (x, i) {
      var d = fromIso(x.d), days = Math.round((d - fromIso(today)) / 864e5);
      var label = x.approx || (x.e ? d.getDate() + " " + MONTHS[d.getMonth()] + " to " + fromIso(x.e).getDate() + " " + MONTHS[fromIso(x.e).getMonth()] : short(d));
      var inTxt = days < 0 ? "under way" : days === 0 ? "today" : days === 1 ? "tomorrow" : x.approx ? (days < 45 ? "in about " + Math.max(1, Math.round(days / 7)) + " weeks" : "in about " + Math.round(days / 30) + " months") : days < 60 ? "in " + days + " days" : "in about " + Math.round(days / 30) + " months";
      return '<li' + (i === 0 ? ' class="next"' : "") + '><time datetime="' + x.d + '">' + esc(label) + '</time><span>' + esc(x.t) + '<span class="in">' + inTxt + "</span></span></li>";
    }).join("") || '<li><span>No dates set.</span></li>';

    function stand() {
      var z = zetaStats(), e = D.eighty || [], s = relearnSplit(), p = D.phases[currentPhase()], pc = phaseCount(p);
      var ebest = e.length ? Math.max.apply(null, e.map(function (r) { return r.net; })) : null;
      var rows = [];
      if (z) rows.push(["Zetamac", "Best " + z.best + "<small>" + z.lastDay + ": " + z.last.join(", ") + "</small>"]);
      if (e.length) rows.push(["80-in-8", "Best " + ebest + "<small>" + e[0].day + ": " + e[0].net + "</small>"]);
      rows.push(["Relearn", s.open.length + " open<small>of " + (s.open.length + s.done.length) + "</small>"]);
      rows.push([p.n, pc.done + " of " + pc.all + " milestones<small>" + esc(p.when) + "</small>"]);
      rows.push(["Know cold", "Sections reviewed<small>" + esc(D.aims.sections) + "</small>"]);
      rows.push(["Notes", D.aims.notes + " market notes<small>" + (D.forecasts || []).length + " forecasts logged</small>"]);
      $("#stand").innerHTML = rows.map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + r[1] + "</dd>"; }).join("");
    }
    stand();
  }

  // ==================================================================== Plan
  function renderPlan() {
    var cur = currentPhase(), strip = $("#strip"), list = $("#phase-list");
    function drawStrip() {
      strip.innerHTML = D.phases.map(function (p, i) {
        var c = phaseCount(p), pct = c.all ? Math.round(100 * c.done / c.all) : 0;
        return '<li' + (i === cur ? ' class="now"' : "") + '><a href="#' + p.id + '"><span class="pn">' + esc(p.name) + '</span><span class="pw">' + esc(p.when) + '</span><span class="pc">' + c.done + " of " + c.all + (i === cur ? " · now" : "") + '</span><span class="pb"><i style="width:' + pct + '%"></i></span></a></li>';
      }).join("");
    }
    D.phases.forEach(function (p, i) {
      var d = document.createElement("details"); d.className = "phase"; d.id = p.id; d.open = i === cur;
      var c = phaseCount(p);
      d.innerHTML = "<summary><span>" + esc(p.n + ": " + p.name) + '</span><span class="pw">' + esc(p.when) + '</span><span class="pc">' + c.done + " of " + c.all + '</span></summary><ul class="checks plain"></ul>';
      var ul = $("ul", d);
      p.items.forEach(function (it) {
        ul.appendChild(checkRow(it.t, isDone("ms", it), function (v) { setDone("ms", it, v); var n = phaseCount(p); $(".pc", d).textContent = n.done + " of " + n.all; drawStrip(); }));
      });
      list.appendChild(d);
    });
    drawStrip();

    var P = D.programs, h = '<div class="plist">';
    function link(x) { return x.u ? '<a href="' + x.u + '" target="_blank" rel="noopener">' + esc(x.n) + "</a>" : esc(x.n); }
    h += "<h3>Opening soon</h3><div class='tw'>" + table(["Program", "When", "Opens"], P.soon.map(function (x) { return [link(x), esc(x.when), esc(x.opens)]; })) + "</div>";
    h += "<h3>Enrolled</h3><div class='tw'>" + table(["Program", "When"], P.enrolled.map(function (x) { return [link(x), esc(x.when)]; })) + "</div>";
    h += "<h3>Later</h3><div class='tw'>" + table(["Program", "For", "Opens"], P.later.map(function (x) { return [link(x), esc(x.when), esc(x.opens)]; })) + "</div></div>";
    $("#program-list").innerHTML = h;
  }

  // ===================================================================== Log
  function zetaChart() {
    var plot = $("#zeta-plot");
    var z = D.zeta, st = zetaStats(), W = Math.max(300, Math.round(plot.clientWidth || 760)), H = W < 520 ? 220 : 250, L = 34, R = 18, T = 22, B = 34;
    var narrow = W < 520;
    $("#zeta-title").textContent = "Zetamac best is " + st.best + "; " + st.lastDay + " averaged " + st.avg;
    $("#zeta-sub").textContent = "Default settings, 120 seconds · " + st.n + " runs";
    var lo = Math.floor((Math.min.apply(null, z.map(function (r) { return r.score; })) - 3) / 10) * 10;
    var hi = Math.ceil((st.best + 3) / 10) * 10;
    var y = function (v) { return T + (H - T - B) * (1 - (v - lo) / (hi - lo)); };
    var days = []; z.forEach(function (r) { if (days.indexOf(r.day) < 0) days.push(r.day); });
    var step = (W - L - R - 24) / (z.length - 1 + (days.length - 1) * 0.6);
    var pts = z.map(function (r, i) { return { r: r, x: L + 14 + i * step + days.indexOf(r.day) * step * 0.6, y: y(r.score) }; });
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Zetamac scores by run, grouped by day. Best ' + st.best + '.">';
    for (var g = lo; g <= hi; g += 10) s += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(g) + '" y2="' + y(g) + '"/><text x="' + (L - 8) + '" y="' + (y(g) + 4) + '" text-anchor="end">' + g + "</text>";
    var base = z[0].score;
    s += '<line class="ref" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(base) + '" y2="' + y(base) + '"/>';
    days.forEach(function (d) {
      var dp = pts.filter(function (p) { return p.r.day === d; });
      s += '<polyline class="ln" points="' + dp.map(function (p) { return p.x.toFixed(1) + "," + p.y.toFixed(1); }).join(" ") + '"/>';
      var mid = dp.reduce(function (a, p) { return a + p.x; }, 0) / dp.length;
      s += '<text x="' + mid.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + esc(narrow ? d.split(" ")[0] : d) + "</text>";
    });
    var bestIdx = -1; pts.forEach(function (p, i) { if (p.r.score === st.best) bestIdx = i; });
    pts.forEach(function (p, i) {
      var hiP = i === bestIdx || i === pts.length - 1;
      s += '<g tabindex="0" data-i="' + i + '"><circle class="pt' + (hiP ? " hi" : "") + '" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (narrow ? 4.5 : 5.5) + '"/><circle class="hit" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="15"/></g>';
      if (hiP || i === 0) s += '<text class="v" x="' + p.x.toFixed(1) + '" y="' + (p.y - 12).toFixed(1) + '" text-anchor="middle">' + p.r.score + "</text>";
    });
    s += '<text x="' + (L + 4) + '" y="' + (y(base) + 15) + '">Baseline ' + base + "</text></svg>";
    if (narrow) s = s.replace("</svg>", '<text x="2" y="' + (H - 10) + '">Dec</text></svg>');
    plot.innerHTML = s + '<div class="tip" role="status"></div>';
    var tip = $(".tip", plot), svg = $("svg", plot);
    function show(g) {
      var p = pts[+g.dataset.i], k = svg.getBoundingClientRect().width / W;
      tip.innerHTML = "<b>" + p.r.score + "</b> · " + esc(p.r.day) + ", run " + p.r.run;
      tip.style.left = (p.x * k) + "px"; tip.style.top = (p.y * k) + "px"; tip.classList.add("on");
    }
    $$("g[data-i]", svg).forEach(function (g) {
      g.addEventListener("mouseenter", function () { show(g); }); g.addEventListener("focus", function () { show(g); });
      g.addEventListener("mouseleave", function () { tip.classList.remove("on"); }); g.addEventListener("blur", function () { tip.classList.remove("on"); });
    });
  }

  function renderLog() {
    zetaChart();
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(zetaChart, 150); });
    var zt = $("#zeta-table"); zt.setAttribute("data-scroll", "");
    zt.innerHTML = table(["Date", "Run", "Score", "Note"], D.zeta.slice().reverse().map(function (r) { return [esc(r.day), r.run, r.score, esc(r.note)]; }), [0, 1, 1, 0]);
    var et = $("#e80-table"); et.setAttribute("data-scroll", "");
    et.innerHTML = table(["Date", "Net", "Right", "Wrong", "Answered", "Accuracy", "Sec per question"], D.eighty.map(function (r) { return [esc(r.day), r.net, r.right, r.wrong, r.answered, esc(r.acc), esc(r.sec)]; }), [0, 1, 1, 1, 1, 1, 1]);
    $("#review-table").innerHTML = table(["Date", "Section", "Level", "Solid"], D.review.slice().reverse().map(function (r) { return [esc(r.date), esc(r.section), esc(r.level), esc(r.solid)]; }));

    var ro = $("#relearn-open"), rd = $("#relearn-done");
    function relearn() {
      ro.innerHTML = ""; rd.innerHTML = "";
      var s = relearnSplit();
      if (!s.open.length) ro.innerHTML = '<li class="empty">Nothing open. New misses from the weekly review land here.</li>';
      s.open.forEach(function (it) { ro.appendChild(checkRow(lead(it.t), false, function (v) { setDone("rl", it, v); relearn(); })); });
      s.done.forEach(function (it) { rd.appendChild(checkRow(lead(it.t), true, function (v) { setDone("rl", it, v); relearn(); })); });
      $("#relearn-done-sum").textContent = "Cleared (" + s.done.length + ")";
    }
    relearn();

    var f = D.forecasts || [];
    $("#forecast-table").innerHTML = f.length
      ? table(["Made", "Forecast", "Probability", "Resolves", "Outcome", "Updates"], f.map(function (x) { return [esc(x.made), esc(x.t), esc(x.p), esc(x.resolves), esc(x.outcome || ""), (x.updates || []).map(esc).join("<br>") || "None yet"]; }))
      : '<p class="fine" style="padding:.8rem .9rem;margin:0">No forecasts yet. Each market note adds one, with a probability and a date.</p>';
    $("#note-list").innerHTML = D.notes.map(function (n) {
      return '<details class="note"><summary><span class="nd">' + esc(n.date) + "</span>" + esc(n.title) + '</summary><div class="nb">' + n.html + "</div></details>";
    }).join("");
  }

  // =============================================================== Know cold
  function renderKnow() {
    var secs = $$("details.sec"), status = $("#q-status"), q = $("#q"), btn = $("#toggle-all");
    // fill-in levels, kept in this browser
    var lv = load("levels", {});
    $$(".levels tbody tr").forEach(function (tr) {
      var tds = $$("td", tr), key = hash(tds[0].textContent);
      [1, 2].forEach(function (i) {
        var td = tds[i]; if (!td) return;
        td.contentEditable = "plaintext-only"; if (td.contentEditable !== "plaintext-only") td.contentEditable = "true";
        td.setAttribute("aria-label", (i === 1 ? "Level for " : "As of date for ") + tds[0].textContent);
        if (lv[key + i]) td.textContent = lv[key + i];
        td.addEventListener("input", function () { lv[key + i] = td.textContent.trim(); save("levels", lv); });
        td.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); td.blur(); } });
      });
    });

    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-pressed") !== "true";
      secs.forEach(function (d) { d.open = open; });
      btn.setAttribute("aria-pressed", String(open)); btn.textContent = open ? "Close all" : "Open all";
    });

    $("#quiz").addEventListener("change", function (e) {
      document.body.classList.toggle("quiz", e.target.checked);
      if (!e.target.checked) $$("td.shown").forEach(function (td) { td.classList.remove("shown"); });
      status.textContent = e.target.checked ? "Answers are covered. Say each one out loud, then click a cell to check it." : "";
    });
    document.addEventListener("click", function (e) {
      if (!document.body.classList.contains("quiz")) return;
      var td = e.target.closest("#know td, #gloss td"); if (td && td.cellIndex > 0) td.classList.add("shown");
    });

    var before = null;
    q.addEventListener("input", function () {
      var term = q.value.trim().toLowerCase();
      if (!term) {
        $$(".hide").forEach(function (el) { el.classList.remove("hide"); });
        if (before) secs.forEach(function (d, i) { d.open = before[i]; });
        before = null; status.textContent = ""; return;
      }
      if (!before) before = secs.map(function (d) { return d.open; });
      var rows = 0, hit = 0;
      secs.forEach(function (d) {
        var any = false, title = $("summary", d).textContent.toLowerCase().indexOf(term) >= 0;
        $$("tbody tr", d).forEach(function (tr) {
          var m = title || tr.textContent.toLowerCase().indexOf(term) >= 0;
          tr.classList.toggle("hide", !m); if (m) { any = true; rows++; }
        });
        $$(".tw", d).forEach(function (tw) { tw.classList.toggle("hide", !$("tbody tr:not(.hide)", tw)); });
        $$("h3", d).forEach(function (h3) {
          var n = h3.nextElementSibling, vis = false;
          while (n && n.tagName !== "H3") { if (n.classList.contains("tw") && !n.classList.contains("hide")) vis = true; n = n.nextElementSibling; }
          h3.classList.toggle("hide", !vis);
        });
        $$(".secbody > p, .secbody > .tex", d).forEach(function (p) { p.classList.add("hide"); });
        d.classList.toggle("hide", !any); d.open = any; if (any) hit++;
      });
      status.textContent = rows ? rows + (rows === 1 ? " row" : " rows") + " in " + hit + (hit === 1 ? " section" : " sections") : "Nothing matches “" + q.value.trim() + "”. Try a shorter term.";
    });

    function tex() {
      if (!window.katex) return;
      $$(".tex").forEach(function (el) {
        if (el.dataset.done) return;
        try { window.katex.render(el.textContent, el, { displayMode: true, throwOnError: false }); el.dataset.done = "1"; } catch (e) { /* leave the source */ }
      });
    }
    if (document.readyState === "complete") tex(); else window.addEventListener("load", tex);
  }


  // ================================================================ Calendar
  function renderCalendar() {
    var KIND = { school: "School", recruit: "Recruiting", plan: "Plan" };
    var first = new Date(2026, 11, 1), count = 9, ev = (D.calendar || []).slice().sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
    var show = { school: true, recruit: true, plan: true };
    var WD = ["S", "M", "T", "W", "T", "F", "S"], FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    var months = []; for (var m = 0; m < count; m++) months.push(new Date(first.getFullYear(), first.getMonth() + m, 1));
    var spanStart = iso(first), spanEnd = iso(new Date(2027, 8, 0)), spanDays = (fromIso(spanEnd) - first) / 864e5 + 1;
    function pct(s) { return Math.max(0, Math.min(100, 100 * ((fromIso(s) - first) / 864e5) / spanDays)); }

    // phases across the nine months
    var g = '<div class="gm">' + months.map(function (d) { return '<span' + (iso(d).slice(0, 7) === today.slice(0, 7) ? ' class="cur"' : "") + ">" + MONTHS[d.getMonth()] + "</span>"; }).join("") + "</div>";
    (D.phaseSpans || []).forEach(function (p) {
      var l = pct(p.d), r = pct(iso(new Date(fromIso(p.e).getTime() + 864e5)));
      var cls = today > p.e ? " past" : today >= p.d ? " now" : "";
      g += '<div class="gr"><span class="gb' + cls + '" style="left:' + l.toFixed(2) + "%;width:" + (r - l).toFixed(2) + '%">' + esc(p.n) + '<span class="gn">: ' + esc(p.name) + "</span></span>" + (today >= spanStart && today <= spanEnd ? '<i class="gt" style="left:' + pct(today).toFixed(2) + '%"></i>' : "") + "</div>";
    });
    $("#gantt").innerHTML = g;

    $("#cal-toc").innerHTML = months.map(function (d) { return '<a href="#m-' + iso(d).slice(0, 7) + '">' + FULL[d.getMonth()] + " " + d.getFullYear() + "</a>"; }).join("");

    var sel = today >= spanStart && today <= spanEnd ? today : spanStart;
    var CHECK = '<svg class="ok" aria-hidden="true" viewBox="0 0 10 10" width="9" height="9"><path d="M1.5 5.2 4 7.6 8.5 2.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var EXAM = /final|exam|prelim|midterm/i;
    function onDay(ds, list) { return list.filter(function (x) { return !x.approx && ds >= x.d && ds <= (x.e || x.d); }); }

    function draw(focusPanel) {
      var nextMarked = false;
      $("#months").innerHTML = months.map(function (d) {
        var y = d.getFullYear(), mo = d.getMonth(), key = iso(d).slice(0, 7), last = new Date(y, mo + 1, 0), mStart = iso(d), mEnd = iso(last);
        var list = ev.filter(function (x) { return show[x.k] && x.d <= mEnd && (x.e || x.d) >= mStart; });
        var cells = WD.map(function (w) { return '<span class="wd" aria-hidden="true">' + w + "</span>"; }).join("");
        for (var b = 0; b < d.getDay(); b++) cells += '<span class="dy out"></span>';
        for (var n = 1; n <= last.getDate(); n++) {
          var ds = key + "-" + String(n).padStart(2, "0"), cls = "dy", pips = "", seen = {}, names = [];
          if (ds < today) cls += " old"; if (ds === today) cls += " today"; if (ds === sel) cls += " sel";
          list.forEach(function (x) {
            if (x.approx) return;
            if (x.e) { if (ds >= x.d && ds <= x.e) { names.push(x.t); if ((x.k === "school" || x.k === "recruit") && cls.indexOf(" r-") < 0) cls += " r-" + x.k; } }
            else if (x.d === ds) { names.push(x.t); if (!seen[x.k]) { seen[x.k] = 1; pips += '<i class="' + x.k + '"></i>'; } }
          });
          var c = dayCount(ds), done = c === D.daily.length;
          var label = n + " " + FULL[mo] + (ds === today ? ", today" : "") + (names.length ? ": " + names.join("; ") : "") + (done ? ". Daily list done" : c ? ". " + c + " of " + D.daily.length + " done" : "");
          cells += '<button type="button" class="' + cls + '" data-d="' + ds + '" aria-pressed="' + (ds === sel) + '" aria-label="' + esc(label) + '">' + n + (done ? CHECK : "") + (pips ? '<span class="pips">' + pips + "</span>" : "") + "</button>";
        }
        var items = list.map(function (x) {
          var a = fromIso(x.d), z = x.e ? fromIso(x.e) : null, when;
          if (x.approx) when = x.approx;
          else if (z) when = (x.d < mStart ? MONTHS[a.getMonth()] + " " : "") + a.getDate() + " to " + (x.e > mEnd ? MONTHS[z.getMonth()] + " " : "") + z.getDate();
          else when = DAYS[a.getDay()].slice(0, 3) + " " + a.getDate();
          var old = (x.e || x.d) < today, cls = old ? "old" : "";
          if (!old && !nextMarked) { cls = "next"; nextMarked = true; }
          return '<li class="' + cls + '"><span class="when">' + esc(when) + '</span><span class="what">' + esc(x.t) + '</span><span class="kind"><i class="dot ' + x.k + '"></i>' + KIND[x.k] + "</span></li>";
        }).join("") || '<li><span class="none">Nothing dated yet.</span></li>';
        var panel = sel.slice(0, 7) === key ? '<div class="day" id="day" tabindex="-1"></div>' : "";
        return '<section class="month' + (mEnd < today ? " past" : "") + '" id="m-' + key + '"><div><h2>' + FULL[mo] + " " + y + '</h2><div class="grid">' + cells + '</div></div><ul class="evs">' + items + "</ul>" + panel + "</section>";
      }).join("");
      drawDay(focusPanel);
    }

    function drawDay(focusPanel) {
      var box = $("#day"); if (!box) return;
      var d = fromIso(sel), todays = onDay(sel, ev), exam = todays.some(function (x) { return x.k === "school" && EXAM.test(x.t); });
      var rel = sel === today ? "Today" : sel < today ? "Past day" : Math.round((d - fromIso(today)) / 864e5) === 1 ? "Tomorrow" : "";
      var h = '<div class="head"><h3>' + DAYS[d.getDay()] + ", " + d.getDate() + " " + FULL[d.getMonth()] + (rel ? ' <span class="rel">' + rel + "</span>" : "") + '</h3><p class="sub" id="day-meter" aria-live="polite"></p></div>';
      if (todays.length) h += '<ul class="on">' + todays.map(function (x) { return '<li><i class="dot ' + x.k + '"></i>' + esc(x.t) + "</li>"; }).join("") + "</ul>";
      if (exam) h += '<p class="notice">Exam period: the market note and one Zetamac run are enough, about 20 minutes.</p>';
      h += '<ul class="checks" id="day-daily"></ul><details class="wk"><summary>This week\'s list</summary><ul class="checks" id="day-weekly"></ul></details>';
      box.innerHTML = h;
      function meter() {
        var c = dayCount(sel);
        $("#day-meter").innerHTML = c === D.daily.length ? '<span class="all">All done</span>' : c + " of " + D.daily.length + " done";
        var cell = $('.dy[data-d="' + sel + '"]');
        if (cell) { var ok = $(".ok", cell); if (c === D.daily.length && !ok) cell.insertAdjacentHTML("beforeend", CHECK); if (c < D.daily.length && ok) ok.remove(); }
      }
      fillDaily($("#day-daily"), sel, meter); fillWeekly($("#day-weekly"), sel); meter();
      if (focusPanel) { box.focus({ preventScroll: true }); box.scrollIntoView({ block: "nearest" }); }
    }

    draw(false);
    $("#months").addEventListener("click", function (e) {
      var b = e.target.closest("button.dy"); if (!b) return;
      sel = b.dataset.d; draw(true);
    });
    $$(".btn.kind").forEach(function (b) {
      b.addEventListener("click", function () {
        var on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on)); show[b.dataset.k] = on; draw(false);
      });
    });
    var cur = document.getElementById("m-" + today.slice(0, 7));
    if (cur && !location.hash && cur.previousElementSibling) cur.scrollIntoView();
  }

  // ---------------------------------------------------------------- start
  if (page === "today") renderToday();
  if (page === "calendar") renderCalendar();
  if (page === "plan") renderPlan();
  if (page === "log") renderLog();
  if (page === "know") renderKnow();
  dressTables(document);
  spy(); openHash();
})();

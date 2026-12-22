(function () {
  "use strict";
  var D = window.TRACKER || {};
  var page = document.body.dataset.page;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function fromIso(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function daysBetween(a, b) { return Math.round((fromIso(b) - fromIso(a)) / 864e5); }
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function short(d) { return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear(); }
  var now = new Date(); var today = iso(now);
  var ARROW = '<svg aria-hidden="true" viewBox="0 0 12 12" width="11" height="11"><path d="M3.5 2.5h6v6M9.5 2.5 2.5 9.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function icon(d) { return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + d + "</svg>"; }
  var ICON = {
    bolt: icon('<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z"/>'),
    target: icon('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>'),
    loop: icon('<path d="M4 11a8 8 0 0 1 14-4.5L20 9"/><path d="M20 4v5h-5"/><path d="M20 13a8 8 0 0 1-14 4.5L4 15"/><path d="M4 20v-5h5"/>'),
    trend: icon('<path d="M3 17 9 11l4 4 8-9"/><path d="M15 6h6v6"/>')
  };

  // =============================================================== hosted ticks
  // Ticks live in ticks.json on the repository's "state" branch, so every device
  // reads the same state. Nothing but the device key is kept in the browser.
  var GH = { owner: "StanleyCahyono", repo: "S-T", branch: "state", file: "ticks.json" };
  var API = "https://api.github.com/repos/" + GH.owner + "/" + GH.repo;
  var RAW = "https://raw.githubusercontent.com/" + GH.owner + "/" + GH.repo + "/" + GH.branch + "/" + GH.file;
  var S = { items: {}, ts: {}, sha: null, loaded: false, key: null, rev: 0, busy: false, timer: null, state: "loading", fresh: false };
  try { S.key = localStorage.getItem("rt:key") || null; } catch (e) { /* no storage: this device stays read-only */ }
  function load(k, fallback) { return k in S.items ? S.items[k] : fallback; }
  function save(k, v) { S.items[k] = v; S.ts[k] = Date.now(); S.rev++; setSync("saving"); clearTimeout(S.timer); S.timer = setTimeout(flush, 1100); }
  function canWrite() { return !!S.key && S.loaded; }
  function heads(json) { var h = { Accept: "application/vnd.github+json" }; if (S.key) h.Authorization = "Bearer " + S.key; if (json) h["Content-Type"] = "application/json"; return h; }
  function enc(s) { return btoa(unescape(encodeURIComponent(s))); }
  function dec(s) { return decodeURIComponent(escape(atob(String(s).replace(/\s/g, "")))); }
  function adopt(remote) {
    var it = remote.items || {}, ts = remote.ts || {};
    Object.keys(it).forEach(function (k) { if (!(k in S.ts) || (ts[k] || 0) >= S.ts[k]) { S.items[k] = it[k]; S.ts[k] = ts[k] || 0; } });
  }
  var SYNC_TEXT = { loading: "Loading ticks", connect: "Connect to save ticks", saving: "Saving", saved: "Saved on every device", error: "Not saved. Tap to retry", offline: "Could not load ticks" };
  var SYNC_SHORT = { loading: "Loading", connect: "Connect", saving: "Saving", saved: "Saved", error: "Retry", offline: "Offline" };
  function setSync(st) {
    S.state = st;
    $$(".sync").forEach(function (b) {
      b.dataset.state = st === "offline" ? "error" : st;
      $("span", b).textContent = (b.classList.contains("short") ? SYNC_SHORT : SYNC_TEXT)[st];
      b.setAttribute("aria-label", SYNC_TEXT[st] + ". Sync settings");
    });
  }
  function pull() {
    return fetch(API + "/contents/" + GH.file + "?ref=" + GH.branch + "&t=" + Date.now(), { headers: heads(), cache: "no-store" }).then(function (r) {
      if (r.status === 404) { S.sha = null; S.fresh = true; S.loaded = true; return; }
      if (r.status === 401 && S.key) { S.badKey = true; S.key = null; return pull(); }
      if (!r.ok) throw new Error("status " + r.status);
      return r.json().then(function (j) { S.sha = j.sha; adopt(JSON.parse(dec(j.content))); S.loaded = true; });
    }).catch(function () {
      // rate limit or a blocked API: read the public copy, which cannot be written back
      return fetch(RAW + "?t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("raw"); return r.json(); })
        .then(function (j) { adopt(j); S.loaded = true; S.rawOnly = true; });
    });
  }
  function ensureBranch() {
    return fetch(API + "/git/ref/heads/" + GH.branch, { headers: heads() }).then(function (r) {
      if (r.ok) return;
      return fetch(API + "/git/ref/heads/main", { headers: heads() }).then(function (m) { return m.json(); }).then(function (m) {
        return fetch(API + "/git/refs", { method: "POST", headers: heads(true), body: JSON.stringify({ ref: "refs/heads/" + GH.branch, sha: m.object.sha }) });
      });
    });
  }
  function put(keepalive) {
    var body = { message: "Ticks " + today, content: enc(JSON.stringify({ v: 1, items: S.items, ts: S.ts })), branch: GH.branch };
    if (S.sha) body.sha = S.sha;
    return fetch(API + "/contents/" + GH.file, { method: "PUT", headers: heads(true), body: JSON.stringify(body), keepalive: !!keepalive });
  }
  function flush(retried) {
    if (!canWrite()) return Promise.resolve(false);
    if (S.busy) { clearTimeout(S.timer); S.timer = setTimeout(flush, 600); return Promise.resolve(false); }
    S.busy = true; var rev = S.rev;
    var pre = S.rawOnly ? pull() : S.fresh ? ensureBranch() : Promise.resolve();
    return pre.then(function () { S.rawOnly = false; return put(); }).then(function (r) {
      if (r.status === 409 || r.status === 422) {
        S.busy = false;
        if (retried) throw new Error("conflict");
        return pull().then(function () { return flush(true); });
      }
      if (r.status === 401 || r.status === 403 || r.status === 404) { S.busy = false; setSync("error"); S.writeDenied = true; return false; }
      if (!r.ok) throw new Error("status " + r.status);
      return r.json().then(function (j) {
        S.sha = j.content.sha; S.fresh = false; S.busy = false; S.writeDenied = false;
        if (S.rev !== rev) { clearTimeout(S.timer); S.timer = setTimeout(flush, 300); } else setSync("saved");
        return true;
      });
    }).catch(function () { S.busy = false; setSync("error"); return false; });
  }
  window.addEventListener("pagehide", function () { if (canWrite() && S.state === "saving" && !S.busy) put(true); });

  // ticks written by the earlier version of this site are moved up once, then removed from the browser
  function localKeys() { var keys = []; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf("rt:") === 0 && k !== "rt:key") keys.push(k); } } catch (e) { /* none */ } return keys; }
  function adoptLocal() {
    var moved = 0;
    localKeys().forEach(function (k) {
      var name = k.slice(3), v = null;
      try { v = JSON.parse(localStorage.getItem(k)); } catch (e) { v = null; }
      if (!v || name === "streak") return;
      if (!(name in S.items)) { S.items[name] = v; S.ts[name] = Date.now(); moved++; }
      else if (typeof v === "object" && !Array.isArray(v)) { Object.keys(v).forEach(function (f) { if (!(f in S.items[name])) { S.items[name][f] = v[f]; S.ts[name] = Date.now(); moved++; } }); }
    });
    if (moved) S.rev++;
    return moved;
  }
  function dropLocal() { localKeys().forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { /* leave it */ } }); }

  // the sync button and its dialog
  var dlg = $("#sync-dialog");
  function openSync() {
    if (!dlg) return;
    var msg = $(".msg", dlg); msg.className = "msg"; msg.textContent = S.key ? "This device is connected." : S.badKey ? "The saved key was rejected. Paste a new one." : "";
    $("#sync-off").hidden = !S.key;
    if ($("#sync-copy")) $("#sync-copy").hidden = !S.key;
    if (S.key && S.state === "error" && !S.writeDenied) { flush(); }
    if (S.writeDenied) { msg.className = "msg bad"; msg.textContent = "This key can read but cannot write. Give it Contents: Read and write on S-T."; }
    if (typeof dlg.showModal === "function") { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
  }
  function closeSync() { if (dlg.open && dlg.close) dlg.close(); else dlg.removeAttribute("open"); }
  if (dlg) {
    $$(".sync").forEach(function (b) { b.addEventListener("click", openSync); });
    $("#sync-close").addEventListener("click", closeSync);
    // the key can be carried to another device from one that already has it
    if ($("#sync-copy")) $("#sync-copy").addEventListener("click", function () {
      var msg = $(".msg", dlg), key = S.key || "", input = $("#sync-key");
      var done = function () { msg.className = "msg good"; msg.textContent = "Key copied. Paste it into Connect on your other device."; };
      var manual = function () { input.type = "text"; input.value = key; input.select(); msg.className = "msg"; msg.textContent = "Copy the key from the box, then close this."; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(key).then(done, manual); else manual();
    });
    $("#sync-off").addEventListener("click", function () { try { localStorage.removeItem("rt:key"); } catch (e) { /* gone already */ } location.reload(); });
    $("#sync-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var input = $("#sync-key"), msg = $(".msg", dlg), key = input.value.trim(), go = $("#sync-go");
      if (!key) { msg.className = "msg bad"; msg.textContent = "Paste the key first."; return; }
      go.disabled = true; msg.className = "msg"; msg.textContent = "Checking the key";
      var old = S.key; S.key = key; S.badKey = false; S.writeDenied = false;
      fetch(API, { headers: heads(), cache: "no-store" }).then(function (r) {
        if (!r.ok) throw new Error(r.status === 401 ? "GitHub rejected that key. Copy it again from the token page." : "That key cannot see the S-T repository. Give it access to S-T.");
        return pull();
      }).then(function () {
        adoptLocal(); S.rev++; S.items.devices = (S.items.devices || 0) + 1; S.ts.devices = Date.now();
        return flush();
      }).then(function (ok) {
        if (!ok) throw new Error("That key can read but cannot write. Give it Contents: Read and write on S-T.");
        try { localStorage.setItem("rt:key", key); } catch (e2) { /* stays connected until the tab closes */ }
        dropLocal();
        msg.className = "msg good"; msg.textContent = "Connected. Ticks now save to every device."; input.value = "";
        setTimeout(function () { location.reload(); }, 700);
      }).catch(function (err) {
        S.key = old; go.disabled = false; msg.className = "msg bad"; msg.textContent = err.message || "Could not reach GitHub. Try again.";
      });
    });
  }

  // ---- ticks that overlay the published state
  // A tick is found under the item's stable id, then under a hash of its wording, then under any earlier wording
  // (aka), so rewording a milestone keeps its tick. An explicit false always beats the published default.
  function tickKeys(item) { var k = []; if (item.id) k.push(item.id); k.push(hash(item.t)); (item.aka || []).forEach(function (a) { k.push(hash(a)); }); return k; }
  function isDone(kind, item) { var o = load(kind, {}), ks = tickKeys(item); for (var i = 0; i < ks.length; i++) if (ks[i] in o) return o[ks[i]]; return !!item.d; }
  function setDone(kind, item, v) { var o = load(kind, {}); o[item.id || hash(item.t)] = v; save(kind, o); }

  function rlHtml(it) {
    var h = lead(it.t);
    if (it.model) h += '<span class="rest rl-add"><b>Model answer</b> (' + esc(it.model.d) + "): " + it.model.t + "</span>";
    (it.fixes || []).forEach(function (f) { h += '<span class="rest rl-add"><b>Correction</b> (' + esc(f.d) + "): " + f.t + "</span>"; });
    return h;
  }
  function lead(t) {
    var i = t.indexOf(". ");
    return i < 0 ? "<b>" + t + "</b>" : "<b>" + t.slice(0, i + 1) + '</b> <span class="rest">' + t.slice(i + 2) + "</span>";
  }
  function checkRow(html, checked, onChange, extra, locked) {
    var li = document.createElement("li");
    if (checked) li.className = "is-done";
    var id = "c" + Math.random().toString(36).slice(2, 9);
    li.innerHTML = '<label for="' + id + '"><input type="checkbox" id="' + id + '"' + (checked ? " checked" : "") + (locked ? " disabled" : "") + '><span class="t">' + html + "</span></label>" + (extra || "");
    $("input", li).addEventListener("change", function (e) {
      if (!canWrite()) { e.target.checked = !e.target.checked; openSync(); return; }
      li.classList.toggle("is-done", e.target.checked); onChange(e.target.checked);
    });
    return li;
  }

  // ---- what the log already proves was done on a day
  function dayIso(label) {
    var m = /^(\d{1,2}) ([A-Za-z]{3})(?: (\d{4}))?/.exec(label || ""); if (!m) return null;
    var mo = MONTHS.indexOf(m[2]); if (mo < 0) return null;
    var dt = new Date(m[3] ? +m[3] : now.getFullYear(), mo, +m[1]);
    if (!m[3] && dt - now > 7 * 864e5) dt = new Date(now.getFullYear() - 1, mo, +m[1]);
    return iso(dt);
  }
  // AUTO counts what the log proves: runs per day, and whether a note was logged. A forecast is never required.
  var AUTO = { note: {}, zeta: {}, e80: {}, prob: {} }, EXAMDAY = {};
  (D.prob || []).forEach(function (r) { var k = dayIso(r.day); if (k) AUTO.prob[k] = 1; });
  (D.zeta || []).forEach(function (r) { var k = dayIso(r.day); if (k) AUTO.zeta[k] = (AUTO.zeta[k] || 0) + 1; });
  (D.eighty || []).forEach(function (r) { var k = dayIso(r.day); if (k) AUTO.e80[k] = 1; });
  (D.notes || []).forEach(function (r) { var k = dayIso(r.date); if (k) AUTO.note[k] = 1; });
  // exam days (school events named final, exam, prelim or midterm) ask for the market note and one Zetamac run only
  (D.calendar || []).forEach(function (x) {
    if (x.k !== "school" || !/final|exam|prelim|midterm/i.test(x.t)) return;
    for (var c = fromIso(x.d), e = fromIso(x.e || x.d); c <= e; c.setDate(c.getDate() + 1)) EXAMDAY[iso(c)] = 1;
  });
    function examDay(d) { return !!EXAMDAY[d]; }
  function runsNeeded(d) { return examDay(d) ? 1 : 3; }
  // a task with "from" counts only from that day, so earlier days keep their full marks
  function need(d) { return D.daily.filter(function (it) { return (!it.from || d >= it.from) && !(examDay(d) && it.id === "e80"); }); }
  // the day's probability question: one per day from the start of the bank, none once it runs out
  function probQ(d) {
    var b = D.probq; if (!b || !b.qs || d < b.start) return "";
    var n = Math.round((fromIso(d) - fromIso(b.start)) / 864e5);
    return b.qs[n] || "";
  }
  function dayAuto(d, id) {
    if (id === "zeta") return (AUTO.zeta[d] || 0) >= runsNeeded(d);
    if (id === "note") return !!AUTO.note[d];
    return !!(AUTO[id] && AUTO[id][d]);
  }
  function dayState(d) { return load("d:" + d, {}); }
  function dayCount(d) { var s = dayState(d); return need(d).filter(function (it) { return s[it.id] || dayAuto(d, it.id); }).length; }
  function dayAll(d) { return need(d).length; }
  function streak() {
    var run = 0, cur = new Date(now);
    if (dayCount(today) < dayAll(today)) cur.setDate(cur.getDate() - 1);
    while (dayCount(iso(cur)) === dayAll(iso(cur)) && run < 400) { run++; cur.setDate(cur.getDate() - 1); }
    return run;
  }
  function mondayOf(d) { var m = new Date(d); m.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return m; }
  function fillDaily(ul, d, after) {
    var st = dayState(d), ex = examDay(d);
    need(d).forEach(function (it) {
      var auto = dayAuto(d, it.id), runs = AUTO.zeta[d] || 0;
      // partial progress stays visible: two of three runs
      var part = it.id === "zeta" && !auto && runs ? runs + " of " + runsNeeded(d) + " runs logged" : "";
      var label = esc(it.id === "zeta" && ex ? "Zetamac, one run (exam day)" : it.t);
      if (it.id === "prob") { var pq = probQ(d); label += pq ? '<span class="pq">' + esc(pq) + "</span>" : '<span class="pq">The question bank has run out; ask Claude for more.</span>'; }
      var extra = auto ? '<span class="logged">Logged</span>' : (part ? '<span class="logged part">' + esc(part) + "</span>" : "") + '<span class="min">' + esc(it.min) + "</span>" + (it.u ? '<a class="go" href="' + it.u + '" target="_blank" rel="noopener">' + esc(it.a) + ARROW + "</a>" : "");
      ul.appendChild(checkRow(label, auto || !!st[it.id], function (v) { st[it.id] = v; save("d:" + d, st); if (after) after(); }, extra, auto));
    });
  }
  function fillWeekly(ul, d, after) {
    var key = "w:" + iso(mondayOf(fromIso(d))), st = load(key, {});
    D.weekly.forEach(function (it) {
      var extra = '<span class="min">' + esc(it.min) + "</span>" + (it.u ? '<a class="go" href="' + it.u + '">' + esc(it.a) + "</a>" : "");
      ul.appendChild(checkRow(esc(it.t), !!st[it.id], function (v) { st[it.id] = v; save(key, st); if (after) after(); }, extra));
    });
    return function () { return D.weekly.filter(function (it) { return st[it.id]; }).length; };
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

  // ---- motion: each page settles in once, and charts draw from their baseline the first time they are on screen.
  // Everything is fully visible by default; animations only run "from" a state, and none run with reduced motion.
  var RM = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var EASE = "cubic-bezier(.16,1,.3,1)";
  function canMove() { return !RM.matches && typeof Element.prototype.animate === "function"; }
  var MINE = "#rc-view, .rc-today";  // recruit.js animates its own parts
  function anim(el, frames, o) { try { return el.animate(frames, Object.assign({ easing: EASE, fill: "backwards" }, o)); } catch (e) { return null; } }
  function drawChart(root) {
    if (root.matches(".bar")) { var i = $("i", root); if (i) { i.style.transformOrigin = "left center"; anim(i, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 700 }); } return; }
    if (root.matches(".road")) {
      $$(".track i", root).forEach(function (i, k) { i.style.transformOrigin = "left center"; anim(i, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 900, delay: 120 + k * 90 }); });
      $$(".pin", root).forEach(function (p) { anim(p, [{ opacity: 0, translate: "0 4px" }, { opacity: 1, translate: "0 0" }], { duration: 300, delay: 700 }); });
      return;
    }
    if (root.matches(".ring")) { var v = $(".rv", root); if (v) { var full = v.getAttribute("stroke-dasharray") || ""; anim(v, [{ strokeDasharray: "0 " + (full.split(" ")[1] || 214) }, { strokeDasharray: full }], { duration: 800, delay: 150 }); } return; }
    if (root.matches(".heat")) { $$(".wk", root).forEach(function (w, k) { anim(w, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: Math.min(k * 28, 420) }); }); return; }
    var svg = root.matches("svg") ? root : $("svg", root); if (!svg) return;
    var bars = $$("path.bar", svg);
    if (bars.length) { bars.forEach(function (b, k) { b.style.transformBox = "fill-box"; b.style.transformOrigin = "50% 100%"; anim(b, [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { duration: 650, delay: Math.min(k * 35, 350) }); }); return; }
    var shapes = $$(".rarea, .rline, .rlast", svg);
    if (shapes.length) {
      var rings = $$(".rg", svg).filter(function (g) { return g.tagName.toLowerCase() === "polygon"; }), outer = rings[rings.length - 1];
      var b0 = outer ? outer.getBBox() : svg.getBBox(), o = (b0.x + b0.width / 2) + "px " + (b0.y + b0.height / 2) + "px";
      shapes.forEach(function (s) { s.style.transformBox = "view-box"; s.style.transformOrigin = o; anim(s, [{ transform: "scale(.4)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }], { duration: 750, delay: 100 }); });
      return;
    }
    anim(svg, [{ clipPath: "inset(-12px 100% -12px -12px)" }, { clipPath: "inset(-12px -12px -12px -12px)" }], { duration: 900, delay: 80 });
  }
  function reveal(page) {
    if (!canMove() || page === "recruiting") return;
    var main = $("#main"); if (!main) return;
    var vh = window.innerHeight || 800;
    // the blocks on the first screen arrive in reading order
    var SEL = ".pagehead, .card, .tile, .motiv, .month, details.sec, .strip a, .prow, .tw";
    var blocks = $$(SEL, main).filter(function (el) {
      if (el.closest(MINE)) return false;
      var up = el.parentElement && el.parentElement.closest(SEL); if (up && main.contains(up)) return false;
      var r = el.getBoundingClientRect(); return r.height > 0 && r.top < vh;
    }).slice(0, 14);
    blocks.forEach(function (el, k) { anim(el, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: k * 35 }); });
    // charts draw when they first come into view
    var charts = $$(".plot, .tile .spark, .ring, .road, .heat, .bar", main).filter(function (el) { return !el.closest(MINE) && !(el.matches(".bar") && el.closest(".plot")); });
    if (!("IntersectionObserver" in window)) { charts.forEach(drawChart); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); drawChart(e.target); } }); }, { threshold: 0.25 });
    charts.forEach(function (c) { io.observe(c); });
  }
  // a tick lands with a small press, wherever it is
  document.addEventListener("change", function (e) {
    var t = e.target; if (!canMove() || !t || t.type !== "checkbox" || !t.checked || !t.closest(".checks")) return;
    anim(t, [{ transform: "scale(.8)" }, { transform: "scale(1)" }], { duration: 260 });
  });

  // ---- side nav: mark the section in view, open a closed section on arrival
  function spy() {
    var links = $$(".toc:not(#rc-nav) a"); if (!links.length) return;  // Recruiting marks its own section list
    var map = {}; links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var targets = Object.keys(map).map(function (id) { return document.getElementById(id); }).filter(Boolean);
    function pick() {
      var best = targets[0];
      targets.forEach(function (el) { if (!el.classList.contains("hide") && el.getBoundingClientRect().top < 130) best = el; });
      links.forEach(function (a) { a.classList.toggle("on", !!best && a === map[best.id]); });
    }
    var tick = false;
    window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(function () { pick(); tick = false; }); } }, { passive: true });
    pick();
  }
  function openHash() {
    var id = location.hash.slice(1); if (!id) return;
    var el = document.getElementById(id); if (!el) return;
    var d = el.tagName === "DETAILS" ? el : el.closest("details");
    if (!d) return;
    var closed = !d.open;
    if (closed) d.open = true;
    if (page === "know" && el !== d) {
      // A fragment can open the section before the skill list and phone tables finish sizing.
      document.fonts.ready.then(function () {
        if (location.hash === "#" + id && d.open) el.scrollIntoView({ behavior: "instant" });
      });
    } else if (closed) el.scrollIntoView();
  }
  window.addEventListener("hashchange", openHash);

  // ---- every dated event: data.js's calendar plus the networking schedule, programme dates and research
  // milestones, which are generated from their single sources by recruit.js. An event with "approx" is an estimate.
  function allEvents() {
    var extra = window.ST_RECRUIT && window.ST_RECRUIT.events ? window.ST_RECRUIT.events() : [];
    return (D.calendar || []).concat(extra).slice().sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
  }
  function whenText(x) {
    var days = daysBetween(today, x.d);
    if (x.approx) return days < 0 && !x.e ? "Expected in " + x.approx + " (estimate, not yet confirmed)" : "Expected in " + x.approx + " (estimate)";
    return days < 0 ? "Under way" + (x.e ? " until " + fromIso(x.e).getDate() + " " + MONTHS[fromIso(x.e).getMonth()] : "") : days === 0 ? "Today" : days === 1 ? "Tomorrow" : days < 60 ? "In " + days + " days" : "In about " + Math.round(days / 30) + " months";
  }

  // ---- numbers shared across pages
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
  // Phases can overlap on purpose (Phase 3 starts while Phase 2 finishes in April). The current phase is the
  // earliest-started one still running; any other running phase is reported alongside it.
  function phaseState(day) {
    var sp = D.phaseSpans || [], act = sp.filter(function (p) { return day >= p.d && day <= p.e; });
    var cur = act.length ? act[0] : day < (sp[0] || {}).d ? sp[0] : sp[sp.length - 1];
    return { i: Math.max(0, sp.indexOf(cur)), span: cur, also: act.slice(1), before: !act.length && day < (sp[0] || {}).d, after: !act.length && day > (sp[sp.length - 1] || {}).e };
  }
  function currentPhase() { return Math.min(phaseState(today).i, (D.phases || []).length - 1); }
  function phaseCount(p) { var n = p.items.filter(function (it) { return isDone("ms", it); }).length; return { done: n, all: p.items.length }; }
  function pctBar(n, all, cls, label) {
    var p = all ? Math.round(100 * n / all) : 0;
    return '<span class="bar ' + (cls || "") + '" role="img" aria-label="' + esc(label || (n + " of " + all)) + '"><i style="width:' + p + '%"></i></span>';
  }
  function ring(n, total) {
    var r = 34, c = 2 * Math.PI * r, f = total ? n / total : 0;
    return '<svg class="ring' + (n === total ? " full" : "") + '" viewBox="0 0 80 80" role="img" aria-label="' + n + " of " + total + ' done today"><circle class="rt" cx="40" cy="40" r="' + r + '"/><circle class="rv" cx="40" cy="40" r="' + r + '" stroke-dasharray="' + (c * f).toFixed(1) + " " + c.toFixed(1) + '" transform="rotate(-90 40 40)"/><text class="rn" x="40" y="42" text-anchor="middle">' + n + '<tspan class="rd">/' + total + '</tspan></text><text class="rl" x="40" y="55" text-anchor="middle">today</text></svg>';
  }

  // level meter for each Know cold section
  function drawSkills(ul) {
    if (!ul) return;
    ul.innerHTML = (D.skills || []).map(function (s) {
      var tested = typeof s.lo === "number", cells = "";
      for (var i = 1; i <= 5; i++) cells += '<i class="' + (tested && i <= s.lo ? "on" : tested && i <= s.hi ? "mid" : "") + '"></i>';
      var v = !tested ? "Not tested" : (s.lo === s.hi ? s.lo + " of 5" : s.lo + " to " + s.hi + " of 5");
      return '<li class="' + (tested ? "" : "none") + '"><a href="know.html#' + s.a + '"><span class="n">' + esc(s.n) + '</span><span class="nm">' + esc(s.name) + (s.part ? "<small>in part</small>" : "") + '</span><span class="lv" aria-hidden="true">' + cells + '</span><span class="v">' + v + "</span></a></li>";
    }).join("");
  }

  // =================================================================== Today
  function renderToday() {
    $("#today-date").textContent = DAYS[now.getDay()] + ", " + now.getDate() + " " + FULL[now.getMonth()] + " " + now.getFullYear();

    // hero: the phase, the countdown and the road
    var PS = phaseState(today), allSpans = D.phaseSpans || [], prep = D.prepEnd || allSpans[allSpans.length - 1].e, prepDone = today > prep;
    // the road runs to the end of preparation; once that has passed it shows the recruiting phase as well
    var spans = allSpans.filter(function (p) { return prepDone || p.d <= prep; }), ci = Math.max(0, spans.indexOf(PS.span));
    var sp = PS.span, end = prepDone ? spans[spans.length - 1].e : prep, ph = D.phases[currentPhase()];
    function longDate(s) { var d = fromIso(s); return d.getDate() + " " + FULL[d.getMonth()] + " " + d.getFullYear(); }
    function hero() {
      var pc = phaseCount(ph), started = today >= sp.d, len = daysBetween(sp.d, sp.e) + 1, dayN = Math.min(len, Math.max(1, daysBetween(sp.d, today) + 1));
      $("#hero-phase").textContent = sp.n + ": " + sp.name;
      $("#hero-when").textContent = ph.when + (started && !PS.after ? " · day " + dayN + " of " + len : PS.after ? " · finished" : "") + (PS.also.length ? " · " + PS.also.map(function (p) { return p.n + " also under way"; }).join(", ") : "");
      var left = Math.max(0, daysBetween(today, end));
      $("#hero-days").textContent = left;
      $("#hero-days-l").textContent = (left === 1 ? "day" : "days") + (prepDone ? " left in " + sp.n + ", until " + longDate(end) + ". Preparation finished on " + longDate(prep) : " until preparation is complete on " + longDate(end));
      var total = daysBetween(spans[0].d, end) + 1;
      $("#road").innerHTML = spans.map(function (p, i) {
        var stop = i < spans.length - 1 ? spans[i + 1].d : iso(new Date(fromIso(end).getTime() + 864e5));
        var n = daysBetween(p.d, stop), done = Math.max(0, Math.min(n, daysBetween(p.d, today) + 1)), isNow = i === ci && today >= p.d && today <= end;
        return '<div class="seg' + (isNow ? " now" : "") + '" style="flex:' + n + ' 1 0">' + (isNow ? '<span class="pin" style="left:' + Math.max(6, Math.min(94, 100 * done / n)).toFixed(1) + '%">Today</span>' : "") + '<span class="track"><i style="width:' + (100 * done / n).toFixed(1) + '%"></i></span><span class="lab">' + esc(p.n) + "</span></div>";
      }).join("");
      $("#road").setAttribute("aria-label", "Day " + Math.max(1, daysBetween(spans[0].d, today) + 1) + " of " + total + " from " + short(fromIso(spans[0].d)) + " to " + short(fromIso(end)));
      // the next open milestones of the phase; the wording comes from data.js and may hold inline markup
      var nx = ph.items.filter(function (it) { return !isDone("ms", it); }).slice(0, 4), box = $("#hero-next");
      if (box) {
        box.hidden = !nx.length;
        box.innerHTML = '<h3>Next in this phase</h3><ul>' + nx.map(function (it) { return "<li><span>" + it.t + "</span></li>"; }).join("") + '</ul><a href="plan.html#' + esc(ph.id) + '">See all milestones</a>';
      }
      var rs = relearnSplit();
      $("#hero-stats").innerHTML = "<span><b>" + pc.done + " of " + pc.all + "</b> milestones in this phase</span><span><b>" + streak() + "</b>-day streak</span><span><b>" + rs.open.length + "</b> relearn " + (rs.open.length === 1 ? "item" : "items") + " open</span>";
    }
    if (D.notice && (!D.noticeFrom || today >= D.noticeFrom) && (!D.noticeUntil || today <= D.noticeUntil)) { var nt = $("#notice"); nt.textContent = D.notice; nt.hidden = false; }

    // today's checklist
    function three() {
      var n = dayCount(today), all = dayAll(today);
      $("#ring").innerHTML = ring(n, all);
      $("#three-sub").innerHTML = n === all ? '<span class="all">All done today.</span>' : (all - n) + " left today";
    }
    fillDaily($("#daily"), today, function () { three(); hero(); heat(); });
    three();

    // stat tiles
    function tiles() {
      var z = zetaStats(), e = (D.eighty || []).slice().reverse(), s = relearnSplit(), f = (D.forecasts || []), h = "";
      if (z) {
        var zs = zetaDays().map(function (d) { return d.avg; });
        h += '<a class="card tile s3" href="log.html#scores"><span class="tile-h"><span class="chip violet">' + ICON.bolt + '</span>Zetamac</span><span class="big">' + z.best + "<small>best</small></span><p class=\"sub\">" + esc(z.lastDay) + ": " + z.last.join(", ") + "</p>" + spark(zs, "var(--violet)", null, "Zetamac daily average") + "</a>";
      }
      if (e.length) {
        var es = e.map(function (r) { return r.net; }), ebest = Math.max.apply(null, es);
        h += '<a class="card tile s3" href="log.html#scores"><span class="tile-h"><span class="chip aqua">' + ICON.target + '</span>80 in 8</span><span class="big">' + es[es.length - 1] + "<small>latest net</small></span><p class=\"sub\">Best " + ebest + " · mark to hold is 70</p>" + spark(es, "var(--aqua)", 70, "80 in 8 net score by day, against the mark of 70") + "</a>";
      }
      var all = s.open.length + s.done.length;
      h += '<a class="card tile s3" href="log.html#relearn"><span class="tile-h"><span class="chip orange">' + ICON.loop + '</span>Relearn list</span><span class="big">' + s.done.length + "<small>of " + all + ' cleared</small></span><p class="sub">' + (s.open.length ? s.open.length + " still open" : "Nothing open") + "</p>" + pctBar(s.done.length, all, "orange", s.done.length + " of " + all + " cleared") + "</a>";
      var open = f.filter(function (x) { return !x.outcome || /open/i.test(x.outcome); });
      var f0 = open[0];
      h += '<a class="card tile s3" href="log.html#notes"><span class="tile-h"><span class="chip pink">' + ICON.trend + '</span>Forecasts</span><span class="big">' + open.length + "<small>open of " + f.length + "</small></span>" + (f0 ? '<p class="quote"><b>' + esc(f0.p) + "</b> " + esc(f0.t) + " by " + esc(f0.resolves) + "</p>" + pctBar(parseInt(f0.p, 10) || 0, 100, "pink", "Probability " + f0.p) : '<p class="sub">Each market note adds one.</p>') + "</a>";
      $("#tiles").innerHTML = h;
    }
    function spark(vals, color, ref, label) {
      var W = 220, H = 44, pad = 5, lo = Math.min.apply(null, vals.concat(ref == null ? [] : [ref])), hi = Math.max.apply(null, vals.concat(ref == null ? [] : [ref]));
      if (hi === lo) hi = lo + 1;
      var x = function (i) { return pad + (W - 2 * pad) * (vals.length === 1 ? .5 : i / (vals.length - 1)); }, y = function (v) { return pad + (H - 2 * pad) * (1 - (v - lo) / (hi - lo)); };
      var pts = vals.map(function (v, i) { return x(i).toFixed(1) + "," + y(v).toFixed(1); });
      var s = '<svg class="spark" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(label) + '">';
      s += '<polygon class="ar" fill="' + color + '" points="' + x(0).toFixed(1) + "," + H + " " + pts.join(" ") + " " + x(vals.length - 1).toFixed(1) + "," + H + '"/>';
      if (ref != null) s += '<line class="ref" x1="0" x2="' + W + '" y1="' + y(ref).toFixed(1) + '" y2="' + y(ref).toFixed(1) + '" vector-effect="non-scaling-stroke"/>';
      s += '<polyline class="ln" stroke="' + color + '" points="' + pts.join(" ") + '" vector-effect="non-scaling-stroke"/>';
      return s + "</svg>";
    }
    tiles();

    drawSkills($("#skills"));
    var dst = debateStats();
    radar($("#radar-mini"), dst, true);
    if ($("#reason-sum")) $("#reason-sum").innerHTML = reasonSummary(dst) + (dst.n ? "" : '<p class="sub">Say "debate" in chat to run the first session.</p>');

    // coming up
    // an estimate keeps its estimate label even when its projected date is today or tomorrow
    var up = allEvents().filter(function (x) { return (x.e || x.d) >= today; }).slice(0, 5);
    $("#dates").innerHTML = up.map(function (x, i) {
      var d = fromIso(x.d);
      return '<li' + (i === 0 ? ' class="next"' : "") + '><span class="dbox ' + x.k + '"><b>' + (x.approx ? "~" : d.getDate()) + "</b><span>" + MONTHS[d.getMonth()] + '</span></span><span class="tt">' + esc(x.t) + '<span class="in">' + whenText(x) + "</span></span></li>";
    }).join("") || '<li><span class="tt">No dates set.</span></li>';

    // this week
    var mon = mondayOf(now), sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    $("#week-range").textContent = mon.getDate() + " " + MONTHS[mon.getMonth()] + " to " + sun.getDate() + " " + MONTHS[sun.getMonth()];
    var wk = fillWeekly($("#weekly"), today, function () { week(); });
    function week() { var n = wk(); $("#week-bar").innerHTML = pctBar(n, D.weekly.length, "", n + " of " + D.weekly.length + " done this week"); }
    week();

    // consistency grid: one square a day, darker with each daily task done
    function heat() {
      var start = mondayOf(fromIso((D.phaseSpans && D.phaseSpans[0] && D.phaseSpans[0].d) || today)), thisMon = mondayOf(now), weeks = 15;
      var first = new Date(Math.max(start.getTime(), thisMon.getTime() - (weeks - 1) * 7 * 864e5));
      var h = '<div class="wdl" aria-hidden="true"><span></span><span>M</span><span></span><span>W</span><span></span><span>F</span><span></span><span>S</span></div><div class="cols">', lastMo = -1, full = 0, days = 0;
      for (var w = 0; w < weeks; w++) {
        var m = new Date(first); m.setDate(first.getDate() + w * 7);
        var showMo = m.getMonth() !== lastMo && (w === 0 || m.getDate() <= 7); if (showMo) lastMo = m.getMonth();
        h += '<div class="wk"><span class="mo">' + (showMo ? MONTHS[m.getMonth()] : "") + "</span>";
        for (var dI = 0; dI < 7; dI++) {
          var dt = new Date(m); dt.setDate(m.getDate() + dI); var ds = iso(dt), c = dayCount(ds);
          var pre = D.phaseSpans && D.phaseSpans[0] && ds < D.phaseSpans[0].d, fut = ds > today;
          if (!pre && !fut) { days++; if (c === dayAll(ds)) full++; }
          h += '<span class="c' + (pre ? " pre" : fut ? " fut" : c ? " l" + Math.min(3, c) : "") + (ds === today ? " tod" : "") + '" title="' + dt.getDate() + " " + MONTHS[dt.getMonth()] + (fut || pre ? "" : ": " + c + " of " + dayAll(ds)) + '"></span>';
        }
        h += "</div>";
      }
      $("#heat").innerHTML = h + "</div>";
      $("#heat").setAttribute("aria-label", "The full daily list done on " + full + " of " + days + " days so far");
      $("#heat-sub").textContent = "Full list on " + full + " of " + days + " days";
    }
    heat();

    // open relearn items
    var ol = $("#open-relearn");
    function relearn() {
      ol.innerHTML = "";
      var s = relearnSplit();
      if (!s.open.length) { ol.innerHTML = '<li class="empty">Nothing open. New misses from the weekly review land here.</li>'; }
      s.open.forEach(function (it) { ol.appendChild(checkRow(lead(it.t) + (it.model ? ' <a class="rest" href="log.html#relearn">Model answer in the Log</a>' : ""), false, function (v) { setDone("rl", it, v); hero(); tiles(); })); });
    }
    relearn();
    hero();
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

    if (window.ST_RECRUIT) { window.ST_RECRUIT.plan($("#program-list"), $("#chat-schedule")); }
  }

  // ===================================================================== Log
  function tipFor(plot, W, items) {
    var tip = $(".tip", plot), svg = $("svg", plot);
    function show(g) {
      var p = items[+g.dataset.i], k = svg.getBoundingClientRect().width / W;
      tip.innerHTML = p.html; tip.style.top = (p.y * k) + "px";
      // keep the tooltip inside the chart: centre it on the point unless that would push it past either edge
      var half = tip.offsetWidth / 2, pw = plot.clientWidth || W * k, left = Math.max(half, Math.min(pw - half, p.x * k));
      tip.style.left = left + "px"; tip.classList.add("on");
    }
    $$("g[data-i]", svg).forEach(function (g) {
      g.addEventListener("mouseenter", function () { show(g); }); g.addEventListener("focus", function () { show(g); });
      g.addEventListener("mouseleave", function () { tip.classList.remove("on"); }); g.addEventListener("blur", function () { tip.classList.remove("on"); });
    });
  }
  function zetaDays() {
    var out = [];
    (D.zeta || []).forEach(function (r) {
      var d = out.length && out[out.length - 1].day === r.day ? out[out.length - 1] : null;
      if (!d) { d = { day: r.day, runs: [] }; out.push(d); }
      d.runs.push(r.score);
    });
    out.forEach(function (d) {
      d.lo = Math.min.apply(null, d.runs); d.hi = Math.max.apply(null, d.runs);
      d.avg = d.runs.reduce(function (a, b) { return a + b; }, 0) / d.runs.length;
    });
    return out;
  }
  function zetaChart() {
    var plot = $("#zeta-plot");
    var z = D.zeta, st = zetaStats(), all = zetaDays(), MAXD = 14, days = all.slice(-MAXD), n = days.length, last = days[n - 1];
    var W = Math.max(300, Math.round(plot.clientWidth || 760)), H = W < 520 ? 220 : 250, L = 34, R = 18, T = 26, B = 34;
    var narrow = W < 520, padL = narrow ? 34 : 42, padR = narrow ? 34 : 40;
    $("#zeta-title").textContent = "Zetamac averaged " + one(last.avg) + " on " + last.day + "; best run is " + st.best;
    $("#zeta-sub").textContent = "Dot is the day's average, the bar its lowest to highest run · " + (all.length > MAXD ? "last " + MAXD + " days of " + all.length : st.n + " runs of 120 seconds");
    var lo = Math.floor((Math.min.apply(null, days.map(function (d) { return d.lo; })) - 3) / 10) * 10;
    var hi = Math.ceil((Math.max.apply(null, days.map(function (d) { return d.hi; })) + 3) / 10) * 10;
    var y = function (v) { return T + (H - T - B) * (1 - (v - lo) / (hi - lo)); };
    var x0 = L + padL, x1 = W - R - padR, gap = n > 1 ? (x1 - x0) / (n - 1) : 0;
    var x = function (i) { return n > 1 ? x0 + i * gap : (x0 + x1) / 2; };
    var rad = n > 1 ? Math.max(3, Math.min(narrow ? 4.5 : 5.5, gap / 3)) : 5.5, cap = Math.max(3, Math.min(5, gap / 4 || 5));
    var every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((x1 - x0) / (narrow ? 40 : 52)))));
    var bestIdx = -1; days.forEach(function (d, i) { if (d.hi === st.best) bestIdx = i; });
    var pts = days.map(function (d, i) {
      return { d: d, x: x(i), y: y(d.avg), html: "<b>" + one(d.avg) + " average</b> · " + esc(d.day) + "<br>" + (d.runs.length > 1 ? d.runs.length + " runs: " + d.runs.join(", ") : "1 run: " + d.runs[0]) };
    });
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Zetamac daily average, with each day\'s lowest and highest run. Latest average ' + one(last.avg) + "; best run " + st.best + '.">';
    for (var g = lo; g <= hi; g += 10) s += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(g) + '" y2="' + y(g) + '"/><text x="' + (L - 8) + '" y="' + (y(g) + 4) + '" text-anchor="end">' + g + "</text>";
    var shownMonth = "";
    var wk = 'stroke="var(--violet)" stroke-width="2" stroke-linecap="round" opacity=".4"';
    pts.forEach(function (p, i) {
      var d = p.d, X = p.x.toFixed(1);
      if (d.hi > d.lo) s += "<line " + wk + ' x1="' + X + '" x2="' + X + '" y1="' + y(d.hi).toFixed(1) + '" y2="' + y(d.lo).toFixed(1) + '"/><line ' + wk + ' x1="' + (p.x - cap).toFixed(1) + '" x2="' + (p.x + cap).toFixed(1) + '" y1="' + y(d.hi).toFixed(1) + '" y2="' + y(d.hi).toFixed(1) + '"/><line ' + wk + ' x1="' + (p.x - cap).toFixed(1) + '" x2="' + (p.x + cap).toFixed(1) + '" y1="' + y(d.lo).toFixed(1) + '" y2="' + y(d.lo).toFixed(1) + '"/>';
      if (i % every === (n - 1) % every) {
        var mo = d.day.split(" ")[1], firstOfMonth = mo !== shownMonth; shownMonth = mo;
        s += '<text x="' + X + '" y="' + (H - 10) + '" text-anchor="middle">' + esc(narrow && !firstOfMonth ? d.day.split(" ")[0] : d.day) + "</text>";
      }
    });
    if (n > 1) s += '<polyline class="ln" style="opacity:1" points="' + pts.map(function (p) { return p.x.toFixed(1) + "," + p.y.toFixed(1); }).join(" ") + '"/>';
    var slot = n > 1 ? gap : x1 - x0;
    pts.forEach(function (p, i) {
      s += '<g tabindex="0" data-i="' + i + '"><circle class="pt' + (i === n - 1 ? " hi" : "") + '" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + rad.toFixed(1) + '"/><rect class="hit" x="' + (p.x - slot / 2).toFixed(1) + '" y="' + T + '" width="' + slot.toFixed(1) + '" height="' + (H - T - B) + '"/></g>';
    });
    if (n > 1) s += '<text class="v" x="' + (pts[0].x - rad - 5).toFixed(1) + '" y="' + (pts[0].y + 4).toFixed(1) + '" text-anchor="end">' + one(days[0].avg) + "</text>";
    s += '<text class="v" x="' + (pts[n - 1].x + rad + 5).toFixed(1) + '" y="' + (pts[n - 1].y + 4).toFixed(1) + '">' + one(last.avg) + "</text>";
    if (bestIdx >= 0) s += '<text x="' + pts[bestIdx].x.toFixed(1) + '" y="' + (y(st.best) - 8).toFixed(1) + '" text-anchor="middle">Best ' + st.best + "</text>";
    plot.innerHTML = s + '</svg><div class="tip" role="status"></div>';
    tipFor(plot, W, pts);
  }
  function eightyChart() {
    var plot = $("#e80-plot"), e = (D.eighty || []).slice().reverse(); if (!plot || !e.length) return;
    var W = Math.max(260, Math.round(plot.clientWidth || 420)), H = 250, L = 34, R = 14, T = 22, B = 34, MARK = 70;
    var best = Math.max.apply(null, e.map(function (r) { return r.net; }));
    $("#e80-title").textContent = "80 in 8 latest is " + e[e.length - 1].net + "; best " + best;
    $("#e80-sub").textContent = "Net score · " + e.length + " runs";
    var hi = Math.ceil((Math.max(best, MARK) + 5) / 20) * 20, y = function (v) { return T + (H - T - B) * (1 - v / hi); };
    var slot = (W - L - R) / e.length, bw = Math.min(46, slot - 12);
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="80 in 8 net score by day against the mark of ' + MARK + '.">';
    for (var g = 0; g <= hi; g += 20) s += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(g) + '" y2="' + y(g) + '"/><text x="' + (L - 8) + '" y="' + (y(g) + 4) + '" text-anchor="end">' + g + "</text>";
    var items = e.map(function (r, i) {
      var x = L + slot * i + (slot - bw) / 2, top = y(r.net), h = y(0) - top, rr = Math.min(4, h);
      var d = "M" + x.toFixed(1) + "," + y(0).toFixed(1) + "V" + (top + rr).toFixed(1) + "q0,-" + rr + " " + rr + ",-" + rr + "h" + (bw - 2 * rr).toFixed(1) + "q" + rr + ",0 " + rr + "," + rr + "V" + y(0).toFixed(1) + "z";
      s += '<g tabindex="0" data-i="' + i + '"><path class="bar' + (r.net < MARK ? " lo" : "") + '" d="' + d + '"/><rect class="hit" x="' + (L + slot * i).toFixed(1) + '" y="' + T + '" width="' + slot.toFixed(1) + '" height="' + (H - T - B) + '"/></g>';
      s += '<text class="v" x="' + (x + bw / 2).toFixed(1) + '" y="' + (top - 7).toFixed(1) + '" text-anchor="middle">' + r.net + '</text><text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + esc(W < 380 ? r.day.split(" ")[0] : r.day) + "</text>";
      return { x: x + bw / 2, y: top, html: "<b>" + r.net + " net</b> · " + esc(r.day) + "<br>" + r.right + " right, " + r.wrong + " wrong, " + esc(r.acc) + ", " + esc(r.sec) + " s each" };
    });
    s += '<line class="ref" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(MARK) + '" y2="' + y(MARK) + '"/><text x="' + (W - R) + '" y="' + (y(MARK) - 6) + '" text-anchor="end">Mark to hold ' + MARK + "</text></svg>";
    plot.innerHTML = s + '<div class="tip" role="status"></div>';
    tipFor(plot, W, items);
  }

  // both drills on one date axis and one score scale: Zetamac's daily average and the 80 in 8 net score
  function bothChart() {
    var plot = $("#both-plot"); if (!plot) return;
    var zd = zetaDays().map(function (d) { return { k: dayIso(d.day), day: d.day, v: d.avg, runs: d.runs }; }).filter(function (d) { return d.k; });
    var ed = (D.eighty || []).map(function (r) { return { k: dayIso(r.day), day: r.day, v: r.net, r: r }; }).filter(function (d) { return d.k; });
    ed.sort(function (a, b) { return a.k < b.k ? -1 : 1; });
    if (!zd.length && !ed.length) return;
    var MARK = 70, keys = {};
    zd.forEach(function (d) { keys[d.k] = 1; }); ed.forEach(function (d) { keys[d.k] = 1; });
    var dates = Object.keys(keys).sort(), k0 = fromIso(dates[0]), span = Math.max(1, (fromIso(dates[dates.length - 1]) - k0) / 864e5);
    var W = Math.max(300, Math.round(plot.clientWidth || 900)), narrow = W < 560, H = narrow ? 240 : 280, L = 34, R = narrow ? 40 : 52, T = 20, B = 34;
    var all = zd.map(function (d) { return d.v; }).concat(ed.map(function (d) { return d.v; }), [MARK]);
    var lo = Math.floor((Math.min.apply(null, all) - 4) / 10) * 10, hi = Math.ceil((Math.max.apply(null, all) + 4) / 10) * 10;
    var y = function (v) { return T + (H - T - B) * (1 - (v - lo) / (hi - lo)); };
    var x0 = L + 14, x1 = W - R, x = function (k) { return x0 + (x1 - x0) * ((fromIso(k) - k0) / 864e5) / span; };
    var zl = zd[zd.length - 1], el = ed[ed.length - 1];
    $("#both-title").textContent = (zl ? "Zetamac " + one(zl.v) + " on " + zl.day : "") + (zl && el ? "; " : "") + (el ? "80 in 8 net " + el.v + " on " + el.day : "");
    $("#both-sub").textContent = "Both on one scale · " + dates.length + " days from " + zd.concat(ed).sort(function (a, b) { return a.k < b.k ? -1 : 1; })[0].day;
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Zetamac daily average and 80 in 8 net score by date, on one score scale. Latest Zetamac ' + (zl ? one(zl.v) : "none") + "; latest 80 in 8 " + (el ? el.v : "none") + '. Full numbers are in the tables below.">';
    for (var g = lo; g <= hi; g += 10) s += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(g) + '" y2="' + y(g) + '"/><text x="' + (L - 8) + '" y="' + (y(g) + 4) + '" text-anchor="end">' + g + "</text>";
    // date labels: thin them to fit
    var every = Math.max(1, Math.ceil(dates.length / Math.max(2, Math.floor((x1 - x0) / (narrow ? 44 : 58)))));
    dates.forEach(function (k, i) {
      if ((dates.length - 1 - i) % every) return;
      var dt = fromIso(k); s += '<text x="' + x(k).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + dt.getDate() + (narrow ? "" : " " + MONTHS[dt.getMonth()]) + "</text>";
    });
    s += '<line class="ref" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(MARK) + '" y2="' + y(MARK) + '"/>';
    function line(list, cls) { return list.length > 1 ? '<polyline class="' + cls + '" points="' + list.map(function (d) { return x(d.k).toFixed(1) + "," + y(d.v).toFixed(1); }).join(" ") + '"/>' : ""; }
    s += line(zd, "bz") + line(ed, "be");
    zd.forEach(function (d) { s += '<circle class="mz" cx="' + x(d.k).toFixed(1) + '" cy="' + y(d.v).toFixed(1) + '" r="4.5"/>'; });
    ed.forEach(function (d) { s += '<rect class="me" x="' + (x(d.k) - 4.5).toFixed(1) + '" y="' + (y(d.v) - 4.5).toFixed(1) + '" width="9" height="9" rx="1.5"/>'; });
    // direct labels at the line ends, nudged apart if they would collide
    var ly = [];
    if (zl) ly.push({ v: zl.v, t: one(zl.v), x: x(zl.k), yy: y(zl.v) });
    if (el) ly.push({ v: el.v, t: String(el.v), x: x(el.k), yy: y(el.v) });
    if (ly.length === 2 && Math.abs(ly[0].yy - ly[1].yy) < 14) { var up = ly[0].yy <= ly[1].yy ? 0 : 1, mid = (ly[0].yy + ly[1].yy) / 2; ly[up].yy = mid - 7; ly[1 - up].yy = mid + 7; }
    ly.forEach(function (l) { s += '<text class="v" x="' + (l.x + 9).toFixed(1) + '" y="' + (l.yy + 4).toFixed(1) + '">' + l.t + "</text>"; });
    // one hover column per date, with a crosshair
    var zmap = {}, emap = {}; zd.forEach(function (d) { zmap[d.k] = d; }); ed.forEach(function (d) { emap[d.k] = d; });
    var items = dates.map(function (k, i) {
      var a = x(i ? dates[i - 1] : k), b = x(i < dates.length - 1 ? dates[i + 1] : k), X = x(k);
      var left = i ? (a + X) / 2 : X - 12, right = i < dates.length - 1 ? (X + b) / 2 : X + 12;
      var z = zmap[k], e = emap[k], top = Math.min(z ? y(z.v) : H, e ? y(e.v) : H);
      s += '<g tabindex="0" data-i="' + i + '"><line class="xh" x1="' + X.toFixed(1) + '" x2="' + X.toFixed(1) + '" y1="' + T + '" y2="' + (H - B) + '"/><rect class="hit" x="' + left.toFixed(1) + '" y="' + T + '" width="' + Math.max(8, right - left).toFixed(1) + '" height="' + (H - T - B) + '"/></g>';
      var dt = fromIso(k);
      return { x: X, y: top, html: "<b>" + dt.getDate() + " " + MONTHS[dt.getMonth()] + "</b><br>Zetamac: " + (z ? one(z.v) + " average of " + z.runs.length + (z.runs.length === 1 ? " run" : " runs") : "no runs") + "<br>80 in 8: " + (e ? e.v + " net, " + e.r.right + " right, " + e.r.wrong + " wrong" : "no run") };
    });
    plot.innerHTML = s + '</svg><div class="tip" role="status"></div>';
    tipFor(plot, W, items);
  }
  function renderLog() {
    bothChart(); zetaChart(); eightyChart();
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { bothChart(); zetaChart(); eightyChart(); }, 150); });
    var zt = $("#zeta-table"); zt.setAttribute("data-scroll", "");
    zt.innerHTML = table(["Date", "Run", "Score", "Note"], D.zeta.slice().reverse().map(function (r) { return [esc(r.day), r.run, r.score, esc(r.note)]; }), [0, 1, 1, 0]);
    var et = $("#e80-table"); et.setAttribute("data-scroll", "");
    et.innerHTML = table(["Date", "Net", "Right", "Wrong", "Answered", "Accuracy", "Sec per question"], D.eighty.map(function (r) { return [esc(r.day), r.net + (r.note ? '<sup title="' + esc(r.note) + '">*</sup>' : ""), r.right, r.wrong, r.answered, esc(r.acc), esc(r.sec)]; }), [0, 1, 1, 1, 1, 1, 1]);
    var en = D.eighty.filter(function (r) { return r.note; }).map(function (r) { return "<p class=\"fine\">* " + esc(r.day) + ": " + esc(r.note) + "</p>"; }).join(""); if (en) et.insertAdjacentHTML("beforeend", en);
    drawSkills($("#skills"));
    $("#review-table").innerHTML = table(["Date", "Section", "Level", "Solid"], D.review.slice().reverse().map(function (r) { return [esc(r.date), esc(r.section), esc(r.level), esc(r.solid)]; }));

    var ro = $("#relearn-open"), rd = $("#relearn-done");
    function relearn() {
      ro.innerHTML = ""; rd.innerHTML = "";
      var s = relearnSplit(), all = s.open.length + s.done.length;
      if (!s.open.length) ro.innerHTML = '<li class="empty">Nothing open. New misses from the weekly review land here.</li>';
      s.open.forEach(function (it) { ro.appendChild(checkRow(rlHtml(it), false, function (v) { setDone("rl", it, v); relearn(); })); });
      s.done.forEach(function (it) { rd.appendChild(checkRow(rlHtml(it), true, function (v) { setDone("rl", it, v); relearn(); })); });
      $("#relearn-done-sum").textContent = "Cleared (" + s.done.length + ")";
      $("#relearn-sub").textContent = s.done.length + " of " + all + " cleared";
      $("#relearn-bar").innerHTML = pctBar(s.done.length, all, "orange", s.done.length + " of " + all + " cleared");
    }
    relearn();

    var f = D.forecasts || [];
    $("#forecasts").innerHTML = f.length ? '<ul class="fc">' + f.map(function (x) {
      var mk = dayIso(x.made), rs = dayIso(x.resolves), span = mk && rs ? daysBetween(mk, rs) : 0, gone = mk ? Math.max(0, Math.min(span, daysBetween(mk, today))) : 0;
      var left = rs ? daysBetween(today, rs) : null, open = !x.outcome || /open/i.test(x.outcome);
      var ups = (x.updates || []).length ? '<ul class="u">' + x.updates.map(function (u) { return "<li>" + esc(u) + "</li>"; }).join("") + "</ul>" : '<p class="u">No updates yet.</p>';
      return '<li><span class="p">' + esc(x.p) + '</span><span class="q">' + esc(x.t) + '<span class="st">' + esc(x.outcome || "Open") + '</span></span><span class="m">Made ' + esc(x.made) + " · resolves " + esc(x.resolves) + (open && left != null && left >= 0 ? " · " + left + " days left" : "") + "</span>" + (span ? pctBar(gone, span, "pink", gone + " of " + span + " days elapsed") : "") + ups + "</li>";
    }).join("") + "</ul>" : '<p class="fine">No forecasts yet. A forecast is optional; each keeps its probability and date.</p>';
    $("#note-list").innerHTML = D.notes.map(function (n) {
      return '<details class="note"><summary><span class="nd">' + esc(n.date) + "</span><span>" + esc(n.title) + '</span></summary><div class="nb">' + n.html + (n.errata || []).map(function (e) { return '<p class="erratum"><strong>Correction, ' + esc(e.d) + ":</strong> " + e.t + "</p>"; }).join("") + "</div></details>";
    }).join("");
    renderNetwork();
  }

  // people met and the follow-ups owed to each; names stay out of the published data
  function renderNetwork() {
    var N = D.networking, ul = $("#nw-people"); if (!N || !ul) return;
    var people = N.people || [], wins = N.windows || [];
    function stepDone(p, s) { var o = load("nw", {}), k = p.id + ":" + s.id; return k in o ? o[k] : !!s.d; }
    function dayLabel(v) { return /^\d{4}-\d{2}-\d{2}$/.test(v || "") ? short(fromIso(v)) : v || ""; }
    function dueHtml(s, done) {
      if (done || !s.due) return "";
      var k = /^\d{4}-\d{2}-\d{2}$/.test(s.due) ? s.due : dayIso(s.due), late = k && k < today, early = s.from && today < s.from;
      var range = s.from ? fromIso(s.from).getDate() + " to " + dayLabel(s.due) : dayLabel(s.due);
      return '<span class="min' + (late ? " late" : "") + '">' + (late ? "Overdue since " + short(new Date(fromIso(k).getTime() + 864e5)) : early ? "Due " + range : "Due by " + dayLabel(s.due)) + "</span>";
    }
    function sub() {
      var open = 0; people.forEach(function (p) { (p.steps || []).forEach(function (s) { if (!stepDone(p, s)) open++; }); });
      $("#nw-sub").textContent = people.length + (people.length === 1 ? " person" : " people") + " · " + (open ? open + (open === 1 ? " follow-up open" : " follow-ups open") : "no follow-ups open");
    }
    ul.innerHTML = people.length ? "" : '<li class="empty">Nobody logged yet. People you meet are added from the roadmap\'s networking table.</li>';
    people.forEach(function (p) {
      var li = document.createElement("li");
      li.innerHTML = '<div class="who"><b>' + esc(p.firm) + (p.role ? ' <span class="tag">' + esc(p.role) + "</span>" : "") + "</b><span>Met " + esc(dayLabel(p.met)) + (p.where ? " · " + esc(p.where) : "") + '</span></div><ul class="checks plain" aria-label="Follow-ups"></ul>';
      var cl = $(".checks", li);
      (p.steps || []).forEach(function (s) {
        var done = stepDone(p, s);
        var row = checkRow(esc(s.t), done, function (v) {
          var o = load("nw", {}); o[p.id + ":" + s.id] = v; save("nw", o);
          var m = $(".min", row); if (m) m.remove(); if (!v) row.insertAdjacentHTML("beforeend", dueHtml(s, false));
          sub();
        }, dueHtml(s, done));
        cl.appendChild(row);
      });
      ul.appendChild(li);
    });
    sub();
    if (window.ST_RECRUIT) window.ST_RECRUIT.logWindows($("#nw-windows"), $("#nw-held"));
    $("#nw-rule").textContent = N.rule || "";
  }

  // =============================================================== Know cold
  function renderKnow() {
    var secs = $$("details.sec"), status = $("#q-status"), q = $("#q"), btn = $("#toggle-all");
    drawSkills($("#skills"));
    // fill-in levels, saved with the other ticks
    var lv = load("levels", {});
    $$(".levels tbody tr").forEach(function (tr) {
      var tds = $$("td", tr), key = hash(tds[0].textContent);
      [1, 2].forEach(function (i) {
        var td = tds[i]; if (!td) return;
        td.classList.add("edit");
        td.setAttribute("aria-label", (i === 1 ? "Level for " : "As of date for ") + tds[0].textContent);
        if (lv[key + i]) td.textContent = lv[key + i];
        if (canWrite()) {
          td.contentEditable = "plaintext-only"; if (td.contentEditable !== "plaintext-only") td.contentEditable = "true";
          td.addEventListener("blur", function () { var v = td.textContent.trim(); if ((lv[key + i] || "") !== v) { lv[key + i] = v; save("levels", lv); } });
          td.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); td.blur(); } });
        } else {
          td.tabIndex = 0; td.setAttribute("role", "button");
          td.addEventListener("click", openSync);
          td.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openSync(); } });
        }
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

  // =============================================================== Reasoning
  var CRIT = [["Curiosity", "Intellectual curiosity"], ["Independence", "Independent thinking"], ["First principles", "First-principles reasoning"], ["Logic", "Logical rigor"], ["Causality", "Causal reasoning"], ["Flexibility", "Intellectual flexibility"], ["Honesty", "Intellectual honesty"], ["Originality", "Originality"], ["Precision", "Verbal precision"], ["Disagreement", "Performance under disagreement"]];
  var DOMAINS = ["Economic and philosophical reasoning", "Human behavior and incentives", "Political economy and institutional design", "Technology, artificial intelligence and civilization", "Historical counterfactuals", "Ethics and moral dilemmas", "Geopolitics and international relations", "Probability and decisions under uncertainty", "Experimental design and causality", "Abstract and unconventional"];
  function mean(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }
  function one(v) { return v == null ? "" : (Math.round(v * 10) / 10).toFixed(1); }
  function debateStats() {
    var B = D.debates || {}, S = (B.sessions || []).filter(function (x) { return x.scores && x.scores.length === CRIT.length; });
    function per(list) { return CRIT.map(function (c, i) { return mean(list.map(function (x) { return x.scores[i]; })); }); }
    var last5 = S.slice(-5);
    return { S: S, n: S.length, target: B.target || 60, level: B.level || 1, weak: B.weaknesses || [],
      last: S.length ? S[S.length - 1].scores : null, five: S.length ? per(last5) : null, all: S.length ? per(S) : null,
      avg5: S.length ? mean(last5.map(function (x) { return mean(x.scores); })) : null,
      sess: S.map(function (x) { return mean(x.scores); }) };
  }
  // ten-axis profile: the filled shape is the average of the last five sessions, the outline is the latest one
  function radar(el, st, small) {
    if (!el) return;
    small = small || (el.clientWidth || 600) < 440;
    var W = small ? 360 : 520, H = small ? 260 : 440, cx = W / 2, cy = H / 2 + (small ? 2 : 4), R = small ? 86 : 156, N = CRIT.length, TARGET = 7;
    function pt(i, v) { var a = -Math.PI / 2 + i * 2 * Math.PI / N, r = R * v / 10; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
    function poly(vals) { return vals.map(function (v, i) { var p = pt(i, v); return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "); }
    function ringPts(v) { return poly(CRIT.map(function () { return v; })); }
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + (st.n ? "Reasoning scores out of 10 on ten criteria. Average of the last five sessions and the latest session." : "Reasoning profile, empty until the first debate.") + '">';
    [2, 4, 6, 8, 10].forEach(function (v) { s += '<polygon class="rg" points="' + ringPts(v) + '"/>'; });
    CRIT.forEach(function (c, i) { var p = pt(i, 10); s += '<line class="rg" x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '"/>'; });
    s += '<polygon class="rtarget" points="' + ringPts(TARGET) + '"/>';
    if (!small) { (st.n ? [2, 4, 6, 8, 10] : [6, 8, 10]).forEach(function (v) { var p = pt(0, v); s += '<text class="rtick" x="' + (p[0] + 5).toFixed(1) + '" y="' + (p[1] + 4).toFixed(1) + '">' + v + "</text>"; }); }
    if (st.five) s += '<polygon class="rarea" points="' + poly(st.five) + '"/><polygon class="rline" points="' + poly(st.five) + '"/>';
    if (st.last && st.n > 1) s += '<polygon class="rlast" points="' + poly(st.last) + '"/>';
    var items = [];
    CRIT.forEach(function (c, i) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / N, lx = cx + (R + (small ? 12 : 16)) * Math.cos(a), ly = cy + (R + (small ? 12 : 16)) * Math.sin(a);
      var anchor = Math.abs(Math.cos(a)) < 0.2 ? "middle" : Math.cos(a) > 0 ? "start" : "end", dy = Math.sin(a) < -0.5 ? -4 : Math.sin(a) > 0.5 ? 12 : 4;
      s += '<text class="rlab" x="' + lx.toFixed(1) + '" y="' + (ly + dy).toFixed(1) + '" text-anchor="' + anchor + '">' + esc(c[0]) + (st.five && !small ? '<tspan class="rval" dx="5">' + one(st.five[i]) + "</tspan>" : "") + "</text>";
      if (st.five) {
        var p = pt(i, st.five[i]);
        s += '<g tabindex="0" data-i="' + i + '"><circle class="rdot" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (small ? 3.5 : 4.5) + '"/><circle class="hit" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="14"/></g>';
        items.push({ x: p[0], y: p[1], html: "<b>" + esc(c[1]) + "</b><br>Last five " + one(st.five[i]) + " · latest " + one(st.last[i]) + " · all " + one(st.all[i]) });
      }
    });
    if (!st.n) s += '<text class="rempty" x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle">No sessions yet</text><text class="rtick" x="' + cx + '" y="' + (cy + 15) + '" text-anchor="middle">The first debate fills this in</text>';
    s += "</svg>";
    el.innerHTML = s + '<div class="tip" role="status"></div>';
    if (items.length) tipFor(el, W, items);
  }
  function reasonSummary(st) {
    var lv = st.level, h = '<p class="big">' + st.n + "<small>of " + st.target + " sessions</small></p>" + pctBar(st.n, st.target, "", st.n + " of " + st.target + " sessions");
    h += '<dl class="pfacts"><div><dt>Level</dt><dd>' + lv + " of 4</dd></div><div><dt>Average, last five</dt><dd>" + (st.avg5 == null ? "No sessions yet" : one(st.avg5) + " of 10, from " + Math.min(5, st.S.length) + (Math.min(5, st.S.length) === 1 ? " session" : " sessions")) + "</dd></div><div><dt>Mark to reach</dt><dd>7 at Level 4</dd></div></dl>";
    return h;
  }
  function trendChart(el, st) {
    if (!el) return;
    if (st.n < 2) { el.innerHTML = '<p class="empty-note">' + (st.n ? "One session so far. The trend appears from the second." : "No sessions yet. Each debate adds a point here.") + "</p>"; return; }
    var W = Math.max(280, Math.round(el.clientWidth || 560)), H = 230, L = 30, R = 20, T = 16, B = 30, n = st.n;
    var x = function (i) { return L + (W - L - R) * (n === 1 ? .5 : i / (n - 1)); }, y = function (v) { return T + (H - T - B) * (1 - v / 10); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Average score by session, out of 10, against the mark of 7.">';
    [0, 2, 4, 6, 8, 10].forEach(function (g) { s += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(g) + '" y2="' + y(g) + '"/><text x="' + (L - 8) + '" y="' + (y(g) + 4) + '" text-anchor="end">' + g + "</text>"; });
    s += '<line class="ref" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(7) + '" y2="' + y(7) + '"/><text x="' + (L + 4) + '" y="' + (y(7) - 7) + '">Mark to reach 7</text>';
    var pts = st.sess.map(function (v, i) { return { x: x(i), y: y(v), v: v, s: st.S[i] }; });
    s += '<polyline class="tl" points="' + pts.map(function (p) { return p.x.toFixed(1) + "," + p.y.toFixed(1); }).join(" ") + '"/>';
    var every = Math.max(1, Math.ceil(n / 8));
    pts.forEach(function (p, i) {
      p.html = "<b>" + one(p.v) + "</b> · session " + (p.s.no || i + 1) + ", " + esc(p.s.date || "") + "<br>" + esc(p.s.topic || "");
      s += '<g tabindex="0" data-i="' + i + '"><circle class="tp" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="4.5"/><circle class="hit" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="14"/></g>';
      if (i % every === 0 || i === n - 1) s += '<text x="' + p.x.toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle">' + (p.s.no || i + 1) + "</text>";
    });
    var lp = pts[n - 1]; s += '<text class="v" x="' + lp.x.toFixed(1) + '" y="' + (lp.y - 11).toFixed(1) + '" text-anchor="middle">' + one(lp.v) + "</text></svg>";
    el.innerHTML = s + '<div class="tip" role="status"></div>';
    tipFor(el, W, pts);
  }
  function renderReasoning() {
    var st = debateStats();
    radar($("#radar"), st, false);
    var rr; window.addEventListener("resize", function () { clearTimeout(rr); rr = setTimeout(function () { radar($("#radar"), st, false); }, 150); });
    $("#reason-sum").innerHTML = reasonSummary(st);
    var counts = {}; st.S.forEach(function (x) { counts[x.domain] = (counts[x.domain] || 0) + 1; });
    var used = DOMAINS.filter(function (d) { return counts[d]; }).length;
    $("#dom-sub").textContent = used + " of " + DOMAINS.length + " covered";
    $("#domains").innerHTML = DOMAINS.map(function (d) { return '<li class="' + (counts[d] ? "on" : "") + '"><span>' + esc(d) + "</span><b>" + (counts[d] || 0) + "</b></li>"; }).join("");
    trendChart($("#trend"), st);
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { trendChart($("#trend"), st); }, 150); });
    $("#weak").innerHTML = st.weak.length ? st.weak.map(function (w) { return "<li><b>" + esc(w.t) + "</b>" + (w.seen ? '<span class="in">' + esc(w.seen) + "</span>" : "") + (w.fix ? "<span>" + esc(w.fix) + "</span>" : "") + "</li>"; }).join("") : '<li class="empty">None recorded. A weakness is listed once it shows up in two sessions.</li>';
    var rows = CRIT.map(function (c, i) {
      var v = st.five ? st.five[i] : null;
      return "<tr><td>" + esc(c[1]) + '</td><td class="n">' + (st.last ? one(st.last[i]) : "") + '</td><td class="n">' + one(v) + '</td><td class="n">' + (st.all ? one(st.all[i]) : "") + '</td><td class="barcell">' + pctBar(v == null ? 0 : v * 10, 100, "", v == null ? "No score yet" : one(v) + " of 10") + "</td></tr>";
    }).join("");
    $("#crit-table").innerHTML = '<table><thead><tr><th>Criterion</th><th class="n">Latest</th><th class="n">Last five</th><th class="n">All</th><th>Last five, out of 10</th></tr></thead><tbody>' + rows + "</tbody></table>";
    $("#crit-table").setAttribute("data-scroll", "");
    var sl = $("#session-table"); sl.setAttribute("data-scroll", "");
    sl.innerHTML = st.n ? table(["No.", "Date", "Topic", "Domain", "Level", "Average"], st.S.slice().reverse().map(function (x, i) { return [x.no || st.n - i, esc(x.date || ""), esc(x.topic || ""), esc(x.domain || ""), x.level || "", one(mean(x.scores))]; }), [1, 0, 0, 0, 1, 1]) : '<p class="empty-note">No sessions yet. Say "debate" in chat to run the first one.</p>';
  }

  // ================================================================ Calendar
  function renderCalendar() {
    var KIND = { school: "School", recruit: "Recruiting", plan: "Plan" };
    var first = new Date(2026, 11, 1), count = 18, ev = allEvents();
    var show = { school: true, recruit: true, plan: true };
    var WD = ["S", "M", "T", "W", "T", "F", "S"];
    var months = []; for (var m = 0; m < count; m++) months.push(new Date(first.getFullYear(), first.getMonth() + m, 1));
    var spanStart = iso(first), spanEnd = iso(new Date(first.getFullYear(), first.getMonth() + count, 0)), spanDays = (fromIso(spanEnd) - first) / 864e5 + 1;
    function pct(s) { return Math.max(0, Math.min(100, 100 * ((fromIso(s) - first) / 864e5) / spanDays)); }

    // month labels carry the year where it changes, since the span crosses two new years
    var g = '<div class="gm">' + months.map(function (d, i) { return '<span' + (iso(d).slice(0, 7) === today.slice(0, 7) ? ' class="cur"' : "") + ">" + MONTHS[d.getMonth()] + (i === 0 || d.getMonth() === 0 ? "<small>" + String(d.getFullYear()).slice(2) + "</small>" : "") + "</span>"; }).join("") + "</div>";
    (D.phaseSpans || []).forEach(function (p) {
      var l = pct(p.d), r = pct(iso(new Date(fromIso(p.e).getTime() + 864e5)));
      var cls = today > p.e ? " past" : today >= p.d ? " now" : "";
      g += '<div class="gr"><span class="gb' + cls + '" style="left:' + l.toFixed(2) + "%;width:" + (r - l).toFixed(2) + '%">' + esc(p.n) + '<span class="gn">: ' + esc(p.name) + "</span></span>" + (today >= spanStart && today <= spanEnd ? '<i class="gt" style="left:' + pct(today).toFixed(2) + '%"></i>' : "") + "</div>";
    });
    var later = ev.filter(function (x) { return x.d > spanEnd; }).length;
    g += '<p class="fine gend">This calendar ends in May 2028. ' + (later ? later + (later === 1 ? " later date is" : " later dates are") + " not drawn here; " : "") + 'later windows, such as Singapore postings for summer 2029 (expected from July 2028), are tracked in <a href="recruiting.html#opportunities">Recruiting</a>.</p>';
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
          var c = dayCount(ds), done = c === dayAll(ds);
          var label = n + " " + FULL[mo] + (ds === today ? ", today" : "") + (names.length ? ": " + names.join("; ") : "") + (done ? ". Daily list done" : c ? ". " + c + " of " + dayAll(ds) + " done" : "");
          cells += '<button type="button" class="' + cls + '" data-d="' + ds + '" aria-pressed="' + (ds === sel) + '" aria-label="' + esc(label) + '">' + n + (done ? CHECK : "") + (pips ? '<span class="pips">' + pips + "</span>" : "") + "</button>";
        }
        var items = list.map(function (x) {
          var a = fromIso(x.d), z = x.e ? fromIso(x.e) : null, when;
          if (x.approx) when = x.approx + ", estimate";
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
      var rel = sel === today ? "Today" : sel < today ? "Past day" : daysBetween(today, sel) === 1 ? "Tomorrow" : "";
      var h = '<div class="head"><h3>' + DAYS[d.getDay()] + ", " + d.getDate() + " " + FULL[d.getMonth()] + (rel ? ' <span class="rel">' + rel + "</span>" : "") + '</h3><p class="sub" id="day-meter" aria-live="polite"></p></div>';
      if (todays.length) h += '<ul class="on">' + todays.map(function (x) { return '<li><i class="dot ' + x.k + '"></i>' + esc(x.t) + "</li>"; }).join("") + "</ul>";
      if (examDay(sel)) h += '<p class="notice">Exam period: the market note and one Zetamac run are the whole list, about 20 minutes.</p>';
      h += '<ul class="checks" id="day-daily"></ul><details class="wk"><summary>This week\'s list</summary><ul class="checks" id="day-weekly"></ul></details>';
      box.innerHTML = h;
      function meter() {
        var c = dayCount(sel);
        $("#day-meter").innerHTML = c === dayAll(sel) ? '<span class="all">All done</span>' : c + " of " + dayAll(sel) + " done";
        var cell = $('.dy[data-d="' + sel + '"]');
        if (cell) { var ok = $(".ok", cell); if (c === dayAll(sel) && !ok) cell.insertAdjacentHTML("beforeend", CHECK); if (c < dayAll(sel) && ok) ok.remove(); }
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

  // =============================================================== Dossier
  // Profiles are sealed to a public key before they reach this site. The matching private key is kept in the
  // repository only in wrapped form, locked by a passphrase that is typed on the device and never sent anywhere.
  var RAWBASE = "https://raw.githubusercontent.com/" + GH.owner + "/" + GH.repo + "/" + GH.branch + "/";
  var SUB = window.crypto && window.crypto.subtle, CURVE = { name: "ECDH", namedCurve: "P-256" }, KDF_ITER = 600000;
  var V = { rec: null, sha: null, key: null, kept: false, timer: null };
  function b64(buf) { var s = "", u = new Uint8Array(buf); for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }
  function unb64(s) { var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function utf8(s) { return new TextEncoder().encode(s); }
  function vaultPull() {
    return fetch(API + "/contents/vault.json?ref=" + GH.branch + "&t=" + Date.now(), { headers: heads(), cache: "no-store" }).then(function (r) {
      if (r.status === 404) return null;
      if (!r.ok) throw new Error("api");
      return r.json().then(function (j) { V.sha = j.sha; return JSON.parse(dec(j.content)); });
    }).catch(function () {
      return fetch(RAWBASE + "vault.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (r.status === 404) return null; if (!r.ok) throw new Error("raw"); return r.json(); });
    });
  }
  function vaultPut(rec, retried) {
    return ensureBranch().then(function () {
      var body = { message: "Vault key", content: enc(JSON.stringify(rec)), branch: GH.branch };
      if (V.sha) body.sha = V.sha;
      return fetch(API + "/contents/vault.json", { method: "PUT", headers: heads(true), body: JSON.stringify(body) });
    }).then(function (r) {
      if ((r.status === 409 || r.status === 422) && !retried) {
        // an older record is in the way and its version was not known: look it up, then replace it
        return fetch(API + "/contents/vault.json?ref=" + GH.branch + "&t=" + Date.now(), { headers: heads(), cache: "no-store" }).then(function (g) { return g.json(); })
          .then(function (j) { V.sha = j.sha; return vaultPut(rec, true); });
      }
      if (!r.ok) throw new Error("save " + r.status);
      return r.json().then(function (j) { V.sha = j.content.sha; });
    });
  }
  function passKey(pass, salt, iter) {
    iter = Math.max(100000, Math.min(5000000, +iter || KDF_ITER));
    return SUB.importKey("raw", utf8(pass.normalize("NFKC")), "PBKDF2", false, ["deriveKey"]).then(function (k) {
      return SUB.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: salt, iterations: iter }, k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    });
  }
  function vaultCreate(pass) {
    var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), pair, pub, id;
    return SUB.generateKey(CURVE, true, ["deriveBits"]).then(function (p) { pair = p; return SUB.exportKey("raw", p.publicKey); })
      .then(function (raw) { pub = raw; return SUB.digest("SHA-256", raw); })
      .then(function (h) { id = b64(h).slice(0, 16); return Promise.all([passKey(pass, salt, KDF_ITER), SUB.exportKey("pkcs8", pair.privateKey)]); })
      .then(function (r) { return SUB.encrypt({ name: "AES-GCM", iv: iv, additionalData: utf8(id) }, r[0], r[1]); })
      .then(function (ct) { return { v: 1, id: id, made: today, kdf: { name: "PBKDF2", hash: "SHA-256", iter: KDF_ITER, salt: b64(salt) }, pub: b64(pub), wrapped: { iv: b64(iv), ct: b64(ct) } }; });
  }
  function vaultOpen(rec, pass) {
    return passKey(pass, unb64(rec.kdf.salt), rec.kdf.iter).then(function (k) {
      return SUB.decrypt({ name: "AES-GCM", iv: unb64(rec.wrapped.iv), additionalData: utf8(rec.id) }, k, unb64(rec.wrapped.ct));
    }).then(function (pk) { return SUB.importKey("pkcs8", pk, CURVE, false, ["deriveBits"]); });
  }
  function unseal(box, priv, info) {
    return SUB.importKey("raw", unb64(box.epk), CURVE, false, []).then(function (epk) { return SUB.deriveBits({ name: "ECDH", public: epk }, priv, 256); })
      .then(function (bits) { return SUB.importKey("raw", bits, "HKDF", false, ["deriveKey"]); })
      .then(function (hk) { return SUB.deriveKey({ name: "HKDF", hash: "SHA-256", salt: unb64(box.salt), info: utf8(info || "s-t dossier v1") }, hk, { name: "AES-GCM", length: 256 }, false, ["decrypt"]); })
      .then(function (k) { return SUB.decrypt({ name: "AES-GCM", iv: unb64(box.iv), additionalData: utf8(box.for + "|" + box.rev) }, k, unb64(box.ct)); })
      .then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); });
  }
  // an unlocked key can be kept on the device; it is stored as a handle the browser will use but never hand back
  function keyStore(op, id, key) {
    return new Promise(function (done) {
      try {
        var rq = indexedDB.open("st-vault", 1);
        rq.onupgradeneeded = function () { rq.result.createObjectStore("k"); };
        rq.onerror = function () { done(null); };
        rq.onsuccess = function () {
          var db = rq.result, tx = db.transaction("k", op === "get" ? "readonly" : "readwrite"), st = tx.objectStore("k");
          var r = op === "get" ? st.get(id) : op === "put" ? st.put(key, id) : st.clear();
          tx.oncomplete = function () { db.close(); done(op === "get" ? r.result || null : true); };
          tx.onerror = tx.onabort = function () { db.close(); done(null); };
        };
      } catch (e) { done(null); }
    });
  }
  function makePass() {
    var abc = "abcdefghjkmnpqrstuvwxyz23456789", out = [], buf = new Uint8Array(1);
    while (out.length < 20) { crypto.getRandomValues(buf); if (buf[0] < 248) out.push(abc[buf[0] % 31]); }
    return [0, 5, 10, 15].map(function (i) { return out.slice(i, i + 5).join(""); }).join("-");
  }
  function renderDossier() {
    var root = $("#dossier"); if (!root) return;
    function card(html, tag) { tag = tag || "div"; root.innerHTML = "<" + tag + ' class="card vault">' + html + "</" + tag + ">"; return root.firstChild; }
    function say(el, text, cls) { var m = $(".msg", el); m.className = "msg" + (cls ? " " + cls : ""); m.textContent = text; }
    function arm() { clearTimeout(V.timer); if (V.key && !V.kept) V.timer = setTimeout(lock, 10 * 60 * 1000); }
    function lock() { V.key = null; V.kept = false; DATA = null; PHOTOS = {}; clearTimeout(V.timer); keyStore("clear").then(locked); }
    function lockBtn() { var b = $("#v-lock"); if (b) b.addEventListener("click", lock); }
    ["pointerdown", "keydown"].forEach(function (ev) { document.addEventListener(ev, arm, { passive: true }); });

    function setup(reset) {
      var f = card("<h2>" + (reset ? "Set a new passphrase" : "Set a passphrase") + "</h2>" +
        "<p>Profiles are stored encrypted, and only this passphrase opens them. It is never sent anywhere, so nobody can reset it. If you lose it, set a new one here and the profiles are sealed again from the roadmap.</p>" +
        (canWrite() ? "" : '<p class="warn">This device is not connected to GitHub, so it cannot save the vault by itself. <button type="button" class="link" id="v-conn">Connect it first</button>, or carry on and send Claude the code you get at the end.</p>') +
        '<label for="v-p1">Passphrase</label><div class="field"><input type="password" id="v-p1" autocomplete="new-password" autocapitalize="off" spellcheck="false" required><button type="button" class="btn" id="v-show" aria-pressed="false">Show</button></div>' +
        '<label for="v-p2">Type it again</label><div class="field"><input type="password" id="v-p2" autocomplete="new-password" autocapitalize="off" spellcheck="false" required></div>' +
        '<p class="fine">At least 14 characters. <button type="button" class="link" id="v-gen">Generate one</button> and keep it in your password manager.</p>' +
        '<p class="msg" role="status"></p><div class="row">' + (reset ? '<button type="button" class="btn" id="v-back">Back</button>' : "") + '<button class="btn pri" type="submit">Create vault</button></div>', "form");
      var p1 = $("#v-p1"), p2 = $("#v-p2"), show = $("#v-show"), go = $("button[type=submit]", f);
      function reveal(on) { p1.type = p2.type = on ? "text" : "password"; show.setAttribute("aria-pressed", on ? "true" : "false"); show.textContent = on ? "Hide" : "Show"; }
      show.addEventListener("click", function () { reveal(p1.type === "password"); });
      $("#v-gen").addEventListener("click", function () { p1.value = p2.value = makePass(); reveal(true); say(f, "Save this passphrase before you create the vault."); });
      if ($("#v-conn")) $("#v-conn").addEventListener("click", openSync);
      if ($("#v-back")) $("#v-back").addEventListener("click", locked);
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var pass = p1.value;
        if (pass.length < 14) return say(f, "Use at least 14 characters.", "bad");
        if (pass !== p2.value) return say(f, "The two entries do not match.", "bad");
        go.disabled = true; say(f, "Creating the vault");
        vaultCreate(pass).then(function (rec) {
          if (!canWrite()) return code(rec);
          return vaultPut(rec).then(function () { V.rec = rec; return vaultOpen(rec, pass); }).then(function (k) { V.key = k; V.kept = false; arm(); people(true); });
        }).catch(function () { go.disabled = false; say(f, "The vault was not saved. Check the connection and that this device can save ticks, then try again.", "bad"); });
      });
    }
    function code(rec) {
      var el = card('<h2>Send this code to Claude</h2><p>Paste it in chat and Claude saves it to the site. It holds no passphrase, and the key inside it stays locked by yours, so it is safe to share.</p><label class="vh" for="v-code">Vault code</label><textarea id="v-code" readonly rows="7"></textarea><p class="msg" role="status"></p><div class="row"><button type="button" class="btn pri" id="v-copy">Copy the code</button></div>');
      var ta = $("#v-code"); ta.value = JSON.stringify(rec);
      $("#v-copy").addEventListener("click", function () {
        var done = function () { say(el, "Copied.", "good"); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(done, function () { ta.select(); say(el, "Select the code and copy it."); });
        else { ta.select(); try { document.execCommand("copy"); done(); } catch (e) { say(el, "Select the code and copy it."); } }
      });
    }
    function locked() {
      var f = card('<h2>Unlock the dossier</h2><label for="v-p">Passphrase</label><div class="field"><input type="password" id="v-p" autocomplete="current-password" autocapitalize="off" spellcheck="false" required><button class="btn pri" type="submit">Unlock</button></div>' +
        '<label class="checks keep" for="v-keep"><input type="checkbox" id="v-keep"><span>Keep unlocked on this device</span></label><p class="msg" role="status"></p>' +
        '<p class="fine"><button type="button" class="link" id="v-forgot">Forgot the passphrase</button></p>', "form");
      var p = $("#v-p"), go = $("button[type=submit]", f);
      $("#v-forgot").addEventListener("click", function () { setup(true); });
      f.addEventListener("submit", function (e) {
        e.preventDefault(); go.disabled = true; say(f, "Unlocking");
        var keep = $("#v-keep").checked;
        vaultOpen(V.rec, p.value).then(function (k) {
          V.key = k; V.kept = keep; arm();
          return (keep ? keyStore("put", V.rec.id, k) : Promise.resolve()).then(function () { people(); });
        }, function () { go.disabled = false; say(f, "That passphrase does not open the vault.", "bad"); p.select(); });
      });
    }
    function people(fresh) {
      card('<p class="sub">Opening the profiles</p>');
      fetch("assets/dossier.enc.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (r.status === 404) return null; if (!r.ok) throw new Error("load"); return r.json(); })
        .then(function (box) {
          if (!box || box.for !== V.rec.id) {
            card("<h2>" + (fresh ? "Vault created" : "No profiles here yet") + '</h2><p>Profiles are sealed for this vault at the next site update, which runs every morning, or sooner if you tell Claude the vault is ready.</p><div class="row"><button type="button" class="btn" id="v-lock">Lock</button></div>');
            return lockBtn();
          }
          return unseal(box, V.key).then(function (d) {
            // photos travel in their own sealed file, so the daily text update never has to handle them
            return fetch("assets/dossier-photos.enc.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; })
              .then(function (pb) { return pb && pb.for === V.rec.id ? unseal(pb, V.key) : null; })
              .then(function (ph) { return (ph && ph.photos) || {}; }, function () { return {}; })
              .then(function (photos) { draw(d, photos); });
          });
        }).catch(function () {
          card('<h2>The profiles could not be opened</h2><p>The file did not load, or it was not sealed for this vault. Reload to try again.</p><div class="row"><button type="button" class="btn" id="v-lock">Lock</button></div>'); lockBtn();
        });
    }
    // one line per person in the list; the full profile opens as its own view at #/<id>
    var DATA = null, PHOTOS = {};
    var BACK = '<svg aria-hidden="true" viewBox="0 0 12 12" width="12" height="12"><path d="M7.5 2 3.5 6l4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var NEXT = '<svg class="chev" aria-hidden="true" viewBox="0 0 12 12" width="14" height="14"><path d="M4.5 2 8.5 6l-4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    function pid(p) { return "p" + hash(String(p.name || "") + "|" + String(p.met || "")); }
    function face(p, cls, px) {
      var src = PHOTOS[p.name], ok = src && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(src);
      var ini = String(p.name || "?").split(/\s+/).filter(Boolean).map(function (w) { return w.charAt(0); }).slice(0, 2).join("").toUpperCase();
      return ok ? '<img class="face ' + cls + '" src="' + src + '" alt="" width="' + px + '" height="' + px + '">' : '<span class="face ' + cls + '" aria-hidden="true">' + esc(ini) + "</span>";
    }
    function isTag(f) { return /^tags?$/i.test(f[0] || ""); }
    function tagsOf(p) {
      var t = (p.tags || []).slice();
      (p.fields || []).forEach(function (f) { if (isTag(f) && f[1]) String(f[1]).split(",").forEach(function (x) { x = x.trim(); if (x && t.indexOf(x) < 0) t.push(x); }); });
      return t.map(function (x) { return '<span class="ptag">' + esc(x) + "</span>"; }).join("");
    }
    function metLine(p) { return p.met ? "Last met " + esc(p.met) + (p.where ? " · " + esc(p.where) : "") : ""; }
    function bar(left) { return '<div class="dos-bar">' + left + '<button type="button" class="btn" id="v-lock">Lock</button></div>'; }
    function list() {
      var ps = DATA.people || [];
      root.innerHTML = bar('<p class="sub">' + ps.length + (ps.length === 1 ? " profile" : " profiles") + (DATA.updated ? " · updated " + esc(DATA.updated) : "") + (V.kept ? " · kept unlocked on this device" : "") + "</p>") +
        (ps.length ? '<ul class="people-list">' + ps.map(function (p) {
          return '<li><a class="card prow" href="#/' + pid(p) + '">' + face(p, "sm", 56) + '<span class="pwho"><b>' + esc(p.name || "") + tagsOf(p) + "</b><span>" + esc([p.firm, p.role].filter(Boolean).join(" · ")) + '</span><span class="met">' + metLine(p) + "</span></span>" + NEXT + "</a></li>";
        }).join("") + "</ul>" : '<div class="card vault"><p class="sub">No profiles yet.</p></div>');
      lockBtn();
    }
    function detail(p) {
      var link = /^https:\/\//.test(p.profile || "") ? '<a class="btn" href="' + esc(p.profile) + '" target="_blank" rel="noopener noreferrer">' + (/linkedin\.com/.test(p.profile) ? "LinkedIn" : "Profile") + ARROW + "</a>" : "";
      var tl = (p.timeline || []).map(function (t) {
        var edu = /^edu/i.test(t.kind || "");
        return '<li class="' + (edu ? "edu" : "work") + '"><span class="when">' + esc(t.when || "") + '</span><div class="what"><b>' + esc(t.what || "") + "</b>" + (edu ? '<span class="tag">Education</span>' : "") +
          (t.org ? '<span class="org">' + esc(t.org) + "</span>" : "") + (t.detail ? '<span class="det">' + esc(t.detail) + "</span>" : "") + "</div></li>";
      }).join("");
      // short points, one per line: a value is split where the roadmap separates points with a semicolon
      var blank = /^(not found|not recorded|not listed|not in|not shown|to add)\b/i, missing = [];
      var facts = (p.fields || []).filter(function (f) { return !isTag(f); }).map(function (f) {
        if (!f[1] || blank.test(f[1])) { missing.push(f[0]); return ""; }
        var parts = String(f[1]).split(";").map(function (x) { return x.trim(); }).filter(Boolean);
        return '<section class="card pfact"><h3>' + esc(f[0]) + "</h3>" + (parts.length > 1 ? '<ul class="pl">' + parts.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "<p>" + esc(parts[0] || "") + "</p>") + "</section>";
      }).join("") + (missing.length ? '<p class="pmiss">Not on file: ' + esc(missing.join(", ").toLowerCase()) + "</p>" : "");
      root.innerHTML = bar('<a class="back" href="#/">' + BACK + "All profiles</a>") +
        '<article class="profile"><header class="card phero">' + face(p, "lg", 136) + '<div class="pmain"><h2>' + esc(p.name || "") + "</h2>" + (tagsOf(p) ? '<p class="ptags">' + tagsOf(p) + "</p>" : "") +
        (p.role ? '<p class="prole">' + esc(p.role) + "</p>" : "") + '<p class="pfirm">' + esc([p.firm, p.location].filter(Boolean).join(" · ")) + "</p>" +
        (p.met ? '<p class="met">' + metLine(p) + "</p>" : "") + "</div>" + link + "</header>" +
        '<div class="pgrid"><section class="card"><h3>Career and education</h3>' + (tl ? '<ol class="tl">' + tl + "</ol>" : '<p class="none">Nothing recorded yet.</p>') + "</section>" +
        '<div class="pside">' + facts + "</div></div></article>";
      lockBtn();
    }
    function route() {
      if (!DATA || !V.key) return;
      var m = /^#\/(p[a-z0-9]+)$/.exec(location.hash), p = m && (DATA.people || []).filter(function (x) { return pid(x) === m[1]; })[0];
      if (p) detail(p); else list();
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", route);
    function draw(d, photos) { DATA = d; PHOTOS = photos || {}; route(); }

    if (!SUB || !window.TextEncoder) { card("<h2>This browser cannot open the dossier</h2><p>It needs a current browser and a secure connection.</p>"); return; }
    card('<p class="sub">Checking the vault</p>');
    vaultPull().then(function (rec) {
      V.rec = rec; if (!rec) return setup(false);
      return keyStore("get", rec.id).then(function (k) { if (k) { V.key = k; V.kept = true; people(); } else locked(); });
    }).catch(function () { card("<h2>Could not reach the vault</h2><p>GitHub did not answer. Check the connection, then reload.</p>"); });
  }

  // ---------------------------------------------------------------- theme
  // "auto" follows the device. Light or dark is remembered on this device only, and is applied before
  // first paint by a small script in the page head.
  var THEME_ICON = {
    auto: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor" stroke="none"/></svg>',
    light: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>',
    dark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>'
  };
  function themeGet() { try { var t = localStorage.getItem("st:theme"); return t === "light" || t === "dark" ? t : "auto"; } catch (e) { return "auto"; } }
  function themeShow(t) {
    var el = document.documentElement;
    if (t === "auto") el.removeAttribute("data-theme"); else el.setAttribute("data-theme", t);
    $$("[data-theme-set]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-theme-set") === t ? "true" : "false"); });
    $$("[data-theme-cycle]").forEach(function (b) { b.innerHTML = THEME_ICON[t]; b.setAttribute("aria-label", "Theme: " + t + ". Tap to change."); b.title = "Theme: " + t; });
    // the browser's own bars take the page colour
    var metas = $$('meta[name="theme-color"]');
    if (metas.length === 2) {
      metas[0].content = t === "dark" ? "#0C111B" : "#F1F4F9";
      metas[1].content = t === "light" ? "#F1F4F9" : "#0C111B";
    }
  }
  function themeSet(t) {
    try { if (t === "auto") localStorage.removeItem("st:theme"); else localStorage.setItem("st:theme", t); } catch (e) {}
    themeShow(t);
  }
  function themeWire() {
    $$("[data-theme-set]").forEach(function (b) { b.addEventListener("click", function () { themeSet(b.getAttribute("data-theme-set")); }); });
    $$("[data-theme-cycle]").forEach(function (b) { b.addEventListener("click", function () { var order = ["auto", "light", "dark"]; themeSet(order[(order.indexOf(themeGet()) + 1) % 3]); }); });
    themeShow(themeGet());
  }
  themeWire();

  // ---- phone tab bar: it scrolls sideways, so bring the current page into view and fade the edge that has more
  (function () {
    var nav = $(".rail nav"); if (!nav) return;
    var cur = $('a[aria-current="page"]', nav);
    function edges() {
      var max = nav.scrollWidth - nav.clientWidth;
      nav.classList.toggle("more-l", nav.scrollLeft > 4);
      nav.classList.toggle("more-r", max - nav.scrollLeft > 4);
    }
    function place() { if (cur && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = cur.offsetLeft - (nav.clientWidth - cur.offsetWidth) / 2; edges(); }
    nav.addEventListener("scroll", edges, { passive: true });
    window.addEventListener("resize", place);
    place();
  })();

  // ---------------------------------------------------------------- shared with recruit.js
  window.ST = {
    D: D, $: $, $$: $$, hash: hash, esc: esc, iso: iso, fromIso: fromIso, daysBetween: daysBetween, short: short, MONTHS: MONTHS, FULL: FULL, DAYS: DAYS,
    now: now, today: today, ARROW: ARROW, icon: icon, load: load, save: save, canWrite: canWrite, openSync: openSync, checkRow: checkRow, isDone: isDone, setDone: setDone,
    table: table, dressTables: dressTables, pctBar: pctBar, mondayOf: mondayOf, phaseState: phaseState, allEvents: allEvents, whenText: whenText,
    gh: { API: API, RAWBASE: RAWBASE, branch: GH.branch, heads: heads, enc: enc, dec: dec, ensureBranch: ensureBranch, key: function () { return S.key; }, rawOnly: function () { return !!S.rawOnly; } },
    vault: { SUB: SUB, pull: vaultPull, open: vaultOpen, keyStore: keyStore, unseal: unseal, b64: b64, unb64: unb64, utf8: utf8, CURVE: CURVE, rec: function () { return V.rec; } }
  };

  // ---------------------------------------------------------------- start
  function start() {
    var main = $("#main"); if (main) main.removeAttribute("aria-busy");
    if (S.key && S.loaded && !S.rawOnly) { if (adoptLocal()) { setSync("saving"); flush().then(function (ok) { if (ok) dropLocal(); }); } else { dropLocal(); setSync("saved"); } }
    else setSync(S.loaded ? "connect" : "offline");
    if (page === "today") renderToday();
    if (page === "calendar") renderCalendar();
    if (page === "plan") renderPlan();
    if (page === "log") renderLog();
    if (page === "know") renderKnow();
    if (page === "reasoning") renderReasoning();
    if (page === "dossier") renderDossier();
    if (window.ST_RECRUIT) window.ST_RECRUIT.start(page);
    dressTables(document);
    spy(); openHash();
    reveal(page);
  }
  var begun = false;
  function once() { if (!begun) { begun = true; start(); } }
  setSync("loading");
  pull().then(function () {
    if (!begun) return once();
    // the saved ticks arrived after the page was drawn without them: draw again, once
    try { if (!sessionStorage.getItem("rt:late")) { sessionStorage.setItem("rt:late", "1"); location.reload(); } } catch (e) { /* stay as drawn */ }
  }, once);
  setTimeout(once, 6000);
})();

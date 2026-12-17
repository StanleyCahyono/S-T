/* Recruiting workspace, and the recruiting parts of Today, Plan, Calendar and Log.
   Public facts come from window.RECRUIT (assets/recruiting-data.js) and the networking schedule in assets/data.js.
   Personal records (contacts, conversations, applications, interviews, stories, notes) live only in an encrypted
   store: recruiting.enc.json on the "state" branch, sealed to the Dossier vault's public key. The browser keeps a
   sealed copy of the same store; plaintext never leaves memory. See AGENTS.md. */
(function () {
  "use strict";
  var ST = window.ST; if (!ST) return;
  var D = ST.D, R = window.RECRUIT || { opps: [], firms: [], desks: [], prep: [], types: [], summer: { routes: [], research: { steps: [] } } };
  var $ = ST.$, $$ = ST.$$, esc = ST.esc, iso = ST.iso, fromIso = ST.fromIso, daysBetween = ST.daysBetween, MONTHS = ST.MONTHS, FULL = ST.FULL;
  var today = ST.today, NW = D.networking || { windows: [], people: [], week: [] };
  var ISO = /^\d{4}-\d{2}-\d{2}$/;

  // ------------------------------------------------------------------ small helpers
  function addDays(s, n) { var d = fromIso(s); d.setDate(d.getDate() + n); return iso(d); }
  function fmt(s) { if (!s || !ISO.test(s)) return s || ""; var d = fromIso(s); return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear(); }
  function fmtShort(s) { if (!s || !ISO.test(s)) return s || ""; var d = fromIso(s); return d.getDate() + " " + MONTHS[d.getMonth()]; }
  function range(a, b) { var x = fromIso(a), y = fromIso(b); return x.getMonth() === y.getMonth() && x.getFullYear() === y.getFullYear() ? x.getDate() + " to " + fmt(b) : fmtShort(a) + " to " + fmt(b); }
  function monthKey(s) { return s.slice(0, 7); }
  function monthName(k) { var p = k.split("-"); return FULL[+p[1] - 1] + " " + p[0]; }
  function rel(s) { var n = daysBetween(today, s); return n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : n > 0 ? "in " + n + " days" : -n + " days ago"; }
  function newId(p) { var a = new Uint8Array(6); crypto.getRandomValues(a); return p + "-" + Array.prototype.map.call(a, function (b) { return b.toString(16).padStart(2, "0"); }).join(""); }
  function plural(n, one, many) { return n + " " + (n === 1 ? one : many || one + "s"); }
  // ------------------------------------------------------------------ motion: continuity between views, bars and the schedule drawing in
  // Content is fully visible by default; every animation only runs "from" a state, so a failed script leaves the page readable.
  var RM = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var EASE = "cubic-bezier(.16,1,.3,1)";
  function motionOK() { return !RM.matches && typeof Element !== "undefined" && typeof Element.prototype.animate === "function"; }
  function geo(group, el) {
    var g = group.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: r.left - g.left + group.scrollLeft - group.clientLeft, y: r.top - g.top + group.scrollTop - group.clientTop, w: r.width, h: r.height };
  }
  function place(ind, p) { ind.style.width = p.w + "px"; ind.style.height = p.h + "px"; ind.style.transform = "translate(" + p.x + "px," + p.y + "px)"; }
  // A single highlight that slides from the previous tab to the current one.
  function pill(group, sel, from) {
    if (!group) return null;
    var on = $(sel, group), ind = $(".rc-ind", group);
    if (!on) { if (ind) ind.hidden = true; return null; }
    if (!ind) { ind = document.createElement("span"); ind.className = "rc-ind"; ind.setAttribute("aria-hidden", "true"); group.insertBefore(ind, group.firstChild); group.classList.add("has-ind"); }
    ind.hidden = false; ind.classList.remove("anim");
    var to = geo(group, on);
    if (from && motionOK() && (Math.abs(from.x - to.x) > 1 || Math.abs(from.y - to.y) > 1)) { place(ind, from); void ind.offsetWidth; ind.classList.add("anim"); }
    place(ind, to);
    return to;
  }
  function enter(el, dx, dy) {
    if (!motionOK() || !el) return;
    el.animate([{ opacity: 0, transform: "translate(" + dx + "px," + dy + "px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: EASE });
  }
  function growBars(scope) {
    if (!motionOK() || !scope) return;
    $$(".bar i, .rc-fb i", scope).forEach(function (i, k) {
      i.style.transformOrigin = "left center";
      i.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 700, delay: Math.min(k * 40, 280), easing: EASE, fill: "backwards" });
    });
  }
  function drawTimeline(scope) {
    var tl = scope && $(".rc-tl", scope); if (!tl || !motionOK()) return;
    $(".rc-tl-track", tl).animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 750, easing: EASE, fill: "backwards" });
    var now = $(".rc-tl-now", tl);
    if (now) now.animate([{ opacity: 0, translate: "0 -6px" }, { opacity: 1, translate: "0 0" }], { duration: 320, delay: 480, easing: EASE, fill: "backwards" });
  }

  function link(href, text, ext) { return '<a href="' + esc(href) + '"' + (ext ? ' target="_blank" rel="noopener noreferrer"' : "") + ">" + esc(text) + (ext ? ST.ARROW : "") + "</a>"; }
  function uniq(a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }); }
  function byId(list) { var m = {}; (list || []).forEach(function (x) { m[x.id] = x; }); return m; }
  var FIRMS = byId(R.firms), OPPS = byId(R.opps), DESKS = byId(R.desks), PREP = byId(R.prep), TYPES = {};
  (R.types || []).forEach(function (t) { TYPES[t[0]] = t[1]; });
  function firmName(id, fallback) { return FIRMS[id] ? FIRMS[id].name : fallback || id || ""; }
  function region(s) {
    s = String(s || "").toLowerCase();
    if (!s) return "Unknown";
    if (/singapore/.test(s)) return "Singapore"; if (/hong kong/.test(s)) return "Hong Kong"; if (/london|united kingdom|\buk\b/.test(s)) return "London";
    if (/indonesia|jakarta|surabaya/.test(s)) return "Indonesia";
    if (/new york|\bny\b|united states|\bus\b|\busa\b|boston|chicago|connecticut|westport|stamford|charlotte|houston|miami|san francisco|ithaca|virtual \(us\)|americas/.test(s)) return "United States";
    return "Other";
  }
  var EXAM = /final|exam|prelim|midterm/i;

  // ------------------------------------------------------------------ the networking schedule (public, one source)
  function windows() { return NW.windows || []; }
  function windowAt(day) { return windows().filter(function (w) { return day >= w.d && day <= w.e; })[0] || null; }
  function outreachStart() { var w = windows().filter(function (x) { return x.outreach; })[0]; return w ? w.d : null; }
  function monthTarget(mk) {
    var w = windows().filter(function (x) { return x.chats && monthKey(x.d) <= mk && monthKey(x.e) >= mk; })[0];
    return w ? { lo: w.chats[0], hi: w.chats[1], w: w } : null;
  }
  function targetMonths() {
    var out = []; windows().forEach(function (w) { if (!w.chats) return; var d = fromIso(w.d); while (iso(d) <= w.e) { out.push(iso(d).slice(0, 7)); d = new Date(d.getFullYear(), d.getMonth() + 1, 1); } });
    return out;
  }
  function examWeek(day) {
    var mon = iso(ST.mondayOf(fromIso(day))), sun = addDays(mon, 6);
    return (D.calendar || []).some(function (x) { return x.k === "school" && EXAM.test(x.t) && x.d <= sun && (x.e || x.d) >= mon; });
  }

  // events the calendar draws, built from the schedule, the catalog and the research roadmap (never copied by hand)
  function events() {
    var ev = [];
    windows().forEach(function (w) {
      if (!w.outreach) return;
      var t = w.chats ? "Networking: " + w.chats[0] + " to " + w.chats[1] + " coffee chats a month" + (w.bw ? ", including Bridgewater" : "") : "Networking: " + w.name;
      ev.push({ d: w.d, e: w.e, t: t, k: "recruit", gen: "schedule" });
    });
    R.opps.forEach(function (o) {
      (o.events || []).forEach(function (e) { ev.push({ d: e.d, t: e.t, k: "recruit", approx: e.approx || undefined, gen: "opp" }); });
      if (o.opens && o.opens.d && o.state !== "open" && o.state !== "closed") ev.push({ d: o.opens.d, t: o.name + (o.opens.kind === "confirmed" ? " opens" : " expected to open"), k: "recruit", approx: o.opens.kind === "confirmed" ? undefined : MONTHS[fromIso(o.opens.d).getMonth()] + " " + o.opens.d.slice(0, 4), gen: "opp" });
      if (o.deadline && o.deadline.d) ev.push({ d: o.deadline.d, t: o.name + " deadline", k: "recruit", approx: o.deadline.kind === "confirmed" ? undefined : MONTHS[fromIso(o.deadline.d).getMonth()] + " " + o.deadline.d.slice(0, 4), gen: "opp" });
    });
    ((R.summer || {}).research || { steps: [] }).steps.forEach(function (s) { if (s.due && s.due !== D.prepEnd) ev.push({ d: s.due, t: "Indonesia research: " + s.t, k: "plan", gen: "research" }); });
    return ev;
  }

  // ------------------------------------------------------------------ opportunity status
  var OPP_STATUSES = ["Monitoring", "Expected to open", "Confirmed open", "Closing soon", "Closed", "Ineligible", "Eligibility unconfirmed", "Enrolled"];
  var PERSONAL_ONLY = { "Ineligible": 1, "Eligibility unconfirmed": 1, "Enrolled": 1 };
  // The catalog's own state is never upgraded by the calendar: an estimated date passing only asks for a check.
  function catalogStatus(o) {
    if (o.state === "closed") return "Closed";
    if (o.state === "open") {
      var dl = o.deadline || {};
      if (dl.d && dl.kind === "confirmed") { if (today > dl.d) return "Closed"; if (daysBetween(today, dl.d) <= 14) return "Closing soon"; }
      return "Confirmed open";
    }
    if (o.state === "expected") return "Expected to open";
    return "Monitoring";
  }
  function oppView(o) {
    var mine = rec("o:" + o.id) || {}, status = mine.status || catalogStatus(o);
    if (status === "Confirmed open" && mine.status && o.deadline && o.deadline.d && o.deadline.kind === "confirmed") {
      if (today > o.deadline.d) status = "Closed"; else if (daysBetween(today, o.deadline.d) <= 14) status = "Closing soon";
    }
    var next = mine.next || o.next || null, verified = mine.verified || o.checked || null;
    var estPassed = o.opens && o.opens.d && o.opens.kind !== "confirmed" && o.opens.d <= today && !(verified && verified >= o.opens.d) && !/Confirmed open|Closing soon|Closed|Enrolled|Ineligible/.test(status);
    var due = next && next <= today;
    return { o: o, mine: mine, status: status, prio: mine.prio || o.prio || "", next: next, verified: verified, check: !!(due || estPassed), estPassed: !!estPassed, action: mine.action || o.action || "" };
  }
  function customOpps() { return records("opp").filter(function (r) { return r.custom; }).map(function (r) {
    return { id: r.id.slice(2), firm: "", firmName: r.firmName, name: r.name, type: r.type || "info", div: r.div || "", desk: r.desk || "", loc: r.loc || "", summer: r.summer || "", grad: r.grad || "", gradKind: "unknown", year: r.year || "",
      opens: { t: r.opensT || "Not known", d: r.opensD || null, kind: r.opensKind || "unknown" }, deadline: { t: r.deadlineD ? fmt(r.deadlineD) : "Not known", d: r.deadlineD || null, kind: r.deadlineKind || "unknown" },
      rolling: r.rolling || "Unknown", u: r.url || "", src: r.url ? [{ t: "Added by you", u: r.url, kind: r.srcKind || "official" }] : [], checked: r.verified || null, next: r.next || null, state: r.state || "monitoring", prio: r.prio || "", action: r.action || "", custom: true }; }); }
  function allOpps() { return R.opps.concat(PS.data ? customOpps() : []); }

  // ================================================================== private store
  var FILE = "recruiting.enc.json", INFO = "s-t recruiting v1", LBOX = "st:rc:box", LDIRTY = "st:rc:dirty";
  // these keys start with "st:", never "rt:": the tick sync moves "rt:" keys into the public ticks file
  var PS = { rec: null, key: null, kept: false, data: null, sha: null, state: "idle", msg: "", timer: null, idle: null, busy: false, again: false, rev: 0, subs: [] };
  var V = ST.vault;
  function emptyStore() { return { v: 1, recs: {}, tomb: {} }; }
  function rec(id) { return PS.data && PS.data.recs[id] || null; }
  function records(t) { if (!PS.data) return []; var r = PS.data.recs; return Object.keys(r).map(function (k) { return r[k]; }).filter(function (x) { return !t || x.t === t; }); }
  function onChange(fn) { PS.subs.push(fn); }
  function emit() { PS.subs.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } }); }

  function merge(a, b) {
    var out = emptyStore(), ids = {};
    [a, b].forEach(function (s) { if (!s) return; Object.keys(s.tomb || {}).forEach(function (k) { out.tomb[k] = Math.max(out.tomb[k] || 0, s.tomb[k]); }); Object.keys(s.recs || {}).forEach(function (k) { ids[k] = 1; }); });
    Object.keys(ids).forEach(function (k) {
      var x = a && a.recs && a.recs[k], y = b && b.recs && b.recs[k], w = !x ? y : !y ? x : (y.u || 0) > (x.u || 0) ? y : x;
      if (!(out.tomb[k] && out.tomb[k] >= (w.u || 0))) out.recs[k] = w;
    });
    return out;
  }
  function sig(s) { if (!s) return ""; var r = s.recs || {}, t = s.tomb || {}; return Object.keys(r).sort().map(function (k) { return k + ":" + (r[k].u || 0); }).join(",") + "|" + Object.keys(t).sort().map(function (k) { return k + ":" + t[k]; }).join(","); }

  function seal(store) {
    var SUB = V.SUB, pubRaw = V.unb64(PS.rec.pub), curve = V.CURVE, rev = String(Date.now());
    var text = JSON.stringify(store), pad = (4096 - (new TextEncoder().encode(text).length % 4096)) % 4096, plain = V.utf8(text + new Array(pad + 1).join(" "));
    var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), eph;
    return SUB.importKey("raw", pubRaw, curve, false, []).then(function (pub) {
      return SUB.generateKey(curve, true, ["deriveBits"]).then(function (e) { eph = e; return SUB.deriveBits({ name: "ECDH", public: pub }, e.privateKey, 256); });
    }).then(function (bits) { return SUB.importKey("raw", bits, "HKDF", false, ["deriveKey"]); })
      .then(function (hk) { return SUB.deriveKey({ name: "HKDF", hash: "SHA-256", salt: salt, info: V.utf8(INFO) }, hk, { name: "AES-GCM", length: 256 }, false, ["encrypt"]); })
      .then(function (k) { return Promise.all([SUB.encrypt({ name: "AES-GCM", iv: iv, additionalData: V.utf8(PS.rec.id + "|" + rev) }, k, plain), SUB.exportKey("raw", eph.publicKey)]); })
      .then(function (r) { return { v: 1, for: PS.rec.id, rev: rev, epk: V.b64(r[1]), salt: V.b64(salt), iv: V.b64(iv), ct: V.b64(r[0]) }; });
  }
  function open(box) {
    if (!box || box.for !== PS.rec.id) return Promise.resolve(null);
    return V.unseal(box, PS.key, INFO).then(function (s) { return s && s.recs ? s : null; }, function () { return null; });
  }
  function localBox() { try { var t = localStorage.getItem(LBOX); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
  function keepLocal(box, dirty) { try { localStorage.setItem(LBOX, JSON.stringify(box)); if (dirty) localStorage.setItem(LDIRTY, "1"); else localStorage.removeItem(LDIRTY); } catch (e) { /* storage full or blocked: the remote copy still counts */ } }
  function isDirty() { try { return localStorage.getItem(LDIRTY) === "1"; } catch (e) { return false; } }

  // read the remote store: the API gives a version to write against; the raw file is a read-only fallback
  function remote() {
    var g = ST.gh;
    return fetch(g.API + "/contents/" + FILE + "?ref=" + g.branch + "&t=" + Date.now(), { headers: g.heads(), cache: "no-store" }).then(function (r) {
      if (r.status === 404) return { sha: null, box: null, ok: true };
      if (!r.ok) throw new Error("api " + r.status);
      return r.json().then(function (j) { return { sha: j.sha, box: JSON.parse(g.dec(j.content)), ok: true }; });
    }).catch(function () {
      return fetch(g.RAWBASE + FILE + "?t=" + Date.now(), { cache: "no-store" }).then(function (r) {
        if (r.status === 404) return { sha: null, box: null, ok: true, raw: true };
        if (!r.ok) throw new Error("raw"); return r.json().then(function (b) { return { sha: null, box: b, ok: true, raw: true }; });
      });
    });
  }
  function setState(st, msg) { PS.state = st; PS.msg = msg || ""; $$("[data-rc-state]").forEach(function (el) { el.textContent = stateText(); el.dataset.state = st; }); }
  function stateText() {
    return { idle: "", locked: "Locked", opening: "Opening your records", saved: "Saved and encrypted", saving: "Saving", local: "Saved on this device only, encrypted. Connect GitHub to sync.", offline: "Offline: showing this device's encrypted copy", error: "Not saved to GitHub. Kept on this device, encrypted.", novault: "No vault yet" }[PS.state] + (PS.msg ? " · " + PS.msg : "");
  }

  function loadStore() {
    setState("opening");
    var seed = fetch("assets/recruiting-seed.enc.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(open, function () { return null; });
    var loc = open(localBox());
    var rem = remote().then(function (x) { PS.sha = x.sha; PS.raw = !!x.raw; return open(x.box).then(function (s) { return { s: s, ok: true }; }); }, function () { return { s: null, ok: false }; });
    return Promise.all([seed, loc, rem]).then(function (r) {
      var remoteStore = r[2].s, merged = merge(merge(r[0], r[1]), remoteStore);
      PS.data = merged;
      var needPush = sig(merged) !== sig(remoteStore);
      if (!r[2].ok) { setState("offline"); if (needPush) seal(merged).then(function (b) { keepLocal(b, true); }); }
      else if (needPush) { if (ST.canWrite()) { setState("saving"); schedule(10); } else seal(merged).then(function (b) { keepLocal(b, true); setState("local"); }); }
      else { setState("saved"); seal(merged).then(function (b) { keepLocal(b, false); }); }
      armIdle(); emit();
    });
  }
  function schedule(ms) { clearTimeout(PS.timer); PS.timer = setTimeout(push, ms == null ? 1200 : ms); }
  function push(tries) {
    tries = tries || 0;
    if (!PS.data || !PS.key) return Promise.resolve(false);
    if (PS.busy) { PS.again = true; return Promise.resolve(false); }
    var snapshot = PS.data;
    if (!ST.canWrite()) return seal(snapshot).then(function (b) { keepLocal(b, true); setState("local"); return false; });
    PS.busy = true; setState("saving");
    var g = ST.gh;
    // always merge with what is on GitHub right now, so two devices editing at once both keep their changes
    return fetch(g.API + "/contents/" + FILE + "?ref=" + g.branch + "&t=" + Date.now(), { headers: g.heads(), cache: "no-store" }).then(function (r) {
      if (r.status === 404) return { sha: null, box: null };
      if (!r.ok) throw new Error("read " + r.status);
      return r.json().then(function (j) { return { sha: j.sha, box: JSON.parse(g.dec(j.content)) }; });
    }).then(function (cur) {
      return open(cur.box).then(function (theirs) {
        var merged = merge(PS.data, theirs);
        PS.data = merged; var rev = PS.rev;
        return seal(merged).then(function (box) {
          keepLocal(box, true);
          var body = { message: "Encrypted recruiting store", content: g.enc(JSON.stringify(box)), branch: g.branch };
          if (cur.sha) body.sha = cur.sha;
          return g.ensureBranch().then(function () { return fetch(g.API + "/contents/" + FILE, { method: "PUT", headers: g.heads(true), body: JSON.stringify(body) }); }).then(function (r) {
            PS.busy = false;
            if ((r.status === 409 || r.status === 422) && tries < 3) return push(tries + 1);
            if (!r.ok) throw new Error("write " + r.status);
            return r.json().then(function (j) {
              // an edit made while this was in flight keeps the local copy marked unsaved until the next write
              PS.sha = j.content.sha; if (PS.rev === rev) { keepLocal(box, false); setState("saved"); } emit();
              if (PS.again) { PS.again = false; schedule(200); }
              return true;
            });
          });
        });
      });
    }).catch(function (e) {
      PS.busy = false; console.warn(e);
      return seal(PS.data).then(function (b) { keepLocal(b, true); setState("error"); return false; });
    });
  }
  function put(r) {
    r.u = Math.max(Date.now(), (rec(r.id) || {}).u + 1 || 0);
    PS.data.recs[r.id] = r; delete PS.data.tomb[r.id]; PS.rev++;
    seal(PS.data).then(function (b) { keepLocal(b, true); });
    setState(ST.canWrite() ? "saving" : "local"); schedule(); emit();
  }
  function del(id) {
    if (!PS.data.recs[id]) return;
    delete PS.data.recs[id]; PS.data.tomb[id] = Date.now(); PS.rev++;
    seal(PS.data).then(function (b) { keepLocal(b, true); });
    setState(ST.canWrite() ? "saving" : "local"); schedule(); emit();
  }

  function boot() {
    if (!V.SUB || !window.TextEncoder) { setState("idle", "This browser cannot open encrypted records"); return Promise.resolve(); }
    // the vault record is public (a public key and a passphrase-wrapped private key), so a copy is kept for offline use
    return V.pull().then(function (r) { try { if (r) localStorage.setItem("st:rc:vault", JSON.stringify(r)); } catch (e) { /* fine */ } return r; }, function () {
      try { var c = localStorage.getItem("st:rc:vault"); if (c) return JSON.parse(c); } catch (e) { /* none */ }
      throw new Error("no vault");
    }).then(function (r) {
      PS.rec = r; if (!r) { setState("novault"); emit(); return; }
      return V.keyStore("get", r.id).then(function (k) { if (k) { PS.key = k; PS.kept = true; return loadStore(); } setState("locked"); emit(); });
    }).catch(function () { setState("offline", "the vault could not be reached"); emit(); });
  }
  function unlock(pass, keep) {
    return V.open(PS.rec, pass).then(function (k) {
      PS.key = k; PS.kept = !!keep;
      return (keep ? V.keyStore("put", PS.rec.id, k) : Promise.resolve()).then(loadStore);
    });
  }
  function lock() {
    clearTimeout(PS.idle); clearTimeout(PS.timer);
    var pending = PS.busy || PS.state === "saving" ? push() : Promise.resolve();
    return pending.then(function () { PS.key = null; PS.kept = false; PS.data = null; return V.keyStore("clear"); }).then(function () { setState("locked"); emit(); });
  }
  // unlocked without "keep" locks itself after ten quiet minutes, as the Dossier does
  function armIdle() { clearTimeout(PS.idle); if (PS.key && !PS.kept) PS.idle = setTimeout(lock, 10 * 60 * 1000); }
  ["pointerdown", "keydown"].forEach(function (ev) { document.addEventListener(ev, function () { if (PS.key) armIdle(); }, { passive: true }); });
  window.addEventListener("pagehide", function () { if (PS.key && (PS.state === "saving") && !PS.busy) push(); });

  // ================================================================== derived facts from records
  var STAGES = ["Identified", "Researched", "Outreach prepared", "Contacted", "Replied", "Conversation scheduled", "Conversation held", "Thank-you sent", "Follow-up scheduled", "Ongoing relationship", "No response"];
  var APP_STATUS = ["Considering", "Preparing", "Ready to submit", "Submitted", "Online assessment", "HireVue", "First round", "Further interviews", "Superday", "Waitlisted", "Offer", "Rejected", "Withdrawn"];
  var INTERVIEW_STAGES = { "First round": 1, "Further interviews": 1, "Superday": 1, "Waitlisted": 1, "Offer": 1 };
  var CLOSED_APPS = { "Offer": 1, "Rejected": 1, "Withdrawn": 1 };
  function contacts() { return records("contact").sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); }); }
  function convs(cid) { return records("conv").filter(function (c) { return !cid || c.contact === cid; }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }); }
  function held(c) { return c.status === "Held" && c.date <= today; }
  function counts(c) { return held(c) && c.counts !== false; }
  function lastInteraction(p) {
    var ds = convs(p.id).filter(held).map(function (c) { return c.date; }).concat([p.replied, p.contacted]).filter(Boolean).sort();
    return ds.length ? ds[ds.length - 1] : null;
  }
  function heldInMonth(mk) { return convs().filter(function (c) { return counts(c) && monthKey(c.date) === mk; }); }
  function bridgewaterHeld(from, to) {
    return convs().filter(function (c) { var p = rec(c.contact) || {}; return counts(c) && c.date >= from && c.date <= to && (p.firm === "bridgewater" || /bridgewater/i.test(p.firmName || "") || /bridgewater/i.test(c.firmNote || "")); });
  }
  function followUps() {
    var out = [];
    contacts().forEach(function (p) {
      if (p.pub) return; // the two contacts from the published log keep their follow-ups there
      if (p.follow && p.stage !== "No response") out.push({ p: p, d: p.follow, t: p.next || "Follow up" });
    });
    convs().forEach(function (c) {
      if (held(c) && !c.thanks && c.type !== "Event") out.push({ p: rec(c.contact) || {}, d: addDays(c.date, 1), t: "Thank-you note (within 24 hours)", conv: c });
      var f = c.debrief && c.debrief.followup; if (held(c) && f) out.push({ p: rec(c.contact) || {}, d: f, t: "Follow up after your conversation on " + fmtShort(c.date), conv: c });
    });
    return out.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
  }
  // the two published Bank of America follow-ups (ticks in the public "nw" set; explicit false beats the default)
  function publicSteps() {
    var o = ST.load("nw", {}), out = [];
    (NW.people || []).forEach(function (p) { (p.steps || []).forEach(function (s) { var k = p.id + ":" + s.id, done = k in o ? o[k] : !!s.d; if (!done && s.due) out.push({ pub: p, step: s, key: k, d: s.from || s.due, due: s.due }); }); });
    return out;
  }
  function apps() { return records("app").sort(function (a, b) { return (a.deadline || "9") < (b.deadline || "9") ? -1 : 1; }); }
  function appsNeedingAction() {
    return apps().filter(function (a) { return !CLOSED_APPS[a.status] && (a.next || a.assessDue || (a.deadline && !a.submitted)); });
  }
  function deadlines(days) {
    var lim = addDays(today, days), out = [];
    apps().forEach(function (a) {
      if (a.deadline && !a.submitted && a.deadline >= today && a.deadline <= lim && !CLOSED_APPS[a.status]) out.push({ d: a.deadline, t: (firmName(a.firm, a.firmName) + " " + (a.role || "")).trim() + ": application deadline", href: "#applications/" + a.id, mine: true });
      if (a.assessDue && a.assessDue >= today && a.assessDue <= lim && !CLOSED_APPS[a.status]) out.push({ d: a.assessDue, t: (firmName(a.firm, a.firmName) + " " + (a.role || "")).trim() + ": assessment due", href: "#applications/" + a.id, mine: true });
    });
    allOpps().forEach(function (o) { if (o.deadline && o.deadline.d && o.deadline.d >= today && o.deadline.d <= lim) out.push({ d: o.deadline.d, t: o.name + " deadline" + (o.deadline.kind === "confirmed" ? "" : " (estimate)"), href: "#opportunities/" + o.id, est: o.deadline.kind !== "confirmed" }); });
    return out.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
  }
  function toVerify() { return allOpps().map(oppView).filter(function (v) { return v.check && !/Closed|Ineligible|Enrolled/.test(v.status); }).sort(function (a, b) { return (a.next || "") < (b.next || "") ? -1 : 1; }); }

  // ================================================================== editor dialog
  var dlg;
  function field(f, val) {
    var id = "f-" + f.k, lab = '<label for="' + id + '">' + esc(f.l) + (f.req ? ' <span class="req">required</span>' : "") + "</label>", hint = f.hint ? '<p class="hint">' + esc(f.hint) + "</p>" : "";
    var v = val == null ? "" : val;
    if (f.type === "textarea") return '<div class="fld wide">' + lab + hint + '<textarea id="' + id + '" name="' + f.k + '" rows="' + (f.rows || 3) + '">' + esc(v) + "</textarea></div>";
    if (f.type === "select") return '<div class="fld">' + lab + hint + '<select id="' + id + '" name="' + f.k + '">' + f.opts.map(function (o) { var ov = Array.isArray(o) ? o[0] : o, ol = Array.isArray(o) ? o[1] : o || "Not set"; return '<option value="' + esc(ov) + '"' + (String(ov) === String(v) ? " selected" : "") + ">" + esc(ol) + "</option>"; }).join("") + "</select></div>";
    if (f.type === "check") return '<div class="fld wide chk"><label><input type="checkbox" id="' + id + '" name="' + f.k + '"' + (v ? " checked" : "") + "> " + esc(f.l) + "</label>" + hint + "</div>";
    if (f.type === "multi") return '<fieldset class="fld wide multi"><legend>' + esc(f.l) + "</legend>" + hint + (f.opts.length ? f.opts.map(function (o) { return '<label><input type="checkbox" name="' + f.k + '" value="' + esc(o[0]) + '"' + ((v || []).indexOf(o[0]) >= 0 ? " checked" : "") + "> " + esc(o[1]) + "</label>"; }).join("") : '<p class="hint">Nothing to choose yet.</p>') + "</fieldset>";
    if (f.type === "head") return '<h3 class="fld wide">' + esc(f.l) + "</h3>" + (f.hint ? '<p class="fld wide hint">' + esc(f.hint) + "</p>" : "");
    return '<div class="fld' + (f.wide ? " wide" : "") + '">' + lab + hint + '<input id="' + id + '" name="' + f.k + '" type="' + (f.type || "text") + '" value="' + esc(v) + '"' + (f.list ? ' list="' + f.list + '"' : "") + ' autocomplete="off"></div>';
  }
  function editor(title, fields, data, onSave, onDelete) {
    if (!dlg) { dlg = document.createElement("dialog"); dlg.id = "rc-dlg"; dlg.setAttribute("aria-labelledby", "rc-dlg-h"); document.body.appendChild(dlg); }
    var firmList = '<datalist id="rc-firms">' + R.firms.map(function (f) { return '<option value="' + esc(f.name) + '">'; }).join("") + "</datalist>";
    dlg.innerHTML = '<form method="dialog" novalidate><h2 id="rc-dlg-h">' + esc(title) + '</h2><div class="form">' + fields.map(function (f) { return field(f, getPath(data, f.k)); }).join("") + "</div>" + firmList +
      '<p class="msg" role="status" aria-live="polite"></p><div class="row">' + (onDelete ? '<button type="button" class="btn danger" data-del>Delete</button>' : "") + '<span class="sp"></span><button type="button" class="btn" data-cancel>Cancel</button><button type="submit" class="btn pri">Save</button></div></form>';
    var form = $("form", dlg), msg = $(".msg", dlg);
    $("[data-cancel]", dlg).addEventListener("click", function () { dlg.close(); });
    if (onDelete) $("[data-del]", dlg).addEventListener("click", function (e) {
      var b = e.currentTarget; if (b.dataset.sure) { onDelete(); dlg.close(); return; }
      b.dataset.sure = "1"; b.textContent = "Delete for good"; msg.className = "msg bad"; msg.textContent = "Press again to delete. This cannot be undone.";
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var out = JSON.parse(JSON.stringify(data || {}));
      fields.forEach(function (f) {
        if (f.type === "head") return;
        var v;
        if (f.type === "check") v = $('[name="' + f.k + '"]', form).checked;
        else if (f.type === "multi") v = $$('[name="' + f.k + '"]:checked', form).map(function (x) { return x.value; });
        else v = $('[name="' + f.k + '"]', form).value.trim();
        setPath(out, f.k, v);
      });
      var bad = fields.filter(function (f) { return f.req && !getPath(out, f.k); })[0];
      if (bad) { msg.className = "msg bad"; msg.textContent = bad.l + " is required."; var el = $('[name="' + bad.k + '"]', form); if (el) el.focus(); return; }
      var badDate = fields.filter(function (f) { var v = getPath(out, f.k); return f.type === "date" && v && !ISO.test(v); })[0];
      if (badDate) { msg.className = "msg bad"; msg.textContent = badDate.l + " must be a date."; return; }
      var err = onSave(out);
      if (err) { msg.className = "msg bad"; msg.textContent = err; return; }
      dlg.close();
    });
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    var first = $("input:not([type=checkbox]),select,textarea", dlg); if (first) first.focus();
  }
  function getPath(o, k) { return k.split(".").reduce(function (x, p) { return x == null ? undefined : x[p]; }, o); }
  function setPath(o, k, v) { var ps = k.split("."), x = o; ps.slice(0, -1).forEach(function (p) { if (!x[p] || typeof x[p] !== "object") x[p] = {}; x = x[p]; }); x[ps[ps.length - 1]] = v; }
  function firmFromName(name) { var n = String(name || "").trim().toLowerCase(), f = R.firms.filter(function (x) { return x.name.toLowerCase() === n || x.id === n; })[0]; return f ? f.id : ""; }

  var CONTACT_F = [
    { k: "name", l: "Name", req: 1 }, { k: "firmName", l: "Firm", list: "rc-firms" }, { k: "div", l: "Division" }, { k: "desk", l: "Desk" }, { k: "pos", l: "Position" },
    { k: "sen", l: "Seniority", type: "select", opts: ["", "Student", "Intern", "Analyst", "Associate", "Vice President", "Director", "Managing Director", "Partner", "Other"] },
    { k: "loc", l: "Location" }, { k: "cornell", l: "Cornell affiliation", type: "select", opts: ["", "Alumnus or alumna", "Current student", "None", "Unknown"] }, { k: "grad", l: "Graduation year" },
    { k: "met", l: "How you encountered them" }, { k: "intro", l: "Introduction source" },
    { k: "stage", l: "Stage", type: "select", opts: STAGES },
    { k: "h1", type: "head", l: "Outreach", hint: "Dates separate someone you identified, emailed, who replied, and who agreed to talk. Only a held conversation counts toward the monthly target." },
    { k: "identified", l: "Identified on", type: "date" }, { k: "contacted", l: "First outreach sent", type: "date" }, { k: "replied", l: "First reply", type: "date" },
    { k: "next", l: "Next action", wide: 1 }, { k: "follow", l: "Follow-up date", type: "date" },
    { k: "recinfo", l: "Recruiting information they shared", type: "textarea" }, { k: "intros", l: "Introductions received", type: "textarea", rows: 2 },
    { k: "notes", l: "Personal notes", type: "textarea" }, { k: "personal", l: "A personal connection rather than recruiting outreach", type: "check" }
  ];
  function convFields() {
    return [
      { k: "contact", l: "Person", type: "select", req: 1, opts: [["", "Choose"]].concat(contacts().map(function (p) { return [p.id, p.name + (p.firmName ? ", " + p.firmName : "")]; })) },
      { k: "date", l: "Date", type: "date", req: 1 }, { k: "type", l: "Type", type: "select", opts: ["Coffee chat", "Call", "Event", "Other"] },
      { k: "status", l: "Status", type: "select", opts: ["Scheduled", "Held", "Cancelled"] },
      { k: "counts", l: "Counts toward the monthly coffee chat target", type: "check", hint: "Only conversations you actually held count. Untick for a group event." },
      { k: "thanks", l: "Thank-you sent on", type: "date", hint: "Aim for within 24 hours." },
      { k: "h2", type: "head", l: "Debrief", hint: "Fill this in after the conversation." },
      { k: "debrief.does", l: "What does this person actually do?", type: "textarea", rows: 2 }, { k: "debrief.products", l: "What products and clients does their desk cover?", type: "textarea", rows: 2 },
      { k: "debrief.culture", l: "What did you learn about the firm's culture?", type: "textarea", rows: 2 }, { k: "debrief.recinfo", l: "What recruiting information did they share?", type: "textarea", rows: 2 },
      { k: "debrief.study", l: "What did they recommend you study?", type: "textarea", rows: 2 }, { k: "debrief.interesting", l: "What did you find particularly interesting?", type: "textarea", rows: 2 },
      { k: "debrief.intro", l: "Did they offer an introduction?", type: "select", opts: ["", "Yes", "No", "Maybe later"] }, { k: "debrief.introTo", l: "Introduction to whom" },
      { k: "debrief.reconnect", l: "What would be a genuine reason to reconnect?", type: "textarea", rows: 2 }, { k: "debrief.followup", l: "When should you follow up?", type: "date", hint: "Two to three months is a usual rhythm; adjust to the person." }
    ];
  }
  function appFields(a) {
    var seq = a && a.seq ? a.seq.join(", ") : "";
    return [
      { k: "firmName", l: "Firm", req: 1, list: "rc-firms" }, { k: "role", l: "Role", req: 1 }, { k: "desk", l: "Desk" }, { k: "loc", l: "Location" },
      { k: "opp", l: "Opportunity", type: "select", opts: [["", "None"]].concat(allOpps().map(function (o) { return [o.id, o.name]; })) }, { k: "cycle", l: "Cycle", hint: "For example, Summer 2029" },
      { k: "status", l: "Status", type: "select", opts: APP_STATUS }, { k: "seqText", l: "This firm's stages, in order", wide: 1, hint: "Comma-separated, for example: Submitted, HireVue, First round, Superday, Offer" },
      { k: "deadline", l: "Application deadline", type: "date" }, { k: "submitted", l: "Submitted on", type: "date" }, { k: "resume", l: "Resume version" },
      { k: "cover", l: "Cover letter", type: "select", opts: ["", "Required", "Optional", "Not required", "Unknown"] }, { k: "writing", l: "Writing sample", type: "select", opts: ["", "Required", "Optional", "Not required", "Unknown"] },
      { k: "assessDue", l: "Assessment deadline", type: "date" }, { k: "interviewsText", l: "Interview dates", type: "textarea", rows: 2, hint: "One per line: date, then the stage. For example: 2028-02-03 First round" },
      { k: "next", l: "Next action", wide: 1 }, { k: "nextDate", l: "Next action by", type: "date" },
      { k: "contacts", l: "Relevant networking connections", type: "multi", opts: contacts().map(function (p) { return [p.id, p.name + (p.firmName ? ", " + p.firmName : "")]; }) },
      { k: "outcome", l: "Outcome", type: "textarea", rows: 2 }, { k: "_seq", type: "head", l: "", hint: seq ? "" : "" }
    ].filter(function (f) { return f.k !== "_seq"; });
  }
  function interviewFields() {
    return [
      { k: "firmName", l: "Firm", req: 1, list: "rc-firms" }, { k: "div", l: "Division" }, { k: "desk", l: "Desk" },
      { k: "stage", l: "Interview stage", type: "select", opts: ["", "Online assessment", "HireVue", "First round", "Further interviews", "Superday", "Coffee chat (informal)", "Other"] },
      { k: "format", l: "Format", type: "select", opts: ["", "Phone", "Video", "In person", "Recorded video", "Online test", "Group", "Other"] },
      { k: "date", l: "Date", type: "date", req: 1 }, { k: "dur", l: "Duration (minutes)", type: "number" },
      { k: "app", l: "Application", type: "select", opts: [["", "None"]].concat(apps().map(function (a) { return [a.id, firmName(a.firm, a.firmName) + ", " + (a.role || "")]; })) },
      { k: "topics", l: "Topics covered", type: "textarea", rows: 2 },
      { k: "questions", l: "Questions you can appropriately record", type: "textarea", hint: "Leave out anything the employer asked you to keep confidential, and never record assessment content." },
      { k: "reasoning", l: "Your reasoning", type: "textarea" }, { k: "mistakes", l: "Mistakes", type: "textarea", rows: 2 }, { k: "feedback", l: "Feedback", type: "textarea", rows: 2 },
      { k: "improve", l: "What you would improve", type: "textarea", rows: 2 },
      { k: "revisit", l: "Technical topics to revisit", type: "multi", opts: R.prep.map(function (p) { return [p.id, p.t]; }) },
      { k: "stories", l: "Behavioral stories used", type: "multi", opts: records("story").map(function (s) { return [s.id, s.title]; }) },
      { k: "followup", l: "Follow-up preparation", type: "textarea", rows: 2 }
    ];
  }
  var STORY_F = [{ k: "title", l: "Short title", req: 1 }, { k: "theme", l: "Theme", type: "select", opts: [""].concat(R.stories || []) },
    { k: "s", l: "Situation", type: "textarea", rows: 2 }, { k: "a", l: "Actions you took", type: "textarea" }, { k: "r", l: "Result, with numbers", type: "textarea", rows: 2 }, { k: "l", l: "Lesson learned", type: "textarea", rows: 2 }];
  var LEAD_STATUS = ["Researching", "Ready to contact", "Contacted", "Replied", "In conversation", "Applied", "Offer", "Declined", "Closed"];
  function leadFields() {
    return [{ k: "route", l: "Route", type: "select", opts: R.summer.routes.map(function (r) { return [r.id, r.t]; }) }, { k: "org", l: "Organization or professor", req: 1 }, { k: "contact", l: "Contact" },
      { k: "req", l: "Requirements", type: "textarea", rows: 2 }, { k: "status", l: "Outreach status", type: "select", opts: LEAD_STATUS }, { k: "deadline", l: "Deadline", type: "date" },
      { k: "next", l: "Next action", wide: 1 }, { k: "nextDate", l: "Next action by", type: "date" }, { k: "notes", l: "Notes", type: "textarea" }];
  }
  var OVERLAY_F = [
    { k: "status", l: "Status", type: "select", opts: [["", "Use the catalog's status"]].concat(OPP_STATUSES.filter(function (s) { return s !== "Closing soon"; }).map(function (s) { return [s, s]; })), hint: "Choose Confirmed open only after seeing it open on the employer's own page or Handshake." },
    { k: "verified", l: "Last verified on", type: "date" }, { k: "next", l: "Next date to check", type: "date" },
    { k: "prio", l: "Priority", type: "select", opts: ["", "High", "Medium", "Low"] }, { k: "action", l: "Recommended next action", wide: 1 }, { k: "note", l: "What you found", type: "textarea" }
  ];
  var CUSTOM_F = [{ k: "name", l: "Program name", req: 1 }, { k: "firmName", l: "Firm", list: "rc-firms" }, { k: "type", l: "Category", type: "select", opts: R.types.map(function (t) { return [t[0], t[1]]; }) },
    { k: "div", l: "Division" }, { k: "desk", l: "Desk or product" }, { k: "loc", l: "Location" }, { k: "summer", l: "Target summer" }, { k: "year", l: "Academic year eligibility" }, { k: "grad", l: "Graduation eligibility" },
    { k: "opensT", l: "When it opens (as stated)" }, { k: "opensD", l: "Opening date", type: "date" }, { k: "opensKind", l: "Opening date is", type: "select", opts: [["unknown", "Unknown"], ["estimate", "An estimate"], ["confirmed", "Confirmed by the employer"]] },
    { k: "deadlineD", l: "Deadline", type: "date" }, { k: "deadlineKind", l: "Deadline is", type: "select", opts: [["unknown", "Unknown"], ["estimate", "An estimate"], ["confirmed", "Confirmed by the employer"]] },
    { k: "rolling", l: "Rolling review", type: "select", opts: ["Unknown", "Yes", "No"] }, { k: "state", l: "Program state", type: "select", opts: [["monitoring", "Monitoring"], ["expected", "Expected to open"], ["open", "Confirmed open"], ["closed", "Closed"]] },
    { k: "url", l: "Official application link", wide: 1 }, { k: "srcKind", l: "Source", type: "select", opts: [["official", "Employer's own page"], ["university", "A university listing"], ["third-party", "Third party"]] },
    { k: "verified", l: "Last verified on", type: "date" }, { k: "next", l: "Next date to check", type: "date" }, { k: "prio", l: "Priority", type: "select", opts: ["", "High", "Medium", "Low"] }, { k: "action", l: "Recommended next action", wide: 1 }];
  var FNOTE_F = [{ k: "reasons", l: "Specific reasons you might want to work there", type: "textarea" }, { k: "questions", l: "Questions you still need answered", type: "textarea" },
    { k: "obs", l: "Your own observations", type: "textarea" }, { k: "anec", l: "Anecdotal: what people told you in conversations", type: "textarea" }, { k: "rel", l: "Existing professional relationships", type: "textarea", rows: 2 }];

  // ================================================================== shared view pieces
  function tag(text, cls) { return '<span class="tag ' + (cls || "") + '">' + esc(text) + "</span>"; }
  function statusTag(s) {
    var c = { "Confirmed open": "ok", "Closing soon": "warn", "Closed": "", "Expected to open": "est", "Monitoring": "", "Ineligible": "", "Eligibility unconfirmed": "warn", "Enrolled": "bank" }[s];
    return tag(s, "st " + (c || ""));
  }
  function kindTag(k) { return k === "confirmed" ? tag("Confirmed", "ok sm") : k === "estimate" ? tag("Estimate", "est sm") : tag("Unknown", "sm"); }
  function srcList(src) {
    if (!src || !src.length) return '<p class="fine">No source recorded yet.</p>';
    var K = { official: "Employer", university: "University listing", "third-party": "Third party" };
    return '<ul class="src">' + src.map(function (s) { return "<li>" + (s.u ? link(s.u, s.t, true) : esc(s.t)) + ' <span class="fine">' + esc(K[s.kind] || "") + "</span></li>"; }).join("") + "</ul>";
  }
  function dl(rows) { return '<dl class="kv">' + rows.filter(function (r) { return r && r[1] !== undefined && r[1] !== null && r[1] !== ""; }).map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + r[1] + "</dd>"; }).join("") + "</dl>"; }
  function emptyRow(text) { return '<p class="empty-note">' + esc(text) + "</p>"; }
  function lockedCard(what) {
    if (PS.state === "novault") return '<div class="card vault"><h2>No vault yet</h2><p>Personal records are encrypted with the Dossier vault key. Set a passphrase on the <a href="dossier.html">Dossier</a> page first, then come back.</p></div>';
    if (PS.state === "opening") return '<div class="card vault"><p class="sub">Opening your records</p></div>';
    return '<form class="card vault" id="rc-unlock"><h2>Unlock ' + esc(what || "your records") + '</h2><p>Contacts, conversations, applications and interview notes are encrypted. The Dossier passphrase opens them; it never leaves this device.</p>' +
      '<label for="rc-p">Passphrase</label><div class="field"><input type="password" id="rc-p" autocomplete="current-password" autocapitalize="off" spellcheck="false" required><button class="btn pri" type="submit">Unlock</button></div>' +
      '<label class="checks keep" for="rc-keep"><input type="checkbox" id="rc-keep"><span>Keep unlocked on this device</span></label><p class="msg" role="status"></p></form>';
  }
  function wireUnlock(root) {
    var f = $("#rc-unlock", root); if (!f) return;
    f.addEventListener("submit", function (e) {
      e.preventDefault(); var b = $("button[type=submit]", f), m = $(".msg", f); b.disabled = true; m.className = "msg"; m.textContent = "Unlocking";
      unlock($("#rc-p", f).value, $("#rc-keep", f).checked).catch(function () { b.disabled = false; m.className = "msg bad"; m.textContent = "That passphrase does not open the vault."; $("#rc-p", f).select(); });
    });
  }

  // ================================================================== Recruiting page
  var SECTIONS = [["opportunities", "Opportunities"], ["networking", "Networking"], ["firms", "Firms and desks"], ["applications", "Applications"], ["interviews", "Interview intelligence"]];
  var VIEW = { q: "", type: "", status: "", summer: "", prio: "", sort: "next", stage: "", period: "all", from: "", to: "", firm: "", region: "", desk: "" };
  function route() {
    var h = location.hash.slice(1).split("/"), sec = h[0] || "opportunities", sub = h.slice(1).join("/");
    if (sec === "desks") { sec = "firms"; sub = "desk/" + sub; }
    if (!SECTIONS.some(function (s) { return s[0] === sec; })) sec = "opportunities";
    return { sec: sec, sub: sub };
  }
  var LAST = null, NAVGEO = null, WAS_LOCKED = null;
  function secIdx(s) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i][0] === s) return i; return 0; }
  function subGeo() { var g = $("#rc-view .rc-sub"), on = g && $('[aria-current="page"]', g); return on ? geo(g, on) : null; }
  function pageRender(keepScroll) {
    var root = $("#rc-view"); if (!root) return;
    var r = route(), prev = LAST; LAST = r;
    var sameSec = prev && prev.sec === r.sec, oldSub = sameSec && !keepScroll ? subGeo() : null, oldTabs = $$("#rc-view .rc-sub a").map(function (a) { return a.getAttribute("href"); });
    $$("#rc-nav a").forEach(function (a) { var on = a.getAttribute("href") === "#" + r.sec; if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); a.classList.toggle("on", on); });
    var y = window.scrollY, locked = needUnlock();
    var html = ({ opportunities: viewOpps, networking: viewNetworking, firms: viewFirms, applications: viewApps, interviews: viewInterviews })[r.sec](r.sub);
    root.innerHTML = html;
    document.title = (SECTIONS.filter(function (s) { return s[0] === r.sec; })[0][1]) + " · Recruiting · Recruiting tracker";
    ST.dressTables(root); wireUnlock(root); wire(root, r);
    if (keepScroll) window.scrollTo(0, y);
    // Continuity: the section highlight slides, and new content arrives from the direction you moved.
    NAVGEO = pill($("#rc-nav"), 'a[aria-current="page"]', keepScroll ? null : NAVGEO);
    pill($(".rc-sub", root), '[aria-current="page"]', oldSub);
    var unlockedNow = WAS_LOCKED === true && !locked; WAS_LOCKED = locked;
    if (!keepScroll && prev && (prev.sec !== r.sec || prev.sub !== r.sub)) {
      if (!sameSec) enter(root, 0, secIdx(r.sec) > secIdx(prev.sec) ? 10 : -10);
      else {
        var a = oldTabs.indexOf("#" + r.sec + (prev.sub ? "/" + prev.sub : "")), b = oldTabs.indexOf("#" + r.sec + (r.sub ? "/" + r.sub : ""));
        enter(root, a >= 0 && b >= 0 ? (b > a ? 14 : -14) : b < 0 ? 14 : -14, 0);
      }
    } else if (unlockedNow) enter(root, 0, 8);
    if (!keepScroll || unlockedNow) { growBars(root); drawTimeline(root); }
  }
  function needUnlock() { return !PS.data; }
  function lockBar() {
    return '<div class="rc-bar"><span class="rc-state" data-rc-state data-state="' + PS.state + '">' + esc(stateText()) + "</span>" +
      (PS.data ? '<button type="button" class="btn sm" data-act="lock">Lock</button>' : "") + "</div>";
  }

  // ---------------------------------------------------------------- Opportunities
  function viewOpps(sub) {
    if (sub === "summer") return viewSummer();
    if (sub === "monitoring") return viewMonitoring();
    if (sub === "new") { setTimeout(function () { editCustomOpp(null); }, 0); sub = ""; }
    if (sub) { var o = allOpps().filter(function (x) { return x.id === sub; })[0]; if (o) return viewOpp(o); }
    var list = allOpps().map(oppView);
    var q = VIEW.q.toLowerCase();
    list = list.filter(function (v) {
      var o = v.o;
      if (q && (o.name + " " + firmName(o.firm, o.firmName) + " " + o.div + " " + o.desk + " " + o.loc).toLowerCase().indexOf(q) < 0) return false;
      if (VIEW.type && o.type !== VIEW.type) return false; if (VIEW.status && v.status !== VIEW.status) return false;
      if (VIEW.summer && (o.summer || "None") !== VIEW.summer) return false; if (VIEW.prio && v.prio !== VIEW.prio) return false;
      return true;
    });
    var P = { High: 0, Medium: 1, Low: 2, "": 3 };
    var keyOf = { next: function (v) { return v.next || "9"; }, prio: function (v) { return P[v.prio] + (v.next || "9"); }, firm: function (v) { return firmName(v.o.firm, v.o.firmName) + v.o.name; }, deadline: function (v) { return (v.o.deadline && v.o.deadline.d) || "9"; }, summer: function (v) { return (v.o.summer || "9") + (v.next || "9"); } }[VIEW.sort];
    list.sort(function (a, b) { var x = keyOf(a), y = keyOf(b); return x < y ? -1 : x > y ? 1 : 0; });
    var summers = uniq(allOpps().map(function (o) { return o.summer || "None"; })).sort();
    var check = toVerify();
    var h = '<div class="rc-sub"><a href="#opportunities" aria-current="page">All programs</a><a href="#opportunities/monitoring">Checking (' + check.length + ')</a><a href="#opportunities/summer">Freshman summer 2027</a></div>';
    h += '<form class="rc-filter" role="search" aria-label="Filter programs"><div class="fld"><label for="o-q">Search</label><input id="o-q" type="search" value="' + esc(VIEW.q) + '" placeholder="Firm, program, desk"></div>' +
      sel("o-type", "Category", [["", "All"]].concat(R.types), VIEW.type) + sel("o-status", "Status", [["", "All"]].concat(OPP_STATUSES.map(function (s) { return [s, s]; })), VIEW.status) +
      sel("o-summer", "Summer", [["", "All"]].concat(summers.map(function (s) { return [s, s === "None" ? "Not a summer role" : s]; })), VIEW.summer) +
      sel("o-prio", "Priority", [["", "All"], ["High", "High"], ["Medium", "Medium"], ["Low", "Low"]], VIEW.prio) +
      sel("o-sort", "Sort by", [["next", "Next date to check"], ["deadline", "Deadline"], ["prio", "Priority"], ["summer", "Target summer"], ["firm", "Firm"]], VIEW.sort) + "</form>";
    h += '<p class="fine rc-count" aria-live="polite">' + plural(list.length, "program") + (PS.data ? "" : ". Unlock to see your own statuses and any programs you added.") + "</p>";
    h += '<div class="tw"><table class="rc-table"><thead><tr><th>Program</th><th>Summer</th><th>Opens</th><th>Deadline</th><th>Status</th><th>Priority</th><th>Next check</th></tr></thead><tbody>' +
      (list.length ? list.map(function (v) {
        var o = v.o;
        return "<tr" + (v.check ? ' class="flag"' : "") + '><td><a href="#opportunities/' + esc(o.id) + '"><b>' + esc(o.name) + "</b></a><span class=\"fine\">" + esc([firmName(o.firm, o.firmName), TYPES[o.type] || o.type].filter(Boolean).join(" · ")) + (o.custom ? " · added by you" : "") + "</span></td><td>" + esc(o.summer || "") +
          "</td><td>" + esc(o.opens.d ? fmtShort(o.opens.d) + " " + o.opens.d.slice(0, 4) : o.opens.kind === "unknown" ? "Unknown" : shortText(o.opens.t)) + " " + (o.opens.kind !== "unknown" ? kindTag(o.opens.kind) : "") +
          "</td><td>" + esc(o.deadline.d ? fmt(o.deadline.d) : o.deadline.kind === "unknown" ? "Unknown" : shortText(o.deadline.t)) + " " + (o.deadline.kind !== "unknown" ? kindTag(o.deadline.kind) : "") +
          "</td><td>" + statusTag(v.status) + "</td><td>" + esc(v.prio) + "</td><td>" + (v.next ? esc(fmt(v.next)) + (v.check ? ' <span class="due">Check now</span>' : "") : "Not set") + "</td></tr>";
      }).join("") : '<tr><td colspan="7">No programs match these filters.</td></tr>') + "</tbody></table></div>";
    h += '<div class="row"><button type="button" class="btn" data-act="new-opp"' + (PS.data ? "" : " disabled") + '>Add a program</button><span class="fine">Programs you add stay in your encrypted records until Claude or Codex adds them to the public catalog with a source.</span></div>';
    return h;
  }
  function shortText(t) { t = String(t || ""); var i = t.indexOf(";"); return i > 0 ? t.slice(0, i) : t; }
  function sel(id, label, opts, v) { return '<div class="fld"><label for="' + id + '">' + esc(label) + '</label><select id="' + id + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === v ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select></div>"; }
  function viewOpp(o) {
    var v = oppView(o), mine = v.mine, f = FIRMS[o.firm];
    var h = '<p class="crumb"><a href="#opportunities">All programs</a></p><article class="card rc-detail"><header><h2>' + esc(o.name) + "</h2><p class=\"sub\">" + esc(firmName(o.firm, o.firmName)) + " · " + esc(TYPES[o.type] || "") + "</p><p>" + statusTag(v.status) + (v.prio ? " " + tag(v.prio + " priority") : "") + "</p></header>";
    if (v.estPassed) h += '<p class="notice">The estimated opening date has passed. That does not mean it is open: check the official page, then record what you found.</p>';
    h += dl([["Firm", f ? '<a href="#firms/' + f.id + '">' + esc(f.name) + "</a>" : esc(o.firmName || "")], ["Business division", esc(o.div)], ["Desk or product", esc(o.desk)], ["Location", esc(o.loc)], ["Program type", esc(TYPES[o.type] || "")], ["Target summer", esc(o.summer || "Not a summer role")],
      ["Graduation eligibility", esc(o.grad) + " " + kindTag(o.gradKind)], ["Academic year eligibility", esc(o.year)],
      ["Application opening", esc(o.opens.t) + " " + kindTag(o.opens.kind)], ["Deadline", esc(o.deadline.d && o.deadline.kind === "confirmed" ? fmt(o.deadline.d) : o.deadline.t) + " " + kindTag(o.deadline.kind)], ["Rolling recruitment", esc(o.rolling)],
      ["Work authorization or sponsorship", esc(o.auth || "Not verified")], ["Official application link", o.u ? link(o.u, "Open the employer's page", true) : "None recorded"],
      ["Last verified", v.verified ? esc(fmt(v.verified)) : "Never"], ["Next date to check", v.next ? esc(fmt(v.next)) : "Not set"], ["Recommended next action", esc(v.action)], ["Note", esc(o.note || "")]]);
    h += "<h3>Sources</h3>" + srcList(o.src);
    if ((o.events || []).length) h += "<h3>Dates</h3><ul>" + o.events.map(function (e) { return "<li>" + esc(fmt(e.d)) + ": " + esc(e.t) + (e.approx ? " (estimate)" : "") + "</li>"; }).join("") + "</ul>";
    h += '<h3>Your status and notes</h3>' + (PS.data ? dl([["Your status", esc(mine.status || "Using the catalog's status")], ["What you found", esc(mine.note || "")]]) + '<div class="row"><button type="button" class="btn pri" data-act="checked" data-id="' + esc(o.id) + '">Checked today: no change</button><button type="button" class="btn" data-act="overlay" data-id="' + esc(o.id) + '">Record what you found</button>' + (o.custom ? '<button type="button" class="btn" data-act="edit-custom" data-id="' + esc(o.id) + '">Edit program</button>' : "") + "</div>" : '<p class="fine">Unlock to record your own status, priority and findings.</p>');
    var related = PS.data ? apps().filter(function (a) { return a.opp === o.id; }) : [];
    if (related.length) h += "<h3>Your applications</h3><ul>" + related.map(function (a) { return '<li><a href="#applications/' + a.id + '">' + esc(a.role || "Application") + "</a> · " + esc(a.status) + "</li>"; }).join("") + "</ul>";
    return h + "</article>";
  }
  function viewMonitoring() {
    var list = toVerify();
    var h = '<div class="rc-sub"><a href="#opportunities">All programs</a><a href="#opportunities/monitoring" aria-current="page">Checking (' + list.length + ')</a><a href="#opportunities/summer">Freshman summer 2027</a></div>';
    h += '<section class="card"><h2>How checking works</h2><ol class="steps-ol"><li>Open the official page from each program below. Public pages only; nothing here signs in for you.</li><li>If nothing changed, press <b>Checked today</b>. The next check moves two weeks out.</li><li>If something changed, press <b>Record what you found</b> and set the status yourself. An estimated date passing never marks a program open.</li>' +
      '<li>Handshake needs your Cornell sign-in, so check it by hand each week and add anything new with <b>Add a program</b>.</li><li>The daily site update reads the public pages in the catalog, read-only, and lists changes for you to review. It never changes a status by itself.</li></ol></section>';
    h += '<div class="tw"><table><thead><tr><th>Program</th><th>Why now</th><th>Official page</th><th>Action</th></tr></thead><tbody>' + (list.length ? list.map(function (v) {
      var o = v.o;
      return '<tr><td><a href="#opportunities/' + esc(o.id) + '">' + esc(o.name) + "</a></td><td>" + (v.estPassed ? "Estimated opening date has passed" : "Check date " + esc(fmt(v.next))) + "</td><td>" + (o.u ? link(o.u, "Open", true) : "No link yet") + "</td><td>" +
        (PS.data ? '<button type="button" class="btn sm" data-act="checked" data-id="' + esc(o.id) + '">Checked today</button> <button type="button" class="btn sm" data-act="overlay" data-id="' + esc(o.id) + '">Record</button>' : "Unlock to record") + "</td></tr>";
    }).join("") : '<tr><td colspan="4">Nothing is due for a check.</td></tr>') + "</tbody></table></div>";
    return h;
  }
  function editOverlay(id) {
    var o = allOpps().filter(function (x) { return x.id === id; })[0]; if (!o) return;
    var cur = rec("o:" + id) || { id: "o:" + id, t: "opp" };
    editor("Your status: " + o.name, OVERLAY_F, cur, function (out) { out.id = "o:" + id; out.t = "opp"; if (cur.custom) out.custom = true; put(out); });
  }
  function editCustomOpp(id) {
    var cur = id ? rec("o:" + id) : { custom: true, type: "info", opensKind: "unknown", deadlineKind: "unknown", state: "monitoring", srcKind: "official" };
    editor(id ? "Edit program" : "Add a program", CUSTOM_F, cur, function (out) {
      if (out.state === "open" && out.opensKind !== "confirmed" && !out.verified) return "Set a last-verified date before marking a program open.";
      out.id = id ? "o:" + id : "o:custom-" + newId("p").slice(2); out.t = "opp"; out.custom = true; put(out);
      location.hash = "#opportunities/" + out.id.slice(2);
    }, id ? function () { del("o:" + id); location.hash = "#opportunities"; } : null);
  }

  // ---------------------------------------------------------------- Freshman summer 2027
  function viewSummer() {
    var S = R.summer, dec = rec("summer") || {};
    var h = '<div class="rc-sub"><a href="#opportunities">All programs</a><a href="#opportunities/monitoring">Checking</a><a href="#opportunities/summer" aria-current="page">Freshman summer 2027</a></div>';
    var chosen = S.routes.filter(function (r) { return r.id === dec.route; })[0];
    h += '<section class="card"><h2>Two separate milestones</h2><div class="rc-two"><div><h3>Choose the strategy</h3><p class="sub">By ' + esc(fmt(S.decision)) + "</p>" +
      (PS.data ? (chosen ? "<p><b>" + esc(chosen.t) + "</b>" + (dec.on ? " · chosen " + esc(fmt(dec.on)) : "") + "</p>" : "<p>Not chosen yet" + (today > S.decision ? '. <span class="due">The decision date has passed.</span>' : ".") + "</p>") : '<p class="fine">Unlock to record your choice.</p>') +
      '</div><div><h3>Secure an offer</h3><p class="sub">No fixed date</p>' + (PS.data ? "<p>" + esc(dec.offer || "No offer yet") + (dec.offerNote ? " · " + esc(dec.offerNote) : "") + "</p>" : '<p class="fine">Unlock to record offers.</p>') + "</div></div>" +
      (PS.data ? '<div class="row"><button type="button" class="btn" data-act="summer-decision">Update</button></div>' : "") + "</section>";
    h += '<div class="rc-routes">' + S.routes.map(function (r) {
      var leads = records("lead").filter(function (l) { return l.route === r.id; });
      return '<section class="card" id="route-' + r.id + '"><h2>' + esc(r.t) + "</h2>" + dl([["Aim", esc(r.aim)], ["Where to look", esc(r.leads)], ["Requirements", esc(r.needs)]]) +
        "<h3>Next steps</h3><ol>" + r.steps.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>" + (r.src ? "<h3>Sources</h3>" + srcList(r.src.map(function (s) { return { t: s.t, u: s.u, kind: "official" }; })) : "") +
        "<h3>Your leads</h3>" + (PS.data ? (leads.length ? '<div class="tw"><table><thead><tr><th>Organization</th><th>Status</th><th>Deadline</th><th>Next action</th></tr></thead><tbody>' + leads.map(function (l) {
          return '<tr><td><button type="button" class="link" data-act="edit-lead" data-id="' + l.id + '">' + esc(l.org) + "</button>" + (l.contact ? '<span class="fine">' + esc(l.contact) + "</span>" : "") + "</td><td>" + esc(l.status || "") + "</td><td>" + esc(fmt(l.deadline)) + "</td><td>" + esc(l.next || "") + (l.nextDate ? " · " + esc(fmt(l.nextDate)) : "") + "</td></tr>";
        }).join("") + "</tbody></table></div>" : emptyRow("No leads on this route yet.")) + '<button type="button" class="btn sm" data-act="new-lead" data-route="' + r.id + '">Add a lead</button>' : '<p class="fine">Unlock to see and add leads.</p>') + "</section>";
    }).join("") + "</div>";
    var Rs = S.research, done = 0;
    var rows = Rs.steps.map(function (s) { var d = ST.isDone("ir", s); if (d) done++; return { s: s, d: d }; });
    h += '<section class="card" id="research"><div class="head"><h2>Indonesia research roadmap</h2><p class="sub">' + done + " of " + Rs.steps.length + ' done</p></div><p class="lead-q">' + esc(Rs.q) + "</p><p class=\"fine\">" + esc(Rs.data) + '</p><ul class="checks plain" id="ir-list"></ul></section>';
    setTimeout(function () {
      var ul = $("#ir-list"); if (!ul) return;
      rows.forEach(function (x) {
        var late = !x.d && x.s.due < today;
        ul.appendChild(ST.checkRow("<b>" + esc(x.s.t) + '.</b> <span class="rest">' + esc(x.s.what) + "</span>", x.d, function (v) { ST.setDone("ir", x.s, v); }, '<span class="min' + (late ? " late" : "") + '">' + (late ? "Was due " : "By ") + esc(fmt(x.s.due)) + "</span>"));
      });
    }, 0);
    return h;
  }

  // ---------------------------------------------------------------- Networking
  // The whole schedule as one strip, so where today sits is visible at a glance. The table below carries the same facts.
  function scheduleStrip() {
    var ws = windows(); if (!ws.length) return "";
    var first = ws[0].d, last = ws[ws.length - 1].e, t0 = +fromIso(first), t1 = +fromIso(addDays(last, 1)), span = t1 - t0;
    var pos = function (s) { return Math.max(0, Math.min(100, 100 * (+fromIso(s) - t0) / span)); };
    var kind = function (x) { return x.chats ? "chat" : x.outreach ? "out" : "prep"; };
    var cur = windowAt(today);
    var h = '<div class="rc-tl"><div class="rc-tl-track" aria-hidden="true">' + ws.map(function (x) {
      var l = pos(x.d), wd = pos(addDays(x.e, 1)) - l;
      var mine = cur && cur.id === x.id, right = mine && (pos(today) - l) / wd < 0.6;  // keep the label clear of the today line
      return '<span class="k-' + kind(x) + (mine ? " on" : "") + (right ? " r" : "") + '" style="left:' + l.toFixed(2) + "%;width:" + wd.toFixed(2) + '%" title="' + esc(x.name + ", " + range(x.d, x.e)) + '">' + (wd >= 14 ? "<b>" + esc(x.name) + "</b>" : "") + "</span>";
    }).join("") + "</div>";
    if (today >= first && today <= last) { var p = pos(today); h += '<span class="rc-tl-now' + (p < 6 ? " start" : p > 94 ? " end" : "") + '" style="left:' + p.toFixed(2) + '%" aria-hidden="true"><b>Today</b><i></i></span>'; }
    var d = fromIso(first), ax = "";
    while (+d < t1) { ax += '<span style="left:' + pos(iso(d)).toFixed(2) + '%">' + MONTHS[d.getMonth()] + "</span>"; d = new Date(d.getFullYear(), d.getMonth() + 1, 1); }
    h += '<div class="rc-tl-axis" aria-hidden="true">' + ax + "</div>";
    h += '<p class="key rc-tl-key"><span><i class="k-prep"></i>Prepare, no cold outreach</span><span><i class="k-out"></i>Outreach</span><span><i class="k-chat"></i>Coffee chats with monthly targets</span></p></div>';
    return h;
  }
  function scheduleBlock(withCounts) {
    var w = windowAt(today), months = targetMonths();
    var h = '<section class="card"><div class="head"><h2>Schedule</h2><p class="sub">' + (w ? esc(w.name) + ", " + esc(range(w.d, w.e)) : today < (windows()[0] || {}).d ? "Starts " + esc(fmt(windows()[0].d)) : "The 2027 schedule has ended") + "</p></div>";
    h += scheduleStrip();
    h += '<div class="tw"><table><thead><tr><th>When</th><th>Focus</th><th>Target</th>' + (withCounts ? "<th>Completed</th>" : "") + "</tr></thead><tbody>" + windows().map(function (x) {
      var tgt = x.chats ? x.chats[0] + " to " + x.chats[1] + " completed coffee chats a month" + (x.bw ? "; " + x.bw[0] + " to " + x.bw[1] + " with Bridgewater by " + fmt(x.e) : "") : x.outreach ? "Outreach; no chat target" : "No cold outreach";
      var c = "";
      if (withCounts) { if (x.chats) { var n = convs().filter(function (v) { return counts(v) && v.date >= x.d && v.date <= x.e; }).length; c = "<td>" + n + "</td>"; } else c = "<td>" + convs().filter(function (v) { return counts(v) && v.date >= x.d && v.date <= x.e; }).length + "</td>"; }
      return "<tr" + (w && w.id === x.id ? ' class="now"' : "") + "><td>" + esc(range(x.d, x.e)) + "</td><td>" + esc(x.who) + "</td><td>" + esc(tgt) + "</td>" + c + "</tr>";
    }).join("") + "</tbody></table></div>";
    if (withCounts && months.length) {
      h += '<h3>Completed coffee chats by month</h3><ul class="wins rc-months">' + months.map(function (mk) {
        var t = monthTarget(mk), n = heldInMonth(mk).length, past = mk < today.slice(0, 7), cur = mk === today.slice(0, 7);
        return "<li" + (cur ? ' class="now"' : "") + '><span class="when">' + esc(monthName(mk)) + '</span><span class="whom">Target ' + t.lo + " to " + t.hi + (past ? "" : cur ? ", this month" : "") + "</span>" + ST.pctBar(Math.min(n, t.hi), t.hi, "aqua", n + " completed in " + monthName(mk) + ", target " + t.lo + " to " + t.hi) + '<span class="v">' + n + "</span></li>";
      }).join("") + "</ul>";
      var bw = windows().filter(function (x) { return x.bw; })[0];
      if (bw) { var bwFrom = (windows().filter(function (x) { return x.chats; })[0] || bw).d, nb = bridgewaterHeld(bwFrom, bw.e).length; h += '<p class="fine">Bridgewater conversations ' + esc(range(bwFrom, bw.e)) + ": " + nb + " of about " + bw.bw[0] + " to " + bw.bw[1] + ", inside the monthly targets. These are planning targets, not grades.</p>"; }
    } else if (!withCounts) h += '<p class="fine">Planning targets, not grades: ' + esc(NW.rule || "") + "</p>";
    return h + "</section>";
  }
  function funnel(list) {
    var ids = list.map(function (p) { return p.id; }), cv = convs().filter(function (c) { return ids.indexOf(c.contact) >= 0; });
    var agreed = uniq(cv.filter(function (c) { return c.status !== "Cancelled"; }).map(function (c) { return c.contact; }));
    var spoke = uniq(cv.filter(held).map(function (c) { return c.contact; }));
    var n = { identified: list.length, emailed: list.filter(function (p) { return p.contacted; }).length, replied: list.filter(function (p) { return p.replied; }).length, agreed: agreed.length, spoke: spoke.length };
    return '<ul class="rc-funnel" aria-label="People at each step">' + [["Identified", n.identified], ["Emailed", n.emailed], ["Responded", n.replied], ["Agreed to talk", n.agreed], ["Spoke with", n.spoke]].map(function (x) { return "<li><b>" + x[1] + "</b><span>" + x[0] + '</span><span class="rc-fb" aria-hidden="true"><i style="width:' + (n.identified ? Math.round(100 * x[1] / n.identified) : 0) + '%"></i></span></li>'; }).join("") + "</ul>";
  }
  function viewNetworking(sub) {
    var h = lockBar();
    if (needUnlock()) return h + scheduleBlock(false) + lockedCard("networking");
    if (sub && sub !== "new") { var p = rec(sub); if (p && p.t === "contact") return h + viewContact(p); }
    if (sub === "new") setTimeout(function () { editContact(null); }, 0);
    var all = contacts().filter(function (p) { return !p.personal; });
    var list = contacts().filter(function (p) { var q = VIEW.q.toLowerCase(); return (!VIEW.stage || p.stage === VIEW.stage) && (!q || (p.name + " " + (p.firmName || "") + " " + (p.desk || "")).toLowerCase().indexOf(q) >= 0); });
    h += scheduleBlock(true);
    h += '<section class="card"><div class="head"><h2>Contacts</h2><p class="sub">' + plural(contacts().length, "person", "people") + ", " + plural(convs().filter(held).length, "conversation") + " held</p></div>" + funnel(all) +
      '<p class="fine">Counts above leave out personal connections. Unique relationships are counted once however many times you talk.</p>' +
      '<form class="rc-filter" role="search" aria-label="Filter contacts"><div class="fld"><label for="n-q">Search</label><input id="n-q" type="search" value="' + esc(VIEW.q) + '" placeholder="Name, firm, desk"></div>' + sel("n-stage", "Stage", [["", "All"]].concat(STAGES.map(function (s) { return [s, s]; })), VIEW.stage) + "</form>";
    h += '<div class="tw"><table><thead><tr><th>Name</th><th>Firm</th><th>Stage</th><th>Last interaction</th><th>Next action</th><th>Follow-up</th></tr></thead><tbody>' + (list.length ? list.map(function (p) {
      var li = lastInteraction(p), late = p.follow && p.follow < today;
      return '<tr><td><a href="#networking/' + p.id + '"><b>' + esc(p.name) + "</b></a>" + (p.personal ? '<span class="fine">Personal connection</span>' : "") + "</td><td>" + esc(p.firmName || "") + (p.desk ? '<span class="fine">' + esc(p.desk) + "</span>" : "") + "</td><td>" + esc(p.stage || "") + "</td><td>" + (li ? esc(fmt(li)) : "None yet") + "</td><td>" + esc(p.next || "") + '</td><td class="' + (late ? "late" : "") + '">' + (p.follow ? esc(fmt(p.follow)) + (late ? " · overdue" : "") : "") + "</td></tr>";
    }).join("") : '<tr><td colspan="6">' + (contacts().length ? "Nobody matches these filters." : "No contacts yet. Start with the people you plan to research this month.") + "</td></tr>") + "</tbody></table></div>" +
      '<div class="row"><button type="button" class="btn pri" data-act="new-contact">Add a contact</button><button type="button" class="btn" data-act="new-conv">Record a conversation</button></div></section>';
    h += '<p class="fine foot">Nothing here sends an email or a message. ' + esc(NW.rule || "") + "</p>";
    return h;
  }
  function viewContact(p) {
    var cv = convs(p.id), li = lastInteraction(p);
    var h = '<p class="crumb"><a href="#networking">All contacts</a></p><article class="card rc-detail"><header><h2>' + esc(p.name) + '</h2><p class="sub">' + esc([p.pos, p.firmName, p.desk].filter(Boolean).join(" · ")) + "</p><p>" + tag(p.stage || "No stage") + (p.personal ? " " + tag("Personal connection") : "") + "</p></header>";
    h += dl([["Firm", esc(p.firmName || "")], ["Division", esc(p.div || "")], ["Desk", esc(p.desk || "")], ["Position", esc(p.pos || "")], ["Seniority", esc(p.sen || "")], ["Location", esc(p.loc || "")], ["Cornell affiliation", esc(p.cornell || "")], ["Graduation year", esc(p.grad || "")],
      ["How you encountered them", esc(p.met || "")], ["Introduction source", esc(p.intro || "")], ["Identified", esc(fmt(p.identified))], ["First outreach", esc(fmt(p.contacted))], ["First reply", esc(fmt(p.replied))],
      ["Last interaction", li ? esc(fmt(li)) : "None yet"], ["Next action", esc(p.next || "")], ["Follow-up date", p.follow ? esc(fmt(p.follow)) + (p.follow < today ? ' <span class="due">overdue</span>' : "") : ""],
      ["Recruiting information", esc(p.recinfo || "")], ["Introductions received", esc(p.intros || "")], ["Personal notes", esc(p.notes || "")]]);
    h += '<div class="row"><button type="button" class="btn" data-act="edit-contact" data-id="' + p.id + '">Edit</button><button type="button" class="btn pri" data-act="new-conv" data-contact="' + p.id + '">Record a conversation</button></div>';
    h += "<h3>Conversation history</h3>" + (cv.length ? '<ol class="rc-convs">' + cv.map(function (c) {
      var d = c.debrief || {};
      return '<li><div class="ch"><b>' + esc(fmt(c.date)) + "</b> " + tag(c.type || "") + " " + tag(c.status || "", c.status === "Held" ? "ok" : c.status === "Cancelled" ? "" : "est") + (held(c) && c.counts === false ? " " + tag("Not counted") : "") +
        (held(c) && !c.thanks && c.type !== "Event" ? ' <span class="due">Thank-you not recorded</span>' : c.thanks ? ' <span class="fine">Thank-you ' + esc(fmtShort(c.thanks)) + "</span>" : "") +
        ' <button type="button" class="link" data-act="edit-conv" data-id="' + c.id + '">Edit and debrief</button></div>' +
        (d.does || d.recinfo || d.interesting ? dl([["What they do", esc(d.does || "")], ["Products and clients", esc(d.products || "")], ["Culture", esc(d.culture || "")], ["Recruiting information", esc(d.recinfo || "")], ["Recommended study", esc(d.study || "")], ["Interesting", esc(d.interesting || "")], ["Introduction offered", esc(d.intro || "") + (d.introTo ? ": " + esc(d.introTo) : "")], ["Reason to reconnect", esc(d.reconnect || "")], ["Follow up", esc(fmt(d.followup))]]) : "") + "</li>";
    }).join("") + "</ol>" : emptyRow("No conversations recorded yet."));
    return h + "</article>";
  }
  function editContact(id) {
    var cur = id ? rec(id) : { stage: "Identified", identified: today };
    editor(id ? "Edit contact" : "Add a contact", CONTACT_F, cur, function (out) {
      out.id = id || newId("c"); out.t = "contact"; out.firm = firmFromName(out.firmName);
      if (out.pub && out.contacted && !(cur || {}).contacted) { var o = ST.load("nw", {}); o[out.pub + ":cc"] = true; ST.save("nw", o); }
      put(out); if (!id) location.hash = "#networking/" + out.id;
    }, id ? function () { convs(id).forEach(function (c) { del(c.id); }); del(id); location.hash = "#networking"; } : null);
  }
  function editConv(id, contactId) {
    var cur = id ? rec(id) : { contact: contactId || "", date: today, type: "Coffee chat", status: "Held", counts: true };
    editor(id ? "Conversation" : "Record a conversation", convFields(), cur, function (out) {
      out.id = id || newId("v"); out.t = "conv";
      // one conversation per person per day: a second entry for the same day is almost always a double entry
      var dup = convs(out.contact).filter(function (c) { return c.id !== out.id && c.date === out.date && c.status !== "Cancelled"; })[0];
      if (dup && out.status !== "Cancelled") return "A conversation with this person on " + fmt(out.date) + " is already recorded. Edit that one instead, or change the date.";
      if (out.status === "Held" && out.date > today) return "A held conversation cannot be in the future. Mark it Scheduled.";
      if (out.type === "Event" && !id) out.counts = out.counts && false;
      var p = rec(out.contact);
      if (p && out.status === "Held" && STAGES.indexOf(p.stage) < STAGES.indexOf("Conversation held")) { p = JSON.parse(JSON.stringify(p)); p.stage = out.thanks ? "Thank-you sent" : "Conversation held"; if (out.debrief && out.debrief.followup) p.follow = out.debrief.followup; put(p); }
      else if (p && out.status === "Scheduled" && STAGES.indexOf(p.stage) < STAGES.indexOf("Conversation scheduled")) { p = JSON.parse(JSON.stringify(p)); p.stage = "Conversation scheduled"; put(p); }
      put(out);
    }, id ? function () { del(id); } : null);
  }

  // ---------------------------------------------------------------- Firms and desks
  function viewFirms(sub) {
    if (sub && sub.indexOf("desk/") === 0) { var d = DESKS[sub.slice(5)]; if (d) return viewDesk(d); }
    if (sub && FIRMS[sub]) return viewFirm(FIRMS[sub]);
    var notes = PS.data ? records("fnote").length : 0;
    var h = '<section class="card"><div class="head"><h2>Firms</h2><p class="sub">' + plural(R.firms.length, "firm") + (PS.data ? ", your notes on " + notes : "") + "</p></div>";
    ["bank", "macro"].forEach(function (k) {
      h += "<h3>" + (k === "bank" ? "Banks" : "Macro and investment firms") + '</h3><div class="tw"><table><thead><tr><th>Firm</th><th>Relevant offices</th><th>Programs</th><th>Application limits</th><th>Last verified</th></tr></thead><tbody>' + R.firms.filter(function (f) { return f.kind === k; }).map(function (f) {
        var n = R.opps.filter(function (o) { return o.firm === f.id; }).length;
        return '<tr><td><a href="#firms/' + f.id + '"><b>' + esc(f.name) + "</b></a></td><td>" + esc(f.offices) + '</td><td>' + n + "</td><td>" + esc(f.caps.kind === "confirmed" ? f.caps.t : f.caps.kind === "estimate" ? f.caps.t : "Not confirmed") + "</td><td>" + (f.checked ? esc(fmt(f.checked)) : "Not yet") + "</td></tr>";
      }).join("") + "</tbody></table></div>";
    });
    h += '</section><section class="card"><div class="head"><h2>Desks</h2><p class="sub">What each desk does, and where to study it here</p></div><div class="tw"><table><thead><tr><th>Desk</th><th>Your focus</th><th>Clients</th><th>Principal products</th></tr></thead><tbody>' + R.desks.map(function (d) {
      return '<tr><td><a href="#desks/' + d.id + '"><b>' + esc(d.name) + "</b></a></td><td>" + esc(d.focus) + "</td><td>" + esc(d.clients) + "</td><td>" + esc(d.products) + "</td></tr>";
    }).join("") + "</tbody></table></div></section>";
    return h;
  }
  function viewFirm(f) {
    var note = rec("f:" + f.id) || {}, ops = allOpps().filter(function (o) { return o.firm === f.id; });
    var ppl = PS.data ? contacts().filter(function (p) { return p.firm === f.id; }) : [];
    var h = '<p class="crumb"><a href="#firms">Firms and desks</a></p><article class="card rc-detail"><header><h2>' + esc(f.name) + '</h2><p class="sub">' + (f.kind === "macro" ? "Macro and investment firm" : "Bank") + "</p></header>";
    h += '<h3>Published information</h3><p class="fine">From the firm, its postings or public listings. ' + (f.checked ? "Last verified " + esc(fmt(f.checked)) + "." : "Not yet verified against a source.") + "</p>";
    h += dl([["Business model", esc(f.model)], ["Major products and desks", esc(f.desks)], ["Relevant offices", esc(f.offices)], ["Internship structure", esc(f.structure)], ["Rotational or direct placement", esc(f.rotation)], ["Recruiting process", esc(f.process)],
      ["Application restrictions and caps", esc(f.caps.t) + " " + kindTag(f.caps.kind)], ["Cornell recruiting events", esc(f.cornell)], ["Publicly documented culture", esc(f.culture)]]);
    h += "<h3>Sources</h3>" + srcList(f.src);
    h += "<h3>Programs</h3>" + (ops.length ? "<ul>" + ops.map(function (o) { return '<li><a href="#opportunities/' + o.id + '">' + esc(o.name) + "</a> · " + statusTag(oppView(o).status) + "</li>"; }).join("") + "</ul>" : emptyRow("None in the catalog."));
    h += '<h3>Your notes</h3>' + (PS.data ? dl([["Reasons you might want to work there", esc(note.reasons || "")], ["Questions still open", esc(note.questions || "")], ['<span class="prov obs">Your observation</span>', esc(note.obs || "")], ['<span class="prov anec">Anecdotal, from conversations</span>', esc(note.anec || "")], ["Existing relationships", esc(note.rel || "")]]) +
      (ppl.length ? "<p>Contacts here: " + ppl.map(function (p) { return '<a href="#networking/' + p.id + '">' + esc(p.name) + "</a>"; }).join(", ") + "</p>" : "") + '<div class="row"><button type="button" class="btn" data-act="firm-note" data-id="' + f.id + '">Edit your notes</button></div>' : '<p class="fine">Unlock to see your reasons, open questions, observations, anecdotes and relationships. They are kept apart from the published facts above.</p>');
    return h + "</article>";
  }
  function viewDesk(d) {
    var h = '<p class="crumb"><a href="#firms">Firms and desks</a></p><article class="card rc-detail"><header><h2>' + esc(d.name) + "</h2><p>" + tag(d.focus) + "</p></header>";
    h += dl([["Clients", esc(d.clients)], ["Principal products", esc(d.products)], ["Revenue sources", esc(d.revenue)], ["Risks", esc(d.risks)], ["Typical market discussions", esc(d.talk)], ["Technical knowledge", esc(d.tech)], ["Interview preparation", esc(d.prep)], ["What can go wrong", esc(d.wrong || "")], ["A question for a call", esc(d.ask || "")]].filter(function (x) { return x[1]; }));
    h += "<h3>Study it here</h3>" + (d.cover ? '<p class="sub">' + esc(d.cover) + "</p>" : "") + "<ul class=\"rc-links\">" + (d.study || []).map(function (s) { return "<li>" + link("study.html?chapter=" + s, "Study: " + s.replace(/-/g, " ")) + "</li>"; }).join("") +
      (d.know || []).map(function (k) { return "<li>" + link("know.html#" + k, "Know cold: " + k.replace(/^k-[0-9-]+(to-[0-9]+-|and-[0-9]+-)?/, "").replace(/-/g, " ")) + "</li>"; }).join("") +
      (d.markets || []).map(function (m) { return "<li>" + link("markets.html#" + m[1], "Markets: " + m[0]) + "</li>"; }).join("") + "</ul>";
    return h + "</article>";
  }

  // ---------------------------------------------------------------- Applications
  function seqOf(a) { return a.seq && a.seq.length ? a.seq : ["Submitted", "Online assessment", "First round", "Superday", "Offer"]; }
  function capWarning(a) {
    var f = FIRMS[a.firm]; if (!f || !f.caps || f.caps.kind !== "confirmed" || !f.caps.n) return "";
    // Only submitted applications count: drafts (Considering, Preparing, Ready) and withdrawn ones do not.
    // One business-and-location unit counts once, so a duplicate record cannot inflate the total.
    var DRAFT = { "Considering": 1, "Preparing": 1, "Ready to submit": 1, "Withdrawn": 1 }, seen = {};
    var n = apps().filter(function (x) {
      if (x.firm !== a.firm || x.cycle !== a.cycle || DRAFT[x.status]) return false;
      var unit = (x.desk || x.role || "").toLowerCase().trim() + "|" + (x.loc || "").toLowerCase().trim();
      if (seen[unit]) return false; seen[unit] = 1; return true;
    }).length;
    var note = ". Check " + f.name + "'s current rules before deciding anything";
    return n > f.caps.n ? "Over " + f.name + "'s limit of " + f.caps.n + " submitted for this cycle (" + n + ")" + note : n === f.caps.n ? "At " + f.name + "'s limit of " + f.caps.n + " submitted for this cycle" + note : "";
  }
  function viewApps(sub) {
    var h = lockBar();
    if (needUnlock()) return h + lockedCard("applications");
    if (sub === "outcomes") return h + viewOutcomes();
    if (sub && rec(sub) && rec(sub).t === "app") return h + viewApp(rec(sub));
    var list = apps(), soon = deadlines(30).filter(function (x) { return x.mine; }), act = appsNeedingAction();
    h += '<div class="rc-sub"><a href="#applications" aria-current="page">Applications</a><a href="#applications/outcomes">Outcomes</a></div>';
    h += '<div class="rc-two"><section class="card"><h2>Deadlines in the next 30 days</h2>' + (soon.length ? '<ul class="rc-mini">' + soon.map(function (x) { return '<li><a href="' + x.href + '">' + esc(x.t) + '</a><span class="when">' + esc(fmt(x.d)) + ", " + rel(x.d) + "</span></li>"; }).join("") + "</ul>" : emptyRow("None.")) +
      '</section><section class="card"><h2>Waiting on you</h2>' + (act.length ? '<ul class="rc-mini">' + act.map(function (a) { return '<li><a href="#applications/' + a.id + '">' + esc(firmName(a.firm, a.firmName) + ", " + (a.role || "")) + '</a><span class="when">' + esc(a.next || (a.assessDue ? "Assessment due " + fmt(a.assessDue) : "Submit by " + fmt(a.deadline))) + (a.nextDate ? " · " + esc(fmt(a.nextDate)) : "") + "</span></li>"; }).join("") + "</ul>" : emptyRow("Nothing outstanding.")) + "</section></div>";
    h += '<section class="card"><div class="head"><h2>Applications</h2><p class="sub">' + plural(list.length, "application") + '</p></div><div class="tw"><table><thead><tr><th>Firm and role</th><th>Status</th><th>Deadline</th><th>Submitted</th><th>Next action</th></tr></thead><tbody>' + (list.length ? list.map(function (a) {
      var cw = capWarning(a);
      return '<tr><td><a href="#applications/' + a.id + '"><b>' + esc(firmName(a.firm, a.firmName)) + "</b></a><span class=\"fine\">" + esc([a.role, a.desk, a.loc].filter(Boolean).join(" · ")) + "</span>" + (cw ? '<span class="due">' + esc(cw) + "</span>" : "") + "</td><td>" + esc(a.status || "") + "</td><td>" + esc(fmt(a.deadline)) + "</td><td>" + esc(fmt(a.submitted)) + "</td><td>" + esc(a.next || "") + "</td></tr>";
    }).join("") : '<tr><td colspan="5">No applications yet. Add one when you start preparing it.</td></tr>') + '</tbody></table></div><div class="row"><button type="button" class="btn pri" data-act="new-app">Add an application</button></div></section>';
    h += '<p class="fine foot">This tracker never submits an application for you. Record each submission yourself after you send it.</p>';
    return h;
  }
  function viewApp(a) {
    var seq = seqOf(a), at = seq.indexOf(a.status), cw = capWarning(a), o = OPPS[a.opp];
    var h = '<p class="crumb"><a href="#applications">All applications</a></p><article class="card rc-detail"><header><h2>' + esc(firmName(a.firm, a.firmName)) + ", " + esc(a.role || "") + '</h2><p class="sub">' + esc([a.desk, a.loc, a.cycle].filter(Boolean).join(" · ")) + "</p><p>" + tag(a.status || "") + "</p></header>";
    if (cw) h += '<p class="notice">' + esc(cw) + ". The limit is the firm's published rule; check the current posting.</p>";
    h += '<ol class="rc-seq" aria-label="This firm\'s stages">' + seq.map(function (s, i) { return '<li class="' + (i < at ? "done" : i === at ? "now" : "") + '">' + esc(s) + "</li>"; }).join("") + "</ol>";
    h += dl([["Opportunity", o ? '<a href="#opportunities/' + o.id + '">' + esc(o.name) + "</a>" : ""], ["Application deadline", esc(fmt(a.deadline))], ["Submitted", esc(fmt(a.submitted))], ["Resume version", esc(a.resume || "")], ["Cover letter", esc(a.cover || "")], ["Writing sample", esc(a.writing || "")],
      ["Assessment deadline", esc(fmt(a.assessDue))], ["Interview dates", (a.interviews || []).map(function (x) { return esc(fmt(x.d) + " " + (x.stage || "")); }).join("<br>")], ["Next action", esc(a.next || "") + (a.nextDate ? " · " + esc(fmt(a.nextDate)) : "")],
      ["Networking connections", (a.contacts || []).map(function (id) { var p = rec(id); return p ? '<a href="#networking/' + id + '">' + esc(p.name) + "</a>" : ""; }).filter(Boolean).join(", ")], ["Outcome", esc(a.outcome || "")]]);
    h += "<h3>Status history</h3>" + ((a.hist || []).length ? '<ol class="rc-hist">' + a.hist.slice().reverse().map(function (x) { return "<li><b>" + esc(x.s) + "</b> · " + esc(fmt(x.d)) + (x.note ? " · " + esc(x.note) : "") + "</li>"; }).join("") + "</ol>" : emptyRow("No changes yet."));
    h += '<div class="row"><button type="button" class="btn" data-act="edit-app" data-id="' + a.id + '">Edit</button>' + (at >= 0 && at < seq.length - 1 && !CLOSED_APPS[a.status] ? '<button type="button" class="btn pri" data-act="advance" data-id="' + a.id + '">Move to ' + esc(seq[at + 1]) + "</button>" : "") + "</div>";
    return h + "</article>";
  }
  function editApp(id, oppId) {
    var cur = id ? JSON.parse(JSON.stringify(rec(id))) : { status: "Considering", opp: oppId || "", firmName: oppId && OPPS[oppId] ? firmName(OPPS[oppId].firm, OPPS[oppId].firmName) : "", cycle: oppId && OPPS[oppId] && OPPS[oppId].summer ? "Summer " + OPPS[oppId].summer : "" };
    cur.seqText = (cur.seq || []).join(", "); cur.interviewsText = (cur.interviews || []).map(function (x) { return x.d + " " + (x.stage || ""); }).join("\n");
    editor(id ? "Edit application" : "Add an application", appFields(cur), cur, function (out) {
      var before = id ? rec(id) : null;
      out.id = id || newId("a"); out.t = "app"; out.firm = firmFromName(out.firmName);
      out.seq = out.seqText ? out.seqText.split(",").map(function (s) { return s.trim(); }).filter(Boolean) : []; delete out.seqText;
      var ivs = [], bad = "";
      (out.interviewsText || "").split("\n").forEach(function (ln) { ln = ln.trim(); if (!ln) return; var m = /^(\d{4}-\d{2}-\d{2})\s*(.*)$/.exec(ln); if (!m) bad = ln; else ivs.push({ d: m[1], stage: m[2] }); });
      if (bad) return 'Interview dates: start each line with a date written as 2028-02-03. "' + bad + '" does not.';
      out.interviews = ivs; delete out.interviewsText;
      if (out.submitted && APP_STATUS.indexOf(out.status) < APP_STATUS.indexOf("Submitted")) return "You recorded a submission date, so the status should be Submitted or later.";
      if (out.status === "Submitted" && !out.submitted) out.submitted = today;
      out.hist = (before && before.hist || []).slice();
      if (!before || before.status !== out.status) out.hist.push({ s: out.status, d: today });
      put(out); if (!id) location.hash = "#applications/" + out.id;
    }, id ? function () { del(id); location.hash = "#applications"; } : null);
  }

  // ---------------------------------------------------------------- Outcomes (analytics)
  function inPeriod(d) {
    if (!d) return false; var p = VIEW.period;
    if (p === "all") return true;
    if (p === "month") return monthKey(d) === today.slice(0, 7);
    if (p === "3m") return d >= addDays(today, -91) && d <= today;
    if (p === "custom") return (!VIEW.from || d >= VIEW.from) && (!VIEW.to || d <= VIEW.to);
    return true;
  }
  function viewOutcomes() {
    var firmOk = function (f, name) { return !VIEW.firm || f === VIEW.firm || (name || "").toLowerCase() === firmName(VIEW.firm).toLowerCase(); };
    var regOk = function (l) { return !VIEW.region || region(l) === VIEW.region; };
    var deskOk = function (d) { return !VIEW.desk || (d || "").toLowerCase().indexOf(VIEW.desk.toLowerCase()) >= 0; };
    var cs = contacts().filter(function (p) { return !p.personal && firmOk(p.firm, p.firmName) && regOk(p.loc) && deskOk(p.desk); }), cid = cs.map(function (p) { return p.id; });
    var cv = convs().filter(function (c) { return cid.indexOf(c.contact) >= 0; });
    var as = apps().filter(function (a) { return firmOk(a.firm, a.firmName) && regOk(a.loc) && deskOk(a.desk); });
    var identified = cs.filter(function (p) { return inPeriod(p.identified); }).length;
    var sent = cs.filter(function (p) { return inPeriod(p.contacted); }), replied = sent.filter(function (p) { return p.replied; });
    var sched = cv.filter(function (c) { return c.status !== "Cancelled" && inPeriod(c.date); }), done = cv.filter(function (c) { return held(c) && inPeriod(c.date); });
    var firstHeld = {}; cv.filter(held).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (c) { if (!firstHeld[c.contact]) firstHeld[c.contact] = c.id; });
    var repeat = done.filter(function (c) { return firstHeld[c.contact] !== c.id; }).length;
    var intros = cv.filter(function (c) { return held(c) && inPeriod(c.date) && c.debrief && c.debrief.intro === "Yes"; }).length;
    var sub = as.filter(function (a) { return inPeriod(a.submitted); });
    var reached = function (a) { return INTERVIEW_STAGES[a.status] || (a.hist || []).some(function (x) { return INTERVIEW_STAGES[x.s]; }) || (a.interviews || []).length > 0; };
    var iv = sub.filter(reached), off = sub.filter(function (a) { return a.status === "Offer" || (a.hist || []).some(function (x) { return x.s === "Offer"; }); }), offIv = iv.filter(function (a) { return off.indexOf(a) >= 0; });
    function rate(n, d) { return d === 0 ? '<span class="fine">No observations</span>' : d < 5 ? n + " of " + d + ' <span class="fine">(too few for a percentage)</span>' : Math.round(100 * n / d) + "% <span class=\"fine\">(" + n + " of " + d + ")</span>"; }
    var regions = ["United States", "Singapore", "Hong Kong", "London", "Indonesia", "Other", "Unknown"];
    var h = '<div class="rc-sub"><a href="#applications">Applications</a><a href="#applications/outcomes" aria-current="page">Outcomes</a></div><section class="card"><h2>Outcomes</h2>';
    h += '<form class="rc-filter" aria-label="Filter outcomes">' + sel("a-period", "Period", [["all", "All time"], ["month", "This month"], ["3m", "Last 3 months"], ["custom", "Custom range"]], VIEW.period) +
      (VIEW.period === "custom" ? '<div class="fld"><label for="a-from">From</label><input id="a-from" type="date" value="' + esc(VIEW.from) + '"></div><div class="fld"><label for="a-to">To</label><input id="a-to" type="date" value="' + esc(VIEW.to) + '"></div>' : "") +
      sel("a-firm", "Firm", [["", "All firms"]].concat(R.firms.map(function (f) { return [f.id, f.name]; })), VIEW.firm) + sel("a-region", "Geography", [["", "All"]].concat(regions.map(function (r) { return [r, r]; })), VIEW.region) +
      '<div class="fld"><label for="a-desk">Desk contains</label><input id="a-desk" type="search" value="' + esc(VIEW.desk) + '"></div></form>';
    h += '<div class="tw"><table><thead><tr><th>Measure</th><th class="n">Value</th><th>Definition</th></tr></thead><tbody>' + [
      ["Unique contacts", identified, "People you identified in the period, counted once each. Personal connections are left out."],
      ["Outreach sent", sent.length, "People whose first outreach went out in the period."],
      ["Replies so far", replied.length, "Of those, people who have replied so far. A message sent last week may still be answered."],
      ["Reply rate so far", rate(replied.length, sent.length), "Replies so far ÷ outreach sent in the period. Recent messages lower it until they have had time to be answered."],
      ["Conversations scheduled", sched.length, "Conversations dated in the period that were not cancelled, held or not."],
      ["Conversations completed", done.length, "Conversations dated in the period that you marked held."],
      ["Repeat conversations", repeat, "Completed conversations with someone you had already spoken with."],
      ["Introductions received", intros, "Completed conversations where the debrief says an introduction was offered."],
      ["Applications submitted", sub.length, "Applications with a submission date in the period."],
      ["Interviews received", iv.length, "Of those, applications that reached a first round or later, or have an interview date."],
      ["Offers received", off.length, "Of those, applications that reached an offer."],
      ["Application to interview", rate(iv.length, sub.length), "Interviews received ÷ applications submitted, same applications."],
      ["Interview to offer", rate(offIv.length, iv.length), "Offers ÷ applications that reached an interview."]
    ].map(function (r) { return "<tr><td>" + esc(r[0]) + '</td><td class="n">' + r[1] + "</td><td>" + esc(r[2]) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    return h + '<p class="fine">Counts of what happened, nothing more: no scores and no probabilities.</p></section>';
  }

  // ---------------------------------------------------------------- Interview intelligence
  function viewInterviews(sub) {
    var h = '<div class="rc-sub"><a href="#interviews"' + (!sub ? ' aria-current="page"' : "") + '>Preparation</a><a href="#interviews/log"' + (sub === "log" ? ' aria-current="page"' : "") + '>Interview log</a><a href="#interviews/stories"' + (sub === "stories" ? ' aria-current="page"' : "") + ">Story bank</a></div>";
    if (sub === "log" || sub === "stories" || (sub && rec(sub))) { if (needUnlock()) return lockBar() + h + lockedCard(sub === "stories" ? "your story bank" : "your interview log"); }
    if (sub === "stories") return lockBar() + h + viewStories();
    if (sub === "log") return lockBar() + h + viewLog();
    if (sub && rec(sub) && rec(sub).t === "int") return lockBar() + h + viewInterview(rec(sub));
    var flagged = {}; if (PS.data) records("int").forEach(function (i) { (i.revisit || []).forEach(function (k) { flagged[k] = (flagged[k] || 0) + 1; }); });
    h += '<section class="card" id="behavioral"><h2>Preparation by category</h2><p class="fine">Each category points to the material already on this site. A topic you marked to revisit after an interview is flagged here.' + (PS.data ? "" : " Unlock to see which topics your interviews flagged.") + "</p>";
    h += '<div class="tw"><table><thead><tr><th>Category</th><th>What it covers</th><th>Where to practise</th><th>Flagged</th></tr></thead><tbody>' + R.prep.map(function (p) {
      var ls = (p.links || []).map(function (l) { return link(l[1], l[0]); });
      if (p.know) ls.push(link("know.html#" + p.know, "Know cold"));
      (p.study || []).forEach(function (s) { ls.push(link("study.html?chapter=" + s, "Study: " + s.replace(/-/g, " "))); });
      var n = flagged[p.id] || 0;
      return '<tr id="prep-' + p.id + '"><td><b>' + esc(p.t) + "</b></td><td>" + esc(p.what) + "</td><td>" + ls.join(" · ") + "</td><td>" + (n ? plural(n, "interview") + ' · <button type="button" class="link" data-act="relearn" data-t="' + esc(p.t) + '">Copy for the relearn list</button>' : "") + "</td></tr>";
    }).join("") + '</tbody></table></div><p class="fine">The relearn list lives in the <a href="log.html#relearn">Log</a>. To add a topic, paste the copied line into chat. Mock interviews and their evaluation happen in chat, not here.</p></section>';
    h += '<section class="card"><h2>Rules that apply</h2><ul><li>Record only what an employer allows. Never copy assessment questions or anything you were asked to keep confidential.</li><li>Bridgewater: no AI or outside help in interviews or assessments unless explicitly permitted; the writing sample must be your own.</li></ul></section>';
    return h;
  }
  function viewLog() {
    var list = records("int").sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return '<section class="card"><div class="head"><h2>Interview log</h2><p class="sub">' + plural(list.length, "interview") + '</p></div><div class="tw"><table><thead><tr><th>Date</th><th>Firm</th><th>Stage and format</th><th>Topics to revisit</th></tr></thead><tbody>' + (list.length ? list.map(function (i) {
      return '<tr><td>' + esc(fmt(i.date)) + '</td><td><a href="#interviews/' + i.id + '"><b>' + esc(i.firmName || "") + "</b></a><span class=\"fine\">" + esc([i.div, i.desk].filter(Boolean).join(" · ")) + "</span></td><td>" + esc([i.stage, i.format].filter(Boolean).join(", ")) + "</td><td>" + (i.revisit || []).map(function (k) { return PREP[k] ? '<a href="#interviews">' + esc(PREP[k].t) + "</a>" : ""; }).join(", ") + "</td></tr>";
    }).join("") : '<tr><td colspan="4">No interviews logged yet.</td></tr>') + '</tbody></table></div><div class="row"><button type="button" class="btn pri" data-act="new-int">Log an interview</button></div></section>';
  }
  function viewInterview(i) {
    var st = (i.stories || []).map(function (id) { var s = rec(id); return s ? esc(s.title) : ""; }).filter(Boolean).join(", ");
    return '<p class="crumb"><a href="#interviews/log">Interview log</a></p><article class="card rc-detail"><header><h2>' + esc(i.firmName || "") + '</h2><p class="sub">' + esc([i.div, i.desk, i.stage, i.format].filter(Boolean).join(" · ")) + " · " + esc(fmt(i.date)) + (i.dur ? " · " + esc(i.dur) + " minutes" : "") + "</p></header>" +
      dl([["Topics covered", esc(i.topics || "")], ["Questions recorded", esc(i.questions || "")], ["Your reasoning", esc(i.reasoning || "")], ["Mistakes", esc(i.mistakes || "")], ["Feedback", esc(i.feedback || "")], ["What you would improve", esc(i.improve || "")],
        ["Technical topics to revisit", (i.revisit || []).map(function (k) { return PREP[k] ? '<a href="#interviews">' + esc(PREP[k].t) + "</a>" : ""; }).join(", ")], ["Stories used", st], ["Follow-up preparation", esc(i.followup || "")]]) +
      '<div class="row"><button type="button" class="btn" data-act="edit-int" data-id="' + i.id + '">Edit</button></div></article>';
  }
  function viewStories() {
    var list = records("story").sort(function (a, b) { return String(a.title).localeCompare(String(b.title)); });
    var used = {}; records("int").forEach(function (i) { (i.stories || []).forEach(function (s) { used[s] = (used[s] || 0) + 1; }); });
    return '<section class="card"><div class="head"><h2>Story bank</h2><p class="sub">Situation, actions, result, lesson</p></div>' + (list.length ? '<ul class="rc-stories">' + list.map(function (s) {
      return '<li><div class="ch"><b>' + esc(s.title) + "</b> " + (s.theme ? tag(s.theme) : "") + (used[s.id] ? ' <span class="fine">used in ' + plural(used[s.id], "interview") + "</span>" : "") + ' <button type="button" class="link" data-act="edit-story" data-id="' + s.id + '">Edit</button></div>' + dl([["Situation", esc(s.s || "")], ["Actions", esc(s.a || "")], ["Result", esc(s.r || "")], ["Lesson", esc(s.l || "")]]) + "</li>";
    }).join("") + "</ul>" : emptyRow("No stories yet. Aim for one per theme: " + (R.stories || []).join(", ") + ".")) + '<div class="row"><button type="button" class="btn pri" data-act="new-story">Add a story</button></div></section>';
  }

  // ---------------------------------------------------------------- one click handler for the whole view
  function wire(root, r) {
    var F = function (id, key, re) { var el = $("#" + id, root); if (!el) return; el.addEventListener(el.tagName === "INPUT" && el.type === "search" ? "input" : "change", function () { VIEW[key] = el.value; if (re !== false) { var pos = el.selectionStart; pageRender(true); var n = $("#" + id); if (n) { n.focus(); try { if (pos != null) n.setSelectionRange(pos, pos); } catch (e) { /* not a text field */ } } } }); };
    F("o-q", "q"); F("o-type", "type"); F("o-status", "status"); F("o-summer", "summer"); F("o-prio", "prio"); F("o-sort", "sort"); F("n-q", "q"); F("n-stage", "stage");
    F("a-period", "period"); F("a-from", "from"); F("a-to", "to"); F("a-firm", "firm"); F("a-region", "region"); F("a-desk", "desk");
    $$(".rc-filter", root).forEach(function (f) { f.addEventListener("submit", function (e) { e.preventDefault(); }); });
    root.onclick = function (e) {
      var b = e.target.closest("[data-act]"); if (!b) return;
      var a = b.dataset.act, id = b.dataset.id;
      if (a === "lock") return lock();
      if (!PS.data && a !== "relearn") return;
      if (a === "new-opp") return editCustomOpp(null);
      if (a === "edit-custom") return editCustomOpp(id);
      if (a === "overlay") return editOverlay(id);
      if (a === "checked") { var cur = JSON.parse(JSON.stringify(rec("o:" + id) || { id: "o:" + id, t: "opp" })); cur.verified = today; cur.next = addDays(today, (OPPS[id] && OPPS[id].every) || 30); put(cur); return; }
      if (a === "new-contact") return editContact(null);
      if (a === "edit-contact") return editContact(id);
      if (a === "new-conv") { if (!contacts().length) { editContact(null); return; } return editConv(null, b.dataset.contact); }
      if (a === "edit-conv") return editConv(id);
      if (a === "firm-note") { var n = rec("f:" + id) || {}; return editor("Your notes: " + FIRMS[id].name, FNOTE_F, n, function (out) { out.id = "f:" + id; out.t = "fnote"; put(out); }); }
      if (a === "new-app") return editApp(null);
      if (a === "edit-app") return editApp(id);
      if (a === "advance") { var ap = JSON.parse(JSON.stringify(rec(id))), sq = seqOf(ap), i = sq.indexOf(ap.status); ap.status = sq[i + 1]; if (ap.status === "Submitted" && !ap.submitted) ap.submitted = today; ap.hist = (ap.hist || []).concat([{ s: ap.status, d: today }]); put(ap); return; }
      if (a === "new-int") return editor("Log an interview", interviewFields(), { date: today }, function (out) { out.id = newId("i"); out.t = "int"; put(out); location.hash = "#interviews/" + out.id; });
      if (a === "edit-int") return editor("Edit interview", interviewFields(), rec(id), function (out) { out.id = id; out.t = "int"; put(out); }, function () { del(id); location.hash = "#interviews/log"; });
      if (a === "new-story") return editor("Add a story", STORY_F, {}, function (out) { out.id = newId("s"); out.t = "story"; put(out); });
      if (a === "edit-story") return editor("Edit story", STORY_F, rec(id), function (out) { out.id = id; out.t = "story"; put(out); }, function () { del(id); });
      if (a === "new-lead") return editor("Add a lead", leadFields(), { route: b.dataset.route, status: "Researching" }, function (out) { out.id = newId("l"); out.t = "lead"; put(out); });
      if (a === "edit-lead") return editor("Edit lead", leadFields(), rec(id), function (out) { out.id = id; out.t = "lead"; put(out); }, function () { del(id); });
      if (a === "summer-decision") {
        var d = rec("summer") || {};
        return editor("Freshman summer 2027", [{ k: "route", l: "Chosen strategy", type: "select", opts: [["", "Not chosen yet"]].concat(R.summer.routes.map(function (x) { return [x.id, x.t]; })) }, { k: "on", l: "Chosen on", type: "date" },
          { k: "offer", l: "Offer", type: "select", opts: ["No offer yet", "Offer received", "Offer accepted"] }, { k: "offerNote", l: "Offer details", wide: 1 }], d, function (out) { if (out.route && !out.on) out.on = today; out.id = "summer"; out.t = "summer"; put(out); });
      }
      if (a === "relearn") {
        var txt = "Add to relearn: " + b.dataset.t + " (flagged in an interview)";
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { b.textContent = "Copied"; }, function () { b.textContent = txt; });
        else b.textContent = txt;
      }
    };
  }

  function page() {
    var nav = $("#rc-nav");
    if (nav) nav.innerHTML = SECTIONS.map(function (s) { return '<a href="#' + s[0] + '">' + esc(s[1]) + "</a>"; }).join("");
    window.addEventListener("hashchange", function () { pageRender(false); window.scrollTo(0, 0); });
    onChange(function () { pageRender(true); });
    pageRender(false);
    var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { NAVGEO = pill($("#rc-nav"), 'a[aria-current="page"]', null); pill($("#rc-view .rc-sub"), '[aria-current="page"]', null); }, 80); });
    boot();
  }

  // ================================================================== Today
  function chatWeekTarget(w) {
    var mk = today.slice(0, 7), held = PS.data ? heldInMonth(mk).filter(function (c) { return c.date < iso(ST.mondayOf(fromIso(today))); }).length : 0;
    var left = Math.max(0, w.chats[0] - held), end = iso(new Date(+today.slice(0, 4), +today.slice(5, 7), 0)), weeks = 0;
    for (var m = iso(ST.mondayOf(fromIso(today))); m <= end; m = addDays(m, 7)) if (!examWeek(m < today ? today : m)) weeks++;
    return weeks ? Math.floor(left / weeks) : left;
  }
  function weekTargets() {
    var mon = iso(ST.mondayOf(fromIso(today))), sun = addDays(mon, 6), exam = examWeek(today), w = windowAt(today);
    var st = ST.load("rk:" + mon, {});
    return { mon: mon, sun: sun, exam: exam, st: st, list: (NW.week || []).filter(function (t) { return !t.until || today <= t.until; }).map(function (t) {
      // The chat target spreads what is left of the month's minimum over the weeks left in it, counting each call by
      // its date: five across four weeks comes out 1, 1, 1, 2. A finals week can be zero, and a skipped week is never a debt.
      var base = t.id === "chat" && w && w.chats ? chatWeekTarget(w) : t.n;
      var n = exam ? (t.id === "chat" ? 0 : Math.max(1, Math.ceil(base / 2))) : base, got = null;
      if (PS.data && t.auto) {
        if (t.auto === "identified") got = contacts().filter(function (p) { return p.identified >= mon && p.identified <= sun; }).length;
        if (t.auto === "contacted") got = contacts().filter(function (p) { return p.contacted >= mon && p.contacted <= sun; }).length;
        if (t.auto === "held") got = convs().filter(function (c) { return counts(c) && c.date >= mon && c.date <= sun; }).length;
        if (t.auto === "followups") got = followUps().filter(function (f) { return f.d <= today; }).length === 0 ? 1 : 0;
      }
      return { t: t, n: n, got: got };
    }) };
  }
  function topAction(o) {
    if (o.overdue.length) return { t: "Overdue: " + o.overdue[0].t + (o.overdue[0].who ? " · " + o.overdue[0].who : ""), href: o.overdue[0].href };
    var dSoon = o.deadlines.filter(function (x) { return x.mine && daysBetween(today, x.d) <= 3; })[0];
    if (dSoon) return { t: dSoon.t + ", " + rel(dSoon.d), href: "recruiting.html" + dSoon.href };
    var c = o.convs.filter(function (x) { return x.date === today; })[0];
    if (c) return { t: "Conversation today with " + ((rec(c.contact) || {}).name || "a contact") + ": reread their notes first", href: "recruiting.html#networking/" + c.contact };
    if (o.dueToday.length) return { t: o.dueToday[0].t + (o.dueToday[0].who ? " · " + o.dueToday[0].who : ""), href: o.dueToday[0].href };
    var v = o.verify[0]; if (v) return { t: "Check " + v.o.name + (v.estPassed ? ": its estimated date has passed" : ""), href: "recruiting.html#opportunities/" + v.o.id };
    if (o.prep) return { t: o.prep.t, href: o.prep.u || "recruiting.html" };
    var wt = o.week && o.week.list.filter(function (x) { return !(x.got != null ? x.got >= x.n : o.week.st[x.t.id]); })[0];
    if (wt) return { t: wt.t.t + (wt.n > 1 ? " (" + wt.n + " this week)" : ""), href: "recruiting.html#networking" };
    return null;
  }
  var TODAY_GROWN = false;
  function todayCard() {
    var dash = $(".dash"); if (!dash) return;
    var sec = $("#rc-today");
    if (!sec) { sec = document.createElement("section"); sec.className = "card s12 rc-today"; sec.id = "rc-today"; sec.setAttribute("aria-labelledby", "h-rc"); var rh = $("#h-reason", dash), at = rh && rh.closest("section"); dash.insertBefore(sec, at || null); }
    var w = windowAt(today), start = outreachStart(), before = start && today < start;
    var pub = publicSteps(), overdue = [], dueToday = [];
    pub.forEach(function (x) {
      var who = x.pub.firm + (x.pub.role ? " " + x.pub.role.toLowerCase() : " contact");
      if (x.due < today) overdue.push({ t: x.step.t, who: who, href: "log.html#network", d: x.due });
      else if (x.d <= today) dueToday.push({ t: x.step.t + " (by " + fmtShort(x.due) + ")", who: who, href: "log.html#network", d: x.due });
    });
    if (PS.data) followUps().forEach(function (f) { var item = { t: f.t, who: f.p.name, href: "recruiting.html#networking/" + (f.p.id || ""), d: f.d }; if (f.d < today) overdue.push(item); else if (f.d === today) dueToday.push(item); });
    var upcoming = PS.data ? convs().filter(function (c) { return c.status === "Scheduled" && c.date >= today && c.date <= addDays(today, 7); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }) : [];
    var dls = deadlines(14), verify = toVerify(), actApps = PS.data ? appsNeedingAction() : [];
    var prepTasks = w && !w.outreach ? (w.tasks || []) : [], prepNext = null;
    prepTasks.forEach(function (t) { if (!prepNext && !ST.isDone("rp", { id: w.id + ":" + t.id, t: w.id + ":" + t.id })) prepNext = t; });
    var week = !before && w && w.outreach ? weekTargets() : null;
    var top = topAction({ overdue: overdue, dueToday: dueToday, deadlines: dls, convs: upcoming, verify: verify, prep: prepNext, week: week });
    var mk = today.slice(0, 7), mt = monthTarget(mk), nHeld = PS.data ? heldInMonth(mk).length : null;
    var last = windows()[windows().length - 1], first = windows()[0];
    var where = w ? esc(w.name) + ", " + esc(range(w.d, w.e)) : last && today > last.e ? "The 2027 networking plan is complete; recruiting season" : first ? "Networking plan starts " + esc(fmt(first.d)) : "";
    var h = '<div class="head"><h2 id="h-rc">Recruiting</h2><p class="sub">' + where + ' · <a href="recruiting.html">Open Recruiting</a></p></div>';
    h += top ? '<a class="rc-top" href="' + esc(top.href) + '"><span class="fine">Most important today</span><b>' + esc(top.t) + "</b></a>" : '<p class="rc-top none">Nothing pressing today.</p>';
    h += '<div class="rc-today-grid">';
    if (prepTasks.length) h += '<div><h3>' + (before ? "Before outreach starts on " + esc(fmtShort(start)) : "This stretch") + '</h3><ul class="checks plain" id="rc-prep"></ul>' + (w.who ? '<p class="fine">' + esc(w.who) + "</p>" : "") + "</div>";
    if (week) h += "<div><h3>This week" + (week.exam ? ' <span class="tag est sm">Exam week: half load</span>' : "") + '</h3><ul class="checks plain" id="rc-week"></ul></div>';
    var blocks = [];
    // overdue first, then what falls due now; nothing here is sent for you
    blocks.push(["Follow-ups", overdue.map(function (x) { return '<li><a href="' + esc(x.href) + '">' + esc(x.t) + "</a><span class=\"when late\">" + esc(x.who || "") + " · overdue, was due " + esc(fmtShort(x.d)) + "</span></li>"; })
      .concat(dueToday.map(function (x) { return '<li><a href="' + esc(x.href) + '">' + esc(x.t) + "</a><span class=\"when\">" + esc(x.who || "") + " · due now</span></li>"; })), PS.data ? "None due." : "None due in the published log. Unlock Recruiting for the rest."]);
    if (PS.data) blocks.push(["Upcoming conversations", upcoming.map(function (c) { return '<li><a href="recruiting.html#networking/' + c.contact + '">' + esc((rec(c.contact) || {}).name || "Contact") + "</a><span class=\"when\">" + esc(fmtShort(c.date)) + ", " + rel(c.date) + "</span></li>"; }), "None in the next week."]);
    blocks.push(["Deadlines in the next two weeks", dls.map(function (x) { return '<li><a href="recruiting.html' + esc(x.href) + '">' + esc(x.t) + "</a><span class=\"when\">" + esc(fmtShort(x.d)) + ", " + rel(x.d) + "</span></li>"; }), "None."]);
    blocks.push(["Programs to verify", verify.slice(0, 4).map(function (v) { return '<li><a href="recruiting.html#opportunities/' + esc(v.o.id) + '">' + esc(v.o.name) + "</a><span class=\"when\">" + (v.estPassed ? "estimated date passed" : (v.next < today ? "check overdue since " : "check due ") + esc(fmtShort(v.next))) + "</span></li>"; }).concat(verify.length > 4 ? ['<li><a href="recruiting.html#opportunities/monitoring">' + (verify.length - 4) + " more</a></li>"] : []), "None due."]);
    if (mt) blocks.push(["Coffee chats this month", PS.data ? ['<li class="rc-meter"><span>' + nHeld + " completed · target " + mt.lo + " to " + mt.hi + "</span>" + ST.pctBar(Math.min(nHeld, mt.hi), mt.hi, "aqua", nHeld + " completed, target " + mt.lo + " to " + mt.hi) + "</li>"] : ['<li><span class="when">Target ' + mt.lo + " to " + mt.hi + ". Unlock Recruiting to count.</span></li>"], ""]);
    if (PS.data) blocks.push(["Applications waiting on you", actApps.map(function (a) { return '<li><a href="recruiting.html#applications/' + a.id + '">' + esc(firmName(a.firm, a.firmName) + ", " + (a.role || "")) + "</a><span class=\"when\">" + esc(a.next || "Next step") + "</span></li>"; }), "None."]);
    h += blocks.map(function (b) { return '<div><h3>' + esc(b[0]) + "</h3>" + (b[1].length ? '<ul class="rc-mini">' + b[1].join("") + "</ul>" : '<p class="fine">' + esc(b[2]) + "</p>"); }).join("</div>") + "</div>";
    h += "</div>" + (PS.data ? "" : '<p class="fine">Contacts, conversations and applications are encrypted. <a href="recruiting.html#networking">Unlock in Recruiting</a> and tick "Keep unlocked on this device" to see them here.</p>');
    sec.innerHTML = h;
    if (!TODAY_GROWN && $(".bar i", sec)) { TODAY_GROWN = true; growBars(sec); }
    var ul = $("#rc-prep", sec);
    if (ul) prepTasks.forEach(function (t) {
      var item = { id: w.id + ":" + t.id, t: w.id + ":" + t.id };
      ul.appendChild(ST.checkRow(esc(t.t), ST.isDone("rp", item), function (v) { ST.setDone("rp", item, v); }, t.u ? '<a class="go" href="' + esc(t.u) + '">Open</a>' : ""));
    });
    var wl = $("#rc-week", sec);
    if (wl && week) week.list.forEach(function (x) {
      if (x.got != null) {
        var li = document.createElement("li"); li.className = x.n > 0 && x.got >= x.n ? "is-done" : "";
        li.innerHTML = '<span class="t">' + esc(x.t.t) + '</span><span class="logged' + (x.got >= x.n ? "" : " part") + '">' + (x.t.auto === "followups" ? (x.got ? "All clear" : "Some open") : x.n === 0 ? (x.got ? x.got + " done, optional" : "Optional this week") : x.got + " of " + x.n) + "</span>";
        if (x.t.id === "chat") { var mt = monthTarget(today.slice(0, 7)); if (mt) li.innerHTML += '<span class="fine">' + heldInMonth(today.slice(0, 7)).length + " of " + mt.lo + " to " + mt.hi + " this month</span>"; }
        wl.appendChild(li);
      } else {
        wl.appendChild(ST.checkRow(esc(x.t.t) + (x.n === 0 ? " (optional this week)" : x.n > 1 ? " (" + x.n + ")" : ""), !!week.st[x.t.id], function (v) { week.st[x.t.id] = v; ST.save("rk:" + week.mon, week.st); }));
      }
    });
  }
  function startToday() { todayCard(); onChange(todayCard); boot(); }

  // ================================================================== Plan and Log hooks
  function plan(progEl, chatEl) {
    if (progEl) {
      var vs = R.opps.map(oppView), next = vs.filter(function (v) { return v.next && !/Closed/.test(v.status); }).sort(function (a, b) { return a.next < b.next ? -1 : 1; }).slice(0, 8);
      progEl.innerHTML = '<p>The full list, with sources, eligibility and what is confirmed or estimated, is in <a href="recruiting.html#opportunities">Recruiting</a>. ' + plural(R.opps.length, "program") + " tracked; " + plural(toVerify().length, "needs", "need") + " a check now.</p>" +
        '<div class="tw">' + ST.table(["Program", "Opens", "Status", "Next check"], next.map(function (v) { return ['<a href="recruiting.html#opportunities/' + v.o.id + '">' + esc(v.o.name) + "</a>", esc(shortText(v.o.opens.t)) + " " + kindTag(v.o.opens.kind), statusTag(v.status), esc(fmt(v.next))]; })) + "</div>";
    }
    if (chatEl) chatEl.innerHTML = '<div class="tw">' + ST.table(["When", "Who", "Target"], windows().map(function (x) {
      return [esc(range(x.d, x.e)), esc(x.who), esc(x.chats ? x.chats[0] + " to " + x.chats[1] + " completed coffee chats a month" + (x.bw ? "; about " + x.bw[0] + " to " + x.bw[1] + " Bridgewater conversations by " + fmt(x.e) + ", inside the monthly targets" : "") : x.outreach ? "Outreach; no chat target" : "No cold outreach")];
    })) + '</div><p class="fine">29 to 36 completed conversations from February to August. Planning targets, not grades; progress is counted in <a href="recruiting.html#networking">Recruiting</a> from the conversations you record.</p>';
  }
  function logWindows(ul, heldEl) {
    if (!ul) return;
    function draw() {
      ul.innerHTML = windows().filter(function (w) { return w.outreach; }).map(function (w) {
        var tgt = w.chats ? w.chats[0] + " to " + w.chats[1] + " a month" : "No target";
        var n = PS.data ? convs().filter(function (c) { return counts(c) && c.date >= w.d && c.date <= w.e; }).length : null;
        var months = w.chats ? Math.round(daysBetween(w.d, w.e) / 30.4) : 0, hi = w.chats ? w.chats[1] * months : 0;
        return '<li><span class="when">' + esc(range(w.d, w.e)) + '</span><span class="whom">' + esc(w.who) + "</span>" + (n != null && hi ? ST.pctBar(Math.min(n, hi), hi, "aqua", n + " completed, " + tgt) : '<span class="fine">' + esc(tgt) + "</span>") + '<span class="v">' + (n != null ? n : "") + "</span></li>";
      }).join("");
      var cw = windows().filter(function (x) { return x.chats; }), p0 = cw.length ? cw[0].d : "2027-02-01", p1 = cw.length ? cw[cw.length - 1].e : "2027-08-31";
      if (heldEl) heldEl.textContent = PS.data ? convs().filter(function (c) { return counts(c) && c.date >= p0 && c.date <= p1; }).length + " completed between " + fmt(p0) + " and " + fmt(p1) + ", of 29 to 36 planned" : "29 to 36 planned for February to August; counts are in Recruiting";
    }
    draw(); onChange(draw); boot();
  }

  window.ST_RECRUIT = {
    events: events,
    plan: plan,
    logWindows: logWindows,
    start: function (pg) { if (pg === "recruiting") page(); if (pg === "today") startToday(); },
    // for tests and for AGENTS.md readers: pure helpers with no access to records
    _t: { merge: merge, catalogStatus: catalogStatus, windowAt: windowAt, monthTarget: monthTarget, examWeek: examWeek, region: region }
  };
})();

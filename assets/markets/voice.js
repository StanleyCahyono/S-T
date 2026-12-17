(function () {
  "use strict";
  const M = window.Markets;
  const people = {
    analyst: ["Analyst", "Desk basics", "You are a first-year rates analyst. Ask for the arithmetic, the sign and one plain-English explanation. Clear up the quoting convention before adding complexity."],
    associate: ["Associate", "Hedge the trade", "You are an associate on an FX desk. Test the candidate's ability to translate a client's exposure into a hedge, then stress the hedge and its assumptions."],
    vp: ["VP", "Manage the risk", "You are a vice president running a rates book. Probe exposures, liquidity, risk limits and what the candidate would actually do first. Request units for every number."],
    md: ["MD", "Client judgment", "You are a managing director covering institutional clients. Demand a short recommendation with a concrete downside, then push on the trade-off and whose interests it serves."],
    floor: ["Trading Floor", "Live order flow", "Simulate a busy trading floor. Voice the client, salesperson and risk manager in turn. Introduce each speaker. Track fills, inventory and quote changes consistently. Never assume an order executed without confirmation."],
    macro: ["Bridgewater-style", "Macro debate · Unofficial", "Run an unofficial Bridgewater-style macro debate. Do not impersonate the firm or claim insider knowledge. Ask for a causal model, what is already priced, a competing explanation, measurable evidence and a reason to change the view. Reward honest updating."]
  };
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const choose = (list, previous) => pick(list.filter(x => x !== previous));
  const question = (topic, text, spoken = text) => ({topic, text, spoken});
  const quote = ticks => Math.floor(ticks / 32) + "-" + String(ticks % 32).padStart(2, "0");
  const sayQuote = ticks => quote(ticks).replace("-", " dash ").replace(/dash 0(\d)$/, "dash zero $1");

  // Only question data exists here. The external interviewer works out each answer.
  function bondRound(previous) {
    const old = previous || {};
    const n = {
      annual: choose([2, 3, 5, 7, 8, 12, 15, 20, 25, 40, 60], old.annual),
      decimal: choose([96, 97, 98, 99, 100, 101, 102, 103], old.decimal),
      position: choose([1, 2, 3, 4, 6, 8, 10, 12], old.position),
      loan: choose([9, 18, 27, 36, 45, 54, 72, 90, 108], old.loan),
      client: choose([1, 2, 3, 4, 5, 8, 10, 16], old.client),
      rate: choose([2, 3, 4, 5, 6, 7, 8, 9], old.rate),
      face: choose([1, 2, 3, 4, 5, 6, 8, 12], old.face)
    };
    const bps = pick([2, 3, 4, 5, 7, 8, 10, 12, 15, 18, 25]);
    const price = 32 * n.decimal + pick([2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30]);
    const boundary = 32 * pick([98, 99, 100, 101, 102, 103]);
    const higher = boundary + pick([0, 1, 2, 3, 4]);
    const lower = boundary - pick([1, 2, 3, 4, 5]);
    const start = Math.random() < .5 ? lower : boundary + pick([6, 7, 8, 9, 10, 11]);
    const [from, to] = Math.random() < .5 ? [start, higher] : [higher, start];
    const side = pick(["long", "short"]);
    const coupon = pick([1, 1.5, 2, 2.25, 2.5, 3, 3.5, 4, 4.25, 4.5, 5, 5.25, 5.5, 6]);
    const bid = 32 * pick([97, 98, 99, 100, 101]) + pick([1, 5, 13, 16, 20, 23, 27, 30, 31]);
    const ask = bid + pick([1, 2, 3, 4]);
    const client = pick(["buys", "sells"]);
    const newRate = (n.rate * (1 + pick([-.25, -.2, -.15, -.1, -.05, .05, .1, .15, .2, .25]))).toFixed(2);
    const [fraction, words] = pick([["1/8", "one eighth"], ["3/8", "three eighths"], ["5/8", "five eighths"], ["7/8", "seven eighths"], ["1/4", "one quarter"], ["3/4", "three quarters"], ["3/16", "three sixteenths"], ["5/16", "five sixteenths"]]);
    const decimal = p => `A Treasury is quoted at ${p}. What is its price in decimal points?`;
    const move = (a, b) => `You are ${side} ${n.position} million dollars face value. The Treasury moves from ${a} to ${b}. What is your dollar gain or loss?`;
    const market = (a, b) => `The dealer quotes ${a} bid, ${b} offered. A client ${client} ${n.client} million dollars face value. Which price do they get, and what is the full spread in dollars for that size?`;
    const ticks = part => `A bond moves up ${part} of a point. How many ticks is that, and how many dollars on ${n.face} million dollars face value?`;
    return {numbers: n, items: [
      question("Annual value", `How many dollars a year are ${bps} basis points on ${n.annual} million dollars?`),
      question("Treasury price", decimal(quote(price)), decimal(sayQuote(price))),
      question("Position P&L", move(quote(from), quote(to)), move(sayQuote(from), sayQuote(to))),
      question("Overnight funding", `What is one day's interest on a loan of ${n.loan} million dollars at ${coupon}% per year, using a 360-day year?`),
      question("Two-way market", market(quote(bid), quote(ask)), market(sayQuote(bid), sayQuote(ask))),
      question("Rate change", `A rate moves from ${n.rate}% to ${newRate}%. Give the signed change in basis points and the relative change in percent.`),
      question("Fraction of a point", ticks(fraction), ticks(words))
    ]};
  }

  function interview(id, lastSize) {
    const size = choose([2, 3, 4, 5, 6, 8, 10, 12], lastSize);
    const shock = pick([5, 8, 10, 12, 15, 20]);
    const amount = size + " million dollars";
    const dv = size * 1000;
    const q = question;
    // Oil and USD/IDR moves for the macro deck, tied to the size so each round changes. Directions vary:
    // the rupiah cost of a barrel can fall (−10/+11: −0.10%), stay flat (−20/+25: 0.00%) or rise (−10/+12: +0.80%).
    const pairs = [[-10, 11], [-20, 25], [-10, 12], [-8, 5], [10, -4], [-5, 8], [-15, 10], [6, 3]];
    const [oil, fx] = pairs[[2, 3, 4, 5, 6, 8, 10, 12].indexOf(size)] || pairs[0];
    const oilText = `Oil ${oil < 0 ? "falls" : "rises"} ${Math.abs(oil)}% in dollars`;
    const fxText = fx > 0 ? `the rupiah weakens, with USD/IDR up ${fx}%` : `the rupiah strengthens, with USD/IDR down ${Math.abs(fx)}%`;
    const decks = {
      analyst: [
        q("Opening bell", `A fund wants to sell ${amount} of Treasuries. Our price is 99-12 bid, 99-14 offered. Which price does it trade at?`, `A fund wants to sell ${amount} of Treasuries. Our price is 99 dash 12 bid, 99 dash 14 offered. Which price does it trade at?`),
        q("Inventory", "Assume we bought the bonds. What position does the desk now have and how would a rise in yields affect it?"),
        q("Mark to market", `Our bonds have a modified duration of five years and a market value of roughly ${amount}. Yields rise ${shock} basis points. Estimate our loss.`),
        q("Execution", "We sell the bonds to another dealer below our original bid. Why might that be a sensible decision?"),
        q("Recap", "Walk me through the difference between a quoted spread and the money our desk actually earns.")
      ],
      associate: [
        q("Client call", `An Indonesian importer owes ${amount} in three months and earns rupiah. Which currency move hurts the business?`),
        q("Quote direction", "The three-month dollar forward is 16,100 bid and 16,120 offered in rupiah per dollar. Which side does the importer use?"),
        q("Cash flows", `Assume the importer hedged the full ${amount} at 16,120. Spot at maturity is 16,500. What is the difference in rupiah compared with buying dollars at spot?`),
        q("Change in size", "Half the shipment is canceled after the full hedge is booked. Describe the residual exposure and one way to handle it."),
        q("Trade-off", "The next shipment is uncertain too. Explain the cost and benefit of using a currency option to the treasurer.")
      ],
      vp: [
        q("Risk check", `Your book loses ${M.fmt(dv, 0)} dollars for every basis point yields rise. The curve shifts up ${shock} basis points. Give me a first-order loss estimate.`),
        q("Risk limit", "The loss approaches your desk limit and liquidity is poor. What do you do in the first minute?"),
        q("Hedge ratio", `One long futures contract loses 50 dollars if yields rise one basis point. How many contracts and which direction would halve your original rate exposure of ${M.fmt(dv, 0)} dollars per basis point?`),
        q("Basis risk", "Your bonds are at the long end and the hedge is in five-year futures. Give a curve move that could still hurt you."),
        q("Escalation", "The hedge is partially filled and the limit is breached. What do you report to risk immediately?")
      ],
      md: [
        q("The mandate", `A treasurer needs to refinance ${amount} in six months. Before pitching a hedge, what is the most important question you would ask?`),
        q("The pitch", "Their priority is a predictable interest bill, but the refinancing date could slip. Give me a 30-second recommendation."),
        q("Objection", `The treasurer expects rates to fall ${shock} basis points. How does that change the decision?`),
        q("Client interests", "A more complex structure would earn the desk a larger fee. What evidence would justify recommending it?"),
        q("Close", "You have one sentence to explain the biggest residual risk to the chief financial officer. What do you say?")
      ],
      floor: [
        q("Sales", `A client wants a two-way price in ${amount} face of the ten-year. The street is 100-10 bid, 100-12 offered. You're flat. Make a market and state your size.`, `A client wants a two-way price in ${amount} face of the ten-year. The street is 100 dash 10 bid, 100 dash 12 offered. You're flat. Make a market and state your size.`),
        q("Sales", "The client lifts your offer for the full size. Confirm the trade and describe your position."),
        q("Risk", `The bonds just rallied four ticks. Using one thirty-second per tick, estimate the dollar impact on your ${amount} position since the fill.`),
        q("Trader", "Another client asks for a two-way price. How would you skew your quote to reduce your inventory risk?"),
        q("Operations", "The first trade appears twice on your screen. How do you confirm your true exposure before trading again?")
      ],
      macro: [
        q("Hypothesis", `${oilText} while ${fxText}. What happens to the rupiah cost of a barrel, exactly?`),
        q("Transmission", "Now suppose retail fuel prices are fixed for three months. Who might absorb the change, and when would consumers feel it?"),
        q("Challenge", "What caused the oil move in your explanation? What observation would distinguish weaker global demand from greater supply?"),
        q("Pricing", "Suppose the local yield curve already prices a rate cut. What would you need to believe about inflation and growth to disagree?"),
        q("Revision", "Name one observable result over the next month that would change your view. Explain why it would matter.")
      ]
    };
    return {size, items: decks[id]};
  }

  function instruction(role, math, items) {
    const header = `Run a fictional live voice interview for a student preparing for global markets. ${people[role][2]}
Use English. Begin with question one only. Ask one question at a time, wait for my spoken response, and keep turns short. Speak Treasury quotes as whole points, then “dash”, then both digits. Repeat the current question on request and pause if I say stop. All prices and scenarios are illustrative.`;
    const rules = math ? `Quiz me on bond desk mental math with no calculator. Use the seven questions below in order for round one. Work out each answer independently before marking me. Repeat back the number, units and direction you heard before marking it. If unclear, ask me to confirm first. If I am wrong, give one hint without revealing the answer, then wait for a retry. Keep score out of seven in this chat and track consecutive perfect rounds. I pass with 7 of 7 twice in a row. After each round, tell me my score and streak, then offer a new round.
Use fresh numbers every subsequent round. Always follow this order and these conventions.
1. Annual basis points on notional. One basis point on $1 million is $100 per year.
2. A Treasury quote in 32nds as a decimal. For example, 99-16 means 99.50.
3. Signed dollar gain or loss from a price move on a position. One tick is 1/32 of a point, or $312.50 on $1 million face. Sometimes cross a whole number, as in 100-02 down to 99-29.
4. One day's interest on an overnight loan, 360-day year. $36 million at 1% gives $1,000 per day.
5. Dealer bid and offer in 32nds. Ask which price a client buying or selling gets and the full dollar spread on that size.
6. A rate move in basis points and as a relative percent change from the initial rate.
7. A fraction of a point in ticks and in dollars for a size. One point is 32 ticks.
Keep these conventions to yourself. Do not read the examples or give clues before I answer.` :
      `Use the five prompts as the spine of one interview. Stay in character. Ask a focused follow-up if my reasoning is weak, incomplete or inconsistent. Give only the facts a speaker would know at that moment. Track my assumptions and any new details. If I change my mind, ask what changed. After the last answer, give a short debrief with one strong point, one exact error or gap, and an improved answer to the toughest question. Never invent something I said.`;
    return [header, rules, "Opening round", items.map((x, i) => (i + 1) + ". " + x.topic + " — " + x.text).join("\n")].join("\n\n");
  }

  M.register("voice", function (root, param) {
    let role = Object.hasOwn(people, param) ? param : "analyst";
    let math = param === "math", index = 0, round, previousMath, lastSize;
    let active = false, timer, rec, utterance, token = 0, disposed = false;
    const speech = window.speechSynthesis;
    const audio = !!(speech && window.SpeechSynthesisUtterance);
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const commands = !!(audio && window.isSecureContext && Recognition && Recognition.prototype && "processLocally" in Recognition.prototype);
    const $ = s => root.querySelector(s);
    const el = name => $("[data-v=" + name + "]");

    root.innerHTML = `
      <style>
        .vroom{min-width:0;--vy:clamp(14px,2.2vw,30px)}
        .vroom .v-config,.vroom .v-transport,.vroom .v-handoff,.vroom .v-tools{display:flex;align-items:center;flex-wrap:wrap;gap:10px}
        .vroom .v-config{justify-content:space-between;margin-bottom:14px}
        .vroom .v-config .tabs{margin:0}
        .vroom .v-config label,.vroom .v-transport label{display:flex;align-items:center;gap:8px;min-width:0}
        .vroom .v-desk{border-block:1px solid var(--line);display:grid;grid-template-columns:minmax(0,1fr) minmax(215px,22%);background:var(--panel)}
        .vroom .v-queue{padding:18px 0;border-left:1px solid var(--line);min-width:0}
        .vroom .v-queue h3{margin:0 16px 12px}
        .vroom .v-queue button{display:flex;align-items:center;gap:12px;width:100%;min-height:38px;text-align:left;color:var(--muted);font-size:13px;font-weight:400;border:none;border-radius:0;background:none;padding:8px 16px}
        .vroom .v-queue button:hover{color:var(--text)}
        .vroom .v-queue button[aria-current]{color:var(--accent);background:var(--soft);box-shadow:inset 2px 0 currentColor}
        .vroom .v-queue button:focus-visible{outline-offset:-2px}
        .vroom .v-call{display:flex;flex-direction:column;min-width:0;padding:var(--vy);min-height:315px}
        .vroom .v-caption{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
        .vroom .v-caption h2{font-size:15px;letter-spacing:0}
        .vroom .v-caption .mono{font-size:12px}
        .vroom .v-prompt{font-size:clamp(19px,1.9vw,26px);line-height:1.4;letter-spacing:-.012em;font-weight:400;max-width:54ch;padding:22px 0 28px;text-wrap:pretty}
        .vroom .v-transport{margin-top:auto;border-top:1px solid var(--line);padding-top:14px;gap:8px}
        .vroom .v-transport label{margin-left:auto}
        .vroom .v-transport [data-v=read]{min-width:108px}
        .vroom .v-foot{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-top:9px}
        .vroom .v-handoff{margin-top:20px;gap:14px}
        .vroom .v-handoff h3{font-size:15px;letter-spacing:0}
        .vroom .v-handoff a{color:var(--blue)}
        .vroom .v-help{margin-top:8px}
        .vroom .v-help [role=status]:empty{display:none}
        .vroom .v-help summary{color:var(--muted);margin-top:6px;width:fit-content}
        .vroom .v-help textarea{display:block;width:100%;margin-top:10px;resize:vertical;font:13px/1.5 var(--mono)}
        @media(max-width:880px){
          .vroom .v-desk{grid-template-columns:minmax(0,1fr)}
          .vroom .v-queue{border:0;border-bottom:1px solid var(--line);grid-row:1;padding:0}
          .vroom .v-queue h3,.vroom .v-queue button .v-topic{display:none}
          .vroom .v-queue [data-v=track]{display:flex}
          .vroom .v-queue button{min-width:0;justify-content:center;padding:0 4px;min-height:40px}
          .vroom .v-queue button[aria-current]{box-shadow:inset 0 -2px currentColor}
          .vroom .v-call{min-height:250px}
        }
        @media(max-width:620px){
          .vroom .v-config{gap:8px}
          .vroom .v-tools,.vroom .v-tools label{flex:1 1 auto;min-width:0}
          .vroom .v-tools{width:100%;justify-content:space-between}
          .vroom .v-tools label span{position:absolute;clip-path:inset(50%)}
          .vroom .v-tools select{width:100%}
          .vroom button,.vroom select{min-height:40px}
          .vroom .v-caption{gap:6px 12px}
          .vroom .v-prompt{padding:14px 0 20px}
          .vroom .v-transport{gap:8px}
          .vroom .v-transport label{flex-basis:100%;margin:0}
          .vroom .v-transport select{flex:1}
          .vroom .v-transport button{flex:1 1 auto;padding-inline:8px}
          .vroom .v-transport [data-v=read]{min-width:0}
          .vroom .v-handoff{gap:9px}
          .vroom .v-handoff h3{width:100%}
          .vroom .v-handoff a{font-size:13px;min-height:35px;display:flex;align-items:center}
        }
      </style>
      <div class="vroom">
        <div class="v-config">
          <div class="tabs" role="group" aria-label="Practice format">
            <button type="button" data-format="case">Desk interview</button>
            <button type="button" data-format="math">Bond mental math</button>
          </div>
          <div class="v-tools">
            <label><span class="muted">Interviewer</span>
              <select data-v="actor" aria-label="Interviewer">
                ${Object.entries(people).map(([id,p]) => `<option value="${id}" data-actor="${id}">${p[0]}${id === "macro" ? " (unofficial)" : ""}</option>`).join("")}
              </select>
            </label>
            <button type="button" data-v="new">New round</button>
          </div>
        </div>
        <div class="v-desk">
          <section class="v-call" aria-label="Current question">
            <div aria-live="polite" aria-atomic="true">
              <div class="v-caption">
                <span class="mono accent" data-v="cue"></span>
                <h2 data-v="focus"></h2>
                <span class="small muted" data-v="subject"></span>
              </div>
              <p class="v-prompt" data-v="text"></p>
            </div>
            <div class="v-transport">
              <button type="button" class="primary" data-v="read">Read aloud</button>
              <button type="button" data-v="prev">Previous</button>
              <button type="button" data-v="next">Next</button>
              <label><span class="muted">Advance</span>
                <select aria-label="Advance after reading aloud" data-v="pace">
                  <option value="manual">Manual</option>
                  <option value="20">After 20 seconds</option>
                  <option value="45">After 45 seconds</option>
                  <option value="90">After 90 seconds</option>
                  ${commands ? '<option value="mic">Voice commands (mic)</option>' : ""}
                </select>
              </label>
            </div>
            <div class="v-foot small muted">
              <p role="status" data-v="status"></p>
              <output aria-label="Seconds to next question" aria-live="off" class="mono accent" data-v="clock"></output>
            </div>
          </section>
          <aside class="v-queue" aria-label="Jump to question">
            <h3 class="kicker">Questions</h3>
            <div data-v="track"></div>
          </aside>
        </div>
        <section aria-label="Practice with an AI interviewer">
          <div class="v-handoff">
            <h3>Get voice feedback</h3>
            <select aria-label="AI interviewer" data-v="service"><option>ChatGPT</option><option>Claude</option></select>
            <button type="button" data-v="copy">Copy full round</button>
            <a data-v="open" target="_blank" rel="noopener noreferrer"></a>
          </div>
          <div class="v-help small muted">
            <p class="accent" data-v="copied" role="status"></p>
            <p data-v="instructions"></p>
            <details data-v="details"><summary>Review prompt</summary>
              <p>This page saves no answers. You choose what to paste into the other chat.</p>
              <textarea readonly rows="9" aria-label="Full interview prompt" data-v="prompt"></textarea>
            </details>
          </div>
        </section>
      </div>`;

    function provider() {
      const service = el("service").value;
      el("open").href = service === "Claude" ? "https://claude.ai/new" : "https://chatgpt.com/";
      el("open").textContent = "Open " + service + " ↗";
    }
    function stop(message) {
      ++token;
      active = false;
      clearTimeout(timer);
      el("clock").textContent = "";
      if (rec) {
        const old = rec;
        rec = null;
        old.onend = old.onresult = old.onerror = null;
        try { old.abort(); } catch (_) {}
      }
      if (utterance) {
        utterance.onend = utterance.onerror = null;
        utterance = null;
        speech.cancel();
      }
      el("read").textContent = "Read aloud";
      if (message) el("status").textContent = message;
    }
    function show() {
      const item = round.items[index], total = round.items.length;
      el("cue").textContent = `Q${index + 1} / ${total}`;
      el("focus").textContent = item.topic;
      el("subject").textContent = math ? "No calculator" : people[role][1];
      el("text").textContent = item.text;
      el("track").querySelectorAll("button").forEach((b,i) => {
        if (i === index) b.setAttribute("aria-current", "step");
        else b.removeAttribute("aria-current");
      });
      el("prev").disabled = index === 0;
      el("next").textContent = index === total - 1 ? "Restart" : "Next";
      el("status").textContent = !audio ? "Speech is unavailable. Read the question or copy the round into a voice chat." :
        el("pace").value === "mic" ? "Read aloud turns on the microphone after each question. Say next, repeat or stop. Commands stay on this device." :
        el("pace").value === "manual" ? "Answer aloud, then select Next. Your microphone stays off." :
        `Select Read aloud for ${el("pace").value} seconds per answer. Your microphone stays off.`;
    }
    function fresh() {
      stop();
      index = 0;
      round = math ? bondRound(previousMath) : interview(role, lastSize);
      if (math) previousMath = round.numbers;
      else lastSize = round.size;
      el("actor").value = role;
      root.querySelectorAll("[data-format]").forEach(b => {
        const on = b.dataset.format === (math ? "math" : "case");
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      el("track").innerHTML = round.items.map((item,i) => `<button type="button" data-step="${i}" aria-label="Question ${i+1}, ${item.topic}"><span class="mono">${String(i+1).padStart(2,"0")}</span><span class="v-topic">${item.topic}</span></button>`).join("");
      el("instructions").textContent = "Paste the prompt into a new chat and start voice mode. " + (math ?
        "The interviewer keeps score. Pass with two consecutive rounds of 7/7." :
        "The interviewer asks follow-ups and reviews your answers at the end.");
      el("prompt").value = instruction(role, math, round.items);
      el("copied").textContent = "";
      el("details").open = false;
      show();
    }
    function jump(i) {
      if (i < 0 || i >= round.items.length || i === index) return;
      const playing = active;
      stop();
      index = i;
      show();
      if (playing) play();
    }
    function next() {
      if (index === round.items.length - 1) return jump(0);
      jump(index + 1);
    }
    function listen(id) {
      if (id !== token) return;
      const fail = () => { if (id === token) stop("On-device English commands are unavailable. Choose a timed pace or use the buttons."); };
      try {
        const r = new Recognition();
        r.processLocally = true;
        if (r.processLocally !== true) return fail();
        rec = r;
        r.lang = "en-US";
        r.continuous = true;
        r.interimResults = false;
        r.onresult = event => {
          if (id !== token) return;
          const command = event.results[event.results.length - 1][0].transcript.trim().toLowerCase().replace(/[.!?,]+$/, "");
          if (command === "stop") stop("Voice stopped. Microphone off.");
          if (command === "repeat") play();
          if (command === "next" || command === "next question") {
            if (index === round.items.length - 1) stop("End of round. Microphone off.");
            else next();
          }
        };
        r.onerror = fail;
        r.onend = () => { if (id === token) stop("Listening ended. Select Read aloud to resume."); };
        r.start();
        el("status").textContent = "Microphone on · Say next, repeat or stop as a separate sentence.";
        timer = setTimeout(() => { if (id === token) stop("Microphone off after two minutes. Press Read aloud to resume."); }, 120000);
      } catch (_) { fail(); }
    }
    function play() {
      stop();
      if (!audio || disposed) return;
      const id = token, pace = el("pace").value;
      const fail = () => { if (id === token) stop("Speech could not start. Read the prompt or use a voice chat."); };
      try {
        const u = new SpeechSynthesisUtterance(round.items[index].spoken);
        const local = speech.getVoices().find(v => v.localService && /^en\b/i.test(v.lang));
        if (local) u.voice = local;
        u.lang = local ? local.lang : "en-US";
        u.rate = math ? .9 : 1;
        u.onend = () => {
          if (id !== token) return;
          utterance = null;
          if (pace === "mic") return listen(id);
          if (pace === "manual" || index === round.items.length - 1) {
            stop(index === round.items.length - 1 ? "Last question. Restart to repeat or select New round for fresh numbers." : "Your turn. Press Read aloud to repeat.");
          } else {
            el("status").textContent = "Answer aloud. Stop voice to pause the timer.";
            const end = Date.now() + Number(pace) * 1000;
            function count() {
              if (id !== token) return;
              const left = end - Date.now();
              if (left <= 0) return next();
              el("clock").textContent = Math.ceil(left / 1000) + "s";
              timer = setTimeout(count, Math.min(1000, left));
            }
            count();
          }
        };
        u.onerror = fail;
        utterance = u;
        active = true;
        el("read").textContent = "Stop voice";
        el("status").textContent = "Reading the question aloud…";
        speech.speak(u);
      } catch (_) { fail(); }
    }
    el("actor").addEventListener("change", () => {
      role = el("actor").value;
      fresh();
    });
    el("prev").addEventListener("click", () => jump(index - 1));
    el("track").addEventListener("click", event => {
      const button = event.target.closest("button[data-step]");
      if (button) jump(Number(button.dataset.step));
    });
    root.querySelectorAll("[data-format]").forEach(b => b.addEventListener("click", () => {
      const mode = b.dataset.format === "math";
      if (mode !== math) { math = mode; fresh(); }
    }));
    el("read").disabled = el("pace").disabled = !audio;
    el("read").addEventListener("click", () => active ? stop("Voice stopped. Microphone off.") : play());
    el("pace").addEventListener("change", () => { stop(); show(); });
    el("next").addEventListener("click", next);
    el("new").addEventListener("click", fresh);
    el("service").addEventListener("change", provider);
    el("copy").addEventListener("click", async () => {
      const text = el("prompt").value;
      if (active) stop("Voice stopped. Microphone off.");
      try {
        await navigator.clipboard.writeText(text);
        if (!disposed && text === el("prompt").value) el("copied").textContent = "Copied. Paste it into a new chat.";
      } catch (_) {
        if (disposed || text !== el("prompt").value) return;
        el("details").open = true;
        el("prompt").focus();
        el("prompt").select();
        el("copied").textContent = "Use your device’s Copy command on the selected text.";
      }
    });
    function away() { if (active) stop("Voice paused. Select Read aloud to resume."); }
    function visibility() { if (document.hidden) away(); }
    el("open").addEventListener("click", away);
    window.addEventListener("pagehide", away);
    document.addEventListener("visibilitychange", visibility);
    provider();
    fresh();
    return () => {
      disposed = true;
      stop();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", away);
    };
  });
})();

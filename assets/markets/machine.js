(function () {
  "use strict";
  const M = window.Markets;
  const horizon = 12;
  const inputs = [
    ["rate", "Policy rate", -3, 4, 0.25, "pp", 2],
    ["spend", "Public spending", -4, 4, 0.25, "% GDP", 2],
    ["tax", "Tax receipts", -4, 4, 0.25, "% GDP", 2],
    ["credit", "Credit growth", -12, 12, 0.5, "pp", 1],
    ["money", "Broad money growth", -12, 12, 0.5, "pp", 1],
    ["product", "Productivity growth", -3, 3, 0.25, "pp", 2],
    ["trade", "Import barriers", 0, 25, 1, "pp", 0],
    ["energy", "Energy prices", -40, 80, 5, "%", 0]
  ];
  const neutral = Object.fromEntries(inputs.map(([key]) => [key, 0]));
  const cases = {
    rate: ["Rate hike", {rate: 2}],
    fiscal: ["Fiscal push", {spend: 2, tax: -1}],
    credit: ["Credit crunch", {credit: -10, money: -3, rate: -1}],
    energy: ["Oil shock", {energy: 40}],
    trade: ["Trade barriers", {trade: 15, product: -0.5}],
    boom: ["Productivity boom", {product: 2, credit: 3}],
    money: ["Money surge", {money: 10}]
  };
  // Each column changes exactly one channel. All magnitudes are teaching assumptions.
  const lenses = {
    base: ["Central case", 1, 1, 1, 1,
      "Credit adjusts gradually. Some new money stays idle, and higher import costs reach buyers over four quarters."],
    fiscal: ["High fiscal multiplier", 1.7, 1, 1, 1,
      "Assume families spend more of each extra dollar and firms have idle capacity. Spending and tax changes have 70% more impact on demand."],
    lending: ["Bank lending channel", 1, 1.8, 1, 1,
      "Assume borrowers have few alternatives to bank financing. Credit changes have 80% more impact on demand, including when policy rates move."],
    velocity: ["Faster money circulation", 1, 1, 2.5, 1,
      "Assume households spend more of an increase in money balances. The demand response to money growth rises to 2.5 times the central case."],
    margins: ["Firms absorb costs", 1, 1, 1, 0.5,
      "Assume firms protect market share by absorbing half the usual cost change. The direct price response halves. When input costs rise, profit margins are squeezed; when they fall, firms pass on only half the saving and margins widen."]
  };
  const metrics = {
    rate: ["Policy rate", "%", "Nominal", "The policy adjustment uses last quarter's inflation and output gap. The rate shock itself expires in Q5."],
    credit: ["Credit growth gap", "", "pp vs trend", "Borrowing reflects the direct shock, real rates and the previous quarter's output gap."],
    gap: ["Output gap", "%", "Of capacity", "The output gap measures demand relative to capacity. The component table splits the change into six channels."],
    yield7: ["7Y yield", "%", "Annual", "The yield responds to policy rates, inflation, the current output gap and prior debt."],
    growth: ["Real GDP growth", "%", "Year over year", "Real output combines productive capacity with the gap between demand and capacity."],
    inflation: ["Inflation", "%", "Year over year", "Import and energy costs feed through first. The output gap affects underlying inflation a quarter later."],
    jobs: ["Employment", "%", "Of labor force", "With a fixed labor force, hiring responds gradually to the output gap. This share equals 100% minus the unemployment rate."],
    debt: ["Public debt", "%", "Of nominal GDP", "The debt ratio reflects primary borrowing, the interest bill on existing debt and the growth of nominal GDP."],
    stocks: ["Equity prices", "", "Index, Q0 = 100", "This illustrative equity index weighs output and productivity gains against higher discount rates, financing stress and input costs."],
    bonds: ["Bond prices", "", "Index, Q0 = 100", "The index reprices a seven-year zero-coupon bond at each quarter’s yield. Maturity stays fixed, so the index excludes carry and roll-down."]
  };
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const quarterly = annual => (1 + annual / 100) ** 0.25;
  const signed = (n, digits = 2) => Math.abs(n) < 0.5 * 10 ** -digits ? M.fmt(0, digits) : M.signed(n, digits);
  const delta = (key, value) => signed(value) + (metrics[key][1] || key === 'credit' ? " pp" : " pts");
  const show = (key, v) => M.fmt(v, 2) + (key === 'credit' ? ' pp' : metrics[key][1]);
  const terms = ["Prior gap", "Fiscal policy", "Real rates", "Bank credit", "Money", "Energy & trade"];

  function simulate(x, lens, feedback) {
    const [, fiscal, bank, velocity, pass] = lenses[lens];
    const rows = [{
      potential: 100, real: 100, price: 100, growth: 2, inflation: 2, jobs: 96,
      debt: 80, stocks: 100, bonds: 100, yield7: 4.04, coupon: 4.04, rate: 3.5,
      adjust: 0, restraint: 0, gap: 0, core: 2, credit: 0, deficit: 0, costs: 0,
      pieces: terms.map(() => 0)
    }];
    for (let t = 1; t <= horizon; t++) {
      const p = rows[t - 1];
      const on = t <= 4 ? 1 : 0;
      const weight = [0.40, 0.30, 0.20, 0.10][t - 1] || 0;
      const shock = 0.04 * x.energy + 0.075 * x.trade;
      const costs = 4 * weight * shock * pass;
      // The policy reaction sees last quarter's data. Cap the actual rate at 0–12%.
      const response = 1.5 * (p.inflation - 2) + 0.5 * p.gap;
      const adjust = feedback ? 0.7 * p.adjust + 0.3 * response : 0;
      const rate = clamp(3.5 + on * x.rate + adjust, 0, 12);
      const realSpread = rate - 3.5 - 0.5 * (p.core - 2);
      const restraint = 0.55 * p.restraint + 0.45 * realSpread;
      const credit = 0.55 * p.credit + 0.45 * (on * x.credit - 0.85 * realSpread + 0.35 * p.gap);
      const pieces = [
        0.72 * p.gap,
        fiscal * on * (0.24 * x.spend - 0.14 * x.tax),
        -0.18 * p.restraint,
        0.076 * bank * p.credit,
        0.038 * velocity * on * x.money,
        -0.11 * shock * on
      ];
      const gap = pieces.reduce((sum, n) => sum + n, 0);
      const potential = p.potential * quarterly(2 + on * x.product - 4 * weight * 0.018 * x.trade);
      const real = potential * (1 + gap / 100);
      const core = 2 + 0.68 * (p.core - 2) + 0.16 * p.gap - 0.11 * x.product * on + 0.07 * p.costs;
      const price = p.price * quarterly(core + costs);
      const prior = rows[t - 4] || {real: 100 * 1.02 ** ((t - 4) / 4), price: 100 * 1.02 ** ((t - 4) / 4)};
      const growth = 100 * (real / prior.real - 1);
      const inflation = 100 * (price / prior.price - 1);
      const jobs = clamp(96 + 0.6 * (p.jobs - 96) + 0.16 * gap, 0, 100);
      const yield7 = 4.04 + 0.40 * (rate - 3.5) + 0.24 * (inflation - 2) + 0.11 * gap + 0.015 * (p.debt - 80);
      const coupon = p.coupon + 0.08 * (yield7 - p.coupon);
      const deficit = on * (x.spend - x.tax) - 0.28 * gap;
      const debt = p.debt * quarterly(coupon) * (p.real * p.price) / (real * price) + deficit / 4;
      const bonds = 100 * (1.0404 / (1 + yield7 / 100)) ** 7;
      const capacityGain = 100 * Math.log(potential / (100 * 1.02 ** (t / 4)));
      const stocks = 100 * Math.exp((1.5 * gap + capacityGain - 4 * (yield7 - 4.04)
        + 0.35 * credit - (1.4 - pass) * shock * on) / 100);
      rows.push({potential, real, price, growth, inflation, jobs, debt, stocks, bonds,
        yield7, coupon, rate, adjust, restraint, gap, core, credit, deficit, costs, pieces});
    }
    return rows;
  }

  M.register("machine", function (root, param) {
    let preset = Object.hasOwn(cases, param) ? param : "rate";
    let x = {...neutral, ...cases[preset][1]};
    let lens = "base", metric = "growth", q = 4;
    const query = selector => root.querySelector(selector);
    const buttons = (items, attr) => Object.entries(items).map(([id, [name]]) =>
      `<button type="button" data-${attr}="${id}">${name}</button>`).join("");
    const pick = (attr, target) => root.querySelectorAll("[data-" + attr + "]").forEach(el => {
      const yes = el.getAttribute("data-" + attr) === target;
      el.classList.toggle("active", yes);
      el.setAttribute("aria-pressed", String(yes));
    });

    const order = ["growth", "inflation", "jobs", "debt", "stocks", "bonds", "rate", "credit", "gap", "yield7"];
    const short = ["GDP growth", "Inflation", "Employment", "Debt / GDP", "Equities", "7Y bond", "Policy rate", "Credit gap", "Output gap", "7Y yield"];
    const indicators = inputs.map(([id, label, min, max, step, unit], i) => `
      ${i === 6 ? '<div class="kicker em-line">Permanent price changes</div>' : ''}
      <div class="em-input">
        <label for="em-${id}">${label}</label>
        <input id="em-${id}" data-em-control="${id}" type="range" min="${min}" max="${max}" step="${step}">
        <input type="number" data-em-edit="${id}" min="${min}" max="${max}" step="${step}" id="em-val-${id}" aria-label="${label} change in ${unit}">
        <small>${unit}</small>
      </div>`).join("");
    root.innerHTML = `
      <style>
        .em-board,.em-lower {display:grid;gap:10px;grid-template-columns:minmax(0,1fr) minmax(348px,32%);align-items:stretch}
        .em-page {display:grid;gap:10px;grid-template-columns:minmax(0,1fr);font-size:13px}
        .em-page .panel {padding:12px 14px;border-radius:0}
        .em-page .between {gap:6px 12px}
        .em-pad {display:grid;gap:9px;min-width:0;grid-template-columns:minmax(0,1fr);align-content:start}
        .em-page .tabs {flex-wrap:wrap}
        .em-page button {border-radius:0}
        .em-page select {font-size:13px;padding:4px 8px;border-radius:0}
        .em-monitor {display:none}
        .em-strip {display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:0;border-block:1px solid var(--line)}
        .em-strip button {font-size:12px;display:grid;align-items:center;justify-content:stretch;text-align:left;gap:2px;padding:7px 6px;white-space:normal;background:none;border:0;border-right:1px solid var(--line);min-width:0}
        .em-strip button:last-child {border:0}
        .em-strip button:hover,.em-strip button.active {background:var(--tint);color:var(--accent);box-shadow:inset 0 -2px var(--accent)}
        .em-strip strong {font:600 clamp(14px,1.3vw,19px) var(--mono);letter-spacing:-.035em}
        .em-strip small {font:11px var(--mono)}
        .em-page .em-input {display:grid;grid-template-columns:118px 1fr 53px 38px;align-items:center;gap:6px;padding:3px 0}
        .em-input label,.em-input small {font-size:12px;font-weight:400}
        .em-input small {font-size:11px}
        .em-input input[type=number] {font:12px var(--mono);width:100%;padding:4px;border-radius:0;appearance:textfield;text-align:right}
        .em-input input[type=number]::-webkit-inner-spin-button,.em-input input[type=number]::-webkit-outer-spin-button {appearance:none}
        .em-input input[type=range],.em-time input {margin:0;min-width:0;width:100%;height:16px;cursor:pointer;accent-color:var(--accent)}
        .em-page .em-line {border-top:1px solid var(--line);margin:6px 0;padding-top:6px}
        .em-time {display:grid;grid-template-columns:auto auto minmax(0,1fr) auto;gap:10px;align-items:center}
        .em-time button {height:24px;width:28px;padding:0}
        .em-key {display:flex;flex-wrap:wrap;gap:5px 15px;font:11px var(--mono);color:var(--muted)}
        .em-key span {display:flex;align-items:center;gap:5px}
        .em-key span:before {content:"";width:17px;border-top:2px solid var(--accent)}
        .em-key span+span:before {border-top:2px dashed var(--blue)}
        .em-key span+span+span:before {border-top:1px dotted var(--muted)}
        .em-plot {width:100%;display:block;cursor:crosshair;touch-action:pan-y;overflow:visible}
        .em-plot text {font-family:var(--mono);font-size:11px;fill:var(--muted)}
        .em-contrib {display:grid;gap:7px}
        .em-part {display:grid;grid-template-columns:86px 1fr 70px;align-items:center;gap:6px;font-size:12px}
        .em-part span:last-child {text-align:right}
        .em-bar {position:relative;height:8px;background:var(--soft)}
        .em-bar:before {content:"";position:absolute;top:-3px;left:50%;height:14px;border-left:1px solid var(--muted)}
        .em-bar i {position:absolute;height:100%}
        .em-method summary {cursor:pointer;font-weight:600}
        .em-method[open] summary {margin-bottom:15px}
        .em-detail {line-height:1.46;font-size:12px}
        .em-table .em-tr {display:grid;grid-template-columns:minmax(102px,1.35fr) repeat(7,minmax(0,1fr));padding:4px 0;gap:2px;width:100%;align-items:center;text-align:right;font:12px var(--mono);border:0;border-bottom:1px solid var(--line);background:none}
        .em-table .em-tr span:first-child {text-align:left;font-family:Arial,sans-serif}
        .em-table button.em-tr:hover,.em-table button.em-tr.active {background:var(--tint);color:var(--accent)}
        .em-table button.em-tr span:nth-child(6) {color:var(--accent)}
        .em-table button.em-tr span:nth-child(7) {color:var(--blue)}
        .em-page .em-note {color:var(--muted);font-size:12px;line-height:1.45}
        .em-page .em-tag {font:12px var(--mono);color:var(--accent)}
        @media(max-width:1120px){
          .em-strip {grid-template-columns:repeat(3,minmax(0,1fr))}
          .em-strip button:nth-child(3) {border-right:0}
          .em-table .em-tr span:nth-child(3),.em-table .em-tr span:nth-child(4) {display:none}
          .em-table .em-tr {grid-template-columns:1.3fr repeat(5,minmax(0,1fr))}
        }
        @media(max-width:900px){
          .em-board,.em-lower {grid-template-columns:minmax(0,1fr)}
          .em-monitor {display:flex;align-items:center;gap:5px 10px;flex-wrap:wrap;position:sticky;top:0;z-index:2;background:var(--soft);padding:5px;font-size:12px}
          .em-monitor button {padding:3px 8px;margin-left:auto;background:var(--panel)}
          .em-input input[type=range] {height:23px}
        }
        @media(max-width:560px){
          .em-page .panel {padding:10px}
          .em-page .em-input {grid-template-columns:94px 1fr 48px 34px;gap:4px}
          .em-table .em-tr span:nth-child(2),.em-table .em-tr span:nth-child(5) {display:none}
          .em-table .em-tr {grid-template-columns:1.3fr repeat(3,minmax(0,1fr));font-size:11px;padding:6px 0}
          .em-strip button {padding:6px 3px;font-size:11px}
          .em-input input[type=number] {padding:4px 2px}
        }
      </style>
      <div class="em-page">
        <div class="between">
          <div class="tabs" role="group" aria-label="Economic scenarios">${buttons(cases, "em-case")}</div>
          <button type="button" id="em-reset" class="plain">Reset to baseline</button>
        </div>
        <div class="em-board">
          <section class="panel em-pad">
            <div class="between"><span class="kicker" id="em-date"></span><span class="em-note">Change vs baseline in pp or index points</span></div>
            <div class="em-strip" role="group" aria-label="Chart series">
              ${order.slice(0,6).map((id, i) =>
                `<button type="button" data-em-metric="${id}"><span>${short[i]}</span><strong></strong><small></small></button>`).join("")}
            </div>
            <div class="between"><h3 id="em-series"></h3><span id="em-delta" class="em-tag"></span></div>
            <div class="em-key"><span id="em-with"></span><span id="em-without"></span><span id="em-base"></span></div>
            <div id="em-graph"></div>
            <div class="em-time">
              <b class="mono" id="em-time"></b>
              <button type="button" id="em-back" aria-label="Previous quarter">&#8592;</button>
              <input aria-label="Quarter of simulation" id="em-quarter" type="range" min="0" max="12" value="4" step="1">
              <button type="button" id="em-next" aria-label="Next quarter">&#8594;</button>
            </div>
            <div class="em-detail" id="em-caption" aria-live="polite"></div>
          </section>
          <section class="panel em-pad">
            <div class="between"><h3>Shock inputs</h3><span id="em-state" class="em-tag"></span></div>
            <div class="em-monitor"><span id="em-quick"></span><button type="button" id="em-return">View chart</button></div>
            <div class="em-inputs"><div class="kicker">Q1–Q4 changes from baseline</div>${indicators}</div>
            <div class="em-note">The rate shock adds to 3.50%. Both paths include the shocks. Only the solid line includes the central bank’s response.</div>
            <div class="em-line between"><label for="em-lens">Assumption</label><select id="em-lens">${Object.entries(lenses).map(([k,[title]])=>`<option value="${k}">${title}</option>`).join("")}</select></div>
            <div id="em-lens-copy" class="em-note"></div>
            <div id="em-compare" class="em-detail"></div>
          </section>
        </div>
        <div class="em-lower">
          <section class="panel em-pad">
            <div class="between"><h3>Transmission by quarter</h3><span class="em-note">Select a row to chart it</span></div>
            <div class="em-table">
              <div class="em-tr muted"><span>Indicator</span><span>Q1</span><span>Q4</span><span>Q8</span><span>Q12</span><span id="em-at"></span><span>Fixed¹</span><span>Diff.</span></div>
              ${order.map((k,i)=>`<button class="em-tr" type="button" data-em-metric="${k}"><span>${short[i]}</span>${"<span></span>".repeat(7)}</button>`).join("")}
            </div>
            <p class="em-note">¹ Fixed rule excludes automatic rate changes. Diff. measures the policy effect at the selected quarter in percentage points or index points.</p>
          </section>
          <section class="panel em-pad">
            <div class="between"><h3>Output gap attribution</h3><span id="em-gap" class="em-tag"></span></div>
            <div class="em-contrib" id="em-bars"></div>
            <div id="em-reaction" class="em-detail em-line"></div>
            <p class="em-note">Positive values lift output above capacity. The bars add up to the <em>level</em> of this quarter’s output gap, including the 72% carried over from last quarter, not to its change. The change from last quarter is −0.28 × last quarter’s gap plus this quarter’s other contributions. Bars share one scale across all quarters.</p>
          </section>
        </div>
        <details class="panel em-method">
          <summary>Model assumptions, limits and sources</summary>
          <div class="stack small em-detail">
            <p><b>Fictional net energy importer.</b> These coefficients illustrate economic mechanisms. They have no statistical calibration. The displays provide neither forecasts nor investment advice. Every path starts with 2% annual real growth, 2% inflation, 4% unemployment and public debt of 80% of GDP.</p>
            <p><b>Timing.</b> The first six inputs change annual rates or annual budget flows for one year. A 1% of GDP spending increase therefore adds 0.25% of GDP in borrowing per quarter before other effects. Energy prices and import barriers move once, with 40%, 30%, 20% and 10% of the direct price effect distributed over the first four quarters. Growth and inflation use four-quarter changes in output and prices, so one-time shocks eventually drop out of the comparison.</p>
            <p><b>Policy.</b> The bank smooths its response by keeping 70% of the previous adjustment. The remaining 30% reflects 1.5 times last quarter’s inflation gap plus half the output gap. The nominal rate stays between 0% and 12%. The dashed line removes this response and keeps every slider shock. The two paths coincide whenever the bank has no reason to react.</p>
            <p><b>Demand.</b> Each quarter retains 72% of the prior output gap. In the central case, add 0.24 × spending, subtract 0.14 × tax increases, subtract 0.18 × lagged real-rate pressure, then add 0.076 × lagged credit growth deviation and 0.038 × extra money growth. Subtract 0.11 × the cost shock for the first year. Borrowing responds to real rates and prior demand. Credit and money are separate experiments here despite their overlap in banking systems.</p>
            <p><b>Supply and labor.</b> Productivity changes potential growth directly. Each extra point of import barriers reduces the level of potential output by roughly 0.018% over a year. The cost shock equals 0.04 × the energy change plus 0.075 × the import barrier change. The model allows some costs to persist through underlying inflation. The employment share moves 40% toward 96% plus 0.4 times the new gap each quarter.</p>
            <p><b>Debt and prices.</b> Debt grows at a blended coupon, falls relative to GDP as nominal output grows, and rises with the primary deficit. Eight percent of the coupon resets to the new yield each quarter. Yields combine the policy rate, inflation, demand and prior debt. Bond prices use a constant seven-year maturity. Equity prices use a simple sensitivity to activity, yields, lending and costs. Neither index includes investment income.</p>
            <p><b>Why results differ.</b> Fiscal multipliers, lending conditions, money velocity and firms’ pricing power all vary. Alternative assumptions illustrate sensitivity to those choices. Exchange rates, foreign policy responses, defaults, changes in labor participation and expectations about future policy could all change the result.</p>
            <div class="row">
              <span class="kicker">Further reading</span>
              <a href="https://www.ecb.europa.eu/mopo/intro/transmission/html/index.en.html" target="_blank" rel="noopener noreferrer">ECB · Transmission</a>
              <a href="https://www.imf.org/en/publications/fandd/issues/series/back-to-basics/fiscal-policy" target="_blank" rel="noopener noreferrer">IMF · Fiscal policy</a>
              <a href="https://www.federalreserve.gov/monetarypolicy/principles-for-the-conduct-of-monetary-policy.htm" target="_blank" rel="noopener noreferrer">Fed · Policy rules</a>
              <a href="https://www.federalreserve.gov/econres/ifdp/trade-costs-and-inflation-dynamics.htm" target="_blank" rel="noopener noreferrer">Fed · Trade costs</a>
              <a href="https://www.stlouisfed.org/on-the-economy/2026/nov/does-money-supply-growth-predict-us-inflation" target="_blank" rel="noopener noreferrer">St. Louis Fed · Money velocity</a>
            </div>
          </div>
        </details>
      </div>`;
    let active, fixed, central, plot;
    const graph = query("#em-graph");
    const point = (x, y) => x.toFixed(1) + "," + y.toFixed(1);
    function draw() {
      const width = Math.max(225, graph.clientWidth || 560), height = width < 400 ? 190 : 245;
      const left = metrics[metric][1] ? 56 : 51, right = width - 15, floor = height - 27;
      const all = [...active, ...fixed].map(r => r[metric]);
      const base = active[0][metric];
      const min = Math.min(...all), max = Math.max(...all), pad = Math.max(0.1, (max - min) * 0.14);
      const X = t => left + (right - left) * t / horizon;
      const Y = n => floor - (n - min + pad) / (max - min + 2 * pad) * (floor - 10);
      const path = rows => rows.map((r, i) => (i ? "L" : "M") + point(X(i), Y(r[metric]))).join(" ");
      const ticks = [0, 1, 2, 3, 4].map(i => min - pad + (max - min + 2 * pad) * i / 4);
      const tickStep = width < 390 ? 3 : width < 520 ? 2 : 1;
      graph.innerHTML = `<svg class="em-plot" viewBox="0 0 ${width} ${height}" role="img" aria-label="${metrics[metric][0]} with and without a policy reaction over twelve quarters">
        <rect x="${left}" y="10" width="${X(4) - left}" height="${floor - 10}" fill="var(--accent)" opacity=".04"/>
        ${ticks.map(v => `<path d="M${left} ${Y(v)}H${right}" stroke="var(--line)" fill="none"/><text x="${left - 7}" y="${Y(v) + 4}" text-anchor="end">${M.fmt(v, max - min < 0.5 ? 2 : 1)}${metrics[metric][1]}</text>`).join("")}
        ${active.map((r, i) => i % tickStep ? "" : `<text x="${X(i)}" y="${height - 5}" text-anchor="middle">Q${i}</text>`).join("")}
        <path d="M${left} ${Y(base)}H${right}" stroke="var(--muted)" stroke-dasharray="2 4"/>
        <path d="${path(active)}" stroke="var(--accent)" stroke-width="2.7" stroke-linejoin="round" fill="none"/>
        <path d="${path(fixed)}" stroke="var(--blue)" stroke-width="1.9" stroke-dasharray="5 5" stroke-linejoin="round" fill="none"/>
        <path d="M${X(q)} 8V${floor}" stroke="var(--muted)" opacity=".7"/>
        <circle cx="${X(q)}" cy="${Y(fixed[q][metric])}" r="3.3" fill="var(--panel)" stroke="var(--blue)" stroke-width="1.8"/>
        <circle cx="${X(q)}" cy="${Y(active[q][metric])}" r="4" fill="var(--accent)" stroke="var(--panel)" stroke-width="1.6"/>
      </svg>`;
      plot = {width, left, right};
    }

    function display() {
      const r = active[q], f = fixed[q], c = central[q];
      const current = r[metric], base = active[0][metric], name = metrics[metric][0];
      query("#em-date").textContent = "Illustrative economy / Q" + q;
      query("#em-time").textContent = "Q" + q;
      query("#em-at").textContent = "At Q" + q;
      query("#em-quarter").value = q;
      query("#em-quarter").setAttribute("aria-valuetext", "Quarter " + q);
      query("#em-back").disabled = q === 0;
      query("#em-next").disabled = q === horizon;
      root.querySelectorAll(".em-strip [data-em-metric]").forEach(button => {
        const k = button.dataset.emMetric;
        button.querySelector("strong").textContent = show(k, r[k]);
        button.querySelector("small").textContent = delta(k, r[k] - active[0][k]);
      });
      root.querySelectorAll(".em-table [data-em-metric]").forEach(button => {
        const k = button.dataset.emMetric;
        const cells = button.querySelectorAll("span");
        [active[1],active[4],active[8],active[12],r,f].forEach((row,i) => cells[i+1].textContent = show(k,row[k]));
        cells[7].textContent = signed(r[k] - f[k]);
      });
      query("#em-series").textContent = name + " / " + metrics[metric][2].toLowerCase().replace("q0","Q0");
      query("#em-quick").innerHTML = `Q${q} · ${name} <b class="accent mono">${show(metric, current)}</b>`;
      query("#em-delta").textContent = delta(metric, current - f[metric]) + " policy effect";
      query("#em-with").textContent = "Response " + show(metric,current);
      query("#em-without").textContent = "No response " + show(metric,f[metric]);
      query("#em-base").textContent = "Baseline " + show(metric,base);
      const peak = active.reduce((best,row,i)=> Math.abs(row[metric]-base) > Math.abs(active[best][metric]-base) ? i : best, 0);
      query("#em-caption").innerHTML = (Math.abs(active[peak][metric]-base)>0.005 ? `<b>Largest move in Q${peak} (${delta(metric,active[peak][metric]-base)}).</b> ` : "") + metrics[metric][3];
      draw();
      const prior = active[Math.max(0,q-1)], next = active[q+1];
      const rates = r.pieces[2] + r.pieces[3];
      query("#em-reaction").innerHTML = !q ? "All paths start at equilibrium. The first shock arrives in Q1." :
        `<b>Q${q-1} to Q${q}.</b> The prior policy rate was ${M.fmt(prior.rate)}%. Real rates and credit together contributed ${signed(rates)} pp to this quarter’s output gap.<br><br>` +
        (next ? `<b>Q${q} to Q${q+1}.</b> Inflation is ${signed(r.inflation-2)} pp from target. Together with the output gap and the previous adjustment, this puts next quarter’s policy rate at ${M.fmt(next.rate)}%, ${signed(next.rate-fixed[q+1].rate)} pp from the path without feedback.` : `The final policy rate is ${M.fmt(r.rate)}%, with a seven-year yield of ${M.fmt(r.yield7)}%.`);
      query("#em-gap").textContent = "Q" + q + " · " + signed(r.gap) + "%";
      const scale = Math.max(0.05, ...active.flatMap(row => row.pieces.map(Math.abs)));
      query("#em-bars").innerHTML = r.pieces.map((value, i) => `
        <div class="em-part"><span>${terms[i]}</span>
          <span class="em-bar"><i style="${value < 0 ? "right" : "left"}:50%;width:${Math.abs(value) * 50 / scale}%;background:var(--${value < 0 ? "down" : "up"})"></i></span>
          <span class="mono">${signed(value)} pp</span></div>`).join("");
      query("#em-lens-copy").textContent = lenses[lens][5];
      query("#em-compare").textContent = lens === "base" ? "" :
        `Q${q} · ${name} ${delta(metric, current - c[metric])} vs central case (${show(metric, c[metric])}).`;
    }
    function update() {
      pick("em-case", preset);
      query("#em-lens").value = lens;
      pick("em-metric", metric);
      query("#em-state").textContent = preset ? cases[preset][0] : Object.values(x).some(Boolean) ? "Custom" : "Baseline";
      inputs.forEach(([key, , , , , unit, d]) => {
        const control = query("#em-" + key);
        const value = signed(x[key], d) + (unit === "pp" ? " " : "") + unit;
        control.value = x[key];
        control.setAttribute("aria-valuetext", value);
        const edit = query("#em-val-" + key);
        if (edit !== edit.ownerDocument.activeElement) edit.value = x[key].toFixed(d);
        edit.style.color = x[key] ? "var(--accent)" : "var(--muted)";
      });
      active = simulate(x, lens, true);
      fixed = simulate(x, lens, false);
      central = lens === "base" ? active : simulate(x, "base", true);
      display();
    }
    function setQuarter(value) {
      const next = clamp(Math.round(value), 0, horizon);
      if (next === q) return;
      q = next;
      display();
    }
    const board = query(".em-board").parentElement;
    board.addEventListener("change", e => {
      const key = e.target.dataset.emEdit;
      if (key) {
        const slider = query("#em-" + key);
        slider.value = e.target.value || 0;
        x[key] = Number(slider.value);
        e.target.value = x[key];
        preset = "";
        update();
      }
    });
    board.addEventListener("input", e => {
      if (e.target.id === "em-lens") {
        lens = e.target.value;
        return update();
      }
      if (e.target.dataset.emEdit && e.target.value && e.target.validity.valid) {
        x[e.target.dataset.emEdit] = Number(e.target.value);
        preset = "";
        return update();
      }
      const key = e.target.dataset.emControl;
      if (key) {
        x[key] = Number(e.target.value);
        preset = "";
        update();
      } else if (e.target.id === "em-quarter") setQuarter(Number(e.target.value));
    });
    board.addEventListener("click", e => {
      const button = e.target.closest("button");
      if (!button) return;
      const data = button.dataset;
      if (data.emCase || button.id === "em-reset") {
        preset = data.emCase || "";
        x = {...neutral, ...(cases[preset]?.[1] || {})};
        if (!preset) { lens = "base"; metric = "growth"; }
        q = 4;
      } else if (data.emMetric) metric = data.emMetric;

      else if (button.id === "em-return") {
        query("#em-quarter").focus({preventScroll:true});
        return graph.scrollIntoView({block:"center"});
      }
      else if (button.id === "em-back") return setQuarter(q - 1);
      else if (button.id === "em-next") return setQuarter(q + 1);
      else return;
      update();
    });
    function move(e) {
      const rect = graph.getBoundingClientRect();
      if (!rect.width) return;
      const px = (e.clientX - rect.left) / rect.width * plot.width;
      setQuarter((px - plot.left) * horizon / (plot.right - plot.left));
    }
    graph.addEventListener("pointerdown", e => {
      graph.setPointerCapture(e.pointerId);
      move(e);
    });
    graph.addEventListener("pointermove", e => {
      if (graph.hasPointerCapture(e.pointerId)) move(e);
    });
    update();
    const resize = new ResizeObserver(() => draw());
    resize.observe(graph);
    return () => resize.disconnect();
  });
})();

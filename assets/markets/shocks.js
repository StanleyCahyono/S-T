(function () {
  'use strict';
  const M = window.Markets;
  const fed = 'https://www.federalreserve.gov/';
  const gold = ['Chicago Fed · Gold prices', 'https://www.chicagofed.org/publications/chicago-fed-letter/2021/464'];
  const rupiah = ['Bank Indonesia · FX stability', 'https://www.bi.go.id/en/publikasi/ruang-media/news-release/Pages/sp_287526.aspx'];
  const moves = [
    ['US 2Y', 'Treasury yield', 'A two-year yield reflects the expected path of short rates plus a term premium.', 'Does the next year of fed funds futures move with it?', '#labs/curve'],
    ['US 10Y', 'Treasury yield', 'The ten-year yield also reflects long-run inflation, growth expectations and compensation for duration risk.', 'Compare ten-year real yields with inflation breakevens.', '#labs/curve'],
    ['S&P 500', 'US equities', 'Higher discount rates reduce the value of future profits, but stronger earnings can offset that effect.', 'Compare the broad index with banks and growth stocks.', '#desks/equity'],
    ['DXY', 'Dollar index', 'The dollar responds to relative yields and demand for liquidity. Its basket can diverge from emerging-market currencies.', 'Check EUR/USD and USD/JPY separately.', '#desks/g10'],
    ['Gold', 'USD per ounce', 'Gold pays no coupon. Higher real yields raise the cost of holding it, while demand for protection can offset that drag.', 'Check real yields and the dollar before attributing the move to inflation.', '#desks/commodities'],
    ['USD/IDR', 'Indonesian rupiah', 'A higher quote means a weaker rupiah. Offshore positioning, local bond flows and Bank Indonesia intervention can all affect the move.', 'Compare the offshore forward with the next onshore session.', '#desks/em'],
    ['Brent', 'Crude oil', 'Oil reacts to both physical supply and expected demand. A currency move alone rarely settles the direction.', 'Compare nearer contracts with later delivery months.', '#desks/commodities'],
    ['USD/JPY', 'Japanese yen', 'A lower quote means a stronger yen. A closing carry trade can create demand for yen as investors repay funding.', 'Check the US–Japan yield gap and yen implied volatility.', '#desks/g10']
  ];

  // In each regime one shock unit maps to a hand-set vector in the order above.
  // All values are scenarios, independent of the reading links.
  const events = {
    cpi: {
      name: 'US CPI', title: 'Headline CPI', unit: 'Year over year', focus: 0,
      base: 3.2, step: 0.1, ticks: 10, initial: 6, size: 6, type: 'pct',
      labels: ['Cooler', 'Hotter'], reference: ['Federal Reserve · CPI surprises', fed + 'econres/feds/how-markets-process-macro-news-the-importance-of-investor-attention.htm'],
      modes: [
        {
          label: 'Persistent', delta: [24, 12, -2.4, 1.3, -1.7, 1.1, -1, 1.5],
          higher: ['Traders expect inflation to persist. They price a higher Fed path, lifting short yields and the dollar.', 'Higher real yields weigh on gold. The rupiah weakens enough to offset cheaper oil for an Indonesian importer.'],
          lower: ['Broad disinflation gives the Fed room to ease. Short yields fall faster than long yields.', 'Cheaper dollar funding can draw investors back to emerging markets, supporting the rupiah.'],
          watch: 'Core services, shelter and the next payroll report.'
        },
        {
          label: 'One-off', delta: [4, 7, -0.4, 0.2, 0.6, 0.3, 1.8, 0.3],
          higher: ['A temporary energy spike lifts the headline. The Fed looks through most of it as long-run inflation risk rises slightly.', 'Inflation protection attracts buyers. Gold rises here even as nominal yields edge higher.'],
          lower: ['Falling energy costs explain the miss. Core inflation holds up, so expected policy rates barely move.', 'Lower fuel bills support spending. Demand for inflation protection fades, weighing on gold.'],
          watch: 'Energy’s contribution to CPI and the five-year breakeven.'
        }
      ]
    },
    jobs: {
      name: 'US payrolls', title: 'Nonfarm payrolls', unit: 'Monthly change in jobs', focus: 2,
      base: 150, step: 25, ticks: 10, initial: -4, size: 4, type: 'jobs',
      labels: ['Weaker', 'Stronger'], reference: ['Federal Reserve · News and the cycle', fed + 'econres/ifdp/real-time-price-discovery-in-global-stock-bond-and-foreign-exchange-markets.htm'],
      modes: [
        {
          label: 'Growth risk', delta: [14, 9, 1.9, -0.4, -0.9, -0.8, 1.8, 1.1],
          higher: ['Job gains ease recession fears. Expected earnings improve enough for stocks to rise alongside yields.', 'Investors add exposure to cyclical firms and emerging markets. Oil demand forecasts improve.'],
          lower: ['Fewer jobs raise recession fears. Lower yields offer little relief to stocks as earnings estimates fall.', 'Investors cut risky positions. The dollar can gain against emerging markets while losing ground to the yen.'],
          watch: 'Prior-month revisions, hours worked and credit spreads.'
        },
        {
          label: 'Wage pressure', delta: [17, 8, -1.4, 0.9, -1.1, 0.8, -0.5, 1.2],
          higher: ['Strong hiring and firm wages lift expectations for Fed rates. Higher discount rates dominate earnings optimism.', 'Costlier US funding reduces the appeal of borrowing dollars to buy higher-yielding currencies.'],
          lower: ['Hiring slows as wage pressures ease. Traders price earlier cuts without a sharp earnings downturn.', 'Lower real yields support gold. Easier funding can help emerging-market borrowers refinance.'],
          watch: 'Average hourly earnings, participation and two-year yields.'
        }
      ]
    },
    fed: {
      name: 'Fed decision', title: 'Fed target rate', unit: 'Change at this meeting', focus: 0,
      base: 0, step: 25, ticks: 3, initial: 1, size: 1, type: 'rates',
      labels: ['Cut', 'Hike'], reference: ['Federal Reserve · Forward guidance', fed + 'faqs/what-is-forward-guidance-how-is-it-used-in-the-federal-reserve-monetary-policy.htm'],
      modes: [
        {
          label: 'Path shifts', delta: [21, 10, -1.7, 1.1, -1.2, 0.9, -0.8, 1.3],
          higher: ['An unexpected hike comes with guidance that more tightening may follow. Two-year yields move sharply higher.', 'Higher borrowing costs can reduce capital spending. A stronger dollar adds pressure on foreign borrowers.'],
          lower: ['A surprise cut signals a longer easing cycle. Short yields fall and stocks gain as discount rates decline.', 'Lower US yields narrow the return advantage of dollar assets. The yen and rupiah strengthen here.'],
          watch: 'The press conference and rates implied for the next four meetings.'
        },
        {
          label: 'Reversal risk', delta: [5, -8, -2, 0.4, 0.9, 1, -1.6, -0.6],
          higher: ['Investors fear the Fed has tightened too much. Rates rise at the front, but expected growth falls and long yields drop.', 'Lower long-term real yields and weaker risk appetite support gold and the yen.'],
          lower: ['Investors think the Fed eased too soon. Near-term rates fall while long yields rise on inflation risk.', 'Stronger expected demand lifts oil. Higher long-term real yields weigh on gold in this case.'],
          watch: 'The 2s10s spread, longer-dated inflation pricing and credit spreads.'
        }
      ]
    },
    oil: {
      name: 'Oil supply', title: 'Brent supply shock', unit: 'Price move from a supply change', focus: 6,
      base: 0, step: 1, ticks: 20, initial: 10, size: 10, type: 'move',
      labels: ['More supply', 'Less supply'], reference: ['ECB · Oil supply and markets', 'https://www.ecb.europa.eu/press/economic-bulletin/focus/2026/html/ecb.ebbox202604_02~7d79ce3c90.en.html'],
      modes: [
        {
          label: 'Inflation risk', delta: [12, 16, -1.3, 0.6, 0.7, 1.2, 10, 0.9],
          higher: ['Disrupted supply raises oil prices. Investors demand more compensation for future inflation and expect tighter policy.', 'The weaker rupiah amplifies the oil move for Indonesian fuel importers. Local pump prices may adjust more slowly.'],
          lower: ['New supply lowers fuel costs. Inflation compensation falls and traders price less restrictive policy.', 'A firmer rupiah adds to the cost relief for Indonesian fuel importers. Energy producers face lower revenues.'],
          watch: 'Breakevens, refinery margins and short-dated oil spreads.'
        },
        {
          label: 'Growth risk', delta: [-9, -13, -2.1, 0.9, 1.4, 1.6, 10, -0.6],
          higher: ['A fuel shock squeezes household budgets. Investors expect weaker demand and buy Treasuries despite higher headline inflation.', 'Transport companies face tighter margins. Demand for protection rises and investors reduce exposure to risky currencies.'],
          lower: ['Cheaper fuel frees disposable income. Growth expectations rise and safe-haven bond demand fades.', 'More spending lifts transport and retail earnings expectations. Stronger risk appetite supports the rupiah.'],
          watch: 'Consumer sentiment, real yields and transport shares.'
        }
      ]
    },
    yen: {
      name: 'Yen carry', title: 'USD/JPY shock', unit: 'Funding currency move', focus: 7,
      base: 0, step: 0.5, ticks: 12, initial: -6, size: 6, type: 'move',
      labels: ['Stronger yen', 'Weaker yen'], reference: ['BIS · The August carry unwind', 'https://www.bis.org/publications/qr-202409/carry-off-carry-on'],
      modes: [
        {
          label: 'Crowded', delta: [10, 9, 2.8, 0.4, -0.8, -1.6, 1.6, 3],
          higher: ['A weaker yen lowers the dollar value of yen debts. Investors add to positions funded in yen.', 'Demand for high-yielding currencies supports the rupiah. More leverage leaves these positions vulnerable to a reversal.'],
          lower: ['A stronger yen makes yen debts more expensive in dollars. Leveraged investors sell assets and buy yen to repay loans.', 'Higher volatility can force further sales. The dollar falls against the yen while it strengthens against the rupiah.'],
          watch: 'Yen volatility, equity futures and high-yielding currencies.'
        },
        {
          label: 'Orderly', delta: [1, 3, 0.3, 0.4, -0.1, -0.2, 0.2, 3],
          higher: ['The yen weakens as rate differentials widen. Hedged investors have little reason to change other exposures.', 'DXY edges higher through its yen component. Equity and emerging-market moves stay small.'],
          lower: ['A gradual yen rally lets borrowers adjust hedges. Few investors need to liquidate other assets.', 'The stronger yen pulls DXY lower. Limited forced selling contains the move in USD/IDR.'],
          watch: 'US–Japan rate differentials, margin changes and option prices.'
        }
      ]
    },
    bi: {
      name: 'Bank Indonesia', title: 'BI-Rate decision', unit: 'Change at this meeting', focus: 5,
      base: 0, step: 25, ticks: 3, initial: 1, size: 1, type: 'rates',
      labels: ['Cut', 'Hike'], reference: ['Bank Indonesia · Policy transmission', 'https://www.bi.go.id/en/fungsi-utama/moneter/default.aspx'],
      modes: [
        {
          label: 'Yield support', delta: [0, 0, 0, 0, 0, -0.9, 0, 0],
          higher: ['A surprise hike improves the yield advantage of rupiah assets. Local bond inflows support the rupiah.', 'Dollar invoices cost fewer rupiah, though higher local borrowing costs could weigh on investment.'],
          lower: ['A cut reduces the yield advantage of local assets. Some investors switch into dollars, weakening the rupiah.', 'Local borrowers may get relief while fuel importers face larger rupiah bills.'],
          watch: 'Foreign purchases of rupiah bonds and offshore forward prices.'
        },
        {
          label: 'Confidence', delta: [0, 0, 0, 0, 0, 0.6, 0, 0],
          higher: ['Investors read a surprise hike as evidence of serious currency pressure. Outflows outweigh the extra yield.', 'A weaker currency increases dollar debt costs. More hedging demand could intensify the pressure.'],
          lower: ['Investors see room to cut as inflation falls and reserves improve. Confidence brings capital back to local bonds.', 'The rupiah strengthens despite a narrower rate differential. Global markets are held constant here.'],
          watch: 'Reserves, inflation forecasts and local sovereign spreads.'
        }
      ]
    }
  };

  const styles = `
    .sk-root{container-type:inline-size;min-width:0}
    .sk-root .sk-tabs{margin:0 0 12px}
    .sk-release{border-block:1px solid var(--line);background:var(--panel);display:grid;grid-template-columns:minmax(155px,1.35fr) repeat(3,minmax(88px,.72fr)) minmax(200px,1.8fr) auto;align-items:center;padding:13px 14px;gap:14px}
    .sk-release strong{display:block;font:600 21px/1.3 var(--mono);font-variant-numeric:tabular-nums;white-space:nowrap;letter-spacing:-.035em}
    .sk-label,.sk-columns{font:500 11px/1.3 var(--mono);letter-spacing:.045em;text-transform:uppercase;color:var(--muted)}
    .sk-release>div{min-width:0}
    .sk-field{border-left:1px solid var(--line);padding-left:12px;display:grid;gap:3px}
    .sk-name b{display:block;font-size:17px;line-height:1.3}
    .sk-name small{font-size:12px}
    .sk-slider{display:grid;grid-template-columns:24px 1fr 24px;gap:7px;align-items:center}
    .sk-slider button{font:16px var(--mono);padding:0;height:24px;border-radius:1px}
    .sk-track{position:relative;display:grid;align-items:center;min-width:0}
    .sk-track:before{content:"";position:absolute;left:50%;top:0;bottom:0;width:1px;background:var(--muted);pointer-events:none}
    .sk-track input[type=range]{margin:0;position:relative;height:24px}
    .sk-ends{display:flex;align-items:center;justify-content:space-between;gap:5px;font:11px var(--mono);margin-top:4px}
    .sk-ends button.plain,.sk-release button.sk-reset{font-size:12px;padding:2px 3px;line-height:1.25;color:var(--blue)}
    .sk-ends button.plain:hover,.sk-release button.sk-reset:hover{text-decoration:underline}
    .sk-grid{display:grid;grid-template-columns:minmax(0,1.88fr) minmax(275px,1fr);gap:22px;margin-top:16px;align-items:start}
    .sk-head{display:flex;justify-content:space-between;gap:8px;align-items:center;min-height:37px;border-bottom:1px solid var(--line)}
    .sk-head b{font-size:14px}
    .sk-head small{font-size:12px}
    .sk-columns,.sk-item>button.sk-asset{display:grid;grid-template-columns:minmax(90px,1fr) minmax(80px,1.16fr) minmax(92px,.62fr) minmax(87px,.62fr) 12px;align-items:center;gap:10px;text-align:right;padding:0 10px}
    .sk-columns{background:var(--soft);font-size:10.5px;letter-spacing:.02em;min-height:30px}
    .sk-columns span:first-child{text-align:left}
    .sk-columns span:nth-child(2){display:flex;justify-content:space-between;align-items:center;gap:3px}
    .sk-item{border-bottom:1px solid var(--line)}
    .sk-item>button.sk-asset{color:var(--text);background:transparent;border:none;box-shadow:none;border-radius:0;min-height:39px;width:100%;line-height:1.3}
    .sk-item>button.sk-asset:hover{background:var(--soft)}
    .sk-item[data-open] .sk-asset{box-shadow:inset 2px 0 var(--accent);background:var(--tint)}
    .sk-asset>span:first-child{text-align:left;display:flex;align-items:center;gap:8px;flex-wrap:wrap;row-gap:0}
    .sk-asset b{font:600 13px var(--mono)}
    .sk-item[data-open] b{color:var(--accent)}
    .sk-asset small{font-size:12px;font-weight:400}
    .sk-move,.sk-other{font:600 14px var(--mono);font-variant-numeric:tabular-nums;white-space:nowrap}
    .sk-other{font-weight:400;color:var(--muted)}
    .sk-chevron{justify-self:end;color:var(--muted)}
    .sk-item[data-open] .sk-chevron{transform:rotate(180deg);color:var(--accent)}
    .sk-mini{position:relative;height:24px}
    .sk-mini:before,.sk-mini:after{content:"";position:absolute;pointer-events:none;background:var(--line)}
    .sk-mini:before{inset:50% 0 auto;height:1px}
    .sk-mini:after{inset:0 auto 0 50%;width:1px;background:var(--muted)}
    .sk-mini i,.sk-mini em{position:absolute;top:7px;bottom:7px;left:0;color:inherit}
    .sk-mini i{width:0;background:currentColor}
    .sk-mini em{top:4px;bottom:4px;width:2px;margin-left:-1px;background:var(--text);z-index:1}
    @media(prefers-reduced-motion:no-preference){.sk-mini i,.sk-mini em{transition:left .18s ease-out,width .18s ease-out}}
    .sk-details{display:grid;gap:6px;padding:9px 12px 12px;border-left:2px solid var(--accent);background:var(--panel);font-size:13px;line-height:1.42}
    .sk-details .between{gap:8px}
    .sk-details button.plain,.sk-details a{font-size:12px;line-height:1.4;text-align:left;padding:0;color:var(--blue)}
    .sk-details button.plain:hover{text-decoration:underline}
    .sk-legend{display:flex;flex-wrap:wrap;gap:5px 16px;margin-top:10px;color:var(--muted);font:11px/1.45 var(--mono)}
    .sk-legend span:before{content:"";display:inline-block;background:var(--text);margin-right:6px}
    .sk-legend span:first-child:before{width:12px;height:7px}
    .sk-legend span+span:before{width:2px;height:11px;vertical-align:middle}
    .sk-explain .sk-switch.tabs{display:grid;grid-template-columns:1fr 1fr;gap:0;border-bottom:1px solid var(--line);margin:0}
    .sk-explain .sk-switch.tabs button{font-size:13px;padding:8px 4px}
    .sk-story{font-size:14px;line-height:1.45}
    .sk-story>div{padding:13px 0;border-bottom:1px solid var(--line)}
    .sk-story p{margin-top:4px}
    .sk-watch{margin:12px 0;font-size:13px;line-height:1.45}
    .sk-watch b{display:block;color:var(--text)}
    .sk-foot{margin-top:18px;border-top:1px solid var(--line);font-size:12px;line-height:1.6}
    .sk-foot summary{padding:9px 0;color:var(--muted);font-weight:500}
    .sk-foot a{display:inline-block;margin:5px 18px 0 0;color:var(--blue)}
    @container(max-width:1020px){
      .sk-release{gap:10px;grid-template-columns:1.4fr repeat(3,minmax(78px,.75fr)) minmax(175px,1.8fr) auto;padding:12px 8px}
      .sk-release strong{font-size:19px}.sk-field{padding-left:8px}
      .sk-grid{gap:16px}.sk-asset small{display:none}
      .sk-columns,.sk-item>button.sk-asset{grid-template-columns:74px minmax(50px,1fr) 94px 94px 10px;gap:6px;padding-inline:7px}
    }
    @container(max-width:760px){
      .sk-release{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
      .sk-name{grid-column:1/3;display:flex;gap:4px 9px;align-items:baseline;flex-wrap:wrap}.sk-release button.sk-reset{grid-row:1;grid-column:3;justify-self:end}
      .sk-release>div:nth-child(2){border-left:0;padding-left:0}
      .sk-scale{grid-column:1/-1}
      .sk-slider{grid-template-columns:31px 1fr 31px}.sk-slider button{height:31px}
      .sk-grid{grid-template-columns:minmax(0,1fr);margin-top:8px;gap:10px}
      .sk-explain{grid-row:1;display:contents}
      .sk-explain .sk-head{display:none}
      .sk-switch.tabs{grid-row:1}
      .sk-market{grid-row:2}
      .sk-story{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}
      .sk-caption{grid-column:1/-1}
      .sk-columns,.sk-item>button.sk-asset{grid-template-columns:76px minmax(48px,1fr) 90px 90px 11px}
    }
    @container(max-width:470px){
      .sk-root .sk-tabs.tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;overflow:visible}
      .sk-root .sk-tabs.tabs button{padding:9px 2px;font-size:12px;white-space:normal}
      .sk-columns,.sk-item>button.sk-asset{grid-template-columns:60px minmax(26px,1fr) 71px 71px 10px;padding-inline:4px;gap:4px}
      .sk-columns{font-size:10px;min-height:34px;letter-spacing:0;overflow-wrap:anywhere}
      .sk-asset b,.sk-move,.sk-other{font-size:12px}.sk-item>button.sk-asset{min-height:42px}
      .sk-release strong{font-size:17px}.sk-field .sk-label{font-size:10px}.sk-head small{font-size:11px}
      .sk-story{display:block}.sk-name b{font-size:15px}.sk-details{padding-inline:9px}
    }
    @container(max-width:310px){
      .sk-columns,.sk-item>button.sk-asset{grid-template-columns:59px minmax(14px,1fr) 62px 62px 9px}
      .sk-columns span:nth-child(2){visibility:hidden}
      .sk-release strong{font-size:15px}
    }
  `;

  function number(v, dp, sign = true) {
    const rounded = Math.sign(v) * Math.round((Math.abs(v) + 1e-9) * 10 ** dp) / 10 ** dp;
    return rounded && sign ? M.signed(rounded, dp) : M.fmt(rounded || 0, dp);
  }

  function print(value, type, diff = false) {
    if (type === 'jobs') return number(value, 0) + 'k';
    if (type === 'rates') return value || diff ? number(value, 0) + ' bp' : 'Hold';
    if (type === 'pct') return number(value, 1, diff) + (diff ? ' pp' : '%');
    return number(value, 1) + '%';
  }

  function change(v, index) {
    // Avoid erasing a small response when the user sets a very small surprise.
    if (index < 2) return number(v, Number.isInteger(v) ? 0 : 1) + ' bp';
    return number(v, v && Math.abs(v) < .1 ? 2 : 1) + '%';
  }

  function readThrough(index, v, deltas, id) {
    if (id === 'bi' && index !== 5) return 'This exercise isolates Indonesia’s domestic rate change. It assumes no direct spillover into this market.';
    if (index < 2) {
      const spread = deltas[1] - deltas[0];
      return 'The 10Y minus 2Y spread ' + (spread ? (spread > 0 ? 'widens' : 'narrows') + ' by ' + change(Math.abs(spread), 0).replace(/^\+/, '') : 'holds steady') + '. ' +
        (v ? 'The price of this bond ' + (v > 0 ? 'falls' : 'rises') + ' as its yield ' + (v > 0 ? 'rises. ' : 'falls. ') : '') +
        'A nominal move alone does not show the real yield: real = nominal − breakeven, so +12 bp nominal with +4 bp of breakeven is +8 bp real.';
    }
    if (index === 5 || index === 6) {
      const bill = 100 * ((1 + deltas[5] / 100) * (1 + deltas[6] / 100) - 1);
      return 'At a fixed volume, a Brent-linked invoice in rupiah changes by ' + number(bill, Math.abs(bill) < .1 ? 3 : 2) + '%. The two moves compound, from their unrounded values: +1.1% in USD/IDR with −1.0% in oil gives 1.011 × 0.99 − 1 = +0.089%. Before freight, taxes and hedges.';
    }
    if (index === 2) return 'A hypothetical index level of 6,000 moves to ' + number(6000 * (1 + v / 100), 1, false) + '. Sector moves can differ sharply.';
    if (index === 3) return 'The same session gives ' + change(deltas[5], 5) + ' in USD/IDR. Local capital flows can push the two quotes in different directions.';
    if (index === 7) return 'Inverting the quote, the yen’s dollar value changes by ' + number(100 * (1 / (1 + v / 100) - 1), 2) + '%. A 3% fall in USD/JPY raises it about 3.09%: the reciprocal move is larger than the quoted one.';
    return 'For an Indonesian buyer, gold in rupiah changes by ' + number(100 * ((1 + v / 100) * (1 + deltas[5] / 100) - 1), 2) + '% when both moves are included.';
  }

  M.register('shocks', function (root, param) {
    const id = Object.prototype.hasOwnProperty.call(events, param) ? param : 'cpi';
    const preset = events[id];
    const { type, base, step, ticks, initial, modes, size } = preset;
    const priceShock = type === 'move';
    const startLevel = id === 'oil' ? 80 : 150;
    const quote = value => (id === 'oil' ? '$' : '¥') + number(value, 2, false);
    // Keep the axes fixed across both regimes and the full slider range.
    function axis(from, to, increment) {
      const values = modes.flatMap(m => m.delta.slice(from, to).map(Math.abs));
      return Math.max(increment, Math.ceil(Math.max(...values) * ticks / (size * increment)) * increment);
    }
    const ratesMax = axis(0, 2, 5);
    const priceMax = axis(2, 8, 1);
    let magnitude = initial;
    let regime = 0;
    let open = preset.focus;
    const find = selector => root.querySelector(selector);
    const references = [preset.reference, gold, rupiah];
    root.innerHTML = `<style>${styles}</style><div class="sk-root">
      <div class="tabs sk-tabs" role="group" aria-label="Choose a shock">
        ${Object.entries(events).map(([key, e]) => `<button type="button" class="${key === id ? 'active' : ''}" data-event="${key}" aria-pressed="${key === id}">${e.name}</button>`).join('')}
      </div>
      <section class="sk-release" aria-label="Simulated event">
        <div class="sk-name"><b>${preset.title}</b><small>${preset.unit}</small></div>
        <div class="sk-field"><span class="sk-label">${priceShock ? 'Baseline' : 'Consensus'}</span><strong>${priceShock ? quote(startLevel) : print(base, type)}</strong></div>
        <div class="sk-field"><span class="sk-label">${priceShock ? 'Move' : type === 'rates' ? 'Decision' : 'Released'}</span><strong class="accent" data-release></strong></div>
        <div class="sk-field"><span class="sk-label">${priceShock ? 'Implied level' : 'Surprise'}</span><strong data-gap></strong></div>
        <div class="sk-scale">
          <div class="sk-slider">
            <button type="button" aria-label="Decrease shock" data-step="-1">−</button>
            <div class="sk-track"><input type="range" aria-label="${preset.title} in ${preset.unit.toLowerCase()}" min="${-ticks}" max="${ticks}" step="1" value="${initial}"></div>
            <button type="button" aria-label="Increase shock" data-step="1">+</button>
          </div>
          <div class="sk-ends muted"><span>${preset.labels[0]}</span><button type="button" class="plain" data-flat>${priceShock ? 'No change' : 'In line'}</button><span>${preset.labels[1]}</span></div>
        </div>
        <button class="plain sk-reset" type="button">Reset</button>
      </section>
      <div class="sk-grid">
        <section class="sk-market">
          <div class="sk-head"><b>Cross-asset reaction</b><small>Simulated one-session change</small></div>
          <div class="sk-columns" aria-hidden="true"><span>Market</span><span><span>−</span><span>0</span><span>+</span></span><span class="accent" data-primary></span><span data-other></span></div>
          <div class="sk-body">
            ${moves.map(([asset, desc], i) => `
              <div class="sk-item">
                <button class="sk-asset" type="button" data-asset="${i}" aria-controls="sk-details-${i}">
                  <span><b>${asset}</b><small>${desc}</small></span>
                  <span class="sk-mini" aria-hidden="true"><i></i><em></em></span>
                  <span class="sk-move"></span><span class="sk-other"></span>
                  <svg class="sk-chevron" width="11" height="7" viewBox="0 0 12 8" fill="none" aria-hidden="true"><path d="M1 1.5 6 6.5 11 1.5" stroke="currentColor" stroke-width="1.5"/></svg>
                </button>
                <div class="sk-details" id="sk-details-${i}" hidden>
                  <p data-echo></p>
                  <p class="muted">${moves[i][2]}</p>
                  <div class="between">
                    <button class="plain" type="button" data-compare></button>
                    <a href="${moves[i][4]}">${i < 2 ? 'Curve lab' : 'Desk guide'} ↗</a>
                  </div>
                </div>
              </div>`).join('')}
          </div>
          <div class="sk-legend"><span data-bar></span><span data-marker></span><div data-scale></div></div>
          <div class="sr-only" aria-live="polite" data-result></div>
        </section>
        <section class="sk-explain">
          <div class="sk-head"><b>What drives the move?</b></div>
          <div class="tabs sk-switch" role="group" aria-label="Market regime">
            ${modes.map((mode,i) => `<button type="button" data-mode="${i}">${mode.label}</button>`).join('')}
          </div>
          <div class="sk-story">
            <div><div class="sk-label">Initial reaction</div><p data-story></p></div>
            <div><div class="sk-label">Second-order effects</div><p data-later></p></div>
            <div class="sk-caption"><div class="sk-label" data-counter></div><p data-opposite></p></div>
          </div>
          <p class="sk-watch muted"><b>Watch next</b><span data-watch></span></p>
        </section>
      </div>
      <details class="sk-foot muted">
        <summary>Assumptions and sources</summary>
        <p>This exercise scales each market’s assumed response linearly with the surprise. Changing regimes uses a second set of assumptions at the same release value. The numbers are hypothetical. The readings below explain the mechanisms. ${type === 'pct' ? 'A change from 3.2% to 3.8% is 0.6 percentage points (pp).' : ''} One basis point (bp) is 0.01 percentage points.</p>
        ${references.map(([name, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`).join('')}
      </details>
    </div>`;

    const slider = find('input[type=range]');
    const rows = [...root.querySelectorAll('.sk-item')];
    function render() {
      const active = modes[regime];
      const other = modes[1 - regime];
      const deltas = active.delta.map(d => d * magnitude / size);
      const actual = print(base + step * magnitude, type);
      const surprise = print(step * magnitude, type, true);
      const story = magnitude ? (magnitude > 0 ? active.higher : active.lower) :
        ['The outcome matches expectations. The simulated change is zero.', 'Real prices could still move on revisions, comments or positioning. Move the slider to isolate a surprise.'];
      slider.value = String(magnitude);
      slider.setAttribute('aria-valuetext', actual + ', ' + surprise + ' surprise');
      find('[data-step="-1"]').disabled = magnitude <= -ticks;
      find('[data-step="1"]').disabled = magnitude >= ticks;
      find('[data-release]').textContent = actual;
      find('[data-gap]').textContent = priceShock ? quote(startLevel * (1 + step * magnitude / 100)) : surprise;
      find('[data-primary]').textContent = active.label;
      find('[data-other]').textContent = other.label;
      find('[data-counter]').textContent = 'Alternative · ' + other.label;
      find('[data-opposite]').textContent = magnitude ? (magnitude > 0 ? other.higher : other.lower)[0] : 'Both scenarios assume no change when the release matches consensus.';
      find('[data-bar]').textContent = active.label;
      find('[data-marker]').textContent = other.label;
      find('[data-scale]').textContent = 'Scale  ±' + ratesMax + ' bp for yields, ±' + priceMax + '% for prices';
      find('[data-story]').textContent = story[0];
      find('[data-later]').textContent = story[1];
      find('[data-watch]').textContent = active.watch;
      root.querySelectorAll('[data-mode]').forEach((button, i) => {
        button.classList.toggle('active', i === regime);
        button.setAttribute('aria-pressed', String(i === regime));
      });
      rows.forEach((row, i) => {
        const value = deltas[i];
        row.toggleAttribute('data-open', i === open);
        row.querySelector('.sk-asset').setAttribute('aria-expanded', String(i === open));
        row.querySelector('.sk-details').hidden = i !== open;
        const alternative = other.delta[i] * magnitude / size;
        const max = i < 2 ? ratesMax : priceMax;
        const bar = row.querySelector('.sk-mini i');
        const marker = row.querySelector('.sk-mini em');
        bar.style.width = Math.abs(value) / max * 50 + '%';
        bar.style.left = Math.min(50, 50 + value / max * 50) + '%';
        bar.style.color = value < 0 ? 'var(--down)' : 'var(--up)';
        marker.style.left = 50 + alternative / max * 50 + '%';
        row.querySelector('.sk-other').textContent = change(alternative, i);
        row.querySelector('.sk-asset').setAttribute('aria-label', moves[i][0] + ' ' + moves[i][1] + '. ' + active.label + ' ' + change(value, i) + '. ' + other.label + ' ' + change(alternative, i) + '.');
        const cell = row.querySelector('.sk-move');
        cell.textContent = change(value, i);
        cell.className = 'sk-move ' + (value > 0 ? 'up' : value < 0 ? 'down' : 'muted');
        if (i === open) {
          row.querySelector('[data-echo]').textContent = magnitude ? readThrough(i, value, deltas, id) : moves[i][3];
          row.querySelector('[data-compare]').textContent = 'Switch to ' + other.label.toLowerCase() + ' →';
        }
      });
      const index = open < 0 ? preset.focus : open;
      find('[data-result]').textContent = active.label + '. ' + actual + '. ' + moves[index][0] + ' ' + change(deltas[index], index) + '.';
    }
    slider.addEventListener('input', () => {
      magnitude = Number(slider.value);
      render();
    });
    const body = find('.sk-grid').parentElement;
    body.addEventListener('click', e => {
      const button = e.target.closest('button');
      if (!button || button.disabled) return;
      const d = button.dataset;
      if (d.event) {
        if (d.event !== id) M.go('shocks', d.event);
        return;
      }
      if (d.step) magnitude = Math.max(-ticks, Math.min(ticks, magnitude + Number(d.step)));
      else if (d.flat !== undefined) magnitude = 0;
      else if (d.mode !== undefined) regime = Number(d.mode);
      else if (d.compare !== undefined) regime = 1 - regime;
      else if (d.asset !== undefined) open = open === Number(d.asset) ? -1 : Number(d.asset);
      else if (button.classList.contains('sk-reset')) {
        magnitude = initial;
        regime = 0;
        open = preset.focus;
      } else return;
      render();
    });
    render();
  });
})();

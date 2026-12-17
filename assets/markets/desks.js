(function () {
  'use strict';
  const M = window.Markets;
  const n = (x, digits = 0) => M.fmt(Math.abs(x) < 1e-8 ? 0 : x, digits);
  const signed = (x, digits = 0, unit = '') =>
    (Math.abs(x) < 1e-8 ? '' : x < 0 ? '−' : '+') + unit + n(Math.abs(x), digits);
  const dollars = x => signed(x, 0, '$');
  const bp = x => signed(x) + ' bp';
  const percent = x => n(x) + '%';
  const moneyAxis = x => Math.abs(x) < 1000 ? dollars(x)
    : signed(x / 1000, Number.isInteger(x / 1000) ? 0 : 1, '$') + 'k';
  // A 4% note on a coupon date with twenty semiannual cash flows left.
  function notePrice(delta) {
    const discount = 1 + (400 + delta) / 20000;
    let price = 100;
    for (let i = 0; i < 20; i++) price = (price + 2) / discount;
    return price;
  }
  const dv = (notePrice(-1) - notePrice(1)) / 2;
  const cases = {
    rates: {
      tab: 'US rates', title: 'US Treasury trading', city: 'New York · ET',
      quote: 'UST 10Y · 4% coupon · 100-00 at 4.00%',
      axes: [
        ['Yield change', -80, 80, 1, 12, bp],
        ['Face value', 1, 20, 1, 5, v => '$' + v + 'm']
      ],
      key: 'Change in note value', series: ['Repriced note', 'DV01 estimate'],
      values: (x, y) => [(notePrice(x) - 100) * y * 10000, -dv * y * 10000 * x],
      reads: (x, y) => [
        ['New yield', n(4 + x / 100, 2) + '%'],
        ['Price per $100', n(notePrice(x), 3)],
        ['Initial DV01', '$' + n(dv * y * 10000) + '/bp']
      ],
      explain: (x, y, a, b) => 'The straight line uses the initial DV01. ' +
        (a - b < 0.5 ? 'At this scale the two estimates agree to the nearest dollar.' : 'Repricing every payment adds $' + n(a - b) + ' to that estimate, because each further basis point moves the price a little less than the one before: convexity.') +
        ' Widen the move to see convexity.',
      method: 'Price starts at par on a coupon date. Discount 20 payments of $2 plus $100 principal at half the annual yield per period. No elapsed time or funding cost.',
      clients: 'Insurers, pension funds and asset managers need liquidity across maturities.',
      risk: 'A futures hedge may track a different note. The two prices can diverge as the curve moves.',
      day: [
        ['07:00', 'Compare overnight Treasury moves with European yields and check financing costs.'],
        ['08:30', 'On a payrolls day, update quotes as the employment release changes rate expectations.'],
        ['11:00', 'Price a block for an insurer and size the futures hedge using dollar sensitivity.'],
        ['16:00', 'Reconcile profit by maturity and check the exposure left overnight.']
      ],
      terms: [
        ['“Yours”', 'The seller accepts the dealer’s bid. The desk now owns the notes. A price of 100-00 is $100 per $100 face.'],
        ['Basis point', 'One hundredth of a percentage point. A move from 4.00% to 4.12% is 12 bp.'],
        ['DV01', 'Approximate dollar change in value for a one-basis-point move in yield. Shown here as a magnitude.'],
        ['Convexity', 'The curvature of the price–yield relationship. It matters more for large moves.']
      ],
      lab: ['bond', 'Bond pricing'],
      links: [['TreasuryDirect · Notes', 'https://www.treasurydirect.gov/marketable-securities/treasury-notes/'],
        ['CME · Treasury risk', 'https://www.cmegroup.com/education/courses/introduction-to-treasuries/how-can-you-measure-risk-in-treasuries']]
    },
    g10: {
      tab: 'G10 FX', title: 'G10 spot FX', city: 'London · UK time',
      quote: 'EUR/USD · 1.0850 bid / 1.0852 offer',
      axes: [
        ['Market move', -20, 20, 1, -5, x => signed(x) + ' pips'],
        ['Euros traded', 1, 10, 1, 3, v => '€' + v + 'm']
      ],
      key: 'Dealer result', series: ['Round trip'],
      values: (x, y) => [(2 + x) * y * 100],
      reads: (x, y) => [
        ['Next offer', n(1.0852 + x / 10000, 4)],
        ['Original spread', '$' + n(200 * y)],
        ['Inventory move', dollars(x * y * 100)]
      ],
      explain: x => 'Size is in euros, the base currency; profit and loss is in dollars. The desk buys at 1.0850 and sells at ' + n(1.0852 + x / 10000, 4) + '. ' +
        (x === -2 ? 'The two exchange rates match. The round trip breaks even.' :
          x < -2 ? 'The euro fell by more than the two-pip spread.' : 'The second client pays more dollars per euro than the desk paid.'),
      method: 'Each pip is $0.0001 per euro. Both sides of the quote move together. Two equal client orders, no intervening hedge, fees or slippage.',
      clients: 'Exporters convert receipts, asset managers rebalance and macro funds express currency views.',
      risk: 'A client may trade just ahead of a price move. The desk bears that move until it offsets the inventory.',
      day: [
        ['07:00', 'Take the Asia handover and review large orders near current prices.'],
        ['09:00', 'Monitor European data, refresh two-way quotes and watch accumulated euros.'],
        ['13:30', 'Coordinate with New York as US data and corporate orders arrive.'],
        ['16:00', 'Manage benchmark orders and pass remaining currency risk to the next shift.']
      ],
      terms: [
        ['“Yours at 50”', 'The client sells euros at the 1.0850 bid. The short quote “1.0850 / 52” puts the offer at 1.0852.'],
        ['Base currency', 'The first currency in a pair. EUR/USD shows dollars per euro.'],
        ['Bid / offer', 'The dealer buys the base currency at the bid and sells it at the offer.'],
        ['Pip', 'A conventional unit of price change. In EUR/USD, 1.0850 to 1.0851 is one pip.']
      ],
      lab: ['making', 'Market making'],
      links: [['CME · FX quote conventions', 'https://www.cmegroup.com/education/courses/introduction-to-fx/understanding-fx-quote-conventions']]
    },
    em: {
      tab: 'EM FX', title: 'Emerging markets FX', city: 'Jakarta · WIB',
      quote: 'USD/IDR · 3-month forward · 16,100 IDR per USD',
      axes: [
        ['Spot at payment', 15000, 17200, 25, 16600, x => n(x) + ' IDR', x => n(x)],
        ['Invoice hedged', 0, 100, 5, 60, percent]
      ],
      key: 'Importer saving vs staying unhedged', series: ['Saving in Rp millions'],
      values: (x, y) => [(x - 16100) * y / 100],
      result: a => signed(a, 2, 'Rp ') + 'm',
      tick: a => signed(a, Number.isInteger(a) ? 0 : 1) + 'm',
      reads: (x, y, a) => [
        ['At spot only', 'Rp ' + n(x / 1000, 3) + 'bn'],
        ['With forward', 'Rp ' + n((x - a) / 1000, 5).replace(/0{1,2}$/, '') + 'bn'],
        ['USD still exposed', '$' + n((100 - y) * 10000)]
      ],
      explain: (x, y) => y === 0 ? 'The entire payment floats with USD/IDR. Increase the hedge to lock in part of the cost.' :
        'For every Rp 100 rise in USD/IDR, the invoice now costs Rp ' + n(100 - y) + 'm more. ' +
        (x < 16100 ? 'The forward costs extra because the dollar is cheaper at settlement.' :
          x > 16100 ? 'The importer pays below spot on the hedged amount.' : 'Spot and forward costs match.'),
      method: 'A deliverable forward fixes the dollar cost in rupiah for the covered portion. The balance converts at payment-day spot. The saving is measured against buying every dollar at payment-day spot, not against any other plan, and the unhedged balance is still payable at that spot. Assumes a known invoice and no fees.',
      clients: 'Importers buy dollars to pay invoices. Exporters sell expected dollar receipts. Bond investors manage currency exposure.',
      risk: 'A shipment delay can leave a mismatch between the forward date and the actual payment. Offshore and domestic prices can also diverge.',
      day: [
        ['08:00', 'Compare overnight dollar moves with local bond yields and incoming importer demand.'],
        ['10:00', 'Quote a forward against the invoice amount and expected settlement date.'],
        ['13:00', 'Watch local liquidity around Bank Indonesia announcements and foreign bond flows.'],
        ['16:00', 'Check fixing instructions and match cash needs to upcoming settlements.']
      ],
      terms: [
        ['USD/IDR', 'Rupiah per dollar. A rising quote means the rupiah has weakened.'],
        ['JISDOR', 'Bank Indonesia’s reference rate drawn from domestic interbank USD/IDR spot transactions.'],
        ['Forward points', 'The difference between the forward and spot quotes for the same currency pair.']
      ],
      lab: ['fx', 'FX forwards'],
      links: [['Bank Indonesia · JISDOR', 'https://www.bi.go.id/en/fungsi-utama/moneter/informasi-kurs/default.aspx']]
    },
    credit: {
      tab: 'Credit', title: 'Corporate credit trading', city: 'New York · ET',
      quote: '5Y corporate · Treasury 4.00% + 120 bp · 5.20% yield',
      axes: [
        ['Spread change', -60, 100, 1, 25, bp],
        ['Treasury yield change', -50, 50, 1, -15, bp]
      ],
      key: 'Hedged result', series: ['Bond + hedge', 'Bond alone'],
      values: (x, y) => [-880 * x, -880 * (x + y)],
      reads: (x, y, a, b) => [
        ['New corporate yield', n(5.2 + (x + y) / 100, 2) + '%'],
        ['Bond alone', dollars(b)],
        ['Treasury hedge', dollars(880 * y)]
      ],
      explain: (x, y) => 'A ' + n(120 + x) + ' bp spread leaves the hedged position sensitive to the issuer. ' +
        (y < 0 ? 'The short Treasury loses as benchmark yields fall.' : y > 0 ? 'The short Treasury gains as benchmark yields rise.' : 'An unchanged benchmark means no offset from the hedge.'),
      method: 'First-order model. $2m market value × 4.4 years modified duration × 0.0001 = $880 per bp. Equal rate and spread sensitivity, perfect Treasury DV01 match, no default or carry.',
      clients: 'Credit funds, insurers and pension managers trade issuer exposure and rebalance portfolios around new deals.',
      risk: 'A downgrade or default can produce a price gap. A Treasury hedge leaves credit and liquidity risk.',
      day: [
        ['07:30', 'Read issuer news, review bonds due to price and compare sector spreads.'],
        ['09:30', 'Check recent prints before offering a client a price on a large block.'],
        ['12:00', 'Hedge benchmark risk and monitor the remaining issuer exposure.'],
        ['16:00', 'Mark thinly traded bonds and explain the result by rates, spreads and flow.']
      ],
      terms: [
        ['Spread', 'The extra yield over a comparable Treasury. Here, 120 bp means 1.20 percentage points.'],
        ['Widening', 'An increase in that premium. With the benchmark unchanged, a fixed-rate bond loses value.'],
        ['Print', 'A reported trade. The quantity and time help a trader judge how relevant the price is.']
      ],
      lab: ['credit', 'Credit spreads'],
      links: [['Federal Reserve · Credit spreads', 'https://www.federalreserve.gov/publications/2023-october-financial-stability-report-asset-valuations.htm']]
    },
    equity: {
      tab: 'Equity derivatives', title: 'Equity derivatives', city: 'New York · ET',
      quote: 'Single-stock call · $100 strike · 100 shares',
      axes: [
        ['Stock at expiry', 80, 120, 0.25, 103, x => '$' + n(x, 2), x => '$' + n(x)],
        ['Premium per share', 1, 10, 0.25, 4, v => '$' + n(v, 2)]
      ],
      key: 'Call buyer’s net result', series: ['After premium', 'Exercise value'],
      values: (x, y) => [100 * (Math.max(0, x - 100) - y), 100 * Math.max(0, x - 100)],
      reads: (x, y, a, b) => [
        ['Exercise value', '$' + n(b)],
        ['Premium paid', '$' + n(100 * y)],
        ['Break-even price', '$' + n(100 + y, 2)]
      ],
      explain: (x, y, a) => x <= 100 ? 'The call expires without value. The buyer loses the premium.' :
        a < 0 ? 'The call finishes in the money but not in profit: its exercise value covers only part of the premium.' :
          a === 0 ? 'Exercise value covers the premium exactly.' : 'Above break-even, each extra dollar in the stock adds $100 to the buyer’s result.',
      method: 'At expiry, take the larger of zero and stock price minus strike. Subtract the premium and multiply by 100 shares. Ignores fees and financing.',
      clients: 'Funds buy upside or protection. Asset managers also sell options to collect premium.',
      risk: 'The dealer who sold the call may need to buy more shares into a rally. A price gap can prevent a timely hedge.',
      day: [
        ['08:00', 'Map earnings announcements and compare overnight moves with option prices.'],
        ['09:30', 'Refresh volatility quotes across strikes as the underlying stocks open.'],
        ['13:00', 'Check how much the share hedge needs to change after a large move.'],
        ['15:45', 'Review expiring contracts and possible share deliveries near the strike.']
      ],
      terms: [
        ['“Mine”', 'The client accepts the offer. The dealer sells the option and receives the premium.'],
        ['Strike', 'The price at which the call buyer can buy the shares.'],
        ['Delta', 'Approximate change in option value per share for a $1 rise in the stock.'],
        ['Gamma', 'How quickly delta changes as the underlying stock moves.']
      ],
      lab: ['options', 'Option payoffs'],
      links: [['Options Industry Council · Long call', 'https://www.optionseducation.org/strategies/all-strategies/long-call']]
    },
    commodities: {
      tab: 'Commodities', title: 'Crude oil trading', city: 'Houston · CT',
      quote: 'NYMEX WTI · $72.00/bbl · 1,000 bbl per contract',
      axes: [
        ['WTI at hedge close', 57, 87, 0.25, 78, x => '$' + n(x, 2) + '/bbl', x => '$' + n(x, 1)],
        ['Local minus WTI', -5, 5, 0.25, 1.5, v => signed(v, 2, '$') + '/bbl']
      ],
      key: 'Net cost per barrel', series: ['After hedge', 'Local purchase'],
      values: (x, y) => [72 + y, x + y],
      result: v => '$' + n(v, 2),
      tick: v => '$' + n(v, 1),
      reads: (x, y, a, b) => [
        ['Physical cost', '$' + n(b * 10000)],
        ['Futures result', dollars((x - 72) * 10000)],
        ['Net invoice cost', '$' + n(a * 10000)]
      ],
      explain: (x, y) => 'Move WTI and the two cash flows offset. ' +
        (y === 0 ? 'With zero basis, the refiner pays $720,000 in total.' :
          'The local price difference ' + (y > 0 ? 'raises' : 'lowers') + ' the $720,000 reference cost by $' + n(Math.abs(y) * 10000) + '.') +
        ' Every $1/bbl of basis changes the bill by $10,000.',
      method: 'Net cost equals the local purchase less the gain on long futures. Assume exact volume and timing, closed futures before delivery and no financing or transaction costs.',
      clients: 'Refiners manage feedstock costs, producers manage selling prices and merchants manage differences across locations.',
      risk: 'Local grades, freight and pipeline constraints can change the price gap between physical crude and the futures benchmark.',
      day: [
        ['06:30', 'Compare overnight crude moves with shipping updates and refinery outages.'],
        ['09:00', 'Quote a hedge matching a refiner’s cargo size and purchase window.'],
        ['09:30', 'On Wednesdays the EIA publishes weekly inventories at 10:30 ET, 09:30 in Houston. Compare reported stock changes with estimates and check calendar spreads.'],
        ['14:30', 'Reconcile futures with physical barrels and review contracts approaching delivery.']
      ],
      terms: [
        ['WTI', 'West Texas Intermediate, a US crude benchmark. Standard NYMEX WTI futures cover 1,000 barrels each.'],
        ['Basis', 'Here, the local price per barrel minus the corresponding WTI futures price.'],
        ['Calendar spread', 'The price difference between two delivery months for the same commodity.']
      ],
      lab: ['risk', 'Risk and hedging'],
      links: [['CME · WTI contract', 'https://www.cmegroup.com/markets/energy/crude-oil/light-sweet-crude/specs']]
    },
    macro: {
      tab: 'Global macro', title: 'Global macro research', city: 'New York · ET',
      quote: 'One meeting · Hold or raise by 25 bp',
      axes: [
        ['Research hike probability', 0, 100, 1, 65, percent],
        ['Market hike probability', 0, 100, 1, 40, percent]
      ],
      key: 'Forecast minus pricing', series: ['Expected difference in bp'],
      values: (x, y) => [(x - y) / 4],
      result: a => signed(a, 2) + ' bp',
      tick: a => signed(a, 2),
      reads: (x, y) => [
        ['Research mean', n(x / 4, 2) + ' bp'],
        ['Market mean', n(y / 4, 2) + ' bp'],
        ['Probability gap', signed(x - y) + ' pp']
      ],
      explain: (x, y) => 'Relative to pricing, a hike would surprise by ' + signed(25 - y / 4, 2) + ' bp and a hold by ' +
        signed(-y / 4, 2) + ' bp. ' + (x === y ? 'The team and market agree.' : 'The team assigns a ' + (x > y ? 'higher' : 'lower') + ' probability to a hike.'),
      method: 'Two outcomes only. Multiply each probability by 25 bp. This simplified expectation gap ignores risk premia and meeting dates. Real Fed funds futures settle on monthly averages. A gap in basis points is not a dollar result: that needs an instrument, a size and the costs of trading it.',
      clients: 'Researchers advise portfolio managers and risk teams who manage capital for fund investors.',
      risk: 'A correct policy call can still lose money if the market anticipated it or reacts to new guidance about later meetings.',
      day: [
        ['07:00', 'Compare overnight news across economies with the assumptions behind the fund’s view.'],
        ['08:30', 'Break a data release into surprises, revisions and changes in the underlying trend.'],
        ['11:00', 'Test the proposed mechanism against past episodes and seek contradictory cases.'],
        ['15:30', 'Debate the strongest objection, update probabilities and document what changed.']
      ],
      terms: [
        ['Priced in', 'What market prices imply under a stated model. The estimate depends on its assumptions.'],
        ['Expected move', 'The sum of possible policy changes weighted by their probabilities.'],
        ['Percentage point', 'A unit for comparing probabilities. Moving from 40% to 65% adds 25 percentage points.']
      ],
      lab: ['curve', 'Yield curves'],
      links: [['CME · FedWatch methodology', 'https://www.cmegroup.com/articles/2023/understanding-the-cme-group-fedwatch-tool-methodology.html'],
        ['Bridgewater · Investment research', 'https://www.bridgewater.com/careers']]
    }
  };
  // A conversation, its cash flows and three useful stress cases per desk.
  // Presets can change either independent variable, preserving the other one.
  const usd = (v, digits = 0) => '$' + n(v, digits);
  const rupiah = v => 'Rp ' + n(v, Number.isInteger(v) ? 0 : 2) + 'm';
  const tape = {
    rates: {
      book: '10Y inventory', variable: 'Rate shocks',
      presets: [['Rally 25 bp', -25], ['Unchanged', 0], ['Selloff 50 bp', 50]],
      lines: (x, y) => [
        ['11:02:13', 'Insurer', `Bid me $${y}m of the 10-year 4s?`],
        ['11:02:15', 'Rates', `100-00 bid for the full $${y}m. That’s a 4.00% yield.`],
        ['11:02:16', 'Insurer', 'Yours.'],
        ['11:19:04', 'Risk', `We’re still long. Tens now yield ${n(4 + x / 100, 2)}%. Where does that put us?`]
      ],
      ledger: (x, y, a, b) => [
        ['Buy', '10Y 4% at par', usd(1e6 * y)],
        ['Mark', n(notePrice(x), 3) + ' per $100', usd(1e6 * y + a)],
        ['Move', 'DV01 estimate', dollars(b)],
        ['Residual', 'Convexity and higher orders', dollars(Math.max(0, a - b))]
      ]
    },
    g10: {
      book: 'Spot executions', variable: 'Next quote',
      presets: [['No move', 0], ['Break even', -2], ['−10 pips', -10]],
      lines: (x, y) => [
        ['09:12:01', 'Exporter', `Two-way in euro-dollar for €${y}m?`],
        ['09:12:02', 'FX', '1.0850 / 52.'],
        ['09:12:03', 'Exporter', `Yours at 50. Selling €${y}m.`],
        ['09:12:45', 'Sales', `Second buyer just took the full amount at ${n(1.0852 + x / 10000, 4)}. We’re flat.`]
      ],
      ledger: (x, y, a) => [
        ['Buy EUR', `€${y}m × 1.0850`, dollars(-1085000 * y)],
        ['Sell EUR', `€${y}m × ${n(1.0852 + x / 10000, 4)}`, dollars(1085000 * y + a)],
        ['Net EUR', 'After both fills', '€0'],
        ['Net USD', signed(x + 2) + ' pips', dollars(a)]
      ]
    },
    em: {
      book: 'Invoice settlement', variable: 'Cover ratio',
      presets: [['All spot', null, 0], ['Half hedged', null, 50], ['Fully hedged', null, 100]],
      lines: (x, y) => [
        ['10:04:20', 'Importer', 'We owe $1m for fuel in three months. Where can we buy dollars?'],
        ['10:04:36', 'FX', '16,100 for three-month delivery. How much should we lock?'],
        ['10:05:11', 'Importer', y === 0 ? 'Leave it all at spot.' : `Cover ${usd(y * 10000)} forward.${y < 100 ? ' We’ll buy the balance on payment day.' : ' That covers the whole cargo.'}`],
        ['+3 months', 'Treasury', `Spot is ${n(x)} today. How many rupiah do we need?`]
      ],
      ledger: (x, y, a) => [
        ['Forward', usd(y * 10000) + ' × 16,100', rupiah(161 * y)],
        ['Spot', usd((100 - y) * 10000) + ' × ' + n(x), rupiah(x * (100 - y) / 100)],
        ['Total', 'IDR payable', rupiah(x - a)],
        ['Blended', 'Rupiah per dollar', n(x - a, 2)]
      ]
    },
    credit: {
      book: 'Spread breakdown', variable: 'Credit events',
      presets: [['Rates rally', 0, -25], ['Downgrade', 80, 0], ['Flight to quality', 50, -35]],
      lines: (x, y) => [
        ['09:42:01', 'Fund', 'Need a bid for $2m of the five-year industrials.'],
        ['09:42:18', 'Credit', 'Treasury plus 120 bid. That’s 5.20% all in.'],
        ['09:42:20', 'Fund', 'Yours at plus 120. Selling $2m.'],
        ['09:42:24', 'Sales', 'Done. We bought the bonds and sold $880 per bp of Treasury risk.'],
        ['12:14:55', 'Risk', `Benchmark at ${n(4 + y / 100, 2)}%, bonds at plus ${120 + x}. What did the hedge cover?`]
      ],
      ledger: (x, y, a) => [
        ['Rates', 'Corporate rate exposure', dollars(-880 * y)],
        ['Offset', 'Short Treasury', dollars(880 * y)],
        ['Spread', bp(x) + ' × −$880/bp', dollars(a)],
        ['Residual', 'Spread sensitivity', '−$880/bp']
      ]
    },
    equity: {
      book: 'Expiry settlement', variable: 'Expiry levels',
      presets: [['At strike', 100], ['Break even', (x, y) => 100 + y], ['At $115', 115]],
      lines: (x, y) => [
        ['10:16:04', 'Fund', 'Price one 100 call through earnings, please.'],
        ['10:16:09', 'Options', `${usd(y, 2)} per share offered. ${usd(y * 100)} for the contract.`],
        ['10:16:11', 'Fund', 'Mine. Buying one.'],
        ['Expiry', 'Sales', `The stock closed at ${usd(x, 2)}. What’s the buyer’s result after premium?`]
      ],
      ledger: (x, y, a, b) => [
        ['Trade', 'Premium per contract', dollars(-100 * y)],
        ['Expiry', 'Value per share', usd(b / 100, 2)],
        ['Gross', '100 shares', dollars(b)],
        ['Net', 'Per share after premium', signed(a / 100, 2, '$')]
      ]
    },
    commodities: {
      book: 'Refiner cash flows', variable: 'Cargo pricing',
      presets: [['At benchmark', null, 0], ['$3 premium', null, 3], ['$2 discount', null, -2]],
      lines: (x, y) => [
        ['08:45:01', 'Refiner', 'Buying 10,000 barrels next month. Can we fix the WTI leg?'],
        ['08:45:26', 'Oil', 'Ten contracts, 1,000 barrels each, at $72.00. Want them?'],
        ['08:45:31', 'Refiner', 'Yes. Buy ten.'],
        ['08:45:40', 'Oil', 'Done: bought ten at $72.00. The local differential is still open.'],
        ['+1 month', 'Broker', `Closed the ten at ${usd(x, 2)}.`],
        ['Delivery', 'Refiner', `Cargo priced at ${usd(x + y, 2)} a barrel. What’s our effective cost?`]
      ],
      ledger: (x, y, a, b) => [
        ['WTI', '10 contracts × 1,000 bbl', usd(x, 2) + '/bbl'],
        ['Basis', 'Local differential', signed(y, 2, '$') + '/bbl'],
        ['Invoice', 'Local crude', usd(b, 2) + '/bbl'],
        ['Offset', 'Futures cost adjustment', signed(72 - x, 2, '$') + '/bbl']
      ]
    },
    macro: {
      book: 'Meeting outcomes', variable: 'Research view',
      presets: [['Certain hold', 0], ['Match market', (x, y) => y], ['Certain hike', 100]],
      lines: (x, y) => [
        ['08:31:07', 'PM', 'Two paths at the next meeting. Hold or hike 25. What’s priced?'],
        ['08:31:42', 'Rates', `${y}% chance of a hike. That’s ${n(y / 4, 2)} bp of tightening.`],
        ['08:32:15', 'Research', `We have a ${x}% chance of a hike and ${100 - x}% on a hold.`],
        ['08:32:22', 'PM', 'Show me the surprise in each outcome.']
      ],
      ledger: (x, y) => [
        ['Hold', `${100 - x}% research probability`, signed(-y / 4, 2) + ' bp'],
        ['Hike', `${x}% research probability`, signed(25 - y / 4, 2) + ' bp'],
        ['Hold × p', 'Weighted surprise', signed(-y / 4 * (100 - x) / 100, 3) + ' bp'],
        ['Hike × p', 'Weighted surprise', signed((25 - y / 4) * x / 100, 3) + ' bp']
      ]
    }
  };
  const style = `<style>
    .desk-view.stack{gap:12px}
    .desk-view .desk-title{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 18px}
    .desk-view .desk-title h2{font-size:17px}
    .desk-view .desk-title .kicker{margin-left:auto}
    .desk-view .desk-case{min-width:0;gap:10px}
    .desk-view .desk-quote{font:600 12px/1.5 var(--mono);color:var(--accent)}
    .desk-view .desk-number{font:600 clamp(20px,2vw,26px)/1.2 var(--mono);letter-spacing:-.035em}
    .desk-view .desk-tape{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(350px,1fr);border-block:1px solid var(--line)}
    .desk-view .desk-ticket{min-width:0}
    .desk-view .desk-ticket+.desk-ticket{border-left:1px solid var(--line)}
    .desk-view .desk-ticket h3{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;background:var(--soft);padding:6px 10px;font:600 11px var(--mono);color:var(--text);text-transform:uppercase;letter-spacing:.05em}
    .desk-view .desk-row{display:grid;grid-template-columns:75px 83px 1fr;padding:6px 10px;column-gap:10px;font:12px/1.45 var(--mono);align-items:baseline}
    .desk-view .desk-row span:first-child{color:var(--muted)}
    .desk-view .desk-chat .desk-row span:nth-child(2){color:var(--blue);font-weight:600}
    .desk-view .desk-chat .desk-row span:last-child{font:13px/1.4 Arial,sans-serif}
    .desk-view .desk-ledger .desk-row{grid-template-columns:68px 1fr auto}
    .desk-view .desk-ledger .desk-row+.desk-row{border-top:1px solid var(--line)}
    .desk-view .desk-ledger .desk-row span:last-child{font-weight:600}
    .desk-view .desk-choice{display:flex;gap:5px;flex-wrap:wrap}
    .desk-view .desk-choice button{padding:5px 8px;font:12px var(--mono)}
    .desk-view .desk-choice button[aria-pressed=true]{color:var(--accent);border-color:var(--accent)}
    .desk-view .desk-row>span{overflow-wrap:anywhere}
    @media(max-width:930px){.desk-view .desk-tape{grid-template-columns:1fr}.desk-view .desk-ticket+.desk-ticket{border-left:0;border-top:1px solid var(--line)}}
    @media(max-width:570px){.desk-view .desk-row,.desk-view .desk-ledger .desk-row{grid-template-columns:auto 1fr;gap:2px 10px;padding:6px 3px}.desk-view .desk-chat .desk-row span:last-child{grid-column:1/-1}.desk-view .desk-ledger .desk-row span:nth-child(2){grid-row:2;grid-column:1/-1;color:var(--muted);font-size:11px}.desk-view .desk-ledger .desk-row span:last-child{text-align:right}.desk-view .desk-title .kicker{margin-left:0}}
    .desk-view .desk-legend{font:11px var(--mono);color:var(--muted);display:flex;flex-wrap:wrap;gap:7px 16px}
    .desk-view .desk-key:before{content:'';display:inline-block;width:16px;vertical-align:middle;margin-right:6px;border-top:2px solid var(--accent)}
    .desk-view .desk-key+.desk-key:before{border-top:2px dashed var(--blue)}
    .desk-view .desk-plot{min-width:0;cursor:crosshair;touch-action:pan-y}
    .desk-view .desk-plot svg{display:block;overflow:visible}
    .desk-view .desk-controls{display:grid;align-content:start;min-width:0;gap:13px}
    .desk-view .desk-controls input{width:100%;margin:3px 0;min-width:0;cursor:pointer}
    .desk-view .desk-controls output{color:var(--accent);font:600 14px var(--mono)}
    .desk-view .desk-controls .between{gap:5px 10px}
    .desk-view .desk-field{display:grid;gap:5px;min-width:0}
    .desk-view .desk-bounds{color:var(--muted);font:11px var(--mono)}
    .desk-view .desk-reads{display:flex;gap:10px 16px;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:10px}
    .desk-view .desk-reads>div{flex:1 0 auto;display:grid;gap:3px}
    .desk-view .desk-reads strong{font:600 16px var(--mono)}
    .desk-view .desk-day{display:grid;grid-template-columns:55px 1fr;gap:10px;padding-block:7px;border-bottom:1px solid var(--line)}
    .desk-view .desk-info{border-top:1px solid var(--line);padding-top:8px}
    .desk-view .desk-context{gap:10px}
    .desk-view .desk-context strong{font-size:13px}
    .desk-view .desk-context h3{font:600 12px var(--mono);text-transform:uppercase;letter-spacing:.05em}
    .desk-view .desk-ref{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap}
    .desk-view .desk-info{display:grid;gap:6px}
    .desk-view details summary{cursor:pointer}
    .desk-view details p{margin-top:8px}
    .desk-view .desk-axis{font:11px var(--mono);color:var(--muted);text-align:center}
    @media(max-width:950px){.desk-view .desk-controls{gap:14px;grid-template-columns:1fr 1fr}.desk-view .desk-controls>:not(.desk-field){grid-column:1/-1}}
    @media(max-width:570px){.desk-view .desk-controls{grid-template-columns:1fr}.desk-view .desk-day{grid-template-columns:45px 1fr}.desk-view .desk-reads strong{font-size:14px}}
  </style>`;

  // The chart traces the full range of the first control while keeping the second fixed.
  function plot(d, x, y, width) {
    const [axis, min, max, , , format, brief = format] = d.axes[0];
    const ticks = d.tick || moneyAxis;
    const w = Math.max(242, width || 600), h = w < 450 ? 178 : 213;
    const pad = { left: 63, right: 12, top: 12, bottom: 31 };
    const len = w - pad.left - pad.right;
    const data = Array.from({ length: 81 }, (_, i) => d.values(min + (max - min) * i / 80, y));
    const high = Math.max(...data.flat()), low = Math.min(...data.flat());
    const range = Math.max(high - low, 1);
    const top = high + range * 0.06 + (high === low ? 1 : 0);
    const bottom = low - range * 0.06 - (high === low ? 1 : 0);
    const sx = v => pad.left + len * ((v - min) / (max - min));
    const sy = v => pad.top + (h - pad.top - pad.bottom) * (top - v) / (top - bottom);
    const line = (x1, y1, x2, y2, color, extra = '') =>
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" ${extra}/>`;
    const label = (xPos, yPos, content, anchor) =>
      `<text x="${xPos}" y="${yPos}" fill="var(--muted)" text-anchor="${anchor}">${M.esc(content)}</text>`;
    const result = d.values(x, y);
    let svg = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${axis} versus ${d.key}. ${format(x)} gives ${(d.result || dollars)(result[0])}." style="font:11px var(--mono)">`;
    const layers = new Set([high === low ? high + 1 : high, high === low ? low - 1 : low]);
    if (low <= 0 && high >= 0) {
      layers.add(0);
      if (high - low > 0 && high / range > .45) layers.add(high / 2);
      if (high - low > 0 && -low / range > .45) layers.add(low / 2);
    } else {
      layers.add((high + low) / 2);
    }
    for (const level of [...layers].sort((a, b) => Math.abs(b) - Math.abs(a))) {
      if (level !== 0 && low <= 0 && high >= 0 && Math.abs(sy(level) - sy(0)) < 15) continue;
      svg += line(sx(min), sy(level), sx(max), sy(level), level === 0 ? 'var(--muted)' : 'var(--line)');
      svg += label(pad.left - 9, sy(level) + 4, ticks(level), 'end');
    }
    const intervals = w > 540 ? 4 : 2;
    for (let i = 0; i <= intervals; i++) {
      const v = min + (max - min) * i / intervals;
      svg += label(sx(v), h - 8, brief(v), i === 0 ? 'start' : i === intervals ? 'end' : 'middle');
    }
    svg += line(sx(x), pad.top, sx(x), h - pad.bottom, 'var(--accent)', 'stroke-dasharray="3 4" opacity=".65"');
    for (let j = 0; j < d.series.length; j++) {
      const color = j ? 'var(--blue)' : 'var(--accent)';
      const points = data.map((v, i) => (pad.left + len * i / 80).toFixed(1) + ',' + sy(v[j]).toFixed(2)).join(' ');
      if (j === 0) {
        const base = sy(Math.max(low, Math.min(high, 0)));
        svg += `<polygon points="${sx(min)},${base} ${points} ${sx(max)},${base}" fill="var(--accent)" opacity=".08"/>`;
      }
      svg += `<polyline points="${points}" stroke="${color}" stroke-width="${j ? 1.6 : 2.6}" fill="none" ${j ? 'stroke-dasharray="5 5"' : ''}/>`;
    }
    result.forEach((v, i) => {
      const color = i ? 'var(--blue)' : 'var(--accent)';
      svg += `<circle cx="${sx(x)}" cy="${sy(v)}" r="${i ? 3 : 5}" fill="${color}" stroke="var(--panel)" stroke-width="1.5"/>`;
    });
    return svg + '</svg>';
  }

  M.register('desks', function (root, param) {
    const selected = Object.hasOwn(cases, param) ? param : 'rates';
    const d = cases[selected];
    const ticket = tape[selected];
    const rows = entries => entries.map(entry =>
      `<div class="desk-row">${entry.map(value => `<span>${M.esc(value)}</span>`).join('')}</div>`).join('');
    const field = ([title, min, max, step, initial, fmt], i) => `<div class="desk-field">
      <div class="between"><label for="desk-control-${i}">${title}</label><output for="desk-control-${i}"></output></div>
      <input type="range" id="desk-control-${i}" min="${min}" max="${max}" step="${step}" value="${initial}">
      <div class="between desk-bounds"><span>${fmt(min)}</span><span>${fmt(max)}</span></div>
    </div>`;
    const info = ([term, definition]) => `<div class="desk-info"><strong>${term}</strong><p class="small muted">${definition}</p></div>`;
    root.innerHTML = style + `<div class="stack desk-view">
      <div class="tabs" role="group" aria-label="Trading desks">
        ${Object.entries(cases).map(([id, desk]) => `<button type="button" data-desk="${id}" class="${selected === id ? 'active' : ''}" aria-pressed="${selected === id}">${desk.tab}</button>`).join('')}
      </div>
      <div class="desk-title">
        <h2>${d.title}</h2><div class="desk-quote">${d.quote}</div><span class="kicker">${d.city} · Simulation</span>
      </div>
      <div class="desk-tape">
        <section class="desk-ticket">
          <h3>${selected === 'macro' ? 'Morning meeting' : 'Desk messages'}<span class="muted">${d.city}</span></h3>
          <div class="desk-chat"></div>
        </section>
        <section class="desk-ticket">
          <h3>${ticket.book}<span class="muted">${selected === 'em' ? 'IDR' : selected === 'macro' ? 'vs pricing' : 'USD'}</span></h3>
          <div class="desk-ledger"></div>
        </section>
      </div>
      <div class="layout">
        <section class="panel stack desk-case">
          <div class="between"><h3>${d.key}</h3><strong class="desk-number" aria-live="polite"></strong></div>
          <div class="desk-legend">${d.series.map(name => `<span class="desk-key">${name}</span>`).join('')}</div>
          <figure><div class="desk-plot"></div><figcaption class="desk-axis">${d.axes[0][0]} · Drag to reprice</figcaption></figure>
          <div class="desk-reads"></div>
        </section>
        <section class="panel desk-controls">
          <div class="between"><h3>${ticket.variable}</h3><button class="plain" type="button" data-desk-reset>Reset</button></div>
          <div class="desk-choice" role="group" aria-label="${ticket.variable} presets">
            ${ticket.presets.map(([name], i) => `<button type="button" data-preset="${i}">${name}</button>`).join('')}
          </div>
          ${d.axes.map(field).join('')}
          <p class="desk-reason small"></p>
          <details class="small muted"><summary>Pricing assumptions</summary><p>${d.method}</p></details>
        </section>
      </div>
      <div class="grid2">
        <section class="panel stack desk-context">
          <div class="between"><h3>${d.tab} shift</h3><span class="kicker">${d.city} · Example</span></div>
          <div>${d.day.map(([hour, task]) => `<div class="desk-day"><span class="mono accent small">${hour}</span><p class="desk-event small">${task}</p></div>`).join('')}</div>
          ${info([selected === 'macro' ? 'Mandate' : 'Client flow', d.clients])}
        </section>
        <section class="panel stack desk-context">
          <h3>${d.tab} conventions</h3>
          ${d.terms.map(info).join('')}
          ${info(['Residual risk', d.risk])}
        </section>
      </div>
      <div class="desk-ref small">
        <div class="row"><span class="kicker">Sources</span>${d.links.map(([name, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`).join('')}</div>
        <a href="#labs/${d.lab[0]}">Explore ${d.lab[1]} →</a>
      </div>
    </div>`;
    const find = selector => root.querySelector(selector);
    const inputs = Array.from(root.querySelectorAll('.desk-controls input'));
    const outputs = root.querySelectorAll('.desk-controls output');
    const chart = find('.desk-plot');
    const metric = find('.desk-number');
    const reason = find('.desk-reason');
    const reads = find('.desk-reads');
    const ledger = find('.desk-ledger');
    const chat = find('.desk-chat');
    const presets = Array.from(root.querySelectorAll('.desk-choice button'));
    const getPreset = i => {
      const [x, y] = inputs.map(input => input.valueAsNumber);
      const [, left, right] = ticket.presets[i];
      return [typeof left === 'function' ? left(x, y) : left ?? x, right ?? y];
    };
    const draw = () => {
      const [x, y] = inputs.map(input => input.valueAsNumber);
      const [a, b] = d.values(x, y);
      ledger.innerHTML = rows(ticket.ledger(x, y, a, b));
      chat.innerHTML = rows(ticket.lines(x, y));
      presets.forEach((button, i) => {
        const [u, v] = getPreset(i);
        button.setAttribute('aria-pressed', String(x === u && y === v));
      });
      inputs.forEach((el, i) => {
        const value = d.axes[i][5](el.valueAsNumber);
        outputs[i].textContent = value;
        el.setAttribute('aria-valuetext', value);
      });
      metric.textContent = (d.result || dollars)(a);
      const neutral = selected === 'commodities' || selected === 'macro' || Math.abs(a) < .01;
      metric.className = 'desk-number ' + (neutral ? 'accent' : a > 0 ? 'up' : 'down');
      reason.textContent = d.explain(x, y, a, b);
      reads.innerHTML = d.reads(x, y, a, b).map(([k, v]) =>
        `<div><span class="small muted">${k}</span><strong>${v}</strong></div>`).join('');
      chart.innerHTML = plot(d, x, y, chart.clientWidth);
    };
    root.querySelectorAll('[data-desk]').forEach(btn => btn.addEventListener('click', () => {
      if (btn.dataset.desk !== selected) M.go('desks', btn.dataset.desk);
    }));
    inputs.forEach(input => input.addEventListener('input', draw));
    presets.forEach((button, i) => button.addEventListener('click', () => {
      const next = getPreset(i);
      inputs.forEach((input, j) => { input.value = next[j]; });
      draw();
    }));
    find('[data-desk-reset]').addEventListener('click', () => {
      inputs.forEach(input => { input.value = input.defaultValue; });
      draw();
    });
    function move(e) {
      const box = chart.getBoundingClientRect();
      const [ , min, max, step] = d.axes[0];
      const width = Math.max(242, chart.clientWidth);
      const fraction = ((e.clientX - box.left) * width / box.width - 63) / (width - 75);
      inputs[0].value = min + Math.round(Math.max(0, Math.min(1, fraction)) * (max - min) / step) * step;
      draw();
    }
    chart.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      chart.setPointerCapture(e.pointerId);
      move(e);
    });
    chart.addEventListener('pointermove', e => {
      if (chart.hasPointerCapture(e.pointerId)) move(e);
    });
    draw();
    const resize = new ResizeObserver(draw);
    resize.observe(chart);
    return () => resize.disconnect();
  });
})();

(function () {
  "use strict";
  const M = window.Markets;
  // Daily reference observations, ISO date and level. EUR/CHF = DEXUSEU × DEXSZUS, rounded to 4 decimals.
  // Each story pairs the day's observation with a headline and a separate interpretation.
  const episodes = [
    {
      year: "1997",
      short: "Asia",
      name: "Asian financial crisis",
      desk: "Emerging markets",
      pair: "USD/THB",
      units: "Thai baht per US dollar",
      dp: 2,
      series: ["DEXTHUS"],
      refs: [
        ["IMF chronology","https://www.imf.org/external/pubs/ft/op/opfinsec/op188.pdf#page=9"],
        ["Thailand agreement","https://www.imf.org/en/news/articles/2015/09/14/01/49/pr9737"],
        ["Federal Reserve History","https://www.federalreservehistory.org/essays/asian-financial-crisis/"]
      ],
      events: [
        ["1997-07-01","Pressure on the baht","Thailand has spent reserves defending its exchange rate. Local borrowers earn baht while servicing loans in dollars.","A stable exchange rate kept the cost of those loans predictable. A weaker baht would raise each payment in local currency."],
        ["1997-07-02","Thailand floats its currency","Thailand moves to a managed float. One dollar buys 30.18 baht in the New York observation, up from 24.52 the day before.","A $1m payment now costs an additional ฿5.66m at those reference rates. The dollar amount owed has stayed fixed."],
        ["1997-07-11","Pressure reaches the rupiah","Indonesia widens the rupiah’s trading band. The Philippines also gives the peso more room to move.","A regional desk needs to separate each borrower’s dollar debts from its dollar revenues. An exporter can have a natural hedge."],
        ["1997-08-14","Indonesia removes its band","Bank Indonesia lets the rupiah float. The baht is still under pressure, at 31.60 per dollar.","A currency move can become a credit problem. A borrower without dollar income may need more local cash just as lenders withdraw."],
        ["1997-08-20","IMF approves Thai credit","The IMF approves a standby credit of about $3.9bn for Thailand over 34 months.","Official funding helps meet external payments. Individual companies still face their own repayment schedules and exchange losses."],
        ["1997-08-29","Baht reaches 34.50","The dollar now buys almost 10 more baht than on July 1. The region’s currency pressures have outlasted the initial float.","A dollar invoice has risen about 41% in baht terms. Inverting the quote shows a smaller percentage fall in the dollar value of one baht."]
      ],
      history: [
        ["1997-06-16",24], ["1997-06-17",22.75], ["1997-06-18",23.8], ["1997-06-19",25.2], ["1997-06-20",24.3],
        ["1997-06-23",25.1], ["1997-06-24",25.2], ["1997-06-25",25.35], ["1997-06-26",25.4], ["1997-06-27",25.3],
        ["1997-06-30",25.15], ["1997-07-01",24.52], ["1997-07-02",30.18], ["1997-07-03",29], ["1997-07-07",28.9],
        ["1997-07-08",28.92], ["1997-07-09",29.1], ["1997-07-10",29.04], ["1997-07-11",30.15], ["1997-07-14",29.8],
        ["1997-07-15",30.1], ["1997-07-16",29.9], ["1997-07-17",30.7], ["1997-07-18",31], ["1997-07-21",30.6],
        ["1997-07-22",30.9], ["1997-07-23",31.65], ["1997-07-24",31.8], ["1997-07-25",32.25], ["1997-07-28",32.02],
        ["1997-07-29",31.4], ["1997-07-30",31.8], ["1997-07-31",32.3], ["1997-08-01",32.2], ["1997-08-04",31.7],
        ["1997-08-05",31.4], ["1997-08-06",31.05], ["1997-08-07",31], ["1997-08-08",31.05], ["1997-08-11",31.25],
        ["1997-08-12",31.45], ["1997-08-13",31.35], ["1997-08-14",31.6], ["1997-08-15",31.97], ["1997-08-18",32.6],
        ["1997-08-19",32.65], ["1997-08-20",32.4], ["1997-08-21",32.9], ["1997-08-22",33.65], ["1997-08-25",33.7],
        ["1997-08-26",33.65], ["1997-08-27",33.9], ["1997-08-28",34.4], ["1997-08-29",34.5]
      ]
    },
    {
      year: "2008",
      short: "Lehman",
      name: "Lehman Brothers fails",
      desk: "Money markets",
      pair: "3M US bill",
      units: "Treasury bill discount rate",
      dp: 2,
      rate: true,
      series: ["DTB3"],
      refs: [
        ["Federal Reserve History","https://www.federalreservehistory.org/essays/support-for-specific-institutions"],
        ["Fed liquidity facility","https://www.federalreserve.gov/newsevents/pressreleases/monetary20080919a.htm"]
      ],
      events: [
        ["2008-09-12","Dealer funding comes under stress","Lehman’s primary dealer has $18.5bn outstanding under the Fed’s Term Securities Lending Facility as the week ends.","The TSLF lent dealers Treasury securities against less liquid collateral; a dealer could then raise cash by financing those Treasuries in repo. On a funding desk, collateral quality determines how much cash a firm can raise overnight."],
        ["2008-09-15","Lehman files for bankruptcy","Weekend talks fail to find a buyer. Lehman Brothers Holdings files for bankruptcy early Monday. The three-month bill rate falls 43 basis points from Friday.","Investors pay up for short government paper. Any firm relying on unsecured lenders now has to show how it can refinance."],
        ["2008-09-16","A money fund breaks the buck","Losses on Lehman commercial paper push a major money market fund below its usual $1 share value. The Fed also authorizes support for AIG.","Redemptions force funds to raise cash. Corporate borrowers can lose a source of short-term funding even when their own credit is unchanged."],
        ["2008-09-17","Bill rate approaches zero","The three-month Treasury bill discount rate reaches 0.03% as withdrawals spread through money funds.","The 143 bp fall since Friday is consistent with a rush into government bills, though one price series cannot isolate a single cause. Corporate funding can get more expensive at the same time."],
        ["2008-09-19","Fed backs money fund liquidity","The Fed announces loans to help banks buy high-quality asset-backed commercial paper from money market funds.","Funds gain another route to cash for redemptions. This reduces pressure to sell other holdings into thin markets."],
        ["2008-09-22","Bill rates rebound","The three-month rate returns to 1.29%, up 126 bp from September 17 in just three trading sessions.","The scarcity premium on bills has faded. Unsecured funding spreads and counterparty limits still need separate checks."]
      ],
      history: [
        ["2008-09-02",1.69], ["2008-09-03",1.67], ["2008-09-04",1.66], ["2008-09-05",1.65], ["2008-09-08",1.69],
        ["2008-09-09",1.63], ["2008-09-10",1.62], ["2008-09-11",1.58], ["2008-09-12",1.46], ["2008-09-15",1.03],
        ["2008-09-16",0.84], ["2008-09-17",0.03], ["2008-09-18",0.23], ["2008-09-19",0.97], ["2008-09-22",1.29]
      ]
    },
    {
      year: "2013",
      short: "Taper",
      name: "The taper tantrum",
      desk: "US rates",
      pair: "10Y Treasury",
      units: "US constant maturity yield",
      dp: 2,
      rate: true,
      series: ["DGS10"],
      refs: [
        ["Fed retrospective","https://www.federalreserve.gov/newsevents/speech/fischer20170417a.htm"],
        ["September decision","https://www.federalreserve.gov/newsevents/pressreleases/monetary20130918a.htm"],
        ["December decision","https://www.federalreserve.gov/newsevents/pressreleases/monetary20131218a.htm"]
      ],
      events: [
        ["2013-05-21","Ten-year yield below 2%","The Fed is buying Treasuries and agency mortgage securities. The 10-year Treasury yields 1.94% ahead of congressional testimony.","A bond desk is exposed to two different decisions. The Fed can slow its purchases while keeping short rates low."],
        ["2013-05-22","Bernanke signals slower purchases","During congressional questions, Ben Bernanke discusses the possibility of moderating purchases if the economy improves. The 10-year yield rises 9 bp.","Investors can reprice future demand for bonds as soon as guidance shifts. The change in purchase volumes can come months later."],
        ["2013-06-19","A conditional timeline emerges","At the June press conference, Bernanke describes how purchases could slow later in the year. The 10-year yield moves from 2.20% to 2.33%.","Investors who expected buying to last longer have reason to cut exposure. Leveraged positions can magnify the response."],
        ["2013-06-24","Selling continues","The 10-year reaches 2.57%, another 24 bp above the June 19 level. The repricing extends beyond the announcement.","At a modified duration of eight years, a 24 bp rise implies roughly a 1.9% price loss before convexity and interest income."],
        ["2013-09-18","Fed leaves buying unchanged","The Fed maintains monthly purchases of $45bn in Treasuries and $40bn in agency mortgage securities. The yield drops 17 bp on the day.","An unchanged policy can move prices sharply if traders expected a reduction. Short positions lose when yields fall."],
        ["2013-12-18","The first taper is announced","The Fed announces that January purchases will total $75bn, down from $85bn. The federal funds target range stays at 0–0.25%.","The 10-year rises just 4 bp on the day. Much of the argument over lower purchases had played out before the decision."]
      ],
      history: [
        ["2013-05-01",1.66], ["2013-05-02",1.66], ["2013-05-03",1.78], ["2013-05-06",1.8], ["2013-05-07",1.82],
        ["2013-05-08",1.81], ["2013-05-09",1.81], ["2013-05-10",1.9], ["2013-05-13",1.92], ["2013-05-14",1.96],
        ["2013-05-15",1.94], ["2013-05-16",1.87], ["2013-05-17",1.95], ["2013-05-20",1.97], ["2013-05-21",1.94],
        ["2013-05-22",2.03], ["2013-05-23",2.02], ["2013-05-24",2.01], ["2013-05-28",2.15], ["2013-05-29",2.13],
        ["2013-05-30",2.13], ["2013-05-31",2.16], ["2013-06-03",2.13], ["2013-06-04",2.14], ["2013-06-05",2.1],
        ["2013-06-06",2.08], ["2013-06-07",2.17], ["2013-06-10",2.22], ["2013-06-11",2.2], ["2013-06-12",2.25],
        ["2013-06-13",2.19], ["2013-06-14",2.14], ["2013-06-17",2.19], ["2013-06-18",2.2], ["2013-06-19",2.33],
        ["2013-06-20",2.41], ["2013-06-21",2.52], ["2013-06-24",2.57], ["2013-06-25",2.6], ["2013-06-26",2.55],
        ["2013-06-27",2.49], ["2013-06-28",2.52], ["2013-07-01",2.5], ["2013-07-02",2.48], ["2013-07-03",2.52],
        ["2013-07-05",2.73], ["2013-07-08",2.65], ["2013-07-09",2.65], ["2013-07-10",2.7], ["2013-07-11",2.6],
        ["2013-07-12",2.61], ["2013-07-15",2.57], ["2013-07-16",2.55], ["2013-07-17",2.52], ["2013-07-18",2.56],
        ["2013-07-19",2.5], ["2013-07-22",2.5], ["2013-07-23",2.53], ["2013-07-24",2.61], ["2013-07-25",2.61],
        ["2013-07-26",2.58], ["2013-07-29",2.61], ["2013-07-30",2.63], ["2013-07-31",2.6], ["2013-08-01",2.74],
        ["2013-08-02",2.63], ["2013-08-05",2.67], ["2013-08-06",2.67], ["2013-08-07",2.61], ["2013-08-08",2.58],
        ["2013-08-09",2.57], ["2013-08-12",2.61], ["2013-08-13",2.71], ["2013-08-14",2.71], ["2013-08-15",2.77],
        ["2013-08-16",2.84], ["2013-08-19",2.88], ["2013-08-20",2.82], ["2013-08-21",2.87], ["2013-08-22",2.9],
        ["2013-08-23",2.82], ["2013-08-26",2.79], ["2013-08-27",2.72], ["2013-08-28",2.78], ["2013-08-29",2.75],
        ["2013-08-30",2.78], ["2013-09-03",2.86], ["2013-09-04",2.9], ["2013-09-05",2.98], ["2013-09-06",2.94],
        ["2013-09-09",2.9], ["2013-09-10",2.96], ["2013-09-11",2.93], ["2013-09-12",2.92], ["2013-09-13",2.9],
        ["2013-09-16",2.88], ["2013-09-17",2.86], ["2013-09-18",2.69], ["2013-09-19",2.76], ["2013-09-20",2.75],
        ["2013-09-23",2.72], ["2013-09-24",2.67], ["2013-09-25",2.63], ["2013-09-26",2.66], ["2013-09-27",2.64],
        ["2013-09-30",2.64], ["2013-10-01",2.66], ["2013-10-02",2.63], ["2013-10-03",2.62], ["2013-10-04",2.66],
        ["2013-10-07",2.65], ["2013-10-08",2.66], ["2013-10-09",2.68], ["2013-10-10",2.71], ["2013-10-11",2.7],
        ["2013-10-15",2.75], ["2013-10-16",2.69], ["2013-10-17",2.61], ["2013-10-18",2.6], ["2013-10-21",2.63],
        ["2013-10-22",2.54], ["2013-10-23",2.51], ["2013-10-24",2.53], ["2013-10-25",2.53], ["2013-10-28",2.54],
        ["2013-10-29",2.53], ["2013-10-30",2.55], ["2013-10-31",2.57], ["2013-11-01",2.65], ["2013-11-04",2.63],
        ["2013-11-05",2.69], ["2013-11-06",2.67], ["2013-11-07",2.63], ["2013-11-08",2.77], ["2013-11-12",2.8],
        ["2013-11-13",2.75], ["2013-11-14",2.69], ["2013-11-15",2.71], ["2013-11-18",2.67], ["2013-11-19",2.71],
        ["2013-11-20",2.8], ["2013-11-21",2.79], ["2013-11-22",2.75], ["2013-11-25",2.74], ["2013-11-26",2.71],
        ["2013-11-27",2.74], ["2013-11-29",2.75], ["2013-12-02",2.81], ["2013-12-03",2.79], ["2013-12-04",2.84],
        ["2013-12-05",2.88], ["2013-12-06",2.88], ["2013-12-09",2.86], ["2013-12-10",2.81], ["2013-12-11",2.86],
        ["2013-12-12",2.89], ["2013-12-13",2.88], ["2013-12-16",2.89], ["2013-12-17",2.85], ["2013-12-18",2.89]
      ]
    },
    {
      year: "2015",
      short: "Franc",
      name: "The Swiss franc floor breaks",
      desk: "G10 currencies",
      pair: "EUR/CHF",
      units: "Swiss francs per euro",
      dp: 4,
      series: ["DEXUSEU","DEXSZUS"],
      refs: [
        ["SNB chronology","https://www.snb.ch/en/the-snb/organisation/history/geld-und-waehrungspolitische-chronik"],
        ["SNB decision","https://www.snb.ch/public/asset/en/www-snb-ch/publications/communication/press-releases/2015/pre_20150115/publications0_en/pre_20150115.en.pdf"]
      ],
      events: [
        ["2014-12-18","SNB announces negative rates","The Swiss National Bank plans to charge 0.25% on qualifying sight deposits from January 22. It aims to reduce demand for francs and support its CHF 1.20 floor per euro.","The floor limits how far the euro can fall against the franc while the central bank is willing to defend it."],
        ["2015-01-14","Euro trades near the floor","The euro buys approximately CHF 1.2009 at the New York reference rates. Recent daily observations cluster just above 1.20.","Risk estimates based on recent volatility can miss the size of a jump if the policy itself changes."],
        ["2015-01-15","SNB drops the 1.20 floor","The SNB ends its minimum exchange rate and revises the planned deposit rate to −0.75%. The franc surges.","The euro buys roughly 14% fewer francs than yesterday. A stop order could fill far from its trigger if bids disappear between prices."],
        ["2015-01-16","Franc passes parity","A euro now buys less than one franc at the New York observation. The cross rate falls further despite the lower planned Swiss deposit rate.","A Swiss exporter collecting euros receives fewer francs to cover local payroll. Unhedged sales proceeds lose value."],
        ["2015-01-22","Negative rate takes effect","The −0.75% rate takes effect on qualifying sight deposits. EUR/CHF remains below parity at the reference observation.","The cost of holding francs is an annual rate. A large one-day spot move can outweigh many months of that cost."],
        ["2015-01-30","Euro recovers some ground","The euro is back above parity at about CHF 1.04, still well below the old floor.","A partial recovery helps positions that survived. Forced exits during a gap lock in the prices that were available at the time."]
      ],
      history: [
        ["2014-12-08",1.2019], ["2014-12-09",1.2018], ["2014-12-10",1.2027], ["2014-12-11",1.201], ["2014-12-12",1.201],
        ["2014-12-15",1.2011], ["2014-12-16",1.2009], ["2014-12-17",1.2008], ["2014-12-18",1.2038], ["2014-12-19",1.2029],
        ["2014-12-22",1.2031], ["2014-12-23",1.2024], ["2014-12-24",1.2023], ["2014-12-29",1.203], ["2014-12-30",1.2028],
        ["2014-12-31",1.2021], ["2015-01-02",1.202], ["2015-01-05",1.2012], ["2015-01-06",1.201], ["2015-01-07",1.2009],
        ["2015-01-08",1.2011], ["2015-01-09",1.2009], ["2015-01-12",1.2009], ["2015-01-13",1.2009], ["2015-01-14",1.2009],
        ["2015-01-15",1.0357], ["2015-01-16",0.9776], ["2015-01-20",1.0115], ["2015-01-21",0.9958], ["2015-01-22",0.9905],
        ["2015-01-23",0.988], ["2015-01-26",1.0147], ["2015-01-27",1.0281], ["2015-01-28",1.027], ["2015-01-29",1.0433],
        ["2015-01-30",1.0398]
      ]
    },
    {
      year: "2020",
      short: "Covid",
      name: "Covid and the dash for cash",
      desk: "Treasury liquidity",
      pair: "10Y Treasury",
      units: "US constant maturity yield",
      dp: 2,
      rate: true,
      series: ["DGS10"],
      refs: [
        ["Fed market review","https://www.federalreserve.gov/monetarypolicy/2020-06-mpr-part2.htm"],
        ["March 23 statement","https://www.federalreserve.gov/newsevents/pressreleases/monetary20200323b.htm"]
      ],
      events: [
        ["2020-02-28","Demand for safety builds","As the Covid outbreak spreads, the 10-year Treasury yield falls from 1.55% on February 18 to 1.13%.","Rising Treasury prices cushion losses elsewhere for investors holding long-term government debt."],
        ["2020-03-09","Treasury yield falls to 0.54%","The New York Fed increases the size of its repo operations to support short-term funding markets. The 10-year yield is down 59 bp from February 28.","Repo lets dealers raise cash against securities. Dealers still need the capacity to absorb bonds from clients who want to sell."],
        ["2020-03-12","Cash demand overtakes safety","The 10-year yield rebounds to 0.88%. Investors needing cash are selling longer-dated Treasuries alongside riskier holdings.","A bond can be sound credit and still be hard to sell in size. A wider bid–ask spread raises the cost of immediate execution."],
        ["2020-03-16","Fed purchases begin to expand","On Sunday the Fed directed purchases of at least $500bn in Treasuries and $200bn in agency mortgage securities. Monday’s 10-year yield is 0.73%.","Direct purchases move securities off dealer balance sheets. A repo loan leaves the borrower exposed to changes in the bond’s value."],
        ["2020-03-18","The sell-off resumes","The 10-year reaches 1.18%, 64 bp above March 9, even as the economy weakens.","A long Treasury position now adds to losses on falling equities. A hedge based on historical correlations can fail during a rush for cash."],
        ["2020-03-23","Fed moves from minimums to amounts needed","The Fed moves from announced purchase minimums to buying Treasuries and agency mortgage securities in the amounts needed to support smooth market functioning. The yield falls to 0.76%.","To judge whether trading conditions are improving, a desk also watches bid–ask spreads, market depth and the cost of financing inventory."]
      ],
      history: [
        ["2020-02-18",1.55], ["2020-02-19",1.56], ["2020-02-20",1.52], ["2020-02-21",1.46], ["2020-02-24",1.38],
        ["2020-02-25",1.33], ["2020-02-26",1.33], ["2020-02-27",1.3], ["2020-02-28",1.13], ["2020-03-02",1.1],
        ["2020-03-03",1.02], ["2020-03-04",1.02], ["2020-03-05",0.92], ["2020-03-06",0.74], ["2020-03-09",0.54],
        ["2020-03-10",0.76], ["2020-03-11",0.82], ["2020-03-12",0.88], ["2020-03-13",0.94], ["2020-03-16",0.73],
        ["2020-03-17",1.02], ["2020-03-18",1.18], ["2020-03-19",1.12], ["2020-03-20",0.92], ["2020-03-23",0.76]
      ]
    },
    {
      year: "2022",
      short: "Gilts",
      name: "UK gilts and pension funds",
      desk: "Sterling rates",
      pair: "10Y UK gilt",
      units: "Nominal zero-coupon yield",
      dp: 4,
      rate: true,
      series: [],
      refs: [
        ["Bank of England case study","https://www.bankofengland.co.uk/quarterly-bulletin/2023/2023/financial-stability-buy-sell-tools-a-gilt-market-case-study"],
        ["Yield data · IUDMNZC","https://www.bankofengland.co.uk/boeapps/database/fromshowcolumns.asp?CSVF=TN&Datefrom=01%2FJan%2F2022&Dateto=05%2FNov%2F2026&SeriesCodes=IUDSNZC%2CIUDMNZC&UsingCodes=Y&VFD=N&VPD=Y&html.x=yes"]
      ],
      events: [
        ["2022-09-22","Bank Rate rises to 2.25%","The Bank of England raises its policy rate. The 10-year zero-coupon yield stands at about 3.55% ahead of the government’s fiscal statement.","Pension funds use liability-driven investment strategies to offset changes in the value of future payments. Leveraged hedges require collateral."],
        ["2022-09-23","The mini-budget lands","The government presents the Growth Plan. The 10-year zero-coupon yield climbs about 29 bp on the day.","A fall in gilt prices can trigger margin calls on leveraged positions, even as higher yields reduce the present value of future pension payments."],
        ["2022-09-27","Collateral calls intensify","The 10-year yield rises above 4.43%. Long-dated gilts face heavy selling as leveraged funds seek cash.","If a fund sells gilts to meet a margin call, the sale can push prices down further and trigger another round of collateral calls."],
        ["2022-09-28","The Bank steps in","The Bank of England announces temporary purchases of long-dated conventional gilts. The 10-year zero-coupon yield falls about 38 bp.","The facility gives funds time to raise cash. Its target is longer maturities than the 10-year benchmark shown here."],
        ["2022-10-11","Purchases extend to linkers","The Bank adds index-linked gilts to its operations. Trading in long bonds remains strained.","An inflation hedge can be expensive to unwind if buyers withdraw. A dealer pricing a large sale needs to allow for market impact."],
        ["2022-10-14","Temporary purchases end","The Bank has bought £19.3bn of gilts, including £7.2bn of index-linked debt. The 10-year yield remains above its September 22 level.","A successful liquidity intervention can leave yields elevated. The key change is whether funds can meet cash calls without forced sales."]
      ],
      history: [
        ["2022-09-12",3.1065], ["2022-09-13",3.1928], ["2022-09-14",3.174], ["2022-09-15",3.1921], ["2022-09-16",3.2056],
        ["2022-09-20",3.3364], ["2022-09-21",3.3695], ["2022-09-22",3.5516], ["2022-09-23",3.8426], ["2022-09-26",4.1817],
        ["2022-09-27",4.4341], ["2022-09-28",4.0517], ["2022-09-29",4.121], ["2022-09-30",4.1021], ["2022-10-03",3.9766],
        ["2022-10-04",3.9036], ["2022-10-05",4.0527], ["2022-10-06",4.2134], ["2022-10-07",4.2826], ["2022-10-10",4.5445],
        ["2022-10-11",4.4839], ["2022-10-12",4.5387], ["2022-10-13",4.3034], ["2022-10-14",4.3868]
      ]
    },
    {
      year: "2023",
      short: "SVB",
      name: "Silicon Valley Bank fails",
      desk: "US rates and banks",
      pair: "2Y Treasury",
      units: "US constant maturity yield",
      dp: 2,
      rate: true,
      series: ["DGS2"],
      refs: [
        ["Fed review of SVB","https://www.federalreserve.gov/publications/2023-April-SVB-Executive-Summary.htm"],
        ["Deposit protection","https://www.federalreserve.gov/newsevents/pressreleases/monetary20230312b.htm"],
        ["FOMC decision","https://www.federalreserve.gov/newsevents/pressreleases/monetary20230322a.htm"]
      ],
      events: [
        ["2023-03-08","SVB announces a capital plan","SVB’s parent discloses a $21bn securities sale and a $1.8bn after-tax loss. It seeks another $2.25bn in capital.","Higher rates have lowered the market value of longer-term securities. Selling them for cash turns a valuation loss into a realized loss."],
        ["2023-03-09","Depositors pull over $40bn","Withdrawals accelerate as uninsured depositors rush to move money. The two-year Treasury yield falls 15 bp.","A bank’s ability to meet withdrawals depends on cash and immediately available borrowing. Assets that mature years later cannot settle a wire today."],
        ["2023-03-10","California closes the bank","California regulators close Silicon Valley Bank. The two-year Treasury yield falls another 30 bp to 4.60%.","Stress in bank funding can tighten credit conditions. Rates traders reassess how much additional tightening the Fed might need."],
        ["2023-03-13","Depositors gain access","After Sunday’s joint announcement, SVB depositors can access all their funds. The two-year yield drops 57 bp from Friday.","Deposit protection leaves shareholders and certain unsecured creditors exposed. The same intervention has different effects across a bank’s liabilities."],
        ["2023-03-14","Two-year yield rebounds","The yield rises 17 bp to 4.20% after three consecutive declines. It is still 85 bp below March 8.","A lower expected path for rates can coexist with violent day-to-day moves. The cost of cutting a position depends on the path as well as the endpoint."],
        ["2023-03-22","Fed raises rates by 25 bp","The Fed raises its target range to 4.75–5.00%. The two-year Treasury yields 3.96%, below that range.","The overnight target describes today’s policy. A two-year yield prices a much longer period, including possible future cuts and a term premium."]
      ],
      history: [
        ["2023-02-27",4.78], ["2023-02-28",4.81], ["2023-03-01",4.89], ["2023-03-02",4.89], ["2023-03-03",4.86],
        ["2023-03-06",4.89], ["2023-03-07",5], ["2023-03-08",5.05], ["2023-03-09",4.9], ["2023-03-10",4.6],
        ["2023-03-13",4.03], ["2023-03-14",4.2], ["2023-03-15",3.93], ["2023-03-16",4.14], ["2023-03-17",3.81],
        ["2023-03-20",3.92], ["2023-03-21",4.17], ["2023-03-22",3.96]
      ]
    },
    {
      year: "2024",
      short: "Yen",
      name: "The yen carry trade unwinds",
      desk: "G10 currencies",
      pair: "USD/JPY",
      units: "Japanese yen per US dollar",
      dp: 2,
      series: ["DEXJPUS"],
      refs: [
        ["BIS market review","https://www.bis.org/publications/qr-202409/carry-off-carry-on"],
        ["Bank of Japan decision","https://www.boj.or.jp/en/mopo/mpmdeci/mpr_2024/k240731a.pdf"]
      ],
      events: [
        ["2024-07-10","Dollar buys over 161 yen","One dollar buys ¥161.73. A wide rate gap makes borrowing yen to hold higher-yielding assets attractive.","The borrower owes yen at repayment. If the yen strengthens, the same foreign assets buy fewer yen to pay back that loan."],
        ["2024-07-31","Bank of Japan raises rates","The Bank of Japan decides to raise its overnight call rate target to around 0.25%, effective from August 1. The dollar now buys ¥150.38.","The expected funding advantage narrows. The stronger yen also raises the dollar cost of repaying existing yen debt."],
        ["2024-08-02","US jobs data disappoint","A softer US labor report sends short Treasury yields lower. USD/JPY falls below 147 in the New York observation.","Lower US yields and higher Japanese rates both compress the income available from a dollar carry trade."],
        ["2024-08-05","Unwind spreads to equities","The yen appreciates further as Japanese stocks sell off sharply. The BIS identifies a broad unwinding of leveraged trades.","Selling foreign assets and buying yen to repay borrowing can reinforce the currency move. The funding currency and the asset can both hurt at once."],
        ["2024-08-07","Dollar recovers to ¥147.42","The dollar rebounds over two sessions as the surge in volatility begins to subside.","A forced buyer of yen on August 5 cannot benefit from today’s reversal. Leverage can shorten the time available to wait out a shock."],
        ["2024-08-15","Part of the move reverses","The dollar buys ¥148.91, still well short of July 10. A decline in the quote means the yen has strengthened.","The July 10 to August 5 move alone cut the yen value of an unchanged dollar holding by about 11%, before interest or borrowing costs."]
      ],
      history: [
        ["2024-07-05",160.73], ["2024-07-08",160.77], ["2024-07-09",161.4], ["2024-07-10",161.73], ["2024-07-11",158.58],
        ["2024-07-12",157.88], ["2024-07-15",157.89], ["2024-07-16",158.57], ["2024-07-17",156.56], ["2024-07-18",156.97],
        ["2024-07-19",157.38], ["2024-07-22",157.08], ["2024-07-23",156.02], ["2024-07-24",153.39], ["2024-07-25",153.97],
        ["2024-07-26",153.86], ["2024-07-29",153.96], ["2024-07-30",153.72], ["2024-07-31",150.38], ["2024-08-01",150.06],
        ["2024-08-02",146.98], ["2024-08-05",143.95], ["2024-08-06",145.11], ["2024-08-07",147.42], ["2024-08-08",147.08],
        ["2024-08-09",146.49], ["2024-08-12",147.54], ["2024-08-13",146.97], ["2024-08-14",146.86], ["2024-08-15",148.91]
      ]
    }
  ];

  const dateLabel = (d, year = true) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', {
    timeZone: 'UTC', day: 'numeric', month: 'short', year: year ? 'numeric' : undefined
  });
  const esc = M.esc;
  M.register('replay', function (root, param) {
    const ep = episodes.find(e => e.year === param) || episodes[0];
    const {events, history} = ep;
    const indices = events.map(([date]) => history.findIndex(([d]) => d === date));
    const last = events.length - 1;
    const print = v => M.fmt(v, ep.dp) + (ep.rate ? '%' : '');
    const links = [...ep.series.map(code => ['FRED · ' + code, 'https://fred.stlouisfed.org/data/' + code]), ...ep.refs];
    const $ = s => root.querySelector(s);
    let step = 0, timer = null, obs = null;

    const day=i=>dateLabel(history[i][0],false);
    const change=(i,j=i-1)=>{
      if(j<0)return '—';
      const a=history[i][1],b=history[j][1];
      const n=ep.rate?(a-b)*100:(a/b-1)*100;
      const dp=ep.rate?(ep.dp===4?1:0):2;
      return `<span class="${Math.abs(n)<.5*10**-dp?'muted':n>0?'up':'down'}">${M.signed(n,dp)}${ep.rate?' bp':'%'}</span>`;
    };
    root.innerHTML=`
    <style>
      .rp-wrap{container-type:inline-size;min-width:0}
      .rp-wrap .rp-tabs{display:grid;grid-template-columns:repeat(8,1fr);gap:0;margin-bottom:10px}
      .rp-wrap .rp-tabs button{padding:9px 2px;white-space:nowrap;font-size:13px}
      .rp-wrap .rp-switch{display:none}
      .rp-wrap .rp-panel{padding:0;border-radius:0}
      .rp-wrap .rp-top{padding:12px 15px;border-bottom:1px solid var(--line);gap:8px}
      .rp-wrap .rp-top h2{font-size:19px}
      .rp-wrap .rp-date{color:var(--accent);font-size:14px}
      .rp-wrap .rp-view,.rp-wrap .rp-story{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(340px,1fr)}
      .rp-wrap .rp-main{min-width:0;display:flex;flex-direction:column;padding:12px 15px 0}
      .rp-wrap .rp-read{display:grid;grid-template-columns:1.12fr 1fr 1fr;gap:4px;align-items:end}
      .rp-wrap .rp-read>div+div{border-left:1px solid var(--line);padding-left:12px}
      .rp-wrap .rp-read small{display:block;color:var(--muted);font-size:12px;margin-bottom:3px}
      .rp-wrap .rp-read strong{font:500 clamp(16px,2cqw,22px)/1.2 var(--mono);letter-spacing:-.035em;white-space:nowrap}
      .rp-wrap .rp-read .rp-reading{font-size:clamp(18px,2.5cqw,28px);font-weight:600}
      .rp-wrap .rp-chart{position:relative;min-width:0;cursor:crosshair;touch-action:pan-y;margin:auto 0}
      .rp-wrap .rp-chart svg{display:block;width:100%}
      .rp-wrap .rp-tip{pointer-events:none;position:absolute;z-index:1;padding:5px 8px;border:1px solid var(--line);color:var(--text);background:var(--panel);font:12px/1.6 var(--mono);white-space:nowrap}
      .rp-wrap .rp-caption,.rp-wrap .rp-options{display:flex;align-items:center;gap:6px;flex-wrap:wrap;color:var(--muted);font-size:12px;font-weight:400}
      .rp-wrap .rp-caption{justify-content:space-between;margin:4px 0 10px}
      .rp-wrap .rp-options input{margin:0;width:14px;height:14px}
      .rp-wrap .rp-player{display:flex;gap:5px;padding:10px 0;border-top:1px solid var(--line)}
      .rp-wrap .rp-player :is(button,select){min-height:32px;border-radius:2px;padding:5px 10px;font-size:13px}
      .rp-wrap .rp-player .rp-play{min-width:65px}
      .rp-wrap .rp-player select{width:auto;margin-left:auto}
      .rp-wrap .rp-feed{display:flex;flex-direction:column;border-left:1px solid var(--line)}
      .rp-wrap .rp-head{padding:10px 13px;background:var(--soft);color:var(--muted);font:11px/1.4 var(--mono);text-transform:uppercase;letter-spacing:.05em}
      .rp-wrap .rp-feed ol{display:grid;grid-template-rows:repeat(6,1fr);flex:1;list-style:none;padding:0;margin:0}
      .rp-wrap .rp-feed li{border-top:1px solid var(--line)}
      .rp-wrap .rp-feed button{width:100%;height:100%;display:grid;align-items:center;grid-template-columns:50px 1fr 70px;gap:6px;padding:10px 13px;white-space:normal;text-align:left;border:0;border-radius:0;color:var(--text);background:transparent;line-height:1.35;font-size:14px;font-weight:500}
      .rp-wrap .rp-feed button:focus-visible{outline-offset:-3px}
      .rp-wrap .rp-feed button:hover{background:var(--soft)}
      .rp-wrap .rp-feed button[aria-current=step]{background:color-mix(in srgb,var(--accent) 7%,transparent);box-shadow:inset 3px 0 var(--accent);font-weight:700}
      .rp-wrap .rp-feed time,.rp-wrap .rp-day{font:12px/1.3 var(--mono);white-space:nowrap;color:var(--muted)}
      .rp-wrap .rp-day{text-align:right}
      .rp-wrap .rp-feed button[aria-current=step] time{color:var(--accent)}
      .rp-wrap .rp-story article{padding:15px;border-top:1px solid var(--line)}
      .rp-wrap .rp-story article+article{border-left:1px solid var(--line)}
      .rp-wrap .rp-story p{font-size:14px;line-height:1.5;margin-top:5px;max-width:76ch}
      .rp-wrap .rp-story h3{font-size:16px}
      .rp-wrap .rp-data{max-height:15rem;overflow:auto;margin-top:12px}
      .rp-wrap .rp-data table{width:100%;min-width:0}
      .rp-wrap .rp-data :is(th,td){padding:6px}
      .rp-wrap .rp-data :is(th,td):not(:first-child){text-align:right}
      .rp-wrap .rp-data th{position:sticky;top:0;background:var(--soft)}
      .rp-wrap details{border-top:1px solid var(--line);padding:0 15px;font-size:13px}
      .rp-wrap details[open]{padding-bottom:12px}
      .rp-wrap summary{cursor:pointer;padding:10px 0;color:var(--muted)}
      .rp-wrap summary:hover{color:var(--text)}
      .rp-wrap details .row{margin-top:6px}
      @container(max-width:840px){
        .rp-wrap .rp-tabs,.rp-wrap .rp-top h2{display:none}
        .rp-wrap .rp-switch{display:block;max-width:100%;font-size:14px}
        .rp-wrap .rp-view,.rp-wrap .rp-story{display:contents}
        .rp-wrap .rp-panel{display:flex;flex-direction:column}
        .rp-wrap .rp-feed{order:1;border-top:1px solid var(--line)}
        .rp-wrap .rp-story article+article,.rp-wrap .rp-feed{border-left:0}
        .rp-wrap details{order:2}
        .rp-wrap .rp-story article{padding:12px}
        .rp-wrap .rp-feed ol{grid-template-rows:auto}
        .rp-wrap .rp-feed button{min-height:46px}
      }
      @container(max-width:500px){
        .rp-wrap .rp-main,.rp-wrap .rp-top{padding:10px}
        .rp-wrap .rp-main{padding-bottom:0}
        .rp-wrap .rp-switch{width:100%}
        .rp-wrap .rp-read>div+div{padding-left:6px}
        .rp-wrap .rp-read small{font-size:11px}
        .rp-wrap .rp-read strong,.rp-wrap .rp-read .rp-reading{font-size:clamp(13px,4.6cqw,18px)}
        .rp-wrap .rp-player :is(button,select){padding:6px;font-size:12px;min-height:36px}
        .rp-wrap .rp-player .rp-play{min-width:55px}
        .rp-wrap .rp-feed button{padding:9px;grid-template-columns:46px 1fr 66px}
        .rp-wrap .rp-data :is(th,td){font-size:11px;padding:6px 3px}
      }
    </style>
    <div class="rp-wrap">
      <div class="tabs rp-tabs" role="group" aria-label="Market episode">
        ${episodes.map(x=>`<button type="button" data-year="${x.year}" title="${esc(x.name)}" aria-label="${x.year} ${esc(x.name)}" class="${x===ep?'active':''}" aria-pressed="${x===ep}"><span class="mono">${x.year}</span> ${esc(x.short)}</button>`).join('')}
      </div>
      <section class="panel rp-panel" aria-label="${esc(ep.name)}">
        <div class="rp-top between">
          <h2>${esc(ep.name)}</h2>
          <select class="rp-switch" aria-label="Market episode">${episodes.map(x=>`<option value="${x.year}" ${x===ep?'selected':''}>${x.year} · ${esc(x.name)}</option>`).join('')}</select>
          <time class="rp-date mono"></time>
        </div>
        <div class="rp-view">
          <div class="rp-main">
            <div class="rp-read">
              <div><small>${esc(ep.pair)}</small><strong class="rp-reading"></strong></div>
              <div><small>1-day change</small><strong class="rp-delta"></strong></div>
              <div><small>Since ${day(indices[0])}</small><strong class="rp-move"></strong></div>
            </div>
            <div class="rp-chart"><div class="rp-plot"></div><div class="rp-tip" hidden></div></div>
            <div class="rp-caption">
              <span>${esc(ep.units)}</span>
              <label class="rp-options" title="Before revealing what comes next, say what evidence would change your view"><input type="checkbox" class="rp-all">Show future events</label>
            </div>
            <div class="rp-player" role="group" aria-label="Replay controls">
              <button type="button" class="rp-prev" aria-label="Previous event" title="Previous event (←)">Prev</button>
              <button type="button" class="primary rp-play">Play</button>
              <button type="button" class="rp-next" aria-label="Next event" title="Next event (→)">Next</button>
              <select class="rp-delay" aria-label="Time per event"><option value="5000">5 sec</option><option value="10000" selected>10 sec</option><option value="20000">20 sec</option></select>
            </div>
          </div>
          <section class="rp-feed" aria-label="Event timeline">
            <div class="between rp-head"><span>Events &nbsp;<span class="rp-count"></span></span><span>1-day change</span></div>
            <ol>${events.map(([d],i)=>`<li><button type="button" data-step="${i}"></button></li>`).join('')}</ol>
          </section>
        </div>
        <div class="rp-story">
          <article class="rp-note" aria-live="polite" aria-atomic="true"></article>
          <article><h3>${esc(ep.desk)} desk</h3><p class="rp-impact"></p></article>
        </div>
        <details><summary>Sources &amp; daily observations <span class="rp-total mono"></span></summary>
          <p>${ep.year==='2015' ? 'Approximate EUR/CHF from two New York noon rates, EUR/USD × USD/CHF. Intraday extremes can differ considerably.' :
             ep.year==='2022' ? 'Bank of England 10-year nominal zero-coupon estimates. The intervention targeted longer maturities.' :
             ep.rate ? 'Federal Reserve H.15 data via FRED.' : 'New York noon buying rates via FRED.'}
            Daily changes compare consecutive available observations ${ep.rate?'in basis points':'as a percentage of the previous quote'}. The chart connects reported dates. News may have followed the day’s observation.</p>
          <div class="row">${links.map(([t,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`).join('')}</div>
          <div class="rp-data table-wrap" tabindex="0" role="region" aria-label="Daily market data">
            <table><thead><tr><th scope="col">Date</th><th scope="col">${esc(ep.pair)}</th><th scope="col">1-day change</th></tr></thead><tbody class="rp-rows"></tbody></table>
          </div>
        </details>
      </section>
    </div>`;

    const plot = $('.rp-plot'), tip = $('.rp-tip'), play = $('.rp-play'), delay = $('.rp-delay'), show = $('.rp-all');
    const dates = history.map(([d])=>Date.parse(d));
    const values = history.map(([,v])=>v);
    const controls = [...root.querySelectorAll('[data-step]')];
    let coords = [];
    plot.setAttribute('aria-label','Click to jump to the nearest visible event');
    function draw() {
      tip.hidden = true;
      const w = Math.max(220, Math.round(plot.clientWidth || 520)), h = w < 430 ? 182 : 222;
      const left = 6, right = w - (ep.dp === 4 ? 64 : 53), top = 16, bottom = h - 30;
      const index = indices[step], end = show.checked ? history.length - 1 : index;
      const sub = values.slice(0, end + 1);
      const lo = Math.min(...sub), hi = Math.max(...sub), pad = (hi-lo)*.08 || .01;
      const x = i => left + (right-left)*(dates[i]-dates[0])/(dates[end]-dates[0]);
      const y = v => top + (bottom-top)*(hi+pad-v)/(hi-lo+2*pad);
      coords = sub.map((v,i)=>[x(i),y(v)]);
      const line = pts => pts.map(p=>p.map(a=>a.toFixed(2)).join(',')).join(' ');
      const active = line(coords.slice(0,index+1)), cx = x(index), cy = y(values[index]);
      const grid = Array.from({length:5},(_,i)=>{
        const val = hi-(hi-lo)*i/4, row=y(val);
        return `<path d="M${left} ${row}H${right}" stroke="var(--line)"/><text x="${w-1}" y="${row+4}" text-anchor="end">${print(val)}</text>`;
      }).join('');
      const tick = (i,anchor)=>`<text x="${x(i)}" y="${h-8}" text-anchor="${anchor}">${dateLabel(history[i][0],false)}</text>`;
      const middle = Math.floor(end/2);
      plot.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(ep.pair)} from ${print(values[0])} on ${dateLabel(history[0][0])} to ${print(values[index])} on ${dateLabel(history[index][0])}. Daily values follow in the sources table." style="font:11px var(--mono)" fill="var(--muted)">
        ${grid}${tick(0,'start')}${w>340?tick(middle,'middle'):''}${tick(end,'end')}
        <polyline points="${line(coords)}" stroke="var(--muted)" stroke-width="1.6" opacity=".42" fill="none" stroke-linejoin="round"/>
        <polyline points="${active}" stroke="var(--blue)" stroke-width="2" fill="none" stroke-linejoin="round"/>
        <path d="M${cx} ${top}V${bottom}" stroke="var(--accent)" stroke-dasharray="3 4" opacity=".7"/>
        ${indices.filter(i=>i!==index && i<=end).map(i=>`<circle cx="${x(i)}" cy="${y(values[i])}" r="2.8" stroke="${i>index?'var(--muted)':'var(--blue)'}" stroke-width="1.5" fill="var(--panel)"/>`).join('')}
        <circle cx="${cx}" cy="${cy}" r="4.5" fill="var(--accent)" stroke="var(--panel)" stroke-width="1.5"/>
        <path class="rp-probe" fill="none" stroke="var(--muted)" stroke-dasharray="2 3"/>
      </svg>`;
    }
    function inspect(e) {
      const rect=plot.getBoundingClientRect(), px=e.clientX-rect.left;
      let i=0;
      for (let j=1; j<coords.length; j++) if (Math.abs(coords[j][0]-px)<Math.abs(coords[i][0]-px)) i=j;
      const [x,y]=coords[i];
      $('.rp-probe').setAttribute('d',`M${x} 15V${rect.height-30}`);
      tip.innerHTML = `${day(i)} · ${print(values[i])} &nbsp; ${change(i)}`;
      tip.hidden=false;
      tip.style.top = (y < 50 ? y + 10 : y - 39)+'px';
      tip.style.left = Math.max(0,Math.min(rect.width-tip.offsetWidth,x-tip.offsetWidth/2))+'px';
    }
    plot.addEventListener('pointermove',inspect);
    plot.addEventListener('pointerdown',inspect);
    plot.addEventListener('pointerleave',()=>{tip.hidden=true;$('.rp-probe').removeAttribute('d');});
    function pause(){
      clearTimeout(timer);timer=null;
      play.textContent=step===last?'Replay':'Play';
    }
    function render() {
      const [d,t,body,impact]=events[step], v=values[indices[step]];
      $('.rp-date').dateTime=d;
      $('.rp-date').textContent=dateLabel(d);
      $('.rp-reading').textContent=print(v);

      $('.rp-delta').innerHTML=change(indices[step]);
      $('.rp-move').innerHTML=change(indices[step],indices[0]);
      $('.rp-count').textContent=(step+1)+' / '+events.length;
      $('.rp-note[aria-live]').innerHTML=`<h3>${esc(t)}</h3><p>${esc(body)}</p>`;
      const count=show.checked?history.length:indices[step]+1;
      $('.rp-total').textContent=`(${count})`;
      $('.rp-rows').innerHTML=history.slice(0,count).map(([day,v],i)=>`<tr${day===d?' class="accent"':''}><td>${dateLabel(day)}</td><td class="mono">${print(v)}</td><td class="mono">${change(i)}</td></tr>`).join('');
      controls.forEach((b,i)=>{
        const future=!show.checked && i>step;
        b.innerHTML=`<time datetime="${events[i][0]}">${day(indices[i])}</time><span>${future?'Reveal event':esc(events[i][1])}</span><span class="rp-day">${future?'—':change(indices[i])}</span>`;
      });
      $('.rp-impact').textContent=impact;
      $('.rp-prev').disabled=step===0;
      $('.rp-next').disabled=step===last;
      controls.forEach((b,i)=>b.setAttribute('aria-current',step===i?'step':'false'));
      play.textContent=timer!==null?'Pause':step===last?'Replay':'Play';
      draw();
    }
    function schedule() {
      clearTimeout(timer);
      timer=setTimeout(()=>{
        if (!root.isConnected || !root.contains(play) || document.hidden) {pause();return;}
        step++;
        if(step===last)pause();else schedule();
        render();
      },Number(delay.value));
      play.textContent='Pause';
    }
    function seek(i){pause();step=Math.max(0,Math.min(last,i));render();}
    controls.forEach((btn,i)=>btn.addEventListener('click',()=>seek(i)));
    root.querySelectorAll('[data-year]').forEach(btn=>btn.addEventListener('click',()=>{
      const year=btn.dataset.year;
      if(year!==ep.year){pause();M.go('replay',year);}
      else seek(0);
    }));
    $('.rp-prev').addEventListener('click',()=>seek(step-1));
    $('.rp-next').addEventListener('click',()=>seek(step+1));
    play.addEventListener('click',()=>{if(timer!==null)pause();else{if(step===last)seek(0);schedule();}});
    delay.addEventListener('change',()=>{if(timer!==null)schedule();});

    show.addEventListener('change',render);
    $('.rp-switch').addEventListener('change',e=>{pause();M.go('replay',e.target.value);});
    $('.rp-panel').addEventListener('keydown',e=>{
      if(e.target.tagName!=='BUTTON'||e.altKey||e.ctrlKey||e.metaKey)return;
      const dir=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
      if(!dir)return;
      e.preventDefault();
      seek(step+dir);
      if(controls.includes(e.target)||e.target.disabled)controls[step].focus({preventScroll:true});
    });
    plot.addEventListener('click',e=>{
      const px=e.clientX-plot.getBoundingClientRect().left;
      const distance=i=>Math.abs(coords[indices[i]][0]-px);
      let nearest=0;
      for(let j=1;j<indices.length && indices[j]<coords.length;j++)if(distance(j)<distance(nearest))nearest=j;
      seek(nearest);
    });
    function onVisibility(){if(document.hidden)pause();}
    document.addEventListener('visibilitychange',onVisibility);
    if(window.ResizeObserver){obs=new ResizeObserver(draw);obs.observe(plot);}
    render();
    return ()=>{pause();if(obs)obs.disconnect();document.removeEventListener('visibilitychange',onVisibility);};
  });
})();

(function () {
  "use strict";
  const M = window.Markets;
  const { esc, fmt } = M;
  const clean = (x, d) => Math.abs(x) < 0.5 / 10 ** d ? 0 : x;
  const sign = (x, d = 0) => M.signed(clean(x, d), d);
  const pct = (x, d = 2) => fmt(clean(x, d), d) + "%";
  const bp = x => sign(x) + " bp";
  const usd = (x, d = 2) => (clean(x,d) < 0 ? "−" : "") + "$" + fmt(Math.abs(clean(x,d)),d);
  const points = (lo, hi, extras = []) =>
    [...new Set(Array.from({length:101}, (_,i) => lo + (hi-lo)*i/100).concat(extras))].sort((a,b)=>a-b);
  const round = x => Math.round(x * 1e8) / 1e8;
  const input = (id,label,min,max,step,start) => ({id,label,min,max,step,start});
  const series = (name,f,color="accent",dash=false) => ({name,f,color,dash});

  function bondPrice(y, c, n) {
    // Price and first derivative for a $100 face bond on a coupon date.
    const base = 1 + y / 2;
    let price = 0, weighted = 0;
    for (let i=1; i<=2*n; i++) {
      const pv = (50*c + (i===2*n ? 100 : 0)) / base**i;
      price += pv;
      weighted += pv*i/2;
    }
    return {price, duration: weighted/(price*base)};
  }

  const density = x => Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
  function normal(x) {
    if (Math.abs(x) >= 8) return x < 0 ? 0 : 1;
    let term = x, sum = x;
    for (let i=3; i<301; i+=2) {
      term *= x*x/i;
      sum += term;
      if (Math.abs(term) < Math.abs(sum)*1e-16) break;
    }
    return Math.min(1,Math.max(0,0.5 + sum*density(x)));
  }
  function option(s,k,v,t,r,d) {
    const rt = Math.sqrt(t), pv = k*Math.exp(-r*t);
    const a = (Math.log(s/k)+(r+v*v/2)*t)/(v*rt), b = a-v*rt;
    const delta = d*normal(d*a), discounted = d*pv*normal(d*b);
    return {
      price: Math.max(0,s*delta-discounted), delta,
      gamma: density(a)/(s*v*rt), vega: s*density(a)*rt/100,
      theta: (-s*density(a)*v/(2*rt)-r*discounted)/365,
      rho: discounted*t/100
    };
  }

  const labs = {
    curve: {
      name:"Yield curve", title:"2s10s and 5s30s slope analysis",
      intro:"Add the parallel shift to each tenor shock. A basis point is 0.01 percentage points.",
      fields:[input("all","Parallel shift · bp",-200,200,5,0),
        ...[2,5,10,30].map((t,i)=>input("y"+t,t+"Y extra move · bp",-200,200,5,[-50,-35,-15,0][i]))],
      presets:{"Parallel rise":{all:50,y2:0,y5:0,y10:0,y30:0},"Bear flattener":{y2:75,y5:55,y10:30,y30:15},"Twist":{y2:35,y5:15,y10:-25,y30:-40}},
      sources:[["St. Louis Fed · 10Y minus 2Y","https://fred.stlouisfed.org/series/T10Y2Y"]],
      calc(p) {
        const xs=[0,1,2,3], terms=["2Y","5Y","10Y","30Y"], base=[420,410,432,454];
        const moves=terms.map(t=>p.all+p["y"+parseInt(t,10)]);
        const y=xs.map(i=>base[i]+moves[i]), slope=y[2]-y[0], diff=moves[2]-moves[0];
        const type=diff===0 ? "Unchanged slope" : (Math.max(moves[0],moves[2])<0 ? "Bull " : Math.min(moves[0],moves[2])>0 ? "Bear " : "")+(diff>0?"Steepening":"Flattening");
        const shape=diff===0 ? type : type.slice(0,1).toUpperCase()+type.slice(1).toLowerCase();
        return {
          ladder:["Tenor","Initial","Shifted","Move",xs.map(i=>[terms[i],pct(base[i]/100),pct(y[i]/100),bp(moves[i])])],
          equation:"Δ(2s10s) = Δ10Y − Δ2Y = "+bp(moves[2])+" − ("+bp(moves[0])+") = "+bp(diff),
          stats:[["2s10s",bp(slope),slope<0?"Inverted":slope===0?"Flat":"Upward sloping"],
            ["Slope change",bp(diff),shape],["5s30s",bp(y[3]-y[1]),"30Y minus 5Y"]],
          chart:{xs, ticks:xs, xLabel:"Maturity · equal spacing", yLabel:"Annual yield", xf:x=>terms[x], yf:x=>pct(x),
            lines:[series("Shifted",i=>y[i]/100),series("Initial",i=>base[i]/100,"blue",true)],dots:true},
          read:"2s10s ends at "+bp(slope)+", a change of "+bp(diff)+": read the level and the change together. "+(diff===0?"Equal moves leave 2s10s unchanged.":"The 10Y minus 2Y spread "+(diff>0?"widens":"narrows")+" by "+Math.abs(diff)+" bp.")+" The common shift cancels out of both spreads. "+(slope<0?"The 2Y now yields more than the 10Y.":""),
          math:"2s10s = "+pct(y[2]/100)+" − "+pct(y[0]/100)+" = "+bp(slope)+". Initial spread = +12 bp. The 5Y and 30Y finish at "+pct(y[1]/100)+" and "+pct(y[3]/100)+"."
        };
      }
    },
    bond: {
      name:"Bonds & DV01",title:"Fixed-rate bond repricing",
      intro:"Compare the exact price of a fixed-rate bond with a straight-line duration estimate.",
      fields:[input("face","Face amount · USD",1000,5000000,1000,1000000),input("c","Annual coupon · %",0,12,0.01,4),
        input("years","Years to maturity",1,30,1,10),input("y","Annual yield · %",-1,15,0.01,4.5),input("shock","Yield move · bp",-300,300,1,50)],
      presets:{"At par":p=>({y:p.c}),"Zero coupon":{c:0},"30Y rally":{years:30,shock:-150}},
      sources:[["CME · DV01","https://www.cmegroup.com/education/courses/introduction-to-treasuries/how-can-you-measure-risk-in-treasuries"],["TreasuryDirect · coupons","https://www.treasurydirect.gov/marketable-securities/treasury-notes/"]],
      calc(p) {
        const y=p.y/100, price=r=>bondPrice(r,p.c/100,p.years).price;
        const {price:P,duration:D}=bondPrice(y,p.c/100,p.years);
        const dv01=(price(y-0.0001)-price(y+0.0001))*p.face/200;
        const exact=x=>price(y+x/10000), line=x=>P*(1-D*x/10000);
        const shocked=exact(p.shock), gap=(shocked-line(p.shock))*p.face/100;
        return {
          ladder:["Δ bp","Yield","Price","Linear",grid([-100,-50,0,50,100],p.shock,x=>[sign(x),pct(p.y+x/100),fmt(exact(x),3),fmt(line(x),3)])],
          equation:"Δ value = ("+fmt(shocked,4)+" − "+fmt(P,4)+") × "+fmt(p.face/100,0)+" ≈ "+usd((shocked-P)*p.face/100),
          stats:[["Price per $100",usd(P,3),"At input yield"],["DV01",usd(dv01),"USD per basis point"],["Modified duration",fmt(D,2)+" y","Local sensitivity"]],
          chart:{xs:points(-300,300,[p.shock]),focus:p.shock,xLabel:"Change in yield · bp",yLabel:"Price per $100 face",xf:x=>sign(x),yf:x=>usd(x,2),
            lines:[series("Exact price",exact),series("Duration estimate",line,"blue",true)]},
          read:"At a yield of "+pct(p.y+p.shock/100)+", the bond is worth "+usd(shocked,3)+" per $100 face. Convexity puts the full bond value "+usd(Math.max(0,gap))+" above the linear estimate on "+usd(p.face,0)+" face.",
          math:"Each half-year coupon is "+usd(p.face*p.c/200)+". Discount all "+2*p.years+" payments, including principal at maturity, at half the annual yield per period. DV01 is half the value difference between yields 1 bp below and 1 bp above the starting yield. Settlement is on a coupon date, with no accrued interest."
        };
      }
    },
    options: {
      name:"Options",title:"European option valuation",
      intro:"Separate a European option’s intrinsic value at expiry from its model value with time remaining.",
      choice:["Call","Put"],
      fields:[input("spot","Spot · USD",10,250,1,100),input("k","Strike · USD",10,250,1,105),
        input("vol","Annual volatility · %",1,100,1,25),input("days","Days left",1,730,1,90),input("rate","Annual rate · %",-2,12,0.25,4)],
      presets:{"At the money":{k:100},"One day left":{days:1,k:100},"High volatility":{vol:60}},
      sources:[["OIC · option Greeks","https://www.optionseducation.org/theoptionseducationcenter/learning-resources-by-topic/greeks-and-volatility"],["Columbia · Black–Scholes","https://www.columbia.edu/~mh2078/FoundationsFE/BlackScholes.pdf"]],
      calc(p) {
        const d=p.kind===0?1:-1;
        const model=s=>option(s,p.k,p.vol/100,p.days/365,p.rate/100,d);
        const a=model(p.spot), payoff=s=>Math.max(d*(s-p.k),0);
        const lo=Math.floor(0.65*Math.min(p.k,p.spot)),hi=Math.ceil(1.35*Math.max(p.k,p.spot));
        const greek=x=>sign(x,4);
        return {
          ladder:["Spot","Model","Expiry","Delta",grid([.8,.9,1,1.1,1.2].map(m=>Math.round(p.k*m)).filter(x=>x>=10 && x<=250 && x>=lo && x<=hi),p.spot,x=>[usd(x,0),fmt(model(x).price,3),fmt(payoff(x),2),sign(model(x).delta,3)])],
          equation:"At spot "+usd(p.spot)+"   ·   "+(d===1?"Call":"Put")+" payoff = max("+ (d===1?fmt(p.spot)+" − "+fmt(p.k):fmt(p.k)+" − "+fmt(p.spot))+", 0) = "+usd(payoff(p.spot)),
          stats:[["Premium",usd(a.price,3),"Model · per share"],["Delta",greek(a.delta),"USD per $1 move"],["Gamma",greek(a.gamma),"Delta per $1 move"],
            ["Vega",greek(a.vega),"USD per vol point"],["Theta",greek(a.theta),"USD per calendar day"],["Rho",greek(a.rho),"USD per rate point"]],
          chart:{xs:points(lo,hi,[p.k,p.spot]),focus:p.spot,xLabel:"Underlying price · USD",yLabel:"USD per share",xf:x=>usd(x,0),yf:x=>usd(x,2),
            lines:[series("Model today",x=>model(x).price),series("Expiry payoff",payoff,"blue",true)]},
          read:"If the underlying finishes at "+usd(p.spot)+", the "+(d===1?"call":"put")+" pays "+usd(payoff(p.spot))+" per share before premium. "+(d===1?"Above":"Below")+" the "+usd(p.k)+" strike, each additional $1 "+(d===1?"rise":"fall")+" adds $1 of payoff. The premium is a price paid today; the payoff arrives at expiry.",
          math:"Payoff = max("+(d===1?"expiry spot − strike":"strike − expiry spot")+", 0). The Black–Scholes model assumes no dividends, constant volatility and a continuously compounded rate. The Greeks are local changes with other inputs fixed. One volatility or rate point means 1 percentage point. Time uses days ÷ 365."
        };
      }
    },
    fx: {
      name:"FX carry", title:"USD/IDR carry and forward parity",
      intro:"Compare one dollar earning USD interest with its equivalent earning IDR interest, converted back at maturity.",
      fields:[input("spot","Spot · IDR per USD",10000,25000,25,16000),input("usd","USD annual rate · %",0,12,0.05,4),
        input("idr","IDR annual rate · %",0,15,0.05,6.5),input("months","Term · months",1,12,1,6),input("move","USD/IDR move · %",-20,20,0.1,2)],
      presets:{"Flat FX":{move:0},"Rupiah rally":{move:-4},"Rate reversal":{usd:7,idr:5,move:0}},
      sources:[["BIS · covered interest parity","https://www.bis.org/publications/qr-201609/covered-interest-parity-lost-understanding-cross-currency-basis"]],
      calc(p) {
        const t=p.months/12, U=1+p.usd*t/100,I=1+p.idr*t/100,F=p.spot*I/U,be=(I/U-1)*100;
        const excess=x=>(I/(1+x/100)-U)*100, end=p.spot*(1+p.move/100);
        return {
          ladder:["FX Δ","USD/IDR","USD end","Gap, pp",grid([-5,-2,0,2,5],p.move,x=>[sign(x,1)+"%",fmt(p.spot*(1+x/100),0),fmt(I/(1+x/100),4),sign(excess(x),2)])],
          equation:"$1 → "+fmt(p.spot,0)+" IDR → "+fmt(p.spot*I,2)+" IDR ÷ "+fmt(end,2)+" = "+usd(I/(1+p.move/100),4),
          stats:[["Parity forward",fmt(F,2),"IDR per USD"],["Break-even move",sign(be,2)+"%",be>=0?"Rise in USD/IDR · weaker rupiah":"Fall in USD/IDR · stronger rupiah"],["Return gap",sign(excess(p.move),2)+" pp","IDR route less USD"]],
          chart:{xs:points(-20,20,[p.move,be]),focus:p.move,xLabel:"Change in USD/IDR",yLabel:"Return gap · percentage points",xf:x=>sign(x)+"%",yf:x=>sign(x,1),
            lines:[series("Unhedged",excess),series("At parity forward",()=>0,"blue",true)]},
          read:"At "+fmt(end,2)+" IDR per dollar, the IDR deposit converts to "+usd(I/(1+p.move/100),4)+" versus "+usd(U,4)+" in USD. A rising USD/IDR means a weaker rupiah. "+(be>0?"A rise above "+pct(be)+" erases the local rate advantage.":be<0?"The rupiah must strengthen to offset the lower IDR rate.":"The rates match, so only the exchange rate drives the difference."),
          math:"Forward = "+fmt(p.spot,0)+" × "+fmt(I,5)+" ÷ "+fmt(U,5)+" = "+fmt(F,2)+" IDR/USD. Both rates use simple interest for "+p.months+"/12 of a year. Locking this forward equalizes returns under frictionless covered parity. Actual forwards can reflect basis, costs and access restrictions."
        };
      }
    },
    making: {
      name:"Market making", title:"Inventory-adjusted dealer quotes",
      intro:"Adjust the dealer’s inventory. A bid is the price the dealer pays and an offer is the price the dealer asks.",
      fields:[input("mid","Reference price · USD",10,200,0.01,100),input("width","Full spread · cents",2,100,2,10),
        input("inv","Inventory · units",-1000,1000,10,500),input("strength","Skew at limit · % of half-spread",0,100,5,80)],
      presets:{"Flat":{inv:0},"Short inventory":{inv:-750},"Wide spread":{width:30}},
      sources:[["BIS · economics of market making","https://www.bis.org/publications/economics-market-making"]],
      calc(p) {
        const h=p.width/200, skew=q=>-h*p.strength/100*q/1000;
        const bid=q=>p.mid+skew(q)-h, offer=q=>p.mid+skew(q)+h;
        const tilt = skew(p.inv);
        return {
          ladder:["Units","Bid","Offer","Shift ¢",grid([-1000,-500,0,500,1000],p.inv,x=>[sign(x),fmt(bid(x),4),fmt(offer(x),4),sign(skew(x)*100,2)])],
          equation:"Quote midpoint = "+usd(p.mid,4)+" "+(tilt<0?"− ":"+ ")+usd(Math.abs(tilt),4)+" ≈ "+usd(p.mid+tilt,4),
          stats:[["Dealer bid",usd(bid(p.inv),4),"Buys at bid"],["Dealer offer",usd(offer(p.inv),4),"Sells at offer"],["Midpoint shift",sign(tilt*100,2)+"¢","Versus reference"]],
          chart:{xs:points(-1000,1000,[p.inv]),focus:p.inv,xLabel:"Dealer inventory · units",yLabel:"Quote · USD per unit",xf:x=>sign(x),yf:x=>usd(x,3),
            lines:[series("Bid",bid),series("Offer",offer,"blue"),series("Reference",()=>p.mid,"muted",true)]},
          read:tilt<0?"A long dealer shades both prices down. A lower offer attracts buyers and a lower bid discourages more selling to the dealer.":tilt>0?"A short dealer raises both prices. A higher bid encourages sellers and a higher offer discourages buyers, helping rebuild inventory.":"The quote is centered on fair value because "+(p.inv===0?"inventory is flat.":"skew is switched off."),
          math:"Shift = −half-spread × skew fraction × inventory ÷ 1,000. Add and subtract "+fmt(h*100,0)+"¢ around the adjusted midpoint of "+usd(p.mid+tilt,4)+". This illustrative rule allows fractional cents and fixes the full spread at "+p.width+"¢. Real dealers also respond to tick sizes, volatility and order flow."
        };
      }
    },
    credit: {
      name:"Credit",title:"Default, recovery and spread",
      intro:"Change the annual probability of default (PD) and the fraction recovered after default. See how credit risk builds over time.",
      fields:[input("pd","One-year PD · %",0,30,0.1,2),input("rec","Recovery · %",0,100,1,40),input("term","Horizon · years",1,10,1,5)],
      presets:{"High recovery":{rec:80},"Distress":{pd:15,rec:25},"No recovery":{rec:0}},
      sources:[["IMF · credit protection pricing","https://www.imf.org/external/pubs/ft/wp/2014/wp14239.pdf"],["Basel · expected losses","https://www.bis.org/committees/bcbs/basel-framework/standard/cre?chapter=35"]],
      calc(p) {
        const loss=1-p.rec/100, hazard=-Math.log1p(-p.pd/100), spread=hazard*loss*10000;
        const prob=t=>-Math.expm1(-t*hazard)*100, el=t=>prob(t)*loss;
        return {
          ladder:["Term","Survival","Cum. PD","Loss",grid([1,3,5,7,10],p.term,x=>[x+"Y",pct(100-prob(x)),pct(prob(x)),pct(el(x))])],
          equation:p.term+"Y loss = cumulative PD × loss given default = "+pct(prob(p.term))+" × "+pct(100-p.rec,0)+" ≈ "+pct(el(p.term)),
          stats:[[p.term+"Y cumulative PD",pct(prob(p.term)),"At least one default"],["Expected loss",pct(el(p.term)),p.term+"Y · % of face"],["Model spread",fmt(spread,1)+" bp","Annual CDS premium"]],
          chart:{xs:points(0,10),ticks:[0,2,4,6,8,10],focus:p.term,xLabel:"Horizon · years",yLabel:"Cumulative · %",xf:x=>fmt(x,0)+"Y",yf:x=>pct(x,1),percentLimits:true,
            lines:[series("Default probability",prob),series("Loss / face",el,"blue",true)]},
          read:"A default costs "+usd(100-p.rec)+" per $100 face. Weight that loss by "+pct(prob(p.term))+" cumulative default probability and the undiscounted expected loss is "+usd(el(p.term))+" per $100. A change in recovery affects severity only. The model spread is the hazard rate times the loss given default, λ × (1 − recovery); traded spreads are usually wider, because they also pay for risk and illiquidity.",
          math:"Treat PD as a risk-neutral probability. With constant hazard λ = −ln(1 − PD) = "+pct(hazard*100,3)+" per year, cumulative PD = 1 − exp(−λ × years). For continuous premiums ending at default, the fair credit default swap spread is λ × (1 − recovery). This simplified model ignores liquidity and counterparty risk."
        };
      }
    },
    risk: {
      name:"Hedge & correlation",title:"Two-factor minimum variance hedge",
      intro:"A and B are signed sensitivities to two standardized shocks. Each input measures the effect of a one-standard-deviation move in risk units.",
      fields:[input("a","Exposure A · units",0,100,1,60),input("b","Exposure B · units",-100,100,0.05,-30),
        input("rho","Correlation · ρ",-1,1,0.05,0.7)],
      presets:{"Uncorrelated":{rho:0},"Correlation flips":{rho:-0.7},"Minimum risk":p=>({b:round(-p.a*p.rho)})},
      sources:[["NYU Stern · variance and covariance","https://people.stern.nyu.edu/adamodar/pdfiles/valrisk/ch4.pdf"]],
      calc(p) {
        const best=round(-p.a*p.rho);
        const risk=b=>Math.hypot(b+p.rho*p.a,p.a*Math.sqrt(1-p.rho*p.rho));
        const r=risk(p.b), gap=round(r-p.a);
        return {
          ladder:["B","2ρAB","Risk","Δ vs A",grid([-100,-50,0,50,100,best],p.b,x=>[sign(x,2),sign(2*p.rho*p.a*x,1),fmt(risk(x),2),sign(risk(x)-p.a,2)])],
          equation:"Variance = A² + B² + 2ρAB = "+fmt(p.a**2,2)+" + "+fmt(p.b**2,2)+" + ("+sign(2*p.rho*p.a*p.b,2)+") ≈ "+fmt(r*r,2),
          stats:[["Combined risk",fmt(r,2),"Standard deviation"],["Optimal B",sign(best,2),"Minimum variance"],["Residual risk",fmt(risk(best),2),"At optimal B"]],
          chart:{xs:points(-100,100,[best,p.b]),focus:p.b,xLabel:"Exposure B · units",yLabel:"Standard deviation · units",xf:x=>sign(x),yf:x=>fmt(x,1),
            lines:[series("Combined",risk),series("A alone",()=>p.a,"blue",true)]},
          read:"With A fixed at "+p.a+", B at "+sign(p.b,2)+" "+(gap===0?"leaves risk unchanged.":(gap<0?"reduces":"increases")+" risk by "+fmt(Math.abs(gap),2)+" units.")+" "+(p.rho===0?"Zero correlation leaves no offset between factors.":p.a===0?"There is no exposure A to offset.":"At this correlation, the strongest offset requires "+(best<0?"negative":"positive")+" exposure to B."),
          math:"Standard deviation = √(A² + B² + 2ρAB). Completing the square gives minimum risk at B = −ρA. The remaining risk is |A| × √(1 − ρ²). This assumes a stable correlation and linear responses to both shocks. If the correlation shifts, the \"optimal\" B can add risk instead of removing it; position limits and trading costs can also make a smaller hedge the better choice."
        };
      }
    }
  };

  // The selected scenario stays in the grid even when it falls between two standard shocks.
  function grid(levels,focus,values) {
    return [...new Set([...levels,focus])].sort((a,b)=>a-b).map(x=>[...values(x),x,x===focus]);
  }
  // Each chart uses a numerical horizontal scale, except for the four curve tenors.
  function plot(c, width) {
    const w = Math.max(220,Math.floor(width||560)), h = w<420?195:267;
    const rows = c.xs.map(x=>c.lines.map(s=>s.f(x)));
    let min=Math.min(...rows.flat()),max=Math.max(...rows.flat());
    const pad=(max-min||Math.max(0.01,Math.abs(max)*0.01))*0.08;
    min-=pad; max+=pad;
    if(c.percentLimits) {
      min=0;
      max=Math.max(1,Math.min(100,max));
    } else if (rows.flat().every(y=>y>=0) && min<0) min=0;
    const magnitude=10**Math.floor(Math.log10((max-min)/5));
    const step=[1,2,2.5,5,10].find(n=>n*magnitude>=(max-min)/6)*magnitude;
    const ys=[];
    for(let k=Math.ceil(min/step);k<=Math.floor(max/step);k++)ys.push(round(k*step));
    const left=Math.max(...ys.map(x=>c.yf(x).length))*7.1+11;
    const right=w-25, top=14, bottom=h-30;
    const x0=c.xs[0], x1=c.xs[c.xs.length-1];
    const X=x=>left+(x-x0)/(x1-x0)*(right-left);
    const Y=y=>top+(max-y)/(max-min)*(bottom-top);
    const ticks=c.ticks||Array.from({length:w<405?3:5},(_,i)=>x0+i*(x1-x0)/(w<405?2:4));
    const shade=s=>"var(--"+s.color+")";
    const dot=(x,y,s)=>'<circle cx="'+X(x)+'" cy="'+Y(y)+'" fill="'+shade(s)+'" r="4" stroke="var(--panel)" stroke-width="1.5"/>';
    const path=(s,i)=>'<path fill="none" stroke="'+shade(s)+'" stroke-width="'+(s.dash?1.8:2.6)+'" stroke-linejoin="round" '+(s.dash?'stroke-dasharray="5 5"':'')+' d="'+rows.map((row,j)=>(j?"L":"M")+X(c.xs[j]).toFixed(2)+","+Y(row[i]).toFixed(2)).join("")+'"/>';
    const label=(x,y,txt,anchor)=>'<text x="'+x+'" y="'+y+'" fill="var(--muted)" text-anchor="'+anchor+'">'+esc(txt)+'</text>';
    const vline=x=>'<path d="M'+X(x)+','+top+'V'+bottom+'" stroke="var(--muted)" stroke-dasharray="3 4"/>';
    const selected=c.focus!==undefined;
    const desc=(selected?[c.focus]:c.xs).map(x=>c.xf(x)+" · "+c.lines.map(s=>s.name+" "+c.yf(s.f(x))).join(", ")).join(". ");
    return '<svg class="ml-graph" data-left="'+left+'" data-right="'+right+'" data-width="'+w+'" viewBox="0 0 '+w+" "+h+'" role="img" aria-label="'+esc(c.yLabel+" by "+c.xLabel+". "+desc)+'">'+
      ys.map(y=>'<path d="M'+left+','+Y(y)+'H'+right+'" stroke="var(--line)"/>'+label(left-9,Y(y)+4,c.yf(y),"end")).join("")+
      ticks.map(x=>label(X(x),h-7,c.xf(x),x===x1?"end":x===x0?"start":"middle")).join("")+
      (selected?vline(c.focus):"")+c.lines.map(path).join("")+
      (selected?[c.focus]:c.xs).map(x=>c.lines.map(s=>dot(x,s.f(x),s)).join("")).join("")+
      '</svg><span class="ml-guide" hidden></span><div class="ml-tip" aria-hidden="true" hidden></div><div class="ml-x mono">'+esc(c.xLabel)+'</div>';
  }

  const styles = `<style>
    .ml-labs {min-width:0;gap:10px}
    .ml-labs .ml-board {display:grid;grid-template-columns:minmax(0,1fr) minmax(308px,31%);align-items:start;gap:10px}
    .ml-labs .panel {padding:14px;border-radius:0}
    .ml-labs .ml-view {gap:12px}
    .ml-labs .ml-name h2 {font-size:18px;letter-spacing:-.012em}
    .ml-labs .ml-view,.ml-labs .ml-config {min-width:0}
    .ml-labs .ml-name {display:grid;gap:6px}
    .ml-labs .ml-stats {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0;border-bottom:1px solid var(--line)}
    .ml-labs .ml-stats .stat {display:grid;gap:1px;border:0;border-radius:0;border-top:1px solid var(--line);min-width:0;padding:7px 10px;overflow-wrap:anywhere}
    .ml-labs .ml-stats .stat:not(:nth-child(3n+1)) {border-left:1px solid var(--line)}
    .ml-labs .ml-stats .stat:nth-child(3n+1) {padding-left:0}
    .ml-labs .ml-stats .stat strong {font-size:clamp(17px,1.8vw,24px);letter-spacing:-.04em;line-height:1.24}
    .ml-labs .ml-stats .stat small {font-size:11px}
    .ml-labs .ml-legend {font:11px var(--mono);color:var(--muted);gap:13px}
    .ml-labs .ml-legend i {display:inline-block;vertical-align:middle;width:20px;margin-right:6px}
    .ml-labs .ml-graph {display:block;width:100%;font:11px var(--mono);font-variant-numeric:tabular-nums}
    .ml-labs .ml-plot {position:relative;cursor:crosshair;touch-action:pan-y}
    .ml-labs .ml-tip,.ml-labs .ml-guide {position:absolute;pointer-events:none;top:12px}
    .ml-labs .ml-guide {bottom:52px;border-left:1px solid var(--muted)}
    .ml-labs .ml-tip {background:var(--panel);color:var(--text);padding:9px 11px;box-shadow:var(--shadow);border:1px solid var(--line);border-radius:9px;z-index:1;font:11px/1.8 var(--mono);max-width:100%}
    .ml-labs .ml-tip div {display:flex;justify-content:space-between;gap:11px}
    .ml-labs .ml-x {font-size:11px;color:var(--muted);text-align:center;margin-top:5px}
    .ml-labs .ml-control {display:grid;gap:0}
    .ml-labs .ml-control label {font-size:12px;color:var(--text);flex:1;line-height:1.35}
    .ml-labs .ml-control input[type=number] {font:13px var(--mono);min-width:0;width:101px;padding:4px 5px;text-align:right;color:var(--accent);border-radius:0}
    .ml-labs .ml-control input[type=number]:invalid {border-color:var(--down)}
    .ml-labs .ml-control input[type=range] {width:100%;margin:0;min-height:18px;cursor:pointer;appearance:none;background:transparent}
    .ml-labs input[type=range]::-webkit-slider-runnable-track {background:linear-gradient(to right,var(--accent) var(--pos),var(--line) var(--pos));height:2px}
    .ml-labs input[type=range]::-webkit-slider-thumb {appearance:none;background:var(--accent);width:7px;height:12px;margin-top:-5px}
    .ml-labs input[type=range]::-moz-range-track {background:var(--line);height:2px}
    .ml-labs input[type=range]::-moz-range-thumb {background:var(--accent);width:7px;height:12px;border:none;border-radius:0}
    .ml-labs .ml-config {gap:7px}
    .ml-labs .ml-scenarios {gap:5px}
    .ml-labs .ml-scenarios button,.ml-labs .ml-config button {font-size:12px;padding:4px 8px;border-radius:0}
    .ml-labs .ml-scenarios button[aria-pressed=true] {color:var(--accent);border-color:currentColor}
    .ml-labs .ml-read {font-size:13px;line-height:1.5}
    .ml-labs .ml-tip {border-radius:0;box-shadow:none}
    .ml-labs .ml-equation {font:12px/1.6 var(--mono);border-block:1px solid var(--line);padding:8px 0;color:var(--accent)}
    .ml-labs .ml-table {grid-column:1/-1;font:12px/1.3 var(--mono);min-width:0}
    .ml-labs .ml-table .kicker {display:block;margin-block:5px}
    .ml-labs .ml-table td,.ml-labs .ml-table th {white-space:nowrap;text-align:right;padding:6px 3px}
    .ml-labs .ml-table th {font-size:10px;letter-spacing:0;border-top:1px solid var(--line);background:var(--soft)}
    .ml-labs .ml-table tr>:first-child {text-align:left}
    .ml-labs .ml-table tr[aria-current=true],.ml-labs .ml-table tr:has(button):hover {background:var(--tint)}
    .ml-labs .ml-table button {font:inherit;padding:0;border:none;background:none;color:var(--accent);text-decoration:underline;text-underline-offset:3px}
    .ml-labs .ml-table tr:has(button) {cursor:pointer}
    .ml-labs .ml-notes {gap:10px;line-height:1.62}
    .ml-labs .ml-notes a {font-size:12px}
    @media(max-width:920px) {
      .ml-labs .ml-board {grid-template-columns:minmax(0,1fr)}
      .ml-labs .ml-config {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
      .ml-labs .ml-config > :first-child,.ml-labs .ml-config .ml-kind {grid-column:1/-1}
    }
    @media(max-width:600px) {
      .ml-labs .ml-board {gap:12px}
      .ml-labs .ml-view,.ml-labs .ml-config {padding:10px}
      .ml-labs .ml-table {font-size:11px}
      .ml-labs .ml-table td {padding:8px 2px}
      .ml-labs .ml-stats .stat {padding:9px 6px}
      .ml-labs .ml-stats .stat strong {font-size:clamp(13px,3.75vw,18px)}
      .ml-labs .ml-stats .stat span,.ml-labs .ml-stats .stat small {font-size:10px;letter-spacing:0;line-height:1.3}
      .ml-labs .ml-control > .between {display:grid;gap:2px}
      .ml-labs .ml-control input[type=number] {width:100%;font-size:16px}
      .ml-labs .ml-config {gap:6px 16px}
      .ml-labs .ml-control label {min-height:32px}
    }
    @media(max-width:365px) {
      .ml-labs .ml-stats .stat span {display:block;min-height:26px}
    }
  </style>`;
  function cashFlowTable(p){
    // Whole coupon periods, with discount rates matching the pricing chart.
    const n=p.years*2,base=p.y,shifted=base+p.shock/100;
    let value=0,scenario=0;
    const lines=Array.from({length:n},(_,i)=>{
      const period=i+1;
      const cash=p.face*p.c/200+(period===n?p.face:0);
      const v=cash/(1+base/200)**period,w=cash/(1+shifted/200)**period;
      value+=v;scenario+=w;
      return `<tr><td>${period/2}y</td><td>${usd(cash)}</td><td>${usd(v)}</td><td>${usd(w)}</td><td>${usd(w-v)}</td></tr>`;
    });
    return `<p class="small muted">The coupon is ${usd(p.face*p.c/200)} every six months. At maturity the holder also receives ${usd(p.face,0)} of principal. Each row discounts that payment at the two yields.</p>
      <div class="table-wrap"><table aria-label="Discounted cash flows, US dollars"><thead><tr><th>Due</th><th>Payment</th><th>PV at ${pct(base)}</th><th>PV at ${pct(shifted)}</th><th>Change</th></tr></thead><tbody>${lines.join("")}</tbody>
      <tfoot><tr><td colspan="2">Present value</td><td>${usd(value)}</td><td>${usd(scenario)}</td><td class="${scenario>=value?"up":"down"}">${usd(scenario-value)}</td></tr></tfoot></table></div>`;
}
  M.register("labs", function(root,param) {
    const example=/^bond-close-(\d{1,2})-(\d{1,4})-([mp])(\d{1,3})$/.exec(param);
    const fromClose=example?{face:1e6,years:+example[1],c:+example[2]/100,y:+example[2]/100,
      shock:(example[3]==="m"?-1:1)*Number(example[4])}:param==="bond-close" && M.closeBond;
    const active=fromClose||param==="bond-close"?"bond":Object.hasOwn(labs,param)?param:"curve";
    const lab=labs[active];
    function clamp(f,n) {
      return round(f.min + Math.round((Math.min(f.max,Math.max(f.min,n))-f.min)/f.step)*f.step);
    }
    const defaults=Object.fromEntries(lab.fields.map(f=>[f.id,fromClose && Number.isFinite(fromClose[f.id])?clamp(f,fromClose[f.id]):f.start]));
    let state={...defaults,kind:0}, chart;
    const get=sel=>root.querySelector(sel);
    const controls=lab.fields.map(f=>{
      const attrs=' min="'+f.min+'" max="'+f.max+'" step="'+f.step+'" value="'+f.start+'"';
      return '<div class="ml-control"><div class="between"><label id="ml-label-'+f.id+'" for="ml-n-'+f.id+'">'+esc(f.label)+'</label>'+
        '<input type="number" id="ml-n-'+f.id+'"'+attrs+'></div><input type="range" id="ml-r-'+f.id+'" aria-labelledby="ml-label-'+f.id+'"'+attrs+'></div>';
    }).join("");
    root.innerHTML=styles+'<div class="ml-labs stack">'+
      '<div class="tabs" role="group" aria-label="Choose a calculation">'+Object.entries(labs).map(([id,l])=>'<button type="button" data-lab="'+id+'" aria-pressed="'+(id===active)+'" class="'+(id===active?"active":"")+'">'+esc(l.name)+'</button>').join("")+'</div>'+
      '<div class="ml-board"><section class="panel ml-view stack"><div class="ml-name"><h2>'+esc(lab.title)+'</h2><p class="small muted">'+esc(lab.intro)+'</p></div>'+
      '<div class="row ml-scenarios"><span class="kicker">Scenarios</span>'+Object.keys(lab.presets).map((n,i)=>'<button type="button" data-example="'+i+'">'+esc(n)+'</button>').join("")+'</div>'+
      '<div class="ml-stats" aria-live="polite" aria-atomic="true"></div>'+
      '<div><div class="between"><div class="kicker ml-unit"></div><div class="row ml-legend"></div></div><div class="ml-plot" tabindex="0" role="slider" aria-valuemin="0"></div></div>'+
      '<p class="ml-equation"></p><p class="ml-read"></p></section>'+
      '<section class="panel stack ml-config"><div class="between"><span class="kicker">'+(fromClose?"Inputs from the curve":"Model inputs")+'</span><button type="button" class="plain ml-reset">Reset</button></div>'+
      (lab.choice?'<div class="tabs ml-kind" role="group" aria-label="Option type">'+lab.choice.map((name,i)=>'<button type="button" data-kind="'+i+'">'+name+'</button>').join("")+'</div>':"")+
      controls+'<div class="ml-table table-wrap"></div></section></div>'+
      (active==="bond"?'<details class="panel ml-cash"'+(fromClose?" open":"")+'><summary>Cash flows by coupon date</summary><div class="ml-cash-rows"></div></details>':"")+
      '<section class="panel stack ml-notes"><div class="kicker">Calculation &amp; assumptions</div><p class="ml-math small muted"></p><div class="row">'+lab.sources.map(([title,url])=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(title)+' ↗</a>').join("")+'</div></section></div>';
    const box=get(".ml-plot");
    // The inspector samples the displayed curves independently of the model inputs.
    let inspected=0;
    function inspect(i,show) {
      const {xs,lines,xf,yf}=chart;
      inspected=Math.max(0,Math.min(xs.length-1,i));
      const x=xs[inspected], graph=box.querySelector(".ml-graph");
      const {left,right,width}=graph.dataset;
      const px=(Number(left)+(right-left)*(x-xs[0])/(xs.at(-1)-xs[0]))*box.clientWidth/width;
      const tip=box.querySelector(".ml-tip"), guide=box.querySelector(".ml-guide");
      const inputValue=active==="fx"?sign(x,2)+"%":active==="credit"?fmt(x,1)+"Y":active==="risk"?sign(x,2):active==="options"?usd(x,2):xf(x);
      const values=lines.map(s=>yf(s.f(x)));
      box.setAttribute("aria-valuenow",String(inspected));
      box.setAttribute("aria-valuetext",inputValue+", "+lines.map((s,k)=>s.name+" "+values[k]).join(", "));
      tip.hidden=guide.hidden=!show;
      if(!show) return;
      tip.innerHTML='<strong>'+esc(inputValue)+'</strong>'+lines.map((s,k)=>'<div><span style="color:var(--'+s.color+')">'+esc(s.name)+'</span><b>'+esc(values[k])+'</b></div>').join("");
      guide.style.left=px+"px";
      tip.style.left=Math.max(0,Math.min(box.clientWidth-tip.offsetWidth,px>box.clientWidth/2?px-12-tip.offsetWidth:px+12))+"px";
    }
    function draw() {
      box.innerHTML=plot(chart,box.clientWidth);
      box.setAttribute("aria-label","Inspect "+chart.yLabel+" by "+chart.xLabel);
      box.setAttribute("aria-valuemax",String(chart.xs.length-1));
      inspect(chart.focus===undefined?0:chart.xs.indexOf(chart.focus),false);
    }
    function pointer(e) {
      const graph=box.querySelector(".ml-graph");
      const rect=graph.getBoundingClientRect(), {left,right,width}=graph.dataset;
      const fraction=((e.clientX-rect.left)*width/rect.width-left)/(right-left);
      const xs=chart.xs, x=xs[0]+fraction*(xs.at(-1)-xs[0]);
      inspect(xs.reduce((best,v,i)=>Math.abs(v-x)<Math.abs(xs[best]-x)?i:best,0),true);
    }
    box.addEventListener("pointermove",pointer);
    box.addEventListener("pointerdown",pointer);
    box.addEventListener("pointerleave",e=>{if(e.pointerType!=="touch") inspect(inspected,false);});
    box.addEventListener("blur",()=>inspect(inspected,false));
    box.addEventListener("keydown",e=>{
      const index={ArrowRight:inspected+1,ArrowUp:inspected+1,ArrowLeft:inspected-1,ArrowDown:inspected-1,End:chart.xs.length-1,Home:0,Escape:inspected}[e.key];
      if(typeof index!=="number") return;
      e.preventDefault();
      inspect(index,e.key!=="Escape");
    });
    const fieldKey={bond:"shock",options:"spot",fx:"move",making:"inv",risk:"b",credit:"term"}[active];
    const presets=Object.values(lab.presets);
    const table=get(".ml-table");
    table.addEventListener("click",e=>{
      const row=e.target.closest("tr[data-level]");
      if(!row) return;
      const level=Number(row.dataset.level);
      restore({...state,[fieldKey]:level});
      if(e.detail===0)table.querySelector("tr[aria-current=true] button").focus();
    });
    function refresh() {
      const result=lab.calc(state);
      chart=result.chart;
      for(const f of lab.fields) get("#ml-r-"+f.id).style.setProperty("--pos",100*(state[f.id]-f.min)/(f.max-f.min)+"%");
      get(".ml-equation").textContent=result.equation;
      const headers=result.ladder.slice(0,4);
      table.innerHTML='<span class="kicker">'+(fieldKey?"Sensitivity · select a row":"Yield by maturity")+'</span><table><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join("")+'</tr></thead><tbody>'+
        result.ladder[4].map(row=>'<tr'+(fieldKey?' data-level="'+row[4]+'" aria-current="'+row[5]+'"':'')+'>'+row.slice(0,4).map((v,i)=>'<td>'+(i===0&&fieldKey?'<button type="button" aria-label="Set '+esc(headers[0]+" "+v)+'">'+esc(v)+'</button>':esc(v))+'</td>').join("")+'</tr>').join("")+'</tbody></table>';
      root.querySelectorAll("[data-example]").forEach((b,i)=>{
        const p=presets[i], target=typeof p==="function"?p(state):{...defaults,...p};
        b.setAttribute("aria-pressed",String(Object.entries(target).every(([k,v])=>state[k]===v)));
      });
      get(".ml-stats").innerHTML=result.stats.map(([n,v,d])=>'<div class="stat"><span>'+esc(n)+'</span><strong class="mono">'+esc(v)+'</strong><small>'+esc(d)+'</small></div>').join("");
      get(".ml-unit").textContent=chart.yLabel;
      get(".ml-legend").innerHTML=chart.lines.map(s=>'<span><i style="border-top:2px '+(s.dash?"dashed":"solid")+' var(--'+s.color+')"></i>'+esc(s.name)+'</span>').join("");
      get(".ml-read").textContent=result.read;
      get(".ml-math").textContent=result.math;
      if(active==="bond" && get(".ml-cash").open)get(".ml-cash-rows").innerHTML=cashFlowTable(state);
      root.querySelectorAll("[data-kind]").forEach(b=>{
        const selected=Number(b.dataset.kind)===state.kind;
        b.classList.toggle("active",selected);
        b.setAttribute("aria-pressed",String(selected));
      });
      draw();
    }
    function restore(overrides={},kind=state.kind) {
      state={...defaults,...overrides,kind};
      for(const f of lab.fields) get("#ml-n-"+f.id).value=get("#ml-r-"+f.id).value=state[f.id];
      refresh();
    }
    root.querySelectorAll("[data-lab]").forEach(b=>b.addEventListener("click",()=>M.go("labs",b.dataset.lab)));
    get(".ml-reset").addEventListener("click",()=>restore({},0));
    root.querySelectorAll("[data-example]").forEach(b=>b.addEventListener("click",()=>{
      const v=Object.values(lab.presets)[Number(b.dataset.example)];
      restore(typeof v==="function"?{...state,...v(state)}:v);
    }));
    root.querySelectorAll("[data-kind]").forEach(b=>b.addEventListener("click",()=>{
      state.kind=Number(b.dataset.kind);
      refresh();
    }));
    for(const f of lab.fields) {
      const num=get("#ml-n-"+f.id), range=get("#ml-r-"+f.id);
      range.addEventListener("input",()=>{
        state[f.id]=Number(range.value);
        num.value=range.value;
        refresh();
      });
      const sync=commit=>{
        if(num.value==="" || !Number.isFinite(num.valueAsNumber)) {
          if(commit) num.value=state[f.id];
          return;
        }
        if(!commit && !num.validity.valid) return;
        state[f.id]=clamp(f,num.valueAsNumber);
        range.value=state[f.id];
        if(commit) num.value=state[f.id];
        refresh();
      };
      num.addEventListener("input",()=>sync(false));
      num.addEventListener("blur",()=>sync(true));
      num.addEventListener("change",()=>sync(true));
      num.addEventListener("keydown",e=>{if(e.key==="Enter") {e.preventDefault();num.blur();}});
    }
    if(active==="bond")get(".ml-cash").ontoggle=()=>{
      if(get(".ml-cash").open)get(".ml-cash-rows").innerHTML=cashFlowTable(state);
    };
    restore();
    const watcher=new ResizeObserver(draw);
    watcher.observe(box);
    return ()=>watcher.disconnect();
  });
})();

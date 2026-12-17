(function initMarkets(){
  "use strict";
  const {fmt,signed,esc,spark,chart}=window.Markets;
  const db={"tre":[["2026-12-01",4.3,4.32,4.52,4.69,4.84,4.85,4.89,4.96,5.06,5.46,5.41],["2026-12-02",4.29,4.33,4.52,4.72,4.86,4.88,4.91,4.98,5.07,5.46,5.42],["2026-12-03",4.29,4.34,4.52,4.71,4.86,4.89,4.92,4.99,5.08,5.47,5.42],["2026-12-04",4.28,4.34,4.51,4.67,4.79,4.81,4.85,4.91,5.01,5.42,5.37],["2026-12-07",4.28,4.37,4.54,4.68,4.79,4.78,4.84,4.91,5.01,5.41,5.37],["2026-12-08",4.29,4.37,4.54,4.71,4.83,4.81,4.85,4.92,5.01,5.42,5.38],["2026-12-09",4.3,4.38,4.54,4.7,4.78,4.74,4.78,4.84,4.92,5.35,5.31],["2026-12-10",4.29,4.36,4.54,4.7,4.78,4.75,4.78,4.84,4.93,5.35,5.3],["2026-12-11",4.29,4.37,4.55,4.69,4.74,4.72,4.73,4.8,4.88,5.3,5.26],["2026-12-14",4.29,4.39,4.58,4.69,4.72,4.7,4.7,4.76,4.86,5.28,5.24]],"fx":[["2026-12-01",1.0907,174.37,0.83543,0.9193,20026.07,1.4085,7.2691,1.6403],["2026-12-02",1.0856,175.17,0.83385,0.9223,19988.12,1.4055,7.2306,1.6386],["2026-12-03",1.0827,173.61,0.834,0.9187,19926.61,1.4007,7.2094,1.6363],["2026-12-04",1.0801,173.95,0.83413,0.9223,19880.54,1.4002,7.2049,1.6444],["2026-12-07",1.0865,174.31,0.8367,0.9259,19963.79,1.4051,7.2423,1.6482],["2026-12-08",1.0846,174.25,0.8349,0.9278,19955.01,1.4028,7.2381,1.6488],["2026-12-09",1.088,175.38,0.8339,0.9303,19992.38,1.4064,7.2617,1.6507],["2026-12-10",1.0855,174.98,0.83418,0.9324,19954.1,1.4035,7.2427,1.6486],["2026-12-11",1.082,174.42,0.83505,0.9297,19898.95,1.4024,7.2284,1.6561],["2026-12-14",1.0754,174.07,0.83538,0.9306,19806.18,1.3968,7.1966,1.6583],["2026-12-15",1.0733,173.92,0.83685,0.9321,19765.89,1.3963,7.1896,1.6661]]};
  const UST="https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve";
  const ECB="https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html";
  const FOMC="https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm";
  const SEP="https://www.federalreserve.gov/monetarypolicy/fomcprojtabl20261209.htm";
  const terms=["1M","3M","6M","1Y","2Y","3Y","5Y","7Y","10Y","20Y","30Y"];
  const currencies=["USD","JPY","GBP","CHF","IDR","SGD","CNY","AUD"];
  const pairs=["USD/IDR","USD/SGD","EUR/USD","USD/JPY","GBP/USD","USD/CHF","USD/CNY","AUD/USD","EUR/CHF","EUR/JPY"];
  const relative=(rate,old)=>100*(rate/old-1);
  const cross=(row,pair)=>{
    const [a,b]=pair.split("/"),r=ccy=>ccy==="EUR"?1:row[currencies.indexOf(ccy)+1];
    return r(b)/r(a);
  };
  const delta=(d,unit=" bp",digits=0)=>`<span class="mono ${d>1e-7?"up":d< -1e-7?"down":"muted"}">${signed(d,digits)}${unit}</span>`;
  const external=(url,name)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)} ↗</a>`;
  const date=(s,short=false)=>new Date(s+"T12:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:short?undefined:"numeric",timeZone:"UTC"});
  const fmtDate=d=>date(d,true);
  const tags={spot:"Spot FX",fx:"Cross rates",yield:"Rates",fed:"Fed",news:"News"};
  function chartCard(title,sub,val,change,plot,foot){
    return `<article class="panel stack"><div class="between"><h2>${title}</h2><span class="small muted">${sub}</span></div><div class="row"><strong class="term-number">${val}</strong>${change}</div>${chart(plot)}<div class="small muted">${foot}</div></article>`;
  }
  function tape(){
      const [prev,last]=db.tre.slice(-2),[f0,f1]=db.fx.slice(-2);
      const item=(route,label,level,change,day)=>`<a href="#terminal/${route}" title="Daily reference · ${date(day)}"><span>${label}</span><b>${level}</b>${change}</a>`;
      return `<div class="term-tape" aria-label="Daily market reference levels">${[5,9,11].map(i=>item("us"+terms[i-1].toLowerCase(),"US "+terms[i-1],fmt(last[i])+"%",delta((last[i]-prev[i])*100),last[0])).join("")}${["EUR/USD","USD/JPY","USD/IDR"].map(pair=>{
        const fx=cross(f1,pair);
        return item(pair.replace("/","").toLowerCase(),pair,fmt(fx,pair==="USD/IDR"?0:pair==="USD/JPY"?2:4),delta(relative(fx,cross(f0,pair)),"%",2),f1[0]);
      }).join("")}</div>`;
  }
  function drawRates(el,{levels,prior,changes,labels,asTicks,latest,previous,onPick,selection}){
    // Both plots use the same x scale and pointer so that direction and size stay aligned.
    const {esc,signed,fmt}=window.Markets;
    const width=Math.max(225,el.clientWidth),compact=width<540;
    const count=levels.length, left=compact?11:22,right=width-(compact?52:64),step=(right-left)/(count-1);
    const x=i=>left+step*i, top=17, bottom=compact?170:211, mid=bottom+(compact?61:70),barH=compact?35:39,height=mid+barH+29;
    const scale=asTicks?1:100;
    const levelsAll=levels.concat(prior||[]).map(v=>v*scale);
    const min=Math.min(...levelsAll),max=Math.max(...levelsAll);
    const interval=[1,2,3,4,5,10,15,20,25,30,40,50,75,100,200,250,500,1000,2000].find(d=>d>=(max-min)/5.6)||2500;
    const lo=Math.floor((min-interval*.12)/interval)*interval,hi=Math.ceil((max+interval*.12)/interval)*interval;
    const y=v=>bottom-(bottom-top)*(v*scale-lo)/(hi-lo);
    const format=n=>asTicks?signed(n,0)+" bp":fmt(n)+"%";
    const ink=v=>v===0?"var(--muted)":v<0?"var(--down)":"var(--up)";
    const maxChg=Math.max(1,...changes.map(Math.abs));
    const col=Math.min(33,Math.max(3,step*.47)),dominant="var(--accent)",secondary="var(--blue)";
    const points=arr=>arr.map((v,i)=>`${x(i)},${y(v)}`).join(" ");
    const t=(cx,cy,label,anchor="middle",color="var(--muted)")=>`<text x="${cx}" y="${cy}" text-anchor="${anchor}" fill="${color}">${esc(label)}</text>`;
    let s=`<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-size="${compact?10:11}" font-family="var(--mono)" aria-hidden="true">`;
    for(let v=lo;v<=hi;v+=interval){
      const y0=y(v/scale);
      s+=`<path d="M${left} ${y0}H${right}" stroke="var(--line)"/>`+t(width-1,y0+4,format(v/scale),"end");
    }
    const skip=Math.max(1,Math.ceil((prior?23:46)/step));
    for(let i=0;i<count;i++){
      if(i%skip===0&&count-1-i>=skip||i===count-1){
        s+=`<path d="M${x(i)} ${top}V${bottom}" stroke="var(--line)" opacity=".7"/>`+t(x(i),height-5,labels[i],!i&&!prior?"start":"middle");
      }
    }
    if(prior)s+=`<polyline points="${points(prior)}" stroke="${secondary}" opacity=".95" stroke-width="1.5" stroke-dasharray="4 3" fill="none"/>`;
    if(!prior)s+=`<path d="M${left} ${bottom} L${points(levels)} L${right} ${bottom} Z" fill="${dominant}" opacity=".045"/>`;
    s+=`<polyline points="${points(levels)}" stroke="${dominant}" stroke-width="2.2" stroke-linejoin="round" fill="none"/>`;
    levels.forEach((v,i)=>{
      s+=`<circle cx="${x(i)}" cy="${y(v)}" r="${i===count-1?3.9:3}" fill="${dominant}" stroke="var(--panel)" stroke-width="1.2"/>`;
    });
    s+=`<path d="M${left} ${mid}H${right}" stroke="var(--edge)"/>`+t(width-1,mid+4,"0 bp","end");
    changes.forEach((v,i)=>{
      if(!Number.isFinite(v))return;
      const h=Math.max(1,Math.abs(v)*barH/maxChg),cy=mid+(v>0?-h:h);
      s+=`<rect x="${x(i)-col/2}" y="${v>0?mid-h:mid}" width="${col}" height="${h}" fill="${ink(v)}" opacity=".83"/>`;
      if(step>=(maxChg<10?20:27))s+=t(x(i),cy+(v>0?-5:12),signed(v,0),"middle",ink(v));
    });
    s+=`<g class="cursor-layer" opacity="0"><path d="M0 ${top}V${height-20}" stroke="var(--muted)" stroke-dasharray="3 3"/><circle r="5" fill="${dominant}" stroke="var(--panel)" stroke-width="1.5"/></g></svg>`;
    el.innerHTML=s+'<div class="chart-hint" hidden></div>';
    const layer=el.querySelector(".cursor-layer"),dot=layer.querySelector("circle"),hint=el.querySelector(".chart-hint");
    let index=Math.min(selection||0,count-1);
    function inspect(i,tooltip=true){
      index=i;
      layer.setAttribute("transform",`translate(${x(i)} 0)`);layer.setAttribute("opacity","1");
      dot.setAttribute("cy",y(levels[i]));
      hint.hidden=!tooltip;
      const ch=Number.isFinite(changes[i])?signed(changes[i],0)+" bp":"—";
      const label=`${labels[i]} · ${format(levels[i])} · ${ch}`;
      el.setAttribute("aria-valuenow",i);el.setAttribute("aria-valuetext",label);
      if(!tooltip)return;
      hint.innerHTML=`<strong>${esc(labels[i])}</strong><div>${prior?latest:"Level"} <b class="accent">${format(levels[i])}</b></div>${prior?`<div>${previous} <b>${format(prior[i])}</b></div>`:""}<div>${prior?"Change":"1 session"} <b style="color:${ink(changes[i])}">${ch}</b></div>`;
      hint.style.left=Math.max(0,Math.min(width-hint.offsetWidth,x(i)>width*.5?x(i)-hint.offsetWidth-14:x(i)+14))+"px";
    }
    const leave=()=>{layer.setAttribute("opacity","0");hint.hidden=true};
    const lookup=e=>Math.min(count-1,Math.max(0,Math.round((e.clientX-el.getBoundingClientRect().left-left)/step)));
    el.setAttribute("aria-valuemax",count-1);
    el.onpointermove=el.onpointerdown=e=>inspect(lookup(e));
    el.onpointerleave=el.onblur=leave;
    el.onfocus=()=>inspect(index);
    el.onclick=e=>{if(prior)onPick(lookup(e))};
    el.onkeydown=e=>{
      let next=index;
      if(e.key==="ArrowLeft"||e.key==="ArrowDown")next--;
      else if(e.key==="ArrowRight"||e.key==="ArrowUp")next++;
      else if(e.key==="Home")next=0;
      else if(e.key==="End")next=count-1;
      else if(e.key==="Enter"&&prior){onPick(index);return}
      else if(e.key==="Escape"){leave();return}
      else return;
      e.preventDefault();inspect(Math.min(count-1,Math.max(0,next)));
    };
    inspect(index,false);leave();
    return {inspect,leave};
  }
  function rates(host,opening="curve",interval){
    const data=db.tre,last=data.at(-1),prev=data.at(-2),curr=last.slice(1);
    const spreads=[["2s10s",5,9],["5s30s",7,11],["3m10y",2,9]];
    const bp=(a,b)=>Math.round((a-b)*100);
    const tenors=terms.map((term,i)=>({term,series:data.map(d=>d[i+1]),move:bp(curr[i],prev[i+1])}));
    const modes=[1,5,data.length-1].filter((n,i,a)=>n<data.length&&a.indexOf(n)===i);
    let selected=opening,back=modes.includes(interval)?interval:modes.includes(5)?5:1,observer,pen;
    const focus=selector=>host.querySelector(selector)?.focus({preventScroll:true});
    function select(name,selector){
      selected=name;
      const route=terms.includes(name)?"us"+name.toLowerCase():name.toLowerCase();
      history.replaceState(null,"","#terminal/"+route+"-"+back+"d");
      paint();
      if(selector)focus(selector);
      const head=host.querySelector(".rate-main");
      if(head.getBoundingClientRect().bottom<100)head.scrollIntoView({block:"start"});
    }
    function paint(){
      observer?.disconnect();
      const past=data.at(-1-back),k=terms.indexOf(selected),spr=spreads.find(s=>s[0]===selected);
      const shape=!spr&&k<0,from=fmtDate(past[0]),to=fmtDate(last[0]);
      const levels=shape?curr:spr?data.map(d=>bp(d[spr[2]],d[spr[1]])):tenors[k].series;
      const prior=shape?past.slice(1):null;
      const changes=levels.map((v,i)=>shape?bp(v,prior[i]):i===0?null:spr?v-levels[i-1]:bp(v,levels[i-1]));
      const signedBp=n=>signed(n,0)+" bp";
      const pct=n=>fmt(n,2)+"%";
      const c2=bp(last[5],past[5]),c10=bp(last[9],past[9]),slope=c10-c2;
      const move=n=>n===0?"held steady":`${n>0?"rose":"fell"} ${Math.abs(n)} bp`;
      const angle=slope===0?"was unchanged":`${slope>0?"widened":"narrowed"} ${Math.abs(slope)} bp`;
      const run=levels.at(-1)-levels.at(-1-back);
      const ds=from+" – "+to;
      const text=shape?`The 2-year yield ${move(c2)} and the 10-year ${move(c10)}. The spread ${angle}${slope?" to":" at"} ${signedBp(bp(last[9],last[5]))}.`:
        spr?`The ${terms[spr[2]-1]} yield of ${pct(last[spr[2]])} minus the ${terms[spr[1]-1]} yield of ${pct(last[spr[1]])} gives a spread of ${signedBp(levels.at(-1))}. It ${move(run)} since ${from}.`:
        `The ${selected} yield ${move(Math.round(run*100))} from ${pct(past[k+1])} on ${from} to ${pct(last[k+1])} on ${to}.`;
      const spreadTabs=spreads.map(([id,l,h])=>`<button data-spread="${id}" aria-pressed="${id===selected}"><span>${id}</span><b>${signedBp(bp(last[h],last[l]))}</b>${delta(bp(last[h],last[l])-bp(past[h],past[l]))}</button>`).join("");
      const title=shape?"US Treasury curve":spr?spr[0]+" spread":selected+" Treasury yield";
      const choices=modes.map(n=>`<button data-back="${n}" aria-pressed="${n===back}" title="Compare with ${date(data.at(-1-n)[0])}">${n+"D"}</button>`).join("");
      const tenor=(!shape&&!spr&&k>=3)?k+1:9;
      const years=parseInt(terms[tenor-1],10);
      const price=(coupon,y)=>{const r=y/200,n=years*2;return Math.abs(r)<1e-9?100+coupon*years:100*(1+r)**(-n)+(coupon/2)*(1-(1+r)**(-n))/r};
      const change=bp(last[tenor],past[tenor]);
      const bondRoute="bond-close-"+years+"-"+Math.round(past[tenor]*100)+"-"+(change<0?"m":"p")+Math.abs(change);
      const pnl=(price(past[tenor],last[tenor])-100)*10000;
      const changeLabel=Math.abs(pnl)<.5?"$0":(pnl>0?"+":"−")+"$"+fmt(Math.abs(pnl),0);
      host.innerHTML=`<div class="term-board">
        <section class="rate-main panel">
          <div class="rate-heading between">
            <h2>${title}</h2>
            <div class="range-group" aria-label="Comparison interval"><span>Compare</span>${choices}</div>
          </div>
          <div class="rate-controls"><button id="curve-view" aria-pressed="${shape}">Curve</button>${spreadTabs}</div>
          <div class="rate-legend"><span>${shape?to:(spr?signedBp(levels.at(-1)):pct(levels.at(-1)))}</span>${shape?`<span>${from}</span>`:`<span>${fmtDate(data[0][0])} – ${to}</span>`}<small>${shape?"Change since "+from:"Daily change"} · bp</small></div>
          <div id="rate-chart" role="slider" aria-label="${title}. Use arrow keys to read observations.${shape?" Press Enter to open a maturity.":""}" aria-valuemin="0" tabindex="0"></div>
          <div class="rate-foot small">${shape?"Select a maturity for its daily history. Tenors are equally spaced.":`Daily observations over ${data.length} sessions. Select Curve to compare maturities.`} Source: US Treasury daily par yield curve, ${fmtDate(data[0][0])} – ${to}.<a href="#labs/curve">Curve lab →</a></div>
        </section>
        <aside class="panel term-boardlist">
          <div class="between"><h3>Par yields</h3><span class="mono small muted">${date(last[0])}</span></div>
          <div class="term-labels"><span>Term</span><span>Yield</span><span>1D</span><span>${back===1?`${data.length-1}D`:back+"D"}</span><span>Trend</span></div>
          ${tenors.map(({term,move,series},i)=>{
            const v=bp(curr[i],past[i+1]),trend=series.at(-1)-series[0];
            return `<button data-tenor="${term}" class="term-row" aria-pressed="${term===selected}"><b>${term}</b><span>${pct(curr[i])}</span>${delta(move,"")}${delta(back===1?bp(curr[i],series[0]):v,"")}${spark(series,trend<0?"var(--down)":trend>0?"var(--up)":"var(--muted)")}</button>`;
          }).join("")}
          <div class="list-foot small muted">Changes in bp <span>${data.length} sessions</span></div>
        </aside>
      </div>
      <div class="rate-research">
        <div><div class="kicker">Curve commentary &nbsp; / &nbsp; ${ds}</div><p>${text}</p><div class="row small">${external(UST,"Treasury data")}<a href="#desks/rates">Rates desk →</a></div></div>
        <div><div class="kicker">Worked example &nbsp; / &nbsp; ${terms[tenor-1]} note</div>
        <p>A hypothetical $1m par bond with a ${pct(past[tenor])} coupon, repriced at ${pct(last[tenor])}, changes in value by <b class="mono ${pnl>.5?"up":pnl<-.5?"down":""}">${changeLabel}</b>.</p>
        <div class="row small"><a href="#labs/${bondRoute}">Inspect the cash flows →</a><small>Fixed maturity, no carry</small></div></div>
      </div>`;
      window.Markets.closeBond={face:1000000,years,y:past[tenor],c:past[tenor],shock:change};
      const target=host.querySelector("#rate-chart");
      const config={levels,prior,changes,labels:shape?terms:data.map(r=>fmtDate(r[0])),asTicks:!!spr,latest:to,previous:from,selection:shape?8:levels.length-1,onPick:i=>select(terms[i],"#curve-view")};
      let width;
      const resize=()=>{if(target.clientWidth&&target.clientWidth!==width){width=target.clientWidth;pen=drawRates(target,config)}};
      resize();observer=new ResizeObserver(resize);observer.observe(target);
      host.querySelector("#curve-view").onclick=()=>select("curve","#curve-view");
      host.querySelectorAll("[data-spread]").forEach(b=>b.onclick=()=>select(b.dataset.spread,`[data-spread="${b.dataset.spread}"]`));
      host.querySelectorAll("[data-back]").forEach(b=>b.onclick=()=>{back=+b.dataset.back;select(selected,`[data-back="${back}"]`)});
      host.querySelectorAll("[data-tenor]").forEach((btn,i)=>{
        btn.onclick=()=>select(btn.dataset.tenor,`[data-tenor="${btn.dataset.tenor}"]`);
        if(shape){
          btn.onpointerenter=btn.onfocus=()=>pen?.inspect(i);
          btn.onpointerleave=btn.onblur=()=>pen?.leave();
        }
      });
    }
    paint();
    return ()=>observer?.disconnect();
  }
  function fx(host,opening){
    let pair=opening||pairs[0],amount=1000000;
    const data=db.fx,latest=data.at(-1);
    const pretty=(n,p)=>fmt(n,/IDR|JPY/.test(p)?2:4);
    function paint(){
      const a=data.map(row=>cross(row,pair)),n=a.at(-1),m=relative(n,a.at(-2));
      const [base,quote]=pair.split("/");
      host.innerHTML=`<div class="term-board"><div class="stack">${chartCard(pair,"ECB reference rates · "+date(data[0][0])+" – "+date(latest[0]),pretty(n,pair),delta(m,"%",2),{series:[{name:pair,values:a}],labels:data.map(r=>fmtDate(r[0])),title:pair+" daily cross",format:v=>pretty(v,pair),height:233},`One ${base} buys ${pretty(n,pair)} ${quote}. ${base} ${m>0?"strengthened":m<0?"weakened":"was unchanged"} against ${quote} since the previous fixing. Calculated from euro reference rates.`)}
        <div class="panel between"><label class="field">Amount in ${base}<input id="amount" type="number" min="0" max="1000000000000" value="${amount}" step="any"></label><div><div class="kicker">Equivalent · ${quote}</div><output class="mono" id="converted" for="amount"></output></div></div></div>
        <aside class="stack"><div class="panel term-boardlist"><div class="between"><h3>Currency pairs</h3><span class="tag">${data.length} sessions</span></div>
          <div class="term-labels"><span>Pair</span><span>Rate</span><span>1 day</span><span>History</span></div>${pairs.map(p=>{
            const arr=data.map(row=>cross(row,p)),d=relative(arr.at(-1),arr.at(-2));
            return `<button class="term-row" data-pair="${p}" aria-pressed="${pair===p}"><b>${p}</b><span>${pretty(arr.at(-1),p)}</span>${delta(d,"%",2)}${spark(arr,d<0?"var(--down)":"var(--up)")}</button>`;
          }).join("")}</div><div class="inset small muted">${external(ECB,"ECB daily reference rates")} · Indicative crosses. Actual client prices include a spread. <a href="#desks/em">Explore the EM desk →</a></div></aside></div>`;
      const el=host.querySelector("#amount");
      el.oninput=()=>{const valid=el.value!==""&&el.validity.valid; if(valid)amount=+el.value;host.querySelector("#converted").textContent=valid?fmt(amount*n,2):"Check amount"};
      el.oninput();
      host.querySelectorAll("[data-pair]").forEach(btn=>btn.onclick=()=>{pair=btn.dataset.pair;paint();host.querySelector(`[data-pair="${pair}"]`).focus({preventScroll:true})});
    }
    paint();
  }
  function fed(host){
    const fields=[["quote","Futures price",95.90,90,100,.005],["before","Starting EFFR (%)",4,0,10,.01],["days","Days at old rate",15,0,29,1]];
    host.innerHTML=`<div class="grid2">
      <div class="stack">${chartCard("Fed funds target","9 Dec 2026","4.00–4.25%",'<span class="tag">+25 bp</span>',{title:"FOMC median projections",labels:["2026","2027","2028","2029","Long run"],series:[{name:"Policy rate",values:[4.1,4.6,4.1,3.6,3.4]},{name:"PCE inflation",values:[3.7,2.4,2.2,2,2],color:"var(--blue)"}],format:v=>fmt(v,1)+"%"},`December 2026 median participant projections. The policy path reflects officials’ views. Compare it with market pricing in ${external("https://www.cmegroup.com/markets/interest-rates/cme-fedwatch-tool.html","FedWatch")}.`)}
        <div class="between small">${external(FOMC,"FOMC decision")}${external(SEP,"Projection tables")}</div></div>
      <div class="panel stack"><div class="between"><h2>Meeting pricing</h2><span class="tag">Simulation</span></div>
      <p class="small muted">Explore the probability implied by a hypothetical 30-day fed funds futures contract. Assume a single meeting and a choice between holding and a 25 bp move.</p>
      ${fields.map(([id,name,v,min,max,step])=>`<div class="field"><label class="between" for="ff-${id}">${name}<output id="v-${id}"></output></label><input type="range" id="ff-${id}" value="${v}" min="${min}" max="${max}" step="${step}"></div>`).join("")}
      <div class="inset stack" id="fed-result" aria-live="polite"></div>
      <div class="small muted">The contract averages the effective rate over all calendar days. This illustration ignores risk premia and any other rate changes. ${external("https://www.cmegroup.com/articles/2023/understanding-the-cme-group-fedwatch-tool-methodology.html","CME methodology")}</div></div></div>`;
    function draw(){
      const [q,r,d]=fields.map(([id])=>{const n=+host.querySelector("#ff-"+id).value;host.querySelector("#v-"+id).textContent=fmt(n,id==="days"?0:id==="quote"?3:2);return n});
      const mean=100-q,after=(30*mean-d*r)/(30-d),bps=(after-r)*100,p=Math.abs(bps)*4;
      host.querySelector("#fed-result").innerHTML=`<strong>${p>100.0001?"Outside this two-outcome model":p<.0001?"100% implied hold":fmt(p,1)+"% weight on a 25 bp "+(bps<0?"cut":"hike")}</strong><span class="small">Monthly average ${fmt(mean,3)}% · Implied rate after meeting ${fmt(after,3)}%<br>(${fmt(mean,3)} × 30 − ${fmt(r)} × ${d}) ÷ ${30-d}</span>${p>100.0001?'<small>The implied change exceeds 25 bp. A larger move or a different assumption is needed.</small>':`<div class="prob"><div style="width:${Math.min(p,100)}%"></div></div>`}`;
    }
    host.querySelectorAll("input").forEach(el=>el.oninput=draw);draw();
  }
  function news(host){
    const [t0,t]=db.tre.slice(-2),[f0,f]=db.fx.slice(-2),usd=cross(f,"USD/IDR");
    const stories=[
      [f[0],"FX",`USD/IDR at ${fmt(usd)} in ECB crosses`,`The dollar moved ${signed(relative(usd,cross(f0,"USD/IDR")),2)}% against the rupiah from the previous reference rate.`,ECB,"terminal/fx","Open currencies"],
      [t[0],"Rates",`Ten-year Treasury yield at ${fmt(t[9])}%`,`The ten-year moved ${signed(100*(t[9]-t0[9]),0)} bp on the day. The 2s10s spread was ${signed(100*(t[9]-t[5]),0)} bp.`,UST,"terminal/yield","Explore the curve"],
      ["2026-12-10","Inflation","US consumer prices fall 0.1% in November","Headline CPI rose 3.7% over twelve months. The monthly figure is seasonally adjusted.","https://www.bls.gov/news.release/archives/cpi_12102026.htm","shocks/cpi","Model an inflation surprise"],
      ["2026-12-09","Policy","Fed raises target range by a quarter point","The December decision brought the target range to 4.00–4.25%.",FOMC,"terminal/fed","See the rate path"],
      ["2026-12-04","Jobs","US payrolls little changed in November","The initial report put the payroll change at −6,000 with unemployment at 4.0%.","https://www.bls.gov/news.release/archives/empsit_12042026.pdf","shocks/jobs","Model a jobs surprise"]
    ].sort((a,b)=>b[0].localeCompare(a[0]));
    host.innerHTML=`<div class="layout"><article class="panel stack"><div class="between"><h2>Market headlines</h2><span class="tag">Dated briefing</span></div>${stories.map(([d,k,title,body,url,slug,label])=>`<section class="term-story"><div class="kicker">${date(d)} · ${k}</div><h3>${title}</h3><p class="muted small">${body}</p><div class="row small">${external(url,"Source")}<a href="#${slug}">${label} →</a></div></section>`).join("")}</article><aside class="panel stack"><h3>Release feeds</h3><p class="small muted">Refresh the rates and FX headlines from their data panels. For new releases, visit the source desks below. The remaining stories are archived.</p>${external("https://www.federalreserve.gov/newsevents/pressreleases.htm","Federal Reserve")}${external("https://www.bls.gov/schedule/","US data calendar")}${external("https://www.ecb.europa.eu/press/pr/date/html/index.en.html","ECB press room")}${external("https://www.bi.go.id/en/publikasi/ruang-media/news-release/Default.aspx","Bank Indonesia")}</aside></div>`;
  }
  const startDate=()=>new Date(Date.now()-31*86400000).toISOString().slice(0,10);
  function check(key,rows){
    return rows.filter(row=>/^\d{4}-\d\d-\d\d$/.test(row[0])&&row.length===(key==="tre"?12:9)&&row.slice(1).every(n=>Number.isFinite(n)&&(key==="tre"?Math.abs(n)<50:n>0))).sort((a,b)=>a[0].localeCompare(b[0])).slice(-21);
  }
  async function fetchSeries(key,signal){
    const url=key==="fx"?`https://api.frankfurter.dev/v2/rates?base=EUR&from=${startDate()}&quotes=${currencies.join(",")}&providers=ecb`:
    `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml?data=daily_treasury_yield_curve&field_tdr_date_value=${new Date().getFullYear()}`;
    const resp=await fetch(url,{signal,credentials:"omit",referrerPolicy:"no-referrer"});if(!resp.ok)throw Error("Feed unavailable");
    if(key==="fx"){
      const byDate=new Map();
      for(const {date,base,quote,rate} of await resp.json()){
        if(base!=="EUR"||!currencies.includes(quote))continue;
        if(!byDate.has(date))byDate.set(date,{});
        byDate.get(date)[quote]=rate;
      }
      return Array.from(byDate,([day,map])=>[day,...currencies.map(c=>map[c])]);
    }
    const xml=new DOMParser().parseFromString(await resp.text(),"application/xml");
    return Array.from(xml.getElementsByTagNameNS("*","properties"),row=>{
      const field=name=>row.getElementsByTagNameNS("*",name)[0]?.textContent;
      return [field("NEW_DATE")?.slice(0,10),...terms.map(s=>+(field("BC_"+s.replace("Y","YEAR").replace("M","MONTH"))||NaN))];
    });
  }
  function importCurve(raw){
    const [head,...rows]=raw.trim().replaceAll('"',"").split(/\r?\n/);
    const names=head.toLowerCase().split(",").map(v=>v.trim());
    const idx=terms.map(s=>names.indexOf(s.toLowerCase().replace("y"," yr").replace("m"," mo")));
    return rows.filter(row=>row.trim()).map(row=>{
      const cells=row.split(","),[m,d,y]=cells[0].split("/");
      return [`${y}-${m.padStart(2,"0")}-${d.padStart(2,"0")}`,...idx.map(i=>+(cells[i]?.trim()||NaN))];
    });
  }
  const cached={};
  for(const key of ["tre","fx"]){
    try{const rows=check(key,JSON.parse(localStorage.getItem("markets."+key)));
      if(rows.length>=2&&rows.at(-1)[0]>=db[key].at(-1)[0]){db[key]=rows;cached[key]=true}
    }catch{}
  }
  window.Markets.register("terminal",(root,param)=>{
    const pair=pairs.find(p=>p.replace("/","").toLowerCase()===param);
    const [instrument,days]=param.split("-");
    const term=terms.find(t=>"us"+t.toLowerCase()===instrument)||["2s10s","5s30s","3m10y"].find(s=>s===instrument);
    const page=pair?"spot":Object.hasOwn(tags,param)?param:term||instrument==="curve"?"yield":"spot";
    const key=page==="fx"||page==="spot"?"fx":"tre";
    root.dataset.screen=page;
    const tools=document.getElementById("page-utility");
    tools.innerHTML='<div class="tabs">'+Object.entries(tags).map(([k,t])=>`<button data-route="${k}" aria-pressed="${page===k}">${t}</button>`).join("")+'<a href="#labs/options">Options</a><a href="#desks/credit">Credit</a><a href="#desks/commodities">Commodities</a></div>';
    tools.insertAdjacentHTML("beforeend",'<span class="feed-dates mono"></span>');
    tools.querySelectorAll("button").forEach(b=>b.onclick=()=>window.Markets.go("terminal",b.dataset.route));
    const canUpdate=page==="yield"||page==="fx"||page==="spot";
    root.className="terminal-screen";
    root.innerHTML=`<div id="tape"></div><div id="terminal-main"></div>${canUpdate?`<div class="between small feed-line"><span role="status" id="feed-msg" class="muted"></span><div class="row">${key==="tre"?`<input type="file" accept=".csv" hidden id="rate-file"><button class="plain" id="choose-file">Import CSV</button>`:""}<button id="refresh-data">Refresh ${key==="fx"?"ECB":"Treasury"} data ↻</button></div></div>`:""}`;
    let dispose;
    function paint(){
      dispose?.();
      root.querySelector("#tape").innerHTML=page==="spot"?"":tape();
      tools.querySelector(".feed-dates").textContent=page==="spot"?"ECB · "+date(db.fx.at(-1)[0])+"   /   Simulated quotes":"Daily data   /   US "+fmtDate(db.tre.at(-1)[0])+"   FX "+fmtDate(db.fx.at(-1)[0]);
      if(page==="spot"){
        dispose=window.Markets.spot(root.querySelector("#terminal-main"),{data:db.fx,bonds:db.tre,terms,cross,date,opening:pair,source:ECB});
        return;
      }
      dispose=({yield:rates,fx,news,fed})[page](root.querySelector("#terminal-main"),pair||term,parseInt(days,10));
    }
    paint();
    if(!canUpdate)return;
    const msg=root.querySelector("#feed-msg"),refresh=root.querySelector("#refresh-data");
    const show=()=>msg.textContent=`${cached[key]?"Saved daily data":"Reference snapshot"} · ${date(db[key].at(-1)[0])} · ${key==="fx"?"ECB via Frankfurter":"US Treasury"}`;
    show();
    let controller;
    function set(rows){
      const val=check(key,rows);
      if(!root.isConnected||val.length<2||val.at(-1)[0]<db[key].at(-1)[0])throw Error("No newer data");
      db[key]=val;cached[key]=true;
      try{localStorage.setItem("markets."+key,JSON.stringify(val))}catch{}
      paint();show();msg.textContent="Updated · "+date(val.at(-1)[0]);
    }
    refresh.onclick=async()=>{
      msg.textContent="Checking for new daily observations…";refresh.disabled=true;
      controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),9000);
      try{set(await fetchSeries(key,controller.signal))}
      catch{msg.textContent=`Couldn’t get newer data. Showing ${date(db[key].at(-1)[0])}. `+(key==="tre"?"You can load the official Treasury CSV.":"")}
      finally{clearTimeout(timer);refresh.disabled=false}
    };
    if(key==="tre"){
      const picker=root.querySelector("#rate-file");
      root.querySelector("#choose-file").onclick=()=>picker.click();
      picker.onchange=async()=>{const file=picker.files[0];if(!file)return;try{
        if(file.size>5000000)throw Error("Large file");
        set(importCurve(await file.text()))
      }catch{msg.textContent="Choose a current US Treasury daily par yield CSV with at least two complete dates."}finally{picker.value=""}};
    }
    return ()=>{controller?.abort();dispose?.()};
  });
})();

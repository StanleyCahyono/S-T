window.Markets.spot = function spot(host,config){
  "use strict";
  const {data,bonds,terms,cross,date,opening,source}=config;
  const {fmt,signed,esc}=window.Markets;
  const $=s=>host.querySelector(s),all=s=>Array.from(host.querySelectorAll(s));
  const day=d=>date(d,true),last=data.length-1;
  const instruments=[
    ["EUR/USD",1],["USD/JPY",1.4],["GBP/USD",1.6],["EUR/CHF",2],["USD/CHF",1.6],
    ["AUD/USD",1.2],["USD/SGD",2.4],["EUR/JPY",2.2],["USD/CNY",4],["USD/IDR",10]
  ].map(([pair,width])=>{
    const [base,quote]=pair.split("/");
    const dp=quote==="IDR"?1:quote==="JPY"?3:5;
    const scale=10**dp,series=data.map(row=>cross(row,pair));
    return {pair,base,quote,code:base+quote,width,initial:width,series,scale,dp,
      changes:series.map((v,i)=>i?100*(v/series[i-1]-1):null)};
  });
  let selected=Math.max(0,instruments.findIndex(p=>p.pair===opening)),side=1,asOf=last,amount=1e6;
  let seriesMode="mid",tableMode="prices",windowSize=10,sortKey=0,sortAsc=true,filter="";
  const cur=()=>instruments[selected];
  let mode="stream",follow=true,state="connecting",disconnect,refreshTimer,monitor,closed=false;
  let preferTicks=true;
  const utc=time=>new Date(time).toISOString().slice(11,19);
  const when=time=>new Date(time).toISOString().slice(0,19).replace("T"," ");
  const label=()=>mode==="local"?"yfinance 1m":"Yahoo";
  const current=p=>follow&&mode!=="ecb"?p.tick:null;
  const fresh=p=>state==="open"&&p.tick&&Date.now()-p.tick.time<(mode==="local"?180000:120000);
  const sourceName=p=>current(p)?(fresh(p)?(mode==="local"?"YF 1m":"Yahoo"):"Stale"):"ECB";
  const quoteDay=p=>current(p)?when(p.tick.time):data[asOf][0];
  const quoteChange=p=>current(p)?p.tick.pct:p.changes[asOf];
  const shift=p=>Number.isFinite(quoteChange(p))?change(quoteChange(p)):'<span class="muted">—</span>';
  const sourceTime=p=>current(p)?(Date.now()-p.tick.time>86400000?day(quoteDay(p).slice(0,10)):utc(p.tick.time)):day(data[asOf][0]);
  const activeTicks=()=>follow&&mode!=="ecb"&&preferTicks&&cur().ticks?.length>0;
  for(const p of instruments)p.ticks=[];
  // The last Yahoo print anchors the simulated spread. Explicit row indexes
  // always mean ECB history, even when live data is flowing.
  const price=(p,direction,i)=>(Math.round((i===undefined&&current(p)?p.tick.price:p.series[i??asOf])*p.scale)+direction*Math.round(p.width*5))/p.scale;
  const number=(p,value)=>fmt(value,p.dp);
  const digits=(p,direction)=>{
    const full=number(p,price(p,direction)),cut=full.length-(p.dp===1?4:3);
    return `<span class="fx-digits"><small>${full.slice(0,cut)}</small><b>${full.slice(cut,cut+2)}</b><i>${p.dp===1?".":""}${full.at(-1)}</i></span>`;
  };
  const change=v=>`<span class="${Math.abs(v)<.005?"muted":v>0?"up":"down"}">${signed(v,2)}%</span>`;
  const pairOptions=instruments.map((p,i)=>`<option value="${i}">${p.code}</option>`).join("");
  host.className="fx-work";
  host.innerHTML=`<section aria-label="Indicative spot prices" class="fx-rack"></section>
    <div class="fx-local-help" hidden>Personal Python feed · Run <code>uv run tools/markets/quotes.py</code> from the repository on this machine. The helper reads one-minute bars on port 47865. <a href="https://github.com/StanleyCahyono/S-T/blob/main/tools/markets/quotes.py" target="_blank" rel="noopener noreferrer">Source ↗</a></div>
    <button class="fx-more" aria-expanded="false">Show all 10 pairs</button>
    <div class="fx-desk">
      <section class="fx-heat">
        <div class="fx-caption"><h2>ECB daily returns</h2><span>Daily change (%)</span></div>
        <div class="fx-scale"><span>−0.75</span><i></i><span>+0.75</span><button class="fx-now">Latest</button></div>
        <div class="fx-matrix"></div>
      </section>
      <div class="fx-window-slot">
        <section class="fx-analysis" aria-label="Spot FX analysis">
          <div class="fx-grip">
            <i aria-hidden="true"></i><h2>Spot analysis</h2><span class="fx-stamp"></span>
            <button class="fx-home" title="Dock panel" aria-label="Dock panel" hidden>Dock</button>
            <button class="fx-enlarge" title="Expand analysis" aria-label="Expand analysis"><svg width="13" height="13" viewBox="0 0 15 15" fill="none" stroke="currentColor"><path d="M1 6V1h5M9 1h5v5M1 9v5h5m3 0h5V9"/></svg></button>
          </div>
          <div class="fx-split">
            <div class="fx-graph">
              <div class="fx-bar">
                <button data-plot="ticks" title="Prices received during this session">Ticks</button><button data-plot="mid" aria-pressed="true">ECB rate</button><button data-plot="move" aria-pressed="false">Day Δ</button>
                <span class="fx-range"><button data-sessions="5">5D</button><button data-sessions="10" aria-pressed="true">10D</button></span>
              </div>
              <div class="fx-metrics"></div>
              <div class="fx-chart" role="slider" aria-label="Explore daily FX fixings with the arrow keys" tabindex="0" aria-valuemin="0"></div>
            </div>
            <div class="fx-ticket">
              <div class="fx-caption"><h3>Quote preview</h3><span>Simulation</span></div>
              <label>Pair<select data-field="currency">${pairOptions}</select></label>
              <div class="fx-side" role="group" aria-label="Client side"><button data-side="-1">Sell</button><button data-side="1">Buy</button></div>
              <label><span class="fx-amount-label">Amount</span><input data-field="amount" inputmode="decimal" type="text" autocomplete="off" maxlength="18" value="1,000,000"></label>
              <label>Spread (pips)<input data-field="spread" type="number" min="0" max="100" step="0.2"></label>
              <div class="fx-terms"></div>
              <button class="fx-calc" aria-expanded="false">View calculation</button>
            </div>
          </div>
          <div class="fx-explain" hidden></div>
        </section>
      </div>
    </div>
    <section class="fx-sheet" aria-label="Reference data">
      <div class="fx-bar">
        <button data-table="prices" aria-pressed="true">Spot quotes</button>
        <button data-table="fixings">Daily fixings</button>
        <button data-table="rates">Treasury yields</button>
        <div class="fx-utils"><input type="search" placeholder="Filter rows" aria-label="Filter rows" maxlength="24"><button class="fx-download">Export CSV</button></div>
      </div>
      <div class="fx-table-wrap"></div>
      <div class="fx-note"><span><a href="${esc(source)}" target="_blank" rel="noopener noreferrer">ECB reference rates ↗</a> &nbsp; <span class="yf-attribution">Yahoo Finance last prices may be delayed. Times in UTC. </span>Bid and offer prices are simulated. No orders are sent.</span><button class="fx-defaults">Reset quotes</button></div>
    </section>`;
  const rack=$(".fx-rack"),matrix=$(".fx-matrix"),ticket=$(".fx-ticket"),field=s=>$(`[data-field="${s}"]`);
  const displayAmount=()=>Number.isFinite(amount)?amount.toLocaleString("en-US",{maximumFractionDigits:2}):"—";
  const tools=document.querySelector(".feed-dates");
  tools.innerHTML=`<div class="yf-strip">
    <select aria-label="Quote feed"><option value="stream">Yahoo Finance</option><option value="local">yfinance · local</option><option value="ecb">ECB daily</option></select>
    <span class="yf-state"></span>
    <button type="button" class="yf-resume" hidden>Resume</button>
    <span class="yf-sim">Simulated bid / offer</span>
  </div>`;
  const statusLabel=tools.querySelector(".yf-state"),resume=tools.querySelector(".yf-resume");
  const selector=tools.querySelector("select");
  function feedState(){
    const n=instruments.filter(fresh).length;
    const rate=mode==="local"?"recent":"updating";
    const fallback=state==="offline"?(mode==="local"?"Local feed offline":"Reconnecting"):state==="paused"?"Paused":state==="connecting"?"Connecting":state==="open"?(instruments.some(p=>p.tick)?"Quotes stale":"Waiting for ticks"):"ECB daily";
    statusLabel.dataset.ready=follow&&mode!=="ecb"&&n>0?"true":"false";
    statusLabel.textContent=mode==="ecb"||!follow?"ECB · "+date(data[asOf][0]):n?`${n}/${instruments.length} ${rate} · UTC`:fallback+" · UTC";
    statusLabel.title="Yahoo times are in UTC. ECB prices are dated daily reference rates. If a symbol stops updating, its last price is marked stale.";
    resume.hidden=mode==="ecb"||follow;
    $(".fx-local-help").hidden=mode!=="local";
    $(".fx-now").textContent=mode==="ecb"?"Latest":"Resume feed";
    $(".fx-now").disabled=mode==="ecb"?asOf===last:follow;
    $(".fx-download").hidden=tableMode==="prices"&&follow&&mode!=="ecb";
    $(".fx-note .yf-attribution").hidden=mode==="ecb";
  }
  function updateTicks(){
    refreshTimer=undefined;
    if(closed||!host.isConnected)return;
    feedState();
    if(!follow||mode==="ecb")return;
    instruments.forEach((p,i)=>{
      if(!p.tick)return;
      const box=$(`[data-box="${i}"]`),head=box.querySelector(".fx-pair");
      const next=sourceName(p),time=quoteDay(p);
      if(box.dataset.stamp===time&&box.dataset.src===next&&box.dataset.latest===String(p.tick.price))return;
      const old=+box.dataset.latest;
      box.dataset.stamp=time;box.dataset.src=next;box.dataset.latest=String(p.tick.price);
      head.firstElementChild.textContent=next;
      head.lastElementChild.outerHTML=shift(p);
      const clock=box.querySelector(".fx-size span");
      clock.textContent=sourceTime(p);clock.title=label()+" · "+time+" UTC";
      const lastPrice=clock.nextElementSibling;
      lastPrice.title=label()+" · "+(mode==="local"?"One-minute close":"Last price");
      lastPrice.textContent=number(p,price(p,0));
      for(const b of box.querySelectorAll("[data-dir]")){
        const d=Number(b.dataset.dir);
        b.querySelector(".fx-digits").outerHTML=digits(p,d);
        b.setAttribute("aria-label",`${d<0?"Sell":"Buy"} ${p.base} at ${number(p,price(p,d))} ${p.quote} · simulated`);
      }
      if(old>0&&old!==p.tick.price&&fresh(p)&&!matchMedia("(prefers-reduced-motion: reduce)").matches)
        head.animate([{backgroundColor:p.tick.price>old?"#22634c":"#7c3838"},{backgroundColor:"transparent"}],{duration:560});
    });
    paintMetrics();termsView();
    if(preferTicks&&!chart.querySelector("output:not([hidden])"))plot();
    if(tableMode==="prices")table(true);
  }
  const schedule=()=>{if(!closed&&!refreshTimer)refreshTimer=setTimeout(updateTicks,350)};
  function startFeed(){
    disconnect?.();
    clearTimeout(refreshTimer);refreshTimer=undefined;
    for(const p of instruments){p.tick=null;p.ticks=[]}
    mode=selector.value;
    follow=mode!=="ecb";preferTicks=follow;seriesMode="mid";asOf=last;
    state=follow?"connecting":"daily";
    if(follow){
      disconnect=window.Markets.yahoo.connect(mode,(id,tick)=>{
        const p=instruments.find(item=>item.code===id);
        if(!p)return;
        p.tick=tick;
        if(p.ticks.at(-1)?.time===tick.time)p.ticks.pop();
        p.ticks.push(tick);
        if(p.ticks.length>180)p.ticks.shift();
        schedule();
      },s=>{state=s;schedule()});
    }
    redraw();
  }
  function restoreFeed(){
    asOf=last;follow=mode!=="ecb";preferTicks=follow;seriesMode="mid";redraw();
  }
  selector.onchange=startFeed;
  resume.onclick=restoreFeed;
  function historyAt(i,index){
    follow=false;preferTicks=false;
    asOf=index;selected=i;
    if(i>=4)expand(true);
    redraw();
  }
  function quoteMarkup(p,i){
    const half=d=>`<button class="fx-half ${d<0?"fx-bid":"fx-ask"}" data-quote="${i}" data-dir="${d}" aria-label="${d<0?"Sell":"Buy"} ${p.base} at ${number(p,price(p,d))} ${p.quote} · simulated">
      <span class="fx-dealer">${d<0?"Bid":"Offer"}</span>${digits(p,d)}
      <span class="fx-action">${d<0?"Sell":"Buy"} ${p.base}</span></button>`;
    return `<article class="fx-instrument${selected===i?" chosen":""}" data-box="${i}" data-src="${sourceName(p)}">
      <button data-select="${i}" class="fx-pair" aria-pressed="${i===selected}" aria-label="Analyze ${p.pair}"><span>${sourceName(p)}</span><strong>${p.code}</strong>${shift(p)}</button>
      <div class="fx-prices">${half(-1)}${half(1)}<span class="fx-gap" title="Full spread in pips">${fmt(p.width,1)}</span></div>
      <div class="fx-size"><span title="${current(p)?label()+" · ":""}${quoteDay(p)}${current(p)?" UTC":""}">${sourceTime(p)}</span><span title="${current(p)?label()+" · "+(mode==="local"?"One-minute close":"Last price"):"ECB reference"}">${number(p,price(p,0))}</span><b>${displayAmount()}</b></div></article>`;
  }
  function paintRack(only=-1){
    if(only===-1)rack.innerHTML=instruments.map(quoteMarkup).join("");
    else rack.querySelector(`[data-box="${only}"]`).outerHTML=quoteMarkup(instruments[only],only);
  }
  function shading(v){
    const mix=Math.min(1,Math.abs(v)/.75);
    const a=[255,222,119],b=v<0?[239,103,72]:[113,202,125];
    return `rgb(${a.map((c,i)=>Math.round(c+(b[i]-c)*mix)).join(",")})`;
  }
  function heat(){
    const first=Math.max(1,Math.min(last-9,asOf)),dates=data.slice(first,first+10);
    matrix.style.setProperty("--cols",dates.length);
    matrix.innerHTML=`<div class="fx-cellrow fx-dates"><span>Pair</span>${dates.map(([d],i)=>`<button data-day="${first+i}" title="${date(d)}" aria-pressed="${!follow&&asOf===first+i}">${day(d)}</button>`).join("")}</div>`+
      instruments.map((p,i)=>`<div class="fx-cellrow"><button data-select="${i}" aria-pressed="${selected===i}">${p.code}</button>${dates.map(([d],j)=>{
        const n=j+first,v=p.changes[n],desc=`${p.pair} · ${date(d)} · ${signed(v,2)}%`;
        return `<button class="fx-cell" data-heat="${i}" data-time="${n}" aria-label="${desc}" title="${desc}" aria-pressed="${!follow&&n===asOf&&selected===i}" style="background:${shading(v)}">${signed(v,2).replace("+","")}</button>`;
      }).join("")}</div>`).join("");
    feedState();
    const active=matrix.querySelector(".fx-cell[aria-pressed=true]")||matrix.querySelector(".fx-dates button:last-child");
    if(active){
      const x=active.getBoundingClientRect().left-matrix.getBoundingClientRect().left;
      if(x+active.offsetWidth>matrix.clientWidth)matrix.scrollLeft+=x+active.offsetWidth-matrix.clientWidth;
      else if(x<62)matrix.scrollLeft-=62-x;
    }
  }
  function termsView(){
    const p=cur(),q=price(p,side),m=price(p,0),bid=price(p,-1),offer=price(p,1);
    const valid=Number.isFinite(amount)&&amount>0&&amount<=1e12;
    field("amount").setAttribute("aria-invalid",!valid);
    const calc=$(".fx-calc");
    calc.disabled=!valid;
    if(!valid){$(".fx-explain").hidden=true;calc.setAttribute("aria-expanded","false");calc.textContent="View calculation"}
    $(".fx-terms").innerHTML=valid?
      `<div>${side>0?"Offer":"Bid"}<b>${number(p,q)}</b></div><div>${side>0?"Pay":"Receive"} ${p.quote}<strong>${fmt(q*amount)}</strong></div>`:
      `<span class="down">Enter an amount above 0, up to 1 trillion.</span>`;
    $(".fx-explain").innerHTML=valid?`<strong>${side>0?"Buy":"Sell"} ${displayAmount()} ${p.base}</strong> at the dealer’s ${side>0?"offer":"bid"}. ${displayAmount()} × ${number(p,q)} = ${fmt(q*amount)} ${p.quote}.<br>Relative to the reference price of ${number(p,m)}, this side costs ${fmt(Math.abs(q-m)*amount)} ${p.quote}. Crossing the full spread at unchanged prices costs ${fmt((offer-bid)*amount)} ${p.quote}.`:"";
  }
  function updateTicket(){
    const p=cur();
    field("currency").value=String(selected);field("spread").value=fmt(p.width,1);
    $(".fx-amount-label").textContent="Amount · "+p.base;
    all("[data-side]").forEach(b=>{b.setAttribute("aria-pressed",Number(b.dataset.side)===side);b.textContent=(b.dataset.side==="1"?"Buy ":"Sell ")+p.base});
    termsView();
  }
  function paintMetrics(){
    const p=cur();
    feedState();
    $(".fx-stamp").textContent=p.code+"  /  "+(current(p)?sourceName(p)+" · "+sourceTime(p)+" UTC":"ECB · "+date(data[asOf][0]));
    $(".fx-metrics").innerHTML=`<div>${current(p)?(mode==="local"?"1m close":"Last"):"ECB rate"}<b>${number(p,price(p,0))}</b></div><div>Daily change<b>${shift(p)}</b></div><div>Spread<b>${fmt(p.width,1)} pips</b></div>`;
  }
  function redraw(){
    paintRack();heat();paintMetrics();updateTicket();plot();table();
  }
  function choose(i,direction,dayIndex=asOf){
    const old=selected;
    selected=i;
    if(direction)side=direction;
    if(dayIndex!==asOf){
      asOf=dayIndex;redraw();
    }else{
      [old,selected].forEach(id=>{
        const box=$(`[data-box="${id}"]`);
        box.classList.toggle("chosen",id===selected);
        box.querySelector("[data-select]").setAttribute("aria-pressed",id===selected);
      });
      heat();paintMetrics();updateTicket();plot();table();
    }
    if(i>=4&&matchMedia("(max-width:759px)").matches)expand(true);
  }
  function expand(state){
    rack.classList.toggle("fx-open",state);
    $(".fx-more").setAttribute("aria-expanded",state);
    $(".fx-more").textContent=state?"Show fewer pairs":"Show all 10 pairs";
  }
  const analysis=$(".fx-analysis");
  function handleClick(e){
    const b=e.target.closest("button");
    if(!b)return;
    const d=b.dataset;
    if("quote" in d){
      choose(+d.quote,+d.dir);
      if(ticket.getBoundingClientRect().bottom>innerHeight||ticket.getBoundingClientRect().top<0)ticket.scrollIntoView({block:"center"});
    }else if("select" in d)choose(+d.select);
    else if("day" in d)historyAt(selected,+d.day);
    else if("heat" in d)historyAt(+d.heat,+d.time);
    else if("side" in d){side=+d.side;updateTicket()}
    else if("plot" in d){preferTicks=d.plot==="ticks";seriesMode=preferTicks?"mid":d.plot;plot()}
    else if("sessions" in d){preferTicks=false;windowSize=+d.sessions;plot()}
    else if("table" in d){tableMode=d.table;sortKey=0;sortAsc=tableMode!=="fixings";filter="";$(".fx-utils input").value="";table()}
    else if("sort" in d){sortAsc=sortKey===+d.sort?!sortAsc:true;sortKey=+d.sort;table()}
    else if(b.matches(".fx-calc")){
      const more=$(".fx-explain");more.hidden=!more.hidden;
      b.setAttribute("aria-expanded",!more.hidden);
      b.textContent=more.hidden?"View calculation":"Hide calculation";
    }else if(b.matches(".fx-now"))restoreFeed();
    else if(b.matches(".fx-more"))expand(!rack.classList.contains("fx-open"));
    else if(b.matches(".fx-download"))download();
    else if(b.matches(".fx-defaults")){
      instruments.forEach(p=>p.width=p.initial);amount=1e6;
      field("amount").value=displayAmount();
      side=1;restoreFeed();
    }
    if(!b.isConnected&&e.detail===0){
      const key=Object.keys(d)[0];
      const focus=key==="heat"?`[data-heat="${d.heat}"][data-time="${d.time}"]`:`[data-${key}="${d[key]}"]`;
      $(focus)?.focus({preventScroll:true});
    }
  }
  host.addEventListener("click",handleClick);
  field("currency").onchange=e=>choose(+e.target.value);
  field("amount").oninput=e=>{
    const raw=e.target.value.trim().replaceAll(",","");
    amount=/^\d+(\.\d{0,2})?$/.test(raw)?Number(raw):NaN;
    termsView();all(".fx-size b").forEach(el=>el.textContent=displayAmount());
  };
  field("amount").onblur=e=>{if(Number.isFinite(amount))e.target.value=displayAmount()};
  field("spread").oninput=e=>{
    const v=e.target.valueAsNumber;
    if(!e.target.validity.valid||!Number.isFinite(v))return;
    cur().width=v;
    paintRack(selected);paintMetrics();termsView();table();
  };
  field("spread").onchange=e=>{
    if(Number.isFinite(e.target.valueAsNumber))cur().width=Math.max(0,Math.min(100,Math.round(e.target.valueAsNumber*5)/5));
    paintRack(selected);paintMetrics();updateTicket();table();
  };
  $(".fx-utils input").oninput=e=>{filter=e.target.value.trim().toUpperCase();table()};
  const chart=$(".fx-chart");
  function plot(){
    const w=Math.round(chart.clientWidth),h=Math.round(chart.clientHeight);
    if(w<100||h<80)return;
    const p=cur(),ticks=activeTicks(),mid=ticks||seriesMode==="mid";
    const samples=ticks?p.ticks.slice():[];
    const first=ticks?0:Math.max(1,Math.min(last-windowSize+1,asOf)),endIndex=ticks?samples.length-1:Math.min(last,first+windowSize-1);
    const marker=ticks?endIndex:follow?-1:asOf;
    const xlabel=i=>ticks?utc(samples[i].time):day(data[i][0]);
    chart.setAttribute("aria-label",ticks?"Yahoo Finance session prices, ordered by arrival, UTC":"ECB daily fixings. Use the arrow keys to explore.");
    $(".fx-range").hidden=ticks;
    const ticksButton=$('[data-plot="ticks"]');
    ticksButton.disabled=!(follow&&p.tick);
    ticksButton.textContent=mode==="local"?"1m":"Ticks";
    const indices=Array.from({length:endIndex-first+1},(_,i)=>i+first);
    const vals=indices.map(i=>ticks?samples[i].price:mid?price(p,0,i):p.changes[i]);
    const axis=v=>mid?number(p,v):signed(v,2)+"%";
    all("[data-plot]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.plot===(ticks?"ticks":seriesMode)));
    all("[data-sessions]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.sessions===windowSize));
    const vmin=Math.min(...vals),vmax=Math.max(...vals),dif=Math.max(vmax-vmin,20/p.scale);
    const extent=Math.max(.02,Math.abs(vmin),Math.abs(vmax))*1.12;
    const lo=mid?(vmin+vmax)/2-dif*.62:-extent,hi=mid?(vmin+vmax)/2+dif*.62:extent;
    const right=w-(p.dp===1?63:59),top=12,end=h-24,pad=mid?13:Math.min(18,right/indices.length*.4);
    const x=i=>indices.length===1?right/2:pad+(right-pad*2)*(i-first)/(indices.length-1);
    const y=v=>top+(end-top)*(hi-v)/(hi-lo);
    let svg=`<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-size="10.5" font-family="var(--mono)" fill="var(--muted)" aria-hidden="true">`;
    for(let j=0;j<=4;j++){
      const n=lo+(hi-lo)*j/4;
      svg+=`<path d="M2 ${y(n)}H${right}" stroke="${j===2&&!mid?"var(--muted)":"var(--line)"}"/><text x="${w-2}" y="${y(n)+3}" text-anchor="end">${axis(n)}</text>`;
    }
    const every=Math.max(1,Math.ceil((indices.length-1)*(ticks?77:51)/Math.max(1,right-pad*2)));
    for(const i of indices){
      if(i!==endIndex&&(i-first)%every||i!==endIndex&&endIndex-i<every*.7)continue;
      svg+=`<text x="${x(i)}" y="${h-7}" text-anchor="${i===first?"start":i===endIndex?"end":"middle"}">${xlabel(i)}</text>`;
    }
    const line=vals.map((v,j)=>`${x(j+first)},${y(v)}`).join(" ");
    if(mid){
      svg+=`<defs><linearGradient id="spot-fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="var(--plot)" stop-opacity=".52"/><stop offset="1" stop-color="var(--plot)" stop-opacity=".1"/></linearGradient></defs>
        <polygon points="${x(first)},${end} ${line} ${x(endIndex)},${end}" fill="url(#spot-fill)"/>
        <polyline points="${line}" stroke="var(--plot)" stroke-width="1.7" stroke-linejoin="round" fill="none"/>`;
    }
    vals.forEach((v,j)=>{
      const i=j+first,u=x(i),a=y(v),bw=Math.min(26,right/indices.length*.55);
      if(!mid)svg+=`<rect x="${u-bw/2}" y="${Math.min(y(0),a)}" width="${bw}" height="${Math.max(1,Math.abs(y(0)-a))}" fill="${v<0?"var(--down)":"var(--up)"}" opacity=".82"/>`;
      if(marker===i)svg+=`<path d="M${u} ${top}V${end}" stroke="var(--focus)" opacity=".8" stroke-dasharray="3 3"/>`;
      if((mid&&indices.length<22)||marker===i)svg+=`<circle cx="${u}" cy="${a}" r="${marker===i?3.7:2}" fill="${marker===i?"var(--focus)":"var(--plot)"}"/>`;
    });
    chart.innerHTML=svg+`<path class="fx-guide" stroke="var(--muted)" stroke-dasharray="3 3" opacity="0"/></svg><output hidden></output>`;
    const guide=$(".fx-guide"),tip=$(".fx-chart output");
    let active=marker===-1?endIndex:marker;
    function inspect(i,preview=true){
      active=i;
      const label=xlabel(i)+" · "+axis(vals[i-first]);
      chart.setAttribute("aria-valuetext",label);chart.setAttribute("aria-valuenow",i);
      if(!preview)return;
      tip.textContent=label;tip.hidden=false;
      tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x(i)-tip.offsetWidth/2))+"px";
      guide.setAttribute("d",`M${x(i)} ${top}V${end}`);guide.setAttribute("opacity","1");
    }
    const hide=()=>{tip.hidden=true;guide.setAttribute("opacity","0")};
    const locate=e=>Math.max(first,Math.min(endIndex,first+Math.round((e.clientX-chart.getBoundingClientRect().left-pad)/(right-2*pad)*(endIndex-first))));
    chart.setAttribute("aria-valuemin",first);chart.setAttribute("aria-valuemax",endIndex);inspect(active,false);
    chart.onpointermove=e=>inspect(locate(e));chart.onpointerleave=chart.onblur=()=>{hide();if(preferTicks)schedule()};
    chart.onclick=e=>ticks?inspect(locate(e)):historyAt(selected,locate(e));
    chart.onfocus=()=>inspect(active);
    chart.onkeydown=e=>{
      if(e.key==="Enter"){if(!ticks)historyAt(selected,active)}
      else if(e.key==="ArrowRight"||e.key==="ArrowUp")inspect(Math.min(endIndex,active+1));
      else if(e.key==="ArrowLeft"||e.key==="ArrowDown")inspect(Math.max(first,active-1));
      else if(e.key==="Home")inspect(first);
      else if(e.key==="End")inspect(endIndex);
      else if(e.key==="Escape"){hide();if(preferTicks)schedule()}
      else return;
      e.preventDefault();
    };
  }
  let exported=[];
  function table(refresh=false){
    all("[data-table]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.table===tableMode));
    let headers,rows;
    const termMode=tableMode==="rates",prices=tableMode==="prices";
    const streaming=prices&&follow&&mode!=="ecb";
    $(".fx-download").hidden=streaming;
    if(streaming){
      headers=["Pair","As of (UTC)","Source","Last / ref","Sim. bid","Sim. offer","Change (%)","Spread (pips)"];
      rows=instruments.map((p,i)=>{
        const level=d=>number(p,price(p,d)),pct=quoteChange(p);
        return {i,values:[p.code,quoteDay(p),sourceName(p),level(0),level(-1),level(1),Number.isFinite(pct)?signed(pct,2):"—",fmt(p.width,1)]};
      });
    }else if(prices){
      headers=["Pair","Date","Bid","Mid","Offer","Spread (pips)","1D (%)","Previous","Low","High"];
      rows=instruments.map((p,i)=>{
        const obs=p.series.slice(Math.max(0,asOf-9),asOf+1),level=d=>number(p,price(p,d));
        return {i,values:[p.code,data[asOf][0],level(-1),level(0),level(1),fmt(p.width,1),signed(p.changes[asOf],2),number(p,price(p,0,asOf-1)),number(p,Math.min(...obs)),number(p,Math.max(...obs))]};
      });
    }else if(termMode){
      headers=["Tenor","Treasury date","Yield (%)","1D (bp)","Previous (%)","Low (%)","High (%)","Range (bp)"];
      rows=terms.map((term,i)=>{
        const a=bonds.map(b=>b[i+1]),high=Math.max(...a),low=Math.min(...a);
        return {i,values:[term,bonds.at(-1)[0],fmt(a.at(-1)),signed(100*(a.at(-1)-a.at(-2)),0),fmt(a.at(-2)),fmt(low),fmt(high),fmt((high-low)*100,0)]};
      });
    }else{
      headers=["Date","Pair","Bid","Midpoint","Offer","1D (%)","Previous","Move (pips)"];
      const p=cur();
      rows=data.slice(1).map(([d],j)=>{
        const i=j+1,level=s=>number(p,price(p,s,i));
        return {i,values:[d,p.code,level(-1),level(0),level(1),signed(p.changes[i],2),number(p,price(p,0,j)),signed((price(p,0,i)-price(p,0,j))*p.scale/10,1)]};
      });
    }
    if(sortKey>=headers.length){sortKey=0;sortAsc=true}
    rows=rows.filter(row=>row.values.some(v=>v.toUpperCase().includes(filter)));
    rows.sort((a,b)=>{
      if(termMode&&!sortKey)return (a.i-b.i)*(sortAsc?1:-1);
      const v=r=>r.values[sortKey].replace(/,/g,"").replace("−","-");
      const m=v(a),n=v(b);
      return (Number.isFinite(+m)&&Number.isFinite(+n)?m-n:m.localeCompare(n))*(sortAsc?1:-1);
    });
    exported=streaming?[]:[headers,...rows.map(r=>r.values)];
    // Keep focus and pointer targets intact while prices change in place.
    if(refresh&&streaming){
      const shown=all(".fx-table-wrap tbody tr");
      if(shown.length===rows.length&&rows.every(({i},r)=>shown[r].querySelector(`[data-select="${i}"]`))){
        rows.forEach(({values},r)=>values.forEach((v,j)=>{
          if(!j)return;
          const cell=shown[r].cells[j];
          if(cell.textContent!==v)cell.textContent=v;
          if(j===6)cell.className=v.startsWith("−")?"down":v.startsWith("+")?"up":"";
        }));
        return;
      }
    }
    const head=headers.map((s,i)=>`<th ${i===sortKey?`aria-sort="${sortAsc?"ascending":"descending"}"`:""}><button data-sort="${i}">${s}${i===sortKey?sortAsc?" ▴":" ▾":""}</button></th>`).join("");
    const body=rows.map(({values,i})=>{
      const button=prices?`<button data-select="${i}">${values[0]}</button>`:termMode?`<a href="#terminal/us${terms[i].toLowerCase()}">${values[0]}</a>`:`<button data-day="${i}">${date(values[0])}</button>`;
      const metric=termMode?3:prices?6:5;
      return `<tr class="${!termMode&&i===(prices?selected:asOf)?"current":""}"><td>${button}</td>${values.slice(1).map((v,j)=>`<td class="${j+1===metric?v.startsWith("−")?"down":v.startsWith("+")?"up":"":""}">${j===0&&(termMode||prices)&&!streaming?date(v):v}</td>`).join("")}</tr>`;
    }).join("");
    const wrap=$(".fx-table-wrap"),focus=wrap.contains(document.activeElement)?document.activeElement.dataset:null;
    wrap.innerHTML=`<table><thead><tr>${head}</tr></thead><tbody>${body||`<tr><td colspan="${headers.length}">No matching rows</td></tr>`}</tbody></table>`;
    if(focus?.sort)wrap.querySelector(`[data-sort="${focus.sort}"]`)?.focus({preventScroll:true});
    if(focus?.select)wrap.querySelector(`[data-select="${focus.select}"]`)?.focus({preventScroll:true});
  }
  function download(){
    if(!exported.length)return;
    const csv=exported.map(row=>row.map(cell=>`"${cell.replaceAll(",","").replace("−","-").replace(/^\+/,"")}"`).join(",")).join("\r\n");
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
    a.download=(tableMode==="rates"?"treasury-"+bonds.at(-1)[0]:"illustrative-"+tableMode+"-"+data[asOf][0])+".csv";
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  const grip=$(".fx-grip"),dock=$(".fx-home"),zoom=$(".fx-enlarge"),slot=$(".fx-window-slot");
  let drag=null;
  function resetPosition(){
    drag=null;
    analysis.style.removeProperty("transform");
    dock.hidden=true;
  }
  function enlarge(flag){
    resetPosition();
    analysis.classList.toggle("maximized",flag);
    zoom.title=flag?"Restore analysis":"Expand analysis";
    zoom.setAttribute("aria-label",zoom.title);
    if(flag)analysis.scrollIntoView({block:"nearest"});
  }
  zoom.onclick=()=>enlarge(!analysis.classList.contains("maximized"));
  dock.onclick=resetPosition;
  grip.addEventListener("pointerdown",e=>{
    if(e.target.closest("button")||e.button!==0||innerWidth<1024||analysis.classList.contains("maximized"))return;
    const rect=analysis.getBoundingClientRect();
    drag={dx:rect.left-e.clientX,dy:rect.top-e.clientY};
    grip.setPointerCapture(e.pointerId);
  });
  grip.onpointermove=e=>{
    if(!drag)return;
    const start=slot.getBoundingClientRect(),bounds=host.getBoundingClientRect();
    const left=Math.max(bounds.left,Math.min(bounds.right-analysis.offsetWidth,e.clientX+drag.dx));
    const top=Math.max(bounds.top,Math.min(bounds.bottom-analysis.offsetHeight,e.clientY+drag.dy));
    analysis.style.transform=`translate(${Math.round(left-start.left)}px,${Math.round(top-start.top)}px)`;
    dock.hidden=false;
  };
  grip.onlostpointercapture=()=>{drag=null};
  function escape(e){if(e.key==="Escape"&&analysis.classList.contains("maximized"))enlarge(false)}
  window.addEventListener("resize",resetPosition);
  window.addEventListener("keydown",escape);
  function removePanelEvents(){
    window.removeEventListener("resize",resetPosition);window.removeEventListener("keydown",escape);
  }
  startFeed();
  monitor=setInterval(()=>{if(!document.hidden&&follow)schedule()},10000);
  if(selected>3)expand(true);
  const ob=new ResizeObserver(()=>plot());ob.observe($(".fx-chart"));
  return ()=>{closed=true;host.removeEventListener("click",handleClick);disconnect?.();clearInterval(monitor);clearTimeout(refreshTimer);ob.disconnect();removePanelEvents()};
};

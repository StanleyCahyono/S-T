(function marketsCore(){
  "use strict";
  const $=id=>document.getElementById(id);
  const views=new Map(), charts=new WeakMap(), waiting=new Map();
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const fmt=(n,d=2)=>Number(n).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d});
  const signed=(n,d=2)=>(Math.abs(n)<.5*10**-d?"":n>0?"+":"−")+fmt(Math.abs(n),d);
  let serial=0;
  const icon=(d,size=18)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${d}"/></svg>`;
  function spark(arr,color="var(--accent)"){
    const a=Math.min(...arr),b=Math.max(...arr),mid=a===b,id="spark"+(++serial);
    const pts=arr.map((v,i)=>`${1+98*i/Math.max(arr.length-1,1)},${mid?15:28-24*(v-a)/(b-a)}`).join(" ");
    return `<svg class="sparkline" aria-hidden="true" viewBox="0 0 100 32" preserveAspectRatio="none"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".09"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><polygon points="1,32 ${pts} 99,32" fill="url(#${id})"/><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="1.7" stroke-linejoin="round"/></svg>`;
  }
  function chart(options){
    const id="mktplot"+(++serial);
    waiting.set(id,options);
    return `<div class="chart-box" data-mplot="${id}" style="min-height:${options.height||250}px"></div>`;
  }
  function plot(el){
    const cfg=charts.get(el);if(!cfg||!el.isConnected)return;
    const {series,labels,format=v=>fmt(v),height=250,title="Market chart",zero=false}=cfg;
    const all=series.flatMap(s=>s.values).filter(Number.isFinite),n=labels.length;
    if(!all.length||!n){el.textContent="No observations for this period.";return}
    const w=Math.max(170,Math.round(el.clientWidth)),h=height;
    let lo=Math.min(...all),hi=Math.max(...all);
    if(zero){lo=Math.min(lo,0);hi=Math.max(hi,0)}
    const pad=(hi-lo)*.1||Math.max(Math.abs(hi)*.04,.01);
    hi+=pad;lo-=pad;
    const unit=(hi-lo)/5,magnitude=10**Math.floor(Math.log10(unit));
    const step=[1,1.5,2,2.5,3,4,5,6,8,10].find(d=>d*magnitude>=unit)*magnitude;
    hi=step*Math.ceil(hi/step);lo=step*Math.floor(lo/step);
    const ticks=Array.from({length:1+Math.round((hi-lo)/step)},(_,i)=>lo+step*i);
    const left=Math.min(w*.31,Math.max(35,Math.max(...ticks.map(t=>String(format(t)).length))*6.8+10));
    const right=w-Math.min(38,Math.max(13,String(labels[n-1]).length*3.4)),end=h-29;
    const x=i=>left+(right-left)*i/Math.max(n-1,1),y=v=>end-(end-12)*(v-lo)/(hi-lo);
    const every=Math.max(1,Math.ceil((n-1)*Math.max(46,Math.max(...labels.map(l=>String(l).length))*7.7+13)/Math.max(right-left,1)));
    const ink=s=>s.color||"var(--accent)";
    let svg=`<svg viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="${esc(title)}" font-family="var(--mono)" font-size="11" fill="var(--muted)">`;
    ticks.forEach(t=>{svg+=`<path d="M${left} ${y(t)}H${right}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${left-8}" y="${y(t)+4}" text-anchor="end">${esc(format(t))}</text>`});
    if(lo<0&&hi>0)svg+=`<path d="M${left} ${y(0)}H${right}" stroke="var(--muted)" opacity=".55"/>`;
    labels.forEach((l,i)=>{if(i===n-1||i===0||(i%every===0&&i<=n-1-every*.72))svg+=`<text x="${x(i)}" y="${h-7}" text-anchor="middle">${esc(l)}</text>`});
    series.forEach((s,j)=>{
      const c=ink(s),pts=s.values.map((v,i)=>Number.isFinite(v)?[x(i),y(v)]:null).filter(Boolean);
      if(!pts.length)return;
      const p=pts.map(pair=>pair.join(",")).join(" ");
      if(!j){
        const id=el.dataset.mplot+"fill";
        svg+=`<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".09"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs><polygon points="${pts[0][0]},${end} ${p} ${pts.at(-1)[0]},${end}" fill="url(#${id})"/>`;
      }
      svg+=`<polyline fill="none" stroke="${c}" stroke-width="${j?1.6:2.1}" stroke-linejoin="round" stroke-linecap="round" points="${p}"/>`;
      pts.forEach(([u,v],i)=>{if(n<=15||i===pts.length-1)svg+=`<circle cx="${u}" cy="${v}" r="${i===pts.length-1?4:2.8}" fill="${c}" stroke="var(--panel)" stroke-width="1.3"/>`});
    });
    svg+=`<path class="cross" stroke="var(--muted)" stroke-dasharray="4 4" opacity="0"/></svg>`;
    if(series.length>1)svg+='<div class="legend-items">'+series.map(s=>`<span style="--swatch:${ink(s)}">${esc(s.name)}</span>`).join("")+"</div>";
    el.innerHTML=svg+`<div class="chart-hint" hidden></div>`;
    const cross=el.querySelector(".cross"),hint=el.querySelector(".chart-hint");
    el.onpointermove=el.onpointerdown=e=>{
      const b=el.getBoundingClientRect();
      const i=Math.max(0,Math.min(n-1,Math.round((e.clientX-b.left-left)/(right-left)*(n-1))));
      cross.setAttribute("d",`M${x(i)} 9V${end}`);cross.setAttribute("opacity",".8");
      hint.innerHTML=`<strong>${esc(labels[i])}</strong>`+series.map(s=>`<div>${esc(s.name)} <b style="color:${ink(s)}">${Number.isFinite(s.values[i])?esc(format(s.values[i])):"—"}</b></div>`).join("");
      hint.hidden=false;hint.style.left=Math.max(0,Math.min(w-hint.offsetWidth,x(i)>w/2?x(i)-hint.offsetWidth-10:x(i)+10))+"px";
    };
    el.onpointerleave=()=>{hint.hidden=true;cross.setAttribute("opacity","0")};
  }
  const ro=new ResizeObserver(events=>events.forEach(ev=>{const el=ev.target;
    if(Math.round(ev.contentRect.width)!==el.plotW){el.plotW=Math.round(ev.contentRect.width);plot(el)}
  }));
  function chartsIn(node,fn){if(node.nodeType!==1)return;if(node.matches(".chart-box[data-mplot]"))fn(node);node.querySelectorAll(".chart-box[data-mplot]").forEach(fn)}
  new MutationObserver(events=>{
    events.forEach(ev=>{
      ev.removedNodes.forEach(n=>chartsIn(n,el=>ro.unobserve(el)));
      ev.addedNodes.forEach(n=>chartsIn(n,el=>{
        const key=el.dataset.mplot;
        if(waiting.has(key)){charts.set(el,waiting.get(key));waiting.delete(key)}
        ro.observe(el);
      }));
    });
    if(waiting.size>150)waiting.clear();
  }).observe($("view"),{childList:true,subtree:true});
  const pages={
    terminal:["Terminal","Market monitor",""],
    desks:["Desks","Trading floor","Follow a client order through pricing, execution and risk."],
    shocks:["Shocks","Market shocks","Change a surprise and trace its impact across assets."],
    replay:["Replay","Historical replay","Follow the evidence as it unfolded, one event at a time."],
    labs:["Labs","Pricing & risk","Move a single input and see how price, payoff or risk changes."],
    machine:["Macro","Macro model","Run a policy experiment and compare two paths over twelve quarters."],
    voice:["Voice","Voice practice","Practice aloud, then copy a round to ChatGPT or Claude for feedback."]
  };
  const commands=[
    ["SPOT","FX quotes & market structure","terminal/spot"],["YIELD","US Treasury yield curve","terminal/yield"],...["1M","3M","6M","1Y","2Y","3Y","5Y","7Y","10Y","20Y","30Y"].map(s=>[s,"US Treasury · "+s+" yield","terminal/us"+s.toLowerCase()]),...["USDIDR","EURUSD","USDJPY","GBPUSD","USDSGD","USDCHF","USDCNY","AUDUSD","EURJPY","EURCHF"].map(s=>[s,s.slice(0,3)+"/"+s.slice(3)+" · FX reference","terminal/"+s.toLowerCase()]),["FX","Spot FX","terminal/spot"],["CROSS","Currency converter & history","terminal/fx"],["FED","FOMC projections & meeting pricing","terminal/fed"],
    ["BOND","Bond price & DV01","labs/bond"],["HIST","Historical market replay","replay"],["RISK","Exposure & correlation","labs/risk"],["MACRO","Economic machine","machine"],["NEWS","Market headlines","terminal/news"],
    ["DESK","Trading floor","desks"],["SHOCK","Market shock simulator","shocks"],["VOICE","Voice sessions","voice"],["LAB","All financial labs","labs"],
    ["CURVE","Yield curve simulator","labs/curve"],["OPT","Options & Greeks","labs/options"],["CARRY","Currency carry trade","labs/fx"],["MM","Market making","labs/making"],["CDS","Credit lab","labs/credit"],
    ["2S10S","2Y / 10Y spread","terminal/2s10s"],["5S30S","5Y / 30Y spread","terminal/5s30s"],["3M10Y","3M / 10Y spread","terminal/3m10y"],
    ["IDR","Emerging markets · USD/IDR","desks/em"],["G10","FX desk","desks/g10"],["OIL","Commodities desk","desks/commodities"],["UST","Rates desk","desks/rates"],["EQUITY","Equity derivatives","desks/equity"],["CREDIT","Credit desk","desks/credit"],["GLOBAL","Global macro desk","desks/macro"],
    ["CPI","Inflation surprise","shocks/cpi"],["JOBS","Payroll surprise","shocks/jobs"],["YEN","Yen carry unwind","shocks/yen"],["BWOOD","Macro debate · unofficial","voice/macro"],["MATH","Trading floor mental math","voice/math"],
    ...["1997 Asian financial crisis","2008 Lehman Brothers","2013 Taper tantrum","2015 Swiss franc","2020 Pandemic","2022 UK gilts","2023 Silicon Valley Bank","2024 Yen carry"].map(s=>[s.slice(0,4),s.slice(5),"replay/"+s.slice(0,4)])
  ];
  let dispose;
  function navigate(){
    if(location.hash==="#main")return;
    const [slug,arg=""]=location.hash.slice(1).toLowerCase().split("/");
    const key=Object.hasOwn(pages,slug)?slug:"terminal";
    if(typeof dispose==="function")dispose();
    dispose=undefined;
    const [,title,intro]=pages[key];
    document.body.dataset.page=key;document.title=`${title} · Markets`;$("page-name").textContent=title;$("page-intro").textContent=intro;
    $("page-utility").replaceChildren();
    document.querySelectorAll("#nav a").forEach(a=>{if(a.hash==="#"+key)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
    const root=document.createElement("div");
    $("view").replaceChildren(root);
    try{
      if(!views.has(key))throw Error("Unavailable module "+key);
      dispose=views.get(key)(root,/^[a-z0-9-]{1,36}$/.test(arg)?arg:"");
    }catch(err){
      console.error(err);root.innerHTML='<div class="panel">This workspace could not open. <a href="markets.html">Reload Markets</a></div>';
    }
    window.scrollTo(0,0);
  }
  function go(key,arg){const hash="#"+key+(arg?"/"+arg:"");if(hash===location.hash)navigate();else location.hash=hash}
  function palette(){
    const light=document.documentElement.dataset.theme==="light";
    $("palette").innerHTML=icon(light?"M21 13a9 9 0 0 1-10-10 9 9 0 1 0 10 10Z":"M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19");
    $("palette").title="Use "+(light?"dark":"light")+" theme";
    $("palette").setAttribute("aria-label",$("palette").title);
    document.querySelector('meta[name="theme-color"]').content=light?"#ffffff":"#27282d";
  }
  function wireSearch(){
    const field=$("command"),box=$("matches");let current=0,hits=[];
    const close=()=>{box.hidden=true;field.setAttribute("aria-expanded","false");field.removeAttribute("aria-activedescendant")};
    function choose(i){const match=hits[i];if(!match)return;field.value="";field.blur();close();go(match[2])}
    function show(){
      const term=field.value.trim().toUpperCase();
      hits=commands.filter(([k,t,r])=>(k+" "+t+" "+r).toUpperCase().includes(term)).sort((a,b)=>Number(b[0]===term)-Number(a[0]===term));
      current=0;
      box.innerHTML=hits.map(([k,t],i)=>`<button type="button" role="option" tabindex="-1" aria-selected="${!i}" id="pick-${i}" data-i="${i}"><code>${k}</code>${esc(t)}</button>`).join("")||'<div class="small">No matches. Try BOND, FX or HIST.</div>';
      box.hidden=false;box.scrollTop=0;field.setAttribute("aria-expanded","true");if(hits.length)field.setAttribute("aria-activedescendant","pick-0");
    }
    field.addEventListener("focus",show);field.addEventListener("input",show);field.addEventListener("click",show);
    field.addEventListener("keydown",e=>{
      if(e.key==="Escape"){field.value="";field.blur();close();return}
      if(e.key==="Enter"){e.preventDefault();choose(current);return}
      if(!hits.length||!["ArrowDown","ArrowUp"].includes(e.key))return;
      e.preventDefault();current=(current+hits.length+(e.key==="ArrowDown"?1:-1))%hits.length;
      Array.from(box.children).forEach((b,i)=>b.setAttribute("aria-selected",i===current?"true":"false"));
      field.setAttribute("aria-activedescendant","pick-"+current);box.children[current].scrollIntoView({block:"nearest"});
    });
    box.addEventListener("mousedown",e=>e.preventDefault());
    box.addEventListener("click",e=>{const b=e.target.closest("[data-i]");if(b)choose(+b.dataset.i)});
    document.addEventListener("pointerdown",e=>{if(!e.target.closest(".command"))close()});
    document.addEventListener("focusin",e=>{if(!e.target.closest(".command"))close()});
    document.addEventListener("keydown",e=>{
      if(((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k")||(e.key==="/"&&!e.target.closest("input,textarea,select,[contenteditable]"))){
        e.preventDefault();field.focus();field.select();show();
      }
    });
  }
  function start(){
    $("nav").innerHTML=Object.entries(pages).map(([slug,[name,full]],i)=>`<a href="#${slug}" aria-keyshortcuts="${i+1}" title="${full} (${i+1})">${name}</a>`).join("");
    $("palette").onclick=()=>{const theme=document.documentElement.dataset.theme==="light"?"dark":"light";document.documentElement.dataset.theme=theme;try{localStorage.setItem("markets.theme",theme)}catch{}palette()};
    palette();wireSearch();
    const clocks=[["uk","Europe/London"],["id","Asia/Jakarta"],["time","America/New_York"]].map(([id,timeZone])=>[$(id),new Intl.DateTimeFormat("en-GB",{timeZone,hourCycle:"h23",hour:"2-digit",minute:"2-digit",...id==="time"?{second:"2-digit"}:{}})]);
    const time=()=>{const now=new Date();for(const [el,clock] of clocks){const value=clock.format(now);if(el.textContent!==value)el.textContent=value}};
    time();setInterval(time,1000);
    document.addEventListener("keydown",event=>{
      if(event.defaultPrevented||event.altKey||event.metaKey||event.ctrlKey||event.shiftKey||event.repeat||event.target.closest("input,textarea,select,button,[role=slider],[contenteditable]"))return;
      if(/^[1-7]$/.test(event.key)){event.preventDefault();go(Object.keys(pages)[Number(event.key)-1])}
    });
    window.addEventListener("hashchange",navigate);
    document.querySelector(".skip").onclick=e=>{e.preventDefault();$("main").focus()};
    navigate();
  }
  window.Markets={esc,fmt,signed,chart,spark,go,register:(k,v)=>views.set(k,v),start};
})();

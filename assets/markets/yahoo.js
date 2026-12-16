(function yahooQuotes(){
  "use strict";
  // Yahoo Finance pricing stream as consumed by yfinance.WebSocket.
  // The page never posts quotes to a shared service or writes them to storage.
  const endpoint="wss://streamer.finance.yahoo.com/?version=2";
  const symbols=Object.freeze({
    EURUSD:"EURUSD=X",USDJPY:"JPY=X",GBPUSD:"GBPUSD=X",EURCHF:"EURCHF=X",USDCHF:"CHF=X",
    AUDUSD:"AUDUSD=X",USDSGD:"SGD=X",EURJPY:"EURJPY=X",USDCNY:"CNY=X",USDIDR:"IDR=X"
  });
  const codes=new Map(Object.entries(symbols).map(([code,id])=>[id,code]));
  // Read only the id, last price, signed millisecond timestamp and % change from
  // https://github.com/ranaroussi/yfinance/blob/main/yfinance/pricing.proto
  function decode(frame){
    if(typeof frame!=="string"||frame.length>32768)return;
    const event=JSON.parse(frame);
    if(event?.type!=="pricing"||typeof event.message!=="string")return;
    const b=Uint8Array.from(atob(event.message),c=>c.charCodeAt(0));
    const view=new DataView(b.buffer),out={};
    let pos=0;
    function integer(){
      let n=0;
      for(let f=1,j=0;j<10&&pos<b.length;f*=128,j++){
        const v=b[pos++];
        n+=(v&127)*f;
        if(v<128)return n;
      }
      throw Error("Invalid varint");
    }
    while(pos<b.length){
      const tag=integer(),field=Math.floor(tag/8),wire=tag%8;
      if(!field)return;
      if(wire===0){
        const v=integer();
        if(field===3&&Number.isSafeInteger(v))out.time=v%2?-(v+1)/2:v/2;
      }else if(wire===2){
        const len=integer();
        if(len>b.length-pos)return;
        if(field===1)out.id=new TextDecoder().decode(b.subarray(pos,pos+len));
        pos+=len;
      }else if(wire===5){
        if(field===2||field===8)out[field===2?"price":"pct"]=view.getFloat32(pos,true);
        pos+=4;
      }else if(wire===1)pos+=8;
      else return;
      if(pos>b.length)return;
    }
    return out;
  }

  function connect(mode,receive,status){
    let ws,heartbeat,timeout,retry,abort,stopped=false,attempt=0,generation=0;
    const local=mode==="local";
    const prices=new Map();
    function accept(q){
      if(stopped||!q||!codes.has(q.id)||!(Number.isFinite(q.price)&&q.price>0))return;
      const now=Date.now(),code=codes.get(q.id);
      if(!Number.isSafeInteger(q.time)||q.time<now-7*86400000||q.time>now+60000)return;
      const old=prices.get(code);
      if(old&&(q.time<old.time||(q.time===old.time&&q.price===old.price)))return;
      const tick={time:q.time,price:q.price,pct:Number.isFinite(q.pct)?q.pct:null};
      prices.set(code,tick);
      attempt=0;
      receive(code,tick);
    }
    function stopRun(){
      generation++;
      clearInterval(heartbeat);clearTimeout(timeout);clearTimeout(retry);
      if(ws){ws.onopen=ws.onmessage=ws.onclose=ws.onerror=null;ws.close();ws=null}
      if(abort){abort.abort();abort=null}
    }
    function reconnect(){
      stopRun();
      if(stopped||document.hidden)return;
      status("offline");
      retry=setTimeout(start,Math.min(60000,3000*2**Math.min(attempt++,5)));
    }
    async function poll(seq){
      // Local companion is used only when the user explicitly chooses it.
      abort=new AbortController();
      timeout=setTimeout(()=>abort?.abort(),35000);
      try{
        const res=await fetch("http://127.0.0.1:47865/quotes",{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",signal:abort.signal});
        if(!res.ok)throw Error("Local feed unavailable");
        const data=await res.json();
        if(seq!==generation)return;
        if(!Array.isArray(data.quotes)||!data.quotes.length)throw Error("No data");
        data.quotes.slice(0,10).forEach(accept);
        status("open");
      }catch{if(seq===generation)status("offline")}
      finally{
        if(seq===generation){
          clearTimeout(timeout);
          retry=setTimeout(start,60000);
        }
      }
    }
    function start(){
      stopRun();
      if(stopped)return;
      if(document.hidden){status("paused");return}
      if(navigator.onLine===false&&!local){status("offline");return}
      const seq=generation;
      if(!local||!prices.size)status("connecting");
      if(local){poll(seq);return}
      try{ws=new WebSocket(endpoint)}catch{reconnect();return}
      const subscribe=()=>{
        if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({subscribe:[...codes.keys()]}));
      };
      timeout=setTimeout(reconnect,14000);
      ws.onopen=()=>{
        clearTimeout(timeout);status("open");subscribe();
        heartbeat=setInterval(subscribe,15000);
      };
      ws.onmessage=e=>{let q;try{q=decode(e.data)}catch{return}accept(q)};
      ws.onclose=ws.onerror=reconnect;
    }
    function suspend(){stopRun();status("paused")}
    function resume(e){if(e.persisted)start()}
    window.addEventListener("pagehide",suspend);
    window.addEventListener("pageshow",resume);
    window.addEventListener("online",start);
    document.addEventListener("visibilitychange",start);
    start();
    return ()=>{
      stopped=true;stopRun();
      document.removeEventListener("visibilitychange",start);
      window.removeEventListener("pagehide",suspend);
      window.removeEventListener("pageshow",resume);
      window.removeEventListener("online",start);
    };
  }
  window.Markets.yahoo={connect,symbols};
})();

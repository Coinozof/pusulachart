// Read-only projection of Alfa's actual paper fills. No signals, wallet or order API.
(function(root, make){
  const api=make();
  if(typeof module==='object' && module.exports)module.exports=api;
  else root.PusulaAlfaPaperChart=api;
})(globalThis, function(){
  'use strict';
  const pairPattern=/^[A-Z0-9]{2,25}USDT$/;
  const legacyFrames={'1s':'1h','2s':'2h','4s':'4h','6s':'6h','12s':'12h','1G':'1d','1H':'1w','5d':'5m','15d':'15m','30d':'30m'};
  const positive=x=>Number.isFinite(x)&&x>0;
  const forward=r=>r?.botTag==='ALFA BOT'&&['ai_sim','ai_sim_mobile'].includes(r.source)&&!r.backtest&&!/\[Backtest\]/i.test(r.note||'');
  function normalize(r,native=false){
    if(native?r?.mode!=='PAPER':!forward(r))return null;
    const kraken=r.cloudPaper===true;
    if(kraken ? r.testExchange!=='kraken'||r.market&&r.market!=='KRAKEN_SPOT_PAPER'||native
       : r.testExchange&&r.testExchange!=='binance'||r.market&&r.market!=='BINANCE_USDM')return null;
    const pair=String(r.sym||r.symbol||'').toUpperCase().replace(kraken?/^XBT(?=USDT$)/:/\.P$/,kraken?'BTC':'');
    const tf=r.tf||r.frame,entryAt=r.entryAt??r.entryTs,side=r.direction??r.side;
    const status=String(r.status||'').toLowerCase();
    if(!r.id||!pairPattern.test(pair)||!tf||!['open','closed'].includes(status)||!['LONG','SHORT',1,-1].includes(side)||
       !Number.isSafeInteger(entryAt)||entryAt<=0||!positive(r.entry))return null;
    const fills=Array.isArray(r.fills)?r.fills:r.realizedFills;
    const exitAt=status==='closed'?r.exitAt??r.exitTs??r.t:null;
    return {...r,sym:pair,side,status,entryAt,exitAt,tf:legacyFrames[tf]||tf,
      chartKey:kraken?pair+'-KRAKEN':pair+'.P',chartId:(kraken?'K:':'B:')+(native?'alfa_':'')+r.id,
      fills:Array.isArray(fills)?fills.filter(f=>Number.isSafeInteger(f?.at)&&f.at>=entryAt&&positive(f.price)) : []};
  }
  function rows(key,frame,journal,native=[]){
    const byId=new Map();
    function append(raw,isNative){
      const row=normalize(raw,isNative);
      if(!row||row.chartKey!==key||row.tf!==frame)return;
      const previous=byId.get(row.chartId);
      if(!previous||(previous.status==='open'&&row.status==='closed'))byId.set(row.chartId,row);
    }
    for(const raw of journal)append(raw,false);
    for(const raw of native)append(raw,true);
    return [...byId.values()];
  }
  function krakenMarket(key){
    if(!key.endsWith('-KRAKEN'))return null;
    const pair=key.slice(0,-7);
    if(!pairPattern.test(pair))return null;
    // Both id and s are namespaced: no writes to Binance BYID, quotes or snapshots.
    return {s:key,id:key,n:pair+' · Kraken Spot',c:'kripto',src:'kraken',quote:'USDT',d:pair==='BTCUSDT'?2:6};
  }
  // Kraken returns a bounded window (up to 720 closed candles plus the current candle). Never substitute another venue.
  async function krakenBars(symbol,timeframe,before,signal,request){
    const market=krakenMarket(symbol.s),ms=timeframe.ms,minutes=ms/60000;
    if(!market||market.id!==symbol.id||symbol.src!=='kraken')throw Error('Kraken paritesi doğrulanamadı.');
    if(before!==null)return {bars:[]};
    const interval=({120:60,360:60,720:240,10080:1440})[minutes]||minutes;
    if(![1,5,15,30,60,240,1440].includes(interval))throw Error('Kraken zaman dilimi desteklenmiyor.');
    const pair=symbol.s.slice(0,-7).replace(/^BTC(?=USDT$)/,'XBT');
    const endpoint='https://api.kraken.com/0/public/OHLC?pair='+pair+'&interval='+interval;
    const data=await request(endpoint,9500,signal,{credentials:'omit',referrerPolicy:'no-referrer'});
    const raw=data?.result?.[pair],unit=interval*60000,now=Date.now(),shift=minutes===10080?3*86400000:0;
    if(!Array.isArray(data?.error)||data.error.length||!Array.isArray(raw)||!raw.length)throw Error('Kraken mumları doğrulanamadı.');
    const bars=[];
    let previous=null,bar=null;
    for(const x of raw){
      const t=Number(x[0])*1000,o=Number(x[1]),h=Number(x[2]),l=Number(x[3]),c=Number(x[4]),v=Number(x[6]);
      if(!Number.isSafeInteger(t)||t<=0||t%unit||t>now+60000||previous!==null&&t!==previous+unit||
         ![o,h,l,c].every(positive)||l>Math.min(o,c)||h<Math.max(o,c)||!Number.isFinite(v)||v<0)throw Error('Kraken mum zinciri eksik.');
      previous=t;
      const start=Math.floor((t+shift)/ms)*ms-shift;
      if(t===start){bar={t:start,o,h,l,c,v,closeTime:start+ms,confirmed:false};bars.push(bar);}
      else if(bar){bar.h=Math.max(bar.h,h);bar.l=Math.min(bar.l,l);bar.c=c;bar.v+=v;}
      if(bar)bar.confirmed=bar.closeTime<=now&&t+unit===bar.closeTime;
    }
    if(!bars.length)throw Error('Kraken için yeterli mum yok.');
    return {bars,provenance:{symbol:pair,interval:timeframe.bi,evidence:'observed',endpoint}};
  }
  function candleIndex(bars,time,span){
    if(!Number.isFinite(time)||!(span>0))return -1;
    let lo=0,hi=bars.length;
    while(lo<hi){const m=(lo+hi)>>1;if(bars[m].t<=time)lo=m+1;else hi=m;}
    return lo>0&&time<bars[lo-1].t+span?lo-1:-1;
  }
  return Object.freeze({normalize,forward,rows,krakenMarket,krakenBars,candleIndex});
});

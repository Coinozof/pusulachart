(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PusulaBinanceLiquidations=api;
})(globalThis,function(){
 'use strict';
 const hour=3600000, lookback=4*hour, maxLookback=8*hour, leverages=[10,25,50,100];
 const positive=x=>(typeof x==='number'||typeof x==='string')&&Number.isFinite(Number(x))&&Number(x)>0?Number(x):null;
 function pair(symbol){return symbol?.src==='bnf'&&symbol?.quote==='USDT'&&/^[A-Z0-9]{2,32}USDT$/.test(symbol?.id??'')?symbol.id:''}
 function event(message,symbol,now=Date.now()){
   const e=message?.data??message, o=e?.o;
   if(e?.e!=='forceOrder'||o?.s!==symbol||!['BUY','SELL'].includes(o.S)||!['FILLED','PARTIALLY_FILLED'].includes(o.X))return null;
   const price=positive(o.ap),lot=positive(o.l),time=positive(o.T);
   if(!price||!lot||!time||time<=now-maxLookback||time>now+30000)return null;
   return {price,time,side:o.S==='SELL'?'long':'short',key:[time,o.S,price,lot,o.z].join(':')};
 }
 // Cache is independent of socket/model lifetimes and scoped to this browser tab.
 const durations=[[15,'15 dk'],[30,'30 dk'],[60,'1 saat'],[120,'2 saat'],[240,'4 saat'],[480,'8 saat']];
 function retention(value){
   const minutes=Number(value);
   return durations.some(([n])=>n===minutes)?minutes:lookback/60000;
 }
 function actualHistory(storage, now=Date.now){
   const prefix='pusula.binance-actual.v1:', limit=29000, maxSymbols=8, cache=new Map();
   const validSymbol=s=>typeof s==='string'&&/^[A-Z0-9]{2,32}USDT$/.test(s);
   function valid(e,t){
     return e&&typeof e.key==='string'&&e.key.length<=160&&positive(e.price)&&
       typeof e.time==='number'&&e.time>t-maxLookback&&e.time<=t+30000&&['long','short'].includes(e.side);
   }
   function stored(symbol){
     if(!validSymbol(symbol))return [];
     const t=now(), storageKey=prefix+symbol;
     if(!cache.has(symbol)){
       let saved=[];
       try{saved=JSON.parse(storage?.getItem(storageKey)||'[]');}catch{}
       const seen=new Set();
       cache.set(symbol,(Array.isArray(saved)?saved.slice(0,limit):[]).filter(e=>{
         if(!valid(e,t)||seen.has(e.key))return false;
         seen.add(e.key);return true;
       }).sort((a,b)=>b.time-a.time));
       if(cache.size>maxSymbols)cache.delete(cache.keys().next().value);
     }
     const rows=cache.get(symbol);
     const recent=rows.filter(e=>valid(e,t));
     if(recent.length!==rows.length)cache.set(symbol,recent);
     return recent.length===rows.length?rows:recent;
   }
   function add(symbol,e){
     if(!validSymbol(symbol)||!valid(e,now()))return false;
     const rows=stored(symbol);
     if(rows.some(x=>x.key===e.key))return false;
     const next=[e,...rows].sort((a,b)=>b.time-a.time).slice(0,limit);
     cache.set(symbol,next);
     try{
       const storageKey=prefix+symbol;
       let names=JSON.parse(storage?.getItem(prefix+'symbols')||'[]');
       if(!Array.isArray(names))names=[];
       names=[symbol,...names.filter(x=>validSymbol(x)&&x!==symbol)];
       for(const old of names.slice(maxSymbols))storage?.removeItem(prefix+old);
       storage?.setItem(prefix+'symbols',JSON.stringify(names.slice(0,maxSymbols)));
       storage?.setItem(storageKey,JSON.stringify(next));
     }catch{}
     return true;
   }
   return {read:(symbol,minutes)=>{
     const cutoff=now()-retention(minutes)*60000;
     return stored(symbol).filter(e=>e.time>cutoff);
   },add};
 }
 function estimate(oi,candles,symbol,now=Date.now()){
   if(!Array.isArray(oi)||!Array.isArray(candles))return null;
   const closed=candles.filter(x=>Array.isArray(x)&&x[6]<now&&positive(x[4]));
   const last=closed.at(-1);
   if(!last||now-last[6]>2*hour)return null;
   const mark=Number(last[4]), since=last[6]+1-24*hour;
   const prices=new Map(closed.map(x=>[Number(x[6])+1,Number(x[4])]));
   const rows=new Map(oi.filter(x=>x?.symbol===symbol&&positive(x.timestamp)&&positive(x.sumOpenInterest))
     .map(x=>[Number(x.timestamp),Number(x.sumOpenInterest)]));
   const peaks=new Map(), width=mark*.0025;
   let samples=0;
   for(const [t,oiNow] of rows){
     const prev=rows.get(t-hour), entry=prices.get(t);
     if(t<since||!prev||!entry||t>last[6]+1)continue;
     samples++;
     const growth=oiNow-prev;
     if(growth<=0)continue;
     for(const side of ['long','short']){
       const direction=side==='long'?-1:1;
       for(const leverage of leverages){
         // Scenario grid, not Binance's account-specific liquidation equation.
         const raw=entry*(1+direction/leverage);
         if(direction*(raw-mark)<=0||Math.abs(raw-mark)>mark*.15)continue;
         const bucket=Math.round(raw/width),key=side+':'+bucket;
         const band=peaks.get(key)||{price:bucket*width,side,score:0};
         if(direction*(band.price-mark)<=0)continue;
         band.score+=growth/(2*leverages.length);
         peaks.set(key,band);
       }
     }
   }
   if(samples<8)return null;
   return {asOf:last[6],bands:[...peaks.values()].sort((a,b)=>b.score-a.score).slice(0,32)};
 }
 function histogram(bands,plotWidth,widthPct){
   if(!Array.isArray(bands)||!Number.isFinite(plotWidth)||plotWidth<35)return [];
   const rows=bands.filter(x=>Number.isFinite(x?.price)&&Number.isFinite(x?.score)&&x.score>0);
   const strongest=rows.reduce((a,b)=>Math.max(a,b.score),0);
   const right=plotWidth;
   const percent=Number.isFinite(Number(widthPct))?Math.max(10,Math.min(40,Number(widthPct))):26;
   const maxWidth=right*percent/100;
   return rows.map(b=>{
     const ratio=b.score/strongest;
     return {...b,left:right-Math.max(3,maxWidth*ratio),right,intensity:Math.round(100*ratio)};
   });
 }
 function combine(hyper,binance,mark,percent){
   if(!Array.isArray(hyper)||!Array.isArray(binance)||!positive(mark))return null;
   const tick=Number(mark)*Math.max(.05,Math.min(2,Number(percent)||.2))/100;
   const bins=new Map();
   function add(rows,field,target){
     for(const r of rows){
       if(!positive(r?.price)||!positive(r?.[field])||!['long','short'].includes(r.side))continue;
       const tickId=Math.round(r.price/tick), key=r.side+':'+tickId;
       const b=bins.get(key)||{price:tickId*tick,side:r.side,hyper:0,binance:0};
       b[target]+=Number(r[field]);
       bins.set(key,b);
     }
   }
   add(hyper,'value','hyper');add(binance,'score','binance');
   const bands=[...bins.values()];
   const hMax=bands.reduce((a,b)=>Math.max(a,b.hyper),0), bMax=bands.reduce((a,b)=>Math.max(a,b.binance),0);
   if(!hMax||!bMax)return null;
   return bands.map(b=>{
     const hyperScore=100*b.hyper/hMax, binanceScore=100*b.binance/bMax;
     return {price:b.price,side:b.side,combined:true,hyperScore,binanceScore,value:hyperScore+binanceScore};
   }).sort((a,b)=>b.value-a.value);
 }
 function actualDotRows(events,mark,pct,plotWidth){
   if(!Array.isArray(events)||!positive(mark)||!Number.isFinite(plotWidth)||plotWidth<35)return [];
   const bucketWidth=Number(mark)*Math.max(.05,Math.min(2,Number(pct)||.2))/100, groups=new Map(), positions=new Map();
   const radius=3.5, step=9, right=plotWidth-1, maxDots=Math.max(1,Math.floor(plotWidth*.32/step));
   for(const e of events){
     if(!positive(e?.price)||!positive(e?.time)||!['long','short'].includes(e.side))continue;
     const bin=Math.round(e.price/bucketWidth), key=e.side+':'+bin;
     const row=groups.get(key)||{bin,price:bin*bucketWidth,side:e.side,time:0,count:0};
     row.count++;
     row.time=Math.max(row.time,e.time);
     groups.set(key,row);
     if(!positions.has(bin))positions.set(bin,new Set());
     positions.get(bin).add(e.side);
   }
   return [...groups.values()].map(row=>{
     const dots=Math.min(row.count,maxDots), offset=positions.get(row.bin).size===2?(row.side==='long'?4:-4):0;
     return {...row,dots,offset,step,radius,right,left:right-2*radius-(dots-1)*step};
   });
 }
 return {pair,event,estimate,histogram,combine,actualDotRows,actualHistory,retention,durations,lookback,maxLookback};
});

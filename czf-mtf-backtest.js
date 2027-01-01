(function(root,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaCzfMtf=api})(globalThis,function(){
'use strict';
const H=3600000,WARM=101*8*H;
const D=24*H,W=7*D, radarFrames=Object.freeze([
 ['5m','5d',5/60,.25,'5 dakika'],['15m','15d',.25,1,'15 dakika'],['30m','30d',.5,2,'30 dakika'],
 ['1h','1s',1,4,'1 saat'],['2h','2s',2,6,'2 saat'],['4h','4s',4,12,'4 saat'],
 ['6h','6s',6,24,'6 saat'],['1d','1G',24,72,'1 gün'],['1w','1H',168,336,'1 hafta']
].map(Object.freeze));
const cardFrames=Object.freeze([...radarFrames.filter(r=>r[0]!=='5m'&&r[0]!=='1w'),Object.freeze(['12h','12s',12,48,'12 saat'])].sort((a,b)=>a[2]-b[2]));
const standardTime=v=>v==='all'||radarFrames.some(r=>r[0]===v)||typeof v==='string'&&v.startsWith('card:')&&(v==='card:all'||cardFrames.some(r=>'card:'+r[0]===v));
const selectedTimes=v=>typeof v==='string'&&v.startsWith('card:')?cardFrames.filter(r=>v==='card:all'||'card:'+r[0]===v):radarFrames.filter(r=>r[0]!=='5m'&&(v==='all'||r[0]===v));
const timeChoices=()=>[['all','Tüm zamanlar'],...selectedTimes('all').map(([v,,,__,label])=>[v,label])];
const closingAt=(t,width)=>{const origin=width>=W&&width%W===0?4*D:0;return Math.floor((t-origin)/width)*width+origin;};
const chartKey=n=>radarFrames.find(x=>x[2]===n)?.[1]||(n<1?Math.round(n*60)+'d':n+'s');
function scanTimes(mode,defs={}){
 const old=[[.25,1],[.5,2],[1,4],[2,6],[4,12],[6,24],[12,48],[24,72]];
 const source=mode==='all8'?old:selectedTimes(mode).map(x=>[x[2],x[3]]);
 const legacy=timeframe(defs);
 const jobs=source.map(([chart,upper])=>({chart,upper:chart===legacy.chart&&legacy.upper>chart?legacy.upper:upper}));
 if(mode==='all8'&&legacy.chart>=.25&&!jobs.some(j=>j.chart===legacy.chart))jobs.push(legacy);
 return jobs;
}
function normalize(raw){return raw.map(r=>Array.isArray(r)?{t:+r[0],o:+r[1],h:+r[2],l:+r[3],c:+r[4],v:+r[5],q:r[7]==null?null:+r[7],buyQ:r[10]==null?null:+r[10],buyV:r[9]==null?null:+r[9]}:r);}
function validate(bars,from,to,step=H){
 if(bars.length!==(to-from)/step)throw Error('Eksik Binance mum verisi; test çalıştırılmadı.');
 for(let i=0;i<bars.length;i++){const {t,o,h,l,c,v}=bars[i];
 if(t!==from+i*step||![o,h,l,c,v].every(Number.isFinite)||!(0<l&&l<=Math.min(o,c)&&Math.max(o,c)<=h&&v>=0))throw Error('Binance mum verisi eksik, yinelenmiş veya geçersiz.');}
}
function aggregate(bars,n,step=H){
 const out=[],duration=Math.round(n*H),need=duration/step;let b=null;
 for(const r of bars){const start=closingAt(r.t,duration);
 if(!b||b.start!==start){if(b?.count===need)out.push(b);b={...r,start,t:start+duration,count:1};}
 else{b.h=Math.max(b.h,r.h);b.l=Math.min(b.l,r.l);b.c=r.c;b.v+=r.v;b.q=b.q!=null&&r.q!=null?b.q+r.q:null;b.buyQ=b.buyQ!=null&&r.buyQ!=null?b.buyQ+r.buyQ:null;b.count++}}
 if(b?.count===need)out.push(b);return out;
}
function avwap(bars,i,n,k,w,p){
 if(i<n-1)return null;
 let a=i;
 for(let j=i-1;j>i-n;j--)if(k==='h'?bars[j][k]>bars[a][k]:bars[j][k]<bars[a][k])a=j;
 const vol=w[i+1]-w[a+1];return i>a&&vol>0?(p[i+1]-p[a+1])/vol:null;
}
function frames(bars,n,step=H){
 const bb=aggregate(bars,n,step),w=[0],ph=[0],pl=[0];
 for(const b of bb){w.push(w.at(-1)+b.v);ph.push(ph.at(-1)+b.v*b.h);pl.push(pl.at(-1)+b.v*b.l);}
 let lowRef=null,highRef=null;
 return bb.map((b,i)=>{
 const lows=[17,50,100].map(l=>avwap(bb,i,l,'l',w,pl)), highs=[17,50,100].map(l=>avwap(bb,i,l,'h',w,ph));
 const low=lows.map((p,j)=>p!==null&&p<b.h&&(j===0||lows[j-1]===null||lows[j-1]>p));
 const high=highs.map((p,j)=>p!==null&&p>b.l&&(j===0||highs[j-1]===null||highs[j-1]<p));
 lowRef=lows[0]??lowRef;highRef=highs[0]??highRef;
 const prev=bb.slice(Math.max(0,i-20),i);const mean=prev.reduce((s,v)=>s+v.v,0)/prev.length;
 return {t:b.t,c:b.c,low,high,lowRef,highRef,volumeRatio:mean>0?b.v/mean:null};
 });
}
function direction(a,b){if(!a||!b)return 0;return b.low[2]&&!b.high[2]&&a.low[0]&&a.low[1]?1:b.high[2]&&!b.low[2]&&a.high[0]&&a.high[1]?-1:0}
function testFrames(bars,four,eight,{from,to,fee=.001,size=100}){
 let i=0,j=0,a=null,b=null,previous=0,pos=null,net=0,peak=0,dd=0,mark=0;const trades=[];
 const pnl=(p,px)=>size*(p.side*(px/p.price-1)-fee*(1+px/p.price));
 for(const r of bars){
 if(r.t>=to)break;
 const updated4=i<four.length&&four[i].t===r.t,updated8=j<eight.length&&eight[j].t===r.t;
 if(updated4)a=four[i++];
 if(updated8)b=eight[j++];
 if(updated4||updated8){
  const side=direction(a,b),edge=side!==0&&side!==previous;
  previous=side;
  if(r.t>=from){
   if(pos&&updated4&&(pos.side===1?a.lowRef!==null&&a.c<a.lowRef:a.highRef!==null&&a.c>a.highRef)){
    const result=pnl(pos,r.o);trades.push({...pos,exitAt:r.t,exit:r.o,net:result});net+=result;pos=null;}
   if(!pos&&edge)pos={side,at:r.t,price:r.o,source:updated4&&updated8?'4+8s':updated8?'8s':'4s',volumeRatio:a.volumeRatio};
  }
 }
 if(r.t>=from){mark=net+(pos?pnl(pos,r.c):0);peak=Math.max(peak,mark);dd=Math.max(dd,peak-mark);}
 }
 function group(t){return {n:t.length,wins:t.filter(x=>x.net>0).length,net:t.reduce((s,x)=>s+x.net,0)};}
 return {...group(trades),drawdown:dd,open:pos,unrealized:mark-net,trades,long:group(trades.filter(x=>x.side===1)),short:group(trades.filter(x=>x.side===-1))};
}
function backtest(raw,opts){
 const bars=normalize(raw);validate(bars,opts.from-WARM,opts.to);
 return testFrames(bars,frames(bars,4),frames(bars,8),opts);
}
function latestSignal(fourFrames,eightFrames){
 const four=fourFrames.at(-1)??null,eight=eightFrames.at(-1)??null;
 if(!four||!eight)return {side:0,signalAt:null,four,eight};
 const signalAt=Math.max(four.t,eight.t);
 const prev4=four.t===signalAt?fourFrames.at(-2):four;
 const prev8=eight.t===signalAt?eightFrames.at(-2):eight;
 const current=direction(four,eight);
 const side=prev4&&prev8&&current!==direction(prev4,prev8)?current:0;
 return {side,signalAt,four,eight};
}
function liveSignal(raw,end){
 if(!Number.isSafeInteger(end)||end%H!==0||end<WARM||!Array.isArray(raw))
  throw Error('Geçersiz kapanmış Binance saatlik mum aralığı.');
 for(const r of raw)if(!r||(Array.isArray(r)&&(r.length<6||
  r.slice(0,6).some(x=>x===null||x===undefined||String(x).trim()==='')||
  (r.length>6&&Number(r[6])!==Number(r[0])+H-1))))
  throw Error('Geçersiz veya kapanmamış Binance saatlik mumu.');
 const bars=normalize(raw);
 validate(bars,end-WARM,end);
 const fourHistory=frames(bars,4);
 return {...latestSignal(fourHistory,frames(bars,8)),fourHistory};
}
const WARM12=103*12*H;
const chartOptions=[1/60,5/60,.25,.5,1,2,4,6,8,12,24,168],upperOptions=[5/60,.25,.5,1,2,4,6,8,12,24,48,72,168,336];
const frameLabel=n=>n===168?'1 hafta':n===336?'2 hafta':n>=24?(n/24)+' gün':n<1?Math.round(n*60)+' dk':n+' sa';
const pineTime=n=>n>=168&&n%168===0?n/168+'W':n>=24&&n%24===0?n/24+'D':String(Math.round(n*60));
function candleSpec(rules){
 const {chart}=timeframe(rules), mins=Math.round(chart*60);
 if(chart===168)return {step:D,interval:'1d'};
 if(mins>=60)return {step:H,interval:'1h'};
 return {step:mins*60000,interval:mins+'m'};
}
function timeframe(raw={}){
 const chart=chartOptions.includes(Number(raw.chart))?Number(raw.chart):4;
 const upper=upperOptions.includes(Number(raw.upper))&&Number(raw.upper)>chart?Number(raw.upper):(chart<12?12:chart<24?24:chart<168?72:336);
 return {chart,upper};
}
const warmup=rules=>{const {chart,upper}=timeframe(rules);return (rules?.liq?Math.ceil(Math.max(rules.liqInputs?.["Haftalık MTF Takip Çizgisi"]?24*28:rules.liqInputs?.["Günlük MTF Çizgi ve Blok Dönüşü"]?24*4:0,120*chart,rules.chosenUpper?120*rules.chosenUpper:0)/chart)*chart:rules?.makine?Math.max(300*chart,300*(rules.chosenUpper||chart)):103*upper)*H;};
function pairMatches(raw,query){
 const q=String(query||'').trim().toUpperCase().replace(/[\s/.\-]/g,'').replace(/USDTP$/,'USDT');
 if(!q)return [];
 return [...new Set(raw)].filter(s=>/^[A-Z0-9]{2,14}USDT\.P$/.test(s)&&s.includes(q))
  .sort((a,b)=>Number(b===q+'.P'||b===q+'USDT.P')-Number(a===q+'.P'||a===q+'USDT.P')||Number(b.startsWith(q))-Number(a.startsWith(q))||a.localeCompare(b)).slice(0,5);
}
const scanMetrics=['volume','volatility','oi','cvd','funding'],defaultPositionLimit=50;
function scanSettings(raw={}){
 const limits=[25,50,75,100],count=Number(raw?.scanLimit);
 const max=Number(raw?.positionLimit);
 const oi=Number(raw?.oiScorePercent),oiScorePercent=[1,3,5,10].includes(oi)?oi:0;
 return {positionLimit:Number.isSafeInteger(max)&&max>=1&&max<=1000?max:defaultPositionLimit,scanLimit:raw.scanLimit===0||raw.scanLimit==='0'?0:limits.includes(count)?count:100,cap:[80,160,240].includes(Number(raw?.cap))?Number(raw.cap):0,oiScorePercent,filters:Object.fromEntries(scanMetrics.map(key=>{
  const n=Number(raw?.filters?.[key]);return [key,key==='oi'?oiScorePercent:[2,3,5,10].includes(n)?n:0];
 }))};
}
const activeFilters=rules=>Object.entries(scanSettings(rules).filters).filter(([key,n])=>key!=='oi'&&n>0);
const qualityWeights={volume:9,oi:7,volatility:5,cvd:3,funding:1};
const maxQuality=rules=>75+Object.entries(scanSettings(rules).filters).reduce((sum,[key,n])=>sum+(n?qualityWeights[key]:0),0);
function scanRatio(values){
 const last=values.slice(-103);
 if(last.length!==103||last.some(x=>!Number.isFinite(x)||x<0))return null;
 const base=last.slice(0,100).reduce((sum,x)=>sum+x,0)/100;
 const recent=last.slice(-3).reduce((sum,x)=>sum+x,0)/3;
 const multiple=base>0?recent/base:null;
 return {recent,base,multiple:Number.isFinite(multiple)?multiple:null};
}
function samples(rows,timeField,valueField,symbol){
 const out=new Map();
 for(const r of rows||[]){
  if(r?.symbol!==symbol||r[valueField]==null||String(r[valueField]).trim()==='')continue;
  const at=Number(r[timeField]),v=Number(r[valueField]);
  if(Number.isSafeInteger(at)&&Number.isFinite(v))out.set(at,v);
 }
 return [...out].sort((a,b)=>a[0]-b[0]);
}
function observations(bars,rules,aux={},pair){
 return frameObservations(aggregate(bars,timeframe(rules).chart,candleSpec(rules).step),rules,aux,pair);
}
function frameObservations(frames,rules,aux={},pair){
 const enabled=scanSettings(rules).filters,keys=['volume','volatility','cvd','funding'].filter(k=>enabled[k]>0),snapshot=new Map();
 if(!keys.length)return snapshot;
 const funding=enabled.funding?samples(aux?.funding,'fundingTime','fundingRate',pair):[],windows={};
 let f=0;
 for(const key of keys)windows[key]=[];
 for(const b of frames){
  while(f<funding.length&&funding[f][0]<=b.t)f++;
  const delta=Number.isFinite(b.q)&&Number.isFinite(b.buyQ)&&b.buyQ>=0&&b.buyQ<=b.q*1.000001?2*b.buyQ-b.q:null;
  const values={volume:b.q,volatility:b.l>0?(b.h/b.l-1)*100:null,cvd:delta===null?null:Math.abs(delta)};
  const result={flow:delta,fundingSign:f?Math.sign(funding[f-1][1]):0};
  for(const k of keys){
   if(k==='funding')result[k]=scanRatio(funding.slice(Math.max(0,f-103),f).map(row=>Math.abs(row[1])))?.multiple??null;
   else{
    const history=windows[k];history.push(values[k]);if(history.length>103)history.shift();
    result[k]=scanRatio(history)?.multiple??null;
   }
  }
  snapshot.set(b.t,result);
 }
 return snapshot;
}
function selectionScores(bars,rules,aux,pair){
 const picks=activeFilters(rules);if(!picks.length)return null;
 const result=new Map();
 for(const [t,v] of observations(bars,rules,aux,pair)){
  const score=filterScore(v,picks);if(score!==null)result.set(t,score);
 }
 return result;
}
function filterScore(v,picks){
 return picks.length&&picks.every(([key,n])=>Number.isFinite(v?.[key])&&v[key]>=n)?
  Math.min(...picks.map(([key,n])=>v[key]/n)):null;
}
function ruleMarketFrames(bars,minutes,rules,aux,pair){
 const snapshots=frameObservations(bars.map(b=>({...b,t:b.closeTime})),rules,aux,pair);
 const oi=new Map(samples(aux?.oi,'timestamp','sumOpenInterest',pair)),picks=activeFilters(rules);
 return new Map(bars.map(b=>{
  const t=b.closeTime,qualityMetrics=snapshots.get(t)||null;
  const before=oi.get(t-minutes*3*60000),current=oi.get(t);
  return [t,{qualityMetrics,scanScore:filterScore(qualityMetrics,picks),
    oiChange:before>0&&Number.isFinite(current)?(current/before-1)*100:null}];
 }));
}
function rankedAt(items,limit){
 return items.filter(x=>Number.isFinite(x.score)).sort((a,b)=>b.score-a.score||a.pair.localeCompare(b.pair)).slice(0,limit===0?undefined:limit);
}
function stopSettings(raw={}){
 const pct=Number(raw?.startStop),part=Number(raw?.partialPct);
 return {startStop:[2,3,4,5,10].includes(pct)?pct:0,partialPct:[25,50,75,100].includes(part)?part:0,remainderStop:raw?.remainderStop!=null&&String(raw.remainderStop).trim()!==''&&[0,2,3,5].includes(Number(raw.remainderStop))?Number(raw.remainderStop):2,
  avwapStop:['chart5','chart10','upper5','upper10'].includes(raw?.avwapStop)?raw.avwapStop:'off',...(raw?.adaptiveStop==='structure12'?{adaptiveStop:'structure12'}:{})};
}
function usesStops(raw){const r=stopSettings(raw);return Boolean(r.startStop||r.partialPct||r.avwapStop!=='off'||r.adaptiveStop);}
const effectiveRemainderStop=r=>{const n=Math.min(r.startStop||Infinity,r.remainderStop||Infinity);return Number.isFinite(n)?n:0;};
const stagePnl=(p,price,size,fee,fraction)=>size*fraction*(p.side*(price/p.price-1)-fee*(1+price/p.price));
// Causal LIQ-CZF stop: compute the signal candle extreme and 1h ATR using
// only the 100 completed hourly candles preceding the simulated entry.
function adaptiveAnchor(bars,index,side,step=H){
 if(step!==H||!Array.isArray(bars)||index<101||!bars[index-1]||!bars[index-2])return null;
 const t=bars[index-1].t+H;if(index<bars.length&&bars[index].t!==t)return null;
 let atr=0;
 for(let j=index-100;j<index;j++){
  const b=bars[j],prev=bars[j-1];
  if(b.t!==prev.t+H||![b.h,b.l,prev.c].every(Number.isFinite))return null;
  const tr=Math.max(b.h-b.l,Math.abs(b.h-prev.c),Math.abs(b.l-prev.c));
  atr=atr?(13*atr+tr)/14:tr;
 }
 const bound=side===1?Math.min(bars[index-1].l,bars[index-2].l):Math.max(bars[index-1].h,bars[index-2].h);
 return atr>0&&bound>0?{atr,bound,signalAt:t}:null;
}
function adaptiveStopReason(p,barClose,at){
 if(!p.adaptiveAnchor||!Number.isFinite(barClose)||!Number.isFinite(p.at)||at-p.at<12*H)return null;
 const {side,price}=p,{bound,atr}=p.adaptiveAnchor;
 if(!(price>0&&bound>0&&atr>0&&(side===1||side===-1)))return null;
 return side*(barClose/price-1)<=-.05&&side*(barClose-bound)<-2*atr?'Yapısal stop: 12 saat, %5 zarar ve 2 ATR kırılım':null;
}
function stopReplayBar(p,b,r,size,fee,step){
 const {side,price}=p,worst=side===1?b.l:b.h,best=side===1?b.h:b.l;
 const stopHit=x=>side*(worst-x)<=Math.abs(price)*1e-12;
 const gapStop=x=>side*(b.o-x)<0?b.o:x;
 const nextStop=effectiveRemainderStop(r);
 const fixed=p.partial?nextStop:r.startStop,prevPct=r.adaptiveStop?Math.min(fixed||Infinity,12):fixed;
 const reason=r.adaptiveStop&&(!fixed||fixed>12)?'Yapısal stop: %12 acil zarar tavanı':p.partial&&r.remainderStop?'Kalan pozisyon stopu: girişten %'+prevPct:'Başlangıç stopu: %'+prevPct;
 if(prevPct){
  const stop=price*(1-side*prevPct/100);
  if(stopHit(stop))return {price:gapStop(stop),at:b.t+step,reason};
 }
 p.peak=Math.max(p.peak,side*(best/price-1)*100);
 if(r.partialPct&&!p.partial){
  const target=price*(1+side*.02);
  if(side*(best-target)>=-Math.abs(price)*1e-12){
   if(r.partialPct===100)return {price:target,at:b.t+step,reason:"%2 fiyat kârında pozisyonun tamamı kapandı"};
   const fraction=r.partialPct/100;
   p.remaining=1-fraction;
   p.partial={at:b.t+step,price:target,pct:r.partialPct,net:stagePnl(p,target,size,fee,fraction)};
   const stop=price*(1-side*nextStop/100);
   // If ordering within this candle is unknown, don't assume the remaining
   // position escaped its newly armed stop. An already-active stop wins first.
   if(nextStop&&stopHit(stop))return {price:stop,at:b.t+step,reason:'Kalan pozisyon stopu: girişten %'+nextStop};
  }
 }
 if(r.adaptiveStop){
  const why=adaptiveStopReason(p,b.c,b.t+step);
  if(why&&Number.isFinite(b.nextOpen)&&b.nextOpen>0)return {price:b.nextOpen,at:b.t+step,reason:why};
 }
 return null;
}
function avwapExit(p,now,opts){
 const mode=opts.avwapStop;if(mode==='off')return null;
 const minimum=mode.endsWith('10')?10:5;
 if(p.peak+1e-9<minimum)return null;
 const upper=mode.startsWith('upper');
 if(upper&&!now.upperClosed)return null;
 const line=upper?(p.side===1?now.stopUpperLo:now.stopUpperHi):(p.side===1?now.stopLo:now.stopHi);
 if(Number.isFinite(line)&&Number.isFinite(now.c)&&p.side*(now.c-line)<0)
  return (upper?'Üst zaman':'Grafik zaman')+' #1 AVWAP kâr stopu (+'+minimum+'%)';
 return null;
}
function replayStops(prepared,rawRules,{from,to,size=100,fee=.001,single=false,comparableRisk=false}){
 const opts=stopSettings(rawRules), step=candleSpec(rawRules).step;
 const {positionLimit,scanLimit}=scanSettings(rawRules),gated=activeFilters(rawRules).length>0;
 const events=new Map(),series=new Map(),opens=new Map(),trades=[];
 let net=0,mark=0,peak=0,drawdown=0,maxOpen=0;
 for(const data of prepared){
  if(!data.bars.length)continue;
  const first=data.bars[0].t;series.set(data.pair,{first,bars:data.bars});
  data.history.forEach((now,j)=>{
   const b=data.bars[(now.t-first)/step];
   if(j===0||now.t<from||now.t>=to||b?.t!==now.t)return;
   const row={pair:data.pair,now,prev:data.history[j-1],score:data.scores?.get(now.t),price:b.o};
   if(!events.has(now.t))events.set(now.t,[]);
   events.get(now.t).push(row);
  });
 }
 function close(pair,p,exit,exitAt,reason){
  const result=(p.partial?.net||0)+stagePnl(p,exit,size,fee,p.remaining);
  const {remaining,peak,...data}=p;
  trades.push({...data,sym:pair,exit,exitAt,net:result,reason:p.partial?'%2 kârda %'+p.partial.pct+' kapandı · '+reason:reason});
  net+=result;opens.delete(pair);
 }
 const barAt=(pair,t)=>{const s=series.get(pair);return s?.bars[(t-s.first)/step];};
 const evaluate=(t,openPrice)=>{
  mark=net;
  for(const [pair,p] of opens){const b=barAt(pair,t);const px=(openPrice?b?.o:b?.c)??p.price;
   mark+=(p.partial?.net||0)+stagePnl(p,px,size,fee,p.remaining);}
  peak=Math.max(peak,mark);drawdown=Math.max(drawdown,peak-mark);
 };
 for(let at=from;at<to;at+=step){
  const rows=events.get(at);
  if(rows){
   for(const row of rows){
    const p=opens.get(row.pair);
    const reason=p&&(exitRule(p,row.prev,row.now)||avwapExit(p,row.now,opts));
    if(reason)close(row.pair,p,row.price,at,reason);
   }
   const chosen=gated?(single?rows.filter(r=>Number.isFinite(r.score)):rankedAt(rows,scanLimit)):rows;
   const scored=chosen.map(row=>({...row,...entryStatus(row.prev,row.now,rawRules)}))
    .filter(row=>row.entry&&!row.reason).sort((a,b)=>b.score-a.score||a.pair.localeCompare(b.pair));
   for(const row of scored){
    if(opens.size>=(single?1:positionLimit))break;
    if(!opens.has(row.pair)){const seriesData=series.get(row.pair),anchor=opts.adaptiveStop&&seriesData?adaptiveAnchor(seriesData.bars,(at-seriesData.first)/step,row.entry.side,step):null;
     if(opts.adaptiveStop&&!anchor)continue;
     opens.set(row.pair,{...row.entry,qualityScore:row.score,at,price:row.price,remaining:1,peak:0,volumeRatio:row.now.volumeRatio,...(anchor?{adaptiveAnchor:anchor}:{})});}
   }
   maxOpen=Math.max(maxOpen,opens.size);
   if(comparableRisk||!single)evaluate(at,true);
  }
  for(const [pair,p] of opens){
   const b=barAt(pair,at);if(!b||b.t!==at)continue;
   const next=barAt(pair,at+step),done=stopReplayBar(p,opts.adaptiveStop&&next?{...b,nextOpen:next.o}:b,opts,size,fee,step);
   if(done)close(pair,p,done.price,done.at,done.reason);
  }
  if(comparableRisk||single)evaluate(at,false);
 }
 const totalMark=[...opens].reduce((n,[pair,p])=>n+(p.partial?.net||0)+stagePnl(p,barAt(pair,to-step)?.c??p.price,size,fee,p.remaining),0);
 const group=rows=>({n:rows.length,wins:rows.filter(r=>r.net>0).length,net:rows.reduce((n,r)=>n+r.net,0)});
 const details=single?{open:opens.values().next().value||null}:{openCount:opens.size,maxOpen};
 return {...group(trades),...tradeRisk(trades),trades,...details,unrealized:totalMark,drawdown,
  long:group(trades.filter(r=>r.side===1)),short:group(trades.filter(r=>r.side===-1)),
  byRule:{signal:group(trades.filter(r=>r.rule==='signal')),line:group(trades.filter(r=>r.rule==='line'))}};
}
function autoStopVariants(rules){
 const {chart,upper}=timeframe(rules);
 const modes=['off','chart5','chart10'];
 if(Math.round(upper*H)%Math.round(chart*H)===0)modes.push('upper5','upper10');
 const variants=[];
 for(const startStop of [0,2,3,4,5,10])
  for(const partialPct of [0,25,50,75])
   for(const remainderStop of partialPct?(startStop===2?[2]:startStop===3?[2,3]:[2,3,5]):[2])
    for(const avwapStop of modes)variants.push({startStop,partialPct,remainderStop,avwapStop});
 return variants;
}
async function autoReplay(prepared,rules,{from,to,size,single=false,signal,onProgress=()=>{},pause=()=>new Promise(r=>setTimeout(r,0))}){
 const variants=autoStopVariants(rules),rows=[];
 for(const variant of variants){
  signal?.throwIfAborted();
  const out=replayStops(prepared,{...rules,...variant},{from,to,size,single,comparableRisk:true});
  rows.push({...variant,net:out.net,drawdown:out.drawdown,n:out.n,wins:out.wins,worst:out.worst,
   profitFactor:out.profitFactor,unrealized:out.unrealized});
  onProgress(rows.length,variants.length);
  await pause();
 }
 signal?.throwIfAborted();
 return rows;
}
function replayUniverse(prepared,rules,{from,to,size,fee=.001}){
 if(usesStops(rules))return replayStops(prepared,rules,{from,to,size,fee});
 const events=new Map(),opens=new Map(),trades=[];
 const group=rows=>({n:rows.length,wins:rows.filter(r=>r.net>0).length,net:rows.reduce((sum,r)=>sum+r.net,0)});
 const {positionLimit,scanLimit}=scanSettings(rules),gated=activeFilters(rules).length>0;
 let net=0,mark=0,peak=0,drawdown=0,maxOpen=0;
 const lastPrices=new Map();
 const pnl=(p,x)=>size*(p.side*(x/p.price-1)-fee*(1+x/p.price));
 for(const data of prepared){
  const hourly=new Map(data.bars.map(b=>[b.t,b.o]));
  data.history.forEach((now,j)=>{
   const price=hourly.get(now.t);
   if(j===0||now.t<from||now.t>=to||!Number.isFinite(price))return;
   const row={pair:data.pair,now,prev:data.history[j-1],score:data.scores?.get(now.t),price};
   if(!events.has(now.t))events.set(now.t,[]);
   events.get(now.t).push(row);
  });
 }
 for(const [at,rows] of [...events].sort((a,b)=>a[0]-b[0])){
  for(const row of rows){
   lastPrices.set(row.pair,row.price);
   const position=opens.get(row.pair);
   const reason=position&&exitRule(position,row.prev,row.now);
   if(!reason)continue;
   const result=pnl(position,row.price);
   trades.push({...position,sym:row.pair,exitAt:at,exit:row.price,net:result,reason});
   opens.delete(row.pair);net+=result;
  }
  const chosen=gated?rankedAt(rows,scanLimit):rows.slice().sort((a,b)=>a.pair.localeCompare(b.pair));
  const scored=chosen.map(row=>({...row,...entryStatus(row.prev,row.now,rules)}))
   .filter(row=>row.entry&&!row.reason).sort((a,b)=>b.score-a.score||a.pair.localeCompare(b.pair));
  for(const row of scored){
   if(opens.size>=positionLimit)break;
   if(opens.has(row.pair))continue;
   opens.set(row.pair,{...row.entry,qualityScore:row.score,at,price:row.price,volumeRatio:row.now.volumeRatio});
  }
  maxOpen=Math.max(maxOpen,opens.size);
  mark=net;
  for(const [pair,open] of opens)mark+=pnl(open,lastPrices.get(pair));
  peak=Math.max(peak,mark);drawdown=Math.max(drawdown,peak-mark);
 }
 return {...group(trades),...tradeRisk(trades),trades,openCount:opens.size,maxOpen,unrealized:mark-net,drawdown,
  long:group(trades.filter(t=>t.side===1)),short:group(trades.filter(t=>t.side===-1)),
  byRule:{signal:group(trades.filter(t=>t.rule==='signal')),line:group(trades.filter(t=>t.rule==='line'))}};
}
function combinedReports(reports){
 const trades=reports.flatMap(r=>r.out.trades.map(t=>({...t,sym:r.pair}))).sort((a,b)=>a.exitAt-b.exitAt||a.at-b.at||a.sym.localeCompare(b.sym));
 const group=rows=>({n:rows.length,wins:rows.filter(r=>r.net>0).length,net:rows.reduce((sum,r)=>sum+r.net,0)});
 return {...group(trades),...tradeRisk(trades),trades,openCount:reports.filter(x=>x.out.open).length,
  unrealized:reports.reduce((sum,x)=>sum+x.out.unrealized,0),drawdown:reports.reduce((max,x)=>Math.max(max,x.out.drawdown),0),
  long:group(trades.filter(t=>t.side===1)),short:group(trades.filter(t=>t.side===-1)),
  byRule:{signal:group(trades.filter(t=>t.rule==='signal')),line:group(trades.filter(t=>t.rule==='line'))}};
}
function qualityThreshold(raw){
 const n=Number(raw?.quality);return [75,80,85,90,95].includes(n)?n:0;
}
function qualityScore(bar,rules,side){
 const selected=scanSettings(rules).filters,obs=bar?.qualityMetrics||{};
 let score=75;
 for(const [key,n] of Object.entries(selected)){
  if(!n)continue;
  if(key==='oi'){
   if(Number.isFinite(bar?.oiChange))score+=qualityWeights.oi*Math.max(0,Math.min(1,bar.oiChange/n));
   continue;
  }
  if(!Number.isFinite(obs[key])||obs[key]<0)continue;
  if(key==='cvd'&&!(Number.isFinite(obs.flow)&&obs.flow*side>0))continue;
  if(key==='funding'&&!(obs.fundingSign*side<0))continue;
  score+=qualityWeights[key]*Math.min(1,obs[key]/(2*n));
 }
 return Math.round(10*score)/10;
}
function entryStatus(prev,now,rules){
 if(!now||!prev)return {reason:'Mum geçmişi eksik'};
 const entry=entryRule(prev,now,rules);
 if(!entry){
  if(!rules?.upperOff&&!now.lo3&&!now.hi3)return {reason:rules?.makine?'Üst zaman yönü henüz yok':'Üst zaman çizgisi görünmüyor'};
  return {reason:rules?.makine?'Uygun CZF-Makine AL/SAT sinyali yok':'Uygun AL/SAT veya yeni AVWAP sinyali yok'};
 }
 const score=qualityScore(now,rules,entry.side);
 return {entry,score,reason:score<qualityThreshold(rules)?'Sinyal kalitesi eşiği altında':null};
}
function settings(raw={}){
 const line=Number(raw?.line);
 return {indicator:'p_czf_vwap_mtf',line:[1,2,3].includes(line)||raw?.line==='0'||raw?.line===0?line:2,
  mode:['both','signal','line','none'].includes(raw?.mode)?raw.mode:'both',quality:qualityThreshold(raw)};
}
function visible(frame,side,line){
 const values=side===1?frame?.lows:frame?.highs;
 return Boolean(values?.[line-1]??(line===2&&(side===1?frame?.lo2:frame?.hi2)));
}
const chartBar=b=>({...b,t:b.start,closeTime:b.t,confirmed:true});
function strictHours(raw,from,to,step=H){
 if(!Array.isArray(raw)||raw.some(r=>!r||(Array.isArray(r)&&(r.length<7||
  r.slice(0,7).some(x=>x==null||String(x).trim()==='')||Number(r[6])!==Number(r[0])+step-1))))
  throw Error('Geçersiz veya kapanmamış Binance mumu.');
 const bars=normalize(raw);validate(bars,from,to,step);return bars;
}
// Closed, validated source candles shared across frames, with bounded per-source memory.
function createClosedHistory(budgets={'15m':50000,'30m':50000,'1h':250000}){
 const stores=new Map();
 function store(interval){let m=stores.get(interval);if(!m){m=new Map();stores.set(interval,m);}return m;}
 const compact=r=>r.slice(0,11).map(x=>x==null?null:Number(x));
 async function load({symbol,interval,step,from,to,page,allowed=()=>true}){
  if(!Number.isSafeInteger(from)||!Number.isSafeInteger(to)||from>=to||from%step||to%step)throw Error('Geçersiz kapalı mum aralığı.');
  const m=store(interval),prior=m.get(symbol),cap=budgets[interval]||10000;
  let rows=[];
  async function fetchRange(a,b){const out=[];for(let t=a;t<b;){
   if(!allowed())throw Error('Tarama süresi doldu.');
   const n=Math.min(1000,(b-t)/step),raw=await page(t,n);
   strictHours(raw,t,t+n*step,step);out.push(...raw.map(compact));t+=n*step;
  }return out;}
  if(prior&&prior.from<to&&prior.to>from){
   const a=Math.max(from,prior.from),b=Math.min(to,prior.to);
   rows=[...await fetchRange(from,a),...prior.rows.slice((a-prior.from)/step,(b-prior.from)/step),...await fetchRange(b,to)];
  }else rows=await fetchRange(from,to);
  strictHours(rows,from,to,step);
  if(rows.length<=cap){
   // Preserve the union, not just the smaller frame's slice, for subsequent closes.
   const prefix=prior&&prior.from<from&&prior.to>=from?prior.rows.slice(0,(from-prior.from)/step):[];
   const suffix=prior&&prior.to>to&&prior.from<=to?prior.rows.slice((to-prior.from)/step):[];
   let own=[...prefix,...rows,...suffix],start=from-prefix.length*step,end=to+suffix.length*step;
   if(own.length>cap){const trim=own.length-cap;own=own.slice(trim);start+=trim*step;}
   m.delete(symbol);m.set(symbol,{rows:own,from:start,to:end});
   let count=[...m.values()].reduce((n,x)=>n+x.rows.length,0);
   for(const [k,v] of m){if(count<=cap)break;if(k===symbol)continue;m.delete(k);count-=v.rows.length;}
  }
  return rows;
 }
 return {load};
}
// The six CZF AVWAP requests are all shifted by one source candle. Give
// only those requests a clock slot for an unfinished higher candle so that
// [1] refers to the same confirmed source bar in fresh scans and replay.
// This separate series never feeds chart OHLCV, other security calls or fills.
const czfOffsetTicker='PUSULA:CZF_AVWAP_CLOSED';
const czfOffsetRequests={
  av3HtfHighest:'av3HtfHigh(ma3_len)',av3HtfLowest:'av3HtfLow(ma3_len)',
  av3HtfHighest2:'av3HtfHigh(ma2_len)',av3HtfLowest2:'av3HtfLow(ma2_len)',
  av3HtfBarLow:'low[1]',av3HtfBarHigh:'high[1]'
};
function czfOffsetSource(code){
 for(const [key,expr] of Object.entries(czfOffsetRequests)){
  const call=key+' = request.security(syminfo.tickerid, av3HtfTf, '+expr+
    ', gaps = barmerge.gaps_off, lookahead = barmerge.lookahead_on)';
  if(!code.includes(call))throw Error('CZF MTF: kapanmış üst zaman isteği tanınmadı: '+key);
  code=code.replace(call,call.replace('syminfo.tickerid',"'"+czfOffsetTicker+"'"));
 }
 return code;
}
function czfOffsetBars(higher,lastChartOpen,duration){
 const t=higher.at(-1)?.closeTime;
 if(!Number.isFinite(t)||!Number.isFinite(lastChartOpen)||t>lastChartOpen)return higher;
 return [...higher,{t,closeTime:t+duration,confirmed:false,o:NaN,h:NaN,l:NaN,c:NaN,v:NaN}];
}
async function makineHistory(bars,{pine,code,pair,signal,rules,aux}){
 const {chart}=timeframe(rules),step=candleSpec(rules).step,upper=Number(rules.chosenUpper)||0;
 if(upper&&(upper<=chart||Math.round(upper*H)%step))throw Error('CZF-Makine üst zamanı grafik zamanından büyük ve veri aralığıyla uyumlu olmalı.');
 const source=(n)=>aggregate(bars,n,step);
 const chartFrames=source(chart),higher=upper?source(upper):[];
 async function signals(f,n){
  signal?.throwIfAborted();
  const result=await(pine.runPaced||pine.run)(code,f.map(chartBar),{tf:pineTime(n),sym:'BINANCE:'+pair+'.P',lastConfirmed:true,compatV6:true});
  signal?.throwIfAborted();
  if(result?.err||!result?.strat||!Array.isArray(result.sigs))throw Error('CZF-Makine stratejisi çalışmadı: '+(result?.err||'strateji çıktısı yok'));
  const out=new Map();
  for(const a of result.makineSignals||result.sigs.filter(s=>s.k==='entry'))if((a.dir===1||a.dir===-1)&&f[a.i])out.set(a.i,a.dir);
  return out;
 }
 const [marks,upperMarks]=await Promise.all([signals(chartFrames,chart),upper&&higher.length?signals(higher,upper):new Map()]);
 const snapshots=observations(bars,rules,aux,pair),oi=new Map(samples(aux?.oi,'timestamp','sumOpenInterest',pair));
 let h=0,dir=0;
 return chartFrames.map((b,i)=>{
  while(h<higher.length&&higher[h].t<=b.t){dir=upperMarks.get(h)||dir;h++;}
  const side=marks.get(i),before=oi.get(b.t-Math.round(chart*3*H)),current=oi.get(b.t);
  return {t:b.t,c:b.c,chart,qualityMetrics:snapshots.get(b.t)||null,
   oiChange:before>0&&Number.isFinite(current)?(current/before-1)*100:null,
   buy:side===1,sell:side===-1,lo3:!upper||dir===1,hi3:!upper||dir===-1,
   lows:[],highs:[],stopLo:null,stopHi:null,upperClosed:false};
 });
}
async function liqHistory(bars,{pine,code,pair,signal,rules,aux}){
 const matrix=globalThis.PusulaCzfRuleMatrix||(typeof require==='function'?require('./czf-rule-matrix.js'):null);
 if(!matrix)throw Error('LIQ-CZF çalışma motoru bulunamadı.');
 const {chart}=timeframe(rules),step=candleSpec(rules).step,upper=rules.upperOff?0:Number(rules.chosenUpper)||0;
 if(upper&&(upper<=chart||Math.round(upper*H)%step))throw Error('LIQ-CZF üst zaman grafik zamanından büyük ve veriyle uyumlu olmalı.');
 if(stopSettings(rules).avwapStop!=='off')throw Error('LIQ-CZF AVWAP içermiyor; AVWAP kâr stopunu Seçiniz yap.');
 const raw=bars.map(b=>[b.t,b.o,b.h,b.l,b.c,b.v,b.t+step-1,b.q,b.buyQ,b.buyV]);
 const cache=new Map(),rev=rules.indicator==='p_czf_liq_next'||!!rules.revPartialPct,info={id:rev?'p_czf_liq_next':'p_czf_liq',name:rev?'RBB':'LIQ-CZF',code,compatV6:true,inputs:rev?{'REV · sonraki tek mum renk teyidi':false,'İzleme kırılımında ara kâr %':rules.revPartialPct||50}:matrix.liqInputs(rules.liqInputs),aux};
 const chartMinutes=Math.round(chart*60),upperMinutes=Math.round(upper*60);
 signal?.throwIfAborted();
 const marks=await matrix.study(raw,info,chartMinutes,pine,pair,cache);
 const top=upper?await matrix.study(raw,info,upperMinutes,pine,pair,cache):[];
 signal?.throwIfAborted();
 const snapshots=observations(bars,rules,aux,pair),oi=new Map(samples(aux?.oi,'timestamp','sumOpenInterest',pair));
 const chartFrames=aggregate(bars,chart,step);let h=0,dir=0;
 return chartFrames.map((b,i)=>{
  while(h<top.length&&top[h].at<=b.t){dir=rules.liqUpperMode==='signal'?(top[h].buy?1:top[h].sell?-1:0):top[h].dir;h++;}
  const {buy,sell}=marks[i]||{},before=oi.get(b.t-Math.round(chart*3*H)),current=oi.get(b.t);
  return {t:b.t,c:b.c,chart,qualityMetrics:snapshots.get(b.t)||null,oiChange:before>0&&Number.isFinite(current)?(current/before-1)*100:null,
   buy:!!buy,sell:!!sell,lo3:!upper||dir===1,hi3:!upper||dir===-1,lows:[],highs:[],stopLo:null,stopHi:null,upperClosed:false,...(rev?{sellWatch:marks[i]?.sellWatch??null,buyWatch:marks[i]?.buyWatch??null,revHH:marks[i]?.revHH??null,revLL:marks[i]?.revLL??null,revMomentumScore:marks[i]?.revMomentumScore??null,signalLow:marks[i]?.signalLow,signalHigh:marks[i]?.signalHigh,trendLow:marks[i]?.trendLow,trendHigh:marks[i]?.trendHigh}: {})};
 });
}
async function indicatorHistory(bars,{pine,code,pair,signal,rules,aux}){
 if(rules?.liq)return liqHistory(bars,{pine,code,pair,signal,rules,aux});
 if(rules?.makine)return makineHistory(bars,{pine,code,pair,signal,rules,aux});
 const {chart,upper}=timeframe(rules),step=candleSpec(rules).step,upperTf=pineTime(upper);
 const f4=aggregate(bars,chart,step),four=f4.map(chartBar),higher=aggregate(bars,upper,step).map(chartBar),daily=aggregate(bars,24,step).map(chartBar);
 const sym='BINANCE:'+pair+'.P',offsets=czfOffsetBars(higher,four.at(-1)?.t,Math.round(upper*H));
 const isUpper=tf=>tf===upperTf||tf===String(Math.round(upper*60))||(upper===24&&tf==='D');
 signal?.throwIfAborted();
 const opts={tf:pineTime(chart),sym,lastConfirmed:true,compatV6:true,
  inputs:{'VWAP · Üst Zaman Dilimi / Üst zaman dilimi':upperTf},
  ext:(ticker,tf)=>ticker===czfOffsetTicker?(isUpper(tf)?offsets:[]):
   ticker!==sym?[]:isUpper(tf)?higher:['D','1D','1440'].includes(tf)?daily:[]};
 const upperStop=stopSettings(rules).avwapStop.startsWith('upper'),upperMs=Math.round(upper*H),chartMs=Math.round(chart*H);
 if(upperStop&&upperMs%chartMs!==0)throw Error('Üst AVWAP stopu için grafik zamanı üst zamanı tam bölmeli.');
 let source=czfOffsetSource(code);
 if(upperStop){
  const marker="plot(av3HtfShow and av3HtfValid";
  if(!source.includes(marker))throw Error('Üst #1 AVWAP hesap bloğu bulunamadı.');
  const plots=['Low','High'].map(dir=>"plot(request.security('"+czfOffsetTicker+"', av3HtfTf, av3Htf"+dir+
   "(ma1_len), gaps = barmerge.gaps_off, lookahead = barmerge.lookahead_on), title = 'CZF stop #1 "+dir+"')").join('\n');
  source=source.replace(marker,plots+'\n'+marker);
 }
 const out=await (pine.runPaced||pine.run)(source,four,opts);
 signal?.throwIfAborted();
 if(out?.err)throw Error('CZF MTF gösterge hesabı başarısız: '+out.err);
 const read=title=>{
  const p=out?.plots?.find(p=>p.title===title)?.v;
  if(!p||p.length!==four.length)throw Error('CZF MTF görünürlük serisi alınamadı: '+title);
  return p;
 };
 const lows=[1,2,3].map(n=>read('#'+n+' Lowest AVWAP')),highs=[1,2,3].map(n=>read('#'+n+' Highest AVWAP'));
 const lo3=read('Üst TF · #3 Lowest AVWAP'),hi3=read('Üst TF · #3 Highest AVWAP');
 const stopUpLo=upperStop?read('CZF stop #1 Low'):null,stopUpHi=upperStop?read('CZF stop #1 High'):null;
 const marks=new Map();
 for(const s of out.shapes||[]){
  const dir=s.title==='Ek gösterge · Long flip işareti'&&s.text==='AL'?1:
   s.title==='Ek gösterge · Short flip işareti'&&s.text==='SAT'?-1:0;
  const i=s.barIndex;
  if(dir&&Number.isInteger(i))marks.set(i,(marks.get(i)||0)|(dir===1?1:2));
 }
 const legacy=frames(bars,chart,step),oi=new Map(samples(aux?.oi,'timestamp','sumOpenInterest',pair)),
  snapshots=observations(bars,rules,aux,pair);
 return f4.map((b,i)=>{
  const before=oi.get(b.t-Math.round(chart*3*H)),current=oi.get(b.t);
  const oiChange=before>0&&Number.isFinite(current)?(current/before-1)*100:null;
  return {...legacy[i],chart,qualityMetrics:snapshots.get(b.t)||null,oiChange,buy:!!(marks.get(i)&1),sell:!!(marks.get(i)&2),
  lows:lows.map(p=>Number.isFinite(p[i])),highs:highs.map(p=>Number.isFinite(p[i])),
  lo3:Number.isFinite(lo3[i]),hi3:Number.isFinite(hi3[i]),stopLo:lows[0][i],stopHi:highs[0][i],
  upperClosed:upperStop&&closingAt(b.t,upperMs)===b.t,stopUpperLo:stopUpLo?.[i],stopUpperHi:stopUpHi?.[i]};
 });
}
function entryRule(prev,now,opts){
 if(!prev||!now)return null;
 const {line,mode:configured}=settings(opts);
 if(configured==='none')return null;
 const mode=opts?.makine||opts?.liq?'signal':configured;
 const rule=(side,signal)=>mode!=='line'&&signal?'signal':
   line&&mode!=='signal'&&visible(now,side,line)&&!visible(prev,side,line)?'line':null;
 const long=(opts?.upperOff||now.lo3)&&rule(1,now.buy),short=(opts?.upperOff||now.hi3)&&rule(-1,now.sell);
 // Same-side overlaps choose the explicit AL/SAT path; opposing entries skip.
 const side=long&&!short?1:short&&!long?-1:0;
 if(!side)return null;
 const trigger=side===1?long:short;
 return {side,rule:trigger,...(trigger==='line'?{line}: {}),...(opts?.liq&&opts.liqExitMode==='none'?{liqExitOff:true}:{})};
}
function exitRule(pos,prev,now){
 if(!pos||!now||pos.liqExitOff)return null;
 const long=pos.side===1,n=now.chart||4,label=n<1?frameLabel(n):n+'s';
 if(pos.rule==='signal')return long&&now.sell?label+' SAT sinyali':!long&&now.buy?label+' AL sinyali':null;
 if(pos.rule==='line'){
  const {line}=settings(pos);
  return prev&&visible(prev,pos.side,line)&&!visible(now,pos.side,line)?label+' #'+line+' '+(long?'Lowest':'Highest')+' AVWAP kayboldu':null;
 }
 // Old, already-open Test Et positions keep the exit they were opened with.
 return (long?Number.isFinite(now.lowRef)&&now.c<now.lowRef:Number.isFinite(now.highRef)&&now.c>now.highRef)?
  'Eski CZF MTF · 4s #1 '+(long?'Lowest altı':'Highest üstü'):null;
}
function pendingExit(row,history){
 const pos={side:row.side==='LONG'?1:-1,rule:row.czfMtfEntryRule,line:row.czfMtfLine,liqExitOff:row.czfLiqExitOff===true};
 for(let i=1;i<history.length;i++){
  const now=history[i];
  if(now.t<=row.entryAt)continue;
  const why=exitRule(pos,history[i-1],now);
  if(why)return why;
 }
 return null;
}
function tradeAlert(row,kind){
 if(row?.botTag!=='CZF MTF'||!['ai_sim','ai_sim_mobile'].includes(row.source)||!row.id)return null;
 const closing=kind==='exit';
 if((kind!=='entry'&&!closing)||(closing?row.status!=='closed':row.status!=='open'))return null;
 const price=closing?row.exit:row.entry,at=closing?row.t:row.entryAt;
 if(!Number.isFinite(price)||price<=0||!Number.isFinite(at))return null;
 return {id:'czfm_'+kind+'_'+row.id,kind,symbol:row.sym,side:row.side,price,at,entry:row.entry,
  size:row.value,reason:closing?row.reasonDetail||'İşlem kapandı':row.czfMtfEntryRule==='signal'?'AL/SAT sinyali':'#'+(row.czfMtfLine||2)+' AVWAP doğuşu',
  pnl:closing&&Number.isFinite(row.pnl)?row.pnl:null};
}
function tradeRisk(trades){
 let gain=0,loss=0,worst=null,streak=0,longestLoss=0;
 for(const {net} of trades){
  if(net>0)gain+=net;
  if(net<0){loss-=net;longestLoss=Math.max(++streak,longestLoss);}
  else streak=0;
  worst=worst===null?net:Math.min(worst,net);
 }
 return {worst,longestLoss,profitFactor:loss>0?gain/loss:gain>0?Infinity:null};
}
function test12Frames(bars,history,{from,to,fee=.001,size=100,rules,eligible}){
 let i=0,pos=null,net=0,peak=0,drawdown=0,mark=0;const trades=[];
 const pnl=(p,px)=>size*(p.side*(px/p.price-1)-fee*(1+px/p.price));
 for(const r of bars){
  if(r.t>=to)break;
  if(i<history.length&&r.t===history[i].t){
   const prev=history[i-1],now=history[i++];
   if(r.t>=from){
    const why=exitRule(pos,prev,now),{entry,score,reason}=entryStatus(prev,now,rules);
    if(why){const result=pnl(pos,r.o);trades.push({...pos,exitAt:r.t,exit:r.o,net:result,reason:why});net+=result;pos=null;}
    if(!pos&&entry&&!reason&&(!eligible||eligible.has(r.t)))pos={...entry,qualityScore:score,at:r.t,price:r.o,volumeRatio:now.volumeRatio};
   }
  }
  if(r.t>=from){mark=net+(pos?pnl(pos,r.c):0);peak=Math.max(peak,mark);drawdown=Math.max(drawdown,peak-mark);}
 }
 const group=rows=>({n:rows.length,wins:rows.filter(r=>r.net>0).length,net:rows.reduce((sum,r)=>sum+r.net,0)});
 return {...group(trades),...tradeRisk(trades),trades,open:pos,unrealized:mark-net,drawdown,long:group(trades.filter(r=>r.side===1)),
  short:group(trades.filter(r=>r.side===-1)),byRule:{signal:group(trades.filter(r=>r.rule==='signal')),line:group(trades.filter(r=>r.rule==='line'))}};
}
async function prepareBacktest(raw,opts){
 const bars=strictHours(raw,opts.from-warmup(opts.rules),opts.to,candleSpec(opts.rules).step);
 const scores=selectionScores(bars,opts.rules,opts.aux,opts.pair);
 return {bars,history:await indicatorHistory(bars,opts),scores};
}
async function backtest12(raw,opts){
 const data=await prepareBacktest(raw,opts);
 if(usesStops(opts.rules))return replayStops([{...data,pair:opts.pair}],opts.rules,{...opts,single:true});
 return test12Frames(data.bars,data.history,{...opts,eligible:data.scores?new Set(data.scores.keys()):null});
}
async function signal12(raw,end,opts){
 if(!Number.isSafeInteger(end)||closingAt(end,Math.round(timeframe(opts.rules).chart*H))!==end)throw Error('Geçersiz grafik mumu kapanışı.');
 const validated=strictHours(raw,end-warmup(opts.rules),end,candleSpec(opts.rules).step),history=await indicatorHistory(validated,opts);
 const {entry,score,reason}=entryStatus(history.at(-2),history.at(-1),opts.rules);
 const anchor=opts.rules?.adaptiveStop==='structure12'&&entry?adaptiveAnchor(validated,validated.length,entry.side,candleSpec(opts.rules).step):null;
 return {side:entry?.side||0,rule:entry?.rule||null,line:entry?.line||null,qualityScore:score??null,entryWhy:opts.rules?.adaptiveStop==='structure12'&&entry&&!anchor?'Yapısal stop için geçmiş mum eksik':reason,signalAt:history.at(-1)?.t,fourHistory:history,...(anchor?{adaptiveAnchor:anchor}:{})};
}

return {standardTime,selectedTimes,timeChoices,closingAt,chartKey,scanTimes,createClosedHistory,chartOptions,upperOptions,frameLabel,candleSpec,timeframe,warmup,pairMatches,scanMetrics,defaultPositionLimit,scanSettings,activeFilters,scanRatio,selectionScores,ruleMarketFrames,rankedAt,combinedReports,stopSettings,usesStops,effectiveRemainderStop,adaptiveAnchor,adaptiveStopReason,stopReplayBar,avwapExit,stagePnl,replayStops,autoStopVariants,autoReplay,replayUniverse,prepareBacktest,normalize,H,WARM,backtest,direction,validate,testFrames,latestSignal,liveSignal,WARM12,backtest12,signal12,entryRule,exitRule,pendingExit,test12Frames,tradeRisk,tradeAlert,qualityWeights,maxQuality,qualityScore,qualityThreshold,entryStatus,settings};
});


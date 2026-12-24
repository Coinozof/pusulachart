(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaICT=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
// Research-only, independent ICT 2022 adaptation. Times are opening ms UTC; input 1h closed bars.
const H=3600000;
function aggregate(raw,n,unit=H){let out=[],a=null; for(const r of raw){const t=Math.floor(r[0]/(n*unit))*n*unit;if(!a||a.t!==t){if(a&&a.rows.length===n&&a.rows[0][0]===a.t&&a.rows.at(-1)[0]===a.t+(n-1)*unit)out.push(a);a={t,o:r[1],h:r[2],l:r[3],c:r[4],rows:[r]};}else{a.h=Math.max(a.h,r[2]);a.l=Math.min(a.l,r[3]);a.c=r[4];a.rows.push(r);}} if(a&&a.rows.length===n&&a.rows[0][0]===a.t&&a.rows.at(-1)[0]===a.t+(n-1)*unit)out.push(a);return out;}
function clusterPools(xs,tolerance,prefix){
 const sorted=[...xs].sort((a,b)=>a.price-b.price||a.i-b.i),groups=[];
 for(const x of sorted){const g=groups.at(-1);if(g&&x.price-g[0].price<=tolerance)g.push(x);else groups.push([x]);}
 return groups.filter(g=>g.length>=2).map(g=>({price:prefix==='eqh'?g.at(-1).price:g[0].price,id:prefix+':'+g.map(x=>x.id).sort().join('|'),i:Math.max(...g.map(x=>x.i)),count:g.length,memberIds:g.map(x=>x.id),kind:'POOL'}));
}
function structureTracker(){
 let high=null,low=null,direction=0,last=null,broken=new Set();
 return {step(b,tc,h,l){
  // A pivot discovered at the current close is not tradable during this candle.
  high=h||high;low=l||low;
  const p=high&&b.c>high.price&&!broken.has(high.id)?[1,high]:low&&b.c<low.price&&!broken.has(low.id)?[-1,low]:null;
  if(!p)return null;
  const [side,z]=p;broken.add(z.id);const type=direction&&direction!==side?'CHOCH':'BOS';direction=side;
  return last={type,side,t:tc,level:z.price};
 },get last(){return last;}};
}
const sessionClockCache=new Map();
function sessionTracker(unit){
 // Local venue time, DST handled by IANA zones. All boundaries lie on full hourly candles.
 const sessions=[['ASIA','Asia/Tokyo',9,13],['LONDON','Europe/London',7,10],['NEW_YORK','America/New_York',8,11]].map(([name,tz,from,to])=>({name,from,to,fmt:new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}),current:null,last:null}));
 return {advance(rows,tc){
  for(const r of rows){const [t,o,h,l]=r;let clocks=sessionClockCache.get(t);if(!clocks){clocks=sessions.map(s=>{const p=Object.fromEntries(s.fmt.formatToParts(new Date(t)).map(x=>[x.type,x.value]));return {hour:+p.hour,key:p.year+'-'+p.month+'-'+p.day};});if(sessionClockCache.size>=100000)sessionClockCache.delete(sessionClockCache.keys().next().value);sessionClockCache.set(t,clocks);}
  for(let j=0;j<sessions.length;j++){const s=sessions[j],{hour,key}=clocks[j];
   const active=hour>=s.from&&hour<s.to;
   if(s.current&&(!active||s.current.key!==key)){const z=s.current;if(z.count===(s.to-s.from)*H/unit)s.last={...z,time:t,name:s.name};s.current=null;}
   if(active){if(!s.current)s.current={key,hi:h,lo:l,count:0};s.current.hi=Math.max(s.current.hi,h);s.current.lo=Math.min(s.current.lo,l);s.current.count++;if(s.current.count===(s.to-s.from)*H/unit){s.last={...s.current,time:t+unit,name:s.name};s.current=null;}}
  }}
 },levels(t){return sessions.map(s=>s.last).filter(z=>z&&z.time<=t);}};
}
function formationQuality(gap,atr,body,volume,average){
 const width=atr>0&&gap>=.15*atr,impulse=atr>0&&body>=atr,relativeVolume=Number.isFinite(average)&&average>0?volume/average:null;
 return {score:Number(width)+Number(impulse)+Number(relativeVolume!==null&&relativeVolume>=1.2),width,impulse,relativeVolume};
}
// Independently implemented ICT concepts; no TradingView drawing code or GPL source included.
function calendarBars(raw,unit,kind){
 const groups=[];let x=null;
 function bounds(t){const d=new Date(t),day=24*H;if(kind==='month')return [Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1),Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)];const start=Math.floor((t+3*day)/(7*day))*7*day-3*day;return [start,start+7*day];}
 function finish(){if(x&&x.count===(x.end-x.t)/unit&&x.first===x.t&&x.last+unit===x.end&&x.contiguous)groups.push(x);}
 for(const r of raw){const [t,end]=bounds(r[0]);if(!x||x.t!==t){finish();x={t,end,o:r[1],h:r[2],l:r[3],c:r[4],first:r[0],last:r[0],count:1,contiguous:true};}else{x.contiguous=x.contiguous&&r[0]===x.last+unit;x.last=r[0];x.h=Math.max(x.h,r[2]);x.l=Math.min(x.l,r[3]);x.c=r[4];x.count++;}}
 finish();return groups;
}
function htfContext(raw,unit,period){
 const firstHours=period<=H?4:period<=2*H?12:24,other=period<H?'day':'week';
 const first=aggregate(raw,firstHours*H/unit,unit).map(z=>({t:z.t,end:z.t+firstHours*H,o:z.o,h:z.h,l:z.l,c:z.c}));
 const second=other==='day'?aggregate(raw,24*H/unit,unit).map(z=>({t:z.t,end:z.t+24*H,o:z.o,h:z.h,l:z.l,c:z.c})):calendarBars(raw,unit,'week');
 const months=calendarBars(raw,unit,'month');let i=0,j=0,k=0,last=null,next=null,mon=null,model=null;
 return {step(tc,b){
  while(i<first.length&&first[i].end<=tc){const z=first[i++];
   if(last&&last.end===z.t){
    const lower=z.l<last.l&&z.c>last.l&&z.c<last.h,upper=z.h>last.h&&z.c<last.h&&z.c>last.l;
    if(model){if(model.stage>=4||(model.side===1?z.l<model.stop:z.h>model.stop))model=null;else{model.stage++;model.stop=model.side===1?z.l:z.h;}}
    if(lower!==upper){model={side:lower?1:-1,stage:2,formed:z.end,stop:lower?z.l:z.h,level:lower?last.l:last.h};}
   }else model=null;last=z;
  }
  while(j<second.length&&second[j].end<=tc)next=second[j++];
  while(k<months.length&&months[k].end<=tc)mon=months[k++];
  if(model&&last&&b.t>=last.end&&(model.side===1?b.l<model.stop:b.h>model.stop))model=null;
  return {first:last,second:next,month:mon,model:model?{...model}:null,firstHours,secondLabel:other==='day'?'1D':'1W'};
 }};
}
function cisdLevel(bars,i,side){
 let j=i;if(side*(bars[j].c-bars[j].o)>=0)j--;
 if(j<0||side*(bars[j].c-bars[j].o)>=0)return null;
 const end=j;while(j>0&&end-j<5&&side*(bars[j-1].c-bars[j-1].o)<0)j--;
 return bars[j].o;
}
function smtDirection(bars,i,peer,period,lookback=20){
 if(i<lookback)return 0;const a=bars[i],p=peer.get(a.t);if(!p)return 0;let hi=-Infinity,lo=Infinity,ph=-Infinity,pl=Infinity;
 for(let j=i-lookback;j<i;j++){const z=bars[j],q=peer.get(z.t);if(!q||z.t!==a.t-(i-j)*period)return 0;hi=Math.max(hi,z.h);lo=Math.min(lo,z.l);ph=Math.max(ph,q.h);pl=Math.min(pl,q.l);}
 const low=(a.l<lo)!==(p.l<pl),high=(a.h>hi)!==(p.h>ph);return low===high?0:low?1:-1;
}
function run(raw,funding,cfg={}){const unit=cfg.baseMs??H,n=cfg.barsPerSignal??cfg.hours??2,period=n*unit,B=cfg.start??Date.parse('2025-07-01'),E=cfg.end??Date.parse('2026-12-01'),fee=cfg.fee??.0005,slip=cfg.slip??.0002,gate=cfg.gate??true,rrMin=cfg.rrMin??2, targetMode=cfg.target??'liquidity',model=cfg.model??'2022',pivot=cfg.pivot??3,entryMode=cfg.entry??'edge',riskMax=cfg.maxStopPct??.10,partial=Math.max(0,Math.min(.9,cfg.partial??0)),moveBE=cfg.moveBE??true;const bars=aggregate(raw,n,unit),days=aggregate(raw,24*H/unit,unit);let day=-1,bias=0,ph=[],pl=[],pdZones=[],brokenZones=[],imbalances=[],balanceRanges=[],intrH=null,intrL=null,context=null,order=null,pos=null,atr=0,eq=0,peak=0,maxDD=0,ledger=[],events=[],lastDay=-1,prevDay=null,lastWeek=NaN,weekLevels=null,used=new Set();
const add=(e)=>events.push(e);
const enhanced=cfg.smc||{},structure=enhanced.structure?structureTracker():null,sessions=enhanced.sessions?sessionTracker(unit):null;
let sessionLevels=[],oldKnownH=null,oldKnownL=null,volumes=[];
const higher=enhanced.htfFractal||enhanced.htfDual||enhanced.htfRange?htfContext(raw,unit,period):null;
const comparison=enhanced.htfSmt?new Map(aggregate(cfg.comparisonRows||[],n,unit).map(z=>[z.t,z])):null;
if(enhanced.htfSmt&&!comparison.size)throw Error('SMT için kapanmış karşılaştırma paritesi verisi gerekli');
let ht=null,smt=null;

 const ny=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 function session(t){const parts=ny.formatToParts(new Date(t));const h=Number(parts.find(p=>p.type==='hour').value);const m=Number(parts.find(p=>p.type==='minute').value);return [3,10,14].includes(h)?(h*60+m):null;}
 const inSession=t=>model!=='silver'||session(t)!==null;
 const windowEnd=t=>{const m=session(t);return m===null?t:t+(60-(m%60))*60000;};const close=(t,px,why)=>{const p=pos,ep=px*(1-slip*p.side),gross=(p.partialGross||0)+p.side*p.remaining*(ep-p.entry),cost=p.fee+(p.partialFee||0)+fee*p.remaining*ep,net=gross+p.fund-cost;ledger.push({...p,exit:t,exitPrice:ep,gross,commission:cost,net,reason:why});eq+=net;pos=null;};
function execute(rows){
 // execute existing orders only on subsequently opened hourly bars; conservative stop-first.
 for(const [t,o,h,l,c] of rows){if(t<B||t>=E)continue;
  if(pos&&pos.entryTime<t)pos.fund-=pos.side*(funding[t]||0)*pos.remaining*o;
  if(order&&!pos){const p=order;if(t>=p.expiry||!inSession(t)){order=null;}else if(p.side===1?o<=p.stop||o>=p.target:o>=p.stop||o<=p.target){order=null;}else{const touched=p.side===1?l<=p.limit:h>=p.limit;const targetTouched=p.side===1?h>=p.target:l<=p.target;if(touched){const entry=(p.side===1?Math.min(o,p.limit):Math.max(o,p.limit))*(1+slip*p.side);if(p.side*(entry-p.stop)>0&&p.side*(p.target-entry)>0){pos={...p,entryTime:t,entry,qty:100/entry,remaining:100/entry,initialStop:p.stop,tp1:entry+p.side*Math.abs(entry-p.stop),partialDone:false,partialGross:0,partialFee:0,fee:100*fee,fund:0};add({type:'ENTRY',t,side:p.side,entry,signal:p.signal});}order=null;}else if(targetTouched)order=null;}}
  if(pos){const p=pos;if(cfg.timeFirst&&t>=p.entryTime+48*H)close(t,o,'TIME');else if(p.side===1?l<=p.stop:h>=p.stop)close(t,p.side===1?Math.min(o,p.stop):Math.max(o,p.stop),'STOP');else if(p.entryTime!==t){if(partial>0&&!p.partialDone&&(p.side===1?h>=p.tp1:l<=p.tp1)){const xp=p.tp1*(1-slip*p.side),q=p.qty*partial;p.partialDone=true;p.partialExit=t;p.partialPrice=xp;p.remaining-=q;p.partialGross=p.side*q*(xp-p.entry);p.partialFee=fee*q*xp;if(moveBE)p.stop=p.entry;add({type:'TP1',t,side:p.side,price:xp});}if(p.side===1?h>=p.target:l<=p.target){if(p.partialExit===t&&moveBE&&(p.side===1?l<=p.stop:h>=p.stop))close(t,p.stop,'BE_STOP_SAME_BAR');else close(t,p.side===1?Math.max(o,p.target):Math.min(o,p.target),'TARGET');}else if(p.partialExit===t&&moveBE&&(p.side===1?l<=p.stop:h>=p.stop))close(t,p.stop,'BE_STOP_SAME_BAR');else if(t>=p.entryTime+48*H)close(t,o,'TIME');}}
  const marked=eq+(pos?pos.side*pos.remaining*(c-pos.entry)+pos.fund-pos.fee-fee*pos.remaining*c+(pos.partialGross||0)-(pos.partialFee||0):0);peak=Math.max(peak,marked);maxDD=Math.max(maxDD,peak-marked);
 }
}
for(let i=0;i<bars.length;i++){const b=bars[i],prev=bars[i-1],tc=b.t+period;if(b.t>=E)break;
 execute(b.rows);
 // All signal decisions below occur only once the 2h/4h candle closes.
 const oldATR=atr;const volume=b.rows.reduce((sum,r)=>sum+(Number.isFinite(r[5])?r[5]:0),0),avgVolume=volumes.length===20?volumes.reduce((a,b)=>a+b,0)/20:NaN;volumes.push(volume);if(volumes.length>20)volumes.shift();
 const struct=structure?.step(b,tc,oldKnownH,oldKnownL);if(struct&&tc>B&&tc<E)add(struct);
 if(sessions){sessionLevels=sessions.levels(b.t);sessions.advance(b.rows,tc);}
 if(higher)ht=higher.step(tc,b);
 if(comparison){const side=smtDirection(bars,i,comparison,period);if(side){smt={side,t:tc,i};if(tc>B&&tc<E)add({type:'SMT',t:tc,side,level:side===1?b.l:b.h});}}
 const tr=Math.max(b.h-b.l,prev?Math.abs(b.h-prev.c):0,prev?Math.abs(b.l-prev.c):0);atr=i===0?tr:atr+(tr-atr)/Math.min(14,i+1);
 while(day+1<days.length&&days[day+1].t+24*H<=tc){day++;if(day>=1){if(days[day].c>days[day-1].h)bias=1;else if(days[day].c<days[day-1].l)bias=-1;}}
 if(day!==lastDay){lastDay=day;prevDay=day>=0?days[day]:null;}
 // pivots appear at confirmation time, not at the original candle.
 if(i>=2){const p=bars[i-1];if(p.h>bars[i-2].h&&p.h>b.h)intrH={price:p.h,id:`ih:${p.t}`,i:i-1};if(p.l<bars[i-2].l&&p.l<b.l)intrL={price:p.l,id:`il:${p.t}`,i:i-1};}
 if(i>=2*pivot){const j=i-pivot,p=bars[j],w=bars.slice(j-pivot,j+pivot+1);if(w.every((x,k)=>k===pivot||p.h>x.h))ph.push({price:p.h,id:`h:${p.t}`,i:j});if(w.every((x,k)=>k===pivot||p.l<x.l))pl.push({price:p.l,id:`l:${p.t}`,i:j});}
 if(structure){const h=ph.at(-1),l=pl.at(-1);if(h&&(!oldKnownH||h.i>oldKnownH.i))oldKnownH=h;if(l&&(!oldKnownL||l.i>oldKnownL.i))oldKnownL=l;}
 ph=ph.filter(x=>i-x.i<=120&&!used.has(x.id));pl=pl.filter(x=>i-x.i<=120&&!used.has(x.id));
 const high=[...ph],low=[...pl];
 // Relative equal highs/lows are inferred price pools, not actual liquidation orders.
 for(const [xs,arr,prefix] of [[ph,high,'eqh'],[pl,low,'eql']]){
  if(enhanced.clusters){const pools=clusterPools(xs,oldATR*.15,prefix),member=new Set(pools.flatMap(z=>z.memberIds));for(let k=arr.length-1;k>=0;k--)if(member.has(arr[k].id))arr.splice(k,1);arr.push(...pools);}
  else{const a=xs.at(-2),z=xs.at(-1);if(a&&z&&Math.abs(a.price-z.price)<=oldATR*.15)arr.push({price:prefix==='eqh'?Math.max(a.price,z.price):Math.min(a.price,z.price),id:`${prefix}:${a.id}:${z.id}`,i:z.i});}
 }
 for(const z of sessionLevels){high.push({price:z.hi,id:'sh:'+z.name+':'+z.key,kind:z.name,i:-1});low.push({price:z.lo,id:'sl:'+z.name+':'+z.key,kind:z.name,i:-1});}
 if(enhanced.htfRange&&ht){for(const [kind,z] of [['HTF1',ht.first],['ÖNCEKİ AY',ht.month]])if(z&&z.end<=b.t){high.push({price:z.h,id:kind+'h:'+z.t,kind,i:-1});low.push({price:z.l,id:kind+'l:'+z.t,kind,i:-1});}}
 // Prior completed week, no partial week or current-day high used as an old target.
 const weekStart=Math.floor((tc+3*24*H)/(7*24*H))*7*24*H-3*24*H;if(weekStart!==lastWeek){lastWeek=weekStart;const week=days.filter(d=>d.t>=weekStart-7*24*H&&d.t<weekStart&&d.t+24*H<=tc);weekLevels=week.length===7?[Math.max(...week.map(d=>d.h)),Math.min(...week.map(d=>d.l))]:null;}if(weekLevels){high.push({price:weekLevels[0],id:`wh:${weekStart}`,i:-1});low.push({price:weekLevels[1],id:`wl:${weekStart}`,i:-1});}
 // Imbalance arrays: record formation at third candle close, and only flip after a later close.
 if(i>=2){const a=bars[i-2],mid=bars[i-1];let f=null;if(b.l>a.h&&mid.c>mid.o)f={side:1,lo:a.h,hi:b.l};else if(b.h<a.l&&mid.c<mid.o)f={side:-1,lo:b.h,hi:a.l};if(f){f={...f,time:tc,kind:'FVG',active:true};for(const old of imbalances.filter(x=>x.active&&x.side!==f.side)){let lo=Math.max(old.lo,f.lo),hi=Math.min(old.hi,f.hi);if(hi>lo)balanceRanges.push({time:tc,lo,hi,kind:'BPR',active:true});}if(enhanced.quality){f.fill=0;const prev=imbalances.at(-1);if(prev&&prev.active&&prev.side===f.side&&prev.time===tc-period&&Math.max(prev.lo,f.lo)<=Math.min(prev.hi,f.hi)){f.combinedLow=Math.min(prev.combinedLow??prev.lo,f.lo);f.combinedHigh=Math.max(prev.combinedHigh??prev.hi,f.hi);}}
 imbalances.push(f);}}
 for(const z of imbalances){if(enhanced.quality&&z.active&&z.time<tc){const depth=z.side===1?(z.hi-b.l)/(z.hi-z.lo):(b.h-z.lo)/(z.hi-z.lo);z.fill=Math.max(z.fill||0,Math.max(0,Math.min(1,depth)));if(depth>=0&&z.firstTouch==null)z.firstTouch=tc;}if(z.active&&z.time<tc&&(z.side===1?b.c<z.lo:b.c>z.hi)){z.active=false;z.invalidated=tc;pdZones.push({...z,side:-z.side,time:tc,active:true,kind:'IFVG'});}}
 for(const z of pdZones){if(z.active&&z.time<tc&&(z.side===1?b.c<z.lo:b.c>z.hi)){z.active=false;z.invalidated=tc;if(z.kind==='OB')brokenZones.push({...z,side:-z.side,time:tc,active:true,kind:'BREAKER'});}}
 for(const z of brokenZones){if(z.active&&z.time<tc&&(z.side===1?b.c<z.lo:b.c>z.hi)){z.active=false;z.invalidated=tc;}}
 for(const z of balanceRanges){if(z.active&&z.time<tc&&(b.c<z.lo||b.c>z.hi)){z.active=false;z.invalidated=tc;}}
 imbalances=imbalances.slice(-200);pdZones=pdZones.slice(-100);brokenZones=brokenZones.slice(-100);balanceRanges=balanceRanges.slice(-100);if(prevDay){high.push({price:prevDay.h,id:`dh:${prevDay.t}`,i:-1});low.push({price:prevDay.l,id:`dl:${prevDay.t}`,i:-1});}
 const highs=high.filter(x=>!used.has(x.id)&&b.h>x.price),lows=low.filter(x=>!used.has(x.id)&&b.l<x.price);const swH=highs.filter(x=>b.c<x.price),swL=lows.filter(x=>b.c>x.price);
 // Mark any traded-through pool consumed only after its current-bar sweep is evaluated.
 for(const p of [...highs,...lows]){used.add(p.id);for(const id of p.memberIds||[])used.add(id);}
 if(i<30||tc<=B||tc>=E)continue;
 if(context){if(i-context.i>6||(context.side===1?b.l<context.extreme:b.h>context.extreme))context=null;}
 if(order&&(gate&&order.side!==bias))order=null;
 if(inSession(tc-1)&&!pos&&!order&&swL.length&&!swH.length&&(!gate||bias===1)&&intrH&&intrH.i<i-1){context={side:1,i,extreme:b.l,level:intrH.price,sweep:Math.min(...swL.map(x=>x.price)),...(enhanced.clusters||enhanced.sessions?{sources:swL.filter(x=>x.kind).map(x=>({kind:x.kind,count:x.count||1,price:x.price}))}:{}),mss:false,mssIndex:null,...(enhanced.htfCisd?{cisdLevel:cisdLevel(bars,i,1),cisd:false}:{})};add({type:'SSL_SWEEP',t:tc,price:context.sweep});}
 else if(inSession(tc-1)&&!pos&&!order&&swH.length&&!swL.length&&(!gate||bias===-1)&&intrL&&intrL.i<i-1){context={side:-1,i,extreme:b.h,level:intrL.price,sweep:Math.max(...swH.map(x=>x.price)),...(enhanced.clusters||enhanced.sessions?{sources:swH.filter(x=>x.kind).map(x=>({kind:x.kind,count:x.count||1,price:x.price}))}:{}),mss:false,mssIndex:null,...(enhanced.htfCisd?{cisdLevel:cisdLevel(bars,i,-1),cisd:false}:{})};add({type:'BSL_SWEEP',t:tc,price:context.sweep});}
 if(context&&!pos&&!order){if(!inSession(tc-1)){context=null;continue;}const q=context,s=q.side;
 if(enhanced.htfCisd&&!q.cisd&&i>q.i&&Number.isFinite(q.cisdLevel)&&s*(b.c-q.cisdLevel)>0){q.cisd=true;add({type:'CISD',t:tc,side:s,level:q.cisdLevel});}
 if(gate&&s!==bias){context=null;continue;}if(i>q.i&&!q.mss&&s*(b.c-q.level)>0&&s*(b.c-b.o)>=.8*oldATR){q.mss=true;q.mssIndex=i;add({type:'MSS',t:tc,side:s,level:q.level});}
  if(q.mss&&i>=2&&i-q.mssIndex<=2&&i-2>=q.i){const a=bars[i-2],mid=bars[i-1],gap=s===1?b.l-a.h:a.l-b.h;if(gap>0.05*oldATR&&s*(mid.c-mid.o)>0){const gapLow=s===1?a.h:b.h,gapHigh=s===1?b.l:a.l;let lo=gapLow,hi=gapHigh,zoneKind='FVG';
    if(enhanced.htfCisd&&!q.cisd){context=null;continue;}
    if(enhanced.htfFractal&&(!ht?.model||ht.model.side!==s)){context=null;continue;}
    if(enhanced.htfDual&&(!ht?.first||!ht?.second||s*(ht.first.c-ht.first.o)<=0||s*(ht.second.c-ht.second.o)<=0)){context=null;continue;}
    if(enhanced.htfSmt&&(!comparison.has(b.t)||!smt||smt.side!==s||smt.i<q.i-2||i-smt.i>6)){context=null;continue;}
    const structural=structure?.last;
    if(structure&&(!structural||structural.side!==s||structural.t<bars[q.i].t||structural.t>tc)){context=null;continue;}
    const quality=enhanced.quality?formationQuality(gap,oldATR,Math.abs(bars[q.mssIndex].c-bars[q.mssIndex].o),volume,avgVolume):null;
    if(quality&&quality.score<2){context=null;continue;}
    // ICT order block: consecutive opposing candles before the displacement, with the gap as evidence.
    let zEnd=q.mssIndex-1,zStart=zEnd;while(zStart>q.i&&s*(bars[zStart-1].c-bars[zStart-1].o)<0)zStart--;
    let ob=null;if(zEnd>=q.i&&s*(bars[zEnd].c-bars[zEnd].o)<0){const z=bars.slice(zStart,zEnd+1);ob={side:s,lo:Math.min(...z.map(x=>x.l)),hi:Math.max(...z.map(x=>x.h)),time:tc,kind:'OB',active:true};if(quality){const zvol=z.reduce((sum,k)=>sum+k.rows.reduce((v,r)=>v+(Number.isFinite(r[5])?r[5]:0),0),0);ob.volumeRatio=Number.isFinite(avgVolume)&&avgVolume>0?zvol/(z.length*avgVolume):null;}pdZones.push(ob);}
    if(model==='ob'){if(!ob||(quality&&(ob.volumeRatio===null||ob.volumeRatio<.8))){context=null;continue;}lo=ob.lo;hi=ob.hi;zoneKind='OB';}
    else if(model==='breaker'){const br=[...brokenZones].reverse().find(z=>z.active&&z.side===s&&z.time<=tc&&z.hi>=q.extreme&&z.lo<=Math.max(b.h,q.level)&&z.hi>=Math.min(b.l,q.level));if(!br){context=null;continue;}lo=br.lo;hi=br.hi;zoneKind='BREAKER';}
    else if(model==='ote'){const extreme=s===1?Math.max(...bars.slice(q.i,i+1).map(x=>x.h)):Math.min(...bars.slice(q.i,i+1).map(x=>x.l));const span=Math.abs(extreme-q.extreme);lo=s===1?extreme-.79*span:extreme+.62*span;hi=s===1?extreme-.62*span:extreme+.79*span;zoneKind='OTE';if(hi<gapLow||lo>gapHigh){context=null;continue;}lo=Math.max(lo,gapLow);hi=Math.min(hi,gapHigh);}
    const limit=entryMode==='mid'?(lo+hi)/2:s===1?hi:lo,stop=q.extreme-s*.1*oldATR,risk=s*(limit-stop);
    if(enhanced.htfRange&&(!ht?.first||s*(limit-(ht.first.h+ht.first.l)/2)>0)){context=null;continue;}
    const all=s===1?high:low;const remaining=all.filter(x=>!used.has(x.id)&&s*(x.price-limit)>=rrMin*risk).sort((x,y)=>s*(x.price-y.price));const target=targetMode==='fixed'?limit+s*rrMin*risk:remaining[0]?.price;if(risk>0&&stop>0&&target>0&&risk/limit<=riskMax&&Number.isFinite(target)&&s*(target-limit)>=rrMin*risk-1e-8){order={side:s,signal:tc,limit,stop,target,expiry:model==='silver'?Math.min(tc+6*period,windowEnd(tc)):tc+6*period,gapLow:lo,gapHigh:hi,zoneKind,sweep:q.sweep,mss:q.level,model,...(higher?{htf1:ht.firstHours+'h',htf2:ht.secondLabel,htfFractal:ht.model?.stage??null,htfOpen:ht.first?.o??null,htfMid:ht.first?(ht.first.h+ht.first.l)/2:null}:{}),...(enhanced.htfCisd?{cisdLevel:q.cisdLevel}:{}),...(comparison?{smtAt:smt.t}:{}),...(quality?{quality:quality.score,relativeVolume:quality.relativeVolume,...(ob?{obVolumeRatio:ob.volumeRatio}:{})}:{}),...(structure?{structure:structural.type,structureScore:structural.type==='CHOCH'?2:1}:{}),...(q.sources?{sweepSources:q.sources}:{})};add({type:'FVG_ORDER',t:tc,...order});}context=null;}}
 }
}
// A trailing incomplete signal candle cannot create signals. Its already closed,
 // contiguous base candles can execute orders and positions created earlier.
 const last=bars.at(-1),next=last?last.t+period:NaN;
 if(last&&next<E){
  const tail=raw.filter(r=>r[0]>=next&&r[0]<next+period&&r[0]+unit<=E);
  if(tail.length>0&&tail.length<n&&tail.every((r,i)=>r[0]===next+i*unit))execute(tail);
 }
return {ledger,events,pending:order,open:pos,maxDD,net:eq,bias,zones:[...imbalances,...pdZones,...brokenZones,...balanceRanges].filter(z=>z.active).slice(-30),liquidity:{high:ph,low:pl}};}
return {run,aggregate,clusterPools,structureTracker,sessionTracker,formationQuality,calendarBars,htfContext,cisdLevel,smtDirection};
});

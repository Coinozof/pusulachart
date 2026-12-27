(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./sniper-model.js'):root.PusulaSniper,typeof module==='object'&&module.exports?require('./star-model.js'):root.PusulaSTAR,typeof module==='object'&&module.exports?require('./session-ifvg.js'):root.PusulaSessionIFVG,typeof module==='object'&&module.exports?require('./bakome-model.js'):root.PusulaBakome,typeof module==='object'&&module.exports?require('./darula-model.js'):root.PusulaDarula,typeof module==='object'&&module.exports?require('./phase-context.js'):root.PusulaPhaseContext,typeof module==='object'&&module.exports?require('./fib-evidence.js'):root.PusulaFibEvidence,typeof module==='object'&&module.exports?require('./myict-context.js'):root.PusulaMyICT,typeof module==='object'&&module.exports?require('./brooks-context.js'):root.PusulaBrooks,typeof module==='object'&&module.exports?require('./rejection-context.js'):root.PusulaRejection);if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaICT=api;})(typeof globalThis!=='undefined'?globalThis:this,function(sniper,star,ifvg,bakome,darula,phase,fib,myict,brooks,rejection){
'use strict';
// Research-only, independent ICT 2022 adaptation. Times are opening ms UTC; input 1h closed bars.
const H=3600000;
function aggregate(raw,n,unit=H){let out=[],a=null; for(const r of raw){const width=n*unit,offset=width===7*24*H?3*24*H:0,t=Math.floor((r[0]+offset)/width)*width-offset;if(!a||a.t!==t){if(a&&a.rows.length===n&&a.rows[0][0]===a.t&&a.rows.at(-1)[0]===a.t+(n-1)*unit)out.push(a);a={t,o:r[1],h:r[2],l:r[3],c:r[4],rows:[r]};}else{a.h=Math.max(a.h,r[2]);a.l=Math.min(a.l,r[3]);a.c=r[4];a.rows.push(r);}} if(a&&a.rows.length===n&&a.rows[0][0]===a.t&&a.rows.at(-1)[0]===a.t+(n-1)*unit)out.push(a);return out;}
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
// Independent implementations of the documented MQ5 research concepts.
// No broker-local timestamps, MQL5 runtime, or synthetic opening gaps.
function displacementRule(b,previousBodies){
 if(previousBodies.length<20)return false;const average=previousBodies.slice(-20).reduce((x,y)=>x+y,0)/20,body=Math.abs(b.c-b.o),range=b.h-b.l;
 return average>0&&range>0&&body>=1.5*average&&body/range>=.6;
}
function lifecycle(z,b,at,period){
 if(!z.active||at<=z.confirmedAt)return;
 if(at-z.confirmedAt>200*period){z.active=false;z.reason='EXPIRED';z.updatedAt=at;return;}
 const overlap=b.h>=z.lo&&b.l<=z.hi,broken=z.side===1?b.c<z.lo:b.c>z.hi,mid=(z.lo+z.hi)/2;
 const midTouched=z.side===1?b.l<=mid&&b.h>=z.lo:b.h>=mid&&b.l<=z.hi;
 const proposed=broken?'BROKEN':midTouched?'MITIGATED':overlap?'TESTED':'FRESH';
 const rank={FRESH:0,TESTED:1,MITIGATED:2,BROKEN:3};
 if(rank[proposed]>rank[z.state]){z.state=proposed;z.updatedAt=at;if(broken){z.active=false;z.reason='CLOSE_THROUGH';}}
}
function zoneBook(period){
 let records=[],ids=new Set();
 function add(kind,side,lo,hi,at,sourceTime=at,related=[]){
  if(!(hi>lo)||!Number.isFinite(lo)||!Number.isFinite(hi))return null;
  const id=[kind,side,at,lo,hi,...related].join(':');if(ids.has(id))return null;ids.add(id);
  const z={id,kind,side,lo,hi,time:at,sourceTime,confirmedAt:at,updatedAt:at,state:'FRESH',active:true,relatedIds:related,reason:''};records.push(z);return z;
 }
 function step(b,at){
  for(const z of records.slice()){const prev=z.state;lifecycle(z,b,at,period);if(z.kind==='FVG'&&prev!=='BROKEN'&&z.state==='BROKEN')add('IFVG',-z.side,z.lo,z.hi,at,z.sourceTime,[z.id]);}
  // Retain recent inactive records, never let output limits rewrite event IDs.
  records=records.filter(z=>at-z.confirmedAt<=400*period);ids=new Set(records.map(z=>z.id));
 }
 function fvg(side,lo,hi,at,sourceTime){const z=add('FVG',side,lo,hi,at,sourceTime);if(!z)return;
  for(const old of records.slice())if(old.kind==='FVG'&&old.id!==z.id&&old.side!==side&&at-old.confirmedAt<=50*period){const l=Math.max(old.lo,lo),h=Math.min(old.hi,hi);if(h>l)add('BPR',side,l,h,at,sourceTime,[old.id,z.id]);}
 }
 return {step,fvg,add,select(kind,side,lower,upper){return [...records].reverse().find(z=>z.active&&z.kind===kind&&z.side===side&&z.state!=='MITIGATED'&&z.hi>=lower&&z.lo<=upper)||null;},get records(){return records;}};
}
function po3Tracker(unit,period){
 const D=24*H;let d=null,range=null,state=null,expected=8*H/unit;
 return {step(b,at,strong){
  const day=Math.floor(b.t/D)*D;let changed=null;
  if(d!==day){d=day;range={hi:-Infinity,lo:Infinity,count:0,last:null,valid:true};state=null;}
  for(const r of b.rows){if(r[0]>=day&&r[0]+unit<=day+8*H){range.valid=range.valid&&(range.last===null?r[0]===day:r[0]===range.last+unit);range.last=r[0];range.count++;range.hi=Math.max(range.hi,r[2]);range.lo=Math.min(range.lo,r[3]);}}
  if(!state&&range.valid&&range.count===expected&&at>=day+8*H){state={stage:'ACCUMULATION',side:0,t:day+8*H,hi:range.hi,lo:range.lo,day};changed={...state};}
  if(state&&b.t>=day+8*H){
   const inside=b.c>state.lo&&b.c<state.hi,sweepLo=b.l<state.lo,sweepHi=b.h>state.hi;
   if(state.stage==='ACCUMULATION'){
    if(sweepLo&&sweepHi){state={...state,stage:'INVALIDATED',t:at,reason:'DOUBLE_SWEEP'};changed={...state};}
    else if(inside&&sweepLo!==sweepHi){state={...state,stage:'MANIPULATION',side:sweepLo?1:-1,t:at};changed={...state};}
   }else if(state.stage==='MANIPULATION'&&at>state.t){const side=state.side;if((side===1?b.c<state.lo:b.c>state.hi)||sweepLo&&sweepHi){state={...state,stage:'INVALIDATED',t:at,reason:'RANGE_FAILURE'};changed={...state};}
    else if(at-state.t>20*period){state={...state,stage:'EXPIRED',t:at};changed={...state};}
    else if(strong&&side*(b.c-b.o)>0&&(side===1?b.c>state.hi:b.c<state.lo)){state={...state,stage:'DISTRIBUTION',t:at};changed={...state};}}
  }
  return changed;
 },get state(){return state;}};
}
function openingGapTracker(unit){
 const D=24*H;let prev=null,records=[];
 return {advance(rows){
  for(const r of rows){const t=r[0],at=t+unit;
   for(const z of records)if(z.active){if(at-z.confirmedAt>7*D){z.active=false;z.reason='EXPIRED';z.updatedAt=at;}else{
    const fill=z.side===1?r[3]<=z.lo:r[2]>=z.hi,touch=z.side===1?r[3]<=z.hi:r[2]>=z.lo;
    if(fill){z.active=false;z.state='FILLED';z.updatedAt=at;z.reason='FILLED';}else if(touch&&z.state==='FRESH'){z.state='TESTED';z.updatedAt=at;}
   }}
   if(prev&&prev[0]+unit===t&&t%D===0&&Math.abs(r[1]-prev[4])/prev[4]>=.0001){
    const side=r[1]>prev[4]?1:-1,lo=Math.min(r[1],prev[4]),hi=Math.max(r[1],prev[4]),filled=side===1?r[3]<=lo:r[2]>=hi;
    for(const kind of ['DAILY_GAP',...(new Date(t).getUTCDay()===1?['WEEKLY_GAP']:[])])records.push({id:kind+':'+t,kind,side,lo,hi,time:at,sourceTime:t,confirmedAt:at,updatedAt:at,state:filled?'FILLED':'TESTED',active:!filled,reason:filled?'FILLED':'',relatedIds:[]});
   }
   prev=r;
  }records=records.slice(-100);
 },get records(){return records;}};
}
function swingSmtTracker(){
 let olderH=null,olderL=null;
 return {step(bars,i,peer,pivot,period){
  if(i<2*pivot||pivot<1)return null;const j=i-pivot,z=bars[j],w=bars.slice(j-pivot,j+pivot+1);
  const top=w.every((b,k)=>k===pivot||z.h>b.h),bottom=w.every((b,k)=>k===pivot||z.l<b.l);
  if(!top&&!bottom)return null;const a=peer.get(z.t-period),b=peer.get(z.t),c=peer.get(z.t+period);
  if(!a||!b||!c){if(top)olderH=null;if(bottom)olderL=null;return null;}
  let high=false,low=false;if(top){const q=Math.max(a.h,b.h,c.h);high=!!olderH&&z.h>olderH.price&&q<=olderH.peer;olderH={price:z.h,peer:q};}
  if(bottom){const q=Math.min(a.l,b.l,c.l);low=!!olderL&&z.l<olderL.price&&q>=olderL.peer;olderL={price:z.l,peer:q};}
  return high===low?null:{side:low?1:-1,t:bars[i].t+period,i,level:low?z.l:z.h,sourceTime:z.t};
 }};
}
// Knowledge-library-inspired crypto adaptations, using only closed and contiguous candles.
function adr5Exhaustion(days,j){
 if(j<5)return null;const a=days.slice(j-5,j+1);
 if(a.some((z,i)=>i&&z.t!==a[i-1].t+24*H))return null;
 const avg=a.slice(0,5).reduce((v,z)=>v+z.h-z.l,0)/5;
 return avg>0?(a[5].h-a[5].l)/avg:null;
}
function anchoredIpda(days,j){
 if(j<0)return [];
 const dt=new Date(days[j].t),anchor=Date.UTC(dt.getUTCFullYear(),dt.getUTCMonth()-1,1),D=24*H;
 const before=days.slice(0,j+1).filter(z=>z.t<anchor),after=days.slice(0,j+1).filter(z=>z.t>=anchor),out=[];
 if(!before.length||before.at(-1).t+D!==anchor)return out;
 for(const n of [20,40,60]){
  const w=before.slice(-n);
  if(w.length!==n||w.some((z,i)=>i&&z.t!==w[i-1].t+D))continue;
  for(const side of [1,-1]){
   const field=side===1?'h':'l',ext=w.reduce((a,b)=>side*(b[field]-a[field])>=0?b:a);
   if(after.some(z=>side*(z[field]-ext[field])>0))continue;
   out.push({price:ext[field],id:'ipda:'+side+':'+ext.t,kind:'IPDA'+n,i:-1,side});
  }
 }
 return [...new Map(out.map(z=>[z.id,z])).values()];
}
// Independently implemented, optional XAUUSD-inspired research features; normalized units.
function nestedFvg(rows,side,lo,hi,signal,notBefore,unit){
 for(let j=rows.length-1;j>=2;j--){const a=rows[j-2],m=rows[j-1],b=rows[j],at=b[0]+unit;if(at>signal||a[0]<notBefore||m[0]!==a[0]+unit||b[0]!==m[0]+unit)continue;const l=side===1?a[2]:b[2],h=side===1?b[3]:a[3];if(!(h>l&&l>=lo&&h<=hi))continue;if(rows.slice(j+1).some(r=>r[0]+unit<=signal&&(side===1?r[3]<=l:r[2]>=h)))continue;return {lo:l,hi:h,at};}return null;
}
function adxSeries(bars,n=14){let tr=0,p=0,m=0,adx=null,dxs=[],out=Array(bars.length).fill(null);for(let i=1;i<bars.length;i++){const a=bars[i-1],b=bars[i],u=b.h-a.h,v=a.l-b.l,t=Math.max(b.h-b.l,Math.abs(b.h-a.c),Math.abs(b.l-a.c)),pp=u>v&&u>0?u:0,mm=v>u&&v>0?v:0;if(i<=n){tr+=t;p+=pp;m+=mm;}else{tr=tr-tr/n+t;p=p-p/n+pp;m=m-m/n+mm;}if(i<n)continue;const dx=p+m>0?100*Math.abs(p-m)/(p+m):0;if(adx===null){dxs.push(dx);if(dxs.length===n)adx=dxs.reduce((x,y)=>x+y,0)/n;}else adx=(adx*(n-1)+dx)/n;out[i]=adx;}return out;}
function atrEntryAllowed(entry,stop,close,atr){return atr>0&&Math.abs(entry-stop)/atr>=.35&&Math.abs(entry-stop)/atr<=2.5&&Math.abs(close-entry)/atr<=2.25;}
function spreadAllowed(observations,at,atr,maxAge=60000){if(!(atr>0)||!Number.isFinite(at))return false;let q=null;for(let i=(observations||[]).length-1;i>=0;i--){const z=observations[i];if(z&&Number.isFinite(z.availableAt)&&z.availableAt<=at){q=z;break;}}return !!(q&&at-q.availableAt<=maxAge&&q.bid>0&&q.ask>=q.bid&&Number.isFinite(q.ask)&&q.ask-q.bid<=.25*atr);}
// Called only after the existing stop was tested; raised stop takes effect on the next complete base candle.
function stagedActions(p,b){const side=p.side,r=Math.abs(p.entry-p.initialStop),{o,h,l}=b,hit=x=>side===1?h>=x:l<=x,ref=x=>side===1?Math.max(o,x):Math.min(o,x),done=p.stageCount||0,actions=[];if(!(r>0))return {actions,stop:p.stop};let stop=p.stop;const lock=p.entry+side*.3*r;if(hit(p.entry+side*1.2*r))stop=side===1?Math.max(stop,lock):Math.min(stop,lock);for(const [i,m,fraction]of [[1,1.5,.5],[2,1.6,.25]]){const level=p.entry+side*m*r;if(done<i&&side*(p.target-level)>=0&&hit(level))actions.push({stage:i,ref:ref(level),fraction});}return {actions,stop};}
function run(raw,funding,cfg={}){const unit=cfg.baseMs??H,n=cfg.barsPerSignal??cfg.hours??2,period=n*unit,B=cfg.start??Date.parse('2025-07-01'),E=cfg.end??Date.parse('2026-12-01'),fee=cfg.fee??.0005,slip=cfg.slip??.0002,gate=cfg.gate??true,rrMin=cfg.rrMin??2, targetMode=cfg.target??'liquidity',model=cfg.model??'2022',pivot=cfg.smc?.mqPivot5?5:(cfg.pivot??3),entryMode=cfg.entry??'edge',riskMax=cfg.maxStopPct??.10,partial=Math.max(0,Math.min(.9,cfg.partial??0)),moveBE=cfg.moveBE??true;const bars=aggregate(raw,n,unit),days=aggregate(raw,24*H/unit,unit);let day=-1,bias=0,ph=[],pl=[],pdZones=[],brokenZones=[],imbalances=[],balanceRanges=[],intrH=null,intrL=null,context=null,order=null,pos=null,atr=0,eq=0,peak=0,maxDD=0,ledger=[],events=[],lastDay=-1,prevDay=null,lastWeek=NaN,weekLevels=null,used=new Set();
const add=(e)=>events.push(e);
const inactive=cfg.inactiveWindows||[],recovery=cfg.recoveryQuotes||[],appliedRecovery=new Set();
function recover(at0,at1){for(const q of recovery){if(appliedRecovery.has(q.at)||q.at<at0||q.at>=at1)continue;appliedRecovery.add(q.at);order=null;if(!pos||!(q.bid>0&&q.ask>=q.bid))continue;const p=pos,px=p.side===1?q.bid:q.ask;if(p.side*(px-p.stop)<=0||p.side*(px-p.target)>=0){const why=p.side*(px-p.stop)<=0?'GAP_STOP':'GAP_TARGET';p.recoveryAt=q.at;p.recoveryPrice=px;close(q.at,px,why);}}}

const enhanced=cfg.smc||{},darCtx=(enhanced.darTrend||enhanced.darPressure)&&darula?darula.contexts(raw,unit):null,bakBias=enhanced.bakEma&&bakome?bakome.emaContext(raw,unit):null,sessionInversions=enhanced.sessionIFVG&&ifvg?ifvg.run(raw.filter(r=>r[0]+unit<=E),unit):[],ynAdx=enhanced.ynAdx?adxSeries(bars):null,structure=enhanced.structure?structureTracker():null,sessions=enhanced.sessions?sessionTracker(unit):null;
const myPeriod=period<=H?4*H:period<=2*H?12*H:24*H,myTracker=enhanced.myC2&&myict?myict.tracker(raw,unit,myPeriod):null;let myState=null;
let sessionLevels=[],oldKnownH=null,oldKnownL=null,volumes=[];
const higher=enhanced.htfFractal||enhanced.htfDual||enhanced.htfRange?htfContext(raw,unit,period):null;
const comparison=enhanced.htfSmt||enhanced.mqSwingSmt?new Map(aggregate(cfg.comparisonRows||[],n,unit).map(z=>[z.t,z])):null;
if((enhanced.htfSmt||enhanced.mqSwingSmt)&&!comparison.size)throw Error('SMT için kapanmış karşılaştırma paritesi verisi gerekli');
let ht=null,smt=null,swingSmt=null;const swingComparator=enhanced.mqSwingSmt?swingSmtTracker():null;
const zoneEntry=['IFVG','BPR'].includes(enhanced.mqZone)?enhanced.mqZone:null;
const book=enhanced.mqLifecycle||zoneEntry?zoneBook(period):null;
const po3=enhanced.mqPo3?po3Tracker(unit,period):null,gaps=enhanced.mqGaps?openingGapTracker(unit):null;
const needBodies=enhanced.mqDisplacement||enhanced.mqStrictMss||po3;
let bodies=[],trendHigh=[],trendLow=[],recentPo=null;
let ipda=[],adrRatio=null,weekOpen=null,weekOpenStart=null;

 const ny=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 function session(t){const parts=ny.formatToParts(new Date(t));const h=Number(parts.find(p=>p.type==='hour').value);const m=Number(parts.find(p=>p.type==='minute').value);return [3,10,14].includes(h)?(h*60+m):null;}
 const inSession=t=>model!=='silver'||session(t)!==null;
 const windowEnd=t=>{const m=session(t);return m===null?t:t+(60-(m%60))*60000;};const close=(t,px,why)=>{const p=pos,ep=px*(1-slip*p.side),gross=(p.partialGross||0)+p.side*p.remaining*(ep-p.entry),cost=p.fee+(p.partialFee||0)+fee*p.remaining*ep,net=gross+p.fund-cost;ledger.push({...p,exit:t,exitPrice:ep,gross,commission:cost,net,reason:why});eq+=net;pos=null;};
function execute(rows){
 // execute existing orders only on subsequently opened hourly bars; conservative stop-first.
 for(const [t,o,h,l,c] of rows){if(t<B||t>=E)continue;
  if(pos&&pos.entryTime<t){const rq=recovery.find(q=>Math.floor(q.at/(cfg.executionMs||unit))*(cfg.executionMs||unit)===t&&q.funding?.length);const fm=rq?rq.funding.reduce((a,f)=>a+f.fundingRate*f.markPrice,0):(funding[t]||0)*o;pos.fund-=pos.side*fm*pos.remaining;}
  const execUnit=cfg.executionMs||unit;
  recover(t,t+execUnit);
  if(inactive.some(w=>t>=w.from&&t<w.to)){order=null;continue;}
  if(order&&!pos&&t>= (order.executableFrom??-Infinity)){const p=order;if(t>=p.expiry||!inSession(t)){order=null;}else if(p.side===1?o<=p.stop||o>=p.target:o>=p.stop||o<=p.target){order=null;}else{const touched=p.side===1?l<=p.limit:h>=p.limit;const targetTouched=p.side===1?h>=p.target:l<=p.target;if(touched){const entry=(p.side===1?Math.min(o,p.limit):Math.max(o,p.limit))*(1+slip*p.side);if(p.side*(entry-p.stop)>0&&p.side*(p.target-entry)>0){pos={...p,entryTime:t,entry,qty:100/entry,remaining:100/entry,initialStop:p.stop,tp1:entry+p.side*Math.abs(entry-p.stop)*(p.ynStage?1.5:1),partialDone:false,partialGross:0,partialFee:0,fee:100*fee,fund:0};add({type:'ENTRY',t,side:p.side,entry,signal:p.signal});}order=null;}else if(targetTouched)order=null;}}
  if(pos){const p=pos;if(cfg.timeFirst&&t>=p.entryTime+48*H)close(t,o,'TIME');else if(p.side===1?l<=p.stop:h>=p.stop)close(t,p.side===1?Math.min(o,p.stop):Math.max(o,p.stop),'STOP');else if(p.entryTime!==t&&p.ynStage){const z=stagedActions(p,{o,h,l});for(const a of z.actions){const xp=a.ref*(1-slip*p.side),q=Math.min(p.remaining,p.qty*a.fraction),gross=p.side*q*(xp-p.entry),cost=fee*q*xp;p.remaining-=q;p.partialGross+=gross;p.partialFee+=cost;p.stageCount=a.stage;if(!p.partialDone){p.partialDone=true;p.partialExit=t;p.partialPrice=xp;}(p.stageFills??=[]).push({t,price:xp,fraction:q/p.qty,stage:a.stage});add({type:'TP1',t,side:p.side,price:xp,stage:a.stage});}p.stop=z.stop;if(p.side===1?h>=p.target:l<=p.target)close(t,p.side===1?Math.max(o,p.target):Math.min(o,p.target),'TARGET');else if(t>=p.entryTime+48*H)close(t,o,'TIME');}else if(p.entryTime!==t){if(partial>0&&!p.partialDone&&(p.side===1?h>=p.tp1:l<=p.tp1)){const xp=p.tp1*(1-slip*p.side),q=p.qty*partial;p.partialDone=true;p.partialExit=t;p.partialPrice=xp;p.remaining-=q;p.partialGross=p.side*q*(xp-p.entry);p.partialFee=fee*q*xp;if(moveBE)p.stop=p.entry;add({type:'TP1',t,side:p.side,price:xp});}if(p.side===1?h>=p.target:l<=p.target){if(p.partialExit===t&&moveBE&&(p.side===1?l<=p.stop:h>=p.stop))close(t,p.stop,'BE_STOP_SAME_BAR');else close(t,p.side===1?Math.max(o,p.target):Math.min(o,p.target),'TARGET');}else if(p.partialExit===t&&moveBE&&(p.side===1?l<=p.stop:h>=p.stop))close(t,p.stop,'BE_STOP_SAME_BAR');else if(t>=p.entryTime+48*H)close(t,o,'TIME');}}
  const marked=eq+(pos?pos.side*pos.remaining*(c-pos.entry)+pos.fund-pos.fee-fee*pos.remaining*c+(pos.partialGross||0)-(pos.partialFee||0):0);peak=Math.max(peak,marked);maxDD=Math.max(maxDD,peak-marked);
 }
}
let executionCursor=0;const observedTape=cfg.executionRows;
function executeUntil(end){while(executionCursor<observedTape.length&&observedTape[executionCursor][0]+cfg.executionMs<=end){const r=observedTape[executionCursor++];if(r[0]>=B)execute([r]);}}
for(let i=0;i<bars.length;i++){const b=bars[i],prev=bars[i-1],tc=b.t+period;if(b.t>=E)break;
 if(observedTape)executeUntil(tc);else execute(b.rows);
 if(myTracker)for(const r of b.rows)myState=myTracker.step(r);
 // All signal decisions below occur only once the 2h/4h candle closes.
 const oldATR=atr;const volume=b.rows.reduce((sum,r)=>sum+(Number.isFinite(r[5])?r[5]:0),0),avgVolume=volumes.length===20?volumes.reduce((a,b)=>a+b,0)/20:NaN;volumes.push(volume);if(volumes.length>20)volumes.shift();
 const strong=needBodies?displacementRule(b,bodies):false;if(needBodies){bodies.push(Math.abs(b.c-b.o));if(bodies.length>20)bodies.shift();}
 if(book)book.step(b,tc);if(gaps)gaps.advance(b.rows);
 if(po3){const x=po3.step(b,tc,strong);if(x){recentPo=x;if(tc>B&&tc<E)add({type:'PO3_'+x.stage,t:tc,side:x.side,level:x.side===-1?x.hi:x.lo});}}
 const struct=structure?.step(b,tc,oldKnownH,oldKnownL);if(struct&&tc>B&&tc<E)add(struct);
 if(sessions){sessionLevels=sessions.levels(b.t);sessions.advance(b.rows,tc);}
 if(higher)ht=higher.step(tc,b);
 if(enhanced.klWeek){const D=24*H,w=Math.floor((b.t+3*D)/(7*D))*7*D-3*D;if(w!==weekOpenStart){weekOpenStart=w;weekOpen=b.t===w?b.o:null;}}
 if(enhanced.htfSmt){const side=smtDirection(bars,i,comparison,period);if(side){smt={side,t:tc,i};if(tc>B&&tc<E)add({type:'SMT',t:tc,side,level:side===1?b.l:b.h});}}
 if(swingComparator){const e=swingComparator.step(bars,i,comparison,pivot,period);if(e){swingSmt=e;if(tc>B&&tc<E)add({type:'SMT_SWING',...e});}}
 const priorTrend=trendHigh.length===2&&trendLow.length===2?Math.sign(trendHigh[1].price-trendHigh[0].price)===Math.sign(trendLow[1].price-trendLow[0].price)?Math.sign(trendHigh[1].price-trendHigh[0].price):0:0;
 const tr=Math.max(b.h-b.l,prev?Math.abs(b.h-prev.c):0,prev?Math.abs(b.l-prev.c):0);atr=i===0?tr:atr+(tr-atr)/Math.min(14,i+1);
 while(day+1<days.length&&days[day+1].t+24*H<=tc){day++;if(day>=1){if(days[day].c>days[day-1].h)bias=1;else if(days[day].c<days[day-1].l)bias=-1;}}
 if(enhanced.myBias)bias=myict?.dayBias(days,day).side??0;
 if(day!==lastDay){lastDay=day;prevDay=day>=0?days[day]:null;if(enhanced.klAdr)adrRatio=adr5Exhaustion(days,day);if(enhanced.klIpda)ipda=anchoredIpda(days,day);}
 // pivots appear at confirmation time, not at the original candle.
 if(i>=2){const p=bars[i-1];if(p.h>bars[i-2].h&&p.h>b.h)intrH={price:p.h,id:`ih:${p.t}`,i:i-1};if(p.l<bars[i-2].l&&p.l<b.l)intrL={price:p.l,id:`il:${p.t}`,i:i-1};}
 if(i>=2*pivot){const j=i-pivot,p=bars[j],w=bars.slice(j-pivot,j+pivot+1);if(w.every((x,k)=>k===pivot||p.h>x.h))ph.push({price:p.h,id:`h:${p.t}`,i:j});if(w.every((x,k)=>k===pivot||p.l<x.l))pl.push({price:p.l,id:`l:${p.t}`,i:j});}
 if(enhanced.mqStrictMss){const h=ph.at(-1),l=pl.at(-1);if(h&&(!trendHigh.length||h.i>trendHigh.at(-1).i))trendHigh.push(h);if(l&&(!trendLow.length||l.i>trendLow.at(-1).i))trendLow.push(l);trendHigh=trendHigh.slice(-2);trendLow=trendLow.slice(-2);}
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
 if(i>=2){const a=bars[i-2],mid=bars[i-1];let f=null;if(b.l>a.h&&mid.c>mid.o)f={side:1,lo:a.h,hi:b.l};else if(b.h<a.l&&mid.c<mid.o)f={side:-1,lo:b.h,hi:a.l};if(f){if(book)book.fvg(f.side,f.lo,f.hi,tc,a.t);f={...f,time:tc,kind:'FVG',active:true};for(const old of imbalances.filter(x=>x.active&&x.side!==f.side)){let lo=Math.max(old.lo,f.lo),hi=Math.min(old.hi,f.hi);if(hi>lo)balanceRanges.push({time:tc,lo,hi,kind:'BPR',active:true});}if(enhanced.quality){f.fill=0;const prev=imbalances.at(-1);if(prev&&prev.active&&prev.side===f.side&&prev.time===tc-period&&Math.max(prev.lo,f.lo)<=Math.min(prev.hi,f.hi)){f.combinedLow=Math.min(prev.combinedLow??prev.lo,f.lo);f.combinedHigh=Math.max(prev.combinedHigh??prev.hi,f.hi);}}
 imbalances.push(f);}}
 for(const z of imbalances){if(enhanced.quality&&z.active&&z.time<tc){const depth=z.side===1?(z.hi-b.l)/(z.hi-z.lo):(b.h-z.lo)/(z.hi-z.lo);z.fill=Math.max(z.fill||0,Math.max(0,Math.min(1,depth)));if(depth>=0&&z.firstTouch==null)z.firstTouch=tc;}if(z.active&&z.time<tc&&(z.side===1?b.c<z.lo:b.c>z.hi)){z.active=false;z.invalidated=tc;pdZones.push({...z,side:-z.side,time:tc,active:true,kind:'IFVG'});}}
 for(const z of pdZones){if(z.active&&z.time<tc&&(z.side===1?b.c<z.lo:b.c>z.hi)){z.active=false;z.invalidated=tc;if(z.kind==='OB')brokenZones.push({...z,side:-z.side,time:tc,active:true,kind:'BREAKER'});}}
 for(const z of brokenZones){if(z.active&&z.time<tc&&(z.side===1?b.c<z.lo:b.c>z.hi)){z.active=false;z.invalidated=tc;}}
 for(const z of balanceRanges){if(z.active&&z.time<tc&&(b.c<z.lo||b.c>z.hi)){z.active=false;z.invalidated=tc;}}
 imbalances=imbalances.slice(-200);pdZones=pdZones.slice(-100);brokenZones=brokenZones.slice(-100);balanceRanges=balanceRanges.slice(-100);if(prevDay){high.push({price:prevDay.h,id:`dh:${prevDay.t}`,i:-1});low.push({price:prevDay.l,id:`dl:${prevDay.t}`,i:-1});}
 if(enhanced.klIpda)for(const z of ipda)(z.side===1?high:low).push(z);
 const highs=high.filter(x=>!used.has(x.id)&&b.h>x.price),lows=low.filter(x=>!used.has(x.id)&&b.l<x.price);const swH=highs.filter(x=>b.c<x.price),swL=lows.filter(x=>b.c>x.price);
 // Mark any traded-through pool consumed only after its current-bar sweep is evaluated.
 for(const p of [...highs,...lows]){used.add(p.id);for(const id of p.memberIds||[])used.add(id);}
 if(i<30||tc<=B||(cfg.includeLatestSignal?tc>E:tc>=E))continue;
 if(context){if(i-context.i>6||(context.side===1?b.l<context.extreme:b.h>context.extreme))context=null;}
 if(order&&(gate&&order.side!==bias))order=null;
 if(inSession(tc-1)&&!pos&&!order&&swL.length&&!swH.length&&(!gate||bias===1)&&intrH&&intrH.i<i-1){context={side:1,i,extreme:b.l,level:intrH.price,sweep:Math.min(...swL.map(x=>x.price)),...(enhanced.clusters||enhanced.sessions?{sources:swL.filter(x=>x.kind).map(x=>({kind:x.kind,count:x.count||1,price:x.price}))}:{}),mss:false,mssIndex:null,...(enhanced.htfCisd?{cisdLevel:cisdLevel(bars,i,1),cisd:false}:{})};add({type:'SSL_SWEEP',t:tc,price:context.sweep});}
 else if(inSession(tc-1)&&!pos&&!order&&swH.length&&!swL.length&&(!gate||bias===-1)&&intrL&&intrL.i<i-1){context={side:-1,i,extreme:b.h,level:intrL.price,sweep:Math.max(...swH.map(x=>x.price)),...(enhanced.clusters||enhanced.sessions?{sources:swH.filter(x=>x.kind).map(x=>({kind:x.kind,count:x.count||1,price:x.price}))}:{}),mss:false,mssIndex:null,...(enhanced.htfCisd?{cisdLevel:cisdLevel(bars,i,-1),cisd:false}:{})};add({type:'BSL_SWEEP',t:tc,price:context.sweep});}
 if(context&&!pos&&!order){if(!inSession(tc-1)){context=null;continue;}const q=context,s=q.side;
 if(enhanced.htfCisd&&!q.cisd&&i>q.i&&Number.isFinite(q.cisdLevel)&&s*(b.c-q.cisdLevel)>0){q.cisd=true;add({type:'CISD',t:tc,side:s,level:q.cisdLevel});}
 if(gate&&s!==bias){context=null;continue;}const oppositeTrend=priorTrend===-s;
 if(i>q.i&&!q.mss&&s*(b.c-q.level)>0&&s*(b.c-b.o)>=.8*oldATR&&(!enhanced.mqDisplacement||strong)&&(!enhanced.mqStrictMss||strong&&oppositeTrend)){q.mss=true;q.mssIndex=i;add({type:'MSS',t:tc,side:s,level:q.level});}
  if(q.mss&&i>=2&&i-q.mssIndex<=2&&i-2>=q.i){const a=bars[i-2],mid=bars[i-1],gap=s===1?b.l-a.h:a.l-b.h;if(gap>0.05*oldATR&&s*(mid.c-mid.o)>0){const gapLow=s===1?a.h:b.h,gapHigh=s===1?b.l:a.l;let lo=gapLow,hi=gapHigh,zoneKind='FVG';
    if(po3&&(!po3.state||po3.state.stage!=='DISTRIBUTION'||po3.state.side!==s||po3.state.t<bars[q.i].t||tc-po3.state.t>6*period)){context=null;continue;}
    if(enhanced.htfCisd&&!q.cisd){context=null;continue;}
    if(enhanced.htfFractal&&(!ht?.model||ht.model.side!==s)){context=null;continue;}
    if(enhanced.htfDual&&(!ht?.first||!ht?.second||s*(ht.first.c-ht.first.o)<=0||s*(ht.second.c-ht.second.o)<=0)){context=null;continue;}
    if(enhanced.htfSmt&&(!comparison.has(b.t)||!smt||smt.side!==s||smt.i<q.i-2||i-smt.i>6)){context=null;continue;}
    if(enhanced.mqSwingSmt&&(!comparison.has(b.t)||!swingSmt||swingSmt.side!==s||swingSmt.i<q.i-2||i-swingSmt.i>6)){context=null;continue;}
    const structural=structure?.last;
    if(structure&&(!structural||structural.side!==s||structural.t<bars[q.i].t||structural.t>tc)){context=null;continue;}
    const quality=enhanced.quality?formationQuality(gap,oldATR,Math.abs(bars[q.mssIndex].c-bars[q.mssIndex].o),volume,avgVolume):null;
    if(quality&&quality.score<2){context=null;continue;}
    // ICT order block: consecutive opposing candles before the displacement, with the gap as evidence.
    let zEnd=q.mssIndex-1,zStart=zEnd;while(zStart>q.i&&s*(bars[zStart-1].c-bars[zStart-1].o)<0)zStart--;
    let ob=null;if(zEnd>=q.i&&s*(bars[zEnd].c-bars[zEnd].o)<0){const z=bars.slice(zStart,zEnd+1);ob={side:s,lo:Math.min(...z.map(x=>x.l)),hi:Math.max(...z.map(x=>x.h)),time:tc,kind:'OB',active:true};if(quality){const zvol=z.reduce((sum,k)=>sum+k.rows.reduce((v,r)=>v+(Number.isFinite(r[5])?r[5]:0),0),0);ob.volumeRatio=Number.isFinite(avgVolume)&&avgVolume>0?zvol/(z.length*avgVolume):null;}pdZones.push(ob);if(book)book.add('OB',s,ob.lo,ob.hi,tc,z[0].t);}
    if(enhanced.myBias&&myict?.dayBias(days,day).side!==s||enhanced.myC2&&(!myState||myState.side!==s)){context=null;continue;}const reject=enhanced.opkRejection?rejection?.rejection(bars[q.i],s,oldATR):null;if(enhanced.opkRejection&&!reject?.qualified||enhanced.brooksChase&&!brooks?.antiChase(bars[q.mssIndex],oldATR,s)){context=null;continue;}const fibStat=enhanced.fibEvidence?fib?.sweepEvidence(days,day,s):null;if(enhanced.fibEvidence&&!fib?.evidenceAllows(fibStat)){context=null;continue;}if(enhanced.phaseWindow&&!phase?.signalWindow(tc)){context=null;continue;}const darQ=darCtx?.at(tc);if(enhanced.darTrend&&!darula?.trendAllowed(darQ,s)||enhanced.darPressure&&!darula?.pressureAllowed(darQ)){context=null;continue;}if(enhanced.bakEma&&(!bakBias||bakBias(tc,b.c)!==s)){context=null;continue;}if(enhanced.bakFvgMin&&!(oldATR>0&&gap>=.5*oldATR)){context=null;continue;}const sessionFlip=enhanced.sessionIFVG&&ifvg?ifvg.recent(sessionInversions,tc,s,Math.max(6*H,period)):null;if(enhanced.sessionIFVG&&!sessionFlip){context=null;continue;}const starProfile=(enhanced.starScenario||enhanced.starRiskGuard)&&star?star.classify(bars,i):null;if(enhanced.starScenario&&!star?.permits(starProfile,s)||enhanced.starRiskGuard&&!star?.riskGuard(starProfile,s)){context=null;continue;}let snQuality=null;if(enhanced.snPerfect){if(!ob||!sniper){context=null;continue;}snQuality=sniper.scorePerfectOb(bars,{side:s,obStart:zStart,obEnd:zEnd,bosIndex:q.mssIndex,decisionIndex:i,bosLevel:q.level,zoneLo:ob.lo,zoneHi:ob.hi,atr:oldATR});if(!snQuality?.hard||snQuality.score<5){context=null;continue;}}
    if(model==='ob'){if(!ob||(quality&&(ob.volumeRatio===null||ob.volumeRatio<.8))){context=null;continue;}lo=ob.lo;hi=ob.hi;zoneKind='OB';}
    else if(model==='breaker'){const br=[...brokenZones].reverse().find(z=>z.active&&z.side===s&&z.time<=tc&&z.hi>=q.extreme&&z.lo<=Math.max(b.h,q.level)&&z.hi>=Math.min(b.l,q.level));if(!br){context=null;continue;}lo=br.lo;hi=br.hi;zoneKind='BREAKER';}
    else if(model==='ote'){const extreme=s===1?Math.max(...bars.slice(q.i,i+1).map(x=>x.h)):Math.min(...bars.slice(q.i,i+1).map(x=>x.l));const span=Math.abs(extreme-q.extreme);lo=s===1?extreme-.79*span:extreme+.62*span;hi=s===1?extreme-.62*span:extreme+.79*span;zoneKind='OTE';if(hi<gapLow||lo>gapHigh){context=null;continue;}lo=Math.max(lo,gapLow);hi=Math.min(hi,gapHigh);}
    let selectedDerived=null;
    if(zoneEntry){selectedDerived=book.select(zoneEntry,s,Math.min(lo,q.extreme),Math.max(hi,q.level));if(!selectedDerived){context=null;continue;}lo=selectedDerived.lo;hi=selectedDerived.hi;zoneKind=zoneEntry;}
    let refinement=null;if(enhanced.ynNested){if(n<=1){context=null;continue;}const lower=bars.slice(Math.max(q.i,i-3),i+1).flatMap(z=>z.rows);refinement=nestedFvg(lower,s,lo,hi,tc,bars[q.i].t,unit);if(!refinement){context=null;continue;}lo=refinement.lo;hi=refinement.hi;}
    const phaseZone=enhanced.phaseOte?phase?.anchoredOTE(s,q.extreme,q.level):null;if(enhanced.phaseOte){const x=phase?.overlap(phaseZone,{lo,hi});if(!x){context=null;continue;}lo=x.lo;hi=x.hi;}const phaseProfile=enhanced.phaseProfile?phase?.profile(bars,q.i,unit):null;if(enhanced.phaseProfile&&!phase?.hasConfluence(phaseProfile,{lo,hi},oldATR)){context=null;continue;}
    const limit=entryMode==='mid'?(lo+hi)/2:s===1?hi:lo,stop=q.extreme-s*.1*oldATR,risk=s*(limit-stop);
    if(enhanced.ynAtr&&!atrEntryAllowed(limit,stop,b.c,oldATR)){context=null;continue;}
    if(enhanced.ynSpread&&cfg.spreadObservationGate&&!cfg.observedGrid?.accepted?.[String(tc)]&&!spreadAllowed(cfg.spreadObservations,tc,oldATR)){context=null;continue;}
    if(enhanced.htfRange&&(!ht?.first||s*(limit-(ht.first.h+ht.first.l)/2)>0)){context=null;continue;}
    const all=s===1?high:low;const remaining=all.filter(x=>!used.has(x.id)&&s*(x.price-limit)>=rrMin*risk).sort((x,y)=>s*(x.price-y.price));const target=targetMode==='fixed'?limit+s*rrMin*risk:remaining[0]?.price;
    if(enhanced.klAdr&&(adrRatio===null||adrRatio>2)){context=null;continue;}
    if(enhanced.klWeek&&(!Number.isFinite(weekOpen)||s*(limit-weekOpen)<=0)){context=null;continue;}
    const fibNet=enhanced.fibNetRR?fib?.netRR(limit,stop,target,s,fee,slip):null;if(enhanced.fibNetRR&&!(Number.isFinite(fibNet)&&fibNet>=rrMin)){context=null;continue;}if(risk>0&&stop>0&&target>0&&risk/limit<=riskMax&&Number.isFinite(target)&&s*(target-limit)>=rrMin*risk-1e-8){order={side:s,signal:tc,limit,stop,target,expiry:model==='silver'?Math.min(tc+6*period,windowEnd(tc)):tc+6*period,gapLow:lo,gapHigh:hi,zoneKind,sweep:q.sweep,mss:q.level,model,...(reject?{opkRejection:reject}:{}),...(enhanced.brooksChase?{brooksChase:true}:{}),...(enhanced.myBias?{myBiasCase:myict?.dayBias(days,day).case}:{}),...(myState?{myC2:myState}:{}),...(fibStat?{fibEvidence:fibStat}:{}),...(fibNet!==null?{fibNetRR:fibNet}:{}),...(phaseZone?{phaseOte:phaseZone}:{}),...(phaseProfile?{phaseProfile}:{}),...(sessionFlip?{sessionIFVGAt:sessionFlip.at}:{}),...(starProfile?{starScenario:starProfile.kind,starConfidence:starProfile.score}:{}),...(snQuality?{snScore:snQuality.score,snChecks:snQuality.checks,snFib:snQuality.fib}:{}),...(enhanced.ynStage?{ynStage:true}:{}),...(enhanced.ynAdx?{ynAdx:ynAdx[i],ynAdxPenalty:ynAdx[i]==null||ynAdx[i]<20?10:0}:{}),...((enhanced.ynAtr||enhanced.ynSpread)?{ynAtr:oldATR}:{}),...(enhanced.ynSpread?{ynSpread:true}:{}),...(refinement?{ynNestedAt:refinement.at}:{}),...(enhanced.klAdr?{adrRatio}:{}),...(enhanced.klWeek?{weekOpen}:{}),...(enhanced.klIpda?{ipdaTarget:targetMode==='liquidity'&&remaining[0]?.kind?.startsWith('IPDA')?remaining[0].kind:null}:{}),...(selectedDerived?{zoneId:selectedDerived.id,zoneState:selectedDerived.state,relatedZoneIds:selectedDerived.relatedIds}:{}),...(po3?{po3Stage:po3.state.stage,po3At:po3.state.t}:{}),...(enhanced.mqDisplacement||enhanced.mqStrictMss?{strongDisplacement:true}:{}),...(higher?{htf1:ht.firstHours+'h',htf2:ht.secondLabel,htfFractal:ht.model?.stage??null,htfOpen:ht.first?.o??null,htfMid:ht.first?(ht.first.h+ht.first.l)/2:null}:{}),...(enhanced.htfCisd?{cisdLevel:q.cisdLevel}:{}),...(enhanced.htfSmt?{smtAt:smt.t}:{}),...(enhanced.mqSwingSmt?{swingSmtAt:swingSmt.t}:{}),...(quality?{quality:quality.score,relativeVolume:quality.relativeVolume,...(ob?{obVolumeRatio:ob.volumeRatio}:{})}:{}),...(structure?{structure:structural.type,structureScore:structural.type==='CHOCH'?2:1}:{}),...(q.sources?{sweepSources:q.sources}:{})};if(cfg.observedGrid){const obs=cfg.observedGrid,stamp=obs.accepted?.[String(tc)];if(stamp&&typeof stamp==='object'){if(![stamp.from,stamp.side,stamp.limit,stamp.stop,stamp.target].every(Number.isFinite)||stamp.side!==order.side||stamp.limit!==order.limit||stamp.stop!==order.stop||stamp.target!==order.target)throw Error('Kaydedilmiş ICT kurulum fiyatları değişti; eski kayıt korundu.');order.executableFrom=stamp.from;}else if(Number.isFinite(stamp)){order.executableFrom=stamp;}else if(tc===obs.captureAt){order.executableFrom=obs.captureAt+obs.executionMs;}else order=null;}if(order)add({type:'FVG_ORDER',t:tc,...order});}context=null;}}
 }
}
// A trailing incomplete signal candle cannot create signals. Its already closed,
 // contiguous base candles can execute orders and positions created earlier.
 const last=bars.at(-1),next=last?last.t+period:NaN;
 if(observedTape)executeUntil(E);else if(last&&next<E){
  const tail=raw.filter(r=>r[0]>=next&&r[0]<next+period&&r[0]+unit<=E);
  if(tail.length>0&&tail.length<n&&tail.every((r,i)=>r[0]===next+i*unit))execute(tail);
 }
if(pos&&pos.entryTime<E){const rq=recovery.find(q=>q.at>=E&&q.at<E+(cfg.executionMs||unit)&&q.funding?.length);if(rq)pos.fund-=pos.side*pos.remaining*rq.funding.reduce((a,f)=>a+f.fundingRate*f.markPrice,0);}
recover(E,E+(cfg.executionMs||unit));
return {ledger,events,pending:order,open:pos,maxDD,net:eq,bias,zones:(book?[...book.records,...brokenZones]:[...imbalances,...pdZones,...brokenZones,...balanceRanges]).concat(gaps?gaps.records:[]).filter(z=>z.active).slice(-30),...(book||gaps?{zoneRecords:[...(book?.records||[]),...(gaps?.records||[])].slice(-200)}:{}),liquidity:{high:ph,low:pl}};}
return {run,aggregate,nestedFvg,adxSeries,atrEntryAllowed,spreadAllowed,stagedActions,clusterPools,structureTracker,sessionTracker,formationQuality,calendarBars,htfContext,cisdLevel,smtDirection,displacementRule,zoneBook,lifecycle,po3Tracker,openingGapTracker,swingSmtTracker,adr5Exhaustion,anchoredIpda};
});

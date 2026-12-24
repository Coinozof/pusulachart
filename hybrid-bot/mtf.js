'use strict';const {runAlfaAnalysis,calcAtrSeries,detectCandlePatternsAt}=require('./alfa-candidates');
const H=3600000;const CFG={mode:'SIGNAL_ONLY',swingLen:7,minConfidence:55,minRR:2,rsiPeriod:34,rsiOb:80,rsiOs:20,slAtrBuffer:.1,eqTolAtr:.15,initialEquity:1000,riskPct:1,maxLeverage:2,commissionPct:.05,tp1CloseRatio:90,moveToBeOnTp1:true,strictHtfAlignment:false,maxDailyDdPct:5};
const MAP={2:{main:2*H,htf:8*H,ltf:H},4:{main:4*H,htf:24*H,ltf:H},6:{main:6*H,htf:24*H,ltf:H}};
function canonical(raw){const dup=new Set(),m=new Map();for(const r of raw){const [t,o,h,l,c,v]=r.map(Number);if(![t,o,h,l,c,v].every(Number.isFinite)||t%H||o<=0||c<=0||l<=0||h<Math.max(o,c)||l>Math.min(o,c))continue;if(m.has(t)){dup.add(t);m.delete(t);}else if(!dup.has(t))m.set(t,{t,o,h,l,c,v});}return [...m.values()].sort((a,b)=>a.t-b.t);}
function aggregate(bars,ms){if(ms%H)throw new Error('whole hours only');const groups=new Map();for(const b of bars){const k=Math.floor(b.t/ms)*ms;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(b);}const out=[];for(const [t,a] of groups){if(a.length!==ms/H||a.some((x,i)=>x.t!==t+i*H))continue;out.push({t,o:a[0].o,h:Math.max(...a.map(x=>x.h)),l:Math.min(...a.map(x=>x.l)),c:a.at(-1).c,v:a.reduce((s,x)=>s+x.v,0)});}return out;}
// Confirm pivot exactly when right-hand swing candles have CLOSED. A broken level is consumed.
function trendSeries(bars,len,ms){let trend='RANGE',hi=null,lo=null;const out=[];for(let i=0;i<bars.length;i++){const c=bars[i],p=i-len;let event=null;if(i&&c.t!==bars[i-1].t+ms){trend='RANGE';hi=null;lo=null;}
 if(p>=len&&bars[i].t-bars[p-len].t===2*len*ms){const ph=bars[p].h,pl=bars[p].l;let isH=true,isL=true;for(let k=p-len;k<=p+len;k++){if(bars[k].h>ph)isH=false;if(bars[k].l<pl)isL=false;}if(isH)hi=ph;if(isL)lo=pl;}
 if(hi!==null&&c.c>hi){event=trend==='DOWN'?'BULL_CHOCH':'BULL_BOS';trend='UP';hi=null;}else if(lo!==null&&c.c<lo){event=trend==='UP'?'BEAR_CHOCH':'BEAR_BOS';trend='DOWN';lo=null;}
 out.push({at:c.t+ms,trend,event});}return out;}
function periods(t){const d=new Date(t),day=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()),week=day-((d.getUTCDay()+6)%7)*24*H;return {h4_open:Math.floor(t/(4*H))*4*H,daily_open:day,weekly_open:week,monthly_open:Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)};}
function binary(arr,t){let a=0,b=arr.length;while(a<b){const m=(a+b)>>1;if(arr[m].at<=t)a=m+1;else b=m;}return a?a-1:-1;}
function contextFactory(hours,htfBars,htfMs,sw){const trend=trendSeries(htfBars,Math.max(2,Math.min(6,sw)),htfMs);const by=new Map(hours.map(b=>[b.t,b]));const cache=new Map();return t=>{if(cache.has(t))return cache.get(t);const i=binary(trend,t);const last=by.get(t-H);let opens=null;if(last){const k=periods(t-1),v={};for(const [f,ts]of Object.entries(k))v[f]=by.get(ts)?.o??null;const valid=Number.isFinite(v.daily_open)&&Number.isFinite(v.weekly_open);v.bias=!valid?'NEUTRAL':last.c>=v.daily_open&&last.c>=v.weekly_open?'BULLISH':last.c<v.daily_open&&last.c<v.weekly_open?'BEARISH':last.c>=v.daily_open?'BULLISH':'BEARISH';v.score=Object.values(k).reduce((a,ts)=>{const z=by.get(ts);return z?a+(last.c>=z.o?1:-1):a},0);opens=v;}const trendAt=i<0?null:trend[i].at;const v={htfTrend:i<0||t-trendAt>=htfMs?'RANGE':trend[i].trend,openLevels:opens,htfClosedAt:trendAt};cache.set(t,v);return v;};}
function candidatesFor(hours,symbol,mainHours,cfg={},opts={}){const spec=MAP[mainHours];if(!spec)throw Error('unsupported frame');const main=aggregate(hours,spec.main),htf=aggregate(hours,spec.htf),params={...CFG,...cfg};const contextAt=contextFactory(hours,htf,spec.htf,params.swingLen);const z=runAlfaAnalysis(main,symbol,`${mainHours}h`,params,{...opts,mainMs:spec.main,contextAt});const atr=calcAtrSeries(hours);const lower=trendSeries(hours,3,H);const byAt=new Map(hours.map((b,i)=>[b.t+H,i]));const ready=[];let invalid=0,noConfirm=0;
 for(const signal of z.positions){const decisionAt=signal.entryTs;const direction=signal.direction;const sign=direction==='LONG'?1:-1;const startIdx=byAt.get(decisionAt);if(startIdx===undefined){invalid++;continue;}let at=null,reason='ANA';
  if(!opts.requireLtf)at=decisionAt;
  else for(let j=startIdx;j<hours.length&&hours[j].t+H<=decisionAt+spec.main;j++){
   const c=hours[j];if(j>startIdx&&(hours[j-1].t+H!==c.t)){break;}
   // Pending setup is invalidated if initial stop or TP1 is touched before any subsequent entry. Current main close already fixed setup.
   if(j>startIdx&&(sign===1?c.l<=signal.initSl||c.h>=signal.tp1:c.h>=signal.initSl||c.l<=signal.tp1)){invalid++;break;}
   const pat=detectCandlePatternsAt(hours,j,atr[j]||Math.max(c.h-c.l,1e-9)).find(x=>x.startsWith(sign===1?'BULL_':'BEAR_'));
   const e=lower[j].event;if(pat||(e&&e.startsWith(sign===1?'BULL_':'BEAR_'))){at=c.t+H;reason=pat||e;break;}
  }
  if(at===null){noConfirm++;continue;}
  ready.push({id:`${symbol}:${mainHours}h:${direction}:${decisionAt}`,symbol,side:sign,signalAt:decisionAt,entryAt:at,entryReference:signal.entry,stop:signal.initSl,tp1:signal.tp1,tp2:signal.tp2,confidence:signal.confidence,reasons:[...signal.reasons,reason],htfAt:contextAt(decisionAt).htfClosedAt,htfTrend:contextAt(decisionAt).htfTrend});
 }
 return {ready,rawCount:z.positions.length,invalid,noConfirm,mainCount:main.length,htfCount:htf.length};}
module.exports={H,CFG,MAP,canonical,aggregate,trendSeries,contextFactory,candidatesFor};

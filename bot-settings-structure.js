/* User-selected lower/higher-time target: only closed, confirmed structure
 * breaks. This never creates an entry. No future pivots or synthetic candles. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaBotSettingsStructure=api;})(globalThis,()=>{'use strict';
const M=60000,H=60*M,D=24*H,W=7*D,FRAMES=[['5m',5*M],['15m',15*M],['30m',30*M],['1h',H],['2h',2*H],['4h',4*H],['6h',6*H],['12h',12*H],['1d',D],['1w',W]];
const frameMs=f=>FRAMES.find(([x])=>x===f)?.[1];
function adjacent(frame,rule){const i=FRAMES.findIndex(([x])=>x===frame),j=i+(rule==='ltf'?-1:1);return i>=0&&j>=0&&j<FRAMES.length?FRAMES[j][0]:null;}
const boundary=(t,unit)=>{const shift=unit===W?3*D:0;return Math.floor((t+shift)/unit)*unit-shift;};
// Rows are exchange kline tuples, including exact close time if supplied.
function bars(raw,base,period){if(!Number.isFinite(period)||period<base||period%base)return [];const map=new Map(),bad=new Set();for(const r of raw||[]){const [t,o,h,l,c]=r.map(Number);if(![t,o,h,l,c].every(Number.isFinite)||t%base||l<=0||l>Math.min(o,c)||h<Math.max(o,c)||(r.length>6&&+r[6]!==t+base-1)){continue;}if(map.has(t)){bad.add(t);continue;}map.set(t,{t,o,h,l,c});}
 const out=[],groups=new Map();for(const x of map.values()){const a=boundary(x.t,period);if(!groups.has(a))groups.set(a,[]);groups.get(a).push(x);}
 for(const [at,list]of groups){list.sort((a,b)=>a.t-b.t);if(list.length!==period/base||list.some((x,i)=>x.t!==at+i*base||bad.has(x.t)))continue;out.push({t:at,at:at+period,o:list[0].o,h:Math.max(...list.map(x=>x.h)),l:Math.min(...list.map(x=>x.l)),c:list.at(-1).c});}return out.sort((a,b)=>a.at-b.at);}
function signals(bars,period,pivot=3){
 let lo=null,hi=null,run=[],last=null;const events=new Map(),levels=new Map();events.levels=levels;
 for(const b of bars){if(last!==null&&b.t!==last+period){run=[];lo=hi=null;}last=b.t;run.push(b);if(run.length>2*pivot+1)run.shift();
  // A pivot becomes available only at the close of its right-side confirmation bar.
  if(run.length===2*pivot+1){const c=run[pivot],others=run.filter((_,i)=>i!==pivot);if(others.every(o=>c.h>o.h))hi=c.h;if(others.every(o=>c.l<o.l))lo=c.l;}
  const brokenDown=Number.isFinite(lo)&&b.c<lo,brokenUp=Number.isFinite(hi)&&b.c>hi;
  if(brokenDown||brokenUp)events.set(b.at,{down:brokenDown,up:brokenUp,lo,hi,closedAt:b.at});
  // One event per genuine pivot break; future events need another confirmed pivot.
  if(brokenDown)lo=null;if(brokenUp)hi=null;levels.set(b.at,{lo,hi});
 }return events;
}
function create(rawBySymbol,seeds={},base){
 const cache=new Map();function get(symbol,frame){const key=symbol+'|'+frame;if(cache.has(key))return cache.get(key);const period=frameMs(frame);let raw=rawBySymbol[symbol]||[],unit=base;
 // Use authentic higher base candles for longer history if supplied; never
 // upsample or merge overlapping sources.
 if(period>=D&&Array.isArray(seeds[symbol]?.days)&&seeds[symbol].days.length){raw=seeds[symbol].days;unit=D;}
 else if(period>=H&&Array.isArray(seeds[symbol]?.hours)&&seeds[symbol].hours.length){raw=seeds[symbol].hours;unit=H;}
 else if(period>=2*H&&period%(2*H)===0&&Array.isArray(seeds[symbol]?.twoHours)&&seeds[symbol].twoHours.length){raw=seeds[symbol].twoHours;unit=2*H;}
 const out=signals(bars(raw,unit,period),period);cache.set(key,out);return out;}
 return {opposite(symbol,frame,rule,side,at){const f=adjacent(frame,rule);if(!f)return false;const x=get(symbol,f).get(at);return !!(side===1?x?.down:x?.up);},evidence(symbol,frame,rule,side,at){const f=adjacent(frame,rule);if(!f)return null;const z=get(symbol,f),close=boundary(at,frameMs(f)),l=z.levels.get(close),x=z.get(at);if(!l)return null;return {at,level:side===1?l.lo:l.hi,opposite:!!(side===1?x?.down:x?.up)};}};
}
return {adjacent,bars,signals,create};
});

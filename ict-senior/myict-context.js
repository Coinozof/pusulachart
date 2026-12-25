/* Independent closed-candle research of six-case higher-timeframe directional bias.
 * Concept reference dbruce1990/MyICTConcepts and TTrades Daily Bias; no source code copied. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaMyICT=api;})(globalThis,function(){'use strict';
const D=86400000;
function nextBias(a,b){if(!a||!b||![a.h,a.l,b.o,b.h,b.l,b.c].every(Number.isFinite)||a.h<=a.l||b.h<b.l)return {side:0,case:'MISSING'};
if(b.c>a.h)return {side:1,case:'CLOSE_ABOVE'};
if(b.c<a.l)return {side:-1,case:'CLOSE_BELOW'};
const hi=b.h>a.h,lo=b.l<a.l;if(hi&&lo)return {side:0,case:'OUTSIDE'};
if(hi)return {side:-1,case:'FAILED_HIGH'};
if(lo)return {side:1,case:'FAILED_LOW'};
return {side:Math.sign(b.c-b.o),case:'INSIDE'};}
function dayBias(days,j){if(j<1||j>=days.length||days[j].t!==days[j-1].t+D)return {side:0,case:'MISSING'};return nextBias(days[j-1],days[j]);}
function c2(a,b,period){if(!a||!b||b.t!==a.t+period||!Number.isFinite(b.c)||b.c<=a.l||b.c>=a.h)return null;const hi=b.h>a.h,lo=b.l<a.l;if(hi===lo)return null;return {side:lo?1:-1,target:lo?a.h:a.l,stop:lo?b.l:b.h,at:b.t+period,expires:b.t+3*period};}
function tracker(raw,unit,period){let cur=null,last=null,old=null,state=null;function close(){if(!cur||cur.count!==period/unit||cur.first!==cur.t||cur.last+unit!==cur.t+period||!cur.contiguous){old=null;state=null;return;}if(old){const n=c2(old,cur,period);if(n)state=n;}old=cur;}
return {step(r){const [t,o,h,l,c]=r;const valid=[t,o,h,l,c].every(Number.isFinite)&&l>0&&h>=Math.max(o,c,l)&&l<=Math.min(o,c);if(!valid||last!==null&&t!==last+unit){cur=old=state=null;if(!valid)return null;}last=t;const start=Math.floor(t/period)*period;if(!cur||cur.t!==start){cur={t:start,first:t,last:t,o,h,l,c,count:1,contiguous:true};}else{cur.contiguous=cur.contiguous&&cur.last+unit===t;cur.last=t;cur.h=Math.max(cur.h,h);cur.l=Math.min(cur.l,l);cur.c=c;cur.count++;}
if(state&&(t+unit>=state.expires||t>=state.at&&(state.side===1?(h>=state.target||l<state.stop):(l<=state.target||h>state.stop))))state=null;if(t+unit===start+period){close();cur=null;}
return state?{...state}:null;}};}
return {nextBias,dayBias,c2,tracker,D};});

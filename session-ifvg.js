/* Independent closed-bar implementation of the session raid -> iFVG idea.
 * Reference: Matswm86/tradingview-indicators (MIT). Latest eligible gap per direction.
 * NY starts 09:30 on <=30m, and 10:00 on hourly to avoid inferring the half-hour.
 */
(function(root,make){const api=make();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaSessionIFVG=api;})(globalThis,function(){'use strict';
const H=3600000,MIN=60000;
const fmt=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function minute(t){const p=fmt.formatToParts(new Date(t));return 60*Number(p.find(x=>x.type==='hour').value)+Number(p.find(x=>x.type==='minute').value);}
function run(raw,unit=H,{ttl=180*MIN,lookback=30,gapPct=.1,raidPct=.05}={}){
 const out=[];if(![5,15,30,60].includes(unit/MIN))return out;
 const spans=[[unit===H?600:570,960],[180,660],[1200,60]],sessions=spans.map(()=>({active:false,hi:null,lo:null,high:null,low:null}));let gapBull=null,gapBear=null,armL=null,armS=null,atr=0,prev=null,prev2=null,warm=0;
 for(let i=0;i<raw.length;i++){const [t,o,h,l,c]=raw[i].map(Number);if(![t,o,h,l,c].every(Number.isFinite)||!(h>=Math.max(o,c)&&l<=Math.min(o,c)&&l>0))throw Error('invalid candle');if(prev&&t!==prev.t+unit){sessions.forEach(z=>Object.assign(z,{active:false,hi:null,lo:null,high:null,low:null}));gapBull=gapBear=armL=armS=prev=prev2=null;atr=warm=0;}const m=minute(t),at=t+unit,tr=prev?Math.max(h-l,Math.abs(h-prev.c),Math.abs(l-prev.c)):h-l,old=atr;let raidL=false,raidS=false;
 for(let k=0;k<spans.length;k++){const [a,b]=spans[k],z=sessions[k],inside=a<b?m>=a&&m<b:m>=a||m<b;
 if(inside&&!z.active){z.hi=h;z.lo=l;z.active=true;z.complete=m===a;}
 else if(inside){z.hi=Math.max(z.hi,h);z.lo=Math.min(z.lo,l);}
 else if(z.active){if(z.complete){z.high=z.hi;z.low=z.lo;}z.active=false;}
 if(z.high!=null&&h>=z.high){if(warm>=14&&h>z.high+raidPct*old)raidS=true;z.high=null;}
 if(z.low!=null&&l<=z.low){if(warm>=14&&l<z.low-raidPct*old)raidL=true;z.low=null;}
 }
 if(raidL&&raidS){armL=armS=null;}else if(raidL)armL={i,t:at};else if(raidS)armS={i,t:at};
 if(armL&&at-armL.t>ttl)armL=null;if(armS&&at-armS.t>ttl)armS=null;
 let sig=0;
 if(gapBear&&c>gapBear.hi){if(armL&&armL.t<at&&gapBear.i>=armL.i-lookback&&m>=60&&m<900){sig=1;armL=null;}gapBear=null;}
 if(gapBull&&c<gapBull.lo){if(armS&&armS.t<at&&gapBull.i>=armS.i-lookback&&m>=60&&m<900){if(sig===0)sig=-1;else sig=0;armS=null;}gapBull=null;}
 if(sig)out.push({side:sig,at,i});
 if(warm>=14&&prev2){if(l>prev2.h&&l-prev2.h>=gapPct*old)gapBull={i,lo:prev2.h,hi:l};if(h<prev2.l&&prev2.l-h>=gapPct*old)gapBear={i,lo:h,hi:prev2.l};}
 atr=warm?atr+(tr-atr)/Math.min(14,warm+1):tr;warm++;prev2=prev;prev={t,h,l,c};
 }
 return out;
}
function recent(events,at,side,maxAge=6*H){let lo=0,hi=events.length;while(lo<hi){const m=(lo+hi)>>1;if(events[m].at<=at)lo=m+1;else hi=m;}const x=events[lo-1];return x&&x.side===side&&at-x.at<=maxAge?x:null;}
return {run,recent};
});

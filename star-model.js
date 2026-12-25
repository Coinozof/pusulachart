/* Independently implemented market scenarios inspired by STAR EA documentation.
 * PAPER ONLY. No neural network, Kelly sizing or source code transferred. */
(function(root,make){const api=make(typeof module==='object'&&module.exports?require('./sniper-model.js'):root.PusulaSniper);if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaSTAR=api;})(globalThis,function(exec){'use strict';
const H=3600000,M=900000,D=24*H;
const types=['BREAKOUT_LONG','BREAKOUT_SHORT','PULLBACK_LONG','PULLBACK_SHORT','FLAG_LONG','FLAG_SHORT','REVERSAL_LONG','REVERSAL_SHORT','FAKEOUT','RANGE_FADE','CHOPPY','COMPRESSION'];
function classify(bars,i){
 if(i<32||i>=bars.length)return null;
 const b=bars[i],pre=bars.slice(i-24,i),last=pre.at(-1),ctx=pre.slice(0,-2),tr=exec.priorAtr(bars,i,14);
 if(!(tr>0)||pre.some((x,j)=>j&&x.t-pre[j-1].t!==b.t-last.t))return null;
 const highs=x=>Math.max(...x.map(z=>z.h)),lows=x=>Math.min(...x.map(z=>z.l)),avg=x=>x.reduce((s,z)=>s+z.c,0)/x.length;
 const hi=highs(ctx),lo=lows(ctx),span=hi-lo,mid=(hi+lo)/2,fast=avg(pre.slice(-5)),slow=avg(pre),trend=Math.abs(fast-slow)>.45*tr?Math.sign(fast-slow):0;
 const denom=pre.slice(1).reduce((s,x,j)=>s+Math.abs(x.c-pre[j].c),0),eff=denom>0?Math.abs(last.c-pre[0].c)/denom:0;
 const ext=trend!==0&&trend*(last.c-slow)>2.5*tr,shortSwing=pre.slice(-5),imp=trend*(b.c-b.o);
 const breakUp=last.c>hi&&b.c>hi,breakDn=last.c<lo&&b.c<lo,swUp=b.l<lo&&b.c>lo,swDn=b.h>hi&&b.c<hi;
 const h5=highs(shortSwing),l5=lows(shortSwing),compact=h5-l5<1.6*tr;
 const ret=(side,kind,score,level)=>({kind,side,score,level,atr:tr,trend,exhausted:ext,efficiency:eff});
 const dir=(s,k)=>k+(s===1?'_LONG':'_SHORT');
 if(swUp&&swDn)return ret(0,'CHOPPY',0,mid);
 if(ext){
  if(trend===1&&b.c<l5&&b.c<b.o)return ret(-1,dir(-1,'REVERSAL'),85,l5);
  if(trend===-1&&b.c>h5&&b.c>b.o)return ret(1,dir(1,'REVERSAL'),85,h5);
  return ret(0,'CHOPPY',0,mid);
 }
 if(swUp&&b.c>b.o)return ret(1,'FAKEOUT',78,lo);
 if(swDn&&b.c<b.o)return ret(-1,'FAKEOUT',78,hi);
 if(breakUp&&trend>=0)return ret(1,'BREAKOUT_LONG',82,hi);
 if(breakDn&&trend<=0)return ret(-1,'BREAKOUT_SHORT',82,lo);
 if(compact){
  if(trend&&eff>.25&&trend*(b.c-(trend===1?h5:l5))>0&&imp>.45*tr)return ret(trend,dir(trend,'FLAG'),76,trend===1?h5:l5);
  return ret(0,'COMPRESSION',0,mid);
 }
 if(trend&&eff>.20&&imp>.25*tr&&trend*(last.c-fast)<=.25*tr&&trend*(b.c-fast)>0)return ret(trend,dir(trend,'PULLBACK'),74,fast);
 if(!trend&&eff<.28&&span>3*tr){
  if(b.l<lo+.35*tr&&b.c>lo&&b.c>b.o)return ret(1,'RANGE_FADE',68,lo);
  if(b.h>hi-.35*tr&&b.c<hi&&b.c<b.o)return ret(-1,'RANGE_FADE',68,hi);
 }
 return ret(0,'CHOPPY',0,mid);
}
function permits(p,side){return !!p&&p.side===side&&p.score>=68;}
function riskGuard(p,side){return !!p&&p.kind!== "COMPRESSION"&&(!p.exhausted||p.side===side&&p.kind.startsWith("REVERSAL"));}
function candidates(raw,symbol,cfg={}){
 const unit=cfg.unit??M, hours=cfg.all8?cfg.signalMinutes/60:cfg.hours??1,period=hours*H;if(!(cfg.all8?[1/12,.25,.5,1,2,4,6,12,24,168]:[1,2,4]).includes(hours)||![300000,M,H].includes(unit)||period%unit)throw Error('STAR: 1/2/4 saat, kapanmış mumlar gerekli');
 const htf=cfg.all8?Math.max(4*H,period*2):4*H, bars=exec.aggregate(raw,period,unit),higher=exec.aggregate(raw,htf,unit),indices=[];let k=-1;
 for(let i=32;i<bars.length;i++){
  const b=bars[i],at=b.t+period;while(k+1<higher.length&&higher[k+1].t+htf<=at)k++;
  let p=classify(bars,i);if(!p||!p.side||p.score<(cfg.minScore??68)||k<15)continue;
  const s=p.side,win=higher.slice(k-14,k+1),direction=Math.sign(win.slice(-4).reduce((a,x)=>a+x.c,0)/4-win.reduce((a,x)=>a+x.c,0)/15);
  if(p.kind!=='FAKEOUT'&&p.kind!=='RANGE_FADE'&&!p.kind.startsWith('REVERSAL')&&direction!==s)continue;
  if((p.kind==='FAKEOUT'||p.kind==='RANGE_FADE'||p.kind.startsWith('REVERSAL'))&&direction!==s&&p.score<78)continue;
  // Price-action zone from confirmed close; never fill in signal bar.
  const limit=(b.o+b.c)/2, stop=s===1?Math.min(b.l,limit-.65*p.atr)-.1*p.atr:Math.max(b.h,limit+.65*p.atr)+.1*p.atr;
  const risk=s*(limit-stop);if(!(stop>0&&risk>0&&risk/p.atr<=2.2&&risk/limit>.0005))continue;
  const target=limit+s*3*risk;if(target<=0)continue;
  indices.push({id:symbol+':star:'+at,symbol,mode:'day',side:s,limit,stop,target,score:p.score,scenario:p.kind,entryKind:"Teyit mumunun gövde ortası",triggerLevel:p.level,signalCandle:{open:b.o,close:b.c,high:b.h,low:b.l},signalAt:at,decisionAt:at,expiry:at+6*period,atr:p.atr,higherDirection:direction});
 }
 return indices;
}
function simulate(input){return exec.simulate({...input,config:{...input.config,maxConsecutiveLoss:3}});}
return {M,H,D,types,classify,permits,riskGuard,candidates,simulate};
});

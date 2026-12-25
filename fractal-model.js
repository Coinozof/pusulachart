/* Independently implemented research model from documented four-candle concepts.
   Not a port of the third-party indicator. All decisions use closed USD-M bars. */
(function(root,factory){const x=factory(typeof module==='object'&&module.exports?require('./sniper-model.js'):root.PusulaSniper);if(typeof module==='object'&&module.exports)module.exports=x;else root.PusulaFractal=x;})(globalThis,function(S){'use strict';const M=S.M,H=S.H,D=S.D;
const frames=[1,2,4,6],between=(a,b)=>[Math.min(a,b),Math.max(a,b)],overlap=(a,b)=>[Math.max(a[0],b[0]),Math.min(a[1],b[1])];
function candidates(raw,symbol,cfg={}){const period=(cfg.hours??4)*H,baseUnit=cfg.unit??M,L=Math.min(M,period);if(!(cfg.all8?[1/12,.25,.5,1,2,4,6,12,24,168]:frames).includes(period/H))throw Error('Geçersiz Fractal zamanı');const bars=S.aggregate(raw,L,baseUnit),high=S.aggregate(raw,period,baseUnit),atIndex=new Map(bars.map((v,i)=>[v.t,i])),out=[],rr=cfg.rr??3;const minScore=cfg.minScore??65,peers=(cfg.peers||[]).map(raw=>new Map(S.aggregate(raw,period,baseUnit).map(b=>[b.t,b])));for(let i=2;i<high.length;i++){
 const c1=high[i-1],c2=high[i],start=c2.t+period;if(c2.t!==c1.t+period)continue;
 const up=c2.l<c1.l&&c2.c>c1.l&&c2.c<c1.h,down=c2.h>c1.h&&c2.c<c1.h&&c2.c>c1.l;if(up===down)continue;const side=up?1:-1;
 const votes=peers.map(map=>{const a=map.get(c1.t),b=map.get(c2.t);if(!a||!b)return null;return side===1?b.l>=a.l:b.h<=a.h;}).filter(x=>x!==null),smt=votes.some(Boolean);
 if(cfg.requireSmt&&(!votes.length||!smt))continue;
 const j0=atIndex.get(c2.t),j1=atIndex.get(start);if(j0==null||j1==null)continue;let extreme=j0;for(let j=j0+1;j<j1;j++)if(side===1?bars[j].l<bars[extreme].l:bars[j].h>bars[extreme].h)extreme=j;
 // Anchor the last opposing run before the actual liquidity extreme.
 let k=extreme;while(k>=j0&&side*(bars[k].c-bars[k].o)>=0)k--;if(k<j0)continue;while(k>j0&&side*(bars[k-1].c-bars[k-1].o)<0)k--;const cisd=bars[k].o;
 const invalid=side===1?c2.l:c2.h;let confirmation=null,done=false;const confirmationWindow=cfg.all8&&period===L?4*L:period*2;
 for(let j=j1;j<bars.length&&bars[j].t<start+confirmationWindow;j++){const b=bars[j],prev=bars[j-1],end=b.t+L;if(j>j1&&b.t!==prev.t+L)break;if(side===1?b.l<=invalid:b.h>=invalid)break;const atr=S.priorAtr(bars,j);if(!(atr>0))continue;
  if(!confirmation){if(side*(b.c-cisd)>0&&side*(b.c-b.o)>0&&side*(b.c-b.o)>=atr*.35){const activeOpen=bars[atIndex.get(Math.floor((b.t+(period===7*D?3*D:0))/period)*period-(period===7*D?3*D:0))]?.o;if(!Number.isFinite(activeOpen))break;const eq=(c2.h+c2.l)/2,zoneA=between(activeOpen,eq),zoneB=between(cisd,(cisd+b.c)/2),z=overlap(zoneA,zoneB),has=z[1]>z[0];if(cfg.strictOverlap!==false&&!has)break;const zone=has?z:zoneA;if(!(zone[1]>zone[0]))break;confirmation={at:end,zone,has,trigger:b.c,atr,touched:false};}continue;}
  const {zone,has}=confirmation;if(b.l<=zone[1]&&b.h>=zone[0])confirmation.touched=true;
  if(!confirmation.touched||end<=confirmation.at||side*(b.c-prev.h)<=0&&side===1||side===-1&&b.c>=prev.l)continue;
  const limit=(zone[0]+zone[1])/2,stop=invalid-side*.1*atr,risk=side*(limit-stop),target=limit+side*rr*risk;if(!(risk>0&&stop>0&&target>0&&risk/limit>=.0005&&risk/atr<=12))break;
  const score=65+(has?10:0)+(side*(c2.c-c2.o)>0?5:0)+(side*(b.c-b.o)>=atr*.7?5:0)+(end<=start+period?5:0)+(smt?5:0);
  if(score>=minScore)out.push({id:[symbol,'FRACTAL',period/H,c2.t,end,side].join(':'),symbol,mode:'day',scenario:'C2 Sweep → CISD → T-Spot → IC onayı',signalTf:L===300000?'5m':'15m',htf:period===7*D?'1w':period===300000?'5m':period===M?'15m':period===2*M?'30m':period===D?'1d':period/H+'h',side,limit,stop,target,score,cisd,entryKind:'T-Spot bölgesi orta fiyatı',zoneLo:zone[0],zoneHi:zone[1],signalAt:end,decisionAt:end,expiry:Math.min(end+4*L,start+confirmationWindow),checks:{sweep:true,cisd:true,tspotOverlap:has,touch:true,internalConfirmation:true,smt},sweepAt:c2.t+period,cisdAt:confirmation.at});done=true;break;
 }
 }return out.filter(x=>x.expiry>x.decisionAt);}
return {M,H,D,frames,candidates,simulate:S.simulate};
});

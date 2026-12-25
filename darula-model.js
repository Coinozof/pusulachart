/* Independent paper crypto interpretation of Darula ICT-EA public descriptions.
 * No code copied; weekly open fixed, daily cap enforced, closed hourly signals only. */
(function(root,make){const api=make(typeof module==='object'&&module.exports?require('./sniper-model.js'):root.PusulaSniper);if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaDarula=api;})(globalThis,function(exec){'use strict';
const H=3600000,M=900000,D=24*H;
function contexts(raw,unit,period=H){
 const bars=exec.aggregate(raw,period,unit),days=exec.aggregate(raw,D,unit),out=[],sma=(arr,n,i)=>arr.slice(i-n+1,i+1).reduce((a,b)=>a+b.c,0)/n;
 let j=-1,w=null,wo=null,biasStreak=0,lastBias=0;
 for(let i=0;i<bars.length;i++){const b=bars[i],at=b.t+period,week=Math.floor((b.t+3*D)/(7*D))*7*D-3*D;
 if(w!==week){w=week;wo=b.t===week?b.o:null;}
 if(i&&b.t!==bars[i-1].t+period){biasStreak=0;lastBias=0;wo=null;}
 while(j+1<days.length&&days[j+1].t+D<=at)j++;
 const dayBodies=j>=4?days.slice(j-4,j+1).map(x=>Math.abs(x.c-x.o)):null,mean=dayBodies?.reduce((a,b)=>a+b,0)/5;
 const older=j>=19?days.slice(j-19,j-4).reduce((a,b)=>a+Math.abs(b.c-b.o),0)/15:null;
 const contiguous=i>=29&&bars[i-29].t===b.t-29*period,dir=contiguous?Math.sign(sma(bars,5,i)-sma(bars,30,i)):0;
 biasStreak=dir&&dir===lastBias?biasStreak+1:dir?1:0;lastBias=dir;
 const pressure=mean>0&&i>0?Math.abs(b.c-bars[i-1].o)/mean:null;
 out.push({at,weekOpen:wo,bias:dir,run:biasStreak,pressure,mean,older});
 }
 return {bars,at(t){let l=0,r=out.length;while(l<r){const m=(l+r)>>1;if(out[m].at<=t)l=m+1;else r=m;}const q=out[l-1];return q&&t-q.at<period?q:null;},rows:out};
}
function trendAllowed(x,side){return !!x&&x.bias!==0&&!(x.run>=24&&x.bias===-side);}
function pressureAllowed(x){return !!x&&x.pressure!==null&&x.pressure<=.8;}
function candidates(raw,symbol,cfg={}){const unit=cfg.unit??M,period=(cfg.signalHours??1)*H;if(![300000,M,H].includes(unit)||!(cfg.all8?[300000,M,2*M,H,2*H,4*H,6*H,12*H,D,7*D]:[H,2*H,4*H]).includes(period)||period%unit)throw Error('Darula: 1/2/4h signal, 15m/hour execution');const ctx=contexts(raw,unit,period),bars=ctx.bars,out=[];for(let i=107;i<bars.length;i++){const b=bars[i],p=bars[i-1],q=ctx.rows[i],at=b.t+period,atr=exec.priorAtr(bars,i);if(!(q.weekOpen>0&&atr>0&&pressureAllowed(q)))continue;const side=b.c>q.weekOpen?1:b.c<q.weekOpen?-1:0;if(!side||!trendAllowed(q,side)||!(side*(p.o-p.c)>0&&side*(b.c-p.o)>=0&&(Math.abs(p.c-p.o)/(p.h-p.l))>.1))continue;
 const prior=bars.slice(i-106,i-9);if(prior.length!==97)continue;const level=side===1?Math.min(...prior.map(z=>z.c)):Math.max(...prior.map(z=>z.c));if(side*(p.c-level)>0)continue;
 const limit=p.o,stop=side===1?p.l-.05*atr:p.h+.05*atr,risk=side*(limit-stop);if(!(stop>0&&risk>=.2*atr&&risk<=2.5*atr))continue;
 const rr=q.older>0&&q.mean>q.older?4:3,target=limit+side*rr*risk;if(target<=0)continue;
 out.push({id:symbol+':darula:'+at,symbol,mode:'day',scenario:'WEEK_OPEN_RECLAIM',entryKind:'Önceki mum açılışı',triggerLevel:level,weekOpen:q.weekOpen,side,limit,stop,target,signalAt:at,decisionAt:at,expiry:at+3*period,score:75,darTrail:cfg.trail!==false});
 }return out;}
function simulate(input){return exec.simulate({...input,config:{...input.config,maxPositions:1,maxDaily:1}});}
return {H,M,D,contexts,trendAllowed,pressureAllowed,candidates,simulate};
});

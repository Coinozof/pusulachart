(function(root){'use strict';
// Multi-TF independent candidate tracking and shared synthetic wallet only.
const H=3600000,D=24*H,clip=(x,a,b)=>Math.max(a,Math.min(b,x));
function score(p,t,cfg,near){
 if(p.signalAt>t)throw Error('future candidate');
 const align=Number.isFinite(p.pulse)?p.side*p.pulse:null;
 const htf=Number.isFinite(p.trend)?p.side*p.trend:null;
 const flow=Number.isFinite(p.flow)?p.side*p.flow:null;
 const fund=Number.isFinite(p.funding)?p.side*p.funding:null;
 const sentiment=Number.isFinite(p.fear)?p.side*(p.fear-50)/50:null;const stable=Number.isFinite(p.stable)?p.side*clip(p.stable/.03,-1,1):null;const macro=Number.isFinite(p.yieldDelta)?-p.side*clip(p.yieldDelta/.25,-1,1):null;const liq=Number.isFinite(p.liquidityDelta)?p.side*clip(p.liquidityDelta/.02,-1,1):null;const basis=Number.isFinite(p.basis)?p.side*p.basis:null;
 const r=p.side*(p.target-p.limit)/Math.abs(p.limit-p.stop);
 let corroboration=0,opposed=0,upperOpposite=0,upperAligned=0;for(const x of near||[]){const age=t-x.signalAt,window=cfg.coMode==='adaptive'?Math.max(H,Math.min(72*H,3*x.tf*H)):24*H;if(x.symbol!==p.symbol||x.tf===p.tf||age<0||age>window)continue;const weight=cfg.coMode==='adaptive'?Math.max(.25,1-age/window)*(x.tf>p.tf?1.5:0.75):1;if(x.side===p.side){corroboration+=weight;if(x.tf>p.tf)upperAligned++;}else{opposed+=weight;if(x.tf>p.tf)upperOpposite++;}}
 const co=clip((corroboration-opposed)/3,-1,1);
 const local=Number.isFinite(p.localFlow)?p.side*p.localFlow:null,btc=Number.isFinite(p.btcFlow)?p.side*p.btcFlow:null;
 const evidence={align,htf,flow,fund,sentiment,stable,macro,liq,basis,co,rr:r,local,btc,upperAligned,upperOpposite};
 if(cfg.flowMode==='localVeto'&&local!==null&&local<-.4)return {score:-Infinity,evidence};
 if(cfg.flowMode==='doubleAlign'&&!(local!==null&&local>=0&&flow!==null&&flow>=0))return {score:-Infinity,evidence};
 if(cfg.regime==='adaptive'&&align!==null&&align<-.45&&!(htf!==null&&htf>=.35&&local!==null&&local>=.25&&upperAligned>0))return {score:-Infinity,evidence};
 if(cfg.coMode==='adaptive'&&upperOpposite>=2&&upperAligned===0&&align!==null&&align<0)return {score:-Infinity,evidence};
 if(cfg.pulse==='veto'&&align!==null&&align<-.25)return {score:-Infinity,evidence};
 if(cfg.pulse==='align'&&!(align!==null&&align>=0))return {score:-Infinity,evidence};
 if(cfg.htf==='aligned'&&!(htf!==null&&htf>=.25))return {score:-Infinity,evidence};
 if(cfg.funding==='veto'&&fund!==null&&fund>.0005)return {score:-Infinity,evidence};
 if(cfg.sentiment==='align'&&!(sentiment!==null&&sentiment>=0))return {score:-Infinity,evidence};
 if(cfg.stable==='align'&&!(stable!==null&&stable>=0))return {score:-Infinity,evidence};
 if(cfg.macro==='veto'&&macro!==null&&macro<-.5)return {score:-Infinity,evidence};
 if(cfg.liquidity==='align'&&!(liq!==null&&liq>=0))return {score:-Infinity,evidence};
 if(cfg.basis==='veto'&&basis!==null&&basis>.002)return {score:-Infinity,evidence};
 const q=50+clip((r-2)*3,0,9)+(cfg.scorePulse?(align??0)*16:0)+(cfg.scoreHtf?(htf??0)*12:0)+(cfg.scoreFlow?(flow??0)*5:0)+co*9+(cfg.flowMode==='scoreLocal'?(local??0)*9+(btc??0)*3:0);
 return {score:clip(q,0,100),evidence};
}
function prepare(bars,funding,unit){const symbols=Object.keys(bars), maps=new Map(),fmap=new Map();
 for(const s of symbols){const rows=bars[s];let lo=Infinity,hi=-Infinity;for(const r of rows){const t=Number(r[0]);lo=Math.min(lo,t);hi=Math.max(hi,t);}const n=(hi-lo)/unit+1,dense=Number.isInteger(n)&&n>0&&n<=rows.length*1.2&&n<=3000000,values=dense?new Float64Array(4*n):null,present=dense?new Uint8Array(n):null,m=dense?null:new Map();for(const r of rows){const t=+r[0],o=+r[1],h=+r[2],l=+r[3],c=+r[4],i=(t-lo)/unit;if(![t,o,h,l,c].every(Number.isFinite)||t%unit||l<=0||h<Math.max(o,c,l)||l>Math.min(o,c)||(dense?present[i]:m.has(t)))throw Error('invalid bar '+s);if(dense){present[i]=1;const j=4*i;values[j]=o;values[j+1]=h;values[j+2]=l;values[j+3]=c;}else m.set(t,{o,h,l,c});}if(dense){let last=-1,lastValue=null;maps.set(s,{get(t){const i=(t-lo)/unit;if(!Number.isInteger(i)||i<0||i>=n||!present[i])return undefined;if(i===last)return lastValue;const j=4*i;last=i;return lastValue={o:values[j],h:values[j+1],l:values[j+2],c:values[j+3]};}});}else maps.set(s,m);}
 for(const [s,rows] of Object.entries(funding)){const seen=new Set();for(const f of rows){const time=Math.round(Number(f.fundingTime)/1000)*1000,rate=Number(f.fundingRate),mark=Number(f.markPrice);if(!Number.isFinite(time)||!Number.isFinite(rate)||seen.has(time))continue;seen.add(time);const t=Math.floor(time/unit)*unit,arr=fmap.get(t)||[];arr.push({s,time,rate,mark});fmap.set(t,arr);}}
 return {maps,fmap,unit,symbols};}
function simulate(data,plans,start,end,user={}){const cfg={initial:1000,risk:.01,maxPositions:3,maxRisk:.03,maxExposure:1,fee:.0005,slip:.0002,dailyLoss:.05,minNetRR:1.8,minScore:0,pulse:'none',htf:'none',funding:'none',sentiment:'none',scorePulse:true,scoreHtf:true,scoreFlow:true,exitPolicy:'fixed',holdScale:1,...user};const {maps,fmap,unit}=data, inactive=Array.isArray(cfg.inactive)?cfg.inactive:[], reconnect=cfg.reconnect||{};if(!(start<end&&start%unit===0&&end%unit===0&&cfg.risk>0&&cfg.risk<=.01))throw Error('invalid paper risk/windows');
 const schedule=new Map();for(const p of plans){if(!maps.has(p.symbol)||![-1,1].includes(p.side)||p.signalAt%unit||p.expiry<=p.signalAt||p.signalAt<start||p.signalAt>=end)continue;const arr=schedule.get(p.signalAt)||[];arr.push(p);schedule.set(p.signalAt,arr);}
 const eventTimes=[...schedule.keys()].sort((a,b)=>a-b);let cursor=0;
 const act=new Map(),pend=new Map(),marks=new Map(),recent=new Map(),ledger=[],months=new Map();let monthKey='',nextMonth=-Infinity;function logMonth(t,e){if(t>=nextMonth){const dt=new Date(t);monthKey=dt.toISOString().slice(0,7);nextMonth=Date.UTC(dt.getUTCFullYear(),dt.getUTCMonth()+1,1);}months.set(monthKey,e);}let cash=cfg.initial,peak=cash,dd=0,day=-1,dayStart=cash,locked=false,fees=0,fund=0,peakRisk=0,peakExposure=0,skips=0,entries=0,ambiguous=0,unknownPulse=0;
 const eq=()=>cash+[...act.values()].reduce((a,p)=>a+p.side*p.qty*((marks.get(p.symbol)??p.entry)-p.entry),0);
 const riskUsed=()=>[...act.values(),...pend.values()].reduce((a,p)=>a+p.riskCash,0);
 const exposure=()=>[...act.values()].reduce((a,p)=>a+p.qty*(marks.get(p.symbol)??p.entry),0)+[...pend.values()].reduce((a,p)=>a+p.nominal,0);
 const lock=()=>{if(eq()<=dayStart*(1-cfg.dailyLoss)){locked=true;pend.clear();}};
 function dimensions(p,ref){const entry=ref*(1+p.side*cfg.slip),stop=p.stop*(1-p.side*cfg.slip),target=p.target*(1-p.side*cfg.slip),dist=p.side*(entry-stop)+cfg.fee*(entry+stop),reward=p.side*(target-entry)-cfg.fee*(entry+target),e=eq();
  if(!(entry>0&&stop>0&&target>0&&p.side*(entry-p.stop)>0&&dist>0&&reward/dist>=cfg.minNetRR))return null;return {entry,dist,qty:Math.min(e*cfg.risk/dist,(e*cfg.maxRisk-riskUsed())/(dist+cfg.fee*entry*cfg.maxRisk),(e*cfg.maxExposure-exposure())/(entry*(1+cfg.fee*cfg.maxExposure)))};}
 function partial(p,ref,t){const qty=p.qty*.5,price=ref*(1-p.side*cfg.slip),cost=qty*price*cfg.fee,gross=p.side*qty*(price-p.entry);cash+=gross-cost;fees+=cost;p.qty-=qty;p.partialGross=(p.partialGross||0)+gross;p.partialFee=(p.partialFee||0)+cost;p.partialAt=t;p.partialPrice=price;p.partialDone=true;}
 function close(p,ref,t,reason){const price=ref*(1-p.side*cfg.slip),exitFee=price*p.qty*cfg.fee,gross=p.side*p.qty*(price-p.entry),net=gross+(p.partialGross||0)-p.entryFee-exitFee-(p.partialFee||0)+p.funding;cash+=gross-exitFee;fees+=exitFee;ledger.push({...p,exitAt:t,exitPrice:price,net,netR:net/p.riskCash,reason});act.delete(p.symbol);}
 for(let t=start;t<end;t+=unit){
  if(Math.floor(t/D)!==day){day=Math.floor(t/D);dayStart=eq();locked=false;}
  if(!act.size&&!pend.size&&!schedule.has(t)){while(cursor<eventTimes.length&&eventTimes[cursor]<=t)cursor++;const next=Math.min(eventTimes[cursor]??end,end);let stamp=t;while(stamp<next){logMonth(stamp,cash);stamp=nextMonth;}t=next-unit;continue;}
  for(const [s,p]of act){const b=maps.get(s).get(t);if(!b)throw Error('missing active business data '+s);marks.set(s,b.o);}
  // Actual realized funding before new fills at a boundary. For inside a coarse execution candle, credit only if definitely held through the whole candle, charge adverse events conservatively.
  const intra=[];for(const f of fmap.get(t)||[]){const p=act.get(f.s);if(!p)continue;if(f.time<=t){if(p.entryAt>=t)continue;const m=f.mark>0?f.mark:marks.get(f.s);if(!(m>0))throw Error('funding mark unavailable');const val=-p.side*p.qty*m*f.rate;cash+=val;p.funding+=val;fund+=val;}else intra.push({p,f});}
  const isInactive=inactive.some(x=>t>=x.from&&t<x.to);if(isInactive){pend.clear();const e=eq();peak=Math.max(peak,e);dd=Math.max(dd,(peak-e)/Math.max(peak,1e-9));logMonth(t,e);continue;}
 const reconnectQuotes=reconnect[t];if(reconnectQuotes){for(const p of [...act.values()]){const q=reconnectQuotes[p.symbol];if(q&&Number.isFinite(q.price)&&q.price>0&&q.observedAt>=t&&q.observedAt<t+unit){if(p.side*(q.price-p.stop)<=0||p.side*(q.price-p.target)>=0)close(p,q.price,q.observedAt,'RECONNECT_OUTSIDE');}}}
 for(const p of [...act.values()]){const b=maps.get(p.symbol).get(t);if(reconnectQuotes?.[p.symbol])continue;if(p.side*(b.o-p.stop)<=0)close(p,b.o,t,'GAP_STOP');else if(p.side*(b.o-p.target)>=0)close(p,p.target,t,'GAP_TARGET');else if(t>=p.entryAt+(p.holdMs??48*H)*cfg.holdScale)close(p,b.o,t,'TIME');}
  for(const [s,p]of pend){const b=maps.get(s).get(t);if(!b||t>=p.expiry||p.side*(b.o-p.stop)<=0||p.side*(b.o-p.target)>=0)pend.delete(s);}lock();
  const cs=schedule.get(t)||[];
  for(const p of cs){let byTf=recent.get(p.symbol);if(!byTf){byTf=new Map();recent.set(p.symbol,byTf);}const prev=byTf.get(p.tf);if(!prev||p.signalAt>prev.signalAt)byTf.set(p.tf,p);else if(p.side!==prev.side&&p.signalAt===prev.signalAt)byTf.set(p.tf,{...p,side:0});}
  if(cs.length&&!locked){const ranked=cs.map(p=>({...p,...score(p,t,p.policy?{...cfg,...p.policy}:cfg,[...(recent.get(p.symbol)?.values()||[])].filter(x=>x.side!==0))})).filter(p=>p.score>=cfg.minScore).sort((a,b)=>b.score-a.score||b.tf-a.tf||a.symbol.localeCompare(b.symbol)||String(a.id).localeCompare(String(b.id)));
   for(const p of ranked){if(act.has(p.symbol)||pend.has(p.symbol)||act.size+pend.size>=cfg.maxPositions){skips++;continue;}const opp=ranked.find(x=>x.symbol===p.symbol&&x.side!==p.side&&Math.abs(x.score-p.score)<2);if(opp){ambiguous++;continue;}const b=maps.get(p.symbol).get(t);if(!b||p.side*(b.o-p.stop)<=0||p.side*(b.o-p.target)>=0){skips++;continue;}const z=dimensions(p,p.limit);if(!z||z.qty*z.entry<10){skips++;continue;}if(p.evidence.align===null)unknownPulse++;pend.set(p.symbol,{...p,qty:z.qty,riskCash:z.qty*z.dist,nominal:z.qty*z.entry});peakRisk=Math.max(peakRisk,riskUsed()/Math.max(eq(),1e-9));peakExposure=Math.max(peakExposure,exposure()/Math.max(eq(),1e-9));}
  }
  for(const [s,p]of [...pend]){if(locked){pend.delete(s);continue;}const b=maps.get(s).get(t);if(!b)continue;if(p.side===1?b.l<=p.limit:b.h>=p.limit){pend.delete(s);const ref=p.side===1?Math.min(b.o,p.limit):Math.max(b.o,p.limit),z=dimensions(p,ref);if(!z)continue;const qty=Math.min(z.qty,p.qty);if(qty*z.entry<10)continue;const entryFee=qty*z.entry*cfg.fee;cash-=entryFee;fees+=entryFee;act.set(s,{...p,entry:z.entry,entryAt:t,qty,initialQty:qty,initialStop:p.stop,entryFee,funding:0,riskCash:qty*z.dist});marks.set(s,ref);entries++;lock();}else if(p.side===1?b.h>=p.target:b.l<=p.target)pend.delete(s);}
  // Intrabar funding: charge adverse on previously active and newly opened positions if possibly exposed. Credit favorable only if position survives the full bar.
  for(const f of fmap.get(t)||[]){if(f.time<=t)continue;const p=act.get(f.s);if(!p)continue;const b=maps.get(f.s).get(t),stop=p.side===1?b.l<=p.stop:b.h>=p.stop,target=p.side===1?b.h>=p.target:b.l<=p.target,val=-p.side*p.qty*(f.mark>0?f.mark:b.o)*f.rate;if(val<0||p.entryAt<t&&!stop&&!target){cash+=val;p.funding+=val;fund+=val;}}
  for(const p of [...act.values()]){const b=maps.get(p.symbol).get(t),s=p.side;if(reconnectQuotes?.[p.symbol])continue;if(s===1?b.l<=p.stop:b.h>=p.stop){close(p,p.stop,t+unit,'STOP');continue;}if(t>p.entryAt){const r=Math.abs(p.entry-p.initialStop),level=p.entry+s*r,hit=s===1?b.h>=level:b.l<=level;if(cfg.exitPolicy==='partialBE'&&!p.partialDone&&hit)partial(p,level,t+unit);if(s===1?b.h>=p.target:b.l<=p.target){close(p,p.target,t+unit,'TARGET');continue;}if(cfg.exitPolicy==='partialBE'&&p.partialDone||cfg.exitPolicy==='BE'&&hit)p.stop=s===1?Math.max(p.stop,p.entry):Math.min(p.stop,p.entry);if(cfg.exitPolicy==='trailR'&&r>0){const move=s*(b.c-p.entry),k=Math.floor(move/r);if(k>=1){const st=p.entry+s*r*(k-1);p.stop=s===1?Math.max(p.stop,st):Math.min(p.stop,st);}}}}
  for(const [s,p]of act)marks.set(s,maps.get(s).get(t).c);const e=eq();peak=Math.max(peak,e);dd=Math.max(dd,(peak-e)/Math.max(peak,1e-9));lock();logMonth(t,e);
 }
 // Mark remaining positions including estimated exit fee; no fictitious close.
 const final=eq()-[...act.values()].reduce((a,p)=>a+p.qty*(marks.get(p.symbol)??p.entry)*cfg.fee,0),wins=ledger.filter(x=>x.net>0).length,losses=ledger.filter(x=>x.net<0).length,positive=ledger.filter(x=>x.net>0).reduce((s,x)=>s+x.net,0),negative=-ledger.filter(x=>x.net<0).reduce((s,x)=>s+x.net,0);let prev=cfg.initial,good=0,worst=0;
 for(const m of months.values()){const r=m/prev-1;if(r>0)good++;worst=Math.min(worst,r);prev=m;}
 return {initial:cfg.initial,final,net:final/cfg.initial-1,dd,closed:ledger.length,open:act.size,entries,wins,losses,win:ledger.length?wins/ledger.length:null,pf:negative>0?positive/negative:null,monthly:(final/cfg.initial)**(1/Math.max(months.size,1))-1,positiveMonths:good,months:months.size,worstMonth:worst,fees,funding:fund,peakRisk,peakExposure,skips,ambiguous,unknownPulse,monthlyEquity:[...months],ledger,openPositions:[...act.values()].map(p=>({...p,mark:marks.get(p.symbol)??p.entry})),pendingOrders:[...pend.values()]};
}
root.PusulaSeniorPortfolio={prepare,simulate,score};})(globalThis);

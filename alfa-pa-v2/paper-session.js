/* Alpha PA v2 paper execution. No real exchange orders, closed signal + current executable quote. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('../bot-settings-policy.js'):()=>root.PusulaBotSettingsPolicy);if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaAlfaPaperV2=api;})(typeof globalThis!=='undefined'?globalThis:this,function(policyApi){'use strict';
const DAY=86400000,BASE=900000,version=2;
const finite=Number.isFinite;
const defaults={initial:1000,riskPct:1,portfolioRiskPct:5,leverage:2,maxPositions:5,maxDailyLossPct:5,feePct:.05,slipPct:.02,tp1Pct:90,minFinalRR:2,minNotional:10,moveBE:true};
function policy(c){if(c.cardPolicy==null)return null;const P=typeof policyApi==='function'?policyApi():policyApi;if(!P)throw Error('Ortak ayar motoru hazır değil.');return P.normalize(c.cardPolicy);}
function config(user={}){const c={...defaults,...user},card=policy(c);if(card){if(card.cash!==null)c.initial=card.cash;if(card.available!==null&&card.available>c.initial)throw Error('Kullanılabilir bakiye kasadan büyük olamaz.');if(card.allocation!==null&&card.amount===null||card.allocation==='percent'&&card.available===null)throw Error('Teminat ayarı eksik.');if(card.tp2Stop!==null||card.tp3Stop!==null)throw Error('Alfa TP2 ile pozisyonu kapatır; TP2/TP3 sonrası stop uygulanamaz.');if(card.maxOpen!==null)c.maxPositions=Math.min(c.maxPositions,card.maxOpen);c.cardPolicy=card;}const bounded=(k,a,b)=>finite(c[k])&&c[k]>=a&&c[k]<=b;if(!bounded('initial',100,1000000)||!bounded('riskPct',.1,1)||!bounded('portfolioRiskPct',.1,5)||c.portfolioRiskPct<c.riskPct||!bounded('leverage',1,2)||!Number.isInteger(c.maxPositions)||!bounded('maxPositions',1,5)||!bounded('maxDailyLossPct',.1,5)||!bounded('feePct',.01,1)||!bounded('slipPct',0,1)||!bounded('tp1Pct',10,95)||!bounded('minFinalRR',2,5)||!bounded('minNotional',10,1000))throw Error('Sanal risk ayarı geçersiz');return c;}
function create(id,at,user={},market='BINANCE_USDM'){if(!['BINANCE_USDM','KRAKEN_SPOT_PAPER'].includes(market))throw Error('Sanal piyasa geçersiz');if(typeof id!=='string'||!id||!Number.isSafeInteger(at))throw Error('Oturum kimliği/zamanı geçersiz');const cfg=config(user);return {version,id,cfg,...(market==='KRAKEN_SPOT_PAPER'?{market}:{}),start:at,lastAt:at,cash:cfg.initial,day:Math.floor(at/DAY),dayStart:cfg.initial,locked:false,peak:cfg.initial,maxDdPct:0,positions:{},ledger:[],seen:{},lastFundingAt:{},fundingHealth:{},fees:0,slippage:0,events:[]};}
function quote(q,now,market='BINANCE_USDM'){return q?.source===market&&[q.bid,q.ask,q.exchangeAt,q.receivedAt].every(finite)&&q.bid>0&&q.ask>=q.bid&&q.exchangeAt<=q.receivedAt&&q.receivedAt<=now&&now-q.exchangeAt<=15000&&now-q.receivedAt<=10000;}
function mark(p){return p.mark??p.entry;}
function equity(s){return s.cash+Object.values(s.positions).reduce((a,p)=>a+p.side*p.remQty*(mark(p)-p.entry),0);}
function reserve(s){const f=s.cfg.feePct/100,sl=s.cfg.slipPct/100;return Object.values(s.positions).reduce((a,p)=>{const stop=p.sl*(1-p.side*sl);return a+p.remQty*(Math.max(0,p.side*(p.entry-stop))+f*(p.entry+stop));},0);}
function exposure(s){return Object.values(s.positions).reduce((a,p)=>a+p.remQty*mark(p),0);}
function lock(s){const e=equity(s);if(e<=s.dayStart*(1-s.cfg.maxDailyLossPct/100))s.locked=true;s.peak=Math.max(s.peak,e);s.maxDdPct=Math.max(s.maxDdPct,100*(s.peak-e)/Math.max(1e-9,s.peak));}
function event(s,e){s.events.push(e);if(s.events.length>200)s.events.splice(0,s.events.length-200);}
function close(s,p,qty,ref,at,reason,q){const f=s.cfg.feePct/100,k=s.cfg.slipPct/100,price=ref*(1-p.side*k),fee=qty*price*f,gross=p.side*(price-p.entry)*qty,net=gross-fee;s.cash+=net;s.fees+=fee;s.slippage+=qty*Math.abs(price-ref);p.realizedPnl+=net;p.fees=(p.fees||0)+fee;p.slippage=(p.slippage||0)+qty*Math.abs(price-ref);p.remQty-=qty;p.fills.push({kind:reason,at,price,ref,qty,fee,exchangeAt:q.exchangeAt,receivedAt:q.receivedAt,...(q.historical?{timePrecision:'CANDLE'}:{})});event(s,{kind:reason,at,symbol:p.sym,id:p.id,price,net});
 if(p.remQty<=p.qty*1e-9){p.remQty=0;p.status='CLOSED';p.exitTs=at;p.exitPrice=price;p.closeReason=reason==='TP2'?'TP2_TARGET':reason==='STOP'?(p.beActive?'BE_STOP':'STOP_LOSS'):reason;p.unrealPnl=0;s.ledger.push({...p,cashAfter:s.cash});delete s.positions[p.positionKey||p.sym];}}
function advance(old,input){
 if(old?.version!==version||!Number.isSafeInteger(input?.now)||input.now<old.lastAt||input.market!==(old.market||'BINANCE_USDM'))throw Error('Oturum veya veri zamanı geçersiz');const market=old.market||'BINANCE_USDM';if(market==='KRAKEN_SPOT_PAPER'&&(input.historical===true||Object.values(input.funding||{}).some(x=>x?.length)))throw Error('Kraken Spot oturumu tarihsel emir veya vadeli fonlama kabul etmez.');const now=input.now,s=JSON.parse(JSON.stringify(old)),cfg=config(s.cfg),card=policy(cfg),P=card?(typeof policyApi==='function'?policyApi():policyApi):null,f=cfg.feePct/100,sl=cfg.slipPct/100,qs=input.quotes||{},fund=input.funding||{},plans=Array.isArray(input.candidates)?input.candidates:[];s.lastAt=now;
 const frameOf=p=>p.tf||null,keyOf=c=>card&&card.maxPair!==null?(c.symbol+'|'+(c.tf||'?')+'|'+c.id):c.symbol,slotRow=p=>({symbol:p.symbol||p.sym,frame:p.tf});const evidence=(p,rule)=>{const z=input.structures?.[p.sym+'|'+p.tf+'|'+rule+'|'+p.side];return z&&Number.isSafeInteger(z.at)&&z.at<=now&&z.at>=p.entryTs&&now-z.at<=(input.historical===true?Math.max(90000,input.historyPeriod||0):90000)?z:null;};
 const skip=reason=>{if(card){s.cardBlocked=s.cardBlocked||{};s.cardBlocked[reason]=(s.cardBlocked[reason]||0)+1;}};
 // Repeated reads stay idempotent. Actual settled funding only; no estimated missing rate.
 for(const p of [...Object.values(s.positions),...s.ledger]){for(const x of fund[p.sym]||[]){const at=+x.fundingTime,rate=+x.fundingRate,m=+x.markPrice;if(!finite(at)||!finite(rate)||!(m>0)||at<=p.entryTs||at>now||(p.exitTs!==null&&at>=p.exitTs)||p.fundingApplied.includes(at))continue;const before=p.fills.filter(fill=>fill.at<=at&&fill.kind!=='ENTRY').reduce((a,fill)=>a+fill.qty,0),qty=Math.max(0,p.qty-before),cost=-p.side*qty*m*rate;s.cash+=cost;p.realizedPnl+=cost;p.funding+=cost;p.fundingApplied.push(at);event(s,{kind:'FUNDING',at,symbol:p.sym,id:p.id,net:cost});}}
 const day=Math.floor(now/DAY);if(day!==s.day){s.day=day;s.dayStart=equity(s);s.locked=false;}
 // Explicit user-requested paper liquidation; no new entries and no stale/estimated quotes.
 if(input.manualCloseAll===true){
   if(input.historical===true||input.fundingReady===false)throw Error('Güncel piyasa ve fonlama verisini doğrulayın.');
   const positions=Object.values(s.positions);
   if(positions.some(p=>!quote(qs[p.sym],now,market)))throw Error('Güncel market kotasyonu eksik; işlemler korunuyor.');
   for(const p of positions){const q=qs[p.sym];close(s,p,p.remQty,p.side===1?q.bid:q.ask,now,'MANUAL_MARKET',q);}
   for(const id of Object.keys(s.pendingLimits||{}))s.seen[id]=now;
   s.pendingLimits={};
   lock(s);
   return s;
 }

 let stale=false;
 const phase=input.historical===true?input.historicalPhase:null,runPhase=name=>!phase||phase==='open'||phase===name;
 for(const p of Object.values(s.positions)){const q=phase?(input.positionQuotes?.[p.positionKey||p.sym]||qs[p.sym]):qs[p.sym];if(!quote(q,now,market)){stale=true;continue;}const exitRef=p.side===1?q.bid:q.ask;p.mark=exitRef;p.lastPrice=exitRef;p.unrealPnl=p.side*(exitRef-p.entry)*p.remQty;
  if((runPhase('stop')||phase==='poststop')&&p.side*(exitRef-p.sl)<=0){close(s,p,p.remQty,exitRef,now,'STOP',q);continue;}
  if(runPhase('tp1')&&!p.tp1Hit&&finite(p.tp1)&&p.side*(exitRef-p.tp1)>=0){const before=p.realizedPnl;close(s,p,Math.min(p.remQty,p.qty*cfg.tp1Pct/100),exitRef,now,'TP1',q);p.tp1Hit=true;p.tp1Ts=now;p.tp1Pnl=p.realizedPnl-before;if(card?.tp1Stop){const next=P.postTpStop(card,1,{entry:p.entry,side:p.side,currentStop:p.sl,ltf:evidence(p,'ltf')?.level,htf:evidence(p,'htf')?.level});if(next!==p.sl&&p.side*(exitRef-next)>0){p.sl=next;p.beActive=p.side*(p.sl-p.entry)>=0;}}else if(cfg.moveBE){p.sl=p.entry;p.beActive=true;}}
  if(card&&p.tp1Hit&&['ltf','htf'].includes(card.tp1Stop)){const z=evidence(p,card.tp1Stop);const next=P.postTpStop(card,1,{entry:p.entry,side:p.side,currentStop:p.sl,ltf:card.tp1Stop==='ltf'?z?.level:null,htf:card.tp1Stop==='htf'?z?.level:null});if(next!==p.sl&&p.side*(exitRef-next)>0){p.sl=next;p.beActive=p.side*(p.sl-p.entry)>=0;}}
  if(runPhase('tp2')&&s.positions[p.positionKey||p.sym]&&finite(p.tp2)&&p.side*(exitRef-p.tp2)>=0){close(s,p,p.remQty,exitRef,now,'TP2',q);continue;}
  if(runPhase('reverse')&&card&&p.exitRule==='reverse'&&plans.some(c=>c.symbol===p.sym&&c.tf===p.tf&&c.side===-p.side&&Number.isSafeInteger(c.entryAt)&&c.entryAt<=now&&c.entryAt>=p.entryTs&&now-c.entryAt<=90000)){close(s,p,p.remQty,exitRef,now,'REVERSE',q);continue;}
  if(runPhase('reverse')&&card&&['ltf','htf'].includes(p.exitRule)&&evidence(p,p.exitRule)?.opposite===true){close(s,p,p.remQty,exitRef,now,p.exitRule==='ltf'?'LTF_BREAK':'HTF_BREAK',q);continue;}
  p.unrealPnl=p.side*(exitRef-p.entry)*p.remQty;
 }
 lock(s);
 if(phase&&phase!=='open')return s;
 const pending=s.pendingLimits||(s.pendingLimits={}),candidates=[],pendingValues=()=>Object.values(pending),slots=(c,exclude)=>P?.slotGate(card,[...Object.values(s.positions),...pendingValues().filter(x=>x.id!==exclude)].map(slotRow),slotRow(c));
 const gateAI=c=>!card||card.aiScore===null||Number.isFinite(c.marketScoreAt)&&c.marketScoreAt<=c.entryAt&&c.entryAt-c.marketScoreAt<4*3600000&&P.scoreGate(card,{botScore:c.confidence,marketScore:c.marketScore}).allowed;
 const riskPending=exclude=>pendingValues().filter(x=>x.id!==exclude).reduce((n,x)=>n+(x.cardReservedRisk||0),0),nominalPending=exclude=>pendingValues().filter(x=>x.id!==exclude).reduce((n,x)=>n+(x.cardReservedNominal||0),0);
 for(const [id,c] of Object.entries(pending))if(!Number.isSafeInteger(c.expiry)||now>=c.expiry){delete pending[id];s.seen[id]=now;}
 for(const c of (Array.isArray(input.candidates)?input.candidates:[])){
   if(!c||typeof c.id!=='string'||!c.id||s.seen[c.id]||!/^([A-Z0-9]{2,25})USDT$/.test(c.symbol))continue;
   if(c.entryKind==='limit'){
     if(![-1,1].includes(c.side)||!finite(c.limit)||c.limit<=0||!Number.isSafeInteger(c.entryAt)||!Number.isSafeInteger(c.signalAt)||c.signalAt<s.start||c.entryAt<c.signalAt||c.entryAt>now||now-c.entryAt>90000||!Number.isSafeInteger(c.expiry)||c.expiry<=now||c.expiry-c.entryAt>7*DAY)continue;
     if(!pending[c.id]&&Object.keys(pending).length<256){if(card){const g=slots(c,c.id);if(!gateAI(c)||!g.allowed||Object.keys(s.positions).length+Object.keys(pending).length>=cfg.maxPositions){skip(!g.allowed?g.reason:'AI puanı veya pozisyon sınırı');continue;}const z=dimensions(c,c.limit,c.limit,c.id);if(!z){skip('Teminat veya risk sınırı');continue;}pending[c.id]={...c,cardReservedRisk:z.qty*z.dist,cardReservedNominal:z.qty*c.limit};}else pending[c.id]=c;}
   } else if(c.entryKind==null||c.entryKind==='market_after_confirmation')candidates.push(c);
 }
 function dimensions(c,entry,execRef,exclude){
 const dir=c.side;let stop=c.stop,tp1=c.tp1,tp2=c.tp2,exitRule=null;
 const nativeValid=[entry,stop,tp1,tp2].every(finite)&&Math.min(entry,stop,tp1,tp2)>0&&dir*(entry-stop)>0&&dir*(tp1-entry)>0&&dir*(tp2-tp1)>0;
 if(!nativeValid)return null;
 // Preserve native entry quality; explicit common target then replaces the native final target.
 const nativeNet1=dir*(tp1*(1-dir*sl)-entry)-f*(entry+tp1*(1-dir*sl)),nativeNet2=dir*(tp2*(1-dir*sl)-entry)-f*(entry+tp2*(1-dir*sl));
 if(dir*(tp2-entry)/Math.abs(entry-stop)<cfg.minFinalRR||nativeNet1<=0||nativeNet2<=0)return null;
 if(card){try{const plan=P.pricePlan(card,{entry,side:dir,stop,target:tp2});stop=plan.stop;tp2=plan.target;exitRule=plan.exitRule;}catch{return null;}
   if(finite(tp2)&&dir*(tp2-entry)<=0)return null;
   if(finite(tp2)&&dir*(tp2-tp1)<=0)tp1=null;
   if(finite(tp2)&&dir*(tp2*(1-dir*sl)-entry)-f*(entry+tp2*(1-dir*sl))<=0)return null;
 }
 const stopFill=stop*(1-dir*sl),dist=dir*(entry-stopFill)+f*(entry+stopFill);if(!(dist>0))return null;
 const eq=equity(s),cap=cfg.portfolioRiskPct/100,cost=Math.abs(entry-execRef)+f*entry,lev=card?.leverage??cfg.leverage;
 const available=card?Math.max(0,Math.min(eq,card.available??eq))*lev:eq*lev;
 const maxQty=Math.min(eq*cfg.riskPct/100/(dist+cost*cfg.riskPct/100),(eq*cap-reserve(s)-(card?riskPending(exclude):0))/(dist+cost*cap),(available-exposure(s)-(card?nominalPending(exclude):0))/(entry+cost*lev));
 let qty=maxQty;if(card&&card.allocation!==null){const margin=card.allocation==='fixed'?card.amount:card.available*card.amount/100;qty=margin*lev/entry;if(qty>maxQty+1e-9)return null;}
 if(!(qty>0&&qty*entry>=cfg.minNotional))return null;
 return {stop,tp1,tp2,exitRule,qty,dist};
 }
 candidates.push(...Object.values(pending));
 candidates.sort((a,b)=>(b.confidence??0)-(a.confidence??0)||String(a.symbol).localeCompare(String(b.symbol))||String(a.id).localeCompare(String(b.id)));
 for(const c of candidates){if(typeof c.id!=='string'||!c.id||s.seen[c.id])continue;const limit=c.entryKind==='limit';if(!limit)s.seen[c.id]=now;
  const q=qs[c.symbol],key=keyOf(c);if(stale||input.fundingReady===false||s.locked||s.positions[key]||Object.keys(s.positions).length>=cfg.maxPositions||!quote(q,now,market))continue;
  if(card){const g=slots(c,limit?c.id:null);if(!g.allowed||!gateAI(c)||Object.keys(s.positions).length+pendingValues().filter(x=>x.id!==c.id).length>=cfg.maxPositions){skip(!g.allowed?g.reason:'AI puanı veya pozisyon sınırı');continue;}}
  if(![-1,1].includes(c.side)||!Number.isSafeInteger(c.signalAt)||!Number.isSafeInteger(c.entryAt)||c.signalAt<s.start||c.entryAt<c.signalAt||c.entryAt>now||(!limit&&now-c.entryAt>90000)||q.exchangeAt<c.entryAt||!finite(c.confidence)||c.confidence<0||c.confidence>100)continue;
  const dir=c.side,ref=dir===1?q.ask:q.bid;
  if(limit){
    if(dir*((dir===1?q.bid:q.ask)-c.stop)<=0||dir*(ref-c.tp1)>=0){delete pending[c.id];s.seen[c.id]=now;continue;}
    if(dir*(ref-c.limit)>0)continue;
    delete pending[c.id];s.seen[c.id]=now;
  }
  const slipped=ref*(1+dir*sl),entry=limit?(dir===1?Math.min(c.limit,slipped):Math.max(c.limit,slipped)):slipped,z=dimensions(c,entry,dir===1?q.bid:q.ask,limit?c.id:null);if(!z){skip('Teminat, stop veya hedef sınırı');continue;}const {stop,tp1,tp2,qty,dist,exitRule}=z;const commission=qty*entry*f;s.cash-=commission;s.fees+=commission;s.slippage+=qty*Math.abs(entry-ref);
  const p={id:s.id+'|'+c.id,...(card?{positionKey:key,cardPolicy:true,exitRule}:{}),sym:c.symbol,tf:c.tf||'',direction:dir===1?'LONG':'SHORT',side:dir,mode:'PAPER',entryKind:limit?'limit':'market_after_confirmation',entryReference:c.entryReference??(limit?c.limit:null),status:'OPEN',signalTs:c.signalAt,entryTs:now,entry,initSl:stop,sl:stop,tp1,tp2,rr:dir*(tp2-entry)/Math.abs(entry-stop),confidence:c.confidence,reasons:c.reasons||[],qty,remQty:qty,riskCash:qty*dist,mark:dir===1?q.bid:q.ask,lastPrice:dir===1?q.bid:q.ask,realizedPnl:-commission,unrealPnl:dir*((dir===1?q.bid:q.ask)-entry)*qty,tp1Hit:false,beActive:false,tp1Ts:null,exitTs:null,funding:0,fees:commission,slippage:qty*Math.abs(entry-ref),fundingApplied:[],fills:[{kind:'ENTRY',at:now,price:entry,ref,qty,fee:commission,exchangeAt:q.exchangeAt,receivedAt:q.receivedAt,...(q.historical?{timePrecision:'CANDLE'}:{})}]};
  s.positions[key]=p;event(s,{kind:'ENTRY',at:now,id:p.id,symbol:p.sym,price:entry});lock(s);
 }
 // Expired candidate IDs cannot be replayed, so retain a modest recent set.
 for(const [id,at]of Object.entries(s.seen))if(now-at>7*DAY)delete s.seen[id];lock(s);return s;
}
return {version,defaults,config,create,quote,equity,reserve,exposure,advance};});

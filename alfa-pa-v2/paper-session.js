/* Alpha PA v2 paper execution. No real exchange orders, closed signal + current executable quote. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaAlfaPaperV2=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const DAY=86400000,BASE=900000,version=2;
const finite=Number.isFinite;
const defaults={initial:1000,riskPct:1,portfolioRiskPct:5,leverage:2,maxPositions:5,maxDailyLossPct:5,feePct:.05,slipPct:.02,tp1Pct:90,minFinalRR:2,minNotional:10,moveBE:true};
function config(user={}){const c={...defaults,...user};const bounded=(k,a,b)=>finite(c[k])&&c[k]>=a&&c[k]<=b;if(!bounded('initial',100,1000000)||!bounded('riskPct',.1,1)||!bounded('portfolioRiskPct',.1,5)||c.portfolioRiskPct<c.riskPct||!bounded('leverage',1,2)||!Number.isInteger(c.maxPositions)||!bounded('maxPositions',1,5)||!bounded('maxDailyLossPct',.1,5)||!bounded('feePct',.01,1)||!bounded('slipPct',0,1)||!bounded('tp1Pct',10,95)||!bounded('minFinalRR',2,5)||!bounded('minNotional',10,1000))throw Error('Sanal risk ayarı geçersiz');return c;}
function create(id,at,user={}){if(typeof id!=='string'||!id||!Number.isSafeInteger(at))throw Error('Oturum kimliği/zamanı geçersiz');const cfg=config(user);return {version,id,cfg,start:at,lastAt:at,cash:cfg.initial,day:Math.floor(at/DAY),dayStart:cfg.initial,locked:false,peak:cfg.initial,maxDdPct:0,positions:{},ledger:[],seen:{},lastFundingAt:{},fundingHealth:{},fees:0,slippage:0,events:[]};}
function quote(q,now){return q?.source==='BINANCE_USDM'&&[q.bid,q.ask,q.exchangeAt,q.receivedAt].every(finite)&&q.bid>0&&q.ask>=q.bid&&q.exchangeAt<=q.receivedAt&&q.receivedAt<=now&&now-q.exchangeAt<=15000&&now-q.receivedAt<=10000;}
function mark(p){return p.mark??p.entry;}
function equity(s){return s.cash+Object.values(s.positions).reduce((a,p)=>a+p.side*p.remQty*(mark(p)-p.entry),0);}
function reserve(s){const f=s.cfg.feePct/100,sl=s.cfg.slipPct/100;return Object.values(s.positions).reduce((a,p)=>{const stop=p.sl*(1-p.side*sl);return a+p.remQty*(Math.max(0,p.side*(p.entry-stop))+f*(p.entry+stop));},0);}
function exposure(s){return Object.values(s.positions).reduce((a,p)=>a+p.remQty*mark(p),0);}
function lock(s){const e=equity(s);if(e<=s.dayStart*(1-s.cfg.maxDailyLossPct/100))s.locked=true;s.peak=Math.max(s.peak,e);s.maxDdPct=Math.max(s.maxDdPct,100*(s.peak-e)/Math.max(1e-9,s.peak));}
function event(s,e){s.events.push(e);if(s.events.length>200)s.events.splice(0,s.events.length-200);}
function close(s,p,qty,ref,at,reason,q){const f=s.cfg.feePct/100,k=s.cfg.slipPct/100,price=ref*(1-p.side*k),fee=qty*price*f,gross=p.side*(price-p.entry)*qty,net=gross-fee;s.cash+=net;s.fees+=fee;s.slippage+=qty*Math.abs(price-ref);p.realizedPnl+=net;p.fees=(p.fees||0)+fee;p.slippage=(p.slippage||0)+qty*Math.abs(price-ref);p.remQty-=qty;p.fills.push({kind:reason,at,price,ref,qty,fee,exchangeAt:q.exchangeAt,receivedAt:q.receivedAt});event(s,{kind:reason,at,symbol:p.sym,id:p.id,price,net});
 if(p.remQty<=p.qty*1e-9){p.remQty=0;p.status='CLOSED';p.exitTs=at;p.exitPrice=price;p.closeReason=reason==='TP2'?'TP2_TARGET':p.beActive?'BE_STOP':'STOP_LOSS';p.unrealPnl=0;s.ledger.push({...p});delete s.positions[p.sym];}}
function advance(old,input){
 if(old?.version!==version||!Number.isSafeInteger(input?.now)||input.now<old.lastAt||input.market!=='BINANCE_USDM')throw Error('Oturum veya veri zamanı geçersiz');const now=input.now,s=JSON.parse(JSON.stringify(old)),cfg=config(s.cfg),f=cfg.feePct/100,sl=cfg.slipPct/100,qs=input.quotes||{},fund=input.funding||{};s.lastAt=now;
 // Repeated reads stay idempotent. Actual settled funding only; no estimated missing rate.
 for(const p of [...Object.values(s.positions),...s.ledger]){for(const x of fund[p.sym]||[]){const at=+x.fundingTime,rate=+x.fundingRate,m=+x.markPrice;if(!finite(at)||!finite(rate)||!(m>0)||at<=p.entryTs||at>now||(p.exitTs!==null&&at>=p.exitTs)||p.fundingApplied.includes(at))continue;const before=p.fills.filter(fill=>fill.at<=at&&fill.kind!=='ENTRY').reduce((a,fill)=>a+fill.qty,0),qty=Math.max(0,p.qty-before),cost=-p.side*qty*m*rate;s.cash+=cost;p.realizedPnl+=cost;p.funding+=cost;p.fundingApplied.push(at);event(s,{kind:'FUNDING',at,symbol:p.sym,id:p.id,net:cost});}}
 const day=Math.floor(now/DAY);if(day!==s.day){s.day=day;s.dayStart=equity(s);s.locked=false;}
 let stale=false;
 for(const p of Object.values(s.positions)){const q=qs[p.sym];if(!quote(q,now)){stale=true;continue;}const exitRef=p.side===1?q.bid:q.ask;p.mark=exitRef;p.lastPrice=exitRef;p.unrealPnl=p.side*(exitRef-p.entry)*p.remQty;
  if(p.side*(exitRef-p.sl)<=0){close(s,p,p.remQty,exitRef,now,'STOP',q);continue;}
  if(!p.tp1Hit&&p.side*(exitRef-p.tp1)>=0){const before=p.realizedPnl;close(s,p,Math.min(p.remQty,p.qty*cfg.tp1Pct/100),exitRef,now,'TP1',q);p.tp1Hit=true;p.tp1Ts=now;p.tp1Pnl=p.realizedPnl-before;if(cfg.moveBE){p.sl=p.entry;p.beActive=true;}}
  if(s.positions[p.sym]&&p.side*(exitRef-p.tp2)>=0){close(s,p,p.remQty,exitRef,now,'TP2',q);continue;}
  p.unrealPnl=p.side*(exitRef-p.entry)*p.remQty;
 }
 lock(s);
 const pending=s.pendingLimits||(s.pendingLimits={}),candidates=[];
 for(const [id,c] of Object.entries(pending))if(!Number.isSafeInteger(c.expiry)||now>=c.expiry){delete pending[id];s.seen[id]=now;}
 for(const c of (Array.isArray(input.candidates)?input.candidates:[])){
   if(!c||typeof c.id!=='string'||!c.id||s.seen[c.id]||!/^([A-Z0-9]{2,25})USDT$/.test(c.symbol))continue;
   if(c.entryKind==='limit'){
     if(![-1,1].includes(c.side)||!finite(c.limit)||c.limit<=0||!Number.isSafeInteger(c.entryAt)||!Number.isSafeInteger(c.signalAt)||c.signalAt<s.start||c.entryAt<c.signalAt||c.entryAt>now||now-c.entryAt>90000||!Number.isSafeInteger(c.expiry)||c.expiry<=now||c.expiry-c.entryAt>7*DAY)continue;
     if(!pending[c.id]&&Object.keys(pending).length<256)pending[c.id]=c;
   } else if(c.entryKind==null||c.entryKind==='market_after_confirmation')candidates.push(c);
 }
 candidates.push(...Object.values(pending));
 candidates.sort((a,b)=>(b.confidence??0)-(a.confidence??0)||String(a.symbol).localeCompare(String(b.symbol))||String(a.id).localeCompare(String(b.id)));
 for(const c of candidates){if(typeof c.id!=='string'||!c.id||s.seen[c.id])continue;const limit=c.entryKind==='limit';if(!limit)s.seen[c.id]=now;
  const q=qs[c.symbol];if(stale||input.fundingReady===false||s.locked||s.positions[c.symbol]||Object.keys(s.positions).length>=cfg.maxPositions||!quote(q,now))continue;
  if(![-1,1].includes(c.side)||!Number.isSafeInteger(c.signalAt)||!Number.isSafeInteger(c.entryAt)||c.signalAt<s.start||c.entryAt<c.signalAt||c.entryAt>now||(!limit&&now-c.entryAt>90000)||q.exchangeAt<c.entryAt||!finite(c.confidence)||c.confidence<0||c.confidence>100)continue;
  const dir=c.side,ref=dir===1?q.ask:q.bid;
  if(limit){
    if(dir*((dir===1?q.bid:q.ask)-c.stop)<=0||dir*(ref-c.tp1)>=0){delete pending[c.id];s.seen[c.id]=now;continue;}
    if(dir*(ref-c.limit)>0)continue;
    delete pending[c.id];s.seen[c.id]=now;
  }
  const slipped=ref*(1+dir*sl),entry=limit?(dir===1?Math.min(c.limit,slipped):Math.max(c.limit,slipped)):slipped,stop=c.stop,tp1=c.tp1,tp2=c.tp2,stopFill=stop*(1-dir*sl),dist=dir*(entry-stopFill)+f*(entry+stopFill);
  if(![entry,stop,tp1,tp2,dist].every(finite)||Math.min(entry,stop,tp1,tp2)<=0||!(dir*(entry-stop)>0&&dir*(tp1-entry)>0&&dir*(tp2-tp1)>0&&dist>0))continue;
  const net2=dir*(tp2*(1-dir*sl)-entry)-f*(entry+tp2*(1-dir*sl)),net1=dir*(tp1*(1-dir*sl)-entry)-f*(entry+tp1*(1-dir*sl));
  if(dir*(tp2-entry)/Math.abs(entry-stop)<cfg.minFinalRR||net1<=0||net2<=0)continue;
  const eq=equity(s),cap=cfg.portfolioRiskPct/100,cost=Math.abs(entry-(dir===1?q.bid:q.ask))+f*entry,qty=Math.min(eq*cfg.riskPct/100/(dist+cost*cfg.riskPct/100),(eq*cap-reserve(s))/(dist+cost*cap),(eq*cfg.leverage-exposure(s))/(entry+cost*cfg.leverage));
  if(!(qty>0&&qty*entry>=cfg.minNotional))continue;const commission=qty*entry*f;s.cash-=commission;s.fees+=commission;s.slippage+=qty*Math.abs(entry-ref);
  const p={id:s.id+'|'+c.id,sym:c.symbol,tf:c.tf||'',direction:dir===1?'LONG':'SHORT',side:dir,mode:'PAPER',entryKind:limit?'limit':'market_after_confirmation',entryReference:c.entryReference??(limit?c.limit:null),status:'OPEN',signalTs:c.signalAt,entryTs:now,entry,initSl:stop,sl:stop,tp1,tp2,rr:dir*(tp2-entry)/Math.abs(entry-stop),confidence:c.confidence,reasons:c.reasons||[],qty,remQty:qty,riskCash:qty*dist,mark:dir===1?q.bid:q.ask,lastPrice:dir===1?q.bid:q.ask,realizedPnl:-commission,unrealPnl:dir*((dir===1?q.bid:q.ask)-entry)*qty,tp1Hit:false,beActive:false,tp1Ts:null,exitTs:null,funding:0,fees:commission,slippage:qty*Math.abs(entry-ref),fundingApplied:[],fills:[{kind:'ENTRY',at:now,price:entry,ref,qty,fee:commission,exchangeAt:q.exchangeAt,receivedAt:q.receivedAt}]};
  s.positions[c.symbol]=p;event(s,{kind:'ENTRY',at:now,id:p.id,symbol:p.sym,price:entry});lock(s);
 }
 // Expired candidate IDs cannot be replayed, so retain a modest recent set.
 for(const [id,at]of Object.entries(s.seen))if(now-at>7*DAY)delete s.seen[id];lock(s);return s;
}
return {version,defaults,config,create,quote,equity,reserve,exposure,advance};});

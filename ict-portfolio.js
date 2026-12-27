// Research/paper only. ICT shared capital allocator and optional BTC regime router.
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./ict-model.js'):root.PusulaICT);if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaICTPortfolio=api;})(globalThis,function(ict){
'use strict';
const H=3600000,D=24*H,W=7*D;
function weeklyContexts(rows,unit){const map=new Map();let g=null;for(const r of rows){const t=Math.floor((r[0]+3*D)/W)*W-3*D;if(!g||g.start!==t){g={start:t,end:t+W,open:r[1],close:r[4],high:r[2],low:r[3],count:0,valid:r[0]===t};map.set(t,g);}if(r[0]!==t+g.count*unit)g.valid=false;g.count++;g.close=r[4];g.high=Math.max(g.high,r[2]);g.low=Math.min(g.low,r[3]);}return at=>{const end=Math.floor((at+3*D)/W)*W-3*D,x=map.get(end-W);return x?.valid&&x.count===W/unit?{start:x.start,end:x.end,open:x.open,close:x.close,high:x.high,low:x.low,direction:Math.sign(x.close-x.open)}:null;};}

function regimeAt(btc,signal,unit=H){
 const t=Math.floor(signal/unit)*unit-unit,a=btc.get(t),b=btc.get(t-30*D);
 if(!(a>0&&b>0))return null;
 const change=a-b;return change>b*.05?'2022':change< -b*.05?'ob':'cash';
}
const GRID_HOURS=Object.freeze({'5m':1/12,'15m':.25,'30m':.5,'1h':1,'2h':2,'4h':4,'6h':6,'1d':24,'1w':168});
const GRID_MODELS=Object.freeze(['2022','ob','breaker','ote','silver']);
function frameHours(frame){if(frame==='card:all')return [.25,.5,1,2,4,6,12,24];if(frame==='card:12h')return [12];if(typeof frame==='string'&&frame.startsWith('card:'))return frameHours(frame.slice(5));if(frame==='all')return Object.values(GRID_HOURS).filter(h=>h>=.25);if(frame==='12h')return [12];if(!GRID_HOURS[frame])throw Error('Bilinmeyen zaman');return [GRID_HOURS[frame]];}
function modelKeys(model){if(model==='all')return GRID_MODELS;if(!GRID_MODELS.includes(model))throw Error('Bilinmeyen ICT modeli');return [model];}
function baseUnit(frame){if(frame==='all'||typeof frame==='string'&&frame.startsWith('card:'))return 300000;const low=Math.min(...frameHours(frame))*H;return Math.min(H,low);}
function warmDays(frame){return Math.ceil(Math.max(38,38*Math.max(...frameHours(frame))/24));}
function clipWarm(raw,from){let l=0,h=raw.length;while(l<h){const m=(l+h)>>1;if(raw[m][0]<from)l=m+1;else h=m;}return l?raw.slice(l):raw;}
// Higher-timeframe warm-up uses actual native exchange candles, never fabricated lower bars.
function baseWarmDays(c){return (c.tf==='all'||c.tf==='card:all')?Math.max(c.portfolioMode==='auto'?32:15,c.smc?.fibEvidence?180:0,c.smc?.htfRange?65:0,c.smc?.myBias||c.smc?.klIpda?60:0):warmDays(c.tf);}
async function gridSources(read,symbol,start,end,signal,old={},needDays=false){
 async function get(u,tf,days,prior){const begin=Math.floor((start-days*D)/u)*u,stop=Math.floor(end/u)*u,out=prior?.length?[...prior]:[];
 for(let t=out.length?+out.at(-1)[0]+u:begin;t<stop;){const until=Math.min(stop,t+1500*u),r=await read('/klines',{symbol,interval:tf,startTime:t,endTime:until-1,limit:1500},signal);if(!Array.isArray(r))throw Error(symbol+' '+tf+' zaman kaynağı eksik');if(!r.length){if(out.length)throw Error(symbol+' '+tf+' zaman kaynağı eksik');t=until;continue;}for(const row of r){const v=row.map(Number);if(!out.length&&v[0]>t&&v[0]%u===0)t=v[0];if(v[0]!==t||v[0]>=until||v[6]!==v[0]+u-1||!v.slice(0,7).every(Number.isFinite)||!(v[3]>0&&v[3]<=Math.min(v[1],v[4])&&v[2]>=Math.max(v[1],v[4])))throw Error(symbol+' '+tf+' kapanmış aralık doğrulanamadı');out.push(v);t+=u;}}
 return out;}
 const [hours,days]=await Promise.all([get(H,'1h',266,old.hours),needDays?get(D,'1d',1280,old.days):null]);return {hours,days};
}
function candidates(data,btc,settings){
 const grid=settings.gridV2===true,eight=!grid&&settings.portfolioMode==='all8',unit=grid?settings.baseMs:eight?900000:H,auto=grid?settings.portfolioMode==='auto':!eight&&settings.portfolioMode!=='shared',map=new Map((btc||[]).map(r=>[r[0],r[4]])),cfg=auto?{...settings,baseMs:unit,gate:false,pivot:3,entry:'edge',rrMin:2,partial:0,moveBE:false,timeFirst:true}:{...settings,baseMs:unit,partial:grid&&(settings.portfolioMode==='fixed'||settings.cardNativeMode==='fixed')?settings.partial:0,moveBE:grid&&(settings.portfolioMode==='fixed'||settings.cardNativeMode==='fixed')?settings.moveBE:false},bySym=new Map(),all=[];
 const oldFive=grid&&cfg.observedGrid&&Object.keys(cfg.observedGrid.lanes||{}).some(k=>k.split('|')[1]===String(1/12));
 const hoursList=grid?(settings.tf==='all'&&oldFive?[1/12,...frameHours(settings.tf)]:frameHours(settings.tf).filter(h=>h>=.25||oldFive)):eight?(settings.model==='silver'?[.25]:[.25,.5,1,2,4,6,12,24]):auto?([2,4,6].includes(settings.regimeHours)?[settings.regimeHours]:[2,4,6]):[settings.barsPerSignal];
 if(!grid&&!eight&&hoursList.some(h=>![1,2,4,6].includes(h)))throw Error('Ortak kasa 1/2/4/6 saatlik kapanmış mumlarda çalışır.');
 if(auto&&!map.size)throw Error('Otomatik BTC rejimi için BTC verisi gerekli.');
 for(const [sym,d] of [...data].sort(([a],[b])=>a.localeCompare(b))){
  const events=[],zones=[],zoneRecords=[],pending=[],coverage={},weekly=eight||grid?weeklyContexts(d.rows,unit):null;let bias=auto?regimeAt(map,cfg.end,unit):null;
  for(const hours of hoursList)for(const model of (grid?modelKeys(settings.model).filter(k=>!settings.allowedModels||settings.allowedModels.includes(k)):auto?['2022','ob']:[settings.model||'2022'])){
   const comparisonRows=(settings.smc?.htfSmt||settings.smc?.mqSwingSmt)?(sym==='BTCUSDT'?(data.get('ETHUSDT')?.rows||settings.smtEthRows):btc):undefined;
   const warmDays=grid?Math.max(8,Math.ceil(38*hours/24),cfg.smc?.fibEvidence?180:0,cfg.smc?.htfRange?65:0,cfg.smc?.myBias||cfg.smc?.klIpda?60:0):null;
   const coarse=grid&&hours>=1&&unit<H&&Array.isArray(d.sources?.hours),signalUnit=coarse?H:unit;
   const useRows=coarse?d.sources.hours:d.rows,raw=grid?clipWarm(useRows,settings.start-warmDays*D):d.rows;
   const peer=coarse?((sym==='BTCUSDT'?data.get('ETHUSDT')?.sources?.hours||settings.smtEthHours:data.get('BTCUSDT')?.sources?.hours||settings.smtBtcHours)??[]):comparisonRows;
   if(grid&&!coverage[hours]){const duration=raw.length?(raw.at(-1)[0]+signalUnit-raw[0][0]):0;coverage[hours]={warmup:duration<31*hours*H,sourceMs:signalUnit,executionMs:unit};}
   const r=ict.run(raw,d.f,{...cfg,...(grid&&cfg.smc?{smc:{...cfg.smc,klIpda:hours===2&&cfg.smc.klIpda,ynNested:[2,4,6].includes(hours)&&cfg.smc.ynNested}}:{}),baseMs:signalUnit,...(coarse?{executionRows:d.rows,executionMs:unit}:{}),...(cfg.observedGrid?{observedGrid:{...cfg.observedGrid,...(hours<.25?{captureAt:-1}:{}),accepted:cfg.observedGrid.lanes[[sym,hours,model].join('|')]||{}}}:{}),barsPerSignal:hours*H/signalUnit,model,recoveryQuotes:(cfg.recoveryQuotes||[]).flatMap(q=>q.prices?.[sym]?[{at:q.at,...q.prices[sym]}]:[]),spreadObservations:d.spreads,target:auto?(model==='2022'?'liquidity':'fixed'):settings.target,comparisonRows:grid&&peer?clipWarm(peer,settings.start-warmDays*D):peer});
   if(!auto)bias=r.bias;const isEligible=p=>{if(!auto)return true;const regime=regimeAt(map,p.signal??p.t,unit);return regime===model;};
   for(const p of [...r.ledger,...(r.open?[r.open]:[])])if(isEligible(p))all.push({...p,sym,hours,...(weekly?{weekly:weekly(p.signal)}:{})});
   for(const p of r.events.filter(p=>p.type==='FVG_ORDER'?isEligible(p):['SSL_SWEEP','BSL_SWEEP','MSS','BOS','CHOCH','CISD','SMT','SMT_SWING','PO3_ACCUMULATION','PO3_MANIPULATION','PO3_DISTRIBUTION','PO3_INVALIDATED','PO3_EXPIRED'].includes(p.type)&&(!auto||(grid?isEligible(p):regimeAt(map,p.t,unit)===model))))events.push({...p,hours,model});
   if(r.pending&&isEligible(r.pending))pending.push({...r.pending,hours,...(weekly?{weekly:weekly(r.pending.signal)}:{})});
   if(grid||eight||settings.smc?.quality||settings.smc?.mqLifecycle||['IFVG','BPR'].includes(settings.smc?.mqZone)||settings.smc?.mqGaps)zones.push(...r.zones.filter(z=>(!auto||(grid?isEligible({...z,t:z.time}):regimeAt(map,z.time,unit)===model))).map(z=>({...z,hours,model})));
   if(r.zoneRecords)zoneRecords.push(...r.zoneRecords.filter(z=>(!auto||(grid?isEligible({...z,t:z.time}):regimeAt(map,z.time,unit)===model))).map(z=>({...z,hours,model})));
  }
  bySym.set(sym,{sym,...(grid?{coverage}:{}),tf:grid?settings.tf==='all'?'Tüm zamanlar':settings.tf:hoursList.length===1?hoursList[0]+'h':eight?'15dk–1G · 8 zaman':'2/4/6h',cfg:{...settings,smtEthRows:undefined,smtEthHours:undefined,smtBtcHours:undefined,observedGrid:undefined,inactiveWindows:undefined,recoveryQuotes:undefined,recoveryFrom:undefined,notional:100},events,zones,...(zoneRecords.length?{zoneRecords:zoneRecords.slice(-200)}:{}),pendings:pending,pending:pending[0]||null,ledger:[],open:null,net:0,bias:auto?(bias==='2022'?1:bias==='ob'?-1:0):bias,asOf:d.rows.at(-1)[0]+unit,...(weekly?{weekly:weekly(d.rows.at(-1)[0]+unit)}:{})});
 }
 return {all,bySym};
}
function allocate(data,all,cfg){
 const unit=cfg.gridV2?cfg.baseMs:cfg.portfolioMode==='all8'?900000:H,risk=cfg.risk??.01,cap=1,maxpos=3,fee=cfg.fee??.0005,initial=cfg.balance??1000,byTime=new Map(),exits=new Map(),prices=new Map(),active=new Map(),partials=new Map(),closed=[],months=new Map();
 for(const [s,d] of data)prices.set(s,new Map(d.rows.map(r=>[r[0],r])));
 const enqueue=(m,t,p)=>{if(!m.has(t))m.set(t,[]);m.get(t).push(p)};
 let skip=0,eq=initial,peak=eq,dd=0,fees=0,fund=0,marked=eq;
 for(const p of all){if((cfg.gridV2||cfg.portfolioMode==='all8')&&p.entryTime<cfg.start){skip++;continue;}const r=prices.get(p.sym)?.get(p.entryTime),e=p.exit==null?null:prices.get(p.sym)?.get(p.exit),q=p.recoveryAt!=null?(cfg.recoveryQuotes||[]).find(x=>x.at===p.recoveryAt)?.prices?.[p.sym]:null,ref=p.entry/(1+(cfg.slip??.0002)*p.side),exref=p.exitPrice/(1-(cfg.slip??.0002)*p.side);
  if(!r||(p.recoveryAt!=null&&(!q||p.exit!==p.recoveryAt||!['GAP_STOP','GAP_TARGET'].includes(p.reason)))||p.side*(p.entry-p.initialStop)<=0||ref<r[3]-1e-8||ref>r[2]+1e-8||(p.exit!=null&&(q?Math.abs(exref-(p.side===1?q.bid:q.ask))>1e-8:(!e||exref<e[3]-1e-8||exref>e[2]+1e-8)))){skip++;continue;}
  if(p.ynStage&&Array.isArray(p.stageFills)){let bad=false;for(const f of p.stageFills){const b=prices.get(p.sym)?.get(f.t),ref=f.price/(1-(cfg.slip??.0002)*p.side);if(!b||f.t<=p.entryTime||(p.exit!=null&&f.t>p.exit)||!(f.fraction>0&&f.fraction<=.5)||ref<b[3]-1e-8||ref>b[2]+1e-8){bad=true;break;}}if(bad){skip++;continue;}for(const f of p.stageFills)enqueue(partials,f.t,{p,f});}
  enqueue(byTime,p.entryTime,p);if(p.exit!=null)enqueue(exits,p.recoveryAt!=null?Math.floor(p.exit/unit)*unit:p.exit,p);
 }
 const settleExits=t=>{for(const p of exits.get(t)||[]){const z=active.get(p.sym);if(z?.p!==p)continue;active.delete(p.sym);const f=fee*z.rem*p.exitPrice,gross=p.side*z.rem*(p.exitPrice-p.entry);eq+=gross-f;fees+=f;closed.push({...p,qty:z.qty,remaining:z.rem,commission:z.fee+f+z.partialFees,fee:z.fee,gross:gross+z.partialGross,fund:z.fund,net:gross+z.partialGross+z.fund-z.fee-f-z.partialFees});}};
 for(let t=Math.floor(cfg.start/unit)*unit;t<cfg.end;t+=unit){
  for(const z of active.values()){
   const d=data.get(z.p.sym),r=prices.get(z.p.sym).get(t);if(!r)throw Error('Ortak kasa için eksik mum: '+z.p.sym);
   const amount=-z.p.side*z.rem*(d.fm?.[t]??((d.f[t]||0)*r[1]));eq+=amount;z.fund+=amount;fund+=amount;
  }
  // Do not spend proceeds from exits later in the same candle.
  let mark=eq,gross=0;
  for(const z of active.values()){const o=prices.get(z.p.sym).get(t)[1];mark+=z.p.side*z.rem*(o-z.p.entry);gross+=z.rem*o;}
  const ev=(byTime.get(t)||[]).sort((a,b)=>(a.ynAdxPenalty??0)-(b.ynAdxPenalty??0)||a.sym.localeCompare(b.sym)||a.hours-b.hours);
  for(const p of ev){
   if(active.size>=maxpos||active.has(p.sym)||mark<=0){skip++;continue;}
   const dist=Math.abs(p.entry-p.initialStop);
   if(dist/p.entry<.0005){skip++;continue;}
   const qty=Math.min(mark*risk/dist,Math.max(0,mark*cap-gross)*.98/p.entry);
   if(qty*p.entry<10){skip++;continue;}
   const f=qty*p.entry*fee;eq-=f;fees+=f;mark-=f;gross+=qty*p.entry;
   active.set(p.sym,{p,qty,rem:qty,fund:0,fee:f,partialGross:0,partialFees:0});
  }
  for(const {p,f} of partials.get(t)||[]){const z=active.get(p.sym);if(z?.p!==p)continue;const q=Math.min(z.rem,z.qty*f.fraction),cost=q*f.price*fee,gross=p.side*q*(f.price-p.entry);z.rem-=q;z.partialGross+=gross;z.partialFees+=cost;eq+=gross-cost;fees+=cost;}
  settleExits(t);
  marked=eq;
  for(const z of active.values()){const r=prices.get(z.p.sym).get(t);marked+=z.p.side*z.rem*(r[4]-z.p.entry)-fee*z.rem*r[4];}
  peak=Math.max(peak,marked);dd=Math.max(dd,peak>0?(peak-marked)/peak:0);
  months.set(new Date(t).toISOString().slice(0,7),marked);
 }
 if((exits.get(cfg.end)||[]).some(p=>p.recoveryAt!=null)){for(const z of active.values()){const d=data.get(z.p.sym),amount=-z.p.side*z.rem*(d.fm?.[cfg.end]||0);eq+=amount;z.fund+=amount;fund+=amount;}settleExits(cfg.end);marked=eq;for(const z of active.values()){const spot=(cfg.recoveryQuotes||[]).filter(q=>q.at>=cfg.end&&q.prices?.[z.p.sym]).at(-1)?.prices[z.p.sym],px=spot?(z.p.side===1?spot.bid:spot.ask):prices.get(z.p.sym).get(cfg.end-unit)?.[4];if(Number.isFinite(px))marked+=z.p.side*z.rem*(px-z.p.entry)-fee*z.rem*px;}peak=Math.max(peak,marked);dd=Math.max(dd,peak>0?(peak-marked)/peak:0);}
 const open=[...active.values()].map(z=>({...z.p,qty:z.qty,remaining:z.rem,commission:z.fee+z.partialFees,fee:z.fee,fund:z.fund,net:z.partialGross-z.partialFees}));
 return {closed,open,marked,initial,balance:eq,net:marked-initial,dd,skip,fees,fund,months:[...months]};
}
function run(data,btc,cfg){
 const {all,bySym}=candidates(data,btc,cfg),portfolio=allocate(data,all,cfg);
 for(const p of portfolio.closed){const r=bySym.get(p.sym);r.ledger.push(p);r.net+=p.net;}
 for(const p of portfolio.open)bySym.get(p.sym).open=p;
 return {snapshots:bySym,portfolio};
}
function fixedGrid(data,btc,cfg){
 const {all,bySym}=candidates(data,btc,cfg);
 const byEntry=all.filter(p=>p.entryTime>=cfg.start).sort((a,b)=>a.entryTime-b.entryTime||a.hours-b.hours||a.model.localeCompare(b.model));
 const occupied=new Map();
 for(const p of byEntry){if(p.entryTime<=(occupied.get(p.sym)??-Infinity))continue;const r=bySym.get(p.sym);occupied.set(p.sym,p.exit??Infinity);if(p.exit==null)r.open=p;else{r.ledger.push(p);r.net+=p.net;}}
 for(const r of bySym.values())r.cfg.notional=cfg.notional;
 return {snapshots:bySym,portfolio:null};
}
function manualMarketClose(snapshots,portfolio,{now,since,quotes,funding,config={}}){
 if(!(snapshots instanceof Map)||!Number.isSafeInteger(now)||!Number.isSafeInteger(since)||since>now||!funding)throw Error('Doğrulanmış ICT oturumu ve fonlama gerekli.');
 const fee=config.fee??.0005,slip=config.slip??.0002,valid=q=>q?.source==='BINANCE_USDM'&&[q.bid,q.ask,q.exchangeAt,q.receivedAt].every(Number.isFinite)&&q.bid>0&&q.ask>=q.bid&&q.exchangeAt<=q.receivedAt&&q.receivedAt<=now&&now-q.exchangeAt<=15000&&now-q.receivedAt<=10000;
 const positions=r=>r.opens||(r.open?[r.open]:[]);
 for(const [sym,r]of snapshots)if(positions(r).length&&(!valid(quotes?.[sym])||!Array.isArray(funding[sym])))throw Error('Güncel ICT market kotasyonu veya fonlama eksik.');
 const next=new Map(JSON.parse(JSON.stringify([...snapshots])));let addedFees=0,addedFunding=0;
 for(const [sym,r]of next){
  for(const p of positions(r)){
   const rem=p.remaining??p.rem??p.qty;if(![-1,1].includes(p.side)||!(p.entry>0&&p.qty>=rem&&rem>0&&Number.isFinite(p.fund)&&Number.isFinite(p.fee))||!(p.entryTime<=now))throw Error('ICT açık pozisyon kaydı geçersiz.');
   const q=quotes[sym],ref=p.side===1?q.bid:q.ask,exitPrice=ref*(1-p.side*slip),exitFee=rem*exitPrice*fee,gross=p.side*rem*(exitPrice-p.entry);let extra=0;const seen=new Set();for(const item of funding[sym]){const t=Number(item.fundingTime),rate=Number(item.fundingRate),mark=Number(item.markPrice);if(!Number.isFinite(t)||!Number.isFinite(rate)||!(mark>0)||seen.has(t)||t<since||t<=p.entryTime||t>now)continue;seen.add(t);extra+=-p.side*rem*mark*rate;}
   let net,commission,fullGross;
   if(portfolio?.cardPolicy){if(!Number.isFinite(p.net)||!Number.isFinite(p.commission))throw Error('ICT kart muhasebesi eksik.');net=p.net+gross-exitFee+extra;commission=p.commission+exitFee;fullGross=net+commission-p.fund-extra;p.realized=net;p.fees=commission;p.funding=p.fund+extra;p.rem=0;p.exitAt=now;p.exitReason='MANUAL_MARKET';p.fills=[...(p.fills||[]),{at:now,kind:'MANUAL_MARKET',price:exitPrice,q:rem,fee:exitFee,ref,exchangeAt:q.exchangeAt,receivedAt:q.receivedAt}];}
   else if(portfolio){const partialFee=p.commission-p.fee;if(!Number.isFinite(partialFee)||!Number.isFinite(p.net))throw Error('ICT portföy muhasebesi eksik.');fullGross=gross+p.net+partialFee;commission=p.commission+exitFee;net=fullGross+p.fund+extra-commission;}
   else{fullGross=gross+(p.partialGross||0);commission=p.fee+(p.partialFee||0)+exitFee;net=fullGross+p.fund+extra-commission;}
   addedFees+=exitFee;addedFunding+=extra;r.ledger.push({...p,sym,exit:now,exitPrice,remaining:0,net,commission,gross:fullGross,fund:p.fund+extra,reason:'MANUAL_MARKET',timePrecision:'QUOTE',manualMarket:{ref,exchangeAt:q.exchangeAt,receivedAt:q.receivedAt}});
  }
  r.open=null;r.opens=[];r.pending=null;r.pendings=[];r.net=r.ledger.reduce((total,p)=>total+p.net,0);
 }
 let wallet=null;if(portfolio){wallet=JSON.parse(JSON.stringify(portfolio));wallet.open=[];wallet.closed=[...next.values()].flatMap(r=>r.ledger);wallet.fees+=addedFees;wallet.fund+=addedFunding;wallet.net=wallet.closed.reduce((a,p)=>a+p.net,0);wallet.marked=wallet.balance=wallet.initial+wallet.net;const months=new Map(wallet.months||[]);months.set(new Date(now).toISOString().slice(0,7),wallet.marked);wallet.months=[...months];wallet.manualMarketClosedAt=now;}
 return {snapshots:next,portfolio:wallet,manualMarketClosedAt:now};
}
return {regimeAt,weeklyContexts,candidates,allocate,run,fixedGrid,frameHours,modelKeys,baseUnit,warmDays,baseWarmDays,gridSources,manualMarketClose};
});

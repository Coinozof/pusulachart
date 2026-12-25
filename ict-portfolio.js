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
function candidates(data,btc,settings){
 const eight=settings.portfolioMode==='all8',unit=eight?900000:H,auto=!eight&&settings.portfolioMode!=='shared',map=new Map((btc||[]).map(r=>[r[0],r[4]])),cfg=auto?{...settings,baseMs:H,gate:false,pivot:3,entry:'edge',rrMin:2,partial:0,moveBE:false,timeFirst:true}:{...settings,baseMs:unit,partial:0,moveBE:false},bySym=new Map(),all=[];
 const hoursList=eight?(settings.model==='silver'?[.25]:[.25,.5,1,2,4,6,12,24]):auto?([2,4,6].includes(settings.regimeHours)?[settings.regimeHours]:[2,4,6]):[settings.barsPerSignal];
 if(!eight&&hoursList.some(h=>![1,2,4,6].includes(h)))throw Error('Ortak kasa 1/2/4/6 saatlik kapanmış mumlarda çalışır.');
 if(auto&&!map.size)throw Error('Otomatik BTC rejimi için BTC verisi gerekli.');
 for(const [sym,d] of [...data].sort(([a],[b])=>a.localeCompare(b))){
  const events=[],zones=[],zoneRecords=[],pending=[],weekly=eight?weeklyContexts(d.rows,unit):null;let bias=auto?regimeAt(map,cfg.end,H):null;
  for(const hours of hoursList)for(const model of (auto?['2022','ob']:[settings.model||'2022'])){
   const comparisonRows=(settings.smc?.htfSmt||settings.smc?.mqSwingSmt)?(sym==='BTCUSDT'?(data.get('ETHUSDT')?.rows||settings.smtEthRows):btc):undefined;
   const r=ict.run(d.rows,d.f,{...cfg,barsPerSignal:hours*H/unit,model,spreadObservations:d.spreads,target:auto?(model==='2022'?'liquidity':'fixed'):settings.target,comparisonRows});
   if(!auto)bias=r.bias;const isEligible=p=>!auto||regimeAt(map,p.signal,H)===model;
   for(const p of [...r.ledger,...(r.open?[r.open]:[])])if(isEligible(p))all.push({...p,sym,hours,...(weekly?{weekly:weekly(p.signal)}:{})});
   for(const p of r.events.filter(p=>p.type==='FVG_ORDER'?isEligible(p):['SSL_SWEEP','BSL_SWEEP','MSS','BOS','CHOCH','CISD','SMT','SMT_SWING','PO3_ACCUMULATION','PO3_MANIPULATION','PO3_DISTRIBUTION','PO3_INVALIDATED','PO3_EXPIRED'].includes(p.type)&&(!auto||regimeAt(map,p.t,H)===model)))events.push({...p,hours});
   if(r.pending&&isEligible(r.pending))pending.push({...r.pending,hours,...(weekly?{weekly:weekly(r.pending.signal)}:{})});
   if(eight||settings.smc?.quality||settings.smc?.mqLifecycle||['IFVG','BPR'].includes(settings.smc?.mqZone)||settings.smc?.mqGaps)zones.push(...r.zones.filter(z=>(!auto||regimeAt(map,z.time,H)===model)).map(z=>({...z,hours})));
   if(r.zoneRecords)zoneRecords.push(...r.zoneRecords.filter(z=>(!auto||regimeAt(map,z.time,H)===model)).map(z=>({...z,hours})));
  }
  bySym.set(sym,{sym,tf:hoursList.length===1?hoursList[0]+'h':eight?'15dk–1G · 8 zaman':'2/4/6h',cfg:{...settings,smtEthRows:undefined,notional:100},events,zones,...(zoneRecords.length?{zoneRecords:zoneRecords.slice(-200)}:{}),pendings:pending,pending:pending[0]||null,ledger:[],open:null,net:0,bias:auto?(bias==='2022'?1:bias==='ob'?-1:0):bias,asOf:d.rows.at(-1)[0]+unit,...(weekly?{weekly:weekly(d.rows.at(-1)[0]+unit)}:{})});
 }
 return {all,bySym};
}
function allocate(data,all,cfg){
 const unit=cfg.portfolioMode==='all8'?900000:H,risk=cfg.risk??.01,cap=1,maxpos=3,fee=cfg.fee??.0005,initial=cfg.balance??1000,byTime=new Map(),exits=new Map(),prices=new Map(),active=new Map(),partials=new Map(),closed=[],months=new Map();
 for(const [s,d] of data)prices.set(s,new Map(d.rows.map(r=>[r[0],r])));
 const enqueue=(m,t,p)=>{if(!m.has(t))m.set(t,[]);m.get(t).push(p)};
 let skip=0,eq=initial,peak=eq,dd=0,fees=0,fund=0,marked=eq;
 for(const p of all){if(cfg.portfolioMode==='all8'&&p.entryTime<cfg.start){skip++;continue;}const r=prices.get(p.sym)?.get(p.entryTime),e=p.exit==null?null:prices.get(p.sym)?.get(p.exit),ref=p.entry/(1+(cfg.slip??.0002)*p.side),exref=p.exitPrice/(1-(cfg.slip??.0002)*p.side);
  if(!r||p.side*(p.entry-p.initialStop)<=0||ref<r[3]-1e-8||ref>r[2]+1e-8||(p.exit!=null&&(!e||exref<e[3]-1e-8||exref>e[2]+1e-8))){skip++;continue;}
  if(p.ynStage&&Array.isArray(p.stageFills)){let bad=false;for(const f of p.stageFills){const b=prices.get(p.sym)?.get(f.t),ref=f.price/(1-(cfg.slip??.0002)*p.side);if(!b||f.t<=p.entryTime||(p.exit!=null&&f.t>p.exit)||!(f.fraction>0&&f.fraction<=.5)||ref<b[3]-1e-8||ref>b[2]+1e-8){bad=true;break;}}if(bad){skip++;continue;}for(const f of p.stageFills)enqueue(partials,f.t,{p,f});}
  enqueue(byTime,p.entryTime,p);if(p.exit!=null)enqueue(exits,p.exit,p);
 }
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
  for(const p of exits.get(t)||[]){
   const z=active.get(p.sym);if(z?.p!==p)continue;
   active.delete(p.sym);const f=fee*z.rem*p.exitPrice,gross=p.side*z.rem*(p.exitPrice-p.entry);eq+=gross-f;fees+=f;
   closed.push({...p,qty:z.qty,remaining:z.rem,commission:z.fee+f+z.partialFees,fee:z.fee,gross:gross+z.partialGross,fund:z.fund,net:gross+z.partialGross+z.fund-z.fee-f-z.partialFees});
  }
  marked=eq;
  for(const z of active.values()){const r=prices.get(z.p.sym).get(t);marked+=z.p.side*z.rem*(r[4]-z.p.entry)-fee*z.rem*r[4];}
  peak=Math.max(peak,marked);dd=Math.max(dd,peak>0?(peak-marked)/peak:0);
  months.set(new Date(t).toISOString().slice(0,7),marked);
 }
 const open=[...active.values()].map(z=>({...z.p,qty:z.qty,remaining:z.rem,commission:z.fee+z.partialFees,fee:z.fee,fund:z.fund,net:z.partialGross-z.partialFees}));
 return {closed,open,marked,initial,balance:eq,net:marked-initial,dd,skip,fees,fund,months:[...months]};
}
function run(data,btc,cfg){
 const {all,bySym}=candidates(data,btc,cfg),portfolio=allocate(data,all,cfg);
 for(const p of portfolio.closed){const r=bySym.get(p.sym);r.ledger.push(p);r.net+=p.net;}
 for(const p of portfolio.open)bySym.get(p.sym).open=p;
 return {snapshots:bySym,portfolio};
}
return {regimeAt,weeklyContexts,candidates,allocate,run};
});

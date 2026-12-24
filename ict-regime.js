// Research/paper only. Independent BTC regime router and shared capital allocator.
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./ict-model.js'):root.PusulaICT);if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaICTRegime=api;})(globalThis,function(ict){
'use strict';
const H=3600000,D=24*H;
function regimeAt(btc,signal,unit=H){
 const t=Math.floor(signal/unit)*unit-unit,a=btc.get(t),b=btc.get(t-30*D);
 if(!(a>0&&b>0))return null;
 const change=a-b;return change>b*.05?'2022':change< -b*.05?'ob':'cash';
}
function candidates(data,btc,settings){
 const map=new Map(btc.map(r=>[r[0],r[4]])),cfg={...settings,baseMs:H,gate:false,pivot:3,entry:'edge',rrMin:2,partial:0,moveBE:false,timeFirst:true},bySym=new Map(),all=[];
 for(const [sym,d] of [...data].sort(([a],[b])=>a.localeCompare(b))){
  const events=[],zones=[],zoneRecords=[],pending=[],bias=regimeAt(map,cfg.end,H);
  for(const hours of ([2,4,6].includes(settings.regimeHours)?[settings.regimeHours]:[2,4,6]))for(const model of ['2022','ob']){
   const comparisonRows=(settings.smc?.htfSmt||settings.smc?.mqSwingSmt)?(sym==='BTCUSDT'?(data.get('ETHUSDT')?.rows||settings.smtEthRows):btc):undefined;
   const r=ict.run(d.rows,d.f,{...cfg,barsPerSignal:hours,model,target:model==='2022'?'liquidity':'fixed',comparisonRows});
   const isEligible=p=>regimeAt(map,p.signal,H)===model;
   for(const p of [...r.ledger,...(r.open?[r.open]:[])])if(isEligible(p))all.push({...p,sym,hours});
   for(const p of r.events.filter(p=>p.type==='FVG_ORDER'?isEligible(p):['SSL_SWEEP','BSL_SWEEP','MSS','BOS','CHOCH','CISD','SMT','SMT_SWING','PO3_ACCUMULATION','PO3_MANIPULATION','PO3_DISTRIBUTION','PO3_INVALIDATED','PO3_EXPIRED'].includes(p.type)&&regimeAt(map,p.t,H)===model))events.push({...p,hours});
   if(r.pending&&isEligible(r.pending))pending.push({...r.pending,hours});
   if(settings.smc?.quality||settings.smc?.mqLifecycle||['IFVG','BPR'].includes(settings.smc?.mqZone)||settings.smc?.mqGaps)zones.push(...r.zones.filter(z=>regimeAt(map,z.time,H)===model).map(z=>({...z,hours})));
   if(r.zoneRecords)zoneRecords.push(...r.zoneRecords.filter(z=>regimeAt(map,z.time,H)===model).map(z=>({...z,hours})));
  }
  bySym.set(sym,{sym,tf:[2,4,6].includes(settings.regimeHours)?settings.regimeHours+'h':'2/4/6h',cfg:{...settings,smtEthRows:undefined,notional:100},events,zones,...(zoneRecords.length?{zoneRecords:zoneRecords.slice(-200)}:{}),pendings:pending,pending:pending[0]||null,ledger:[],open:null,net:0,bias:bias==='2022'?1:bias==='ob'?-1:0,asOf:d.rows.at(-1)[0]+H});
 }
 return {all,bySym};
}
function allocate(data,all,cfg){
 const risk=cfg.risk??.01,cap=1,maxpos=3,fee=cfg.fee??.0005,initial=cfg.balance??1000,byTime=new Map(),exits=new Map(),prices=new Map(),active=new Map(),closed=[],months=new Map();
 for(const [s,d] of data)prices.set(s,new Map(d.rows.map(r=>[r[0],r])));
 const enqueue=(m,t,p)=>{if(!m.has(t))m.set(t,[]);m.get(t).push(p)};
 let skip=0,eq=initial,peak=eq,dd=0,fees=0,fund=0,marked=eq;
 for(const p of all){const r=prices.get(p.sym)?.get(p.entryTime),e=p.exit==null?null:prices.get(p.sym)?.get(p.exit),ref=p.entry/(1+(cfg.slip??.0002)*p.side),exref=p.exitPrice/(1-(cfg.slip??.0002)*p.side);
  if(!r||p.side*(p.entry-p.initialStop)<=0||ref<r[3]-1e-8||ref>r[2]+1e-8||(p.exit!=null&&(!e||exref<e[3]-1e-8||exref>e[2]+1e-8))){skip++;continue;}
  enqueue(byTime,p.entryTime,p);if(p.exit!=null)enqueue(exits,p.exit,p);
 }
 for(let t=Math.floor(cfg.start/H)*H;t<cfg.end;t+=H){
  for(const z of active.values()){
   const d=data.get(z.p.sym),r=prices.get(z.p.sym).get(t);if(!r)throw Error('Ortak kasa için eksik mum: '+z.p.sym);
   const amount=-z.p.side*z.qty*(d.fm?.[t]??((d.f[t]||0)*r[1]));eq+=amount;z.fund+=amount;fund+=amount;
  }
  // Do not spend proceeds from exits later in the same candle.
  let mark=eq,gross=0;
  for(const z of active.values()){const o=prices.get(z.p.sym).get(t)[1];mark+=z.p.side*z.qty*(o-z.p.entry);gross+=z.qty*o;}
  const ev=(byTime.get(t)||[]).sort((a,b)=>a.sym.localeCompare(b.sym)||a.hours-b.hours);
  for(const p of ev){
   if(active.size>=maxpos||active.has(p.sym)||mark<=0){skip++;continue;}
   const dist=Math.abs(p.entry-p.initialStop);
   if(dist/p.entry<.0005){skip++;continue;}
   const qty=Math.min(mark*risk/dist,Math.max(0,mark*cap-gross)*.98/p.entry);
   if(qty*p.entry<10){skip++;continue;}
   const f=qty*p.entry*fee;eq-=f;fees+=f;mark-=f;gross+=qty*p.entry;
   active.set(p.sym,{p,qty,fund:0,fee:f});
  }
  for(const p of exits.get(t)||[]){
   const z=active.get(p.sym);if(z?.p!==p)continue;
   active.delete(p.sym);const f=fee*z.qty*p.exitPrice,gross=p.side*z.qty*(p.exitPrice-p.entry);eq+=gross-f;fees+=f;
   closed.push({...p,qty:z.qty,remaining:z.qty,commission:z.fee+f,fee:z.fee,gross,fund:z.fund,net:gross+z.fund-z.fee-f});
  }
  marked=eq;
  for(const z of active.values()){const r=prices.get(z.p.sym).get(t);marked+=z.p.side*z.qty*(r[4]-z.p.entry)-fee*z.qty*r[4];}
  peak=Math.max(peak,marked);dd=Math.max(dd,peak>0?(peak-marked)/peak:0);
  months.set(new Date(t).toISOString().slice(0,7),marked);
 }
 const open=[...active.values()].map(z=>({...z.p,qty:z.qty,remaining:z.qty,commission:z.fee,fee:z.fee,fund:z.fund,net:0}));
 return {closed,open,marked,initial,balance:eq,net:marked-initial,dd,skip,fees,fund,months:[...months]};
}
function run(data,btc,cfg){
 const {all,bySym}=candidates(data,btc,cfg),portfolio=allocate(data,all,cfg);
 for(const p of portfolio.closed){const r=bySym.get(p.sym);r.ledger.push(p);r.net+=p.net;}
 for(const p of portfolio.open)bySym.get(p.sym).open=p;
 return {snapshots:bySym,portfolio};
}
return {regimeAt,candidates,allocate,run};
});

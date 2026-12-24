/* Independent paper research adaptation of Nexus Scalp Engine's price-action paths.
 * Source: Opselon/NexusTradingForexBot, pinned 3a6a18160f87090e1bff85b266cc05978b1d906b, MIT.
 * This is not ScalpNet inference, not a tick/MT5 port, and has no order authority.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaNexus=api;})(globalThis,function(){
'use strict';
const H=3600000;
const valid=r=>Array.isArray(r)&&r.length>=6&&r.slice(0,6).every(Number.isFinite)&&r[1]>0&&r[3]>0&&r[2]>=Math.max(r[1],r[4])&&r[3]<=Math.min(r[1],r[4])&&r[5]>=0;
function validate(rows,unit){if(!Number.isInteger(unit)||unit<=0||!rows.length||rows.some((r,i)=>!valid(r)||(i&&r[0]-rows[i-1][0]!==unit)))throw Error('Geçersiz veya eksik kapanmış USD-M mumları');}
function candidates(rows,cfg){
 const unit=cfg.unit??300000;validate(rows,unit);
 const start=cfg.start??rows[0][0],end=cfg.end??rows.at(-1)[0]+unit,mode=cfg.mode??'sweep',pivot=3,rr=cfg.rr??2.5,slip=cfg.slip??.0002,minBody=.15;
 let atr=0,ema=null,slow=null,poolH=null,poolL=null,used=new Set(),lastSweep=null,structure=0,lastBOS=null,latestGap=null,ob=null,events=[],orders=[];
 let p=null,order=null,closed=[];
 for(let i=0;i<rows.length;i++){
  const [t,o,h,l,c,v]=rows[i],tc=t+unit,oldATR=atr,prev=rows[i-1];if(tc>end)break;
  if(t>=start){
   // Signal was created on a completed preceding bar; conservative stop precedence.
   if(order&&!p){const q=order;if(t>=q.expires)order=null;else if(q.side===1?o<=q.stop||o>=q.target:o>=q.stop||o<=q.target)order=null;else{
    const touch=q.kind==='MARKET'||(q.side===1?l<=q.limit:h>=q.limit);
    if(touch){const raw=q.kind==='MARKET'?o:q.side===1?Math.min(o,q.limit):Math.max(o,q.limit),entry=raw*(1+q.side*slip),dist=q.side*(entry-q.stop);if(dist>0&&q.side*(q.target-entry)>=1.1*dist){p={...q,entryTime:t,entry,entryRaw:raw};events.push({type:'ENTRY',t,price:entry,side:q.side});}order=null;}
   }}
   if(p){const side=p.side,stopHit=side===1?l<=p.stop:h>=p.stop,tpHit=side===1?h>=p.target:l<=p.target;let raw=null,reason=null;
    if(stopHit){raw=side===1?Math.min(o,p.stop):Math.max(o,p.stop);reason='STOP';}
    else if(tpHit&&p.entryTime!==t){raw=side===1?Math.max(o,p.target):Math.min(o,p.target);reason='TARGET';}
    else if(t>=p.entryTime+12*unit){raw=o;reason='TIME';}
    if(raw!=null){closed.push({...p,exit:t,exitRaw:raw,exitPrice:raw*(1-side*slip),reason});p=null;}
   }
  }
  if(i>=2*pivot){const j=i-pivot,b=rows[j],w=rows.slice(j-pivot,j+pivot+1);if(w.every((r,k)=>k===pivot||b[2]>r[2]))poolH={level:b[2],id:'h'+b[0],time:tc};if(w.every((r,k)=>k===pivot||b[3]<r[3]))poolL={level:b[3],id:'l'+b[0],time:tc};}
  const tr=Math.max(h-l,prev?Math.abs(h-prev[4]):0,prev?Math.abs(l-prev[4]):0);atr=i?atr+(tr-atr)/Math.min(14,i+1):tr;
  ema=ema==null?c:ema+(c-ema)*2/21;slow=slow==null?c:slow+(c-slow)*2/51;
  if(latestGap&&(latestGap.side===1?c<latestGap.lo:c>latestGap.hi))latestGap=null;
  if(ob&&(ob.side===1?c<ob.lo:c>ob.hi))ob=null;
  if(i>=2){const a=rows[i-2],m=rows[i-1];if(l>a[2]&&m[4]>m[1])latestGap={side:1,lo:a[2],hi:l,time:tc};else if(h<a[3]&&m[4]<m[1])latestGap={side:-1,lo:h,hi:a[3],time:tc};}
  if(poolH&&poolH.time<tc&&c>poolH.level&&!used.has('b'+poolH.id)){used.add('b'+poolH.id);lastBOS={side:1,time:tc,type:structure===-1?'CHOCH':'BOS'};structure=1;const z=rows.slice(Math.max(0,i-6),i).reverse().find(a=>a[4]<a[1]);if(z)ob={side:1,lo:z[3],hi:z[2],time:tc};}
  if(poolL&&poolL.time<tc&&c<poolL.level&&!used.has('b'+poolL.id)){used.add('b'+poolL.id);lastBOS={side:-1,time:tc,type:structure===1?'CHOCH':'BOS'};structure=-1;const z=rows.slice(Math.max(0,i-6),i).reverse().find(a=>a[4]>a[1]);if(z)ob={side:-1,lo:z[3],hi:z[2],time:tc};}
  const swL=poolL&&poolL.time<tc&&l<poolL.level&&c>poolL.level&&!used.has('s'+poolL.id),swH=poolH&&poolH.time<tc&&h>poolH.level&&c<poolH.level&&!used.has('s'+poolH.id);
  if(poolL&&poolL.time<tc&&l<poolL.level)used.add('s'+poolL.id);if(poolH&&poolH.time<tc&&h>poolH.level)used.add('s'+poolH.id);
  if(swL!==swH&&(swL||swH)&&oldATR>0){lastSweep={side:swL?1:-1,time:tc,extreme:swL?l:h,depth:swL?(poolL.level-l)/oldATR:(h-poolH.level)/oldATR};}
  if(i<60||tc<=start||tc>=end||p||order||oldATR<=0||!lastSweep||tc-lastSweep.time>6*unit)continue;
  const side=lastSweep.side,body=side*(c-o)/oldATR,aligned=side*(ema-slow)>0;
  const validGap=latestGap?.side===side&&latestGap.time>=lastSweep.time,validOB=ob?.side===side&&ob.time>=lastSweep.time,validBreak=lastBOS?.side===side&&lastBOS.time>=lastSweep.time;
  // No estimated OFI/AI probability: these gates are explicit OHLCV proxies.
  const score=Number(lastSweep.depth>=.15)+Number(body>=minBody)+Number(aligned)+Number(validGap)+Number(validBreak)+Number(validOB);
  let kind='MARKET',limit=c;
  if(mode==='sweep'){if(lastSweep.depth<.15||body<minBody||!aligned||score<3)continue;}
  else if(mode==='confluence'){if(!validGap||!validOB||!validBreak||body<minBody||score<5)continue;kind='LIMIT';limit=(latestGap.lo+latestGap.hi)/2;}
  else continue;
  const stop=lastSweep.extreme-side*.1*oldATR,dist=side*(limit-stop);if(!(dist>0&&stop>0&&dist/limit>=.001&&dist/limit<=.03))continue;
  const target=limit+side*rr*dist;if(!(target>0))continue;
  order={side,signal:tc,kind,limit,stop,target,score,mode,expires:tc+3*unit,zone:validGap?{...latestGap}:null};orders.push(order);events.push({type:'SETUP',t:tc,side,price:limit,stop,target,score});lastSweep=null;
 }
 return {closed,open:p,pending:order,events,orders,asOf:Math.min(end,rows.at(-1)[0]+unit)};
}
function run(data,cfg={}){
 if(cfg.model==='scalpnet')throw Error('ScalpNet için doğrulanmış Binance modeli yok; işlem engellendi.');
 const unit=cfg.unit??300000,balance=cfg.balance??1000,risk=cfg.risk??.01,fee=cfg.fee??.0005; if(!(Number.isFinite(cfg.start)&&Number.isFinite(cfg.end)&&cfg.start<cfg.end&&balance>0&&risk>0&&risk<=.02&&fee>=0&&fee<=.01))throw Error('Geçersiz risk veya masraf');
 const per=new Map(),entry=new Map(),exit=new Map(),all=[];for(const [sym,d]of [...data].sort(([a],[b])=>a.localeCompare(b))){const r=candidates(d.rows,cfg);per.set(sym,r);for(const p of [...r.closed,...(r.open?[r.open]:[])]){const q={...p,sym};all.push(q);if(!entry.has(p.entryTime))entry.set(p.entryTime,[]);entry.get(p.entryTime).push(q);if(p.exit!=null){if(!exit.has(p.exit))exit.set(p.exit,[]);exit.get(p.exit).push(q);}}}
 const prices=new Map([...data].map(([s,d])=>[s,new Map(d.rows.map(r=>[r[0],r]))]));let wallet=balance,pos=null,closed=[],mark=wallet,peak=wallet,dd=0,skip=0,fees=0,funding=0;
 for(let t=Math.ceil(cfg.start/unit)*unit;t<cfg.end;t+=unit){
  if(pos){const r=prices.get(pos.sym).get(t);if(!r)throw Error('Açık işlem fiyatı eksik');const f=-(data.get(pos.sym).funding?.[t]||0)*pos.side*pos.qty*r[1];wallet+=f;pos.funding+=f;funding+=f;}
  // Max one position across the wallet, no reuse of exit proceeds in the same bar.
  for(const q of entry.get(t)||[]){if(pos||wallet<=0){skip++;continue;}const dist=Math.abs(q.entry-q.stop),qty=Math.min(wallet*risk/dist,wallet*.98/q.entry),cost=qty*q.entry*fee;if(qty*q.entry<10){skip++;continue;}wallet-=cost;fees+=cost;pos={...q,qty,entryFee:cost,funding:0};}
  for(const q of exit.get(t)||[]){if(!pos||pos.sym!==q.sym||pos.entryTime!==q.entryTime)continue;const cost=pos.qty*q.exitPrice*fee,gross=pos.side*pos.qty*(q.exitPrice-pos.entry);wallet+=gross-cost;fees+=cost;closed.push({...pos,gross,fee:pos.entryFee+cost,net:gross+pos.funding-pos.entryFee-cost});pos=null;}
  mark=wallet;if(pos){const r=prices.get(pos.sym).get(t);if(!r)throw Error('Açık işlem fiyatı eksik');mark+=pos.side*pos.qty*(r[4]-pos.entry)-fee*pos.qty*r[4];}
  peak=Math.max(peak,mark);dd=Math.max(dd,(peak-mark)/peak);
 }
 return {balance,marked:mark,net:mark-balance,closed,open:pos,dd,skip,fees,funding,signals:per};
}
return {run,candidates,validate};});

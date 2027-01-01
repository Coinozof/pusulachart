/* Read-only Radar wheel summary. Do not start, stop, fetch, mark, mutate or
 * archive any bot here. Use only the account's current presentation sources. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaWheelPnl=api;})(globalThis,function(root){'use strict';
const MARKET='KRAKEN_SPOT_PAPER',DAY=86400000,CLIENT_MAX=60000,SERVER_MAX=180000;
const REQUIRED=['rev','avwap','czf','alfa','ict','senior','hybrid','sniper','star','bakome','darula','apex','fractal','obvx','range'];
const UNKNOWN=()=>({closed:null,open:null,activeCount:null});
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const fresh=(v,at,max)=>finite(v)&&v>0&&v<=at&&at-v<=max;
// checkedAt is request start, not the time the status was confirmed. Retain
// compatibility with older presentation fixtures; new account stores expose
// the last *successful* response even during a retry.
const confirmedAt=x=>Object.hasOwn(x,'confirmedAt')?x.confirmedAt:x.checkedAt;
function cloudIssue(x,at){
 if(!x)return 'loading';
 if(x.error)return 'unavailable';
 if(x.loaded!==true)return 'loading';
 if(!fresh(confirmedAt(x),at,CLIENT_MAX))return x.busy?'loading':'stale';
 const s=x.session;
 if(!s)return s===null?null:'incomplete';
 if(s.market!==MARKET||s.mode!==undefined&&s.mode!=='PAPER_ONLY')return 'incomplete';
 if(['paused','blocked','stopped'].includes(s.state))return null;
 if(s.state!=='running')return 'incomplete';
 if(s.error)return 'market';
 if(!fresh(s.lastCheckedAt,at,SERVER_MAX))return 'stale';
 return Array.isArray(s.history)?null:'incomplete';
}
const backtest=r=>r?.backtest===true||r?.isBacktest===true||/\[Backtest\]|^backtest$/i.test(String(r?.note||''))||r?.source==='backtest';
const exitStamp=r=>r.bootstrapExitAt??r.exitAt??r.t??r.exitTime;
const net=r=>r.status==='open'?r.pnl:r.pnl??r.net;
const usdt=r=>r.quote==='USDT'||(r.quote==null&&/USDT(?:\.P)?$/i.test(r.sym??r.symbol??''));
const closedOrOpen=r=>r&&['closed','open'].includes(r.status);
function localRows(rows,key,{mobile,device}){
 if(!Array.isArray(rows))return null;
 const out=[];
 for(const r of rows){
  if(!closedOrOpen(r)||backtest(r)||r.cloudPaper||r.testExchange==='kraken')continue;
  // Only observed forward paper rows in this device's actually running
  // adapter. A mirrored other-device execution is not this local session.
  if(r.source!==(mobile?'ai_sim_mobile':'ai_sim')){
   if(r.source==null) return null; // unknown provenance (raw legacy fallback)
   continue;
  }
  if(r.researchPaper){
   const prefix='research:'+key+':';
   if(!device||typeof r.id!=='string'||!r.id.startsWith(prefix))return null;
   if(!r.id.startsWith(prefix+device+':'))continue;
  }
  if(r.runDevice&&r.runDevice!==(mobile?'mobile':'desktop'))continue;
  if(mobile&&!r.researchPaper&&r.mobileOwner==null)return null;
  out.push(r);
 }
 return out;
}
function cloudRows(key,x,at,journal=root.PusulaBotJournalDisplay){
 if(!x||x.loaded!==true||x.error||!fresh(confirmedAt(x),at,CLIENT_MAX))return {key,active:null,rows:null};
 const s=x.session;
 if(!s)return s===null?{key,active:false,rows:[]}:{key,active:null,rows:null};
 if(s.market!==MARKET||s.mode!==undefined&&s.mode!=='PAPER_ONLY')return {key,active:null,rows:null};
 if(['paused','blocked','stopped'].includes(s.state))return {key,active:false,rows:[]};
 if(s.state!=='running')return {key,active:null,rows:null};
 // A fresh authenticated status contains a confirmed session state and its
 // immutable closed ledger, even if the running worker's price feed failed.
 // Only the last observed mark then becomes unknown. The hub discloses the
 // server's old/unavailable market status, including when no exposure exists.
 const markUnavailable=!!s.error||!fresh(s.lastCheckedAt,at,SERVER_MAX);
 if(!Array.isArray(s.history)||s.history.some(r=>!closedOrOpen(r)&&!backtest(r)))return {key,active:true,rows:null};
 let rows=s.history.filter(r=>!backtest(r)&&r?.testExchange!=='bnf'&&(!r?.market||r.market===MARKET));
 if(key==='rev'){
  // RBB's ledger net = already realized partial fills; the remaining
  // position's mark is separate. Use the very same adapter as its journal.
  // The helper defaults missing unrealized to 0; disallow that fallback
  // and ambiguous multiple positions here.
  const openIds=new Set(rows.filter(r=>r?.status==='open').map(r=>r.id));
  const unknownOpen=openIds.size>1||!finite(s.unrealized)||!fresh(s.lastQuote?.receivedAt,at,SERVER_MAX)||!finite(s.lastQuote?.price)||s.lastQuote.price<=0;
  if(!journal?.rbbSpotRows)return {key,active:true,rows:null};
  // Keep duplicate/conflicting rows visible to aggregation rather than
  // accepting the presentation helper's first duplicate.
  rows=rows.map(r=>{
   const normalized=journal.rbbSpotRows({...x,session:{...s,history:[r]}})[0]??r;
   return r?.status==='open'&&unknownOpen?{...normalized,pnl:null}:normalized;
  });
 }
 // A closed price is a final record, while open P/L must be an observed
 // mark; an absent open mark is not zero or the already realized partial.
 rows=rows.map(r=>r?.status==='open'&&(markUnavailable||!finite(r.mark)||r.mark<=0)?{...r,pnl:null}:r);
 return {key,active:true,rows};
}
// Istanbul is continuously UTC+03 today: 03:00 local = 00:00 UTC.
// Do not depend on the phone's time zone or roll at its local midnight.
const dayStart=at=>Math.floor(at/DAY)*DAY;
function aggregate(sessions,at=Date.now(),observed=null){
 if(!Array.isArray(sessions)||!finite(at))return UNKNOWN();
 let closed=0,open=0,activeCount=0,unknownClosed=false,unknownOpen=false,unknownCount=false;
 const seenSessions=new Set();
 for(const s of sessions){
  if(!s?.key||seenSessions.has(s.key)){unknownClosed=unknownOpen=unknownCount=true;continue;}
  seenSessions.add(s.key);
  if(s.active===false)continue;
  if(s.active!==true){unknownClosed=unknownOpen=unknownCount=true;continue;}
  activeCount++;
  if(!Array.isArray(s.rows)){unknownClosed=unknownOpen=true;continue;}
  const unique=new Map(),conflicts=new Set();
  for(const r of s.rows){
   if(backtest(r)||!closedOrOpen(r))continue;
   const id=r.id,k=r.status;
   if(typeof id!=='string'||!id){if(k==='closed')unknownClosed=true;else unknownOpen=true;continue;}
   const old=unique.get(id);
   if(!old){unique.set(id,r);continue;}
   const same=(r.sym??r.symbol)===(old.sym??old.symbol)&&r.entryAt===old.entryAt&&r.side===old.side;
   if(same&&old.status!==k){if(k==='closed')unique.set(id,r);continue;} // confirmed close beats mirrored open
   if(!same||k!==old.status||net(r)!==net(old)||k==='closed'&&exitStamp(r)!==exitStamp(old)){conflicts.add(id);unknownClosed=unknownClosed||k==='closed'||old.status==='closed';unknownOpen=unknownOpen||k==='open'||old.status==='open';}
  }
  for(const [id,r]of unique){
   if(conflicts.has(id))continue;
   if(r.status==='closed'){
    const t=exitStamp(r);
    if(!finite(t)||t<=0||t>at||finite(r.entryAt)&&t<r.entryAt){unknownClosed=true;continue;}
    if(t<dayStart(at))continue;
    if(!usdt(r)||!finite(net(r)))unknownClosed=true;else{closed+=net(r);observed?.add('closed');}
   }else{
    if(!usdt(r)||!finite(net(r))||!finite(r.entryAt)||r.entryAt<=0||r.entryAt>at)unknownOpen=true;else{open+=net(r);observed?.add('open');}
   }
  }
 }
 return {closed:unknownClosed||!finite(closed)?null:closed,open:unknownOpen||!finite(open)?null:open,activeCount:unknownCount?null:activeCount};
}
// Keep the accounting API strict. Only the wheel may opt into separately
// labelled subtotals. For each field, admit whole verified bot ledgers only:
// a conflict, stale price or missing mark never becomes an artificial zero.
function wheelView(result,sessions,causes,at){
 if(result.status==='ready')return result;
 const partial={},sum={closed:0,open:0},observed=new Set();
 let confirmed=0;
 for(const s of sessions){
  if(s.active!==true)continue;
  confirmed++;
  const has=new Set(),part=aggregate([s],at,has);
  for(const field of ['closed','open']){
   if(!finite(part[field])){
    if(!causes.has(s.key))causes.set(s.key,'incomplete');
    continue;
   }
   if(result[field]!==null||!has.has(field))continue;
   sum[field]+=part[field];observed.add(field);
  }
 }
 for(const field of observed)if(finite(sum[field]))partial[field]=sum[field];
 return {...result,partial,confirmed,issues:[...causes].map(([key,reason])=>({key,reason}))};
}
function collect(at,forHub){
 const unknown=status=>({...UNKNOWN(),status});
 const issues=new Set(),causes=new Map();
 const issue=(status,key)=>{if(status){issues.add(status);if(key)causes.set(key,status);}};

 try{
  const paper=root.__pcPaperContext?.();
  if(root.navigator?.onLine===false)return unknown('offline');
  if(!paper||paper.pending&&!paper.owner)return unknown('loading');
  const owner=paper.owner??null,workspace=root.PusulaAccountWorkspace;
  // Account switch/verification in progress is not an empty account.
  if(owner&&workspace?.paperOwner?.()!==owner)return unknown('loading');
  const snapshots=root.PusulaPremiumBotSummary?.readWheelSnapshots?.();
  if(!Array.isArray(snapshots))return unknown('loading');
  const map=new Map(),duplicates=new Set();
  for(const s of snapshots){if(typeof s?.key!=='string'||!s.key)continue;if(map.has(s.key))duplicates.add(s.key);map.set(s.key,s);}
  let device=null;try{device=root.localStorage?.getItem('pusula.research-paper.device.v1')??null;}catch{}
  const sources={rev:()=>workspace?.readSpotState?.(),alfa:()=>workspace?.alfaCloudRead?.(),avwap:()=>workspace?.avwapCloudRead?.()};
  const keys=new Set([...REQUIRED,...map.keys()]),sessions=[];
  for(const key of keys){
   const s=map.get(key);let x=null;
   const usesServer=owner&&Object.hasOwn(sources,key);
   try{x=usesServer?sources[key]():null;}
   catch{issue('unavailable',key);sessions.push({key,active:null,rows:null});continue;}
   // In cloud mode the authoritative current server session wins. Never
   // add its archives or the pre-Kraken Binance/local history.
   // A locally idle card can only rule out a simultaneous cloud run
   // after a successful, current session:null response. During login,
   // recovery or a failed request, absence is not a confirmed stop.
   const reason=usesServer?cloudIssue(x,at):null;
   if(usesServer&&(reason||key==='rev'||x.session||s?.cloud)){
    issue(reason,key);
    try{sessions.push(cloudRows(key,x,at));}
    catch{issue('incomplete',key);sessions.push({key,active:null,rows:null});}
    continue;
   }
   if(duplicates.has(key)){issue('incomplete',key);sessions.push({key,active:null,rows:null});continue;}
   if(!s||s.owner!==owner||s.cloud||s.mountedOwner!==owner&&s.active!==false){issue('loading',key);sessions.push({key,active:null,rows:null});continue;}
   if(s.active===false){sessions.push({key,active:false,rows:[]});continue;}
   const known=s.active===true&&fresh(s.at,at,CLIENT_MAX)&&!(s.phase==='waiting'||s.phase==='stale'||paper.mobile&&root.document?.hidden);
   if(!known){
    issue(s.active===true?'stale':'loading',key);
    if(s.phase==='waiting')causes.set(key,'waiting');
   }
   sessions.push({key,active:known?true:null,rows:known?localRows(s.rows,key,{mobile:!!paper.mobile,device}):null});
  }
  const result=aggregate(sessions,at);
  if(Object.values(result).some(v=>v===null))issue('incomplete');
  const status=['offline','unavailable','stale','loading','market','incomplete'].find(v=>issues.has(v))||'ready';
  const strict={...result,status};
  return forHub?wheelView(strict,sessions,causes,at):strict;
 }catch{return unknown('incomplete');}
}
function readHub(at=Date.now()){return collect(at,true);}
function readDetailed(at=Date.now()){return collect(at,false);}
function read(at=Date.now()){const {status,...result}=readDetailed(at);return result;}
return {read,readDetailed,readHub,aggregate,cloudRows,localRows,dayStart};
});

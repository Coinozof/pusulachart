/* Only actually observed forward paper fills, never candidate/backtest rows. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaResearchJournal=api;})(globalThis,function(){'use strict';
const labels={range:'GERAR-CZF',obvx:'OBV-X',rev:'REV-CZF',don:'DÖN-CZF',ict:'ICT BOT',hybrid:'ALFA + ICT HİBRİT BOT',senior:'ICT SENIOR BOT',sniper:'SNIPER SMC BOT',star:'STAR SENARYO BOT',bakome:'BAKOME SCALPER BOT',darula:'DARULA ICT-EA BOT',apex:'APEX KILL ZONE BOT',fractal:'FRACTAL ULTRA PRO BOT'};
const num=(v,d=0)=>Number.isFinite(v)?v:d;
function tf(x,key){if(['rev','don'].includes(key)&&x==='1d')return '1G';if(typeof x==='string')return x.replace(/^(\d+)m$/,'$1d').replace(/^(\d+)h$/,'$1s');if(Number.isFinite(x))return x<1?Math.round(x*60)+'d':x===24?'1G':x===168?'1H':x+'s';return ({sniper:'15d',star:'1s',bakome:'15d',darula:'1s',apex:'15d',fractal:'15d'})[key]||'';}
function planFrame(p,key){return tf((p.cardPolicy?p.setupTf:undefined)??p.signalTf??p.tf??p.hours??(p.mode==='swing'?4:undefined),key);}
function positionId(key,device,session,s,at,side,p){const id=['research',key,device,session,s,at,side].join(':');return (p.cardPolicy||['rev','don'].includes(key))&&p.id?id+':card3:'+encodeURIComponent(String(p.id)):id;}
// This function sees a single engine's unfiltered forward run before the
// append-only journal merge. Do not add fields to engine checkpoints: the
// forward runners compare the entire old ledger on resume. A completed
// trade's net already includes partial exits, fees and settled funding.
function reportedCash(key,result,session){
 const balances=new Map(),{initial,ledger,openPositions,closed,open,final}=result;
 if(!Number.isFinite(initial)||initial<=0||!Array.isArray(ledger)||!Array.isArray(openPositions)||
    ledger.length!==closed||openPositions.length!==open||!Number.isFinite(final))return balances;
 const items=[],ids=new Set();
 for(const [done,list] of [[true,ledger],[false,openPositions]])for(const p of list){
  const start=p.entryAt??p.entryTime,end=p.exitAt??p.exit,net=key==='hybrid'?p.realized:p.net;
  const id=positionId(key,'',session,p.symbol||p.sym,start,p.side,p);
  if(ids.has(id)||!Number.isSafeInteger(start)||start<session||
    (done&&(!Number.isSafeInteger(end)||end<start||!Number.isFinite(net))))return balances;
  ids.add(id);items.push({p,start,end:done?end:Infinity,net});
 }
 // If another position remains, entry fees, partial net and funding on
 // that position may already be in cash. Without their timestamps, skip
 // the overlapping point rather than presenting a closed-only subtotal.
 items.sort((a,b)=>a.end-b.end);
 let earliest=Infinity;
 for(let i=items.length-1;i>=0;--i){
  const item=items[i];
  item.flat=item.end<earliest&&(i===0||items[i-1].end!==item.end);
  earliest=Math.min(earliest,item.start);
 }
 let cash=initial;
 for(const item of items){
  if(item.end===Infinity)break;
  cash+=item.net;
  if(item.flat&&Number.isFinite(cash))balances.set(item.p,cash);
 }
 if(!open&&Math.abs(cash-final)>1e-8+1e-12*Math.abs(final))balances.clear();
 return balances;
}
function rows(key,result,session,device,mobile,marks={}){if(!labels[key]||!result||!Number.isFinite(session)||!device)return [];const out=[],balances=reportedCash(key,result,session);
 for(const [closed,arr] of [[true,result.ledger],[false,result.openPositions]])for(const p of arr||[]){
  const s=p.symbol||p.sym,entry=p.entry,at=p.entryAt??p.entryTime,side=p.side,initialQty=num(p.initialQty,key==='senior'&&p.partialDone?p.qty*2:p.qty),qty=closed?initialQty:num(p.rem,num(p.remaining,p.qty)),exitAt=p.exitAt??p.exit,exit=p.exitPrice??p.fills?.at(-1)?.price;
  if(!(key==='range'?/^[A-Z0-9]{1,25}USDT$/.test(s):/^[A-Z0-9]{2,25}USDT$/.test(s))||!(entry>0&&initialQty>0&&Number.isFinite(qty)&&qty>=0&&at>=session&&(side===1||side===-1)))continue;
  const mark=closed?exit:['obvx','range'].includes(key)?p.mark:num(marks[s],p.mark);if(!(mark>0)||closed&&!(Number.isFinite(exitAt)&&exitAt>=at))continue;
  let realized=['rev','don','obvx','range'].includes(key)?num(p.net):key==='hybrid'?num(p.realized):key==='senior'?num(p.partialGross)-num(p.partialFee)-num(p.entryFee)+num(p.funding):key==='ict'?(p.cardPolicy?num(p.realized):num(p.net)+num(p.fund)-num(p.fee)):num(p.fund)-num(p.entryFee);
  let pnl=closed?(key==='hybrid'?p.realized:p.net):['obvx','range'].includes(key)?p.pnl:['rev','don'].includes(key)?realized+side*qty*(mark*(1-side*.0002)-num(p.basisEntry,entry))-qty*.0005*mark*(1-side*.0002)-num(p.basisFee,qty*.0005*entry):realized+side*qty*(mark-entry);if(!Number.isFinite(pnl))continue;
  const id=positionId(key,device,session,s,at,side,p);
  const cashAfter=closed?(Number.isFinite(p.cashAfter)?p.cashAfter:balances.get(p)):null;
  out.push({id,...(Number.isFinite(cashAfter)?{cashAfter}:{}),source:mobile?'ai_sim_mobile':'ai_sim',runDevice:mobile?'mobile':'desktop',...(mobile?{mobileOwner:device}:{}),researchPaper:true,botTag:labels[key],testExchange:'bnf',sym:s+'.P',side:side===1?'LONG':'SHORT',tf:planFrame(p,key),status:closed?'closed':'open',reason:closed?(p.reason||p.exitReason||'closed'):'open',entry,entryAt:at,exit:closed?exit:null,t:closed?exitAt:null,mark,pnl,qty,initialQty,value:initialQty*entry,quote:'USDT',realizedPartialPnl:realized,...(p.cardPolicy?{cardPolicy:true,stop:Number.isFinite(p.stop)?p.stop:null,target:Number.isFinite(p.target)?p.target:null,fees:Number.isFinite(p.fees)?p.fees:null,funding:Number.isFinite(p.fund)?p.fund:Number.isFinite(p.funding)?p.funding:null,...(Array.isArray(p.fills)?{fills:p.fills}: {}),...(['rev','don'].includes(key)&&Array.isArray(p.addFills)?{addFills:p.addFills,basisEntry:p.basisEntry,basisFee:p.basisFee}: {})}:{}),...(['rev','don','obvx','range'].includes(key)&&Number.isFinite(p.initialMargin)&&p.initialMargin>0?{initialMargin:p.initialMargin}:{}),...(['rev','obvx','range'].includes(key)&&Number.isFinite(p.cashAtEntry)&&p.cashAtEntry>0?{cashAtEntry:p.cashAtEntry,signalAt:p.signalAt}:{}),...(['obvx','range'].includes(key)?{market:'BINANCE_USDM',leverage:1,remainingQty:closed?0:qty,estimatedExitFee:p.estimatedExitFee}:{}),...(key==='don'&&p.donEvidence?{donEvidence:p.donEvidence}:{}),note:'Sanal ileri işlem · '+labels[key]});
 }return out;}
function events(key,result,session,device){const out=[];if(!labels[key]||!result||!Number.isFinite(session)||!device)return out;for(const [closed,arr]of [[false,result.openPositions],[true,result.ledger]])for(const p of arr||[]){const sym=p.symbol||p.sym,at=p.entryAt??p.entryTime,side=p.side,frame=planFrame(p,key),id=positionId(key,device,session,sym,at,side,p);if(!(at>=session&&p.entry>0&&(side===1||side===-1)))continue;const add=(kind,time,price,detail)=>{if(Number.isFinite(time)&&time>=at&&price>0)out.push({id:id+':'+kind+':'+time+':'+detail,kind,time,price,detail,sym:sym+'.P',side,tf:frame,bot:labels[key],...(kind==='exit'&&Number.isFinite(key==='hybrid'?p.realized:p.net)?{net:key==='hybrid'?p.realized:p.net}:{})});};add('entry',at,p.entry,'Giriş');if(['rev','don'].includes(key)&&Array.isArray(p.addFills))for(const f of p.addFills)add('entry',f.at,f.price,side===1?'L-EKLE':'S-EKLE');if(Array.isArray(p.fills))for(const f of p.fills){const type=String(f.kind||'');if(/^(?:ICT_)?TP[0-9]+$/i.test(type))add('tp',f.at??f.t,f.price,type.replace(/^ICT_/i,''));}if(p.partialDone)add('tp',p.partialAt??p.partialExit,p.partialPrice,'TP1');if(Array.isArray(p.stageFills))for(const f of p.stageFills)add('tp',f.t,f.price,'TP'+f.stage);if(closed){const reason=String(p.reason||p.exitReason||'Çıkış'),exitAt=p.exitAt??p.exit,exit=p.exitPrice??p.fills?.at(-1)?.price;if(/TARGET|^TP[0-9]+$/i.test(reason))add('tp',exitAt,exit,reason);add('exit',exitAt,exit,reason);}}return [...new Map(out.map(x=>[x.id,x])).values()].sort((a,b)=>a.time-b.time);}
function merge(old,updates,seen){const map=new Map(old.map(x=>[x.id,x]));let changed=false;for(const row of updates){const prev=map.get(row.id);if(prev){if(!prev.researchPaper||prev.status==='closed'||prev.entry!==row.entry||prev.initialQty!==row.initialQty)continue;if(JSON.stringify(prev)!==JSON.stringify(row)){map.set(row.id,row);changed=true;}}else if(!seen.has(row.id)){map.set(row.id,row);changed=true;}seen.add(row.id);}return {changed,rows:[...map.values()]};}
return {rows,merge,labels,events};
});

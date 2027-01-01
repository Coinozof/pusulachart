/* Read-only account journal display; never feeds trading or changes source rows.
 * Server closures/deletions win over stale local views. Pending own device rows
 * are shown only where they add/update the confirmed base, never duplicated. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaBotJournalDisplay=api;})(globalThis,()=>{'use strict';
const valid=r=>r&&typeof r.id==='string'&&r.id&&['ai_sim','ai_sim_mobile'].includes(r.source)&&['open','closed'].includes(r.status)&&! /\[Backtest\]/i.test(r.note||'');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const same=(a,b)=>a&&b&&['id','source','mobileOwner','botTag','sym','side','entryAt','tf'].every(k=>a[k]===b[k]);
const map=rs=>new Map((Array.isArray(rs)?rs:[]).filter(valid).map(r=>[r.id,r]));
function merge(cloud,base,owned){
 const local=map(owned);if(!Array.isArray(cloud))return local.size?[...local.values()]:null;
 const confirmed=map(cloud),before=map(base),out=new Map(confirmed);
 for(const [id,row]of local){
  const old=before.get(id),remote=confirmed.get(id);
  if(!remote){if(!old)out.set(id,row);continue;}  // a confirmed remote deletion is not resurrected
  if(!same(remote,row)||remote.status==='closed')continue;
  if(row.status==='closed'&&remote.status==='open'&&row.entryAt>0&&Number.isFinite(row.pnl)&&row.t>=row.entryAt){out.set(id,row);continue;}
  if(old&&eq(remote,old)&&!eq(row,old))out.set(id,row);
 }
 return [...out.values()];
}
function ownedMobile(row,research,native){
 if(row?.source!=='ai_sim_mobile'||!row.mobileOwner)return false;
 return row.researchPaper===true?!!research&&row.mobileOwner===research:
  ['AVWAP-3X','CZF MTF'].includes(row.botTag)&&!!native&&row.mobileOwner===native;
}
// REV-CZF and RBB-CZF are storage/engine aliases, not new bots. Do not
// rewrite a saved journal, Pine source, account preferences or user notes.
const rbbLabel=text=>typeof text==='string'?text.replace(/\b(?:REV|RBB)-CZF\b/gi,'RBB'):text;
// For generated display strings in a confirmed RBB context only. Never apply
// this to the whole UI, order keys, saved records, indicator code or user notes.
const rbbWords={LONG:'AL',LO:'AL',SHORT:'SAT',SH:'SAT','L-EKLE':'AL-EKLE','S-EKLE':'SAT-EKLE'};
function rbbText(text){
 return typeof text==='string'?rbbLabel(text).replace(/(^|[^\p{L}\p{N}_])(LONG|SHORT|LO|SH|[LS]-EKLE)(?![\p{L}\p{N}_])/giu,
  (_,before,word)=>before+rbbWords[word.toUpperCase()]):text;
}
const rbbSide=side=>side===1||/^L$/i.test(side)?'AL':side===-1||/^S$/i.test(side)?'SAT':rbbText(side);
// Old prefilled alarm titles and messages are presentation, not a reason
// to rewrite a user's custom title, message, JSON webhook or stored template.
function rbbAlarm(text){
 return typeof text==='string'&&/^(?:(?:RBB|(?:REV|RBB)-CZF) )?(?:LONG|SHORT|LO|SH)(?:(?: veya |\/)(?:LONG|SHORT|LO|SH)(?: \(tek alarm\))?| \| [^|]+ \| [^|]+ \| Kapanış: .+)?$/i.test(text)?rbbText(text):text;
}
const isRbb=tag=>/^(?:RBB|(?:RBB|REV)-CZF)(?: Bot)?(?: · (?:Bulut|Eski Binance))?$/i.test(String(tag||'').trim());
function rbbNote(note){
 return /^Sanal ileri işlem · (?:REV|RBB)-CZF$/i.test(note||'')?rbbLabel(note):note;
}
// One single-pair Kraken session, never fed back into the execution ledger.
// Net already includes partial fills. Only the remaining position is marked.
function rbbSpotRows(snapshot){
 const s=snapshot?.session;
 if(!snapshot?.loaded||s?.market!=='KRAKEN_SPOT_PAPER'||!Array.isArray(s.history))return [];
 const rows=new Map();
 for(const r of s.history){
  if(!r?.id||!['open','closed'].includes(r.status)||rows.get(r.id)?.status==='closed')continue;
  const open=r.status==='open',frame=String(r.frame||r.tf||s.frame||'1d');
  const tf=frame==='1d'?'1G':frame.replace(/m$/,'d').replace(/h$/,'s');
  const net=r.pnl??r.net;
  rows.set(r.id,{...r,source:'ai_sim',cloudPaper:true,testExchange:'kraken',market:s.market,botTag:'RBB',
   sym:r.sym||r.symbol||s.symbol,tf,quote:'USDT',frame,
   t:open?null:r.exitAt??r.t,exit:open?null:r.exit??r.exitPrice,qty:open?r.qty:r.initialQty??r.qty,
   mark:open?s.lastQuote?.price??r.mark??r.entry:r.exit??r.exitPrice,
   pnl:open&&Number.isFinite(net)?net+(Number.isFinite(s.unrealized)?s.unrealized:0):net,
   note:rbbNote(r.note)||'Sanal ileri işlem · RBB',_jIdx:undefined});
 }
 return [...rows.values()];
}
// Display only: an entry account, order amount, current equity and a partial
// take-profit balance are NOT a snapshot of the wallet at final closure.
function closeCash(row){
 if(row?.status!=='closed')return null;
 for(const value of [row.cashAfter,row.balanceAfter])if(Number.isFinite(value))return value;
 const legs=row.fills??row.realizedFills,final=Array.isArray(legs)?legs.at(-1):null;
 const at=row.bootstrapExitAt??row.exitAt??row.t;
 if(!final?.kind||/^(?:ENTRY|ADD)$/i.test(final.kind)||!Number.isFinite(at)||(final.at??final.t)!==at)return null;
 return Number.isFinite(final.cashAfter)?final.cashAfter:null;
}
const closeCashLabel='Kapanış Sonrası Bakiye';
const closeCashTip='İşlem tamamen kapandığında gerçekleşmiş kasa bakiyesi. Açık kâr/zarar dahil değildir.';
const cashFormat=new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
function closeCashText(row){
 const value=closeCash(row);
 if(value===null)return '—';
 const unit=String(row.quote||'').trim();
 return cashFormat.format(value)+(unit?' '+unit:'');
}
function closeCashTitle(row){
 return closeCash(row)!==null?closeCashTip:row.status==='open'?'İşlem henüz kapanmadı.':'Kapanıştaki kasa bakiyesi bu kayıttan doğrulanamıyor.';
}

// Reconstruct only the two complete Kraken account summaries that do not
// originally retain close snapshots. Each wallet (including each archive)
// must independently reconcile to the server's cash AND fees. Never infer
// balances by summing a filtered table or by subtracting an open P/L.
function sessionHistory(s){
 const rows=Array.isArray(s?.history)?s.history:[];
 const alfa=s?.strategy==='ALFA-PA-V2',avwap=s?.strategy==='AVWAP-3XG';
 const initial=s?.initialCash??(alfa?s?.config?.wallet?.initial:s?.config?.policy?.cash);
 if(!rows.length||(!alfa&&!avwap)||s.market!=='KRAKEN_SPOT_PAPER'||
   ![initial,s.cash,s.fees].every(Number.isFinite)||initial<=0)return rows;
 const near=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-8+Math.max(Math.abs(a),Math.abs(b))*1e-12;
 const ids=new Set(),events=[],partialAt=new Map();
 let fees=0;
 for(const r of rows){
  if(!r?.id||ids.has(r.id)||!['closed','open'].includes(r.status)||r.testExchange!=='kraken'||!r.cloudPaper||
    r.market!==s.market||r.botTag!==(alfa?'ALFA BOT':'AVWAP-3XG')||r.quote!=='USDT'||r.funding!==0||
    !['LONG','SHORT'].includes(r.side)||!Array.isArray(r.fills)||!r.fills.length||r.addFills?.length)return rows;
  ids.add(r.id);
  const closed=r.status==='closed',entry=r.fills[0],side=r.side==='LONG'?1:-1;
  if(entry?.kind!=='ENTRY'||entry.at!==r.entryAt||entry.price!==r.entry||
    !(Number.isFinite(entry.qty)&&entry.qty>0&&Number.isFinite(r.entry)&&r.entry>0))return rows;
  let net=0,cost=0,remaining=entry.qty,previous=r.entryAt;
  for(const [index,f] of r.fills.entries()){
   if(!Number.isSafeInteger(f?.at)||f.at<previous||!f.kind||
     (index&&/^(?:ENTRY|ADD)$/.test(f.kind))||!(Number.isFinite(f.qty)&&f.qty>0&&Number.isFinite(f.price)&&f.price>0))return rows;
   const fee=index||alfa?f.fee:0;
   if(!Number.isFinite(fee)||fee<0)return rows;
   // Alfa debits the opening fee immediately. AVWAP charges both sides in
   // the stored net of every closing execution. Neither uses spot funding.
   const delta=!index?-fee:alfa?side*(f.price-r.entry)*f.qty-fee:f.net;
   if(!Number.isFinite(delta))return rows;
   if(index)remaining-=f.qty;
   cost+=fee;net+=delta;previous=f.at;
   const final=closed&&index>0&&index===r.fills.length-1;
   if(!final&&index)partialAt.set(f.at,partialAt.has(f.at)?null:r);
   events.push({at:f.at,row:r,delta,entry:!index,final});
  }
  if(!near(cost,r.fees)||!near(remaining,closed?0:alfa?r.remainingQty:r.qty)||
    (closed&&((r.exitAt??r.t)!==previous||!near(net,r.pnl)))||(avwap&&!near(net,r.net)))return rows;
  fees+=cost;
 }
 // In both engines exits precede new entries in one tick. Closed rows
 // already occur in ledger order. A simultaneous partial on another trade
 // has no recorded interleaving: withhold that point, not later balances.
 events.sort((a,b)=>a.at-b.at||Number(a.entry)-Number(b.entry));
 let cash=initial;
 const balances=new Map();
 for(const e of events){
  cash+=e.delta;
  if(!e.final||(partialAt.has(e.at)&&partialAt.get(e.at)!==e.row))continue;
  const known=closeCash(e.row);
  if(known!==null&&!near(cash,known))return rows;
  if(known===null)balances.set(e.row,cash);
 }
 if(!near(cash,s.cash)||!near(fees,s.fees))return rows;
 return rows.map(r=>balances.has(r)?{...r,cashAfter:balances.get(r)}:r);
}
function cloudHistory(snapshot){
 return [snapshot?.session,...(snapshot?.archives||[])].flatMap(sessionHistory);
}
return {merge,ownedMobile,valid,rbbLabel,rbbText,rbbSide,rbbAlarm,isRbb,rbbNote,rbbSpotRows,closeCash,closeCashLabel,closeCashTip,closeCashText,closeCashTitle,cloudHistory};
});

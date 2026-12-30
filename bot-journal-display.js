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
return {merge,ownedMobile,valid,rbbLabel,isRbb,rbbNote,rbbSpotRows};
});

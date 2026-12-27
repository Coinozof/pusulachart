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
return {merge,ownedMobile,valid};
});

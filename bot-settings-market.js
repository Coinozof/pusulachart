/* As-of directional score from the existing Piyasa Nabzı engine. This does
 * not use live dashboard values for historical decisions or synthesize data. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./hybrid-bot/market-pulse-engine.js'):root.PiyasaNabziMotoru);if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaBotSettingsMarket=api;})(globalThis,M=>{'use strict';
const FRAME=4*3600000;
function attachScores(plans,input){
 if(input?.config?.cardPolicy?.aiScore==null||!M)return plans;
 const by={},source=input.pulseBars||{};
 for(const [symbol,rows] of Object.entries(source)){
  if(!Array.isArray(rows))continue;
  // Duplicate or incomplete bars are rejected by the original engine's per-pair logic.
  by[symbol]=rows.map(r=>M.normalizeKline(r,Number(r?.[6])+1)).filter(Boolean).sort((a,b)=>a.closeAt-b.closeAt);
 }
 const universe=Array.isArray(input.pulseUniverse)?input.pulseUniverse:Object.keys(by),memo=new Map();
 function scoreAt(at){
  const boundary=Math.floor(at/FRAME)*FRAME;if(memo.has(boundary))return memo.get(boundary);
  const selected={};
  // Limit original engine's per-pair scan to known 72-bar lookback, including possible duplicates.
  for(const [s,rows]of Object.entries(by)){let lo=0,hi=rows.length;while(lo<hi){const m=(lo+hi)>>>1;if(rows[m].closeAt<=boundary)lo=m+1;else hi=m;}let from=lo;const earliest=boundary-73*FRAME;while(from>0&&rows[from-1].closeAt>=earliest)from--;selected[s]=rows.slice(from,lo);}
  const x=M.analyze({barsBySymbol:selected,universe,at:boundary});memo.set(boundary,x);return x;
 }
 return plans.map(p=>{
  const at=p.decisionAt;if(!Number.isSafeInteger(at)||![-1,1].includes(p.side))return p;
  const snapshot=scoreAt(at),score=M.readForBot(snapshot,p.symbol,at);
  if(!score.available||!Number.isFinite(score.score))return p;
  return {...p,marketScore:Math.min(100,Math.max(0,50+50*p.side*score.score)),marketScoreAt:score.asOf};
 });
}
return {attachScores};
});

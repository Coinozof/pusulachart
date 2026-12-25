'use strict';const A=require('./adapter.cjs'),E=require('./engine.cjs'),I=require('../ict-model.js'),H=3600000;
// Captured plans are fixed before the next complete UTC candle opens. No backfill.
function init(now){if(!Number.isFinite(now))throw Error('invalid clock');const start=Math.ceil(now/H)*H;return {version:1,start,lastBoundary:null,candidates:[],inactive:[],checkpoint:null,paused:false};}
function paused(s){return {...s,paused:true};}
function digest(r){return JSON.stringify([r.final,r.maxDd,r.entries,r.ledger,r.openPositions,r.pendingOrders]);}
function freeze(p,at,observedAt){const unit=p.unit??H;if(observedAt<at||observedAt>=at+unit)throw Error('Capture missed its execution hour');return p.candidates.filter(c=>c.decisionAt===at&&c.signalAt<=at&&(c.engine!=='ICT'||c.expiry>at+unit)&&(!c.ynSpread||I.spreadAllowed(p.spreadQuotes?.[c.symbol],observedAt,c.ynAtr))).map(c=>({...c,originalDecisionAt:at,decisionAt:at+unit,observedAt,pulseSnapshot:p.context(c.symbol,at)}));}
function runPrepared(p,state,boundary,now,config){const unit=p.unit??H;if(!state||state.version!==1||!Number.isSafeInteger(state.start)||state.start%unit||!Number.isSafeInteger(boundary)||boundary%unit||boundary<state.start||now<boundary||now>=boundary+unit)throw Error('Forward clock/state invalid');
 if(state.lastBoundary!=null&&boundary<=state.lastBoundary)throw Error('Already processed or stale boundary');
 let s=JSON.parse(JSON.stringify(state));const previous=s.lastBoundary??s.start;
 // Never silently re-evaluate a prior observed ledger if the exchange revises historical data.
 if(s.checkpoint&&previous>s.start){const r=E.run({...p,start:s.start,end:previous,candidates:s.candidates,config,inactiveWindows:s.inactive});if(digest(r)!==s.checkpoint)throw Error('Eski mum/işlem kaydı değişti; oturum durduruldu.');}
 // Explicit stop or missed hourly observation cancels older unobserved plans and leaves existing positions for gap-open checking.
 if(s.paused||boundary>previous+unit){s.candidates=s.candidates.filter(c=>c.decisionAt<previous);if(boundary>previous)s.inactive.push({from:previous,to:boundary});}
 s.paused=false;let result=null;if(boundary>s.start){result=E.run({...p,start:s.start,end:boundary,candidates:s.candidates,config,inactiveWindows:s.inactive});s.checkpoint=digest(result);}
 const batch=freeze(p,boundary,now);s.candidates.push(...batch);s.lastBoundary=boundary;
 const watchPlans=s.candidates.filter(c=>c.originalDecisionAt<=boundary&&c.decisionAt>=boundary&&(c.engine==='ALFA'?c.decisionAt:c.expiry)>now).map(c=>({...c,executionAt:c.decisionAt,decisionAt:c.originalDecisionAt,tf:c.tf??c.hours??(c.engine==='ALFA'?config?.alphaFrame:undefined),...(c.engine==='ALFA'?{entryKind:'market_after_confirmation',expiry:c.decisionAt}:{})}));return {mode:'PAPER_FORWARD',state:s,result,watchPlans,planned:batch.length,asOf:boundary,counts:p.counts};}
function tick(input,state,boundary,now){const p=A.prepare({...input,start:state.start-(input.unit??H),end:boundary,includeEnd:true});return runPrepared(p,state,boundary,now,input.risk);}
module.exports={init,paused,freeze,runPrepared,tick,digest};

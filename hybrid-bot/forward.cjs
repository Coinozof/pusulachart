'use strict';const A=require('./adapter.cjs'),E=require('./engine.cjs'),I=require('../ict-model.js'),H=3600000;
// Captured plans are fixed before the next complete UTC candle opens. No backfill.
function init(now){if(!Number.isFinite(now))throw Error('invalid clock');const start=Math.ceil(now/H)*H;return {version:1,start,lastBoundary:null,candidates:[],inactive:[],checkpoint:null,paused:false};}
function paused(s){return {...s,paused:true};}
function digest(r){return JSON.stringify([r.final,r.maxDd,r.entries,r.ledger,r.openPositions,r.pendingOrders]);}
function freeze(p,at,observedAt){if(observedAt<at||observedAt>=at+H)throw Error('Capture missed its execution hour');return p.candidates.filter(c=>c.decisionAt===at&&c.signalAt<=at&&(c.engine!=='ICT'||c.expiry>at+H)&&(!c.ynSpread||I.spreadAllowed(p.spreadQuotes?.[c.symbol],observedAt,c.ynAtr))).map(c=>({...c,originalDecisionAt:at,decisionAt:at+H,observedAt,pulseSnapshot:p.context(c.symbol,at)}));}
function runPrepared(p,state,boundary,now,config){if(!state||state.version!==1||!Number.isSafeInteger(state.start)||state.start%H||!Number.isSafeInteger(boundary)||boundary%H||boundary<state.start||now<boundary||now>=boundary+H)throw Error('Forward clock/state invalid');
 if(state.lastBoundary!=null&&boundary<=state.lastBoundary)throw Error('Already processed or stale boundary');
 let s=JSON.parse(JSON.stringify(state));const previous=s.lastBoundary??s.start;
 // Never silently re-evaluate a prior observed ledger if the exchange revises historical data.
 if(s.checkpoint&&previous>s.start){const r=E.run({...p,start:s.start,end:previous,candidates:s.candidates,config,inactiveWindows:s.inactive});if(digest(r)!==s.checkpoint)throw Error('Eski mum/işlem kaydı değişti; oturum durduruldu.');}
 // Explicit stop or missed hourly observation cancels older unobserved plans and leaves existing positions for gap-open checking.
 if(s.paused||boundary>previous+H){s.candidates=s.candidates.filter(c=>c.decisionAt<previous);if(boundary>previous)s.inactive.push({from:previous,to:boundary});}
 s.paused=false;let result=null;if(boundary>s.start){result=E.run({...p,start:s.start,end:boundary,candidates:s.candidates,config,inactiveWindows:s.inactive});s.checkpoint=digest(result);}
 const batch=freeze(p,boundary,now);s.candidates.push(...batch);s.lastBoundary=boundary;
 return {mode:'PAPER_FORWARD',state:s,result,planned:batch.length,asOf:boundary,counts:p.counts};}
function tick(input,state,boundary,now){const p=A.prepare({...input,start:state.start-H,end:boundary,includeEnd:true});return runPrepared(p,state,boundary,now,input.risk);}
module.exports={init,paused,freeze,runPrepared,tick,digest};

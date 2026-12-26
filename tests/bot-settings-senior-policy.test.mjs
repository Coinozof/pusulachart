import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const ctx=vm.createContext({console});
for(const f of ['bot-settings-policy.js','bot-settings-structure.js','ict-senior/sniper-model.js','ict-senior/star-model.js','ict-senior/session-ifvg.js','ict-senior/bakome-model.js','ict-senior/darula-model.js','ict-senior/phase-context.js','ict-senior/fib-evidence.js','ict-senior/myict-context.js','ict-senior/brooks-context.js','ict-senior/rejection-context.js','ict-senior/ict-model.js','hybrid-bot/market-pulse-engine.js','ict-senior/portfolio.js','ict-senior/core.js','ict-senior/forward.js','ict-senior/manifest.js'])vm.runInContext(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),ctx);
const {PusulaSeniorPortfolio:P,PusulaSeniorForward:F,PusulaSeniorManifest:m}=ctx,H=3600000,D=24*H,u=300000,T=Date.UTC(2025,0,1),sym='BTCUSDT';
const p=(o={})=>({symbol:sym,tf:4,side:1,signalAt:T,observedAt:T-1000,limit:100,stop:95,target:115,expiry:T+5*u,holdMs:4*H,id:'a',pulse:.8,...o});
const fixture=[[T,100,101,99,100],[T+u,100,104,99,103],[T+2*u,103,105,101,104],[T+3*u,104,105,102,104]];
const run=(plans,card,rows=fixture,extra={})=>P.simulate(P.prepare({[sym]:rows},{},u),plans,T,T+rows.length*u,{initial:1000,fee:0,slip:0,minScore:0,cardPolicy:card,...extra});
test('Senior exact user margin and leverage, stop and target in actual portfolio',()=>{
 const r=run([p()],{cash:1000,available:800,allocation:'fixed',amount:25,leverage:2,stopPct:2,target:'r:2'});
 assert.equal(r.closed,1);assert.equal(r.ledger[0].initialQty,.5);assert.equal(r.ledger[0].initialStop,98);assert.equal(r.ledger[0].exitPrice,104);assert.equal(r.ledger[0].net,2);
 const bad=run([p()],{cash:1000,available:800,allocation:'fixed',amount:500,leverage:10,stopPct:2});assert.equal(bad.entries,0);
});
test('Senior caps and real directional decision score; no missing market score entry',()=>{
 const c={cash:1000,available:800,allocation:'fixed',amount:25,leverage:2,stopPct:2,target:'pct:3',maxPair:2,maxFrame:1,aiScore:50},plans=[p(),p({id:'b'}),p({id:'c',tf:6})];const r=run(plans,c);assert.equal(r.entries,2);assert.equal(new Set(r.ledger.map(x=>x.id)).size,2);assert.equal(run([p({pulse:null})],c).entries,0);assert.equal(run([p({observedAt:T+1})],c).entries,0);
});
test('Senior true opposite closed setup exit and genuine partial stop only in actual partial mode',()=>{
 const rev=run([p(),p({id:'r',side:-1,signalAt:T+u,observedAt:T,limit:100,stop:105,target:85})],{cash:1000,allocation:'fixed',amount:25,leverage:2,stopPct:2,target:'reverse'});assert.equal(rev.ledger[0].reason,'REVERSE');assert.equal(rev.ledger[0].exitAt,T+u);
 assert.throws(()=>run([p()],{tp1Stop:'entry'}),/kısmi TP/);
 const partial=run([p()],{cash:1000,allocation:'fixed',amount:25,leverage:2,stopPct:2,target:'r:2',tp1Stop:'entry'},fixture,{exitPolicy:'partialBE'});assert.ok(partial.ledger[0].partialDone);
});
test('Senior new all and 12h choices do not alter legacy grid',()=>{const settings={symbols:[sym],gridV2:true,model:'all'};assert.equal(F.effectiveManifest(m,{settings:{...settings,mode:'card:all'}}).config.tfs.join(','),'0.25,0.5,1,2,4,6,12,24');assert.equal(F.effectiveManifest(m,{settings:{...settings,mode:'card:12h'}}).config.tfs.join(','),'12');assert.equal(F.effectiveManifest(m,{settings:{...settings,mode:'all'}}).config.tfs.join(','),'0.25,0.5,1,2,4,6,24,168');});
test('actual Senior historical worker model uses closed warm-up and actual portfolio, not fixed research report',()=>{
 const lower={},upper={},funding={[sym]:[]};function rows(from,to,unit){const a=[];for(let t=from;t<to;t+=unit){const v=100+Math.sin(t/unit/17)*2;a.push([t,v,v+1,v-1,v+.1,100,t+unit-1,10000,10,50,5000,0]);}return a;}
 for(const s of m.pulseUniverse)upper[s]=rows(T-(s===sym?245:15)*D,T+D,2*H);lower[sym]=rows(T-15*D,T+D,u);
 const r=F.historical({settings:{symbols:[sym],mode:'card:12h',gridV2:true,model:'2022',initial:1000,risk:.01,maxPositions:3,maxRisk:.03,minScore:0,cardPolicy:{cash:1000}},start:T,end:T+D,lower,upper,funding},m);
 assert.equal(r.initial,1000);assert.equal(r.precision,'CANDLE');assert.ok(r.paperOnly);assert.ok(Array.isArray(r.ledger));
});

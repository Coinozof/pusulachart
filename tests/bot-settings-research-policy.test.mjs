import test from 'node:test';
import assert from 'node:assert/strict';
import N from '../sniper-model.js';
import APEX from '../apex-model.js';
const M=N.M,S=Date.UTC(2024,0,1),r=(t,o=100,h=101,l=99,c=100)=>[t,o,h,l,c,10];
const plan=(symbol='BTCUSDT',tf='30m',t=S,side=1,id=undefined)=>({id:id??symbol+'|'+tf+'|'+t+'|'+side,symbol,setupTf:tf,mode:'day',side,score:80,limit:100,stop:side===1?96:104,target:side===1?112:88,signalAt:t,decisionAt:t,expiry:t+4*M});
const rows=(n=8)=>Array.from({length:n},(_,i)=>r(S+i*M));
const run=(plans,bars,policy={},extra={},engine=N)=>engine.simulate({barsBySymbol:bars,candidates:plans,start:S,end:S+8*M,config:{fee:0,slip:0,risk:.01,maxRisk:.03,cardPolicy:policy,...extra}});
test('fixed margin and leverage executed, user RR and % stops genuinely used',()=>{
 const a=rows();a[1]=r(S+M,100,106,99,104);
 const z=run([plan()],{BTCUSDT:a},{cash:1000,available:500,allocation:'fixed',amount:100,leverage:2,stopPct:2,target:'r:2'});
 assert.equal(z.entries.length,1);assert.equal(z.entries[0].qty,2);assert.equal(z.entries[0].stop,98);assert.equal(z.entries[0].target,104);assert.equal(z.ledger[0].net,8);
});
test('fixed sizing that exceeds native risk budget rejected rather than silently resized',()=>{
 const z=run([plan()],{BTCUSDT:rows()},{cash:1000,available:500,allocation:'fixed',amount:200,leverage:3,stopPct:5,target:'pct:3'});
 assert.equal(z.entries.length,0);assert.ok(Object.keys(z.blocked).length);
});
test('available capital limits total exposure, pending orders reserve funds',()=>{
 const a=rows(),z=run([plan('BTCUSDT'),plan('ETHUSDT'),plan('SOLUSDT')],{BTCUSDT:a,ETHUSDT:a,SOLUSDT:a},{cash:1000,available:100,allocation:'fixed',amount:60,leverage:1,stopPct:2,target:'pct:4'});
 assert.equal(z.entries.length,1);assert.ok(z.peakExposure<=.061);
});
test('pair count, timeframe count and unique positions, same-symbol funding applied to each',()=>{
 const a=rows(),q=[plan('BTCUSDT','30m'),plan('BTCUSDT','1h'),plan('BTCUSDT','2h')];
 const z=N.simulate({barsBySymbol:{BTCUSDT:a},candidates:q,start:S,end:S+8*M,fundingBySymbol:{BTCUSDT:[{fundingTime:S+M,fundingRate:.001,markPrice:100}]},config:{fee:0,slip:0,risk:.01,maxRisk:.03,cardPolicy:{cash:1000,available:1000,allocation:'fixed',amount:100,leverage:1,stopPct:2,target:'pct:4',maxPair:2,maxFrame:1}}});
 assert.equal(z.entries.length,2);assert.notEqual(z.entries[0].id,z.entries[1].id);assert.equal(z.funding,-.2);assert.equal(z.openPositions.length,2);
 const t=run([plan('BTCUSDT','30m'),plan('ETHUSDT','30m'),plan('SOLUSDT','1h')],{BTCUSDT:a,ETHUSDT:a,SOLUSDT:a},{cash:1000,available:1000,allocation:'fixed',amount:100,leverage:1,stopPct:2,target:'pct:4',maxFrame:1});
 assert.equal(t.entries.length,2);assert.ok(t.blocked['Zaman dilimi işlem sınırı.']>=1);
});
test('AI filter cannot use a missing/stale/future market score',()=>{
 const rows1=rows();const p=plan();
 for(const evidence of [{},{marketScore:90,marketScoreAt:S+1},{marketScore:90,marketScoreAt:S-4*N.H},{marketScore:20,marketScoreAt:S}]){
  const z=run([{...p,...evidence}],{BTCUSDT:rows1},{aiScore:70});assert.equal(z.entries.length,0);
 }
 assert.equal(run([{...p,marketScore:90,marketScoreAt:S}],{BTCUSDT:rows1},{aiScore:70}).entries.length,1);
});
test('reverse exits only on same pair and setup frame, opposite confirmed event',()=>{
 const a=rows();a[2]=r(S+2*M,102,103,101,102);a[3]=r(S+3*M,103,104,102,103);
 const q=[plan(),plan('BTCUSDT','1h',S+M,-1),plan('BTCUSDT','30m',S+2*M,-1)];
 const z=run(q,{BTCUSDT:a},{target:'reverse',stopPct:2});
 assert.equal(z.ledger[0].reason,'REVERSE');assert.equal(z.ledger[0].exitAt,S+2*M);assert.equal(z.ledger[0].exitPrice,102);
});
test('unsupported staged stop explicitly refused by single-target model',()=>{
 for(const policy of [{tp1Stop:'entry'},{tp3Stop:'tp2'}])assert.throws(()=>run([plan()],{BTCUSDT:rows()},policy),/desteklemiyor/);
});
test('specific native model daily cap is not silently relaxed by user count',()=>{
 const q=[plan('BTCUSDT'),plan('ETHUSDT','1h')];const z=run(q,{BTCUSDT:rows(),ETHUSDT:rows()},{maxOpen:6,stopPct:2,target:'pct:4'},{},APEX);
 assert.equal(z.entries.length,1);
});

import {createRequire} from 'node:module';
import test from 'node:test';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),api=require('../czf-mtf-backtest.js'),matrix=require('../czf-rule-matrix.js');
const U=3600000;
const bars=Array.from({length:120},(_,i)=>({t:i*U,o:100,h:101,l:99,c:100,v:10}));
test('adaptive anchor uses only pre-entry fully closed hourly candles and mirrors side',()=>{
 const a=api.adaptiveAnchor(bars,110,1,U),s=api.adaptiveAnchor(bars,110,-1,U);
 assert.deepEqual(a,{atr:2,bound:99,signalAt:110*U});
 assert.deepEqual(s,{atr:2,bound:101,signalAt:110*U});
 const changed=bars.map((b,i)=>i>=110?{...b,h:2000,l:1,c:200}:b);
 assert.deepEqual(api.adaptiveAnchor(changed,110,1,U),a);
 assert.equal(api.adaptiveAnchor(bars,20,1,U),null);
});
test('structure stop waits 12 hours, requires 5% adverse close and 2 ATR beyond signal extreme',()=>{
 for(const side of [1,-1]){
  const p={side,price:100,at:110*U,adaptiveAnchor:api.adaptiveAnchor(bars,110,side,U)};
  const close=side===1?94.9:105.1;
  assert.equal(api.adaptiveStopReason(p,close,p.at+11*U),null);
  assert.equal(api.adaptiveStopReason(p,side===1?96:104,p.at+12*U),null);
  assert.ok(api.adaptiveStopReason(p,close,p.at+12*U));
  const q={...p,remaining:1,peak:0},b={t:p.at+11*U,o:100,h:side===1?101:106,l:side===1?94:99,c:close,nextOpen:close-.1*side};
  const r=api.stopReplayBar(q,b,api.stopSettings({adaptiveStop:'structure12',partialPct:100,remainderStop:0}),100,.001,U);
  assert.equal(r.price,b.nextOpen);assert.equal(r.at,p.at+12*U);
  assert.ok(r.reason.includes('Yapısal'));
  assert.equal(api.stopReplayBar({...p,remaining:1,peak:0},b,api.stopSettings({partialPct:100,remainderStop:0}),100,.001,U),null);
 }
});
test('emergency risk cap and ordinary target remain independent; user fixed tighter stop wins',()=>{
 const p={side:1,price:100,at:0,adaptiveAnchor:{bound:99,atr:2},remaining:1,peak:0};
 const b={t:0,o:100,h:102,l:87,c:90,nextOpen:90};
 let r=api.stopReplayBar({...p},b,api.stopSettings({adaptiveStop:'structure12',partialPct:100}),100,.001,U);
 assert.equal(r.price,88);assert.ok(r.reason.includes('acil'));
 r=api.stopReplayBar({...p},b,api.stopSettings({adaptiveStop:'structure12',startStop:2,partialPct:100}),100,.001,U);
 assert.equal(r.price,98);assert.ok(r.reason.includes('Başlangıç'));
 r=api.stopReplayBar({...p},{...b,l:99,c:101},api.stopSettings({adaptiveStop:'structure12',partialPct:100}),100,.001,U);
 assert.equal(r.price,102);assert.ok(r.reason.includes('tamamı'));
});

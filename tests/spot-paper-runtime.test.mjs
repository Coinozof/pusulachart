import test from 'node:test';
import assert from 'node:assert/strict';
import {create,apply,history} from '../rev-czf-bot-engine.mjs';
import {seedServer,serverStep,spotCandles,spotTrade,summarize,failure,MARKET,DAY} from '../cloudflare/spot-paper-runtime.mjs';
const policy={cash:1000,available:1000,leverage:1,allocation:'fixed',amount:1000,strategy:'rev75',maxOpen:1,target:'reverse'};
const boundary=Date.UTC(2026,11,28);
const mk=(t,p=100)=>({openTime:t,closeTime:t+DAY,open:p,high:p+2,low:p-2,close:p+1,volume:300});
const tape=Array.from({length:500},(_,i)=>mk(boundary-(500-i)*DAY,100+i*.01));
const quote=(at,price=110)=>({source:MARKET,symbol:'BTCUSDT',price,exchangeAt:at-1,receivedAt:at});
const event=(at,entry,price=110)=>({at,entry,exit:0,tp:0,price,low:price-1,high:price+1});
test('shared engine can only execute spot-paper using a fresh real spot trade quote, no funding',()=>{
 const s=create({...policy,market:MARKET});
 assert.throws(()=>apply(s,{symbol:'BTCUSDT',frame:'1d',event:event(1000,1),quote:{source:'BINANCE_USDM',bid:100,ask:101,exchangeAt:1000,receivedAt:1000},now:1000}),/SPOT/);
 assert.throws(()=>apply(s,{symbol:'BTCUSDT',frame:'1d',event:event(1000,1),quote:quote(1000),funding:[{fundingTime:1000}],now:1000}),/fonlama/);
 assert.throws(()=>apply(s,{symbol:'BTCUSDT',frame:'1d',event:event(1000,1),quote:quote(1000),now:30000}),/SPOT/);
 for(const side of [1,-1]){
  const next=apply(s,{symbol:'BTCUSDT',frame:'1d',event:event(1000,side),quote:quote(1000),now:1000});
  assert.equal(history(next)[0].market,MARKET);assert.equal(history(next)[0].executionMode,'PAPER_ONLY');assert.equal(history(next)[0].entry,110*(1+side*.0002));
  const again=apply(next,{symbol:'BTCUSDT',frame:'1d',event:event(1000,side),quote:quote(1001),now:1001});
  assert.deepEqual(next,again);assert.equal(Object.keys(s.positions).length,0);
 }
});
test('starts flat, records actual closed-bar boundary; gap never opens retrospective positions',()=>{
 const r=seedServer({symbol:'BTCUSDT',policy,candles:tape,now:boundary+10});
 assert.equal(r.ledger.boundaries['BTCUSDT|1d'],boundary);assert.deepEqual(summarize(r).history,[]);
 const after=serverStep(r,{candles:[mk(boundary),mk(boundary+DAY)],quote:quote(boundary+2*DAY+60000),now:boundary+2*DAY+60000});
 assert.equal(after.lastEvent.gap,true);assert.equal(after.ledger.boundaries['BTCUSDT|1d'],boundary+2*DAY);assert.equal(summarize(after).history.length,0);
 assert.throws(()=>serverStep(r,{candles:[mk(boundary+DAY)],quote:quote(boundary+2*DAY),now:boundary+2*DAY}),/boşluğu/);
 const saved=JSON.parse(JSON.stringify(after));const tick=serverStep(saved,{quote:quote(boundary+2*DAY+90000),now:boundary+2*DAY+90000});
 assert.equal(tick.polls,2);assert.equal(tick.ledger.boundaries['BTCUSDT|1d'],after.ledger.boundaries['BTCUSDT|1d']);
});
test('exchange 451 halts, 429 pauses, malformed/unclosed prices refused; never uses alternate exchange',async()=>{
 let calls=0;const blocked=async()=>{calls++;return new Response('',{status:451})};
 await assert.rejects(()=>spotCandles('BTCUSDT',boundary,blocked),/451/);assert.equal(calls,1);
 let deniedCalls=0;await assert.rejects(()=>spotCandles('BTCUSDT',boundary,async req=>{deniedCalls++;assert.equal(new URL(req).hostname,'api-gcp.binance.com');return new Response('',{status:403})}),/403/);assert.equal(deniedCalls,1);
 assert.equal(failure({state:'running'},Object.assign(Error('403'),{status:403}),boundary).state,'blocked');
 await assert.rejects(()=>spotTrade('BTCUSDT',async()=>Response.json([{p:'100',T:1}]),()=>boundary),/Güncel/);
 assert.equal(failure({state:'running'},Object.assign(Error('451'),{status:451}),boundary).state,'blocked');
 assert.ok(failure({state:'running'},Object.assign(Error('429'),{status:429,retryAfter:'600'}),boundary).nextAt>=boundary+600000);
});

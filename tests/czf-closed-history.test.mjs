import {test} from 'node:test';
import assert from 'node:assert/strict';
import api from '../czf-mtf-backtest.js';
const H=api.H, end=Date.UTC(2026,11,25);
function source(calls,step=H){return async(t,n)=>{calls.push([t,n]);return Array.from({length:n},(_,i)=>[t+i*step,100,101,99,100.5,10,t+(i+1)*step-1,1000,1,5,500]);}}
test('longer and next close use only missing closed history, preserve exact source values',async()=>{
 const h=api.createClosedHistory(),calls=[],page=source(calls),read=(from,to)=>h.load({symbol:'BTCUSDT',interval:'1h',step:H,from,to,page});
 const a=await read(end-412*H,end);assert.equal(calls.length,1);
 const b=await read(end-7416*H,end);assert.equal(b.length,7416);
 assert.deepEqual(b.slice(-412),a);const count=calls.length;
 const c=await read(end-411*H,end+H);assert.equal(calls.length,count+1);assert.deepEqual(c.slice(0,-1),a.slice(1));
 assert.deepEqual(c.at(-1),await source([])(end,1).then(r=>r[0]));
});
test('gapped and unclosed pages never enter the cache; cancellation is not fabricated',async()=>{
 const h=api.createClosedHistory(),from=end-2*H,calls=[];
 const args={symbol:'BTCUSDT',interval:'1h',step:H,from,to:end};
 await assert.rejects(h.load({...args,page:async(t,n)=>[[t,100,101,99,100,1,t+H]]}));
 await assert.rejects(h.load({...args,page:source(calls),allowed:()=>false}));
 assert.equal(calls.length,0);await h.load({...args,page:source(calls)});assert.equal(calls.length,1);
});
test('small cache evicts older symbols instead of exceeding budget',async()=>{
 const h=api.createClosedHistory({'1h':3}),calls=[],page=source(calls),read=symbol=>h.load({symbol,interval:'1h',step:H,from:end-2*H,to:end,page});
 await read('BTCUSDT');await read('ETHUSDT');await read('BTCUSDT');assert.equal(calls.length,3);
});

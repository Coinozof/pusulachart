import test from 'node:test';import assert from 'node:assert/strict';
import api from '../czf-mtf-backtest.js';
const {H,direction,testFrames,validate}=api;
const bars=Array.from({length:40},(_,i)=>({t:i*H,o:100,h:105,l:95,c:100,v:1}));
const f=(hour,low,high,c=100,lowRef=98,highRef=102)=>({t:hour*H,low,high,c,lowRef,highRef,volumeRatio:1});
const n=[false,false,false],l=[true,true,false],u=[false,false,true];
const go=(a,b,opts={})=>testFrames(bars,a,b,{from:H,to:40*H,...opts});
test('upper confirmation first: enter on later four hour close and exit only on four hour close',()=>{
 const q=go([f(4,n,n),f(8,n,n),f(12,l,n),f(16,l,n,97)],[f(8,u,n)]);
 assert.equal(q.trades.length,1);assert.equal(q.trades[0].at,12*H);assert.equal(q.trades[0].exitAt,16*H);assert.equal(q.trades[0].net,-.2);
});
test('lower ready first: no premature fill; enter when eight hour condition completes',()=>{
 const q=go([f(4,l,n),f(8,l,n),f(12,l,n,99)],[f(8,u,n)]);
 assert.equal(q.open.at,8*H);assert.equal(q.n,0);
});
test('opposite upper side vetoes entry; disagreement does not close existing short',()=>{
 assert.equal(direction(f(8,l,n),f(8,u,u)),0);
 assert.equal(direction(f(8,n,l),f(8,u,u)),0);
 const q=go([f(4,n,l),f(8,n,l),f(12,n,l,99),f(16,n,l,103)],[f(8,n,u),f(12,u,n)]);
 assert.equal(q.trades[0].side,-1);assert.equal(q.trades[0].exitAt,16*H);
});
test('still-active signal cannot reenter on same or next bar without a new edge',()=>{
 const q=go([f(4,l,n),f(8,l,n),f(12,l,n,97),f(16,l,n)],[f(8,u,n),f(16,u,n)]);
 assert.equal(q.n,1);assert.equal(q.open,null);
});
test('missing and malformed candles fail closed',()=>{
 assert.throws(()=>validate(bars.slice(1),0,40*H));
 assert.throws(()=>validate(bars.map((r,i)=>i===0?{...r,h:2}:r),0,40*H));
});

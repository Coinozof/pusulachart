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

test('live edge handles either formation order, keeps latest frames, and vetoes opposition',()=>{
 const snapshot=api.latestSignal([f(4,n,n),f(8,n,n),f(12,l,n)],[f(0,n,n),f(8,u,n)]);
 assert.equal(snapshot.side,1);assert.equal(snapshot.signalAt,12*H);assert.equal(snapshot.four.t,12*H);assert.equal(snapshot.eight.t,8*H);
 assert.equal(api.latestSignal([f(4,l,n),f(8,l,n)],[f(0,n,n),f(8,u,n)]).side,1);
 assert.equal(api.latestSignal([f(4,n,l),f(8,n,l)],[f(0,n,n),f(8,n,u)]).side,-1);
 assert.equal(api.latestSignal([f(4,l,n),f(8,l,n)],[f(0,n,n),f(8,u,u)]).side,0);
 assert.equal(api.latestSignal([f(4,l,n),f(8,l,n),f(12,l,n)],[f(0,n,n),f(8,u,n)]).side,0);
});
test('live signal checks an exact, contiguous closed-only hourly horizon',()=>{
 const end=api.WARM+H;
 const candles=Array.from({length:api.WARM/H},(_,i)=>({t:(i+1)*H,o:100,h:105,l:95,c:100,v:1}));
 const out=api.liveSignal(candles,end);
 assert.equal(out.signalAt,api.WARM);assert.equal(out.fourHistory.at(-1),out.four);assert.equal(out.side,0);
 assert.throws(()=>api.liveSignal(candles.slice(0,-1),end),/Eksik/);
 assert.throws(()=>api.liveSignal(candles,end+H),/geçersiz/);
 assert.throws(()=>api.liveSignal(candles,end+1),/Geçersiz/);
 const broken=candles.map(r=>[r.t,r.o,r.h,r.l,r.c,r.v,r.t+H-1]);broken.at(-1)[6]++;
 assert.throws(()=>api.liveSignal(broken,end),/kapanmamış/);
});

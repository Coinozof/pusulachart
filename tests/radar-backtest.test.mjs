import test from 'node:test';
import assert from 'node:assert/strict';
import A from '../radar-backtest.js';
test('accepts only a complete ordered USDⓈ-M kline series with the real trade fields',()=>{
 const data=[[0,'2','3','1','2.5','6',59999,'15',82,'3','7','0']];
 assert.deepEqual(A.bars(data,0,60000,60000)[0],{t:0,o:2,h:3,l:1,c:2.5,v:6,qv:15,buyV:3,closeTime:59999});
 assert.throws(()=>A.bars(data,0,120000,60000),/eksik/);
 assert.throws(()=>A.bars([[...data[0].slice(0,6),60001,...data[0].slice(7)]],0,60000,60000),/geçersiz/);
 assert.throws(()=>A.bars(data.slice(0,1).map(x=>x.slice(0,8)),0,60000,60000),/Geçersiz/);
});
test('OI uses a known Binance point at or before the signal, never the next point',()=>{
 assert.equal(A.oiAt(new Map([[300000,12],[600000,14]]),599999),12);
 assert.throws(()=>A.oiAt(new Map([[600000,14]]),599999),/eksik/);
});
test('report excludes open positions and warmup, scales closed PnL and reports chronological drawdown',()=>{
 const row={entry:1,exit:1,side:'LONG',entryTime:5,exitTime:10,pnlPct:3};
 const out=A.summarize([row,{...row,side:'SHORT',exitTime:15,pnlPct:-2},{...row,open:true},{...row,entryTime:0}],1,18,200);
 assert.equal(out.net,2);assert.equal(out.drawdown,4);assert.equal(out.wins,1);assert.equal(out.short.net,-4);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import B from '../bootstrap-4h.js';

test('Bootstrap uses the original NumPy random stream',()=>{
 const rng=B.pcg(42);
 assert.deepEqual(Array.from({length:5},rng),[0.7739560485559633,0.4388784397520523,0.8585979199113825,0.6973680290593639,0.09417734788764953]);
});

test('both brackets resolve stop first; directional funding and both fees are included',()=>{
 const from=Date.UTC(2026,5,1),to=from+B.H*B.HORIZON,left=from-B.H*B.LOOKBACK;
 const bars=Array.from({length:(to-left)/B.M},(_,i)=>({t:left+i*B.M,o:100,h:101,l:99,c:100}));
 const rates=Array.from({length:7},(_,i)=>({t:from+i*2*B.H,mark:100,rate:.0001}));
 for(const d of [1,-1]){
  const p={d,side:d===1?'LONG':'SHORT',stop:100-d*3,target:100+d*5};
  const fill=B.sizeAt(p,100,10000);
  assert.equal(B.exitAt(fill,{o:100,h:108,l:92,c:100}).reason,'STOP');
  const copy=bars.map(x=>({...x}));
  copy[8*B.LOOKBACK+17].h=108;
  copy[8*B.LOOKBACK+17].l=92;
  const out=B.backtest(copy,rates,{from,to,planAt:()=>p});
  assert.equal(out.rows.length,1);
  assert.equal(out.rows[0].reason,'STOP');
  assert.ok(Math.abs(out.funding+d*fill.qty*.01)<1e-10);
  assert.ok(out.fees>0&&out.net<0);
 }
 assert.throws(()=>B.backtest(bars,rates.filter((_,i)=>i!==2),{from,to}),/fonlama kaydı/);
 assert.throws(()=>B.backtest(bars.filter((_,i)=>i!==12),rates,{from,to}),/mum/);
});

import test from 'node:test';import assert from 'node:assert/strict';import E from '../bot-settings-structure.js';import N from '../sniper-model.js';
const M=N.M,S=Date.UTC(2024,0,1),period=2*M;
const lows=[97,96,95,94,96,97,98,92,93,94],closes=[100,100,100,100,100,100,100,93,94,95];
const raw=lows.flatMap((lo,i)=>[[S+i*period,100,101,lo,100,10],[S+i*period+M,100,101,lo,closes[i],10]]);
raw[16][1]=94;raw[16][2]=101;
test('genuine closed pivot break: right-side confirmation before opposite lower close',()=>{
 const a=E.bars(raw,M,period),e=E.signals(a,period);
 assert.equal(e.get(S+8*period)?.down,true);assert.equal([...e.keys()].some(t=>t<S+8*period),false);
 const broken=E.create({BTCUSDT:raw},{},M);assert.equal(broken.opposite('BTCUSDT','1h','ltf',1,S+8*period),true);assert.equal(broken.opposite('BTCUSDT','1h','ltf',1,S+8*period-1),false);
 const missing=E.create({BTCUSDT:raw.filter(r=>r[0]!==S+4*M)},{},M);assert.equal(missing.opposite('BTCUSDT','1h','ltf',1,S+8*period),false);
});
test('existing paper simulator exits at next actual candle open, not pivot or future candle',()=>{
 const p={id:'a',symbol:'BTCUSDT',setupTf:'1h',side:1,mode:'day',limit:100,stop:96,target:112,decisionAt:S,signalAt:S,expiry:S+4*M,score:80};
 const run=(frame,target)=>N.simulate({barsBySymbol:{BTCUSDT:raw},candidates:[{...p,setupTf:frame}],start:S,end:S+20*M,config:{fee:0,slip:0,cardPolicy:{target,stopPct:10}}});
 for(const [f,t,reason] of [['1h','ltf','LTF_BREAK'],['15m','htf','HTF_BREAK']]){
  const z=run(f,t);assert.equal(z.ledger.length,1);assert.equal(z.ledger[0].exitAt,S+8*period);assert.equal(z.ledger[0].exitPrice,94);assert.equal(z.ledger[0].reason,reason);
 }
});

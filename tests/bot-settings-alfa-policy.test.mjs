import test from 'node:test';import assert from 'node:assert/strict';
import P from '../alfa-pa-v2/paper-session.js';
import B from '../alfa-pa-v2/card-backtest.js';
const T=Date.UTC(2026,11,25),U=300000,q=(bid,ask,now)=>({source:'BINANCE_USDM',bid,ask,exchangeAt:now,receivedAt:now});
const sig=(id='a',symbol='BTCUSDT',at=T+U,tf='30m')=>({id,symbol,tf,side:1,signalAt:at,entryAt:at,stop:95,tp1:110,tp2:115,confidence:70,reasons:['BULL_SWEEP']});
const step=(s,now,quotes,candidates=[],more={})=>P.advance(s,{now,market:'BINANCE_USDM',quotes,candidates,...more});
const create=card=>P.create('x',T,{feePct:.05,slipPct:0,cardPolicy:{cash:1000,available:500,allocation:'fixed',amount:50,leverage:2,stopPct:2,target:'pct:4',...card}});
test('shared sizing on actual quote, selected stop and target, no TP stage invented if final target precedes TP1',()=>{
 const at=T+U,s=step(create({}),at,{BTCUSDT:q(100,100,at)},[sig()]);const p=Object.values(s.positions)[0];assert.ok(p);assert.equal(p.qty,1);assert.equal(p.sl,98);assert.equal(p.tp1,null);assert.equal(p.tp2,104);
 const z=step(s,at+1000,{BTCUSDT:q(104,104,at+1000)});assert.equal(z.ledger.length,1);assert.equal(z.ledger[0].closeReason,'TP2_TARGET');assert.equal(z.ledger[0].fills.length,2);
});
test('real TP1 moves stop only when selected, legacy stop default retained if blank',()=>{
 const at=T+U;let s=step(create({target:null,stopPct:null,tp1Stop:'entry+1'}),at,{BTCUSDT:q(100,100,at)},[sig()]);
 s=step(s,at+1000,{BTCUSDT:q(110,110,at+1000)});let p=Object.values(s.positions)[0];assert.ok(p.tp1Hit);assert.equal(p.sl,101);assert.ok(p.remQty<p.qty&&p.remQty>0);
 assert.throws(()=>create({tp2Stop:'tp1'}),/TP2/);
});
test('selected per-frame/per-pair caps, AI missing rejects and native risk still applies',()=>{
 const at=T+U,quotes={BTCUSDT:q(100,100,at),ETHUSDT:q(100,100,at)},s=create({maxPair:2,maxFrame:1,maxOpen:3});
 const z=step(s,at,quotes,[sig('a'),sig('b','BTCUSDT',at,'1h'),sig('c','BTCUSDT',at,'2h'),sig('d','ETHUSDT',at,'30m')]);
 assert.equal(Object.keys(z.positions).length,2);assert.ok(Object.keys(z.positions).every(x=>x.startsWith('BTCUSDT|')));
 const x=step(create({aiScore:70}),at,quotes,[sig()]);assert.equal(Object.keys(x.positions).length,0);
 const y=step(create({aiScore:70}),at,quotes,[{...sig(),marketScore:90,marketScoreAt:at}]);assert.equal(Object.keys(y.positions).length,1);
});
test('real opposite closed candidate or actual structure evidence closes dynamic target at current quote',()=>{
 const at=T+U,s=step(create({target:'reverse'}),at,{BTCUSDT:q(100,100,at)},[sig()]);
 const z=step(s,at+U,{BTCUSDT:q(101,101,at+U)},[{...sig('b','BTCUSDT',at+U),side:-1,stop:105,tp1:90,tp2:85}]);assert.equal(z.ledger[0].closeReason,'REVERSE');assert.equal(z.ledger[0].exitPrice,101);
 const a=step(create({target:'ltf'}),at,{BTCUSDT:q(100,100,at)},[sig()]);const b=step(a,at+U,{BTCUSDT:q(101,101,at+U)},[],{structures:{'BTCUSDT|30m|ltf|1':{at:at+U,opposite:true,level:99}}});assert.equal(b.ledger[0].closeReason,'LTF_BREAK');
});
test('historical same policy uses actual open, stop-first on ambiguous real bar, no exact book claim',()=>{
 const rows=Array.from({length:5},(_,i)=>{const t=T+i*U;return [t,100,i===1?106:101,i===1?97:99,100,10,t+U-1];});
 const r=B.run({bySymbol:{BTCUSDT:rows},funding:{BTCUSDT:[]},candidates:[sig()],start:T,end:T+5*U,unit:U,wallet:create({}).cfg});
 assert.equal(r.mode,'PAPER_BACKTEST');assert.equal(r.timePrecision,'CANDLE');assert.match(r.executionAssumption,/spread not available historically/);assert.equal(r.closed,1);assert.equal(r.ledger[0].closeReason,'STOP_LOSS');assert.equal(r.ledger[0].entry,100);assert.equal(r.ledger[0].exitPrice,98);assert.equal(r.ledger[0].fills[1].timePrecision,'CANDLE');
});

test('actual Alfa worker supports date-based V2 backtest without live state',async()=>{
 const {default:fs}=await import('node:fs'),{default:vm}=await import('node:vm'),dir=new URL('../alfa-pa-v2/',import.meta.url);
 const w=vm.createContext({console});w.self=w;w.postMessage=x=>w.result=x;w.importScripts=(...files)=>{for(const f of files)vm.runInContext(fs.readFileSync(new URL(f.split('?')[0],dir),'utf8'),w)};
 vm.runInContext(fs.readFileSync(new URL('worker.js',dir),'utf8'),w);const raw=Array.from({length:800},(_,i)=>{const t=T+i*U,p=100+Math.sin(i/13)*3;return [t,p,p+1,p-1,p,100,t+U-1]});
 const input={type:'BACKTEST',market:'BINANCE_USDM',bySymbol:{BTCUSDT:raw},seeds:{},funding:{BTCUSDT:[]},start:T+400*U,end:T+800*U,frame:'card:12h',variant:'trigger',minConfidence:55,wallet:create({}).cfg};
 w.onmessage({data:{id:'test',input}});assert.equal(w.result.ok,true,w.result.error);assert.equal(w.result.backtest.mode,'PAPER_BACKTEST');assert.equal(w.result.backtest.timePrecision,'CANDLE');assert.equal(w.result.backtest.start,input.start);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {compute,STEP,WARMUP} from '../obvx-signals.mjs';
import {create,apply,history} from '../obvx-bot-engine.mjs';
import {FRAME,key,defaults,selectedSymbols,forwardSignal,requireCoverage,backtest} from '../obvx-runner.mjs';
import {decodeKlines} from '../don-czf-data.mjs';
import book from '../paper-market-close-data.js';

const symbol='BTCUSDT',k=key(symbol),base=Date.parse('2026-06-01T00:00Z'),anchor=base-WARMUP*STEP;
const price=i=>100+5*Math.sin((i+47)/8)+Math.sin(i/13);
const raw=Array.from({length:WARMUP+240},(_,j)=>{
  const i=j-WARMUP,t=anchor+j*STEP,o=price(i),c=price(i+1);
  return [t,o,Math.max(o,c)+.5,Math.min(o,c)-.5,c,100+20*Math.cos(i/3),t+STEP-1];
});
function settlements(from,until){
  const step=STEP*4,rows=[];
  for(let t=Math.ceil(from/step)*step;t<=until;t+=step)
    rows.push({symbol,fundingTime:t,markPrice:100,fundingRate:.0001});
  return rows;
}
const host={
  request:async(path,q)=>{
    assert.equal(q.symbol,symbol);
    if(path==='/fundingRate')return settlements(q.startTime,q.endTime);
    assert.equal(path,'/klines');
    assert.equal(q.interval,FRAME);
    return raw.filter(r=>r[0]>=q.startTime&&r[0]<=q.endTime).slice(0,q.limit);
  }
};
const quote=t=>({source:'BINANCE_USDM',bid:99.9,ask:100.1,exchangeAt:t,receivedAt:t});
const data=decodeKlines(raw,STEP);
const {signals}=compute(data,{now:data.at(-1).closeTime});
const crosses=data.map((bar,i)=>({at:bar.closeTime,entry:signals[i],price:bar.close,i})).filter(e=>e.entry&&e.at>base);
test('market, list and selected-pair selection never substitute non-Binance or spot contracts',()=>{
  const listed={s:'BTCUSDT.P',src:'bnf'},ctx={curSym:listed,syms:[listed],favLists:[{id:'one',pairs:['ETHUSDT.P',listed,listed]}]};
  assert.deepEqual(selectedSymbols(ctx,'current'),[symbol]);
  assert.deepEqual(selectedSymbols(ctx,'pair:BTCUSDT'),[symbol]);
  assert.deepEqual(selectedSymbols(ctx,'fl:one'),[symbol,'ETHUSDT']);
  assert.deepEqual(selectedSymbols(ctx,'radar','one'),[symbol,'ETHUSDT']);
  assert.throws(()=>selectedSymbols(ctx,'pair:ETHUSDT'),/katalog/);
  for(const invalid of ['BTCUSDT',{...listed,src:'kraken'},{...listed,venue:'okx'},'BTCUSDT.P@BYBIT']){
    assert.throws(()=>selectedSymbols({...ctx,curSym:invalid},'current'),/Binance/);
    assert.throws(()=>selectedSymbols({...ctx,favs:[invalid]},'all_favs'),/Binance/);
  }
  assert.throws(()=>selectedSymbols({...ctx,favs:Array.from({length:7},(_,i)=>i+'XUSDT.P')},'all_favs'),/6 parite/);
});
test('two missed crossings: fresh market exit only, never a stale reversal or repeated fill on reload',async()=>{
  const [first,second,third]=crosses;
  assert.equal(first.entry,third.entry);
  assert.equal(first.entry,-second.entry);
  const initial=create(defaults,[symbol]),cache=new Map(),args={host,symbol,anchor,cache};
  initial.boundaries[k]=first.at-STEP;
  const event=await forwardSignal({...args,previous:initial.boundaries[k],end:first.at});
  const open=apply(initial,{symbol,frame:FRAME,event,funding:[],now:first.at+10,quote:quote(first.at+10)});
  assert.equal(open.positions[k].side,first.entry);
  const reconnect=await forwardSignal({...args,previous:first.at,end:third.at,position:open.positions[k]});
  assert.equal(reconnect.entry,-first.entry);
  assert.equal(reconnect.exitOnly,true);
  const fill={symbol,frame:FRAME,event:reconnect,now:third.at+1000,
    funding:settlements(first.at+10,third.at),allowEntry:!reconnect.exitOnly};
  assert.throws(()=>apply(open,{...fill,quote:quote(first.at)}));
  assert.equal(open.ledger.length,0);
  const end=apply(open,{...fill,quote:quote(third.at+1000)});
  assert.equal(end.ledger.length,1);assert.deepEqual(end.positions,{});
  assert.equal(end.ledger[0].exitPrice,first.entry===1?99.9:100.1);
  const reloaded=JSON.parse(JSON.stringify(end));
  const current=await forwardSignal({...args,cache:new Map(),previous:third.at,end:third.at});
  assert.equal(current.entry,third.entry);
  assert.equal(apply(reloaded,{...fill,event:current,allowEntry:true,quote:quote(third.at+1000)}),reloaded);
});
test('tests use the opening after each closed signal and never post end-of-window exits to the ledger',async()=>{
  const t=await backtest({host,symbols:[symbol],policy:defaults,from:'2026-06-01',to:'2026-06-20',now:base+240*STEP});
  const expected=signals.flatMap((entry,i)=>entry&&i<raw.length-1?[{entry,i}]:[]);
  assert.equal(t.rows.length,expected.length);
  assert.ok(t.closed>2);
  for(const [j,p] of t.rows.entries()){
    assert.equal(p.entryAt,data[expected[j].i].closeTime);
    assert.equal(p.entry,raw[expected[j].i+1][1]);
    assert.equal(p.side,expected[j].entry===1?'LONG':'SHORT');
    assert.equal(p.status,j===expected.length-1?'open':'closed');
    assert.equal(p.source,'backtest');assert.equal(p.backtest,true);
  }
  assert.equal(t.rows.at(-1).exit,null);
  assert.ok(Math.abs(t.rows.reduce((v,r)=>v+r.pnl,t.initial)-t.equity)<1e-8);
});
test('missing candles, absent funding coverage and aborts are failures, not zero-cost simulations',async()=>{
  const args={symbol,anchor,previous:base,end:base+STEP,cache:new Map()};
  await assert.rejects(forwardSignal({...args,host:{request:async()=>raw.slice(1,WARMUP+1)}}),/eksik/);
  await assert.rejects(forwardSignal({...args,host:{request:async()=>[]}}),/eksik/);
  assert.equal(args.cache.size,0);
  assert.throws(()=>requireCoverage(symbol,[],base,base+4*STEP),/Fonlama/);
  assert.throws(()=>requireCoverage(symbol,[{fundingTime:base+8*STEP}],base,base+9*STEP),/boşluk/);
  const ctrl=new AbortController();ctrl.abort();
  await assert.rejects(backtest({host,symbols:[symbol],policy:defaults,from:'2026-06-01',to:'2026-06-19',signal:ctrl.signal,now:base+240*STEP}),{name:'AbortError'});
});
test('mark refresh reads only one book, stale quotes cannot populate an open net',async()=>{
  const requests=[];
  const get=t=>({request:async path=>{requests.push(path);return [{symbol,bidPrice:'99',askPrice:'100',time:t}];}});
  const now=base+20000;
  assert.equal((await book.fetchQuotes(get(now),[symbol],null,()=>now)).quotes[symbol].bid,99);
  await assert.rejects(book.fetchQuotes(get(base),[symbol],null,()=>now),/kotasyon/);
  assert.deepEqual(requests,['/ticker/bookTicker','/ticker/bookTicker']);
  const open=apply(create(defaults,[symbol]),{symbol,frame:FRAME,event:crosses[0],historical:true,funding:[]});
  assert.equal(history(open,{})[0].pnl,null);
});

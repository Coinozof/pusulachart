import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const html = readFileSync(new URL('../index.html',import.meta.url),'utf8');
function region(from,to) {
  const start = html.indexOf(from);
  const end = html.indexOf(to,start);
  assert.ok(start>=0 && end>start);
  return html.slice(start,end);
}
const engine = region('var PusulaPine','/* ===== Gösterge kataloğu:');
const arsiTf = region('function arsiTfKey(','function arsiChartWindow(');
const worker = region('function createPineChartRuntime()','function getPineChartWorker(');
const day = 864e5;
const start = Date.UTC(2026,8,1);
const rows = (count,step)=>Array.from({length:count},(_,i)=>{
  const c=100+Math.sin(i/10)*20+i/4;
  return {t:start+i*step,closeTime:start+(i+1)*step,o:c-1,h:c+2,l:c-2,c,v:100};
});
function runtime(globals={}) {
  const context=createContext(globals);
  runInContext(engine+arsiTf+worker,context);
  return {engine:context.PusulaPine,run:context.createPineChartRuntime(),normalizeTf:context.arsiTfKey};
}

test('requests missing data and matches direct calculation with external and updated candles',()=>{
  const {engine,run}=runtime();
  const code=`//@version=5
indicator("External prices")
plot(request.security("TEST:FEED", "D", close), "External")
plot(close, "Chart")`;
  const chart=rows(40,day/4), feed=rows(10,day);
  const options={compatV6:true,tf:'360',sym:'TEST:CHART',lastConfirmed:false,nowMs:chart.at(-1).t};
  const job={id:1,code,chart,options,changes:[],frames:[],arsi:false};
  assert.deepEqual(structuredClone(run(structuredClone(job))),{id:1,request:['TEST:FEED','D']});
  const key='TEST:FEED|D';
  const resolved={...job,id:2,chart:undefined,changes:[[key,feed]],frames:[key]};
  const expected=bars=>engine.run(code,bars,{...options,ext:()=>feed});
  assert.deepEqual(run(structuredClone(resolved)).out,expected(chart));
  const last={...chart.at(-1),c:150,h:151};
  const update={...resolved,id:3,last,changes:[]};
  assert.deepEqual(run(structuredClone(update)).out,expected([...chart.slice(0,-1),last]));
  const empty={...update,id:4,last:undefined,changes:[[key,[]]]};
  const result=run(structuredClone(empty)).out;
  assert.equal(result.need.length,0);
  assert.ok(result.plots[0].v.every(Number.isNaN));
});

test('cooperative chart jobs yield and return the same MTF strategy result',async()=>{
  let clock=0,yields=0;
  const {engine,run}=runtime({
    performance:{now:()=>clock+=4},
    setTimeout:resume=>{yields++;queueMicrotask(resume);}
  });
  const code=`//@version=5
strategy("Paced MTF")
source = request.security("TEST:FEED", "D", close)
if ta.crossover(close, ta.sma(close, 3))
    strategy.entry("LONG", strategy.long)
if ta.crossunder(close, ta.sma(close, 3))
    strategy.close("LONG")
plot(source, "Day")`;
  const chart=rows(120,day/6), feed=rows(20,day);
  const options={compatV6:true,tf:'240',sym:'TEST:CHART',lastConfirmed:true,nowMs:chart.at(-1).closeTime};
  const job={id:1,code,chart,options,changes:[],frames:[],pace:true};
  assert.deepEqual(structuredClone(await run(structuredClone(job))),{id:1,request:['TEST:FEED','D']});
  const key='TEST:FEED|D';
  const result=await run(structuredClone({...job,id:2,chart:undefined,changes:[[key,feed]],frames:[key]}));
  assert.ok(yields>0);
  assert.deepEqual(result.out,engine.run(code,chart,{...options,ext:()=>feed}));
});

test('preserves the ARSI timeframe normalization and external series cache',()=>{
  const {engine,run,normalizeTf}=runtime();
  const code=`//@version=5
indicator("Normalized MTF")
plot(request.security(syminfo.tickerid, "D", ta.sma(close, 3)), "Daily average")
plot(request.security(syminfo.tickerid, "240", close), "Chart")`;
  const chart=rows(120,day/6), feed=rows(20,day);
  const options={compatV6:true,tf:'240',sym:'TEST:CHART',strictMtf:true,lastConfirmed:true};
  const ext=(symbol,tf)=>symbol===options.sym && normalizeTf(tf)==='1D' ? feed : null;
  const direct=engine.run(code,chart,{...options,normalizeTf,ext});
  const job={id:1,code,chart,options,changes:[['1D',feed]],frames:['1D'],arsi:true};
  assert.deepEqual(run(structuredClone(job)).out,direct);
  assert.deepEqual(run(structuredClone({...job,id:2,chart:undefined,changes:[]})).out,direct);
});

test('a ready candle job can run ahead of a deferred update and uses the latest queued snapshot',()=>{
  let now=0, timerId=0;
  const timers=new Map(), sent=[], pineChartResults=new Map();
  const lane={worker:{postMessage:message=>sent.push(message)},work:null,queue:new Map(),feeds:new Map(),
    sentChart:null,timer:0,timerAt:0};
  const context=createContext({pineChartResults,loadSeq:1,openingChart:1,performance:{now:()=>now},getPineChartWorker:lane=>lane.worker,
    setTimeout:(callback,delay)=>{timers.set(++timerId,{at:now+delay,callback});return timerId;},
    clearTimeout:id=>timers.delete(id)});
  const schedule=runInContext(region('function clearPineChartQueue(','function snapshotPineChart(')+'\nschedulePineChartJob',context);
  const advance=time=>{
    now=time;
    for(const [id,timer] of [...timers]) {
      if(timer.at>now) continue;
      timers.delete(id);
      timer.callback();
    }
  };
  const candles=rows(3,day), late={uid:'live',id:1,load:1,item:{code:'a'},readyAt:160,feeds:new Map(),
    record:{},source:candles,bars:candles,options:{}};
  pineChartResults.set(late.uid,late.record);
  lane.queue.set(late.uid,late);
  schedule(lane);
  advance(40);
  assert.equal(sent.length,0);
  const close={...late,uid:'close',id:2,readyAt:40,record:{}};
  pineChartResults.set(close.uid,close.record);
  lane.queue.set(close.uid,close);
  schedule(lane);
  advance(40);
  assert.deepEqual(sent.map(job=>job.id),[2]);
  assert.equal(sent[0].pace,true);

  context.openingChart=-1;
  lane.work=null;
  const last={...candles.at(-1),c:210}, latest={...late,id:3,readyAt:170,bars:[...candles.slice(0,-1),last]};
  lane.queue.set(late.uid,latest);
  schedule(lane);
  advance(160);
  assert.equal(sent.length,1);
  advance(170);
  assert.deepEqual(sent.map(job=>job.id),[2,3]);
  assert.equal(sent.at(-1).last.c,210);
  assert.equal(sent.at(-1).pace,false);
});

test('watchlist capabilities come from Pine calls rather than comments or quoted text',()=>{
  const capability=runInContext(region('const watchlistPineCapabilities=','function wlEngItems()')+'\nwatchlistPineCapability',createContext({}));
  assert.equal(capability('indicator("strategy() alert()")\n// alertcondition(true)\nplot(close)'),null);
  assert.equal(capability("indicator('An escaped \\'alert()\\'')\nplot(close)"),null);
  assert.equal(capability('indicator("Test")\nalertcondition\n(close>0,"AL","Al")'),'Alarm');
  assert.equal(capability('strategy("Test")\nalert("close")'),'Strateji');
  assert.equal(capability('indicator("Test")\ncustom.alert(close)'),null);
  assert.equal(capability('study("Legacy")\nstrategy.exit("Long")'),'Strateji');
});

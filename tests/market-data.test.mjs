import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const app = readFileSync(new URL('../index.html',import.meta.url),'utf8');
function region(from,to) {
  const start = app.indexOf(from);
  const end = app.indexOf(to,start);
  assert.ok(start>=0 && end>start);
  return app.slice(start,end);
}
const hour=3_600_000, day=24*hour, base=Date.UTC(2026,9,1);
const bar=(t,close=50,volume=100)=>[t,50,52,48,close,volume];
const points=(step,count=10,begin=base)=>Array.from({length:count},(_,i)=>bar(begin+i*step));
const series=(bars,fields={})=>({symbol:'THYAO.IS',bars,...fields});

function testWorker(response) {
  const requests = [];
  const context = createContext({
    CFG:{worker:'https://data.test'},URLSearchParams,
    fetchJson:async href=>{
      const url=new URL(href);
      const params=Object.fromEntries(url.searchParams);
      requests.push(params);
      return response(params);
    }
  });
  runInContext(region('function sanitizeBars(','function getUtc3Cache(')
    +region('const workerIntervalMs','function calendarSpotBars('),context);
  return {context,requests,read:(tf,before=null)=>context.workerMarketBars({id:'THYAO.IS'},tf,before)};
}
const daily={yi:'1d',yr:'max',ms:day};
const monthly={yi:'1mo',yr:'max',ms:30*day};

test('rejects monthly rows on a daily request even when they claim the requested interval',async()=>{
  const {read,requests}=testWorker(()=>series(points(30*day),{interval:'1d'}));
  await assert.rejects(read(daily),{code:'worker_interval'});
  assert.equal(requests[0].range,'5y');
});

test('rejects a slower intraday series when metadata is absent',async()=>{
  const {read}=testWorker(()=>series(points(hour)));
  await assert.rejects(read({yi:'30m',yr:'1mo',ms:hour/2}),{code:'worker_interval'});
});

test('keeps weekday gaps and strips an appended zero-volume quote',async()=>{
  const rows=[
    ...points(hour/2,4),...points(hour/2,4,base+3*day),
    [base+3*day+2*hour,53,53,53,53,0]
  ];
  const {read}=testWorker(()=>series(rows,{time:base+3*day+2*hour+5500,price:53}));
  const result=await read({yi:'30m',yr:'1mo',ms:hour/2});
  assert.equal(result.bars.length,8);
  assert.equal(result.bars.at(-1).c,50);
  assert.equal(result.price,53);
  assert.equal(result.provenance.evidence,'observed');
});

test('uses explicit hour aliases and retains real intraday OHLC movement',async()=>{
  const rows = points(hour);
  rows[9] = bar(base+9*hour,51,0);
  const {read}=testWorker(()=>series(rows,{interval:'1h',time:rows[9][0],price:51}));
  const result=await read({yi:'60m',yr:'1mo',ms:hour});
  assert.equal(result.bars.length,10);
  assert.equal(result.provenance.evidence,'declared');
});

test('falls back from quarterly to verified monthly and removes a trailing daily row',async()=>{
  const rows = points(30*day);
  const quoteAt = rows.at(-1)[0]+3*day;
  const {read,requests}=testWorker(({range})=>range==='max'
    ? series(points(91*day))
    : series([...rows,bar(quoteAt,51,500)],{time:quoteAt,price:51}));
  const result=await read(monthly);
  assert.deepEqual(requests.map(p=>p.range),['max','10y']);
  assert.equal(result.bars.length,10);
  assert.equal(result.bars.at(-1).t,rows.at(-1)[0]);
  assert.equal(result.provenance.interval,'1mo');
});

test('validates the cadence before filtering the longer history response',async()=>{
  const rows = points(day);
  const {read,requests}=testWorker(()=>series(rows));
  const result=await read(daily,base+2*day);
  assert.equal(requests[0].range,'10y');
  assert.equal(result.bars.length,2);
  assert.ok(result.bars.every(row=>row.t<base+2*day));
  assert.equal(result.provenance.evidence,'observed');
});

function foregroundBinance(fetch) {
  const hosts=['https://first.test','https://backup.test','https://last.test'];
  const timers=new Map();
  const context=createContext({AbortController,BN_REST:hosts,preferredBinanceChartHost:hosts[0],fetchJson:fetch,
    setTimeout:callback=>{const key=Symbol();timers.set(key,callback);return key;},
    clearTimeout:key=>timers.delete(key)});
  runInContext(region('async function fetchForegroundBinance(','async function bnKlines('),context);
  return {load:signal=>context.fetchForegroundBinance('/klines',signal,data=>data),hosts,timers};
}

test('tries the next Binance host without waiting for its timer when the first host rejects',async()=>{
  const calls=[];
  const {load,hosts,timers}=foregroundBinance(async url=>{
    calls.push(new URL(url).origin);
    if (calls.length===1) throw Error('HTTP 403');
    return [42];
  });
  assert.deepEqual(await load(new AbortController().signal),[42]);
  assert.deepEqual(calls,hosts.slice(0,2));
  assert.equal(timers.size,0);
});

test('cancels backups and ignores late host failures after a symbol switch',async()=>{
  let rejectFirst, calls=0;
  const {load,timers}=foregroundBinance(()=>{
    calls++;
    return new Promise((_,reject)=>{rejectFirst=reject;});
  });
  const request=new AbortController();
  const pending=load(request.signal);
  request.abort();
  await assert.rejects(pending,{name:'AggregateError'});
  rejectFirst(Error('Host replied after being aborted'));
  await Promise.resolve();
  assert.equal(calls,1);
  assert.equal(timers.size,0);
});

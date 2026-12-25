import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {create,cost,market}=require('../futures-data-engine.js');
const T=Date.UTC(2026,11,25,12), M=300000;
const base='https://fapi.binance.com/fapi/v1';
const url=(symbol,from,end,n=1500,interval='5m')=>base+'/klines?symbol='+symbol+'&interval='+interval+'&startTime='+from+'&endTime='+end+'&limit='+n;
const page=(start,count,unit=M)=>Array.from({length:count},(_,i)=>[start+i*unit,'100','105','95','103','2',start+(i+1)*unit-1,'206',5,'1','103','0']);
const flush=()=>new Promise(r=>setImmediate(r));
function fake(){
 let t=T,seq=0;
 const timers=new Map(),clock={now:()=>t,setTimer:(fn,delay)=>{const id=++seq;timers.set(id,{at:t+delay,fn});return id;},clearTimer:id=>timers.delete(id)};
 return {clock,async advance(ms){const end=t+ms;for(;;){await flush();const x=[...timers].filter(([,v])=>v.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!x)break;timers.delete(x[0]);t=x[1].at;x[1].fn();}t=end;await flush();},now:()=>t};
}
test('identical closed candles across 11 bots share one request, exact verified slices across lookbacks, no cross-venue mix',async()=>{
 const f=fake(),b=create(f.clock),start=T-100*M;let calls=0;
 const send=async()=>{calls++;return page(start,100);};
 const a=url('BTCUSDT',start,T-1,100),reordered=base+'/klines?limit=100&endTime='+(T-1)+'&interval=5m&symbol=BTCUSDT&startTime='+start;
 const out=await Promise.all(Array.from({length:11},(_,i)=>b.request(i%2?a:reordered,{send})));
 assert.equal(calls,1);assert.ok(out.every(x=>x.length===100));
 out[0][0][4]='bad';assert.equal(out[1][0][4],'103');
 const slice=await b.request(url('BTCUSDT',start+10*M,start+20*M-1,10),{send:async()=>{throw Error('uncached');}});
 assert.deepEqual(slice,page(start+10*M,10));
 await b.request(a.replace('fapi.binance.com/fapi','dapi.binance.com/dapi'),{send});
 assert.equal(calls,2);
});
test('adjacent verified historical pages can satisfy a wider request, malformed/gapped rows cannot',async()=>{
 const f=fake(),b=create(f.clock),start=T-20*M;let calls=0;
 const send=async u=>{calls++;const p=new URL(u).searchParams;return page(+p.get('startTime'),+p.get('limit'));};
 await b.request(url('ETHUSDT',start,start+10*M-1,10),{send});
 await b.request(url('ETHUSDT',start+10*M,T-1,10),{send});
 const result=await b.request(url('ETHUSDT',start,T-1,20),{send});
 assert.equal(calls,2);assert.deepEqual(result,page(start,20));
 const gap=url('SOLUSDT',start,T-1,20);
 await b.request(gap,{send:async()=>page(start,19)});
 const good=await b.request(gap,{send});assert.equal(good.length,20);assert.equal(calls,3);
});
test('live quote never cached after completion and aborting one subscriber preserves other bot',async()=>{
 const f=fake(),b=create(f.clock);let calls=0,done;
 const u=base+'/ticker/bookTicker',a=new AbortController();
 const send=async()=>{calls++;return new Promise(r=>done=r)};
 const x=b.request(u,{send,signal:a.signal}),y=b.request(u,{send});await flush();
 a.abort();await assert.rejects(x);done([{symbol:'BTCUSDT',bidPrice:'100',askPrice:'101'}]);assert.equal((await y)[0].symbol,'BTCUSDT');
 assert.equal(calls,1);
 await b.request(u,{send:async()=>{calls++;return [{symbol:'BTCUSDT',bidPrice:'101',askPrice:'102'}]}});
 assert.equal(calls,2);
});
test('weighted rolling budget and priority with all bots/timeframes, respects shared browser locks',async()=>{
 const f=fake(),storageMap=new Map(),storage={getItem:k=>storageMap.get(k),setItem:(k,v)=>storageMap.set(k,v)};
 let chain=Promise.resolve();const locks={request:(_name,_opts,fn)=>{const p=chain.then(fn);chain=p.catch(()=>{});return p;}};
 const a=create({...f.clock,storage,locks}),b=create({...f.clock,storage,locks}),log=[];
 const send=async(u)=>{log.push({at:f.now(),weight:cost(market(u)),u});return []};
 const all=Array.from({length:120},(_,i)=>(i%2?a:b).request(url('PAIR'+i+'USDT',T-1500*M,T-1),{send}));
 await f.advance(1000);
 const priority=a.request(base+'/ticker/bookTicker',{send,priority:true});
 await f.advance(150000);
 await Promise.all(all);await priority;
 const first=log.findIndex(x=>x.u.endsWith('bookTicker'));assert.ok(first>=0&&first<30,first);
 for(const x of log){const win=log.filter(y=>y.at<=x.at&&y.at>x.at-60000);assert.ok(win.reduce((n,y)=>n+y.weight,0)<=600,win.length);assert.ok(win.length<=120);}
 assert.equal(log.length,121);
});
test('rate limit blocks queued work and admission without sending, resumes after expiry',async()=>{
 const f=fake();let until=0,sendCount=0;let finish;
 const b=create({...f.clock,maxConcurrent:1,cooldown:()=>until});
 const a=b.request(url('AUSDT',T-1500*M,T-1),{send:async()=>{sendCount++;await new Promise(r=>finish=r);until=f.now()+120000;throw Object.assign(Error('HTTP 418'),{status:418});}});
 const queued=b.request(url('BUSDT',T-1500*M,T-1),{send:async()=>{sendCount++;return []}});
 const pa=assert.rejects(a,{status:418}),pq=assert.rejects(queued,{status:429});
 await flush();finish();await pa;await pq;
 await assert.rejects(b.request(url('CUSDT',T-1500*M,T-1),{send:async()=>{sendCount++;return []}}),{status:429});
 assert.equal(sendCount,1);await f.advance(120001);
 await b.request(url('CUSDT',T-1500*M,T-1),{send:async()=>{sendCount++;return []}});assert.equal(sendCount,2);
});

test('standard bot scope delegates to the common broker with caller cancellation intact',async()=>{
 const scope=require('../bot-scope.js'),controller=new AbortController(),seen=[];
 const host={centralFuturesData:true,request:async(r,q,s)=>{seen.push(s);return ['ok'];}};
 assert.deepEqual(await scope.read(host,'/klines',{symbol:'BTCUSDT',endTime:1},controller.signal),['ok']);
 controller.abort();await assert.rejects(scope.read(host,'/klines',{symbol:'BTCUSDT',endTime:1},controller.signal));
 assert.deepEqual(seen,[controller.signal]);
});

test('real exchange used-weight header can pause the queue before a 429',async()=>{
 const f=fake();let n=0;const b=create(f.clock),u=base+'/ticker/bookTicker';
 b.observeWeight(1900);
 const result=b.request(u,{send:async()=>{n++;return []},priority:true});
 await f.advance(59999);assert.equal(n,0);
 await f.advance(1001);await result;assert.equal(n,1);
});

test('foreground catalogue and chart reserve works even with older saturated background queue',async()=>{
 const f=fake(),b=create(f.clock),log=[];
 const send=async u=>{log.push(u);return []};
 const background=Array.from({length:60},(_,i)=>b.request(url('PAIR'+i+'USDT',T-1500*M,T-1),{send}));
 await f.advance(40000);
 assert.equal(log.length,50);
 const catalogue=base+'/exchangeInfo';
 const front=b.request(catalogue,{priority:true,send});
 await f.advance(1000);assert.ok(log.includes(catalogue),'reserved foreground slot must not wait for older background work');
 await front;await f.advance(85000);await Promise.all(background);
});

test('bot incremental closed-bar requests budget the actual candle count, not 1500',async()=>{
 const scope=require('../bot-scope.js'),seen=[];
 const host={centralFuturesData:true,request:async(r,p)=>{seen.push(p);return page(p.startTime,p.limit);}};
 await scope.read(host,'/klines',{symbol:'BTCUSDT',interval:'5m',startTime:T-M,endTime:T-1,limit:1500});
 assert.equal(seen[0].limit,1);
 assert.equal(cost(market(url('BTCUSDT',T-M,T-1,seen[0].limit))),1);
 await scope.read(host,'/klines',{symbol:'BTCUSDT',interval:'5m',startTime:T-1500*M,endTime:T-1,limit:1500});
 assert.equal(seen[1].limit,1500);
});

import {test} from 'node:test';import assert from 'node:assert/strict';import {Miniflare} from 'miniflare';
const origin='https://coinozof.github.io',A='a'.repeat(64),B='b'.repeat(64),C='c'.repeat(64),id='1'.repeat(32),other='2'.repeat(32);
const policy={cash:1000,available:1000,leverage:1,allocation:'fixed',amount:1000,strategy:'rev75'};
test('signed separate paper pilot persists when no clients are connected and is account isolated',async()=>{
 const mf=new Miniflare({modules:true,scriptPath:'dist-spot-paper/spot-paper-worker.js',compatibilityDate:'2026-03-01',compatibilityFlags:['nodejs_compat'],durableObjects:{SPOT_PAPER:{className:'SpotPaperStore',useSQLite:true}},
 serviceBindings:{ACCOUNT_AUTH:async req=>{const data=await req.json(),token=req.headers.get('Authorization');return token==='Bearer '+A||token==='Bearer '+B?Response.json({account:{id,handle:data.handle}}):token==='Bearer '+C?Response.json({account:{id:other,handle:data.handle}}):new Response('',{status:401})}},
 outboundService:async req=>{const u=new URL(req.url);
  assert.equal(u.hostname,'api.kraken.com');assert.equal(req.method,'GET');if(u.pathname==='/0/public/AssetPairs')return Response.json({error:[],result:{XBTUSDT:{status:'online',altname:'XBTUSDT',wsname:'XBT/USDT'}}});assert.equal(u.searchParams.get('pair'),'XBTUSDT');
  if(u.pathname==='/0/public/OHLC'){const step=Number(u.searchParams.get('interval'))*60000,edge=Math.floor(Date.now()/step)*step;return Response.json({error:[],result:{XBTUSDT:Array.from({length:721},(_,i)=>{const t=edge-(720-i)*step;return[t/1000,100,102,98,101,100,1,10]}),last:edge/1000}})}
  if(u.pathname==='/0/public/Depth')return Response.json({error:[],result:{XBTUSDT:{bids:[[100,1,Math.floor(Date.now()/1000)]],asks:[[100.1,1,Math.floor(Date.now()/1000)]]}}});
  if(u.pathname==='/0/public/Trades')return Response.json({error:[],result:{XBTUSDT:[['100.50','1',(Date.now()-1)/1000,'b','l','',1]],last:'1'}});
  throw Error('Unexpected outgoing path');
 }});
 try{
  const call=async(action,token=A,extra={},status=200)=>{const r=await mf.dispatchFetch('https://worker.test/v1/spot-paper',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action,market:'KRAKEN_SPOT_PAPER',handle:token===C?'other_user':'test_user',...extra})});const x=await r.json();assert.equal(r.status,status,JSON.stringify(x));return x};
  assert.equal((await call('status')).session,null);assert.equal((await call('status',C)).session,null);
  await call('status','f'.repeat(64),{},401);
  await call('start',A,{symbol:'BTCUSDT',policy:{...policy,leverage:5}},400);
  const started=(await call('start',A,{symbol:'BTCUSDT',policy})).session;
  assert.equal(started.market,'KRAKEN_SPOT_PAPER');assert.equal(started.state,'running');assert.deepEqual(started.history,[]);
  assert.equal((await call('status',B)).session.runId,started.runId);assert.equal((await call('status',C)).session,null);
  await call('start',B,{symbol:'BTCUSDT',policy},409);
  // No browser request or websocket while the Durable Object alarm runs.
  const alfa=async(action,token=A,extra={},status=200)=>{const r=await mf.dispatchFetch('https://worker.test/v1/alfa-paper',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action,market:'KRAKEN_SPOT_PAPER',handle:token===C?'other_user':'test_user',...extra})});const x=await r.json();assert.equal(r.status,status,JSON.stringify(x));return x};
  const config={symbols:['BTCUSDT'],scope:'current',frame:'30m',variant:'trigger',minConfidence:55,wallet:{}};
  const a=(await alfa('start',A,{config})).session;
  assert.equal(a.state,'running');assert.equal(a.market,'KRAKEN_SPOT_PAPER');assert.equal((await alfa('status',B)).session.runId,a.runId);assert.equal((await alfa('status',C)).session,null);await alfa('start',B,{config},409);
  const avCall=async(action,token=A,extra={},status=200)=>{const r=await mf.dispatchFetch('https://worker.test/v1/avwap-paper',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action,market:'KRAKEN_SPOT_PAPER',handle:token===C?'other_user':'test_user',...extra})});const x=await r.json();assert.equal(r.status,status,JSON.stringify(x));return x};
  const avConfig={symbols:['BTCUSDT'],policy:{scope:'current',frame:'30m',strategy:'protected',cash:100,available:100,allocation:'percent',amount:100,leverage:1},strategy:{tpMode:'protected'}};
  const avStarted=(await avCall('start',A,{config:avConfig})).session;assert.equal(avStarted.strategy,'AVWAP-3XG');assert.equal(avStarted.state,'running');assert.equal((await avCall('status',B)).session.runId,avStarted.runId);assert.equal((await avCall('status',C)).session,null);
  assert.equal((await call('status',B)).session.runId,started.runId);await avCall('start',B,{config:avConfig},409);
  // No browser request or websocket while the Durable Object alarms run.
  await new Promise(r=>setTimeout(r,63000));
  const ar=(await alfa('status',B)).session;assert.ok(ar.polls>=1);assert.equal(ar.warmReady,true,JSON.stringify(ar));assert.equal(ar.history.length,0);
  assert.equal((await alfa('stop',B)).session.state,'paused');assert.equal((await alfa('archive',A)).session,null);assert.equal((await alfa('status',A)).archives.length,1);
  const [priorAlfa]=(await alfa('status',B)).archives;
  assert.deepEqual([priorAlfa.market,priorAlfa.strategy,priorAlfa.initialCash,priorAlfa.cash,priorAlfa.fees,priorAlfa.history],
    [ar.market,ar.strategy,ar.config.wallet.initial,ar.cash,ar.fees,ar.history]);
  assert.deepEqual((await alfa('status',C)).archives,[]);

  const polled=(await call('status',B)).session;assert.ok(polled.polls>=1);assert.equal(polled.runId,started.runId);assert.equal(polled.cash,1000);
  const avPolled=(await avCall('status',B)).session;assert(avPolled.polls>=1);assert.equal(avPolled.runId,avStarted.runId);
  assert.equal((await avCall('stop',B)).session.state,'paused');assert.equal((await call('status',B)).session.state,'running');
  const newConfig={...avConfig,policy:{...avConfig.policy,amount:50,cash:200}};
  const archived=(await avCall('start',A,{config:newConfig}));assert.equal(archived.archives.length,1);assert.equal(archived.session.policy.amount,50);await avCall('stop',B);
  const [priorAvwap]=(await avCall('status',B)).archives;
  assert.equal(archived.session.policy.cash,200);
  assert.deepEqual([priorAvwap.market,priorAvwap.strategy,priorAvwap.initialCash,priorAvwap.cash,priorAvwap.fees,priorAvwap.history],
    [avPolled.market,avPolled.strategy,100,avPolled.cash,avPolled.fees,avPolled.history]);
  assert.deepEqual((await avCall('status',C)).archives,[]);
  const stopped=(await call('stop',B)).session;assert.equal(stopped.state,'paused');assert.equal(stopped.runId,started.runId);
  const resumed=(await call('start',A,{symbol:'BTCUSDT',policy})).session;assert.equal(resumed.state,'running');assert.notEqual(resumed.runId,started.runId);assert.deepEqual(resumed.history,[]);
  await call('stop',A);
  const intra=(await call('start',C,{symbol:'BTCUSDT',policy,frame:'30m'})).session;assert.equal(intra.frame,'30m');assert.equal(intra.lastClosedAt%1800000,0);assert.equal((await call('close',C)).session.state,'paused');
 }finally{await mf.dispose()}
});

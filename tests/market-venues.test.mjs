// Exchange catalogs and UTC bars only; fixtures cannot send live requests or orders.
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
const code=readFileSync(new URL('../market-venues.js',import.meta.url),'utf8');
const H=3600000, t=Date.UTC(2025,0,1), tf={bi:'1h',ms:H};
function client(reply,extensions={}) {
  const calls=[];
  const w={URL,URLSearchParams,setTimeout,clearTimeout,AbortController,...extensions,
    fetch:async(url,opts)=>{
      const u=new URL(url);
      assert.equal(u.protocol,'https:');assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');
      assert.equal(opts.referrerPolicy,'no-referrer');
      assert.ok(!opts.method || opts.method==='POST'&&u.host==='api.hyperliquid.xyz'&&u.pathname==='/info');
      const request={u,body:opts.body&&JSON.parse(opts.body),options:opts};calls.push(request);
      const json=await reply(request);
      return json instanceof Response?json:{ok:true,json:async()=>json};
    }};
  runInNewContext(code,w);
  return {...w.PCVenues,calls};
}
const cb=quote=>({base_currency:'BTC',quote_currency:quote,id:'BTC-'+quote,status:'online'});
const ok=(code,...data)=>({code,data});
const kraken={error:[],result:{
  XBTUSDT:{status:'online',altname:'XBTUSDT',wsname:'XBT/USDT'},
  XXBTZUSD:{status:'online',altname:'XBTUSD',wsname:'XBT/USD'},
  ETHUSDT:{status:'cancel_only',altname:'ETHUSDT',wsname:'ETH/USDT'}
}};
const cbBar=i=>[(t+i*H)/1000,9,18,10+i,11+i,2];
test('only exchange-backed lanes appear; preserve Spot and futures IDs from the shared Binance reader',async()=>{
  const v=client(()=>assert.fail(),{loadBinanceVenue:async src=>[{
    src,id:src==='bnd'?'BTCUSD_PERP':'BTCUSDT',s:{bn:'BTCUSDT',bnf:'BTCUSDT.P',bnd:'BTCUSD_PERP'}[src]}]});
  assert.deepEqual(Array.from(await v.catalog('binance','futures'),x=>x.s),['BTCUSDT.P','BTCUSD_PERP']);
  assert.equal((await v.catalog('binance','spot'))[0].s,'BTCUSDT');
  assert.ok(v.venues().every(x=>x.spot||x.futures));
  for(const pair of [['nope','spot'],['coinbase','private'],['kraken','invalid'],['dydx','spot']])
    await assert.rejects(v.catalog(...pair));
  for(const key of ['BTC-USDT-EVIL-S','BTC-USD-COINBASE-S-../','BTC-USD-DYDX-S','USD-USD-GATE-S','BTC-USD-GATE-F','BTC-USD-HYPERLIQUID-S-1.2'])
    assert.equal(v.resolve(key),null);
  assert.equal(v.calls.length,0);
});
test('Coinbase search, reload, new and active favorites: no ticker collisions or phantom quotes',async()=>{
  const v=client(({u})=>u.pathname==='/products'?[cb('USD'),cb('USDT'),{...cb('GBP'),trading_disabled:true},{...cb('EUR'),status:'delisted'}]:
    u.pathname==='/products/BTC-USDT/ticker'?{price:'12',time:new Date(t).toISOString()}:assert.fail(u.href));
  const [rows,rows2]=await Promise.all([v.catalog('coinbase','spot'),v.catalog('coinbase','spot')]);
  assert.equal(rows,rows2);assert.equal(v.calls.length,1);
  assert.deepEqual(Array.from(rows,x=>x.s),['BTC-USD-COINBASE-S','BTC-USDT-COINBASE-S']);
  const m=v.resolve(rows[1].s);
  assert.equal(m.s,m.id);assert.equal(m.native,'BTC-USDT');
  assert.equal((await v.quote(m)).price,12);
  await assert.rejects(v.series({...m,native:'BTC-USD'},tf));
  await assert.rejects(v.series(v.resolve('NOSUCH-USDT-COINBASE-S'),tf));
  await assert.rejects(v.series(m,{bi:'1m',ms:H}),{code:'venue_interval'});
  assert.equal(v.calls.length,2);
});
test('Kraken remembers the actual AssetPairs key; XBT/USD is not the Alfa XBT/USDT chart',async()=>{
  const v=client(({u})=>u.pathname.endsWith('AssetPairs')?kraken:
    {error:[],result:{XXBTZUSD:[[t/1000,'10','13','8','11','10.5','9',3]],last:t/1000}});
  const [a,b]=await v.catalog('kraken','spot');
  assert.equal(a.s,'BTCUSDT-KRAKEN'); assert.equal(a.src,'kraken');
  assert.equal(b.native,'XXBTZUSD');assert.equal(b.base,'BTC');assert.equal(b.quote,'USD');
  const x=await v.series(v.resolve(b.s),tf);assert.equal(x.bars[0].v,9);
  assert.equal(v.calls.at(-1).u.searchParams.get('pair'),'XXBTZUSD');
  assert.equal((await v.series(b,tf,200,{before:t})).bars.length,0);
});
test('UTC aggregation sorts Coinbase rows and never invents a gap or an incomplete historical bar',async()=>{
  const v=client(({u})=>u.pathname==='/products'?[cb('USDT')]:[7,5,4,3,2,1,0].map(cbBar));
  const [m]=await v.catalog('coinbase','spot');
  const x=await v.series(m,{bi:'4h',ms:H*4});
  assert.equal(x.bars.length,1);
  assert.deepEqual({...x.bars[0]},{t,o:10,l:9,h:18,c:14,v:8,closeTime:t+4*H,confirmed:true});
  const history=await v.series(m,tf,2,{before:t+3*H});
  assert.deepEqual(Array.from(history.bars,r=>r.t),[t+H,t+2*H]);
  assert.ok(Date.parse(v.calls.at(-1).u.searchParams.get('end'))<t+3*H);
});
test('an open candle is not confirmed, and malformed ranges or duplicates fail closed',async()=>{
  const current=Math.floor(Date.now()/H)*H;
  for (const rows of [[[current/1000,9,12,10,11,1]],[[t/1000,12,9,10,11,1]],[cbBar(0),cbBar(0)],[cbBar(0).slice(0,5)]]){
    const v=client(({u})=>u.pathname==='/products'?[cb('USD')]:rows);
    const [m]=await v.catalog('coinbase','spot');
    if (rows[0][0]===current/1000)assert.equal((await v.series(m,tf)).bars[0].confirmed,false);
    else await assert.rejects(v.series(m,tf));
  }
});
test('OKX and Gate: distinct candle schemas and convert derivatives volume to base units',async()=>{
  for(const id of ['okx','gate'])for(const f of [false,true]) {
    const native=id==='gate'?'BTC_USDT':f?'BTC-USDT-SWAP':'BTC-USDT';
    const v=client(({u})=>{
      if (id==='okx')return u.pathname.endsWith('instruments')?
        ok('0',{state:'live',instId:native,baseCcy:'BTC',quoteCcy:'USDT',instType:f?'SWAP':'SPOT'}):
        ok('0',[t,10,15,8,13,f?100:5,f?5:50,50,'1']);
      if(!u.pathname.endsWith('/candlesticks'))return f?
        [{status:'trading',name:native,quanto_multiplier:'0.05'}]:[{trade_status:'tradable',id:native,base:'BTC',quote:'USDT'}];
      return f?[{t:t/1000,o:10,h:15,l:8,c:13,v:100}]:[[t/1000,50,13,15,8,10,5,'true']];
    });
    const [m]=await v.catalog(id,f?'futures':'spot');
    assert.equal(m.s,'BTC-USDT-'+id.toUpperCase()+'-'+(f?'F':'S'));
    const x=await v.series(v.resolve(m.s),tf);
    assert.deepEqual({...x.bars[0]},{t,o:10,h:15,l:8,c:13,v:5,closeTime:t+H,confirmed:true});
    assert.ok(v.calls.at(-1).u.href.includes(native));
  }
});
test('Bitstamp and Gemini single symbol catalog is shared without mixing perpetuals and spot products',async()=>{
  const v=client(({u})=>u.host==='api.gemini.com'?['btcusd','btcusdt','btcgusdperp','paxgusd','paxgusdc']:
    ['SPOT','PERPETUAL'].map(market_type=>({market_type,base_currency:'BTC',counter_currency:'USD',
      trading:'Enabled',market_symbol:market_type==='SPOT'?'btcusd':'btcusd-perp'})));
  const [gs,gf,bs,bf]=await Promise.all(['gemini','bitstamp'].flatMap(id=>['spot','futures'].map(k=>v.catalog(id,k))));
  assert.equal(v.calls.length,2);assert.equal(gs.length,4);assert.equal(gf.length,1);
  assert.equal(gf[0].quote,'GUSD');assert.ok(gs.some(m=>m.base==='PAXG'&&m.quote==='USD'));
  assert.equal(bs[0].native,'btcusd');assert.equal(bf[0].native,'btcusd-perp');
  assert.notEqual(bs[0].s,bf[0].s);
});
test('Hyperliquid resolves token IDs rather than array order, preserves UBTC and verifies returned pair',async()=>{
  let wrong=false;
  const v=client(({body})=>{
    if(body.type==='spotMeta')return {tokens:[{name:'USDC',index:0},{name:'UBTC',index:190}],
      universe:[{name:'@142',index:142,tokens:[190,0]}]};
    if(body.type==='meta')return {universe:[{name:'BTC'},{name:'kPEPE'},{name:'DAI',isDelisted:true}]};
    if(body.type==='allMids')return {'@142':'200','BTC':'201'};
    return [{t,s:wrong?'BTC':body.req.coin,i:'1h',o:10,h:12,l:8,c:11,v:2}];
  });
  const [s]=await v.catalog('hyperliquid','spot'), [p,k]=await v.catalog('hyperliquid','futures');
  assert.equal(s.base,'UBTC');assert.equal(s.quote,'USDC');assert.equal(v.resolve(s.s).native,'@142');
  assert.equal(p.base,'BTC');assert.equal(v.resolve(k.s).native,'kPEPE');
  assert.equal((await v.quote(s)).price,200);assert.equal((await v.quote(p)).type,'mid');
  assert.equal((await v.series(s,tf)).bars[0].c,11);
  wrong=true;await assert.rejects(v.series(s,tf));
});
test('Bitget, Aster and dYdX use the native lane and verified symbol to request candles',async()=>{
  const v=client(({u})=>{
    if (u.hostname==='indexer.dydx.trade')return u.pathname.endsWith('Markets')?
      {markets:{A:{status:'ACTIVE',ticker:'BTC-USD'},B:{status:'FINAL_SETTLEMENT',ticker:'ETH-USD'}}}:
      {candles:[{ticker:'BTC-USD',startedAt:new Date(t).toISOString(),resolution:'1HOUR',open:'10',high:'16',low:'8',close:'12',baseTokenVolume:'4'}]};
    const bar=[t,10,16,8,12,4];
    if (u.hostname==='api.bitget.com')return u.pathname.endsWith('candles')?ok('00000',bar):
      ok('00000',{symbol:'BTCUSDT',baseCoin:'BTC',quoteCoin:'USDT',status:'online',symbolStatus:'normal',symbolType:'perpetual'});
    return u.pathname.endsWith('klines')?[bar]:{symbols:[{symbol:'BTCUSDT',baseAsset:'BTC',quoteAsset:'USDT',status:'TRADING',contractType:'PERPETUAL'}]};
  });
  for (const id of ['bitget','aster','dydx'])for(const kind of id==='dydx'?['futures']:['spot','futures']) {
    const rows=await v.catalog(id,kind);assert.equal(rows.length,1);
    const x=await v.series(v.resolve(rows[0].s),tf);
    assert.equal(x.bars[0].c,12);
    const path=v.calls.at(-1).u.href;
    if(id==='bitget') assert.ok(path.includes(kind==='spot'?'/spot/':'/mix/'));
    if(id==='aster') assert.ok(path.includes(kind==='spot'?'sapi.asterdex.com':'fapi.asterdex.com'));
    if(id==='dydx') assert.ok(path.includes('/BTC-USD?resolution=1HOUR'));
  }
});
test('a failed request is retryable without another venue, and HTTP 429 is respected',async()=>{
  let step=0;
  const v=client(()=>++step===1?new Response('',{status:503}):step===2?[cb('USDT')]:new Response('',{status:429}));
  await assert.rejects(v.catalog('coinbase','spot'),/503/);
  const [m]=await v.catalog('coinbase','spot');
  await assert.rejects(v.series(m,tf),/429/);
  await assert.rejects(v.series(m,tf),/sınırı/);
  assert.equal(v.calls.length,3);assert.ok(v.calls.every(c=>c.u.host==='api.exchange.coinbase.com'));
});

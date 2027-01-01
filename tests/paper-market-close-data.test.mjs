import {test} from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';const require=createRequire(import.meta.url),{fetchData}=require('../paper-market-close-data.js');
test('fetches funding then current executable book only for engine symbols',async()=>{const calls=[],host={request:async(route,p)=>{calls.push([route,p]);return route==='/fundingRate'?[{symbol:p.symbol,fundingTime:100,fundingRate:'0.001',markPrice:'100'}]:[{symbol:'BTCUSDT',bidPrice:'100',askPrice:'101',time:990}]}};
 const x=await fetchData(host,['BTCUSDT','BTCUSDT'],0,null,()=>1000);assert.deepEqual(calls.map(c=>c[0]),['/fundingRate','/ticker/bookTicker']);assert.equal(x.quotes.BTCUSDT.bid,100);assert.equal(x.quotes.BTCUSDT.ask,101);assert.equal(x.funding.BTCUSDT[0].fundingRate,.001);});
test('rejects bad funding before book fetching and stale book rather than inventing fill',async()=>{await assert.rejects(fetchData({request:async()=>[{symbol:'BTCUSDT',fundingTime:100,fundingRate:'bad',markPrice:'100'}]},['BTCUSDT'],0,null,()=>20000),/fonlama kaydı/);
 await assert.rejects(fetchData({request:async r=>r==='/fundingRate'?[]:[{symbol:'BTCUSDT',bidPrice:100,askPrice:101,time:10}]},['BTCUSDT'],0,null,()=>20000),/güncel kotasyon/);});
test('native funding uses actual remaining quantity before and after partial close',()=>{const {nativeFunding}=require('../paper-market-close-data.js');const rows=[{fundingTime:100,fundingRate:.01,markPrice:100},{fundingTime:300,fundingRate:.01,markPrice:100}];const r={entryAt:10,qty:1,side:'LONG',tp1Taken:true,avwap3xPartialFill:{receivedAt:200}};assert.equal(nativeFunding(r,rows,400),-3);assert.throws(()=>nativeFunding({...r,avwap3xPartialFill:null},rows,400),/eksik/);});
test('OBV-X separate mark refresh uses only the fresh executable quote book; no extra funding fetch',async()=>{
 const {fetchQuotes}=require('../paper-market-close-data.js');
 const calls=[],btc={symbol:'BTCUSDT',bidPrice:'99',askPrice:'101',time:49990},eth={symbol:'ETHUSDT',bidPrice:10,askPrice:10.1,time:49999};
 let rows=[btc,eth];
 const c=new AbortController(),host={request:async(route,p,signal)=>{calls.push(route);assert.equal(signal,c.signal);return rows}};
 const expected={now:50000,quotes:{
  BTCUSDT:{source:'BINANCE_USDM',bid:99,ask:101,exchangeAt:49990,receivedAt:50000},
  ETHUSDT:{source:'BINANCE_USDM',bid:10,ask:10.1,exchangeAt:49999,receivedAt:50000}
 }};
 assert.deepEqual(await fetchQuotes(host,['BTCUSDT','ETHUSDT'],c.signal,()=>50000),expected);
 assert.deepEqual(calls,['/ticker/bookTicker']);
 for(rows of [[btc],[btc,btc,eth],[{...btc,time:34000},eth],[{...btc,askPrice:98},eth],[{...btc,time:50001},eth]]){
  await assert.rejects(fetchQuotes(host,['BTCUSDT','ETHUSDT'],c.signal,()=>50000));
 }
 rows=[btc,eth];c.abort();
 await assert.rejects(fetchQuotes(host,['BTCUSDT','ETHUSDT'],c.signal,()=>50000),/iptal/);
});

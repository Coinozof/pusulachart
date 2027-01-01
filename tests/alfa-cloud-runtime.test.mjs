import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../cloudflare/alfa-cloud-runtime.mjs';
const now=Date.UTC(2026,11,30,9),config={symbols:['BTCUSDT'],scope:'current',frame:'30m',variant:'trigger',minConfidence:55,wallet:{}};
const q=(at,bid,ask,source=A.MARKET)=>({source,bid,ask,exchangeAt:at,receivedAt:at});
const plan={id:'a',symbol:'BTCUSDT',tf:'30m',side:1,signalAt:now+30000,entryAt:now+30000,stop:95,tp1:110,tp2:115,confidence:70,reasons:['BULL_SWEEP']};
test('Kraken cloud ledger ignores Binance and stale quotes, executes fresh and gap-stop',()=>{
 let r=A.create(config,{BTCUSDT:'XBTUSDT'},now),at=now+30000;
 for(const quote of [q(at,100,100.1,'BINANCE_USDM'),q(at-60000,100,100.1)]) {
   const next=A.advance(r,{now:at,quotes:{BTCUSDT:quote},plans:[plan]});assert.equal(Object.keys(next.ledger.positions).length,0);
 }
 r=A.advance(r,{now:at,quotes:{BTCUSDT:q(at,100,100.1)},plans:[plan]});
 assert.equal(Object.keys(r.ledger.positions).length,1);assert.ok(r.ledger.positions.BTCUSDT.entry>100.1);
 at+=600000;r=A.advance(r,{now:at,quotes:{BTCUSDT:q(at,90,90.1)}});
 assert.equal(r.ledger.ledger.length,1);assert.ok(r.ledger.ledger[0].exitPrice<90);
 assert.equal(A.summary(r).history[0].market,A.MARKET);
 assert.equal(A.summary(r).history[0].funding,0);
 assert.equal(A.summary(r).history[0].cloudPaper,true);
 assert.equal(A.summary(r).history[0].cashAfter,r.ledger.cash);
 assert.equal(r.ledger.ledger[0].cashAfter,r.ledger.cash);
});
test('rejects unsupported market AI and duplicate symbols, old candidates and uncertain quotes',()=>{
 assert.throws(()=>A.validate({...config,wallet:{cardPolicy:{aiScore:75}}}));
 const r=A.create(config,{BTCUSDT:'XBTUSDT'},now);
 const next=A.advance(r,{now:now+180000,quotes:{BTCUSDT:q(now+180000,100,100.1)},plans:[plan]});
 assert.equal(Object.keys(next.ledger.positions).length,0);
 assert.equal(A.pause(next,now+180000).state,'paused');
});

test('fresh order book sides are required; last trade time is not a substitute',async()=>{
 const make=(bidAt,askAt)=>async url=>{assert.match(url,/Depth\?/);return Response.json({error:[],result:{XBTUSDT:{bids:[[100,1,bidAt/1000]],asks:[[100.1,1,askAt/1000]]}}});};
 const q=await A.quote('BTCUSDT','XBTUSDT',make(now-1000,now-2000),()=>now);
 assert.equal(q.exchangeAt,now-2000);assert.equal(q.ask,100.1);
 await assert.rejects(A.quote('BTCUSDT','XBTUSDT',make(now-16000,now-2000),()=>now));
 await assert.rejects(A.quote('BTCUSDT','XBTUSDT',make(now+1000,now-2000),()=>now));
});

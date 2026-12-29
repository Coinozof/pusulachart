import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {seedServer,closeServerMarket,pauseServer,frameStep,MARKET} from '../cloudflare/spot-paper-runtime.mjs';
import {apply} from '../rev-czf-bot-engine.mjs';
const panel=fs.readFileSync(new URL('../rev-czf-bot-panel.mjs',import.meta.url),'utf8'),api=fs.readFileSync(new URL('../account-workspace.js',import.meta.url),'utf8');
test('existing standard RBB settings card uses cloud start/stop and no extra Radar card',()=>{
 assert.ok(!panel.includes('revCloudBotCard'));assert.match(panel,/view=V\(\)\.mount\(\$\('revBody'\),adapter\)/);
 assert.match(panel,/if\(cloudMode\)return cloudStart\(\)/);assert.match(panel,/stop:\(\)=>cloudMode\?cloudStop\(\):stop\(\)/);
 assert.match(panel,/cloudMode\?null:runtime\.attach/);assert.match(panel,/if\(cloudMode&&runtime\.wasActive\(\)\)runtime\.off\(\)/);
 assert.match(api,/spotControl\(action='status',panel=null,config=null\)/);
});
test('native 30m Kraken session supports explicit market close with confirmed quote; no stale fill',()=>{
 const frame='30m',step=frameStep(frame),now=1800000*1000,candles=Array.from({length:500},(_,i)=>({openTime:now-(500-i)*step,closeTime:now-(499-i)*step,open:100,high:102,low:99,close:101,volume:10}));
 let r=seedServer({symbol:'BTCUSDT',frame,now,policy:{cash:1000,available:1000,leverage:1,allocation:'percent',amount:100,strategy:'rev75',maxOpen:1},candles});
 const at=now+step,quote={source:MARKET,symbol:'BTCUSDT',price:101,exchangeAt:at,receivedAt:at};
 r.ledger=apply(r.ledger,{symbol:'BTCUSDT',frame,event:{at,entry:1,exit:0,tp:0,price:101,low:100,high:103},quote,now:at,funding:[]});
 assert.equal(Object.keys(r.ledger.positions).length,1);
 r=pauseServer(r,at);
 assert.throws(()=>closeServerMarket(r,{...quote,exchangeAt:at-20000,receivedAt:at-20000},at),/spot/i);
 const closed=closeServerMarket(r,{...quote,price:102},at);
 assert.equal(closed.state,'paused');assert.equal(Object.keys(closed.ledger.positions).length,0);assert.equal(closed.ledger.ledger.length,1);assert.equal(closed.ledger.ledger[0].reason,'MANUAL_MARKET');assert.equal(Object.keys(r.ledger.positions).length,1);
});

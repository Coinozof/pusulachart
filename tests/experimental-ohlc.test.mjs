import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {run,calendarCandles,supports} from '../experimental-ohlc.mjs';
import {create,apply,mark,closeMarket} from '../rev-czf-bot-engine.mjs';
import {revCzfEvents} from '../cloudflare/rev-czf-generated.mjs';
const D=86400000,policy={market:'HISTORICAL_OHLC',cash:1000,available:1000,leverage:1,allocation:'percent',amount:100,maxOpen:1,strategy:'rev75'};
test('experimental ledger uses only closing price with no invented costs, prevents live execution',()=>{
 const event={at:1000,entry:1,exit:0,tp:0,price:100,low:99,high:101},x={symbol:'SPX',frame:'1d',event,historical:true};
 let s=create(policy);assert.throws(()=>apply(s,{...x,historical:false}),/yalnız/);assert.throws(()=>apply(s,{...x,funding:[{}]}),/fonlamasız/);
 s=apply(s,x);assert.equal(s.positions['SPX|1d'].entry,100);
 s=apply(s,{...x,event:{...event,at:2000,entry:0,tp:1,price:110}});
 assert.equal(s.cash,1075);s=apply(s,{...x,event:{...event,at:3000,entry:0,tp:0,exit:1,price:120}});
 assert.equal(s.cash,1125);assert.equal(s.fees,0);assert.equal(s.funding,0);assert.equal(mark(s,{}).equity,1125);
 assert.throws(()=>closeMarket(s,{}),/canlı işlem yapamaz/);
});
test('no synthetic holiday candles or unfinished bars, strict live validation unchanged',()=>{
 const t=Date.UTC(2023,0,6),raw=[[t,100,110,98,108,null],[t+3*D,108,112,101,110,0],[t+4*D,110,111,100,101,10]];
 const candles=calendarCandles(raw,'1d',t+4*D+1000);
 assert.equal(candles.length,2);assert.equal(candles[1].openTime,t+3*D);
 assert.throws(()=>revCzfEvents(candles,'D','SPX'),/eksik/);
 assert.doesNotThrow(()=>revCzfEvents(candles,'D','SPX',{calendar:true}));
 assert.throws(()=>revCzfEvents(candles,'D','SPX',{volumeFree:true}),/yalnız/);
 assert.doesNotThrow(()=>revCzfEvents(candles,'D','SPX',{calendar:true,volumeFree:true}));
 assert.throws(()=>calendarCandles([raw[0],raw[0]],'1d',t+5*D),/Çift/);
});
test('actual historical candles flow through REV; unsupported strategies reject',async()=>{
 const raw=JSON.parse(fs.readFileSync(new URL('rev-czf-btc-usdm-daily-2022-2026.json',import.meta.url))).map(r=>r.slice(0,6));
 const read=async(m,frame,before)=>raw.filter(r=>r[0]<before).slice(-1000);
 const cfg={market:{s:'BTC-TEST',src:'yf'},frame:'1d',from:'2023-01-01',to:'2025-12-31',policy,read,now:Date.UTC(2026,0,2)};
 const r=await run({...cfg,key:'rev'});
 assert.ok(r.equity>0);assert.ok(r.closed>0);assert.equal(r.funding,0);assert.equal(r.fees,0);assert.equal(r.bars,1096);
 assert.equal(supports('avwap','pure'),false);await assert.rejects(()=>run({...cfg,key:'avwap'}),/alt zaman/);
});

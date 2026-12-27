import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {revCzfEvents} from '../cloudflare/rev-czf-generated.mjs';import {create,apply,mark,closeMarket,history} from '../rev-czf-bot-engine.mjs';
const policy={cash:100,available:100,leverage:1,allocation:'percent',amount:100,maxOpen:1,target:'reverse'};
test('approved daily labels produce exact four-year compounding result independently of CZF MTF',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('rev-czf-btc-usdm-daily-2022-2026.json',import.meta.url))).map(([openTime,open,high,low,close,volume])=>({openTime,closeTime:openTime+86400000,open,high,low,close,volume}));const es=revCzfEvents(data,'D','BTCUSDT.P');let s=create(policy),m;
 for(let i=0;i<es.length;i++){if(data[i].openTime<Date.UTC(2023,0,1))continue;s=apply(s,{symbol:'BTCUSDT',frame:'1d',event:es[i],historical:true});m=mark(s,{'BTCUSDT|1d':es[i].price});}
 assert.equal(s.ledger.length,80);assert.equal(s.ledger.filter(p=>p.net>0).length,38);assert.ok(Math.abs(m.equity-266.23973609003286)<1e-6);assert.ok(Math.abs(s.drawdown*100-37.82666351715939)<1e-6);
});
test('market close uses only own open position, stale quote cannot mutate ledger',()=>{
 const event={at:1000,entry:1,exit:0,tp:0,price:100,low:99,high:101};const s=apply(create(policy),{symbol:'BTCUSDT',frame:'1d',event,historical:true});const other=create(policy);const q={source:'BINANCE_USDM',bid:103,ask:104,exchangeAt:1500,receivedAt:1500};assert.throws(()=>closeMarket(s,{quotes:{BTCUSDT:q},funding:{BTCUSDT:[]},now:30000}),/kotasyonu yok/);assert.equal(Object.keys(s.positions).length,1);const n=closeMarket(s,{quotes:{BTCUSDT:q},funding:{BTCUSDT:[]},now:1600});assert.equal(Object.keys(n.positions).length,0);assert.equal(history(n)[0].botTag,'REV-CZF');assert.equal(n.ledger[0].reason,'MANUAL_MARKET');assert.equal(other.ledger.length,0);
});

for(const [strategy,ratio] of [['rev25',.25],['rev50',.5],['rev75',.75]])test('REV-CZF '+strategy+' closes exact selected TP1 fraction on LONG and SHORT',()=>{
 for(const side of [1,-1]){const evt={at:1000,entry:side,exit:0,tp:0,price:100,low:99,high:101};let s=apply(create({...policy,strategy}),{symbol:'BTCUSDT',frame:'1d',event:evt,historical:true});const key='BTCUSDT|1d',qty=s.positions[key].initialQty;s=apply(s,{symbol:'BTCUSDT',frame:'1d',event:{...evt,at:2000,entry:0,tp:1,price:100+side*10},historical:true});assert.ok(Math.abs(s.positions[key].qty-qty*(1-ratio))<1e-8);assert.ok(Math.abs(s.positions[key].fills[0].qty-qty*ratio)<1e-8);assert.equal(s.positions[key].fills[0].kind,'TP1');s=apply(s,{symbol:'BTCUSDT',frame:'1d',event:{...evt,at:3000,entry:0,tp:1,price:100+side*11},historical:true});assert.equal(s.positions[key].fills.length,1);}
});
test('Reject unsupported TP strategy instead of silently using 75%',()=>assert.throws(()=>create({...policy,strategy:'all'}),/TP1 stratejisi geçersiz/));
test('cash snapshots capture partial and full exit, distinct from initial notional with leverage',()=>{
 const evt={at:1000,entry:1,exit:0,tp:0,price:100,low:99,high:101};
 let s=apply(create({...policy,cash:1000,available:1000,leverage:2}),{symbol:'BTCUSDT',frame:'1d',event:evt,historical:true});
 let p=s.positions['BTCUSDT|1d'];assert.equal(p.cashAtEntry,1000);assert.equal(p.initialQty*p.entry,2000);
 s=apply(s,{symbol:'BTCUSDT',frame:'1d',event:{...evt,at:2000,entry:0,tp:1,price:110},historical:true});
 assert.equal(s.positions['BTCUSDT|1d'].fills[0].cashAfter,s.cash);assert.ok(s.cash>1000);
 s=apply(s,{symbol:'BTCUSDT',frame:'1d',event:{...evt,at:3000,entry:0,tp:0,exit:1,price:120},historical:true});
 const row=history(s)[0];assert.equal(row.cashAfter,s.cash);assert.equal(row.cashAtEntry,1000);assert.equal(row.value,2000);assert.ok(Math.abs(row.cashAfter-(1000+row.net))<1e-8);
});

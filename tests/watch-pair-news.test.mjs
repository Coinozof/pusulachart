import test from 'node:test';
import assert from 'node:assert/strict';
import api from '../watch-pair-news.js';
const now=Date.UTC(2026,11,24,12),btc=api.asset({s:'BTCUSDT',id:'BTCUSDT',c:'kripto'},'Bitcoin'),eth=api.asset({s:'ETHUSDT.P',id:'ETHUSDT',c:'kripto'},'Ethereum'),sol=api.asset({s:'SOLUSDT',id:'SOLUSDT',c:'kripto'},'Solana');
const n=(orig,i,url='https://example.com/'+i)=>({orig,src:'test',url,ts:now-i*1000});
test('only relevant asset, newest five, no duplicate and no unsafe link',()=>{
 const rows=[n('Ethereum market rises',0),n('Bitcoin Cash falls',1),n('USDT reserves',2),...Array.from({length:8},(_,i)=>n('Bitcoin haber '+i,10-i)),n('Bitcoin haber 7',9),n('BTC moves',1,'javascript:alert(1)')];
 const out=api.select(rows,btc,now);assert.equal(out.length,5);assert.deepEqual(out.map(x=>x.orig),['Bitcoin haber 7','Bitcoin haber 6','Bitcoin haber 5','Bitcoin haber 4','Bitcoin haber 3']);
 assert.equal(api.select(rows,eth,now).length,1);
 assert.ok(!api.related(n('Sol kenar yolda yürüyüş',2),sol));assert.ok(api.related(n('SOL kripto piyasasında yükseldi',2),sol));
});
test('known names and no quote token, future timestamp rejected',()=>{
 assert.equal(api.related(n('USDT haber',1),btc),false);assert.equal(api.related(n('BTC yükseliyor',1),btc),true);
 assert.equal(api.select([{...n('Bitcoin',1),ts:now+600000}],btc,now).length,0);
 assert.match(decodeURIComponent(api.queryUrl(eth)),/Ethereum/);
});
test('no background calls; existing five avoids request; one on-demand request, bounded cache',async()=>{
 let calls=0;const loader=api.createLoader(async()=>{calls++;return {status:'ok',items:[{title:'Bitcoin haber - Kaynak',pubDate:'2026-12-24 11:30:00',link:'https://example.com/article'}]};},{clock:()=>now});
 assert.equal(calls,0);await loader.load(btc,Array.from({length:5},(_,i)=>n('Bitcoin '+i,i)));assert.equal(calls,0);
 let a=await loader.load(btc,[]);assert.equal(a.items.length,1);assert.equal(calls,1);a=await loader.load(btc,[]);assert.equal(a.items.length,1);assert.equal(calls,1);await loader.load(eth,[]);assert.equal(calls,2);
});
test('source failure returns the existing matches honestly',async()=>{
 const loader=api.createLoader(async()=>{throw Error('503')},{clock:()=>now});
 const r=await loader.load(btc,[n('Bitcoin haber',1),n('Ethereum haber',2)]);assert.equal(r.unavailable,true);assert.equal(r.items.length,1);
});

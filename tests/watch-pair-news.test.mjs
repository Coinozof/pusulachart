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
 assert.equal(api.select([n('Bitcoin haber',1)],eth,now).length,0);
});
test('no additional source, fetch or cache methods exposed and short results remain short',()=>{
 assert.equal(api.createLoader,undefined);assert.equal(api.queryUrl,undefined);
 assert.equal(api.select([n('Ethereum news',1),n('Bitcoin rises',2)],btc,now).length,1);
 assert.equal(api.select([],btc,now).length,0);
});

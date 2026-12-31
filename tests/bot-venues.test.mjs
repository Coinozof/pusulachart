import test from 'node:test';
import assert from 'node:assert/strict';
import K from '../alfa-pa-v2/kraken-pairs.js';

const state=scope=>Object.freeze({
  scopes:[['current','Grafik'],['pair:BTCUSDT','BTCUSDT.P']],
  values:{scope},canStart:true,canBacktest:true
});
test('Kraken USDT: each cloud motor keeps its real selection limits',()=>{
  assert.equal(K.supports('rev','BTCUSDT'),true);
  assert.equal(K.supports('rev','ETHUSDT'),false);
  assert.equal(K.supports('avwap','ETHUSDT'),true);
  assert.equal(K.supports('avwap','ABCDEFGHIJKLMNOPQUSDT'),false);
  assert.equal(K.supports('alfa','ABCDEFGHIJKLMNOPQUSDT'),true);
  for(const key of ['alfa','avwap','rev','czf']){
    for(const symbol of ['BTCUSD','ETHUSDT.P','BTC-USD-COINBASE-S','BTC/USDT'])assert.equal(K.supports(key,symbol),false);
  }
  assert.equal(K.supports('czf','BTCUSDT'),false);
});
test('Explicit selections cannot silently cross spot, futures and disconnected sessions',()=>{
  for(const scope of ['kraken:BTCUSDT','pair:BTCUSDT','current']){
    const card=K.cloudCard(state(scope),true,{curSym:{s:'BTCUSDT-KRAKEN'}},'');
    assert.ok(card.scopes.some(([k])=>k==='__pair_search'));
    assert.match(card.market,/Kraken Spot/);
    assert.equal(card.canStart,true);
    assert.equal(card.canBacktest,false);
    assert.throws(()=>K.testScope({},scope,'',true),/Kraken Spot/);
  }
  const local=state('pair:BTCUSDT');
  assert.strictEqual(K.cloudCard(local,false,{},''),local);
  assert.equal(K.testScope({},'pair:BTCUSDT','',false),'pair:BTCUSDT');
  assert.equal(K.cloudCard(state('kraken:BTCUSDT'),false,{},'').canStart,false);
  for(const cloud of [true,false]){
    const history=K.cloudCard(state('test:ETHUSDT'),cloud,{},'');
    assert.equal(history.canStart,false);
    assert.equal(history.canBacktest,true);
    assert.match(history.market,/Binance USD-M/);
    assert.equal(K.testScope({},'test:ETHUSDT','',cloud),'pair:ETHUSDT');
    assert.throws(()=>K.symbols({},'test:ETHUSDT'));
    assert.throws(()=>K.testScope({favLists:[{id:'F',items:['ETHUSDT-KRAKEN']}]},'fl:F','',cloud));
  }
});

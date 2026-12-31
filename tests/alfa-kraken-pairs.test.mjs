import test from 'node:test';
import assert from 'node:assert/strict';
import K from '../alfa-pa-v2/kraken-pairs.js';
import * as cloud from '../cloudflare/alfa-cloud-runtime.mjs';

const open=(altname,wsname)=>({status:'online',altname,wsname});
const payload={error:[],result:{
  k1:open('XBTUSDT','XBT/USDT'), k2:open('ETHUSDT'), k3:open(undefined,'CC/USDT'),
  off:{status:'cancel_only',altname:'BNBUSDT'},other:open('XBTUSD'),
  a:open('SOLUSDT'),b:open(undefined,'SOL/USDT'),bad:open('SUSDT'),wrong:open('BTCUSDT')
}};
test('Alfa picker accepts only unambiguous online Kraken USDT markets processable by the cloud engine',async()=>{
  const symbols=K.online(payload);
  assert.deepEqual(symbols,['BTCUSDT','CCUSDT','ETHUSDT']);
  const resolve=list=>cloud.resolvePairs(list,async()=>Response.json(payload));
  assert.deepEqual(await resolve(symbols),{BTCUSDT:'k1',CCUSDT:'k3',ETHUSDT:'k2'});
  await assert.rejects(resolve(['SOLUSDT'])); await assert.rejects(resolve(['BNBUSDT']));
  assert.throws(()=>K.online({...payload,error:['not available']}));
  assert.throws(()=>K.online({result:{}}));
  assert.equal(K.label('BTCUSDT'),'BTC/USDT');
});
test('direct, chart, saved pair and favorite scopes do not depend on the Binance catalogue',()=>{
  const h={curSym:{s:'BTCUSDT-KRAKEN'},favLists:[{id:'l',name:'L',items:['XBT/USDT','BTCUSDT.P',{s:'CCUSDT-KRAKEN'},'ETHUSDT.P','EURUSD']}],favs:['ETHUSDT']};
  const before=JSON.stringify(h);
  for(const key of ['kraken:BTCUSDT','kraken:XBTUSDT','pair:BTCUSDT','current'])assert.deepEqual(K.symbols(h,key),['BTCUSDT']);
  for(const key of ['radar_auto','radar','all_favs','fl:l'])assert.deepEqual(K.symbols(h,key,'l'),['BTCUSDT','CCUSDT','ETHUSDT']);
  assert.deepEqual(K.symbols({curSym:{id:'XBTUSDT-KRAKEN'}},'current'),['BTCUSDT']);
  assert.equal(K.explicitSpot(h,'fl:l'),true);
  assert.equal(K.explicitSpot(h,'current'),true);
  assert.equal(K.explicitSpot(h,'test:BTCUSDT'),false);
  assert.equal(K.explicitSpot({favs:['BTCUSDT.P']},'all_favs'),false);
  assert.equal(JSON.stringify(h),before);
  for(const key of ['test:BTCUSDT','history:BTCUSDT','fl:no','kraken:ETHBTC','kraken:USDT','kraken:BTCUSDT:bad'])assert.throws(()=>K.symbols(h,key));
  const favs=Array.from({length:21},(_,i)=>'COIN'+i+'USDT');
  assert.throws(()=>K.symbols({favs},'all_favs'),/20/);
  assert.equal(K.symbols({favs:favs.slice(0,20)},'all_favs').length,20);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import '../avwap3x-universe.js';

const u=globalThis.PusulaAvwapUniverse;
const now=Date.UTC(2026,11,17,12,30), end=u.lastClose(now);
const bars=(n, q, base=1, cutoff=end)=>Array.from({length:n},(_,i)=>{
  const close=cutoff-(n-1-i)*u.candleMs;
  return [close-u.candleMs+1,'1','1','1','1',String(base),close,String(q)];
});
const market=(id,src='bnf',quote='USDT')=>({id,s:id+(src==='bnf'?'.P':''),src,quote});

test('explicit supported radar exchange overrides saved default; unsupported venues are not rerouted',()=>{
  assert.deepEqual(u.config({exchange:'bn',volumeTop:50}),{exchange:'bn',volumeTop:50});
  assert.deepEqual(u.config({exchange:'bnd',volumeTop:55}),{exchange:'bnf',volumeTop:100});
  assert.equal(u.forRadar('bn','bnf'),'bn');
  assert.equal(u.forRadar('all','bn'),'bn');
  assert.equal(u.forRadar('abd','bnf'),null);
  assert.deepEqual(u.candidates([market('A'),market('A','bn'),market('B','bnf','USDC'),
    {...market('C'),s:'C_260927'},market('A')],'bnf','USDT').map(m=>m.id),['A']);
});

test('volume sums quote turnover on exactly 500 contiguous completed candles',()=>{
  assert.equal(u.turnover(bars(500,3,999),end),1500);
  assert.equal(u.turnover(bars(499,3000),end),null);
  assert.equal(u.turnover([],end),null);
  assert.throws(()=>u.turnover(bars(500,3,1,end+u.candleMs),end),/eksik/);
  const gap=bars(500,3);gap[200][6]-=u.candleMs;
  assert.throws(()=>u.turnover(gap,end),/eksik/);
});

test('only top N by quote volume get through; persistent cache avoids repeat market queries',async()=>{
  let calls=0; const store=new Map();
  const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
  const read=async url=>{
    calls++;
    const parsed=new URL(url), id=parsed.searchParams.get('symbol');
    assert.equal(parsed.hostname,'fapi.binance.com');
    assert.equal(parsed.searchParams.get('limit'),'500');
    assert.equal(parsed.searchParams.get('interval'),'4h');
    assert.equal(+parsed.searchParams.get('endTime'),end);
    const q=+id.slice(1,-4);
    return bars(q===30?450:500,q,1e7-q);
  };
  const all=Array.from({length:30},(_,i)=>market('P'+(i+1)+'USDT'));
  const source=u.create({read,storage,clock:()=>now,spacing:0});
  const ranks=await source.rank(all,25);
  assert.equal(ranks.length,25);
  assert.equal(ranks[0].market.id,'P29USDT');
  assert.equal(ranks[24].market.id,'P5USDT');
  await source.rank(all,50);
  await u.create({read,storage,clock:()=>now,spacing:0}).rank(all,25);
  assert.equal(calls,30);
});

test('partial failures never create a low-coverage ranking and abort prevents obsolete lists',async()=>{
  const all=[market('GOODUSDT'),market('BADUSDT')];
  const source=u.create({clock:()=>now,spacing:0,read:async url=>{
    if (url.includes('BAD')) throw Error('HTTP 429');
    return bars(500,5);
  }});
  await assert.rejects(source.rank(all,25),/429/);
  await assert.rejects(source.rank(all,25),/sınırladı/);
  await assert.rejects(source.rank(all,25,{alive:()=>false}),/durduruldu/);
});

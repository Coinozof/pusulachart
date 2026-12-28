import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {historicalMarketResponse} from '../cloudflare/market-history.mjs';
const app=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const section=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
test('Endeks catalog includes global indices, separate commodity contracts and exact ranked USD crypto references',()=>{
  const ctx=createContext({});
  runInContext(section('const SYMS = [','const CATS =')+';const BYS=Object.fromEntries(SYMS.map(s=>[s.s,s]));'+section('function localMarketGroups(key){','async function cryptoMarketGroups(')+';globalThis.out=localMarketGroups("endeks")',ctx);
  const groups=new Map(ctx.out), all=groups.get('Tümü');
  const symbols=all.map(x=>x.s);
  assert.equal(new Set(symbols).size,symbols.length);
  for(const s of ['XU100','SPX','IXIC','DAX','N225','KOSPI','NIFTY50','ASX200','TSX','IBOV','XAUUSD','GC=F','CL=F','BTC-USD'])assert.ok(symbols.includes(s),s);
  const crypto=groups.get('Kripto · İlk 10');
  assert.equal(crypto.length,10);
  assert.deepEqual(Array.from(crypto,x=>x.s),['BTC-USD','ETH-USD','USDT-USD','USDC-USD','BNB-USD','XRP-USD','SOL-USD','FIGRHELOC-USD','TRX-USD','HYPE32196-USD']);
  assert.ok(crypto.every(x=>x.src==='yf'&&x.historical));
  assert.ok(!symbols.includes('BTCUSDT.P')&&!symbols.includes('TSLA'));
  assert.equal(all.find(x=>x.s==='XAUUSD').src,'spot');
});
const fixture=(interval='1mo',symbol='^GSPC',dates=[Date.UTC(1985,0,1),Date.UTC(1985,1,1),Date.UTC(1985,2,1),Date.UTC(1985,3,1)])=>({chart:{result:[{
  meta:{dataGranularity:interval,symbol,regularMarketPrice:42,regularMarketTime:0,exchangeTimezoneName:'UTC'},
  timestamp:dates.map(t=>t/1000),indicators:{quote:[{open:dates.map(()=>10),high:dates.map(()=>12),low:dates.map(()=>9),close:dates.map(()=>11),volume:dates.map(()=>100)}]}
}]}});
const send=(body,status=200)=>({body,status});
async function req(query,provider=fixture()){
  let path;
  const r=await historicalMarketResponse(new Request('https://example.test/chart-history?'+query),async p=>{path=p;return provider},send);
  return {...r,path};
}
test('monthly uses explicit provider bounds to retain original historical candles',async()=>{
  const r=await req('symbol=%5EGSPC&interval=1mo');
  assert.equal(r.status,200);assert.equal(r.body.bars[0][0],Date.UTC(1985,0,1));
  assert.ok(r.path.includes('period1=0'));assert.ok(!r.path.includes('range=max'));assert.equal(r.body.interval,'1mo');
});
test('rejects mislabeled granularity and symbol instead of constructing candles',async()=>{
  assert.equal((await req('symbol=%5EGSPC&interval=1mo',fixture('3mo'))).status,502);
  assert.equal((await req('symbol=%5EGSPC&interval=1mo',fixture('1mo','BTC-USD'))).status,502);
  const quarters=[0,3,6,9].map(m=>Date.UTC(1985,m,1));
  assert.equal((await req('symbol=%5EGSPC&interval=1mo',fixture('1mo','^GSPC',quarters))).status,502);
});
test('uses exclusive before cutoff, drops current quote duplicate, leaves unrelated routes untouched',async()=>{
  const before=Date.UTC(1985,2,1);
  const r=await req('symbol=%5EGSPC&interval=1mo&before='+before);
  assert.equal(r.body.bars.length,2);
  assert.ok(r.path.includes('period2='+before/1000));
  const data=fixture('1mo','^GSPC',[Date.UTC(1985,0,1),Date.UTC(1985,0,24)]);
  data.chart.result[0].meta.regularMarketTime=Date.UTC(1985,0,24)/1000;
  assert.equal((await req('symbol=%5EGSPC&interval=1mo',data)).body.bars.length,1);
  assert.equal(await historicalMarketResponse(new Request('https://example.test/quotes'),()=>{throw Error('unexpected')},send),null);
});

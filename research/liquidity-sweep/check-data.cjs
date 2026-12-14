const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {gunzipSync}=require('node:zlib');
const {aggregate}=require('./strategy.cjs');

const directory=path.join(__dirname,'data');
const symbols=['BTCUSDT','ETHUSDT','SOLUSDT'];
const close=(a,b)=>Math.abs(a-b)<=Math.max(Math.abs(a)*1e-10,1e-6);

async function verify(period,symbol,interval) {
  const market=JSON.parse(gunzipSync(fs.readFileSync(path.join(directory,period+'-'+symbol+'.json.gz'))));
  const minutes=Number(interval.slice(0,-1));
  const sampleDate=market.window.from+30*86400000;
  const count=7, from=sampleDate, to=from+count*minutes*60000;
  const candles=aggregate(market.rows.filter(row=>row.t>=from && row.t<to),minutes*60000);
  const url='https://fapi.binance.com/fapi/v1/klines?'+new URLSearchParams({
    symbol,interval,limit:count,startTime:from,endTime:to-1,
  });
  const response=await fetch(url,{signal:AbortSignal.timeout(10000)});
  assert(response.ok);
  const native=await response.json();
  assert.equal(native.length,count);
  for(let i=0;i<count;i++) {
    const [t,o,h,l,c,,,quote,,,buyQuote]=native[i].map(Number);
    assert.deepEqual([t,o,h,l,c],[candles[i].t,candles[i].o,candles[i].h,candles[i].l,candles[i].c]);
    assert(close(quote,candles[i].quote),symbol+' quote volume mismatch');
    assert(close(buyQuote,candles[i].buyQuote),symbol+' taker buy quote volume mismatch');
  }
}

(async()=>{
  for(const period of ['independent120d','recent120d']) {
    await Promise.all(symbols.flatMap(symbol=>['15m','30m'].map(interval=>verify(period,symbol,interval))));
  }
  console.log('84 sampled 15m/30m OHLC and taker-volume aggregates matched native Binance candles.');
})().catch(error=>{console.error(error,error.cause);process.exitCode=1;});

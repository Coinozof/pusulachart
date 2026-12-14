const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {gunzipSync,gzipSync}=require('node:zlib');

const API='https://fapi.binance.com/fapi/v1/';
const SYMBOLS=['BTCUSDT','ETHUSDT','SOLUSDT'];
const DAY=86400000, BAR=300000;
const OUT=path.join(__dirname,'data');

async function get(endpoint,params={}) {
  const url=API+endpoint+'?'+new URLSearchParams(params);
  for(let attempt=1;attempt<=3;attempt++) {
    try {
      const response=await fetch(url,{signal:AbortSignal.timeout(15000)});
      if(!response.ok) throw new Error(endpoint+' HTTP '+response.status);
      return await response.json();
    }catch(error){
      if(attempt===3) throw error;
      await new Promise(resolve=>setTimeout(resolve,attempt*1000));
    }
  }
}

async function loadCandles(symbol,{warmup,to}) {
  const rows=[];
  const starts=[];
  for(let start=warmup;start<to;start+=1000*BAR) starts.push(start);
  for(let i=0;i<starts.length;i+=4) {
    const pages=await Promise.all(starts.slice(i,i+4).map(async start=>{
      const end=Math.min(start+1000*BAR,to);
      const limit=(end-start)/BAR;
      const raw=await get('klines',{symbol,interval:'5m',startTime:start,endTime:end-1,limit});
      assert.equal(raw.length,limit,symbol+' '+new Date(start).toISOString());
      return raw.map((row,index)=>{
        const t=+row[0], o=+row[1], h=+row[2], l=+row[3], c=+row[4];
        const quote=+row[7], buyQuote=+row[10];
        assert.equal(t,start+index*BAR);
        assert.equal(+row[6]+1,t+BAR);
        assert(row[7]!=='' && row[10]!=='' && [o,h,l,c,quote,buyQuote].every(Number.isFinite));
        assert(l>0 && l<=Math.min(o,c) && h>=Math.max(o,c));
        assert(quote>=0 && buyQuote>=0 && buyQuote<=quote+1e-6);
        return {t,o,h,l,c,quote,buyQuote};
      });
    }));
    for(const page of pages) rows.push(...page);
  }
  return rows;
}

async function loadFunding(symbol,{from,to}) {
  const events=[];
  for(let start=from;start<to;) {
    const raw=await get('fundingRate',{symbol,startTime:start,endTime:to-1,limit:1000});
    assert(Array.isArray(raw));
    for(const {fundingTime,fundingRate,markPrice} of raw) {
      assert(fundingTime>=start && fundingTime<to && (!events.length || fundingTime>events.at(-1).t));
      assert(fundingRate!=='' && Number.isFinite(+fundingRate) && +markPrice>0);
      events.push({t:fundingTime,rate:+fundingRate,mark:+markPrice});
    }
    if(raw.length<1000) break;
    start=raw.at(-1).fundingTime+1;
  }
  const times=[from,...events.map(row=>row.t),to];
  assert(times.slice(1).every((time,i)=>time-times[i]<=9*3600000),symbol+' missing funding data');
  return events;
}

(async()=>{
  const [clock,catalog]=await Promise.all([get('time'),get('exchangeInfo')]);
  const olderEnd=Date.parse('2026-05-27T00:00:00Z');
  const priorEnd=Date.parse('2026-12-14T00:00:00Z');
  const forwardEnd=Math.floor((clock.serverTime-15000)/BAR)*BAR;
  const windows=[
    {id:'independent120d',from:olderEnd-120*DAY,to:olderEnd,warmup:olderEnd-165*DAY},
    {id:'recent120d',from:priorEnd-120*DAY,to:priorEnd,warmup:priorEnd-165*DAY},
    {id:'forward',from:priorEnd,to:forwardEnd,warmup:priorEnd-45*DAY},
  ].filter(window=>window.to>window.from);
  fs.mkdirSync(OUT,{recursive:true});
  for(const window of windows) {
    await Promise.all(SYMBOLS.map(async symbol=>{
      const filename=path.join(OUT,window.id+'-'+symbol+'.json.gz');
      if(fs.existsSync(filename)) {
        const saved=JSON.parse(gunzipSync(fs.readFileSync(filename)));
        if(saved.window.from===window.from && saved.window.to===window.to &&
          saved.window.warmup===window.warmup && saved.rows.length===(window.to-window.warmup)/BAR) {
          console.log(window.id,symbol,'validated cache');
          return;
        }
      }
      const instrument=catalog.symbols.find(row=>row.symbol===symbol && row.contractType==='PERPETUAL');
      const tick=+instrument.filters.find(filter=>filter.filterType==='PRICE_FILTER').tickSize;
      assert(tick>0);
      const [rows,funding]=await Promise.all([loadCandles(symbol,window),loadFunding(symbol,window)]);
      assert.equal(rows.length,(window.to-window.warmup)/BAR);
      const result={symbol,tick,window,rows,funding};
      fs.writeFileSync(filename,gzipSync(JSON.stringify(result)));
      console.log(window.id,symbol,rows.length+' candles',funding.length+' funding events',
        new Date(window.from).toISOString(),new Date(window.to).toISOString());
    }));
  }
  fs.writeFileSync(path.join(OUT,'windows.json'),JSON.stringify(windows));
})().catch(error=>{console.error(error,error.cause);process.exitCode=1;});

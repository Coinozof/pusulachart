/**
 * OBV-X TZLEMA profile. Independent, paper-only indicator decisions.
 * Implements PusulaChart t_obvx_dema's Pine v6 calculation with the
 * investigated 2h / TZLEMA 50,100 / window 42, volume 18, RSI 28 settings.
 * No exchange, order, account or position-management access.
 *
 * Input is an ordered, contiguous UTC 2h OHLCV series, in canonical
 * decodeKlines() format. A closeTime is the *exclusive* bar end in ms.
 * Only candles whose closeTime <= now are eligible. A forming last
 * candle (including explicitly unconfirmed data) is never calculated.
 * Decision index is the candle that closed, NOT the fill index/price.
 */
export const STEP = 2 * 60 * 60 * 1000;
export const WARMUP = 62 * 24 / 2;
export const SETTINGS = Object.freeze({
  frame:'2h', ma:'TZLEMA', fast:50, slow:100, window:42, volume:18, rsi:28
});

function checkedLength(bars, now) {
  if (!Array.isArray(bars) || !Number.isSafeInteger(now) || now < 0) {
    throw Error('OBV-X: geçersiz mum verisi veya zaman.');
  }
  let count = bars.length;
  for (let i=0; i<bars.length; i++) {
    const b = bars[i];
    if (!b || !Number.isSafeInteger(b.openTime) || b.openTime < 0 ||
        b.openTime % STEP !== 0 || b.closeTime !== b.openTime+STEP ||
        (i && bars[i-1].closeTime !== b.openTime) ||
        ![b.open,b.high,b.low,b.close,b.volume].every(Number.isFinite) ||
        b.low <= 0 || b.high < Math.max(b.open,b.close) ||
        b.low > Math.min(b.open,b.close) || b.volume < 0 ||
        b.volumeKnown === false) {
      // Do not bridge missing bars, interpolate volume, or reuse an
      // old cross on stale/gapped data. Re-fetch a complete tape first.
      throw Error('OBV-X: eksik, yinelenen veya geçersiz 2 saatlik mum.');
    }
    if (b.closeTime > now || b.confirmed === false) {
      count=Math.min(count,i);
    } else if (i >= count) {
      throw Error('OBV-X: kapanmamış mumun ardından doğrulanmış veri var.');
    }
  }
  return count;
}

// All sums and smoothing operations below follow the local Pine v6
// implementation: population stdev, first finite EMA seed, SMA Wilder
// RMA seed. Do not replace them with ordinary price RSI or price EMA.
function ema(x, n) {
  const a=2/(n+1), y=Array(x.length).fill(NaN);
  let p=NaN;
  for (let i=0; i<x.length; i++) {
    if (Number.isFinite(x[i])) p=Number.isFinite(p)?a*x[i]+(1-a)*p:x[i];
    y[i]=p;
  }
  return y;
}
function popStd(x,n) {
  const result=Array(x.length).fill(NaN);
  for(let i=n-1;i<x.length;i++){
    let mean=0;
    for(let j=i-n+1;j<=i;j++)mean+=x[j];
    mean/=n;
    let squared=0;
    for(let j=i-n+1;j<=i;j++)squared+=(x[j]-mean)*(x[j]-mean);
    result[i]=Math.sqrt(squared/n);
  }
  return result;
}
function obvRsi(bars) {
  const {window,volume,rsi}=SETTINGS;
  const n=bars.length, obv=Array(n), range=Array(n);
  let sum=0;
  for(let i=0;i<n;i++){
    const b=bars[i];
    if(i)sum+=Math.sign(b.close-bars[i-1].close)*b.volume;
    obv[i]=sum;
    range[i]=b.high-b.low;
  }
  const smooth=ema(obv,volume);
  const delta=obv.map((v,i)=>v-smooth[i]);
  const priceSpread=popStd(range,window), vSpread=popStd(delta,window);
  const x=bars.map((b,i)=>{
    // Pine v6 compares NaN != 0 as false in this compatibility engine.
    const shadow=vSpread[i]>0 ? delta[i]/vSpread[i]*priceSpread[i] : 0;
    return (shadow>0?b.high:b.low)+shadow;
  });
  let up=0,down=0;
  const r=Array(n).fill(NaN);
  for(let i=1;i<n;i++){
    const d=x[i]-x[i-1], u=Math.max(d,0), v=Math.max(-d,0);
    if(i<=rsi){
      up += u;
      down += v;
      if(i<rsi)continue;
      up /= rsi;
      down /= rsi;
    }else{
      up=(u+(rsi-1)*up)/rsi;
      down=(v+(rsi-1)*down)/rsi;
    }
    r[i]=down===0?100:up===0?0:100-100/(1+up/down);
  }
  return r;
}
function zlema(x,n){
  const lag=Math.max(1,Math.round((n-1)/2));
  return ema(x.map((v,i)=>i<lag?NaN:v+(v-x[i-lag])),n);
}
function tzlema(x,n){
  const a=zlema(x,n),b=zlema(a,n),c=zlema(b,n);
  return a.map((v,i)=>3*(v-b[i])+c[i]);
}

/** `signals[i]`: +1=AL, -1=SAT, 0=no new confirmed crossing. */
export function compute(bars,{now=Date.now()}={}){
  const closedCount=checkedLength(bars,now);
  const closed=bars.slice(0,closedCount);
  const src=obvRsi(closed);
  const a=tzlema(src,SETTINGS.fast),b=tzlema(src,SETTINGS.slow);
  const signals=Array(bars.length).fill(0);
  let volumeCount=0;
  for(let i=0;i<closedCount;i++){
    // Real volume is required for this indicator. Never trade on a
    // fabricated all-zero-volume series (even if prices are present).
    volumeCount+=Number(closed[i].volume>0);
    if(i>=WARMUP)volumeCount-=Number(closed[i-WARMUP].volume>0);
    if(i<WARMUP-1||volumeCount===0)continue;
    if(a[i]>b[i]&&a[i-1]<=b[i-1])signals[i]=1;
    else if(a[i]<b[i]&&a[i-1]>=b[i-1])signals[i]=-1;
  }
  // Keep vectors aligned, but do not expose a provisional current candle.
  const fast=a.concat(Array(bars.length-closedCount).fill(NaN));
  const slow=b.concat(Array(bars.length-closedCount).fill(NaN));
  // ready does not imply data freshness; the caller separately verifies
  // latestClosedAt against the exchange clock before a PAPER decision.
  return {signals,fast,slow,closedCount,latestClosedAt:closed.at(-1)?.closeTime??null,
          ready:closedCount>=WARMUP&&volumeCount>0};
}

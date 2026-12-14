const assert=require('node:assert/strict');
const {BASE_BAR,RULES,aggregate,findSignals,runBacktest}=require('./strategy.cjs');

const signalBar=900000;
const bars=[101,100,99,100,101,98.75].map((l,i)=>({
  t:i*signalBar,closeAt:(i+1)*signalBar,o:103,h:104,l,c:103,quote:100,buyQuote:51,
}));
const time=bars.at(-1).closeAt;
const trend=[{closeAt:time,direction:1}];
const tick=.25;
const good=findSignals(bars,trend,tick).signals.get(time);
assert.equal(good.pivot,99);
assert.equal(good.stop,98.5);
assert.equal(good.pivotConfirmedAt,bars[4].closeAt);
assert.equal(good.takerShare,.51);
assert.equal(findSignals(bars,[{closeAt:time+1,direction:1}],tick).signals.size,0);
assert.equal(findSignals(bars,[{closeAt:time,direction:-1}],tick).signals.size,0);
const weak=bars.map((row,i)=>i===5?{...row,buyQuote:50.99}:row);
assert.equal(findSignals(weak,trend,tick).signals.size,0);
const noReclaim=bars.map((row,i)=>i===5?{...row,c:98.75}:row);
assert.equal(findSignals(noReclaim,trend,tick).signals.size,0);
const shortBars=bars.map(b=>({...b,o:200-b.o,h:200-b.l,l:200-b.h,c:200-b.c,buyQuote:49}));
const short=findSignals(shortBars,[{closeAt:time,direction:-1}],tick).signals.get(time);
assert.equal(short.side,-1);
assert.equal(short.stop,101.5);
assert(Math.abs(short.takerShare-.51)<1e-12);

const quoteRows=Array.from({length:3},(_,i)=>({t:i*BASE_BAR,o:100,h:101,l:99,c:100,quote:[1,100,100][i],buyQuote:[1,50,50][i]}));
const quoteBar=aggregate(quoteRows,3*BASE_BAR)[0];
assert.equal(quoteBar.buyQuote/quoteBar.quote,101/201);
assert(quoteBar.buyQuote/quoteBar.quote<.51);

function testMarket(side=1,forceStop=false,paysFunding=true) {
  const rows=Array.from({length:3},(_,i)=>({
    t:i*BASE_BAR,o:100,h:i===1 && (side===1 || forceStop)?110:100.25,
    l:i===1 && (side===-1 || forceStop)?90:99.75,c:100,
  }));
  const funding=paysFunding?[{t:BASE_BAR+1000,rate:side*.002,mark:100}]:[];
  const signals=new Map([[BASE_BAR,{side,signalAt:BASE_BAR,pivotAt:-BASE_BAR,pivotConfirmedAt:0,
    stop:100-side, pivot:100-side*.25,sweep:100-side*.99,takerShare:.51}]]);
  return runBacktest({rows,tick:.01,funding,window:{from:0,to:rows.length*BASE_BAR}},signals,RULES).trades[0];
}

for(const side of [1,-1]) {
  const takeProfit=testMarket(side);
  assert.equal(takeProfit.reason,'target');
  assert.equal(takeProfit.entryAt,BASE_BAR);
  assert.equal(takeProfit.fundingCount,1);
  assert(takeProfit.funding<0 && (takeProfit.target-takeProfit.initialTarget)*side>0);
  assert(takeProfit.netR>=1.5 && takeProfit.netR<1.52);
  assert.equal(testMarket(side,true).reason,'stop');
  assert.equal(testMarket(side,false,false).funding,0);
}
console.log('Confirmed-pivot timing, last closed trend, long/short taker threshold, weighted volume, funding-adjusted net R, and stop-first fill passed.');

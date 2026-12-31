import test from 'node:test';
import assert from 'node:assert/strict';
import chart from '../alfa-pa-v2/chart.js';
const H=3600000, t=Date.UTC(2025,0,1);
const base={id:'alfa_pa2-a',source:'ai_sim',sym:'BTCUSDT',tf:'1h',status:'open',entryAt:t+1,entry:100,side:'SHORT',botTag:'ALFA BOT'};
const cloud={...base,cloudPaper:true,testExchange:'kraken',market:'KRAKEN_SPOT_PAPER'};
const kraken=chart.krakenMarket('BTCUSDT-KRAKEN');
test('same pair, scope, status and ID cannot leak across exchanges or a backtest',()=>{
 const input=[base,cloud,{...cloud,tf:'2h',id:'2'},{...cloud,id:'3',note:'ALFA BOT [Backtest]'},
   {...cloud,id:'4',testExchange:'binance'},{...cloud,id:'5',botTag:'RBB'},{...cloud,id:'6',market:'BINANCE_USDM'},
   {...base,id:'7',testExchange:'kraken'},{...base,id:'8',sym:'ETHUSDT.P'}];
 assert.equal(chart.rows(kraken.s,'1h',input).length,1);
 assert.equal(chart.rows(kraken.s,'1h',input)[0].market,cloud.market);
 assert.equal(chart.rows('BTCUSDT','1h',input).length,0);
 assert.equal(chart.rows('BTCUSDT.P','1h',input).length,1);
 assert.equal(chart.rows('BTCUSDT.P','1h',input)[0].chartKey,'BTCUSDT.P');
 assert.equal(chart.rows(kraken.s,'2h',input)[0].id,'2');
 assert.equal(chart.rows('BTCUSDT.P','2h',input).length,0);
 assert.equal(chart.krakenMarket('BTCUSDT'),null);
 assert.equal(chart.krakenMarket('BTCUSDT.P-KRAKEN'),null);
 assert.equal(kraken.id,kraken.s);
});
test('deduplicates session/archive mirrors and native local open rows against journal closes, keeps real partial fills',()=>{
 const fills=[{kind:'ENTRY',at:t+1,price:100},{kind:'TP1',at:t+2,price:90},{kind:'SL',at:t+3,price:105}];
 const local={...base,status:'closed',realizedFills:fills,t:t+3,exit:105};
 const native={...base,mode:'PAPER',id:'pa2-a',status:'OPEN',entryTs:t+1};
 const before=structuredClone([local,native,cloud]);
 const list=chart.rows('BTCUSDT.P','1h',[local],[native]);
 assert.equal(list.length,1);assert.equal(list[0].exitAt,t+3);assert.deepEqual(list[0].fills,fills);
 assert.equal(chart.rows(kraken.s,'1h',[cloud,{...cloud}],[native]).length,1);
 assert.deepEqual([local,native,cloud],before);
});
test('containing candle, not nearest; never clamps old, missing or future fills',()=>{
 const bars=[{t},{t:t+H},{t:t+3*H}];
 for(const [time,i] of [[t-1,-1],[t,0],[t+H-1,0],[t+H,1],[t+2*H,-1],[t+3*H+1,2],[t+4*H,-1],[null,-1]]){
   assert.equal(chart.candleIndex(bars,time,H),i);
 }
});
const raw=Array.from({length:4},(_,i)=>[t/1000+i*3600,'100','102','99',String(100+i/2),'100','12',4]);
const payload=rows=>({error:[],result:{XBTUSDT:rows,last:raw[3][0]}});
test('Kraken accepts XBTUSDT only, 1h and 2h aggregation, no prior-page replay',async()=>{
 let calls=0;
 const request=(url,ms,ac,options)=>{
   assert.equal(url,'https://api.kraken.com/0/public/OHLC?pair=XBTUSDT&interval=60');
   assert.equal(options.credentials,'omit');calls++;return payload(raw);
 };
 const frame={ms:H,bi:'1h'};
 const one=await chart.krakenBars(kraken,frame,null,null,request);
 assert.equal(one.bars.length,4);assert.equal(one.bars[3].closeTime,t+4*H);
 const two=await chart.krakenBars(kraken,{ms:2*H,bi:'2h'},null,null,request);
 assert.equal(two.bars[0].v,24);assert.equal(two.bars[0].c,100.5);assert.equal(two.bars.length,2);
 assert.deepEqual(await chart.krakenBars(kraken,frame,t,null,request),{bars:[]});assert.equal(calls,2);
 for(const body of [payload([raw[0],raw[2]]),{error:[],result:{ETHUSDT:raw}},{error:['throttle'],result:{XBTUSDT:raw}}]){
   await assert.rejects(chart.krakenBars(kraken,frame,null,null,()=>body));
 }
});

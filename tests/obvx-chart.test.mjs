import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {STEP,WARMUP,compute} from '../obvx-signals.mjs';
import {forecast,project,paint} from '../obvx-chart.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const scope=createContext({performance,setTimeout});
runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],scope);
const item=scope.PINE_CATALOG.find(x=>x.id==='s_obvx_2h');
const candles=Array.from({length:1260},(_,i)=>{
  const o=100+Math.sin(i/8)*4+Math.cos(i/11),c=100+Math.sin((i+1)/8)*4+Math.cos((i+1)/11);
  return {t:i*STEP,o,h:Math.max(o,c)+.45,l:Math.min(o,c)-.55,c,v:100+30*Math.cos(i/3),confirmed:i!==1259};
});
const native=(source,tf='120',sym='BINANCE:BTCUSDT.P')=>{
  const result=scope.PusulaPine.run(item.code,source,{tf,sym,compatV6:true,lastConfirmed:source.at(-1).confirmed});
  assert.equal(result.err,null);return Array.from(result.sigs,x=>[x.i,x.k,x.dir,x.p]);
};
const asTuple=m=>[m.i,m.kind,m.side,m.price];
test('OBV-X: the new 2h catalog strategy and both chart controls use bot crosses at next open',()=>{
  assert.equal(item.group,'strateji');
  assert.ok(scope.PINE_CATALOG.some(i=>i.id==='t_obvx_dema'));
  const signals=compute(candles.map(b=>({openTime:b.t,closeTime:b.t+STEP,open:b.o,high:b.h,low:b.l,close:b.c,volume:b.v,confirmed:b.confirmed})),{now:candles.at(-1).t}).signals;
  const expected=[];
  let side=0;
  for(let i=1;i<candles.length;i++){
    if(!signals[i-1]||side===signals[i-1])continue;
    if(side)expected.push([i,'exit',side,candles[i].o]);
    side=signals[i-1];expected.push([i,'entry',side,candles[i].o]);
  }
  assert.ok(expected.length>10);
  assert.deepEqual(forecast(candles).map(asTuple),expected);
  assert.deepEqual(native(candles),expected);
  assert.deepEqual(native(candles,'60'),[]);
  assert.deepEqual(native(candles,'120','KRAKEN:BTCUSDT'),[]);
  const i=expected[4][0];
  assert.deepEqual(forecast(candles.slice(0,i)).map(asTuple),expected.slice(0,3));
  const changed=candles.slice(0,i+1);
  changed[i]={...changed[i],l:1,h:250,c:190,v:1e5,confirmed:false};
  assert.deepEqual(forecast(changed).map(asTuple),expected.slice(0,5));
  assert.deepEqual(native(changed),expected.slice(0,5));
});
test('OBV-X: no signals for missing or insufficient data',()=>{
  assert.deepEqual(forecast(candles.slice(0,WARMUP)),[]);
  assert.deepEqual(forecast(candles.map(b=>({...b,v:0}))),[]);
  assert.throws(()=>forecast(candles.filter((_,i)=>i!==900)),/eksik/);
  assert.throws(()=>forecast(candles.map((b,i)=>i===900?{...b,volumeKnown:false}:b)),/eksik/);
});
test('OBV-X: recorded prices, exit only, open positions, symbol isolation and exact reversal',()=>{
  const a=forecast(candles),i=a[0].i,j=a[1].i;
  const r={botTag:'OBV-X',sym:'BTCUSDT',tf:'2h',testExchange:'bnf',status:'closed',side:a[0].side,entryAt:i*STEP+5200,entry:102.2,exitAt:j*STEP+5600,exitPrice:103.04};
  const other={...r,sym:'ETHUSDT',entry:112};
  const tape={paper:[r,r,other],test:[{...r,entry:98}],ranges:[{symbol:'BTCUSDT',source:'paper',start:i*STEP,end:Infinity}]};
  const one=project(candles,a,'BTCUSDT',tape);
  assert.deepEqual(one.map(asTuple),[[i,'entry',r.side,102.2],[j,'exit',r.side,103.04]]);
  assert.equal(one[0].at,r.entryAt);
  // Synced Turkish journal rows use 2s, a .P symbol and a numeric close in exit/t.
  const synced={...r,sym:'BTCUSDT.P',tf:'2s',side:r.side===1?'LONG':'SHORT',t:r.exitAt,exit:r.exitPrice};
  delete synced.exitAt;delete synced.exitPrice;
  assert.deepEqual(project(candles,a,'BTCUSDT',{...tape,paper:[synced]}).map(asTuple),one.map(asTuple));
  assert.deepEqual(project(candles,a,'BTCUSDT',{paper:[{...synced,tf:'4s'}]}),a);
  const rev={...r,status:'open',entryAt:r.exitAt,entry:r.exitPrice,side:-r.side};
  assert.deepEqual(project(candles,a,'BTCUSDT',{paper:[r,rev]}).map(asTuple),[...one.map(asTuple),[j,'entry',-r.side,r.exitPrice]]);
  assert.deepEqual(project(candles,a,'BTCUSDT',{paper:[other,{...r,testExchange:'kraken'}]}),a);
  assert.deepEqual(project(candles,a,'BTCUSDT',{paper:[],test:[],ranges:tape.ranges}),[]);
  const recorded=project(candles,a,'BTCUSDT',{test:[{...r,status:'open'}],ranges:[]});
  assert.equal(recorded.length,1);assert.equal(recorded[0].source,'test');
});
test('OBV-X paint: one stack, 2h market guard, no projection on replay of another period',()=>{
  const text=[];
  const ctx=new Proxy({measureText:s=>({width:s.length*6}),fillText:(s,x,y)=>text.push([s,x,y])},{get:(o,k)=>o[k]||(()=>{})});
  const opts={bars:candles,curSym:{s:'BTCUSDT.P',src:'bnf'},curTf:{ms:STEP},feed:'bnf',i0:1030,i1:1259,mainH:420,pw:740,bw:3,tradeSlots:new Map(),xOf:i=>3*(i-1030),y:v=>210-8*(v-100)};
  paint(ctx,opts);
  const marks=forecast(candles).filter(m=>m.i>=opts.i0);
  assert.equal(text.length,marks.length+1);
  for(let i=0;i<marks.length;i++){
    const m=marks[i];
    assert.equal(text[i][0],m.kind==='exit'?'ÇIKIŞ':m.side===1?'AL':'SAT');
    if(m.kind==='exit'){assert.equal(text[i][1],text[i+1][1]);assert.ok(Math.abs(text[i][2]-text[i+1][2])>20);}
  }
  text.length=0;paint(ctx,{...opts,feed:'kraken'});assert.equal(text.length,1);assert.match(text[0][0],/Binance/);
  text.length=0;paint(ctx,{...opts,curTf:{ms:3600000}});assert.equal(text.length,1);assert.match(text[0][0],/2 saat/);
});

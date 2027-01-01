import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {compute,STEP,WARMUP,SETTINGS} from '../obvx-signals.mjs';

// Deterministic synthetic tape only. No downloads or account records.
function tape(n){
  return Array.from({length:n},(_,i)=>{
    const midpoint=120+10*Math.sin(i/17)+25*Math.cos(i/58)+7*Math.sin(i/4);
    const open=midpoint+.7*Math.cos(i/3),close=midpoint-.4*Math.sin(i/6);
    return {openTime:i*STEP,closeTime:(i+1)*STEP,open,close,
            low:Math.min(open,close)-.5-.4*Math.sin(i/9),
            high:Math.max(open,close)+.8+.6*Math.cos(i/12),
            volume:1500+530*Math.cos(i/7)+500*Math.sin(i/25)};
  });
}
function pine(bars,closed=true){
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const scope=vm.createContext({performance,setTimeout});
  vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],scope);
  const item=scope.PINE_CATALOG.find(x=>x.id==='t_obvx_dema');
  const inputs=Object.fromEntries([
    ['Ana Ortalama Tipi',SETTINGS.ma],['Hızlı Ortalama Length',SETTINGS.fast],
    ['Yavaş Ortalama Length',SETTINGS.slow],['OBV Window Length',SETTINGS.window],
    ['OBV Volume Smoothing',SETTINGS.volume],['OBV RSI Length',SETTINGS.rsi]
  ].map(([k,v])=>['02 • OBV Ana Ortalama Ayarları / '+k,v]));
  const p=bars.map(b=>({t:b.openTime,o:b.open,h:b.high,l:b.low,c:b.close,v:b.volume}));
  const r=scope.PusulaPine.run(item.code,p,{sym:'TESTUSDT',tf:'120',compatV6:true,inputs,lastConfirmed:closed});
  assert.equal(r.err,null);
  const expected=Array(p.length).fill(0);
  for(const [title,sign] of [['OBV-X AL',1],['OBV-X SAT',-1]])
    for(const i of r.alertConds.find(a=>a.title===title).bars)
      if(i>=WARMUP-1)expected[i]=sign;
  return {signals:expected,fast:r.plots.find(x=>x.title==='OBV Fast MA').v,slow:r.plots.find(x=>x.title==='OBV Slow MA').v};
}
test('TZLEMA 50/100, 42/18/28 equals genuine Pine catalog on 2000 candles',()=>{
  const bars=tape(2000),actual=compute(bars),e=pine(bars);
  assert.deepEqual(actual.signals,e.signals);
  assert.ok(actual.signals.some(x=>x===1));assert.ok(actual.signals.some(x=>x===-1));
  assert.equal(actual.latestClosedAt,bars.at(-1).closeTime);
  for(const key of ['fast','slow'])for(let i=0;i<bars.length;i++){
    assert.equal(Number.isNaN(e[key][i]),Number.isNaN(actual[key][i]));
    if(Number.isFinite(e[key][i]))assert.ok(Math.abs(e[key][i]-actual[key][i])<1e-9);
  }
});
test('no lookahead; recalculating all earlier closed decisions preserves them',()=>{
  const bars=tape(1800),a=compute(bars);
  for(const n of [WARMUP,WARMUP+1,800,1032,1641]){
    const b=compute(bars.slice(0,n));
    for(const k of ['signals','fast','slow'])assert.deepEqual(b[k],a[k].slice(0,n));
  }
});
test('744 completed candle warmup, including the possible last warmup candle decision',()=>{
  const a=compute(tape(WARMUP-1)),b=compute(tape(WARMUP));
  assert.equal(a.ready,false);
  assert.ok(a.signals.every(x=>x===0));assert.equal(b.ready,true);
});
test('a forming candle cannot publish a new decision even at a provisional crossing',()=>{
  const bars=tape(1200),a=compute(bars),idx=a.signals.findIndex(x=>x!==0),partial=bars.slice(0,idx+1);
  assert.ok(idx>=WARMUP-1);
  const p=compute(partial,{now:partial.at(-1).closeTime-1});
  assert.deepEqual(p.signals.slice(0,-1),a.signals.slice(0,idx));
  assert.equal(p.signals.at(-1),0);assert.ok(Number.isNaN(p.fast.at(-1)));assert.ok(Number.isNaN(p.slow.at(-1)));
  const p2=compute(partial.map((b,i)=>i===idx?{...b,confirmed:false}:b));
  assert.deepEqual(p2.signals,p.signals);
  assert.equal(compute(partial,{now:partial.at(-1).closeTime}).signals.at(-1),a.signals[idx]);
});
test('missing/duplicate/reordered/tampered/malformed candles fail closed',()=>{
  const bars=tape(1000);
  for(const alter of [
    b=>b.splice(901,1),b=>b.splice(901,0,b[900]),b=>[b[898],b[900]]=[b[900],b[898]],
    b=>b[900].closeTime+=1,b=>b[900].volume=undefined,b=>b[900].volume=-1,
    b=>b[900].high=b[900].low,b=>b[900].confirmed=false,b=>b[900].volumeKnown=false]){
    const x=bars.map(b=>({...b}));alter(x);assert.throws(()=>compute(x),/OBV-X/);
  }
});
test('no fictitious signals with no real positive-volume observations',()=>{
  const b=tape(2000).map(v=>({...v,volume:0})),s=compute(b);
  assert.equal(s.ready,false);assert.ok(s.signals.every(x=>x===0));
});
test('stale and empty tapes cannot claim fresh decisions',()=>{
  const a=compute([], {now:0});
  assert.equal(a.latestClosedAt,null);assert.equal(a.ready,false);
  const b=compute(tape(900),{now:1000*STEP});
  assert.ok(b.latestClosedAt<1000*STEP);
});

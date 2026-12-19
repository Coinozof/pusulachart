import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext,runInContext } from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const c=createContext({});
runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],c);
const indicator=c.PINE_CATALOG.find(x=>x.id==='p_sqzmom_lb');
const candles=Array.from({length:160},(_,i)=>{
  const close=100+7*Math.sin(i/4)+i/10+(i%39===0?8:0);
  return {t:Date.UTC(2026,0,1)+i*3600000,c:close,h:close+1+(i%5)/2,l:close-1-(i%4)/3,o:close-.2,v:100+i};
});
const mean=xs=>xs.reduce((s,v)=>s+v,0)/xs.length;
const calc=(useTR)=>{
  const raw=candles.map(({c,h,l},i)=>useTR?(i?Math.max(h-l,Math.abs(h-candles[i-1].c),Math.abs(l-candles[i-1].c)):NaN):h-l);
  const centered=candles.map(({c},i)=>{
    if(i<19)return NaN;
    const w=candles.slice(i-19,i+1);
    return c-(mean(w.map(b=>b.c))+(Math.max(...w.map(b=>b.h))+Math.min(...w.map(b=>b.l)))/2)/2;
  });
  return candles.map((_,i)=>{
    if(i<38)return null;
    const x=centered.slice(i-19,i+1), avg=mean(x);
    const m=x.reduce((s,y,k)=>s+(k-9.5)*(y-avg),0)/665;
    const val=avg+m*9.5;
    const window=candles.slice(i-19,i+1).map(b=>b.c),base=mean(window);
    const bb=1.5*Math.sqrt(mean(window.map(y=>(y-base)**2)));
    const kc=mean(raw.slice(i-19,i+1))*1.5;
    return {val,squeeze:bb<kc?'#000000':bb>kc?'#787b86':'#2196f3'};
  });
};

test('LazyBear shows momentum and squeeze in a separate pane; output matches the uploaded legacy formula',()=>{
  assert.ok(indicator);
  const out=c.PusulaPine.run(indicator.code,candles,{compatV6:indicator.compatV6});
  assert.equal(out.err,null);
  assert.equal(out.meta.overlay,false);
  const [hist,cross]=out.plots;
  assert.equal(hist.style,'histogram'); assert.equal(hist.lw,4);
  assert.equal(cross.style,'cross'); assert.equal(cross.lw,2);
  assert.ok(hist.v.slice(0,38).every(v=>!Number.isFinite(v)));
  const expected=calc(true);
  const colors=new Set();
  for(let i=38;i<candles.length;i++){
    const {val,squeeze}=expected[i],prev=expected[i-1]?.val??0;
    const color=val>0?(val>prev?'lime':'green'):(val<prev?'red':'maroon');
    assert.ok(Math.abs(hist.v[i]-val)<1e-9,'candle '+i);
    assert.equal(cross.v[i],0); assert.equal(cross.c[i],squeeze,'squeeze '+i);
    assert.equal(hist.c[i],{lime:'#00e676',green:'#4caf50',red:'#f23645',maroon:'#880e4f'}[color],'histogram color '+i);
    colors.add(color);
  }
  assert.equal(colors.size,4);
});

test('zero-range and neutral bands show the no-squeeze cross without a false momentum signal',()=>{
  const flat=candles.map(b=>({...b,o:100,h:100,l:100,c:100}));
  const out=c.PusulaPine.run(indicator.code,flat,{compatV6:true});
  assert.equal(out.err,null);
  assert.equal(out.plots[0].v.at(-1),0);
  assert.equal(out.plots[1].c.at(-1),'#2196f3');
});

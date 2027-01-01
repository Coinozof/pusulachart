import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import matrix from '../czf-rule-matrix.js';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ctx=createContext({performance,setTimeout});
runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],ctx);
const items=ctx.PINE_CATALOG.filter(i=>i.id==='s_gerar_range');
const item=items[0];
const rows=JSON.parse(readFileSync(new URL('./rev-czf-btc-usdm-daily-2022-2026.json',import.meta.url),'utf8'));
const candles=rows.map(([t,o,h,l,c,v])=>({t,o,h,l,c,v,closeTime:t+86400000,confirmed:true}));
function run(bars){
 const out=ctx.PusulaPine.run(item.code,bars,{tf:'1D',sym:'BTCUSDT.P',compatV6:item.compatV6,lastConfirmed:true});
 assert.ifError(out.err);return out;
}
test('GERAR-CZF is a distinct 6/2 Pine strategy, not a CZF auto rule',()=>{
 assert.equal(items.length,1);
 assert.equal(item.group,'strateji');
 assert.equal(item.name,'GERAR-CZF');
 assert.equal(matrix.adapter(item),null);
 assert.equal(matrix.family(item),false);
 const out=run(candles.slice(0,200));
 assert.equal(out.meta.kind,'strategy');
 assert.equal(out.meta.raw.default_qty_type,'cash');
 assert.equal(out.meta.raw.default_qty_value,100);
 assert.equal(out.meta.raw.commission_value,.07);
 assert.equal(out.inputs.find(f=>f.title==='Sampling Period').def,6);
 assert.equal(out.inputs.find(f=>f.title==='Range Multiplier').def,2);
});
test('GERAR-CZF pairs directional marks and alerts with next-open reversals',()=>{
 const out=run(candles);
 const signals=Array.from(out.shapes,s=>[s.i,s.text]);
 assert.ok(signals.length>10);
 assert.ok(signals.every(([i,t],j)=>['Buy','Sell'].includes(t)&&(!j||t!==signals[j-1][1])));
 for(const label of ['Buy','Sell']){
  const alert=out.alertConds.find(a=>a.title.startsWith(label+' alert'));
  assert.deepEqual(Array.from(alert.bars),signals.filter(([,s])=>s===label).map(([i])=>i));
 }
 const orders=signals.filter(([i])=>i+1<candles.length).map(([i,s])=>[i+1,s==='Buy'?1:-1,candles[i+1].o]);
 const actual=k=>structuredClone(out.sigs.filter(s=>s.k===k).map(s=>[s.i,s.dir,s.p]));
 assert.deepEqual(actual('entry'),orders);
 assert.deepEqual(actual('exit'),orders.slice(1).map(([i,d,o])=>[i,-d,o]));
 const boundary=signals[8][0];
 assert.deepEqual(structuredClone(run(candles.slice(0,boundary+1)).sigs),structuredClone(out.sigs.filter(s=>s.i<=boundary)));
});

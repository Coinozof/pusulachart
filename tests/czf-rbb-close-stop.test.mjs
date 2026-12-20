import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const context=createContext({});
runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],context);
const {PusulaPine:pine,PINE_CATALOG:catalog}=context;
const cases=[
  ['Long', [100,100,95,94,94,105,106], [0,6], [3]],
  ['Short',[100,100,105,106,106,95,94], [3], [0,6]],
];
for(const id of ['p_czf_makine_rbb_vwap','p_czf_vwap_mtf','p_czf_vwap_fib','s_czf_makine_rbb_vwap']) {
  const item=catalog.find(x=>x.id===id);
  const strategy=id.startsWith('s_');
  for(const [first,values,buys,sells] of cases) test(id+' · '+first+' wick, equality and close',()=>{
    assert.ok(item);
    assert.match(item.code,/rawBuyRbbTop := guideTop/);
    assert.match(item.code,/rawSellRbbBottom := bottom/);
    const engine=item.code.slice(item.code.indexOf('var float activeRbbTop'), item.code.indexOf("plotshape(triggeredBuy,"));
    const alerts=engine.indexOf('// Dinamik alarm fonksiyonu');
    const pre=strategy ? 'strategy("Fixture",process_orders_on_close=true,pyramiding=0)' : 'indicator("Fixture")';
    const code=[
      '//@version=6',pre,
      'bool rawBuySignal = '+(first==='Long'?'bar_index == 0':'false'),
      'bool rawSellSignal = '+(first==='Short'?'bar_index == 0':'false'),
      'float rawBuyRbbTop = 105','float rawBuyRbbBottom = 95',
      'float rawSellRbbTop = 105','float rawSellRbbBottom = 95',
      (alerts<0 ? engine : engine.slice(0,alerts)),
      'plot(triggeredBuy ? 1 : 0,"buy")','plot(triggeredSell ? 1 : 0,"sell")'
    ].join('\n');
    const bars=values.map((v,i)=>({t:Date.UTC(2026,0,1)+i*3600000,o:v,c:v,h:Math.max(110,v),l:Math.min(90,v),v:100,confirmed:true}));
    const run=(lastConfirmed)=>pine.run(code,bars,{tf:'60',sym:'BINANCE:BTCUSDT',lastConfirmed,compatV6:true});
    const hits=(out,title)=>Array.from(out.plots.find(x=>x.title===title).v).flatMap((v,i)=>v===1?[i]:[]);
    const closed=run(true);
    assert.equal(closed.err,null);
    assert.deepEqual(hits(closed,'buy'),buys);
    assert.deepEqual(hits(closed,'sell'),sells);
    const open=run(false);
    assert.equal(open.err,null);
    assert.deepEqual(hits(open,'buy'),buys.filter(i=>i!==6));
    assert.deepEqual(hits(open,'sell'),sells.filter(i=>i!==6));
    // Execute the complete catalog source too, not just the isolated stop block.
    assert.equal(pine.run(item.code,bars,{tf:'60',sym:'BINANCE:BTCUSDT',lastConfirmed:true,compatV6:item.compatV6}).err,null);
  });
}

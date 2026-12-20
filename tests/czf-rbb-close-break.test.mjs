import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ctx=createContext({});
runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],ctx);
const data=JSON.parse(readFileSync(new URL('./czf-btc-30m-dec20.json',import.meta.url),'utf8'));
const rows=data.bars.map(([o,h,l,c,v],i)=>({o,h,l,c,v,t:data.start+i*data.step,confirmed:true}));
const at=(stamp)=>rows.findIndex(r=>r.t===Date.parse(stamp));
for(const id of ['p_czf_makine_rbb_vwap','p_czf_vwap_mtf','p_czf_vwap_fib','s_czf_makine_rbb_vwap']){
 test(id+' ignores wick-only structure breaks and anchors to the last red candle',()=>{
  const item=ctx.PINE_CATALOG.find(x=>x.id===id);
  const extra='\nplot(triggeredSell ? 1 : 0,"traceShort")\nplot(rawSellSignal ? 1 : 0,"traceRawShort")\n';
  const run=code=>ctx.PusulaPine.run(code+extra,rows,{tf:'30',sym:'BINANCE:BTCUSDT.P',lastConfirmed:true,compatV6:true});
  const before=item.code.replace('close > open and close > shortPivot and close[1] <= shortPivot','close > open and high > shortPivot and high[1] <= shortPivot').replace('close < open and close < longPivot and close[1] >= longPivot','close < open and low < longPivot and low[1] >= longPivot');
  const legacy=run(before), result=run(item.code);
  assert.equal(result.err,null);assert.equal(legacy.err,null);
  const am=at('2026-12-20T05:00:00+03:00'), green=at('2026-12-20T16:00:00+03:00'), red=at('2026-12-20T15:30:00+03:00');
  const short=out=>out.plots.find(p=>p.title==='traceShort').v[am];
  assert.equal(short(legacy),1);assert.equal(short(result),0);
  assert.ok(legacy.boxes.some(b=>b.left===green&&b.text==='RBB-BuBB'));
  assert.ok(!result.boxes.some(b=>b.left===green&&b.text==='RBB-BuBB'));
  assert.ok(rows[green].c>rows[green].o&&rows[red].c<rows[red].o);
  assert.ok(result.boxes.some(b=>b.left===red&&b.right===green+90&&b.text==='RBB-BeBB'&&b.top===rows[red].h&&b.bottom===rows[red].l));
  assert.equal(item.code.slice(item.code.indexOf('var float activeRbbTop')),before.slice(before.indexOf('var float activeRbbTop')));
 });
}

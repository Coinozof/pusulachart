import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createContext,runInContext} from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ctx=createContext({});
runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],ctx);
const dataset=day=>{
 const d=JSON.parse(readFileSync(new URL('./czf-btc-30m-dec'+day+'.json',import.meta.url),'utf8'));
 return d.bars.map(([o,h,l,c,v],i)=>({o,h,l,c,v,t:d.start+i*d.step,confirmed:true}));
};
const at=(rows,ts)=>rows.findIndex(r=>r.t===Date.parse('2026-12-'+ts+':00+03:00'));
const d10=dataset(10),d20=dataset(20);
for(const id of ['p_czf_makine_rbb_vwap','p_czf_vwap_mtf','p_czf_vwap_fib','s_czf_makine_rbb_vwap'])test(id+' pairs real pivots by direction and does not flip before the signal candle wick',()=>{
 const item=ctx.PINE_CATALOG.find(x=>x.id===id);
 const extra='\nplot(triggeredSell ? 1 : 0,"traceShort")\nplot(triggeredBuy ? 1 : 0,"traceLong")\nplot(activeSignalHigh,"traceHigh")\n';
 const run=rows=>{const out=ctx.PusulaPine.run(item.code+extra,rows,{tf:'30',sym:'BINANCE:BTCUSDT.P',lastConfirmed:true,compatV6:true});assert.equal(out.err,null);return out;};
 const val=(out,title,i)=>out.plots.find(p=>p.title===title).v[i];
 const a=run(d10),b=run(d20);
 assert.equal(val(a,'traceShort',at(d10,'10T08:00')),0);
 assert.equal(val(b,'traceShort',at(d20,'19T20:00')),0);
 const red=at(d20,'20T15:30'),green=at(d20,'20T16:00');
 const short=at(d20,'20T17:00'),later=at(d20,'20T19:30');
 assert.ok(b.boxes.some(x=>x.left===red&&x.right===green+90&&x.text==='RBB-BeBB'));
 assert.equal(val(b,'traceShort',short),1);
 assert.equal(val(b,'traceHigh',later),d20[short].h);
 assert.ok(d20[later].c<d20[short].h);
 assert.equal(val(b,'traceLong',later),0);
});

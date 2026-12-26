// Archived historical research regression fixture; not the live REV-CZF logic.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),cx=vm.createContext({performance,setTimeout});vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const item={code:fs.readFileSync(new URL('./fixtures/rev-czf-retired-202612231955.pine',import.meta.url),'utf8')},rows=JSON.parse(fs.readFileSync(new URL('./rev-czf-btc-2h-november.json',import.meta.url),'utf8'));
const bars=rows.map(([t,o,h,l,c,v])=>({t,o,h,l,c,v,closeTime:t+7200000,confirmed:true}));
const key='Başarısız dönüşte yeniden yapı teyidi';
const run=(data,enabled=true)=>{const r=cx.PusulaPine.run(item.code,data,{tf:'120',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs:{[key]:enabled}});assert.equal(r.err,null);return r;};
const output=r=>Array.from(r.shapes.filter(s=>s.text==='LONG'||s.text==='SHORT'),s=>[s.i,s.text]);
const at=(d,h)=>bars.findIndex(x=>x.t===Date.UTC(2026,10,d,h));
test('failed same-direction November BTC signals need a wider structure confirmation; original remains selectable',()=>{
 const off=output(run(bars,false)),on=output(run(bars,true)),has=(arr,i)=>arr.some(s=>s[0]===i&&s[1]==='LONG');
 for(const [d,h] of [[4,4],[6,8],[15,2],[21,12]])assert.ok(has(off,at(d,h)));
 assert.ok(has(on,at(4,4))&&has(on,at(21,12)));assert.ok(!has(on,at(6,8))&&!has(on,at(15,2)));
 assert.ok(on.every(s=>off.some(x=>x[0]===s[0]&&x[1]===s[1])),'No new speculative signal should be created');
 const res=run(bars,true);for(const name of ['Long','Short']){const a=res.alertConds.find(x=>x.title===name);assert.deepEqual(Array.from(a.bars),on.filter(s=>s[1]===name.toUpperCase()).map(s=>s[0]));}
 const prefix=bars.slice(0,at(15,2)+1);assert.deepEqual(output(run(prefix,true)),on.filter(s=>s[0]<prefix.length));
});

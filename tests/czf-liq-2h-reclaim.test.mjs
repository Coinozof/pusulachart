import fs from 'node:fs';import vm from 'node:vm';import test from 'node:test';import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),cx=vm.createContext({performance,setTimeout});
vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const src=cx.PINE_CATALOG.find(x=>x.id==='p_czf_liq').code, rows=JSON.parse(fs.readFileSync(new URL('./czf-liq-btc-2h-aug17.json',import.meta.url)));
const bars=rows.map(([t,o,h,l,c,v])=>({t,o,h,l,c,v,closeTime:t+7200000,confirmed:true}));
const goal=bars.findIndex(x=>x.t===Date.UTC(2026,7,17,2)),key='2 Saat · Hacimli Dip/Tepe Dönüşü',alertMap={'Long · 2S Hacimli Dönüş':'301','Short · 2S Hacimli Dönüş':'302'};
function run(input={},data=bars,tf='120',lastConfirmed=true){
 const r=cx.PusulaPine.run(src,data,{tf,sym:'BTCUSDT.P',compatV6:true,lastConfirmed,inputs:input,alertConditionIds:alertMap});assert.equal(r.err,null);return r;
}
const signals=r=>Array.from(r.shapes,s=>[s.i,s.text]),hk=r=>signals(r).filter(x=>/ HK$/.test(x[1]));
test('the confirmed 17 Aug BTC reversal appears only when 2h reclaim is selected',()=>{
 const before=run(),after=run({[key]:true});assert.ok(goal>40);assert.deepEqual(hk(before),[]);
 assert.ok(hk(after).some(([i,d])=>i===goal&&d==='LONG HK'));
 assert.deepEqual(signals(before),signals(after).filter(x=>!/ HK$/.test(x[1])));
 assert.ok(after.alertConds.find(a=>a.id==='301').bars.includes(goal));
 assert.equal(before.alertConds.find(a=>a.id==='301').bars.length,0);
 assert.deepEqual(hk(run({[key]:true},bars,'60')),[]);
});
test('no open candle, no future candle dependency, missing volume prevents confirmation',()=>{
 const input={[key]:true},data=bars.slice(0,goal+1);
 assert.ok(!hk(run(input,data,'120',false)).some(([i])=>i===goal));
 assert.ok(hk(run(input,data)).some(([i,d])=>i===goal&&d==='LONG HK'));
 const novol=data.map((b,i)=>i===goal?{...b,v:0}:b);
 assert.ok(!hk(run(input,novol)).some(([i])=>i===goal));
});
test('grouped rendering does not stack a new raw HK label over a grouped label',()=>{
 const r=run({[key]:true,'Dönüş Etiketinde Yıldızlar':true,'Teyitleri Dönüş Bölgesinden Topla':true});
 assert.equal(hk(r).length,0);
 assert.ok(r.alertConds.find(a=>a.id==='301').bars.includes(goal));
 assert.ok(Array.from(r.labels).some(l=>l.barIndex===goal&&l.text.startsWith('LONG')));
 assert.equal(Array.from(r.labels).filter(l=>l.barIndex===goal&&l.text.startsWith('LONG')).length,1);
});

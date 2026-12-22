import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import test from 'node:test';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),cx=vm.createContext({performance,setTimeout});vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const item=cx.PINE_CATALOG.find(x=>x.id==='p_czf_liq_next'),H=3600000,rows=JSON.parse(fs.readFileSync(new URL('./rev-czf-btc-1h-december.json',import.meta.url),'utf8'));const bars=rows.map(([t,o,h,l,c,v])=>({t,o,h,l,c,v,closeTime:t+H,confirmed:true}));const key='1 Saat · Aşırı hacimli dönüş teyidi';
const run=(b,enabled=true,tf='60')=>{const r=cx.PusulaPine.run(item.code,b,{tf,sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs:{[key]:enabled,"1 Saat · Sığ ve gecikmiş dönüş teyidi":false}});assert.equal(r.err,null);return r;};
const signals=r=>Array.from(r.shapes.filter(s=>s.text==='LONG'||s.text==='SHORT'),s=>[s.i,s.text]);
const at=(day,hour)=>bars.findIndex(x=>x.t===Date.UTC(2026,10,day,hour-3));
test('November impulsive rejection captures the missed short and rejects two premature longs',()=>{
 const old=signals(run(bars,false)),now=signals(run(bars,true));for(const [day,hour,side,before,after] of [[23,19,'SHORT',false,true],[24,14,'LONG',true,false],[25,11,'LONG',true,false],[25,20,'LONG',true,true],[21,9,'LONG',true,true],[22,11,'LONG',true,true]]){const i=at(day,hour);assert.ok(i>0);assert.equal(old.some(s=>s[0]===i&&s[1]===side),before);assert.equal(now.some(s=>s[0]===i&&s[1]===side),after);}
 const prefix=bars.slice(0,at(25,11)+1);assert.deepEqual(signals(run(prefix,true)),now.filter(s=>s[0]<prefix.length));
 const result=run(bars,true);for(const name of ['Long','Short'])assert.deepEqual(Array.from(result.alertConds.find(x=>x.title===name).bars),now.filter(s=>s[1]===name.toUpperCase()).map(s=>s[0]));
});
test('other chart intervals unaffected by one-hour shock option',()=>{for(const size of [2,3]){const data=[];for(let i=0;i+size<=bars.length;i+=size){const a=bars.slice(i,i+size);data.push({t:a[0].t,o:a[0].o,h:Math.max(...a.map(x=>x.h)),l:Math.min(...a.map(x=>x.l)),c:a.at(-1).c,v:a.reduce((s,x)=>s+x.v,0),closeTime:a.at(-1).closeTime,confirmed:true});}assert.deepEqual(signals(run(data,true,String(size*60))),signals(run(data,false,String(size*60))));}});

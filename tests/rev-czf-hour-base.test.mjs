import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import test from 'node:test';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),cx=vm.createContext({performance,setTimeout});vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const item=cx.PINE_CATALOG.find(x=>x.id==='p_czf_liq_next'),H=3600000,rows=JSON.parse(fs.readFileSync(new URL('./rev-czf-btc-1h-september.json',import.meta.url),'utf8'));const bars=rows.map(([t,o,h,l,c,v])=>({t,o,h,l,c,v,closeTime:t+H,confirmed:true}));const K='1 Saat · Zayıf son teyit filtresi',J='1 Saat · Çift dip/tepe taban dönüşü';
const run=(b,late=true,base=true,tf='60')=>{const r=cx.PusulaPine.run(item.code,b,{tf,sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs:{[K]:late,[J]:base}});assert.equal(r.err,null);return r;};
const sig=r=>Array.from(r.shapes.filter(s=>s.text==='LONG'||s.text==='SHORT'),s=>[s.i,s.text]);
const at=(d,h)=>bars.findIndex(x=>x.t===Date.UTC(2026,8,d,h-3));
test('September weak last-bar reversal removed independently of base confirmation; retest captures delayed recovery once',()=>{
const old=sig(run(bars,false,false)),late=sig(run(bars,true,false)),base=sig(run(bars,false,true)),now=sig(run(bars,true,true)),early=at(7,15),turn=at(18,5);const has=(s,i,d)=>s.some(x=>x[0]===i&&x[1]===d);
assert.ok(has(old,early,'LONG'));assert.ok(!has(late,early,'LONG'));assert.ok(has(base,early,'LONG'));assert.ok(!has(now,early,'LONG'));assert.ok(!has(old,turn,'LONG'));assert.ok(!has(late,turn,'LONG'));assert.ok(has(base,turn,'LONG'));assert.ok(has(now,turn,'LONG'));
for(const [d,h,side] of [[7,6,'SHORT'],[9,12,'SHORT'],[11,15,'LONG'],[13,17,'LONG'],[14,5,'LONG'],[15,4,'SHORT']])assert.ok(has(now,at(d,h),side));
assert.deepEqual(now.filter(x=>x[0]>=at(15,21)&&x[0]<=at(19,5)&&x[1]==='LONG'),[[turn,'LONG']]);
const prefix=bars.slice(0,turn+1);assert.deepEqual(sig(run(prefix,true,true)),now.filter(x=>x[0]<prefix.length));const result=run(bars,true,true);for(const name of ['Long','Short'])assert.deepEqual(Array.from(result.alertConds.find(x=>x.title===name).bars),now.filter(s=>s[1]===name.toUpperCase()).map(s=>s[0]));
});
test('September filters are isolated from other timeframe calculations',()=>{for(const size of [2,3]){const data=[];for(let i=0;i+size<=bars.length;i+=size){const a=bars.slice(i,i+size);data.push({t:a[0].t,o:a[0].o,h:Math.max(...a.map(x=>x.h)),l:Math.min(...a.map(x=>x.l)),c:a.at(-1).c,v:a.reduce((x,y)=>x+y.v,0),closeTime:a.at(-1).closeTime,confirmed:true});}assert.deepEqual(sig(run(data,true,true,String(size*60))),sig(run(data,false,false,String(size*60))));}});

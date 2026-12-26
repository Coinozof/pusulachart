// Archived historical research regression fixture; not the live REV-CZF logic.
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import test from 'node:test';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),cx=vm.createContext({performance,setTimeout});vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const item={code:fs.readFileSync(new URL('./fixtures/rev-czf-retired-202612231955.pine',import.meta.url),'utf8')},H=3600000;
const keys=['1 Saat · Seçici ikinci dönüş onayı','1 Saat · Anlamlı dönüş yapısı','1 Saat · Tamamlanmış dip/tepe teyidi','1 Saat · Hareket gücü teyidi (seçici)','1 Saat · Bozulan dönüşü yeniden izle'];
const read=f=>JSON.parse(fs.readFileSync(new URL(f,import.meta.url),'utf8')).map(([t,o,h,l,c,v])=>({t,o,h,l,c,v,closeTime:t+H,confirmed:true}));
const bars=read('./rev-czf-btc-1h-aug-dec.json'),old=read('./rev-czf-btc-1h-2025-aug-oct.json');
const run=(b,inputs={},tf='60')=>{const r=cx.PusulaPine.run(item.code,b,{tf,sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs:{"RBB ana dönüş kuralı (34/8)":false,...inputs}});assert.equal(r.err,null);return r;};
const sig=r=>Array.from(r.shapes.filter(x=>x.text==='LONG'||x.text==='SHORT'),s=>[s.i,s.text]);
const at=(b,y,m,d,h)=>b.findIndex(x=>x.t===Date.UTC(y,m-1,d,h-3)),has=(s,i,d)=>s.some(x=>x[0]===i&&x[1]===d);
const opts=n=>Object.fromEntries(keys.map((k,j)=>[k,j<n]));
test('synthesis defaults activate all five validated layers; alternatives remain independently selectable',()=>{
 const r=run(bars),full=sig(r),explicit=sig(run(bars,{...opts(5),'Hareket gücü (ATR)':2}));assert.deepEqual(full,explicit);
 const modes=Array.from({length:6},(_,i)=>sig(run(bars,opts(i))));assert.deepEqual(modes.map(x=>x.length),[79,78,77,77,68,68]);assert.deepEqual(full,modes[5]);
 const moderate=sig(run(bars,{'Hareket gücü (ATR)':1.75}));assert.equal(moderate.length,76);assert.deepEqual(moderate,sig(run(bars,{'Hareket gücü (ATR)':1.75,[keys[4]]:false})));
 assert.ok(has(modes[1],at(bars,2026,9,30,15),'LONG'));assert.ok(!has(modes[2],at(bars,2026,9,30,15),'LONG'));
 for(const [m,d,h,side] of [[9,11,15,'LONG'],[9,13,17,'LONG'],[9,14,5,'LONG'],[9,18,5,'LONG'],[10,15,17,'LONG'],[11,4,7,'LONG'],[11,19,2,'LONG'],[11,21,9,'LONG'],[11,22,11,'LONG'],[11,23,19,'SHORT'],[11,25,20,'LONG'],[12,5,20,'LONG'],[12,7,18,'LONG'],[12,11,18,'LONG']]){const i=at(bars,2026,m,d,h);assert.ok(full.some(x=>x[0]>=i&&x[0]<=i+3&&x[1]===side),JSON.stringify([m,d,h,side]));}
 assert.ok(has(full,at(bars,2026,9,18,5),'LONG'),'separate base reversal retained at original timestamp');
 for(const name of ['Long','Short'])assert.deepEqual(Array.from(r.alertConds.find(x=>x.title===name).bars),full.filter(x=>x[1]===name.toUpperCase()).map(x=>x[0]));
 const prefix=bars.slice(0,at(bars,2026,11,22,11)+1);assert.deepEqual(sig(run(prefix)),full.filter(x=>x[0]<prefix.length));
});
test('rearm finds the later confirmed September shorts and suppresses the same-pivot repeat',()=>{
 const strict=sig(run(old,{[keys[4]]:false})),now=sig(run(old));for(const [day,h] of [[8,7],[17,13]]){const i=at(old,2025,9,day,h);assert.ok(!has(strict,i,'SHORT'));assert.ok(has(now,i,'SHORT'));}const dup=at(old,2025,9,17,15);assert.ok(has(strict,dup,'SHORT'));assert.ok(!has(now,dup,'SHORT'));
 for(const n of [2,3]){const data=[];for(let i=0;i+n<=old.length;i+=n){const a=old.slice(i,i+n);data.push({t:a[0].t,o:a[0].o,h:Math.max(...a.map(x=>x.h)),l:Math.min(...a.map(x=>x.l)),c:a.at(-1).c,v:a.reduce((x,y)=>x+y.v,0),closeTime:a.at(-1).closeTime,confirmed:true});}assert.deepEqual(sig(run(data,opts(5),String(n*60))),sig(run(data,opts(0),String(n*60))));}
});

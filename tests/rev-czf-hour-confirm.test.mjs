// Archived historical research regression fixture; not the live REV-CZF logic.
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import test from 'node:test';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),cx=vm.createContext({performance,setTimeout});vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const item={code:fs.readFileSync(new URL('./fixtures/rev-czf-retired-202612231955.pine',import.meta.url),'utf8')},H=3600000,rows=JSON.parse(fs.readFileSync(new URL('./rev-czf-btc-1h-december.json',import.meta.url),'utf8'));const bars=rows.map(([t,o,h,l,c,v])=>({t,o,h,l,c,v,closeTime:t+H,confirmed:true}));const key='1 Saat · Güçlü karşı trend teyidi';
const run=(b,enabled=true,tf='60',confirmed=true)=>{const r=cx.PusulaPine.run(item.code,b,{tf,sym:'BTCUSDT.P',compatV6:true,lastConfirmed:confirmed,inputs:{"RBB ana dönüş kuralı (34/8)":false,"1 Saat · Seçici ikinci dönüş onayı":false,"1 Saat · Anlamlı dönüş yapısı":false,"1 Saat · Tamamlanmış dip/tepe teyidi":false,"1 Saat · Hareket gücü teyidi (seçici)":false,"1 Saat · Bozulan dönüşü yeniden izle":false,[key]:enabled,"1 Saat · İki yıllık güçlü dönüş teyidi":false,"1 Saat · İki yıllık zayıf dönüş filtresi":false,"1 Saat · Karşı trend zayıf yapı filtresi":false,"1 Saat · Sert iki mum dönüşü":false,"1 Saat · Sıkışma sonrası kırılım (deneysel)":false,"1 Saat · Zayıf son teyit filtresi":false,"1 Saat · Çift dip/tepe taban dönüşü":false,"1 Saat · Sığ ve gecikmiş dönüş teyidi":false}});assert.equal(r.err,null);return r;};
const signals=r=>Array.from(r.shapes.filter(s=>s.text==='LONG'||s.text==='SHORT'),s=>[s.i,s.text]);
test('one-hour December weak counter-trend longs filtered; original remains selectable',()=>{
 const a=bars.findIndex(x=>x.t===Date.UTC(2026,11,2,4)),b=bars.findIndex(x=>x.t===Date.UTC(2026,11,3,1));
 const off=signals(run(bars,false)),on=signals(run(bars,true));for(const i of [a,b]){assert.ok(off.some(s=>s[0]===i&&s[1]==='LONG'));assert.ok(!on.some(s=>s[0]===i&&s[1]==='LONG'));}
 assert.ok(on.every(s=>off.some(x=>x[0]===s[0]&&x[1]===s[1])));const prefix=bars.slice(0,b+1);assert.deepEqual(signals(run(prefix,true)),on.filter(s=>s[0]<prefix.length));
 const result=run(bars,true);for(const name of ['Long','Short'])assert.deepEqual(Array.from(result.alertConds.find(x=>x.title===name).bars),on.filter(s=>s[1]===name.toUpperCase()).map(s=>s[0]));
});
test('two-hour and three-hour charts are unchanged by the one-hour-only filter',()=>{
 for(const size of [2,3]){const data=[];for(let i=0;i+size<=bars.length;i+=size){const a=bars.slice(i,i+size);data.push({t:a[0].t,o:a[0].o,h:Math.max(...a.map(x=>x.h)),l:Math.min(...a.map(x=>x.l)),c:a.at(-1).c,v:a.reduce((s,x)=>s+x.v,0),closeTime:a.at(-1).closeTime,confirmed:true});}assert.deepEqual(signals(run(data,true,String(size*60))),signals(run(data,false,String(size*60))));}
});

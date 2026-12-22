import fs from 'node:fs';import vm from 'node:vm';import test from 'node:test';import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),cx=vm.createContext({performance,setTimeout});
vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const src=cx.PINE_CATALOG.find(x=>x.id==='p_czf_liq').code;
const D=86400000,W=7*D,start=Date.UTC(2026,11,21),opt={'Haftalık MTF Takip Çizgisi':true};
const mk=(a,ms,t=start)=>a.map(([o,h,l,c],i)=>({o,h,l,c,v:100,t:t+i*ms,closeTime:t+(i+1)*ms,confirmed:true}));
const hist=mk([[125,130,110,115],[115,120,100,105],[105,999,1,500]],W,start-2*W);
const rows=[[105,106,99,100],[101,121,100,118],[118,123,117,119],[104,111,98,110],[110,115,109,114]];
const run=(b,tf,w=hist,input=opt,lastConfirmed=true)=>{
 const r=cx.PusulaPine.run(src,b,{tf,sym:'BTCUSDT.P',lastConfirmed,compatV6:true,inputs:input,ext:(sym,key)=>key==='W'?w:[]});assert.equal(r.err,null);return r;
};
const get=(r,t)=>Array.from(r.plots.find(p=>p.title===t).v);
const top='Haftalık MTF · Önceki Tepe',bottom='Haftalık MTF · Önceki Dip';
test('weekly tracking reads only the previous closed week on 30m, 1h, 2h, 4h, daily and weekly',()=>{
 for(const min of [30,60,120,240,1440]){
  const b=mk(rows,min*60000);let p=run(b,min===1440?'D':String(min));
  assert.deepEqual(get(p,top),rows.map(()=>120));assert.ok(get(p,bottom).every(Number.isNaN));
  assert.equal(get(run(b,min===1440?'D':String(min),hist,opt,false),top).at(-1),120);
 }
 const direct=run(hist,'W');assert.equal(get(direct,top).at(-1),120);
});
test('weekly rise mirrors the prior low and missing weekly data emits nothing',()=>{
 const b=mk(rows,1800000), refl=hist.map(x=>({...x,o:300-x.o,h:300-x.l,l:300-x.h,c:300-x.c}));
 assert.deepEqual(get(run(b,'30',refl),bottom),rows.map(()=>180));
 assert.ok(get(run(b,'30',[]),top).every(Number.isNaN));
});
test('weekly visual toggle never changes any existing alert or the daily tracking line',()=>{
 const b=mk(rows,1800000), off=run(b,'30',hist,{'Günlük MTF Çizgi ve Blok Dönüşü':true}), on=run(b,'30',hist,{...opt,'Günlük MTF Çizgi ve Blok Dönüşü':true});
 assert.ok(get(off,top).every(Number.isNaN));
 assert.deepEqual(get(off,'Günlük MTF · Önceki Tepe'),get(on,'Günlük MTF · Önceki Tepe'));
 assert.deepEqual(Array.from(off.alertConds,x=>[x.id,x.title,Array.from(x.bars)]),Array.from(on.alertConds,x=>[x.id,x.title,Array.from(x.bars)]));
 assert.deepEqual(Array.from(off.shapes,x=>[x.i,x.text]),Array.from(on.shapes,x=>[x.i,x.text]));
});

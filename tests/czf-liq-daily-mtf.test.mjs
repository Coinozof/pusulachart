import fs from 'node:fs';import vm from 'node:vm';import test from 'node:test';import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),cx=vm.createContext({performance,setTimeout});
vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const src=cx.PINE_CATALOG.find(x=>x.id==='p_czf_liq').code;
const D=86400000, start=Date.UTC(2026,11,19), opt={'Günlük MTF Çizgi ve Blok Dönüşü':true};
function chart(a,step,t=start){return a.map(([o,h,l,c],i)=>({o,h,l,c,v:100,t:t+i*step,closeTime:t+(i+1)*step,confirmed:true}));}
const day=chart([[125,130,110,115],[115,120,100,105],[105,999,1,500]],D,start-2*D);
const data=[[105,106,99,100],[101,121,100,118],[118,123,117,119],[104,111,98,110],[110,115,109,114]];
const signal=r=>Array.from(r.shapes,x=>[x.i,x.text]).filter(x=>/ G$/.test(x[1]));
function run(a=data,mins=30,d=day,lastConfirmed=true,input=opt){
 const b=chart(a,mins*60000), r=cx.PusulaPine.run(src,b,{tf:String(mins),sym:'BTCUSDT.P',lastConfirmed,compatV6:true,inputs:input,ext:(sym,tf)=>tf==='D'?d:[]});
 assert.equal(r.err,null);return r;
}
test('the prior complete daily high is the same on 30m, 1h, 2h, 4h and ignores the current day',()=>{
 for(const min of [30,60,120,240]){
   const x=run(data,min);const p=x.plots.find(p=>p.title==='Günlük MTF · Önceki Tepe');
   assert.deepEqual(Array.from(p.v),data.map(()=>120));
 }
});
test('daily breach arms without signal, later directional close outside the touched block confirms on 30m/1h',()=>{
 for(const min of [30,60]){
   assert.deepEqual(signal(run(data.slice(0,2),min)),[]);
   assert.deepEqual(signal(run(data.slice(0,3),min)),[]);
   assert.deepEqual(signal(run(data.slice(0,4),min,day,false)),[]);
   assert.deepEqual(signal(run(data.slice(0,4),min)),[[3,'LONG G']]);
   assert.deepEqual(signal(run(data,min)),[[3,'LONG G']]);
   assert.deepEqual(signal(run(data,min,[])),[]);
   const mirror=a=>a.map(([o,h,l,c])=>[300-o,300-l,300-h,300-c]);
   const mirrorDay=day.map(b=>({...b,o:300-b.o,h:300-b.l,l:300-b.h,c:300-b.c}));
   assert.deepEqual(signal(run(mirror(data),min,mirrorDay)),[[3,'SHORT G']]);
 }
 assert.deepEqual(signal(run(data,120)),[]);
 assert.deepEqual(signal(run(data,240)),[]);
});
test('a closing loss of the block invalidates the candidate; an unconfirmed daily feature stays off when disabled',()=>{
 const broken=data.map((x,i)=>i===2?[103,109,96,98]:x);
 assert.deepEqual(signal(run(broken)),[]);
 assert.deepEqual(signal(run(data,30,day,true,{})),[]);
});
test('the daily block confirmation also feeds the combined single-label direction',()=>{
 const p=run(data,30,day,true,{...opt,'Dönüş Etiketinde Yıldızlar':true,'Teyitleri Dönüş Bölgesinden Topla':true});
 assert.deepEqual(Array.from(p.labels).filter(l=>/^LONG/.test(l.text)).map(l=>[l.barIndex,l.text]),[[3,'LONG|★']]);
 assert.equal(p.plots.find(x=>x.title==='Birleşik dönüş yönü').v[3],1);
});

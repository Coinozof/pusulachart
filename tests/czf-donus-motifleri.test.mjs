import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cx=vm.createContext({performance,setTimeout});vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const item=cx.PINE_CATALOG.find(x=>x.id==='p_czf_donus_motifleri');
const raw=JSON.parse(fs.readFileSync(new URL('./czf-btc-30m-dec20.json',import.meta.url)));
const bars=raw.bars.map(([o,h,l,c,v],i)=>({t:raw.start+i*raw.step,closeTime:raw.start+(i+1)*raw.step,o,h,l,c,v,confirmed:true}));
const run=(data=bars,motif='Tümü',lastConfirmed=true,tf='30')=>cx.PusulaPine.run(item.code,data,{tf,compatV6:true,lastConfirmed,inputs:{'Motif':motif}});
const sig=o=>Array.from(o.shapes,x=>[x.i,x.title]);
const synthetic=rows=>rows.map(([o,h,l,c,v],i)=>({t:raw.start+i*raw.step,closeTime:raw.start+(i+1)*raw.step,o,h,l,c,v,confirmed:true}));
const neutral=()=>Array.from({length:40},()=>[109,111,107,109,10]);
const dip=synthetic([...neutral(),[108,110,105,106,10],[106,108,103,104,10],[104,107,100,103,10],[103,107,103,106,10],[106,109,105,108,10],[108,111,107,110,10],[110,111.5,108,109,10],[109,110,105,106,10],[106,108,102,104,10],[104,107,100.3,103,10],[103,108,102,107,10],[107,110,106,109,10],[109,113,108,112,10],[112,114,111,113,10]]);
const rejection=synthetic([...neutral(),[108,111,100,110,10],[110,113,108,112,10]]);
const entry=o=>Array.from(o.shapes,x=>x).filter(x=>x.text.startsWith('LONG ')||x.text.startsWith('SHORT ')).filter(x=>!x.text.endsWith('ÇIKIŞ'));
test('reversal motifs are separate from live CZF Dönüş, independently select and have risk levels',()=>{
 assert.ok(item.visualOnly);assert.ok(cx.PINE_CATALOG.find(x=>x.id==='p_czf_donus'));
 for(const [data,mode,tag] of [[bars,'Süpürme','S'],[dip,'Çift tepe / dip','Ç'],[rejection,'Sert ret','R']]){
   const out=run(data,mode);assert.equal(out.err,null);
   const e=entry(out);assert.ok(e.length,mode);
   const stops=out.plots.find(p=>p.title==='İlk stop').v;
   for(const x of e){
     assert.ok(x.text.endsWith(tag),mode);
     assert.ok(Number.isFinite(stops[x.i]));
     assert.ok(x.text.startsWith('LONG')?stops[x.i]<data[x.i].c:stops[x.i]>data[x.i].c);
   }
 }
});
test('no phantom labels on an unfinished bar or past the 30m and 1h scope',()=>{
 const out=run();assert.equal(out.err,null);const e=entry(out);assert.ok(e.length>0);
 const i=e[0].i;
 const prefix=bars.slice(0,i+1).map((x,j)=>j===i?{...x,confirmed:false}:x);
 assert.ok(!entry(run(prefix,'Tümü',false)).some(x=>x.i===i));
 for(const n of [55,80,137,200,...e.map(x=>x.i+1)]){
   assert.deepEqual(sig(run(bars.slice(0,n))),sig(out).filter(([i])=>i<n));
 }
 assert.deepEqual(sig(run(bars,'Tümü',true,'240')),[]);
});

test('confirmed double bottom has no early label and mirrors into double top',()=>{
 assert.deepEqual(sig(run(dip,'Çift tepe / dip')),[[52,'Long · Çift dip']]);
 assert.deepEqual(sig(run(dip.slice(0,52),'Çift tepe / dip')),[]);
 const mirrored=dip.map(b=>({...b,o:220-b.o,h:220-b.l,l:220-b.h,c:220-b.c}));
 assert.deepEqual(sig(run(mirrored,'Çift tepe / dip')),[[52,'Short · Çift tepe']]);
});

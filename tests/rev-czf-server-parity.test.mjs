import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import {revCzfSignals,REV_VERSION} from '../cloudflare/rev-czf-generated.mjs';
import {findIndicatorStudy} from '../cloudflare/indicator-library.mjs';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const context=vm.createContext({performance,setTimeout});
vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],context);
const src=context.PINE_CATALOG.find(x=>x.id==='p_czf_liq_next').code;
function compare(bars,tf,inputs){
 const browser=context.PusulaPine.run(src,bars,{inputs,tf,sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true});
 assert.equal(browser.err,null);
 const wanted=new Array(bars.length).fill(0);
 for(const a of browser.alertConds)for(const i of a.bars)wanted[i]|=a.title==='Long'?1:a.title==='Short'?2:0;
 const got=revCzfSignals(bars.map(b=>({openTime:b.t,closeTime:b.closeTime,open:b.o,high:b.h,low:b.l,close:b.c,volume:b.v})),inputs,tf,'BTCUSDT.P');
 assert.deepEqual(got,wanted);
 return got;
}
test('compiled server REV matches live chart on real 30m fixture both pivot settings and 1h variants',()=>{
 const x=JSON.parse(fs.readFileSync(new URL('./czf-btc-30m-dec20.json',import.meta.url)));
 const bars=x.bars.map(([o,h,l,c,v],i)=>({t:x.start+i*x.step,closeTime:x.start+(i+1)*x.step,o,h,l,c,v,confirmed:true}));
 for(const pivot of [3,6,10])for(const tf of ['30','60']){
  const result=compare(bars,tf,{'RBB pivot sağ/sol mum':pivot});assert.ok(result.some(Boolean));
 }
});
test('server accepts only fixed built-in version and valid settings, correct signal mask',()=>{
 const study=findIndicatorStudy({id:'rev-czf',version:REV_VERSION});
 assert.ok(study);assert.equal(findIndicatorStudy({id:'rev-czf',version:1}),undefined);assert.equal(findIndicatorStudy({id:'rev-czf',version:202612231955}),study);assert.equal(findIndicatorStudy({id:'rev-czf',version:202612231635}),study,'existing alarm versions use repaired flip logic');
 assert.equal(study.normalize({study:{input:{direction:'either',settings:{'RBB pivot sağ/sol mum':31}}}}),null);
 const n=study.normalize({study:{input:{direction:'either',settings:{'RBB pivot sağ/sol mum':6,custom:'evil'}}}});
 assert.deepEqual(n.study.input.settings,{'RBB pivot sağ/sol mum':6});
 for(const [mask,direction,name] of [[1,'buy','LONG'],[2,'sell','SHORT'],[2,'either','SHORT'],[1,'either','LONG']]){
  const r={study:{input:{direction}}};assert.ok(study.matches(r,0,mask));assert.equal(study.fields(mask,r).signal,name);
 }
 assert.equal(study.matches({study:{input:{direction:'buy'}}},0,2),false);
});
test('rolling 1000 closed USD-M bars agree with full 1h chart at sampled recent boundaries',()=>{
  const rows=JSON.parse(fs.readFileSync(new URL('./rev-czf-btc-1h-aug-dec.json',import.meta.url),'utf8'));
  const candles=rows.map(([openTime,open,high,low,close,volume])=>({openTime,closeTime:openTime+3600000,open,high,low,close,volume}));
  const full=revCzfSignals(candles,{},'60','BTCUSDT.P');
  const sample=[1000,1300,1700,2100,2600,candles.length];
  for(const end of sample)assert.equal(revCzfSignals(candles.slice(end-1000,end),{},'60','BTCUSDT.P').at(-1),full[end-1]);
});

test('RBB confirmations and flips color only their own labels, with identical alarm IDs and bars',()=>{
 const x=JSON.parse(fs.readFileSync(new URL('./czf-btc-30m-dec20.json',import.meta.url)));
 const bars=x.bars.map(([o,h,l,c,v],i)=>({t:x.start+i*x.step,closeTime:x.start+(i+1)*x.step,o,h,l,c,v,confirmed:true}));
 const before=src.replace('rbbOutputLong ? #2563EB : longColor','longColor').replace('rbbOutputShort ? #EA580C : shortColor','shortColor');
 const counts={LONG:0,SHORT:0,normal:0};
 for(const tf of ['30','60']){
  const opts={inputs:{'REV · sonraki tek mum renk teyidi':false,'İzleme kırılımında ara kâr %':50,'RBB pivot sağ/sol mum':6,'Gizli ARSI uyumsuzluğu · LONG/SHORT':false},tf,sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true};
  const previous=context.PusulaPine.run(before,bars,opts);
  const actual=context.PusulaPine.run(src+'\nplot(rbbOutputLong?1:0,title="RBBL")\nplot(rbbOutputShort?1:0,title="RBBS")',bars,opts);
  assert.equal(actual.err,null);assert.equal(previous.err,null);
  assert.deepEqual(actual.alertConds,previous.alertConds);
  assert.deepEqual(Array.from(actual.alertConds,a=>a.title),['Long','Short']);
  const markers=r=>r.shapes.filter(s=>['LONG','SHORT'].includes(s.text));
  const old=markers(previous),now=markers(actual);assert.equal(now.length,old.length);
  for(let i=0;i<now.length;i++){
   const a=now[i],b=old[i],rbb=actual.plots.find(p=>p.title===(a.text==='LONG'?'RBBL':'RBBS')).v[a.barIndex]===1;
   assert.deepEqual({...a,color:b.color},{...b});
   if(rbb){assert.equal(a.color.toUpperCase(),a.text==='LONG'?'#2563EB':'#EA580C');counts[a.text]++;}
   else{assert.equal(a.color,b.color);counts.normal++;}
  }
 }
 assert.ok(counts.LONG>0&&counts.SHORT>0&&counts.normal===0,JSON.stringify(counts));
 let signature=2166136261;for(let i=0;i<src.length;i++)signature=Math.imul(signature^src.charCodeAt(i),16777619);
 assert.ok(html.includes(`(signature>>>0)!==${signature>>>0}`));
});

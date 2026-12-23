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
 assert.ok(study);assert.equal(findIndicatorStudy({id:'rev-czf',version:1}),undefined);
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

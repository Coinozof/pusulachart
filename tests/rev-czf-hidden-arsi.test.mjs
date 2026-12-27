import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {revCzfSignals as compiledRevCzfSignals} from '../cloudflare/rev-czf-generated.mjs';
const revCzfSignals=(candles,inputs,tf,symbol)=>compiledRevCzfSignals(candles,{'REV · sonraki tek mum renk teyidi':false,'İzleme kırılımında ara kâr %':50,...inputs},tf,symbol);
// Explicit original execution mode; core RBB/NU/GU behavior remains independently tested.
const legacyRun=(code,bars,opts={})=>cx.PusulaPine.run(code,bars,{...opts,inputs:{'REV · sonraki tek mum renk teyidi':false,'İzleme kırılımında ara kâr %':50,...opts.inputs}});
const cx=vm.createContext({performance,setTimeout});vm.runInContext(fs.readFileSync(new URL('../index.html',import.meta.url),'utf8').match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const src=cx.PINE_CATALOG.find(x=>x.id==='p_czf_liq_next').code,raw=JSON.parse(fs.readFileSync(new URL('rev-czf-btc-usdm-daily-20261225.json',import.meta.url),'utf8'));
const all=raw.map(([t,o,h,l,c,v])=>({t,closeTime:t+86400000,o,h,l,c,v,confirmed:true})),at=(m,d)=>all.findIndex(x=>x.t===Date.UTC(2026,m-1,d));
const input='Gizli ARSI uyumsuzluğu · LONG/SHORT';
const run=(bars,inputs={},lastConfirmed=true)=>{const r=legacyRun(src+'\nplot(revHiddenLong?1:0,title="Hidden long")\nplot(revHiddenShort?1:0,title="Hidden short")',bars,{tf:'D',sym:'BTCUSDT.P',compatV6:true,lastConfirmed,inputs:{"NU/GU · iki mum kırılımıyla üç mum teyit":false,...inputs}});assert.equal(r.err,null);return r;};
const has=(r,i,side)=>r.shapes.some(x=>x.i===i&&x.text===side);
test('real BTC: hidden divergence makes a causal Aug 18 reversal, mirrored; off returns Aug 19',()=>{
 for(const mirror of [false,true]){
 const bars=mirror?all.map(x=>({...x,o:200000-x.o,h:200000-x.l,l:200000-x.h,c:200000-x.c})):all;
 const side=mirror?'SHORT':'LONG',i=at(8,18),r=run(bars),v=r.plots.find(p=>p.title==='Hidden '+(mirror?'short':'long')).v;
 assert.equal(v[i],1);assert.equal(v[i-1],0);assert.ok(has(r,i,side));assert.ok(has(r,i,'GU'));assert.ok(!has(r,i,'NU'));assert.ok(!has(r,at(8,28),mirror?'LONG':'SHORT'));assert.ok(!r.shapes.some(s=>s.text==='98'));assert.ok(!has(r,at(8,19),side));
 assert.ok(has(run(bars.slice(0,i+1)),i,side));assert.ok(!has(run(bars.slice(0,i+1).map((x,j)=>({...x,confirmed:j!==i})),{},false),i,side));
 const off=run(bars,{[input]:false});assert.ok(!has(off,i,side));assert.ok(has(off,at(8,19),side));
 const masks=revCzfSignals(bars.map(x=>({openTime:x.t,closeTime:x.closeTime,open:x.o,high:x.h,low:x.l,close:x.c,volume:x.v})),{"NU/GU · iki mum kırılımıyla üç mum teyit":false},'D','BTCUSDT.P');
 for(let z=0;z<bars.length;z++)assert.equal(masks[z],(has(r,z,'LONG')?1:0)|(has(r,z,'SHORT')?2:0));
 }
});

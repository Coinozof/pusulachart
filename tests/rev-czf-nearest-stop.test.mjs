import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {revCzfSignals as compiledRevCzfSignals} from '../cloudflare/rev-czf-generated.mjs';
const revCzfSignals=(candles,inputs,tf,symbol)=>compiledRevCzfSignals(candles,{'REV · sonraki tek mum renk teyidi':false,'İzleme kırılımında ara kâr %':50,...inputs},tf,symbol);
// Original execution mode exercises the retained raw-signal contract.
const legacyRun=(code,bars,opts={})=>cx.PusulaPine.run(code,bars,{...opts,inputs:{'REV · sonraki tek mum renk teyidi':false,'İzleme kırılımında ara kâr %':50,...opts.inputs}});
const cx=vm.createContext({performance,setTimeout});
vm.runInContext(fs.readFileSync(new URL('../index.html',import.meta.url),'utf8').match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const src=cx.PINE_CATALOG.find(x=>x.id==='p_czf_liq_next').code;
const raw=JSON.parse(fs.readFileSync(new URL('rev-czf-btc-usdm-daily-20261225.json',import.meta.url),'utf8'));
const bars=raw.map(([t,o,h,l,c,v])=>({t,closeTime:t+86400000,o,h,l,c,v,confirmed:true}));
const at=(y,m,d)=>bars.findIndex(x=>x.t===Date.UTC(y,m-1,d));
const run=(data)=>{const r=legacyRun(src+'\nplot(revMacdRefHigh,title="ref high")\nplot(revFlipLevel,title="flip level")',data,{tf:'D',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs:{"NU/GU · iki mum kırılımıyla üç mum teyit":false}});assert.equal(r.err,null);return r;};
const has=(r,i,side)=>r.shapes.some(x=>x.i===i&&x.text===side);
test('latest confirmed pivot is used; coincident stop and reversal never reset the reversal boundary a second time',()=>{
 for(const mirror of [false,true]){
 const data=mirror?bars.map(x=>({...x,o:200000-x.o,h:200000-x.l,l:200000-x.h,c:200000-x.c})):bars;
 const r=run(data),short=mirror?'LONG':'SHORT',long=mirror?'SHORT':'LONG',i=at(2025,10,10),j=at(2025,10,11);
 assert.ok(!has(r,at(2025,7,12),short));assert.ok(!has(r,at(2025,7,13),long));assert.ok(!has(r,at(2025,7,15),short));
 assert.ok(has(r,at(2025,8,15),short));
 assert.ok(has(r,i,short));assert.ok(has(r,i,'STOP'));assert.ok(!has(r,j,long));assert.ok(has(r,at(2025,10,23),long));
 assert.equal(r.plots.find(p=>p.title==='flip level').v[i],mirror?200000-126208.5:126208.5);
 assert.ok(has(run(data.slice(0,i+1)),i,short));assert.ok(!has(run(data.slice(0,j+1)),j,long));
 const masks=revCzfSignals(data.map(x=>({openTime:x.t,closeTime:x.closeTime,open:x.o,high:x.h,low:x.l,close:x.c,volume:x.v})),{"NU/GU · iki mum kırılımıyla üç mum teyit":false},'D','BTCUSDT.P');
 for(let z=0;z<data.length;z++)assert.equal(masks[z],(has(r,z,'LONG')?1:0)|(has(r,z,'SHORT')?2:0));
 }
});

import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url), matrix=require('../czf-rule-matrix.js');
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),c=vm.createContext({performance,setTimeout});
vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],c);
const old=c.PINE_CATALOG.find(x=>x.id==='p_czf_liq'),next=c.PINE_CATALOG.find(x=>x.id==='p_czf_liq_next');
test('new independent reversal indicator and historical adapter coexist with the prior source',()=>{
 assert.ok(old&&next);assert.notEqual(old.code,next.code);assert.ok(old.code.includes('2 Saat · Hacimli Dip/Tepe Dönüşü'));assert.equal(matrix.adapter(next),next.id);assert.equal(matrix.kind(next.id),'liq');
});
test('BTC August: closed-candle new long, no false short, no future leakage, alarm parity',()=>{
 const raw=JSON.parse(fs.readFileSync(new URL('./czf-liq-btc-hourly-august.json',import.meta.url),'utf8'));
 const b=[];for(let i=0;i+1<raw.length;i+=2){const [t,o,h,l,c,v]=raw[i],x=raw[i+1];b.push({t,o,h:Math.max(h,x[2]),l:Math.min(l,x[3]),c:x[4],v:v+x[5],closeTime:t+7200000,confirmed:true});}
 const run=(x,confirmed=true)=>c.PusulaPine.run(fs.readFileSync(new URL('./fixtures/rev-czf-retired-202612231955.pine',import.meta.url),'utf8'),x,{tf:'120',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:confirmed});
 const r=run(b);assert.equal(r.err,null);const seq=matrix.classify(r,next.id,b);const hits=r.shapes.filter(x=>x.text==='LONG'||x.text==='SHORT').map(s=>s.i+':'+s.text);
 const k=b.findIndex(x=>x.t===Date.UTC(2026,7,17,2)),j=b.findIndex(x=>x.t===Date.UTC(2026,7,18,0));
 assert.ok(k>=0&&j>=0);assert.ok(seq[k].buy);assert.equal(seq[j].sell,false);assert.ok(!run(b.slice(0,k+1),false).shapes.some(s=>s.i===k&&s.text==='LONG'));
 const oldRun=run(b.slice(0,j+1));assert.equal(oldRun.err,null);assert.deepEqual(Array.from(oldRun.shapes.filter(x=>x.text==='LONG'||x.text==='SHORT').map(s=>s.i+':'+s.text)),Array.from(hits.filter(x=>Number(x.split(':')[0])<=j)));
});

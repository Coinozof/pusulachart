import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {revCzfSignals as compiledRevCzfSignals} from '../cloudflare/rev-czf-generated.mjs';
const revCzfSignals=(candles,inputs,tf,symbol)=>compiledRevCzfSignals(candles,{'REV · sonraki tek mum renk teyidi':false,'İzleme kırılımında ara kâr %':50,...inputs},tf,symbol);
// Explicit original execution mode; core RBB/NU/GU behavior remains independently tested.
const legacyRun=(code,bars,opts={})=>cx.PusulaPine.run(code,bars,{...opts,inputs:{'REV · sonraki tek mum renk teyidi':false,'İzleme kırılımında ara kâr %':50,...opts.inputs}});
const cx=vm.createContext({performance,setTimeout});
vm.runInContext(fs.readFileSync(new URL('../index.html',import.meta.url),'utf8').match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const src=cx.PINE_CATALOG.find(x=>x.id==='p_czf_liq_next').code;
const input='NU/GU · iki mum kırılımıyla üç mum teyit';
const bars=JSON.parse(fs.readFileSync(new URL('rev-czf-btc-usdm-daily-20261225.json',import.meta.url),'utf8')).map(([t,o,h,l,c,v])=>({t,closeTime:t+86400000,o,h,l,c,v,confirmed:true}));
const at=(m,d)=>bars.findIndex(b=>b.t===Date.UTC(2026,m-1,d));
const run=(data,inputs={},lastConfirmed=true)=>{const r=legacyRun(src,data,{tf:'D',sym:'BTCUSDT.P',compatV6:true,lastConfirmed,inputs});assert.equal(r.err,null);return r;};
const has=(r,i,text)=>r.shapes.some(s=>s.i===i&&s.text===text);
test('price confirmation defaults on; candidate is silent, next closed candle triggers, same-candle GU remains; mirrored server parity',()=>{
 for(const mirror of [false,true]){
 const data=mirror?bars.map(b=>({...b,o:200000-b.o,h:200000-b.l,l:200000-b.h,c:200000-b.c})):bars;
 const long=mirror?'SHORT':'LONG',short=mirror?'LONG':'SHORT',i=at(12,6),j=at(12,7),r=run(data);
 assert.equal(r.inputs.find(x=>x.title===input).def,true);
 assert.ok(has(r,i,'NU?'));assert.ok(!has(r,i,long));assert.ok(has(r,j,long));assert.ok(has(r,j,'NU'));
 assert.ok(has(r,at(8,17),long));assert.ok(has(r,at(8,17),'GU'));
 assert.ok(has(r,at(9,22),'NU?'));assert.ok(!has(r,at(9,22),short));
 assert.ok(has(run(data.slice(0,i+1)),i,'NU?'));assert.ok(!has(run(data.slice(0,j+1).map((b,k)=>({...b,confirmed:k!==j})),{},false),j,long));
 assert.ok(has(run(data.slice(0,j+1)),j,long));
 const masks=revCzfSignals(data.map(b=>({openTime:b.t,closeTime:b.closeTime,open:b.o,high:b.h,low:b.l,close:b.c,volume:b.v})),{},'D','BTCUSDT.P');
 for(let z=0;z<data.length;z++)assert.equal(masks[z],(has(r,z,'LONG')?1:0)|(has(r,z,'SHORT')?2:0));
 for(const s of r.shapes.filter(s=>s.text==='NU'||s.text==='GU'))if(s.i>=2){const d=data[s.i];if(has(r,s.i,'LONG'))assert.ok(d.c>Math.max(data[s.i-1].h,data[s.i-2].h)||d.c>r.plots.find(p=>p.title==='REV teyitli LL').v[s.i]);if(has(r,s.i,'SHORT'))assert.ok(d.c<Math.min(data[s.i-1].l,data[s.i-2].l)||d.c<r.plots.find(p=>p.title==='REV teyitli HH').v[s.i]);}
 }
});
test('full 2023–2026 Binance USD-M simulation reproduces approved compounded result',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('rev-czf-btc-usdm-daily-2022-2026.json',import.meta.url),'utf8')).map(([t,o,h,l,c,v])=>({t,closeTime:t+86400000,o,h,l,c,v,confirmed:true}));
 assert.equal(data.length,1821);for(let i=1;i<data.length;i++)assert.equal(data[i].t-data[i-1].t,86400000);
 const r=run(data),sig=new Map(),tp=new Set();
 for(const s of r.shapes){if(s.text==='TP1')tp.add(s.i);else if(s.text==='LONG'||s.text==='SHORT')sig.set(s.i,s.text==='LONG'?1:-1);}
 let cash=100,pos=null,closed=0,wins=0,mark=100;
 const close=(c,q)=>{let px=c*(1-pos.side*.0002),n=q*pos.size*(pos.side*(px/pos.entry-1)-.0005*(1+px/pos.entry));cash+=n;pos.real+=n;pos.rem-=q;};
 for(let i=data.findIndex(b=>b.t===Date.UTC(2023,0,1));i<data.length;i++){let b=data[i],side=sig.get(i);if(side&&pos&&side!==pos.side){close(b.c,pos.rem);closed++;if(pos.real>0)wins++;pos=null;}if(side&&!pos)pos={side,entry:b.c*(1+side*.0002),size:cash,real:0,rem:1,i};if(tp.has(i)&&pos&&pos.rem===1&&pos.i!==i)close(b.c,.5);mark=cash+(pos?pos.rem*pos.size*(pos.side*(b.c*(1-pos.side*.0002)/pos.entry-1)-.0005*(1+b.c*(1-pos.side*.0002)/pos.entry)):0);}
 assert.equal(closed,109);assert.equal(wins,42);assert.ok(Math.abs(mark-134.79342637502873)<1e-6);
});

test('April 2024: negative divergence below HH is direct, RBB boundary close on April 20 is direct, mirrored',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('rev-czf-btc-usdm-daily-2022-2026.json',import.meta.url),'utf8')).map(([t,o,h,l,c,v])=>({t,closeTime:t+86400000,o,h,l,c,v,confirmed:true}));
 for(const mirror of [false,true]){const b=mirror?data.map(x=>({...x,o:200000-x.o,h:200000-x.l,l:200000-x.h,c:200000-x.c})):data;const r=run(b),i=b.findIndex(x=>x.t===Date.UTC(2024,3,9)),j=b.findIndex(x=>x.t===Date.UTC(2024,3,20)),k=b.findIndex(x=>x.t===Date.UTC(2024,3,22));const short=mirror?'LONG':'SHORT',long=mirror?'SHORT':'LONG';assert.ok(has(r,i,short)&&has(r,i,'NU'));assert.ok(mirror?b[i].c<=Math.max(b[i-1].h,b[i-2].h):b[i].c>=Math.min(b[i-1].l,b[i-2].l));assert.ok(has(r,j,long));assert.ok(!has(r,k,long));assert.ok(!has(run(b.slice(0,j+1).map((x,z)=>({...x,confirmed:z!==j})),{},false),j,long));}
});

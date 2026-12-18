import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import B from '../czf-mtf-backtest.js';

test('12h line must be visible when the 4h line first appears; no later catch-up',()=>{
 assert.equal(B.entryRule({lo2:false},{lo2:true,lo3:false}),null);
 assert.equal(B.entryRule({lo2:true},{lo2:true,lo3:true}),null);
 assert.deepEqual(B.entryRule({lo2:false},{lo2:true,lo3:true}),{side:1,rule:'line'});
 assert.deepEqual(B.entryRule({hi2:false},{hi2:true,hi3:true}),{side:-1,rule:'line'});
 assert.deepEqual(B.entryRule({lo2:false},{lo2:true,lo3:true,buy:true}),{side:1,rule:'signal'});
 assert.equal(B.entryRule({hi2:false},{hi2:true,hi3:true,lo3:true,buy:true}),null);
});

test('exit belongs to original entry path; legacy trades keep their previous #1 exit',()=>{
 assert.equal(B.exitRule({side:1,rule:'line'},{lo2:true},{lo2:true,sell:true}),null);
 assert.match(B.exitRule({side:1,rule:'line'},{lo2:true},{lo2:false}),/#2 Lowest/);
 assert.equal(B.exitRule({side:-1,rule:'line'},{hi2:true},{hi2:true,buy:true}),null);
 assert.match(B.exitRule({side:-1,rule:'line'},{hi2:true},{hi2:false}),/#2 Highest/);
 assert.equal(B.exitRule({side:1,rule:'signal'},{lo2:true},{lo2:false}),null);
 assert.match(B.exitRule({side:1,rule:'signal'},null,{sell:true,lo3:false}),/SAT/);
 assert.match(B.exitRule({side:-1,rule:'signal'},null,{buy:true,hi3:false}),/AL/);
 assert.match(B.exitRule({side:1},null,{c:95,lowRef:100}),/Eski.*#1/);
});

test('the 4h/12h runner reads the literal AL/SAT marks and both AVWAP plots from the actual chart indicator',async()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),ctx=vm.createContext({});
 vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],ctx);
 const code=ctx.PINE_CATALOG.find(i=>i.id==='p_czf_vwap_mtf').code;
 const H=B.H, from=Date.UTC(2026,10,25), first=from-B.WARM12, to=from+8*24*H;
 const hours=Array.from({length:(to-first)/H},(_,i)=>{
   const t=first+i*H,p=100+7*Math.sin(i/61)+3*Math.cos(i/17)+2*Math.sin(i/6)+i/90;
   return [t,p-.2,p+.9,p-.8,p,75+i%21,t+H-1];
 });
 const sampled=await B.backtest12(hours,{from,to,pair:'BTCUSDT',pine:{run:ctx.PusulaPine.run},code});
 assert.ok(sampled.byRule&&Number.isFinite(sampled.net));
 const edge=await B.signal12(hours.slice(-B.WARM12/H),to,{pair:'BTCUSDT',pine:{run:ctx.PusulaPine.run},code});
 assert.equal(edge.signalAt,to);
 assert.ok(edge.fourHistory.some(r=>r.lo3||r.hi3));
 assert.ok(edge.fourHistory.some(r=>r.lo2||r.hi2));
 assert.ok(edge.fourHistory.some(r=>r.buy||r.sell));
 await assert.rejects(()=>B.signal12(hours.slice(-B.WARM12/H+1),to,{pair:'BTCUSDT',pine:{run:ctx.PusulaPine.run},code}),/Eksik/);
});

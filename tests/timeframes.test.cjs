'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const S=require('../bot-scope');
const H=3600000,M=900000,D=86400000;
test('eight independent opportunity frames; weekly only higher context',()=>{
 assert.deepEqual(S.ALL_FRAMES,['15m','30m','1h','2h','4h','6h','12h','1d']);
 assert.deepEqual(S.dueFrames(12*H),['15m','30m','1h','2h','4h','6h','12h']);
 assert.deepEqual(S.dueFrames(12*H+M),['15m']);
 assert.equal(S.frameMs('1d'),D);
});
test('only complete UTC Monday weeks, no current week or gaps',()=>{
 const start=Date.UTC(2026,11,7), rows=Array.from({length:14*96},(_,i)=>[start+i*M,100,102,98,101,1]);
 assert.equal(S.lastClosedWeek(rows,start+7*D).start,start);
 assert.equal(S.lastClosedWeek(rows,start+7*D-1),null);
 assert.equal(S.lastClosedWeek(rows.slice(1),start+7*D),null);
 assert.deepEqual(S.lastClosedWeek(rows,start+7*D),S.lastClosedWeek(rows.slice(0,7*96),start+7*D));
});
test('new all8 actually invokes eight distinct model computations, old multi unchanged',()=>{
 const used=[],engine={candidates:(raw,s,c)=>{used.push(c.signalMinutes);return [{id:'x',symbol:s,side:1,signalAt:0}];}};
 const plans=S.combine('star','all8',[],'BTCUSDT',{},engine);
 assert.deepEqual(used,[15,30,60,120,240,360,720,1440]);
 assert.deepEqual(plans.map(p=>p.signalTf),S.ALL_FRAMES);assert.equal(new Set(plans.map(p=>p.id)).size,8);
 assert.deepEqual(S.frames('star','multi'),['1h','2h','4h']);
});
test('STAR and Sniper accept all eight closed intervals through actual models, causal prefixes',()=>{
 const star=require('../star-model'),sniper=require('../sniper-model');
 const from=Date.UTC(2026,7,1),len=60*96+96;
 const rows=Array.from({length:len},(_,i)=>{const open=100+Math.sin(i/11)*3+i/1000,close=open+Math.sin(i*1.33)*.4;return [from+i*M,open,Math.max(open,close)+.3,Math.min(open,close)-.3,close,1000]});
 const cut=rows.length-96,t=rows[cut][0];
 for(const [key,engine] of [['star',star],['sniper',sniper]]){
  const short=S.combine(key,'all8',rows.slice(0,cut),'BTCUSDT',{},engine);
  const long=S.combine(key,'all8',rows,'BTCUSDT',{},engine);
  assert.deepEqual(long.filter(p=>p.signalAt<=t),short,key+' future data changed old plans');
 }
});
test('remaining research adapters execute genuine setup logic on all eight frames causally',()=>{
 const from=Date.UTC(2026,5,1),len=130*96;
 const rows=Array.from({length:len},(_,i)=>{const open=100+Math.sin(i/11)*3+i/1000,close=open+Math.sin(i*1.33)*.4;return [from+i*M,open,Math.max(open,close)+.3,Math.min(open,close)-.3,close,1000]});
 const cut=rows.length-96,t=rows[cut][0];
 for(const key of ['bakome','darula','fractal','apex']){
  const engine=require('../'+key+'-model'),a=S.combine(key,'all8',rows.slice(0,cut),'BTCUSDT',{},engine),b=S.combine(key,'all8',rows,'BTCUSDT',{},engine);
  assert.deepEqual(b.filter(p=>p.decisionAt<=t),a,key+' retrospective setup changed');
  assert.ok(b.every(p=>S.ALL_FRAMES.includes(p.setupTf)&&p.stop>0&&p.target>0&&p.decisionAt>=p.signalAt),key);
 }
});
test('forward direct scanner evaluates only frames that have actually closed',()=>{
 const seen=[],engine={candidates:(_,s,c)=>{seen.push(c.signalMinutes);return [];}};
 S.combine('star','all8',[],'BTCUSDT',{onlyAt:12*H+M},engine);
 assert.deepEqual(seen,[15]);
});
test('Alfa actual browser MTF supports nine new frames, legacy 12h, and Monday week closes',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 const ctx=vm.createContext({console});ctx.globalThis=ctx;
 for(const f of ['candidates.js','mtf.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../alfa-pa-v2',f),'utf8'),ctx);
 const A=ctx.PusulaAlfaMtfV2,from=Date.UTC(2026,10,30),rows=Array.from({length:60*96},(_,i)=>{const o=100+Math.sin(i/13)*2+i/1000,c=o+.3*Math.sin(i);return [from+i*M,o,Math.max(o,c)+.2,Math.min(o,c)-.2,c,1000];});
 assert.deepEqual(Object.keys(A.MAP).map(Number).sort((a,b)=>a-b),[1/12,.25,.5,1,2,4,6,12,24,168]);
 const b=A.canonical(rows),weeks=A.aggregate(b,7*D,M);assert.ok(weeks.length>=8);assert.ok(weeks.every(x=>new Date(x.t).getUTCDay()===1));
 for(const frame of [.25,.5,1,2,4,6,12,24,168]){const x=A.candidatesFor(b,'BTCUSDT',frame,{},{});assert.ok(x.mainCount>0);} const five=Array.from({length:96*3},(_,i)=>{const o=100+Math.sin(i/13),c=o+.3*Math.sin(i);return [from+i*300000,o,Math.max(o,c)+.2,Math.min(o,c)-.2,c,1000]});assert.equal(A.candidatesFor(A.canonical(five,300000),'BTCUSDT',1/12, {}, {unit:300000}).mainCount,five.length);
});
test('ICT all8 uses eight actual model time scales and one 15m shared allocation',()=>{
 const P=require('../ict-portfolio'),unit=M,start=Date.UTC(2026,5,1),n=60*96;
 const rows=Array.from({length:n},(_,i)=>{const o=100+Math.sin(i/11)*3+i/1000,c=o+Math.sin(i*1.33)*.4;return [start+i*unit,o,Math.max(o,c)+.3,Math.min(o,c)-.3,c,1000];});
 const cfg={portfolioMode:'all8',model:'2022',start:start+40*D,end:start+60*D,smc:{},balance:1000,risk:.01,baseMs:unit,gate:false,rrMin:2};
 const data=new Map([['BTCUSDT',{rows,f:{},fm:{}}]]);
 const result=P.run(data,[],cfg);
 assert.equal(result.snapshots.get('BTCUSDT').tf,'15dk–1G · 8 zaman');
 assert.ok(result.snapshots.get('BTCUSDT').weekly);
 assert.equal(result.portfolio.initial,1000);
 const at=start+7*D,week=P.weeklyContexts(rows,unit)(at);
 assert.equal(week.start,start);assert.equal(week.end,at);
 const slice=P.weeklyContexts(rows.slice(0,7*96),unit)(at);assert.deepEqual(week,slice);
});
test('Hybrid eight-frame browser worker uses 15m fills, both real strategy families, 4h pulse',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),root=path.join(__dirname,'..','hybrid-bot');let result;
 const ctx=vm.createContext({console,postMessage:x=>result=x});ctx.self=ctx;ctx.globalThis=ctx;
 ctx.importScripts=(...names)=>{for(const n of names)vm.runInContext(fs.readFileSync(path.resolve(root,n.split('?')[0]),'utf8'),ctx,{filename:n});};
 vm.runInContext(fs.readFileSync(path.join(root,'worker.js'),'utf8'),ctx);
 const start=Date.UTC(2026,5,1),n=45*96;
 const rows=Array.from({length:n},(_,i)=>{const o=100+Math.sin(i/11)*3+i/1000,c=o+Math.sin(i*1.33)*.4,t=start+i*M;return [t,o,Math.max(o,c)+.3,Math.min(o,c)-.3,c,1000,t+M-1,100000,100,500,50000];});
 const funding=Array.from({length:45*3},(_,i)=>({fundingTime:start+i*8*H,fundingRate:.0001,markPrice:100}));
 ctx.onmessage({data:{type:'BACKTEST',input:{market:'BINANCE_USDM',unit:M,start:start+40*D,end:start+45*D,bars:{BTCUSDT:rows},funding:{BTCUSDT:funding},tradeSymbols:['BTCUSDT'],alphaFrame:'all8',ict:{portfolioMode:'shared',model:'2022',smc:{}},risk:{initial:1000,risk:.01,minScore:0,pulseWeight:0}}}});
 assert.equal(result?.ok,true,result?.error);assert.equal(result.result.mode,'PAPER_BACKTEST');assert.equal(result.result.results.hybrid.initial,1000);
});
test('Senior all8 new session uses 15m fills and never weekly entries; previous sessions unchanged',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),root=path.join(__dirname,'..','ict-senior');
 const ctx=vm.createContext({console,postMessage:()=>{}});ctx.self=ctx;ctx.globalThis=ctx;
 ctx.importScripts=(...names)=>{for(const n of names)vm.runInContext(fs.readFileSync(path.resolve(root,n.split('?')[0]),'utf8'),ctx,{filename:n});};
 vm.runInContext(fs.readFileSync(path.join(root,'worker.js'),'utf8'),ctx);
 const f=ctx.PusulaSeniorForward,m=ctx.PusulaSeniorManifest;
 const a=f.effectiveManifest(m,{settings:{mode:'all8',symbols:['BTCUSDT']}});
 assert.equal(a.executionUnit,M);assert.deepEqual(Array.from(a.config.tfs),[.25,.5,1,2,4,6,12,24]);assert.equal(a.config.weeklyContextOnly,true);
 const old=f.effectiveManifest(m,{settings:{mode:'all',symbols:['BTCUSDT']}});
 assert.equal(old.executionUnit,300000);assert.ok(old.config.tfs.includes(168));
});

'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),scope=require(root+'/bot-scope.js'),{FIVE:F,H}=scope,D=24*H,W=7*D,MON=Date.UTC(2026,11,21),SYM='BTCUSDT';
function raw(t,u,o=100,h=101,l=99,c=100){return [t,o,h,l,c,100,t+u-1,10000,100,50,5000,0];}
function rows(end,n,u){return Array.from({length:n},(_,i)=>raw(end-(n-i)*u,u));}
function fixture(end=MON){const bars=rows(MON,4*D/F,F);for(let t=MON;t<end;t+=F)bars.push(raw(t,F));const last=bars.find(x=>x[0]===MON-F);last[3]=98;last[4]=100.5;
 const days=rows(MON,1280,D);days.at(-1)[3]=98;days.at(-1)[4]=100.5;const hours=rows(MON,1800,H);hours.at(-1)[3]=98;hours.at(-1)[4]=100.5;
 return {market:'BINANCE_USDM',start:MON-F,end,frame:'all',strategy:'all',hours:'all',mode:'all',risk:1,rr:3,be:false,minScore:65,requireSmt:false,config:{initial:1000,risk:.01},bars:{[SYM]:bars},funding:{[SYM]:[{fundingTime:MON-D,fundingRate:0,markPrice:100}]},seeds:{[SYM]:{days,hours}}};}
function worker(key,now){let result;let base=key.includes('/')?path.dirname(key):'';const ctx={Date:class extends Date {static now(){return now+10;}},Intl,console,URL,postMessage:x=>{result=x;}};ctx.self=ctx;vm.createContext(ctx);ctx.importScripts=(...files)=>files.forEach(f=>vm.runInContext(fs.readFileSync(path.resolve(root,base,f.split('?')[0]),'utf8'),ctx));vm.runInContext(fs.readFileSync(path.resolve(root,key),'utf8'),ctx);return {run:x=>{ctx.onmessage({data:x});assert.equal(result.ok,true, result.error);return result;},ctx};}
test('exact visible order, weekly closes Monday not Thursday; old session clock preserved',()=>{
 assert.deepEqual(scope.frameList('all'),['15m','30m','1h','2h','4h','6h','1d','1w']);assert.equal(scope.isDue(MON,'1w'),true);assert.equal(scope.isDue(MON+3*D,'1w'),false);assert.deepEqual(scope.frames('star','all8'),['15m','30m','1h','2h','4h','6h','12h','1d']);});
test('USD-M 5m and native prehistory: no incomplete/missing/duplicated candle and incremental cache', async()=>{
 const calls=[],h={request:async(route,p)=>{calls.push([route,p]);if(route==='/fundingRate')return [];const u=scope.frameMs(p.interval);return rows(p.endTime+1,(p.endTime+1-p.startTime)/u,u);}};
 const o=await scope.readTape(h,SYM,MON,MON+F,undefined,null);assert.deepEqual([...new Set(calls.map(q=>q[1].interval).filter(Boolean))].sort(),['1d','1h','5m']);assert.equal(+o.bars.at(-1)[6],MON+F-1);assert.equal(+o.days.at(-1)[6],MON-1);const before=calls.length,z=await scope.readTape(h,SYM,MON,MON+2*F,undefined,o);assert.equal(z.bars.length,o.bars.length+1);assert.equal(calls.slice(before).filter(q=>q[0]==='/klines').length,1);
 await assert.rejects(scope.readTape({request:async(r,p)=>r==='/fundingRate'?[]:[raw(p.startTime,scope.frameMs(p.interval)),raw(p.startTime+2*scope.frameMs(p.interval),scope.frameMs(p.interval))]},SYM+'X',MON,MON+F),/eksik|geçersiz/);});
test('native weekly and 15m independent STAR fakeout, only chosen model, all shares one wallet',()=>{
 const x=fixture(),raw=scope.series(x,SYM),star=require(root+'/star-model.js');const plans=(f,strategy)=>scope.combine('star',f,raw,SYM,{strategy,onlyAt:MON,minScore:68},star).filter(p=>p.signalAt===MON);const all=plans('all','all');
 assert.deepEqual(plans('5m','all'),[]);assert.ok(all.every(p=>p.setupTf!=='5m'));for(const tf of ['1w']){const z=plans(tf,'fakeout');assert.ok(z.some(p=>p.setupTf===tf&&p.scenario==='FAKEOUT'),tf);assert.ok(all.some(p=>p.id.endsWith('|'+tf+'|all')));assert.equal(plans(tf,'breakout').length,0);}
 // A closed weekly plan is accepted in the actual forward code, filled only AFTER observation.
 let state={version:1,start:MON,lastBoundary:null,candidates:[],inactive:[],checkpoint:null,paused:false};let out;
 for(const boundary of [MON,MON+F,MON+2*F]){const v=fixture(boundary);v.hours='1w';v.strategy='fakeout';v.minScore=68;out=worker('star-worker.js',boundary).run({type:'FORWARD',state,input:v}).result;state=out.state;}
 assert.ok(state.candidates.some(p=>p.setupTf==='1w'&&p.scenario==='FAKEOUT'));assert.equal(out.result.entries.length,1);assert.equal(out.result.entries[0].symbol,SYM);assert.ok(out.result.entries[0].entryAt>=MON+F);
});
test('six actual strategy worker entry points run the 5m/weekly tapes without manufacturing records',()=>{for(const k of ['star','sniper','darula','bakome','apex','fractal'])for(const tf of ['15m','1w','all']){const x=fixture(MON+F);x.frame=x.hours=x.mode=tf;const z=worker(k+'-worker.js',x.end).run({type:'BACKTEST',input:x}).result;assert.equal(z.mode,'PAPER_BACKTEST');assert.deepEqual(Array.from(z.watch.frames),scope.frameList(tf));}});
test('Alfa expands Hepsi through each real variant and due frame, preserves wallet-level candidate filtering',()=>{
 const x=fixture(),w=worker('alfa-pa-v2/worker.js',MON),real=w.ctx.PusulaAlfaMtfV2.candidatesFor,seen=[];w.ctx.PusulaAlfaMtfV2.candidatesFor=(b,s,f,c,o)=>{seen.push(f);return real(b,s,f,c,o);};
 const r=w.run({id:'probe',input:{market:x.market,bySymbol:x.bars,seeds:x.seeds,boundary:MON,frame:'all',variant:'all',minTradeTs:MON,minConfidence:55}});assert.equal(r.ok,true);assert.equal(seen.length,10*8);assert.equal(seen.filter(f=>f===168).length,10);
 seen.length=0;w.run({id:'single',input:{market:x.market,bySymbol:x.bars,seeds:x.seeds,boundary:MON,frame:'5m',variant:'trigger',minTradeTs:MON,minConfidence:55}});assert.deepEqual(seen,[]);});

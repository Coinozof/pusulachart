import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{regimeAt,allocate,candidates}=require('../ict-portfolio.js'),H=3600000,D=24*H,t=Date.UTC(2025,2,1);
test('regime only observes previous closed BTC candle; cash on threshold or absent data',()=>{
 const m=new Map([[t-H-30*D,100],[t-H,106],[t,1]]);
 assert.equal(regimeAt(m,t),'2022');m.set(t-H,94);assert.equal(regimeAt(m,t),'ob');m.set(t-H,105);assert.equal(regimeAt(m,t),'cash');m.set(t-H,95);assert.equal(regimeAt(m,t),'cash');m.delete(t-H-30*D);assert.equal(regimeAt(m,t),null);
});
function fixture(){let data=new Map();for(const s of ['A','B','C','D'])data.set(s,{rows:[[t,100,101,99,100,1],[t+H,100,103,99,102,1],[t+2*H,102,103,100,102,1]],f:{[t+H]:.001},fm:{[t+H]:.1}});const all=['A','B','C','D'].map(sym=>({sym,hours:2,side:1,entryTime:t,entry:100,initialStop:96,stop:96,target:104,exit:t+H,exitPrice:102,signal:t-H,zoneKind:'FVG',reason:'TARGET'}));return {data,all};}
test('shared portfolio does not spend exit proceeds before same-bar entries; no duplicate pair or >1x notional',()=>{
 const {data,all}=fixture();const r=allocate(data,[...all,{...all[0],hours:4}],{start:t,end:t+3*H,balance:1000,risk:.01,fee:.0005,slip:0});
 assert.equal(r.closed.length,3);assert.ok(r.closed.reduce((n,p)=>n+p.qty*p.entry,0)<=1000);assert.equal(new Set(r.closed.map(p=>p.sym)).size,3);assert.ok(r.fees>0&&r.fund<0);assert.ok(Math.abs(r.marked-1000-r.closed.reduce((n,p)=>n+p.net,0))<1e-8);
});
test('reject invalid initial stops and prices not reachable within candle',()=>{const {data,all}=fixture();const r=allocate(data,[{...all[0],initialStop:102},{...all[1],entry:109}],{start:t,end:t+3*H,balance:1000,slip:0});assert.equal(r.closed.length,0);assert.equal(r.skip,2);assert.equal(r.marked,1000);});

test('normal shared mode uses selected model without BTC data; auto requires BTC',()=>{
 const rows=Array.from({length:24*130},(_,i)=>{const px=100+Math.sin(i/7)*5;return [t+i*H,px,px+1,px-1,px+.1,100]});
 const data=new Map([['ETHUSDT',{rows,f:{},fm:{}}]]);
 const cfg={start:t+123*D,end:t+130*D,balance:1000,risk:.01,portfolioMode:'shared',barsPerSignal:4,model:'ob',target:'fixed',rrMin:2,gate:true,pivot:3,entry:'edge'};
 const out=candidates(data,[],cfg);assert.equal(out.bySym.get('ETHUSDT').tf,'4h');assert.ok(out.all.every(p=>p.model==='ob'&&p.hours===4));
 assert.throws(()=>candidates(data,[],{...cfg,portfolioMode:'auto'}),/BTC/);
 assert.throws(()=>candidates(data,[],{...cfg,barsPerSignal:0.5}),/saat/);
});

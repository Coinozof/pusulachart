import fs from 'node:fs';import vm from 'node:vm';import test from 'node:test';import assert from 'node:assert/strict';import S from '../session-ifvg.js';
const h=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),cx=vm.createContext({performance,setTimeout});vm.runInContext(h.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const item=cx.PINE_CATALOG.find(x=>x.id==='p_session_ifvg');
function data(m,n=1000){return Array.from({length:n},(_,i)=>{const c=100+Math.sin(i/9)*4+Math.sin(i/3)*2,t=Date.UTC(2026,6,1)+i*m;return {t,closeTime:t+m,o:c-.2,h:c+.2,l:c-.4,c,v:100,confirmed:true}});}
const raw=a=>a.map(x=>[x.t,x.o,x.h,x.l,x.c]);
function actual(bars,m,lastConfirmed=true){const r=cx.PusulaPine.run(item.code,bars,{tf:String(m/60000),sym:'BTCUSDT.P',compatV6:true,lastConfirmed});assert.equal(r.err,null);return JSON.parse(JSON.stringify(r.alertConds.flatMap(x=>x.bars.map(i=>({i,side:x.title==='LONG'?1:-1}))).sort((a,b)=>a.i-b.i)));}
for(const m of [15*60000,60*60000])test('Pine / ICT exact closed signal parity '+m,()=>{const a=data(m),want=S.run(raw(a),m).map(({i,side})=>({i,side}));assert.ok(want.length>0);assert.deepEqual(actual(a,m),want);const prefix=a.slice(0,600);assert.deepEqual(actual(prefix,m),want.filter(x=>x.i<600));assert.deepEqual(actual(a,m,false),want.filter(x=>x.i<a.length-1));});
test('unsupported 4H no invented session signals or alarms',()=>{const a=data(14400000);assert.equal(S.run(raw(a),14400000).length,0);assert.deepEqual(actual(a,14400000),[]);});
test('only last confirmed inversion is usable and future cannot confirm older signals',()=>{const p=[{at:10,side:1},{at:20,side:-1}];assert.deepEqual(S.recent(p,15,1),p[0]);assert.equal(S.recent(p,20,1),null);assert.equal(S.recent(p,9,1),null);});

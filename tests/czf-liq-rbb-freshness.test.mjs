import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import test from 'node:test';
const h=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'), cx=vm.createContext({performance,setTimeout});
vm.runInContext(h.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const code=cx.PINE_CATALOG.find(x=>x.id==='p_czf_liq').code;
const raw=JSON.parse(fs.readFileSync(new URL('./czf-liq-rbb-btc-dec19.json',import.meta.url))), H=3600000;
const series=(rows,start=raw.start)=>rows.map(([o,h,l,c,v],i)=>({t:start+i*H,closeTime:start+(i+1)*H,o,h,l,c,v:v??1,confirmed:true}));
const b=series(raw.bars),i=(d,h)=>(Date.UTC(2026,11,d,h-3)-raw.start)/H;
const run=(data=b,lastConfirmed=true)=>{const r=cx.PusulaPine.run(code,data,{tf:'60',sym:'BTCUSDT.P',compatV6:true,lastConfirmed});assert.equal(r.err,null);return r;};
const marks=r=>Array.from(r.shapes,s=>[s.i,s.text]);const has=(r,i,label='LONG')=>marks(r).some(([j,l])=>j===i&&l===label);
test('invalidated historical RBBs do not trigger the Dec 19 04:00 long or its alarm',()=>{
 const out=run(); assert.equal(has(out,i(19,4)),false);assert.equal(has(out,i(18,17)),true);
 const ac=out.alertConds.find(a=>a.title==='Long'),sh=out.alertConds.find(a=>a.title==='Short');
 assert.equal(ac.id,'12');assert.equal(sh.id,'13');
 assert.equal(ac.bars.includes(i(19,4)),false);assert.equal(ac.bars.includes(i(18,17)),true);
});
const base=()=>[...Array.from({length:38},()=>[105,106,104,105]),[105,108,104,107],[107,107,102,104],[104,105,100,102]];
const mirror=data=>data.map(x=>({...x,o:220-x.o,h:220-x.l,l:220-x.h,c:220-x.c}));
test('the uninterrupted sweep can extend; after it ends a deeper wick cancels the RBB before any same-bar confirmation',()=>{
 const good=series([...base(),[102,106,101,105],[105,109,104,109]]);
 const bad=series([...base(),[102,106,101,105],[105,109,99,109]]);
 const equal=series([...base(),[102,106,101,105],[105,109,100,109]]);
 assert.equal(has(run(good),42),true);assert.equal(has(run(equal),42),true);assert.equal(has(run(bad),42),false);
 assert.equal(has(run(mirror(good)),42,'SHORT'),true);assert.equal(has(run(mirror(bad)),42,'SHORT'),false);
});
test('fresh signal stays on its confirmed candle, never on a still open candle',()=>{
 const x=series([...base(),[102,106,101,105],[105,109,104,109]]);
 assert.equal(has(run(x,false),42),false);assert.equal(has(run(x),42),true);
});
test('34 following candles are valid, the 35th is too late and its pending box is deleted',()=>{
 const setup=[...base(),...Array.from({length:32},()=>[104,105,103,104])];
 const lastAllowed=run(series([...setup,[105,109,104,109]]));
 const tooLate=run(series([...setup,[104,105,103,104],[105,109,104,109]]));
 const x=base().length-2;
 assert.equal(has(lastAllowed,x+34),true);assert.equal(has(tooLate,x+35),false);
 const expired=tooLate.boxes.find(b=>b.text==='Yükseliş Bölgesi'&&b.left===38);
 assert.ok(!expired||expired.d,'expired pending zone must be removed from chart');
 assert.equal(has(run(mirror(series([...setup,[104,105,103,104],[105,109,104,109]]))),x+35,'SHORT'),false);
});

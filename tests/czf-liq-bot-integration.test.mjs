import fs from 'node:fs';import vm from 'node:vm';import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),api=require('../czf-mtf-backtest.js'),matrix=require('../czf-rule-matrix.js');
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),cx=vm.createContext({performance,setTimeout});vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const code=cx.PINE_CATALOG.find(x=>x.id==='p_czf_liq').code;
const raw=JSON.parse(fs.readFileSync(new URL('./czf-liq-btc-hourly-august.json',import.meta.url),'utf8'));
const end=Date.UTC(2026,7,17,4),key='2 Saat · Hacimli Dip/Tepe Dönüşü',rules={liq:true,chart:2,upperOff:true,mode:'signal',liqInputs:{[key]:true}};
test('same closed 17 Aug 05 TSİ LIQ-CZF signal is available in bot engine, optional rule off is not used',async()=>{
 const opts={pair:'BTCUSDT',pine:cx.PusulaPine,code,rules},bars=raw.filter(x=>x[0]>=end-api.warmup(rules)&&x[0]<end);
 const on=await api.signal12(bars,end,opts);assert.equal(on.signalAt,end);assert.equal(on.side,1);
 const off=await api.signal12(bars,end,{...opts,rules:{...rules,liqInputs:{}}});assert.equal(off.side,0);
 const closed=await api.signal12(bars,end,{...opts,rules:{...rules,mode:'none'}});assert.equal(closed.side,0);
 const m=await matrix.study(bars,{id:'p_czf_liq',name:'LIQ-CZF',code,inputs:{[key]:true},compatV6:true},120,cx.PusulaPine,'BTCUSDT',new Map());
 assert.equal(m.at(-1).buy,true);assert.equal(m.at(-1).at,end);
});
test('all true directional alert families are accepted and conflicts skipped; evidence is not an entry',()=>{
 const b=Array.from({length:4},(_,i)=>({closeTime:i+1}));
 const seq=matrix.classify({alertConds:[{title:'Long',bars:[0]},{title:'Short',bars:[]},{title:'Long · 2S Hacimli Dönüş',bars:[1,2]},{title:'Short · Sert Fitil Reddi',bars:[2]},{title:'OI+ destek',bars:[3]}]},'p_czf_liq',b);
 assert.deepEqual(seq.map(x=>[x.buy,x.sell]),[[true,false],[true,false],[false,false],[false,false]]);
});
test('full +2% target closes both directions; disabled or partial target does not close the whole position',()=>{
 for(const side of [1,-1]){
  const r=api.stopSettings({partialPct:100,remainderStop:0}),p={price:100,side,remaining:1,peak:0},b={t:0,o:100,h:102,l:98,c:100};
  const hit=api.stopReplayBar(p,b,r,100,.001,60000);assert.equal(hit.price,100*(1+side*.02));assert.equal(p.remaining,1);
  assert.equal(api.stopReplayBar({...p},b,api.stopSettings({partialPct:0}),100,.001,60000),null);
  const part={...p};assert.equal(api.stopReplayBar(part,b,api.stopSettings({partialPct:50,remainderStop:0}),100,.001,60000),null);assert.equal(part.remaining,.5);
  assert.ok(api.stopReplayBar({...p},b,api.stopSettings({partialPct:100,startStop:2}),100,.001,60000).reason.includes('stop'));
 }
});

test('Seçiniz for entry/exit/upper condition is independent; active full profit stays active',()=>{
 const prev={buy:false,sell:false,lows:[],highs:[]},now={buy:true,sell:false,lo3:false,hi3:false,lows:[],highs:[]};
 assert.equal(api.entryRule(prev,now,{liq:true,mode:'signal',upperOff:false}),null);
 const entry=api.entryRule(prev,now,{liq:true,mode:'signal',upperOff:true,liqExitMode:'none'});
 assert.equal(entry.side,1);assert.equal(entry.liqExitOff,true);
 assert.equal(api.exitRule(entry,now,{sell:true,chart:2}),null);
 assert.ok(api.exitRule({...entry,liqExitOff:false},now,{sell:true,chart:2}));
 assert.equal(api.entryRule(prev,now,{liq:true,mode:'none',upperOff:true}),null);
});

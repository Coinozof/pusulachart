import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import B from '../czf-mtf-backtest.js';

test('12h line must be visible when the 4h line first appears; no later catch-up',()=>{
 assert.equal(B.entryRule({lo2:false},{lo2:true,lo3:false}),null);
 assert.equal(B.entryRule({lo2:true},{lo2:true,lo3:true}),null);
 assert.deepEqual(B.entryRule({lo2:false},{lo2:true,lo3:true}),{side:1,rule:'line',line:2});
 assert.deepEqual(B.entryRule({hi2:false},{hi2:true,hi3:true}),{side:-1,rule:'line',line:2});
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
 assert.ok(edge.fourHistory.some(r=>r.lows[1]||r.highs[1]));
 assert.ok(edge.fourHistory.some(r=>r.buy||r.sell));
 await assert.rejects(()=>B.signal12(hours.slice(-B.WARM12/H+1),to,{pair:'BTCUSDT',pine:{run:ctx.PusulaPine.run},code}),/Eksik/);
});

test('selecting #1 vs #2 changes the birth used by Backtest and the original line remains the exit',()=>{
 const prev={t:0,lows:[false,true,false]}, new1={t:1,lows:[true,true,false],lo3:true}, new2={t:2,lows:[true,false,false],lo3:true}, clear={t:3,lows:[false,false,false],lo3:true};
 assert.deepEqual(B.entryRule(prev,new1,{mode:'line',line:1}),{side:1,rule:'line',line:1});
 assert.equal(B.entryRule(prev,new1,{mode:'line',line:2}),null);
 assert.equal(B.entryRule(prev,new1,{mode:'signal',line:1}),null);
 const row={side:'LONG',entryAt:1,czfMtfEntryRule:'line',czfMtfLine:1};
 assert.equal(B.pendingExit(row,[new1,new2]),null);
 assert.match(B.pendingExit(row,[new1,new2,clear]),/#1 Lowest/);
 const prices=[{t:0,o:100,c:100},{t:1,o:100,c:100},{t:2,o:101,c:101},{t:3,o:103,c:103}];
 const runs=n=>B.test12Frames(prices,[prev,new1,new2,clear],{from:1,to:4,rules:{mode:'line',line:n}});
 assert.equal(runs(1).trades[0].line,1);
 assert.equal(runs(1).trades[0].exit,103);
 assert.equal(runs(2).n,0);
});

test('CZF time choices enforce a higher frame and search only up to five USD-M perpetual matches',()=>{
 assert.deepEqual(B.timeframe(),{chart:4,upper:12});
 assert.deepEqual(B.timeframe({chart:2,upper:8}),{chart:2,upper:8});
 assert.deepEqual(B.timeframe({chart:12,upper:8}),{chart:12,upper:24});
 assert.equal(B.warmup({chart:2,upper:8}),103*8*B.H);
 assert.deepEqual(B.pairMatches(['BTCUSDT','ABTCUSDT.P','BTCFUSDT.P','BTCEUSDT.P','BTCDUSDT.P','BTCCUSDT.P','BTCBUSDT.P','BTCAUSDT.P','BTCUSDT.P','BTCUSDC.P'],'btc'),['BTCUSDT.P','BTCAUSDT.P','BTCBUSDT.P','BTCCUSDT.P','BTCDUSDT.P']);
});

test('CZF report calculates closed-trade loss streak and profit factor from net values',()=>{
 const rows=[4,-2,-2,0,-3,10].map(net=>({net}));
 assert.deepEqual(B.tradeRisk(rows),{worst:-3,longestLoss:2,profitFactor:2});
 assert.equal(B.tradeRisk([{net:1}]).profitFactor,Infinity);
 assert.deepEqual(B.tradeRisk([]),{worst:null,longestLoss:0,profitFactor:null});
});

test('CZF alert payloads are scoped to completed paper writes and preserve exact closure reason',()=>{
 const row={id:'one',source:'ai_sim',botTag:'CZF MTF',sym:'BTCUSDT.P',side:'LONG',status:'open',entry:104,entryAt:1000,czfMtfEntryRule:'line',czfMtfLine:1,value:100};
 assert.equal(B.tradeAlert(row,'entry').reason,'#1 AVWAP doğuşu');
 assert.equal(B.tradeAlert(row,'exit'),null);
 assert.equal(B.tradeAlert({...row,botTag:'AVWAP-CZF'},'entry'),null);
 assert.equal(B.tradeAlert({...row,source:'backtest'},'entry'),null);
 const closed=B.tradeAlert({...row,status:'closed',t:2000,exit:103,pnl:-1.23,reasonDetail:'4s AL/SAT dönüşü'},'exit');
 assert.deepEqual([closed.id,closed.pnl,closed.reason,closed.at],['czfm_exit_one',-1.23,'4s AL/SAT dönüşü',2000]);
});

test('CZF scan compares 3 new periods against 100 earlier periods, without overlap',()=>{
 assert.deepEqual(B.scanRatio(Array(100).fill(100).concat([200,300,400])),{recent:300,base:100,multiple:3});
 assert.equal(B.scanRatio(Array(100).fill(0).concat([200,300,400])).multiple,null);
 assert.equal(B.scanRatio(Array(102).fill(10)),null);
 assert.deepEqual(B.activeFilters({filters:{volume:2,cvd:10},oiScorePercent:3}),[['volume',2],['cvd',10]]);
 assert.equal(B.scanSettings({positionLimit:7}).positionLimit,7);
});
test('CZF universe closes before admitting new entries and shares the open-trade cap across symbols',()=>{
 const first=4*B.H;
 const bars=[{t:first,o:100},{t:first*2,o:103},{t:first*3,o:101}];
 const a={pair:'AAAUSDT',bars,history:[{t:0},{t:first,lo3:true,buy:true},{t:first*2,sell:true},{t:first*3}],scores:null};
 const b={pair:'BBBUSDT',bars,history:[{t:0},{t:first,lo3:true,buy:true},{t:first*2,lo3:true,buy:true},{t:first*3,sell:true}],scores:null};
 const out=B.replayUniverse([b,a],{positionLimit:1},{from:first,to:first*4,size:100});
 assert.equal(out.maxOpen,1);assert.deepEqual(out.trades.map(r=>r.sym),['AAAUSDT','BBBUSDT']);
 assert.deepEqual(out.trades.map(r=>r.at),[first,first*2]);assert.equal(out.openCount,0);
});

test('CZF scores only enabled criteria after AVWAP, and the optional OI boost does not gate',()=>{
 const prev={lo2:false};
 const now={lo2:true,lo3:true,qualityMetrics:{volume:4,volatility:4,cvd:4,flow:200,funding:4,fundingSign:-1},oiChange:3};
 const all={filters:{volume:2,volatility:2,cvd:2,funding:2},oiScorePercent:3};
 assert.equal(B.entryStatus(prev,now,{}).score,75);
 assert.equal(B.entryStatus(prev,now,all).score,100);
 assert.equal(B.entryStatus(prev,now,{...all,quality:95}).reason,null);
 assert.equal(B.entryStatus(prev,{...now,oiChange:0},{...all,quality:95}).reason,'Sinyal kalitesi eşiği altında');
 assert.equal(B.entryStatus(prev,{...now,oiChange:0},all).reason,null);
 assert.equal(B.entryStatus(prev,{...now,lo3:false},all).score,undefined);
 assert.equal(B.maxQuality({filters:{volume:2}}),84);
});
test('CZF 30 minute favorite uses native 30m candles and valid higher-time inputs',async()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),ctx=vm.createContext({});
 vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],ctx);
 const code=ctx.PINE_CATALOG.find(i=>i.id==='p_czf_vwap_mtf').code, rules={chart:.5,upper:2}, {step,interval}=B.candleSpec(rules),end=Date.UTC(2026,10,25);
 assert.equal(interval,'30m');assert.equal(step,1800000);
 const start=end-3*24*B.H,from=start-B.warmup(rules);
 const bars=Array.from({length:(end-from)/step},(_,i)=>{const p=100+Math.sin(i/20)*8+Math.cos(i/7),at=from+i*step;return [at,p,p+2,p-2,p,20+i%17,at+step-1];});
 const tail=bars.slice(-B.warmup(rules)/step);
 const signal=await B.signal12(tail,end,{pair:'BTCUSDT',pine:{run:ctx.PusulaPine.run},code,rules});
 assert.equal(signal.signalAt,end);
 assert.equal(signal.fourHistory.at(-1).t-signal.fourHistory.at(-2).t,step);
 const history=await B.prepareBacktest(bars,{from:start,to:end,pair:'BTCUSDT',pine:{run:ctx.PusulaPine.run},code,rules});
 assert.ok(history.history.some(row=>row.lo3||row.hi3));
 const bad=tail.slice();bad[0]=[...bad[0].slice(0,6),bad[0][0]+B.H-1];
 await assert.rejects(()=>B.signal12(bad,end,{pair:'BTCUSDT',pine:{run:ctx.PusulaPine.run},code,rules}),/kapanmamış/);
});

test('partial 12h bucket never changes the confirmed AVWAP, entry, or exit between replay and a fresh scan',async()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),ctx=vm.createContext({});
 vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],ctx);
 const code=ctx.PINE_CATALOG.find(i=>i.id==='p_czf_vwap_mtf').code, pine={run:ctx.PusulaPine.run};
 const H=B.H, from=Date.UTC(2026,10,25), first=from-B.WARM12, to=from+8*24*H;
 const raw=Array.from({length:(to-first)/H},(_,i)=>{
  const t=first+i*H,p=100+7*Math.sin(i/61)+3*Math.cos(i/17)+2*Math.sin(i/6)+i/90;
  return [t,p-.2,p+.9,p-.8,p,75+i%21,t+H-1];
 });
 const opts={from,to,pair:'SOLUSDT',pine,code,rules:{chart:4,upper:12}};
 const frames=(await B.prepareBacktest(raw,opts)).history;
 const signature=r=>[r.lo3,r.hi3,r.lows,r.highs,r.buy,r.sell];
 const get=at=>frames.findIndex(b=>b.t===at);
 for(const day of [1,5])for(const slot of [4,8,12]){
  const t=from+(day*24+slot)*H,i=get(t);
  const cut=raw.filter(r=>r[0]>=t-B.WARM12&&r[0]<t);
  const seen={};
  const scan=await B.signal12(cut,t,{...opts,pine:{run:(src,chart,opt)=>{
   seen.closed=opt.ext('BINANCE:SOLUSDT.P','720');
   seen.offset=opt.ext('PUSULA:CZF_AVWAP_CLOSED','720');
   return pine.run(src,chart,opt);
  }}});
  assert.ok(seen.closed.every(bar=>bar.confirmed&&bar.closeTime<=t));
  assert.equal(seen.offset.length,seen.closed.length+(slot===12?0:1));
  if(slot!==12){
   const last=seen.offset.at(-1);
   assert.equal(last.t,seen.closed.at(-1).closeTime);
   assert.equal(last.confirmed,false);
   assert.ok([last.o,last.h,last.l,last.c,last.v].every(Number.isNaN));
  }
  assert.deepEqual(signature(scan.fourHistory.at(-1)),signature(frames[i]),'4h close '+new Date(t).toISOString());
  assert.deepEqual({side:scan.side,rule:scan.rule},(()=>{const r=B.entryRule(frames[i-1],frames[i],opts.rules);
   return {side:r?.side||0,rule:r?.rule||null};})());
  for(const pos of [{side:1,rule:'line',line:2},{side:-1,rule:'signal'}])
   assert.equal(B.exitRule(pos,...scan.fourHistory.slice(-2)),B.exitRule(pos,frames[i-1],frames[i]));
 }
 const cut=from+5*24*H+8*H, changed=raw.map(r=>r[0]<cut?r:[r[0],2000,2200,1900,2100,1000000,r[6]]);
 const alternate=(await B.prepareBacktest(changed,opts)).history;
 assert.deepEqual(alternate.filter(r=>r.t<=cut).map(signature),frames.filter(r=>r.t<=cut).map(signature));
});

const stopBars=(moves,side=1,{signalAt=4,exitAt=16,frames={}}={})=>{
 const bars=Array.from({length:20},(_,i)=>({t:i*B.H,o:100,h:100,l:100,c:100,...moves[i]}));
 const row=(i,more)=>({t:i*B.H,c:100,lo3:side===1,hi3:side===-1,...frames[i],...more});
 const history=[0,4,8,12,16].map(i=>row(i,{buy:i===signalAt&&side===1||i===exitAt&&side===-1,sell:i===signalAt&&side===-1||i===exitAt&&side===1}));
 return [{pair:'BTCUSDT',bars,history}];
};
const replayStop=(moves,opts,side,more)=>B.replayStops(stopBars(moves,side,more),{chart:4,upper:12,...opts},{from:0,to:20*B.H,size:100,fee:.001});

test('optional initial stops preserve disabled mode, protect immediately, and record gap prices',()=>{
 assert.equal(B.usesStops({}),false);
 assert.equal(B.usesStops({startStop:6,partialPct:15,avwapStop:'x'}),false);
 const moves={4:{l:97},5:{o:94,h:95,l:93,c:94}};
 assert.equal(replayStop(moves,{startStop:2}).trades[0].exit,98);
 const gap=replayStop(moves,{startStop:5}).trades[0];
 assert.equal(gap.exit,94);
 assert.equal(gap.exitAt,6*B.H);
 assert.match(gap.reason,/Başlangıç stopu: %5/);
 assert.equal(replayStop({4:{h:103}},{startStop:2},-1).trades[0].exit,102);
 const disabled=B.replayUniverse(stopBars(moves),{chart:4,upper:12},{from:0,to:20*B.H,size:100});
 assert.match(disabled.trades[0].reason,/SAT/);
});

test('partial target and remaining stop mirror long and short without double charging full size',()=>{
 for(const side of [1,-1]){
   const moves=side===1?{4:{h:103,l:99},5:{h:101,l:97}}:{4:{l:97,h:101},5:{l:99,h:103}};
   const out=replayStop(moves,{partialPct:50},side);
   assert.equal(out.n,1);
   const r=out.trades[0];
   assert.equal(r.partial.price,100+2*side);
   assert.equal(r.exit,100-2*side);
   assert.ok(Math.abs(r.net+.2)<1e-9);
   assert.match(r.reason,/%50 kapandı/);
 }
 const quarter=replayStop({4:{h:103,l:99},5:{l:96}},{startStop:10,partialPct:25,remainderStop:3}).trades[0];
 assert.equal(quarter.partial.pct,25);assert.equal(quarter.exit,97);
 assert.ok(Math.abs(quarter.net-(-1.94825))<1e-9);
 for(const side of [1,-1]){
  const moves=side===1?{4:{h:103,l:99},5:{l:96}}:{4:{l:97,h:101},5:{h:104}};
  const r=replayStop(moves,{startStop:10,partialPct:75,remainderStop:3},side).trades[0];
  assert.equal(r.partial.pct,75);
  assert.equal(r.exit,100-3*side);
  assert.ok(Math.abs(r.net-(.55-.00075*side))<1e-9);
 }
 const tighter=replayStop({4:{h:103,l:99},5:{l:97.5}},{startStop:2,partialPct:25,remainderStop:3}).trades[0];
 assert.equal(tighter.exit,98);
 for(const pct of [2,3,4,5,10])assert.equal(B.stopSettings({startStop:pct}).startStop,pct);
 const both={4:{h:103,l:97}};
 const risk=replayStop(both,{startStop:2,partialPct:50}).trades[0];
 assert.equal(risk.partial,undefined);assert.equal(risk.exit,98);
 const noInitial=replayStop(both,{startStop:0,partialPct:50}).trades[0];
 assert.equal(noInitial.partial.price,102);assert.equal(noInitial.exit,98);
 const beforeArm=replayStop({4:{l:97},5:{h:103,l:99}},{partialPct:50}).trades[0];
 assert.equal(beforeArm.partial.at,6*B.H);
 assert.match(beforeArm.reason,/SAT/);
});

test('AVWAP protection uses a profit threshold and a close, and upper AVWAP waits for its own close',()=>{
 const moves={5:{h:106},8:{o:101,h:102,l:99,c:101},12:{o:100,h:101,l:99}};
 const frames={8:{stopLo:102,stopUpperLo:102},12:{stopLo:101,stopUpperLo:101,upperClosed:true}};
 const chart=replayStop(moves,{avwapStop:'chart5'},1,{frames}).trades[0];
 assert.equal(chart.exitAt,8*B.H);assert.match(chart.reason,/Grafik zaman/);
 const upper=replayStop(moves,{avwapStop:'upper5'},1,{frames}).trades[0];
 assert.equal(upper.exitAt,12*B.H);assert.match(upper.reason,/Üst zaman/);
 const highLimit=replayStop(moves,{avwapStop:'chart10'},1,{frames}).trades[0];
 assert.equal(highLimit.exitAt,16*B.H);assert.match(highLimit.reason,/SAT/);
 const short=replayStop({5:{l:94}},{avwapStop:'chart5'},-1,{frames:{8:{stopHi:99}}}).trades[0];
 assert.match(short.reason,/Grafik zaman/);
});

test('upper #1 stop references the actual Pine calculation only on closed aligned upper candles',async()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),ctx=vm.createContext({});
 vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],ctx);
 const code=ctx.PINE_CATALOG.find(i=>i.id==='p_czf_vwap_mtf').code,pine={run:ctx.PusulaPine.run};
 const H=B.H,from=Date.UTC(2026,10,25),first=from-B.WARM12,to=from+5*24*H;
 const raw=Array.from({length:(to-first)/H},(_,i)=>{
  const t=first+i*H,p=100+7*Math.sin(i/61)+3*Math.cos(i/17)+2*Math.sin(i/6)+i/90;
  return [t,p-.2,p+.9,p-.8,p,75+i%21,t+H-1];
 });
 const opts={from,to,pair:'BTCUSDT',pine,code,rules:{chart:4,upper:12,avwapStop:'upper5'}};
 const h=(await B.prepareBacktest(raw,opts)).history.filter(r=>r.t>=from);
 assert.ok(h.some(r=>r.upperClosed&&Number.isFinite(r.stopUpperHi)));
 assert.ok(h.every(r=>r.upperClosed===(r.t%(12*H)===0)));
 const single=await B.backtest12(raw,opts);
 assert.ok(Number.isFinite(single.net));
});

test('Oto Test enumerates 255 effective combinations including the untouched baseline and 75% exits',()=>{
 const variants=B.autoStopVariants({chart:4,upper:12,partialPct:50});
 assert.equal(variants.length,255);
 assert.deepEqual(variants[0],{startStop:0,partialPct:0,remainderStop:2,avwapStop:'off'});
 assert.equal(new Set(variants.map(v=>JSON.stringify(v))).size,255);
 assert.ok(variants.some(v=>v.startStop===10&&v.partialPct===75&&v.remainderStop===3&&v.avwapStop==='upper10'));
 assert.ok(!variants.some(v=>v.startStop===2&&v.remainderStop>2));
 assert.ok(variants.some(v=>v.startStop===10&&v.partialPct===75&&v.remainderStop===5));
 const incompatible=B.autoStopVariants({chart:8,upper:12});
 assert.equal(incompatible.length,153);
 assert.ok(incompatible.every(v=>!v.avwapStop.startsWith('upper')));
});

test('Oto Test ranks comparable runs without mutating inputs and marks terminal losses',async()=>{
 const data=stopBars({4:{h:103,l:99,c:100},5:{l:96,c:97},19:{l:90,c:90}},1,{exitAt:20});
 const rules={chart:4,upper:12,partialPct:50,positionLimit:3};
 const saved=JSON.stringify([data,rules]);
 let progress;
 const rows=await B.autoReplay(data,rules,{from:0,to:20*B.H,size:100,pause:async()=>{},onProgress:(i,n)=>{progress=[i,n];}});
 assert.deepEqual(progress,[255,255]);
 assert.equal(JSON.stringify([data,rules]),saved);
 assert.equal(rows[0].n,0);
 assert.ok(rows[0].drawdown>=10);
 const result=rows.find(r=>r.startStop===10&&r.partialPct===75&&r.remainderStop===3&&r.avwapStop==='off');
 assert.equal(result.n,1);
 assert.ok(result.net>0);
 const controller=new AbortController();
 let rounds=0;
 await assert.rejects(B.autoReplay(data,rules,{from:0,to:20*B.H,signal:controller.signal,pause:async()=>controller.abort(),onProgress:()=>rounds++}),{name:'AbortError'});
 assert.equal(rounds,1);
});


test('a configured 5% remaining stop waits for partial profit and never loosens the initial long or short stop',()=>{
 assert.equal(B.stopSettings({remainderStop:'5'}).remainderStop,5);
 for(const side of [1,-1]){
  const armed=side===1?{4:{h:103,l:99},5:{l:94}}:{4:{l:97,h:101},5:{h:106}};
  const out=replayStop(armed,{startStop:10,partialPct:75,remainderStop:5},side);
  assert.equal(out.trades[0].exit,100-5*side);
  assert.equal(out.trades[0].partial.pct,75);
  const protectedOut=replayStop(armed,{startStop:3,partialPct:75,remainderStop:5},side);
  assert.equal(protectedOut.trades[0].exit,100-3*side);
  const notArmed=side===1?{4:{l:94}}:{4:{h:106}};
  assert.match(replayStop(notArmed,{startStop:10,partialPct:75,remainderStop:5},side).trades[0].reason,/SAT|AL/);
  assert.match(replayStop(armed,{startStop:10,partialPct:0,remainderStop:5},side).trades[0].reason,/SAT|AL/);
 }
});

test('a new configuration defaults to 50 positions but explicit existing limits stay unchanged',()=>{
 assert.equal(B.defaultPositionLimit,50);
 assert.equal(B.scanSettings().positionLimit,50);
 assert.equal(B.scanSettings({positionLimit:3}).positionLimit,3);
 assert.equal(B.scanSettings({positionLimit:12}).positionLimit,12);
 assert.equal(B.scanSettings({positionLimit:0}).positionLimit,50);
});

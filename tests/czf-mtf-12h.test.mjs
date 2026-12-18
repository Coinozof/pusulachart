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

test('CZF universe ranks USD-M candidates by traded volume, range or signed funding',()=>{
 const rows=[{symbol:'AAAUSDT',quoteVolume:'45',highPrice:'100',lowPrice:'90',lastFundingRate:'-0.03'},
 {symbol:'BBBUSDT',quoteVolume:'10',highPrice:'48',lowPrice:'20',lastFundingRate:'0.01'},
 {symbol:'CCCUSDT',quoteVolume:'40',highPrice:'21',lowPrice:'20',lastFundingRate:'0.04'},
 {symbol:'DDDUSDT',quoteVolume:'',highPrice:'',lowPrice:'',lastFundingRate:''}];
 const symbols=['AAAUSDT.P','BBBUSDT.P','CCCUSDT.P','DDDUSDT.P'];
 assert.deepEqual(B.rankPairs(symbols,rows,'volume',2),['AAAUSDT.P','CCCUSDT.P']);
 assert.deepEqual(B.rankPairs(symbols,rows,'volatility',1),['BBBUSDT.P']);
 assert.deepEqual(B.rankPairs(symbols,rows,'funding',4),['CCCUSDT.P','BBBUSDT.P','AAAUSDT.P']);
 assert.deepEqual(B.rankPairs(['BBBUSDT.P'],rows,'funding',25),['BBBUSDT.P']);
 assert.deepEqual(B.scanSettings({scanMetric:'random',scanLimit:999}),{scanMetric:'default',scanLimit:25});
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import vm from 'node:vm';
const html=read(new URL('../index.html',import.meta.url),'utf8');
const ctx=vm.createContext({performance,setTimeout,curSym:{d:8},isOriginalRevBotStudy:()=>false,isOriginalArsi:()=>false});
vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],ctx);
const item=ctx.PINE_CATALOG.find(x=>x.id==='s_gerar_range');
ctx.libraryDefaultById=new Map([[item.id,item]]);
const select=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
vm.runInContext(select('function labelPineOutput(','function pineRunInst(')+select('function gerarBacktestSignals(','function renderProMetrics('),ctx);
const prefs={gerarMargin:'pusula95',capital:100,orderSize:100,orderSizeType:'pct',direction:'both',commission:0,commissionType:'percent',longLev:1,shortLev:1,slippage:0,flipOnOpposite:true,pyramiding:1,currency:'USD',execTiming:'close'};
const rows=px=>px.map((x,i)=>{const p=Array.isArray(x)?x:[x,x,x,x];return {t:Date.UTC(2024,0,1)+i*864e5,o:p[0],h:p[1],l:p[2],c:p[3],v:10,confirmed:true}});
function run(candles,sigs,settings={},gerar=true){
 ctx.sp={...prefs,...settings};
 return ctx.simulatePortfolio(candles,0,sigs,sigs.map(v=>v===1?'AL':v===-1?'SAT':''),undefined,false,false,gerar);
}
const eq=(actual,want)=>assert.ok(Math.abs(actual-want)<1e-8,actual+' ≠ '+want);
test('GERAR zero equity stops without extra order, deposit, reset or invented close',()=>{
 const tape=rows([100,[100,200,100,200],200,250,225]);
 const result=run(tape,[-1,0,1,-1,1]);
 assert.equal(result.trades.length,1);
 eq(result.trades[0].balanceAfterClose,0);eq(result.net,-100);
 assert.equal(result.gerarExecution.entries,1);
 assert.equal(result.gerarExecution.capitalExhaustion.t,tape[1].t);
 assert.equal(result.gerarExecution.capitalExhaustion.reason,'Marjin Çağrısı');
 eq(result.gerarExecution.capitalExhaustion.balance,0);
 assert.ok(result.equityCurve.slice(1).every(x=>x.eq===0));
});
test('GERAR negative equity preserves loss and blocks new funded entries with 100 or 1000',()=>{
 for(const capital of [100,1000]){
  const tape=rows([100,[100,220,100,220],220,286,300]);
  const result=run(tape,[-1,0,1,-1,1],{capital});
  assert.equal(result.trades.length,1);
  eq(result.trades[0].notional,capital);eq(result.trades[0].balanceAfterClose,-capital*.2);
  eq(result.net,-capital*1.2);eq(result.gerarExecution.capitalExhaustion.balance,-capital*.2);
  assert.ok(result.equityCurve.slice(1).every(x=>Math.abs(x.eq+capital*.2)<1e-8));
  assert.equal(result.gerarExecution.entries,1);
  assert.equal(run(tape,[-1,0,1,-1,1],{capital},false).gerarExecution,undefined);
 }
});
test('GERAR percentage-sized positive accounts use current balance and preserve fees and risk options',()=>{
 const tape=rows([100,110,99,95,110]);
 const sigs=[1,-1,1,-1,1];
 const result=run(tape,sigs,{commission:.07});
 assert.equal(result.trades.length,5);
 for(let i=1;i<result.trades.length;i++){
  eq(result.trades[i].entryBalance,result.trades[i-1].balanceAfterClose);
  eq(result.trades[i].notional,result.trades[i].entryBalance);
  assert.ok(result.trades[i].qty>0);
 }
 eq(result.net,result.trades.reduce((sum,t)=>sum+t.net,0));
 assert.equal(result.gerarExecution.capitalExhaustion,null);
 // A loss caused only after fees also stops; no negative quantity.
 const feeStop=run(rows([100,[100,200,100,200],200,210,205]),[-1,0,1,-1,1],{commission:.07});
 assert.equal(feeStop.trades.length,1);eq(feeStop.trades[0].fees,.21);eq(feeStop.trades[0].balanceAfterClose,-.21);
 assert.equal(feeStop.gerarExecution.capitalExhaustion.reason,'Marjin Çağrısı');
});
test('GERAR respects next-open selection: no fill before a confirmed signal or after exhaustion',()=>{
 const tape=rows([100,110,[110,220,100,220],200,210,205]);
 const result=run(tape,[-1,0,1,-1,1,0],{execTiming:'next_open'});
 assert.equal(result.trades.length,1);assert.equal(result.trades[0].entryIdx,1);
 eq(result.trades[0].entryPrice,110);eq(result.gerarExecution.capitalExhaustion.balance,0);
 assert.equal(result.gerarExecution.capitalExhaustion.t,tape[2].t);
});
test('GERAR Pine v5 ignores temporary adverse wick, respects TP/SL, and flips with positive realized equity',()=>{
 const tape=rows([100,[100,250,90,90],90,100,95]);
 const result=run(tape,[-1,0,1,-1,1],{gerarMargin:'pine5'});
 assert.equal(result.gerarExecution.marginMode,'pine5');
 assert.equal(result.marginCalls.length,0);
 assert.equal(result.trades[0].exitIdx,2);
 eq(result.trades[0].balanceAfterClose,110);eq(result.trades[1].notional,110);
 assert.equal(result.gerarExecution.capitalExhaustion,null);
 const legacy=run(tape,[-1,0,1,-1,1],{gerarMargin:'pusula95'});
 assert.equal(legacy.trades.length,1);assert.equal(legacy.trades[0].exitIdx,1);
 assert.equal(legacy.gerarExecution.marginMode,'pusula95');
 const stop=run(tape,[-1,0,1,-1,1],{gerarMargin:'pine5',slPct:10});
 eq(stop.trades[0].exitPrice,110);assert.equal(stop.trades[0].reason,'Zarar Durdur (SL)');
});
test('GERAR Pine v5 realizes deficit only on actual exit, then stops (100/1000/zero)',()=>{
 for(const capital of [100,1000]){
  for(const exitPrice of [200,220]){
   const tape=rows([100,[100,300,100,250],exitPrice,200,220]);
   const result=run(tape,[-1,0,1,-1,1],{gerarMargin:'pine5',capital});
   assert.equal(result.trades.length,1);assert.equal(result.marginCalls.length,0);
   assert.equal(result.trades[0].exitIdx,2);
   eq(result.trades[0].balanceAfterClose,capital*(2-exitPrice/100));
   eq(result.equityCurve[1].eq,-capital*.5);
   assert.equal(result.gerarExecution.capitalExhaustion.t,tape[2].t);
   assert.equal(result.gerarExecution.capitalExhaustion.reason,'AL');
   eq(result.gerarExecution.capitalExhaustion.balance,result.trades[0].balanceAfterClose);
  }
 }
});
test('GERAR exactly the original chart AL/SAT; no pre-range, open bar, or other labels',()=>{
 const tape=rows([1,2,3,4,5,6]);
 const out={shapes:[{i:0,title:'Buy Signal'},{i:1,title:'Buy Signal'},{i:2,title:'Sell Signal'},{i:3,title:'irrelevant',text:'AL'},{i:5,title:'Sell Signal'}]};
 tape[5].confirmed=false;
 const actual=ctx.gerarBacktestSignals(out,tape,1,b=>b.confirmed);
 assert.deepEqual(Array.from(actual.sigs),[0,1,-1,0,0,0]);
 assert.equal(actual.found,2);
 assert.throws(()=>ctx.gerarBacktestSignals({err:'bad'},tape,1,b=>b.confirmed),/bad/);
 assert.match(html,/isOriginalGerar\(selected\?\.item\)/);
 assert.match(html,/\$\{gerar\?'<p .* gerçekleşen zarar korunur/);
});
const path=process.env.GERAR_BITSTAMP_FIXTURE;
test('GERAR daily Bitstamp reproduction: fifth loss stops, source signals continue, deficit preserved', {skip:!path},()=>{
 const tape=JSON.parse(read(path,'utf8')).slice(0,400).map(([t,o,h,l,c,v])=>({t,o,h,l,c,v,confirmed:true,closeTime:t+864e5}));
 const out=ctx.PusulaPine.run(item.code,tape,{tf:'1D',sym:'BTCUSD',lastConfirmed:true});
 const view=ctx.labelPineOutput(out,item);
 const ex=ctx.gerarBacktestSignals(view,tape,0,b=>b.confirmed);
 const old=run(tape,Array.from(ex.sigs),{capital:1000,commission:.07},false);
 const then=run(tape,Array.from(ex.sigs),{capital:1000,commission:.07},true);
 assert.equal(old.trades.length,5);assert.equal(then.trades.length,5);assert.ok(ex.found>5);
 assert.equal(then.gerarExecution.entries,5);
 assert.deepEqual(then.trades.map(t=>[t.dir,t.entryT,t.exitT,t.net,t.balanceAfterClose]),old.trades.map(t=>[t.dir,t.entryT,t.exitT,t.net,t.balanceAfterClose]));
 assert.ok(then.trades[4].balanceAfterClose<0);
 assert.equal(then.gerarExecution.capitalExhaustion.balance,then.trades[4].balanceAfterClose);
 assert.equal(then.gerarExecution.capitalExhaustion.t,Date.UTC(2011,10,25));
 assert.equal(then.gerarExecution.capitalExhaustion.reason,'Marjin Çağrısı');
 assert.ok(then.trades.every(t=>t.qty>0));
 eq(then.net,then.trades.reduce((s,t)=>s+t.net,0));
});

test('GERAR daily Bitstamp: Pine v5 default ignores 25 Nov wick, persists sixth funded entry', {skip:!path},()=>{
 const tape=JSON.parse(read(path,'utf8')).slice(0,400).map(([t,o,h,l,c,v])=>({t,o,h,l,c,v,confirmed:true,closeTime:t+864e5}));
 const out=ctx.PusulaPine.run(item.code,tape,{tf:'1D',sym:'BTCUSD',lastConfirmed:true});
 const ex=ctx.gerarBacktestSignals(ctx.labelPineOutput(out,item),tape,0,b=>b.confirmed);
 const a=run(tape,Array.from(ex.sigs),{capital:1000,commission:.07,gerarMargin:'pusula95'});
 const d=run(tape,Array.from(ex.sigs),{capital:1000,commission:.07,gerarMargin:undefined});
 assert.equal(a.trades.length,5);
 assert.ok(d.trades.length>5);
 assert.equal(d.gerarExecution.marginMode,'pine5');
 assert.equal(d.marginCalls.length,0);
 assert.equal(d.trades[4].entryT,a.trades[4].entryT);
 assert.ok(d.trades[4].exitT>a.trades[4].exitT);
 assert.ok(d.trades[4].balanceAfterClose>0);
 eq(d.trades[5].notional,d.trades[4].balanceAfterClose);
 assert.ok(d.trades.every(x=>x.entryBalance>0&&x.qty>0));
 console.log('Functional replay: Pusula',a.gerarExecution,'Pine v5',d.gerarExecution,'sixth',d.trades[5].entryT,d.trades[5].notional);
});

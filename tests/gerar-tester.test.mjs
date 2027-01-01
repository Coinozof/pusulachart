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
const prefs={capital:100,orderSize:100,orderSizeType:'pct',direction:'both',commission:0,commissionType:'percent',longLev:1,shortLev:1,slippage:0,flipOnOpposite:true,pyramiding:1,currency:'USD',execTiming:'close'};
const rows=px=>px.map((x,i)=>{const p=Array.isArray(x)?x:[x,x,x,x];return {t:Date.UTC(2024,0,1)+i*864e5,o:p[0],h:p[1],l:p[2],c:p[3],v:10,confirmed:true}});
function run(candles,sigs,settings={},gerar=true){
 ctx.sp={...prefs,...settings};
 return ctx.simulatePortfolio(candles,0,sigs,sigs.map(v=>v===1?'AL':v===-1?'SAT':''),undefined,false,false,gerar);
}
const eq=(actual,want)=>assert.ok(Math.abs(actual-want)<1e-8,actual+' ≠ '+want);
test('GERAR exactly zero balance still opens using initial capital; no deposit',()=>{
 const tape=rows([100,[100,200,100,200],200,250,225]);
 const result=run(tape,[-1,0,1,-1,1]);
 const [a,b,c,d]=result.trades;
 assert.equal(a.balanceAfterClose,0);
 eq(a.net,-100);
 eq(b.entryBalance,0);eq(b.notional,100);eq(b.sizingBase,100);
 assert.equal(b.virtualSizing,true);eq(b.balanceAfterClose,25);
 eq(c.notional,25);assert.equal(c.virtualSizing,false);eq(c.balanceAfterClose,27.5);
 eq(d.notional,27.5);eq(result.net,-72.5);
 assert.equal(result.gerarExecution.fallbackEntries,1);
});
test('GERAR negative balance continues, repays debt in the ledger, then uses positive balance',()=>{
 for(const capital of [100,1000]){
  const tape=rows([100,[100,220,100,220],220,286,300]);
  const result=run(tape,[-1,0,1,-1,1],{capital});
  const [a,b,c,d]=result.trades;
  eq(a.balanceAfterClose,-capital*.2);
  eq(b.entryBalance,-capital*.2);eq(b.sizingBase,capital);eq(b.notional,capital);
  eq(b.net,capital*.3);eq(b.balanceAfterClose,capital*.1);
  assert.equal(b.virtualSizing,true);assert.equal(b.dir,1);
  eq(c.entryBalance,capital*.1);eq(c.notional,capital*.1);assert.equal(c.dir,-1);
  assert.equal(c.virtualSizing,false);
  assert.ok(d.notional>0);
  eq(result.net,result.trades.reduce((sum,t)=>sum+t.net,0));
  eq(result.equityCurve[1].eq,-capital*.2);
  assert.equal(result.gerarExecution.fallbackEntries,1);
  const other=run(tape,[-1,0,1,-1,1],{capital},false);
  assert.equal(other.trades.length,1);eq(other.net,-capital*1.2);
  assert.equal(other.gerarExecution,undefined);
 }
});
test('GERAR preserves selected fees, percentage mode and negative K/Z, without affecting other order modes',()=>{
 const tape=rows([100,[100,200,100,200],200,210,205]);
 const result=run(tape,[-1,0,1,-1,1],{commission:.07});
 const [a,b,c,d]=result.trades;
 eq(a.fees,.21);eq(a.balanceAfterClose,-.21);
 eq(b.notional,100);eq(b.fees,.1435);eq(b.balanceAfterClose,4.6465);
 eq(c.notional,b.balanceAfterClose);eq(result.net,result.trades.reduce((s,t)=>s+t.net,0));
 assert.equal(result.gerarExecution.fallbackEntries,1);
 assert.equal(run(tape,[-1,0,1,-1,1],{commission:.07,orderSizeType:'cash'}).trades.length,1);
 const allNegative=run(rows([100,[100,220,100,220],220,200,225,230]),[-1,0,1,-1,1,0],{commission:.05});
 assert.ok(allNegative.trades.slice(1).every(t=>t.notional===100&&t.virtualSizing===true));
 assert.ok(allNegative.equityCurve.at(-1).eq<0);
 eq(allNegative.net,allNegative.trades.reduce((s,t)=>s+t.net,0));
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
 assert.match(html,/\$\{gerar\?'<p .* Birikmiş zarar silinmez/);
});
const path=process.env.GERAR_BITSTAMP_FIXTURE;
test('GERAR daily Bitstamp reproduction: fifth loss, sixth entry uses same initial sizing, deficit remains', {skip:!path},()=>{
 const tape=JSON.parse(read(path,'utf8')).slice(0,400).map(([t,o,h,l,c,v])=>({t,o,h,l,c,v,confirmed:true,closeTime:t+864e5}));
 const out=ctx.PusulaPine.run(item.code,tape,{tf:'1D',sym:'BTCUSD',lastConfirmed:true});
 const view=ctx.labelPineOutput(out,item);
 const ex=ctx.gerarBacktestSignals(view,tape,0,b=>b.confirmed);
 const old=run(tape,Array.from(ex.sigs),{capital:1000,commission:.07},false);
 assert.equal(old.trades.length,5);
 const then=run(tape,Array.from(ex.sigs),{capital:1000,commission:.07},true);
 assert.ok(then.trades.length>5);
 assert.deepEqual(then.trades.slice(0,5).map(t=>[t.dir,t.entryT,t.exitT,t.net,t.balanceAfterClose]),old.trades.map(t=>[t.dir,t.entryT,t.exitT,t.net,t.balanceAfterClose]));
 assert.ok(then.trades[4].balanceAfterClose<0);
 assert.equal(then.trades[5].notional,1000);
 assert.equal(then.trades[5].entryBalance,then.trades[4].balanceAfterClose);
 assert.equal(then.trades[5].virtualSizing,true);
 assert.ok(then.trades.every(t=>t.qty>0));
 eq(then.net,then.trades.reduce((s,t)=>s+t.net,0));
});

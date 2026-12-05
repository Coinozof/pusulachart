import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createContext,runInContext} from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const context=createContext({});
runInContext(html.slice(html.indexOf('var PusulaPine'),html.indexOf('/* ===== Gösterge kataloğu:')),context);
const {run,groupStrategyIntrabars}=context.PusulaPine;
const hour=3600e3, start=Date.UTC(2026,9,5);
const candle=(index,o,h=o,l=o,c=o,options={})=>({
  t:start+index*hour,closeTime:start+(index+1)*hour,o,h,l,c,v:10,confirmed:true,...options
});
const strategy=(body,settings='')=>'//@version=6\nstrategy("Fixture"'+settings+')\n'+body.trim();
function simulate(rows,body,{settings='',...options}={}){
  const out=run(strategy(body,settings),rows,{tf:'60',sym:'TEST',lastConfirmed:true,mintick:.25,
    strategyRange:{from:rows[0].t,until:rows.at(-1).closeTime},...options});
  assert.equal(out.err,null);
  return out;
}
const trades=out=>Array.from(out.strat.trades,trade=>[trade.e,trade.x,trade.ep,trade.xp,trade.q,trade.reason]);
const fills=out=>Array.from(out.orderAlerts,order=>[order.i,order.action,order.price,order.qty,order.phase]);
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);
const bracket=`
if bar_index == 0
    strategy.entry("Long", strategy.long)
    strategy.exit("Protect", "Long", stop=90, limit=110)`;

test('market orders fill on the following open by default and at close when configured',()=>{
  const rows=[candle(0,100,104,99,103),candle(1,108,111,107,109),candle(2,112)];
  const body=`
if bar_index == 0
    strategy.entry("Long", strategy.long, qty=2)
if bar_index == 1
    strategy.close("Long")`;
  const config={strategyConfig:{slippage:2}};
  const next=simulate(rows,body,config);
  assert.deepEqual(fills(next),[[1,'buy',108.5,2,'open'],[2,'sell',111.5,2,'open']]);
  const same=simulate(rows,body,{...config,settings:', process_orders_on_close=true'});
  assert.deepEqual(fills(same),[[0,'buy',103.5,2,'close'],[1,'sell',108.5,2,'close']]);
});

test('gaps fill stop and limit entries at eligible opens with their corresponding cost rules',()=>{
  const rows=[candle(0,100),candle(1,108,114,105,112)];
  const stop=simulate(rows,'if bar_index == 0\n    strategy.entry("Buy", strategy.long, stop=104)',{strategyConfig:{slippage:3}});
  assert.deepEqual(fills(stop),[[1,'buy',108.75,1,'open']]);
  const limit=simulate(rows,'if bar_index == 0\n    strategy.entry("Sell", strategy.short, limit=104)',{strategyConfig:{slippage:3}});
  assert.deepEqual(fills(limit),[[1,'sell',108,1,'open']]);
});

test('gapped exits use the gap open and apply slippage only to stops',()=>{
  const rows=[candle(0,100),candle(1,100,106,95,103),candle(2,85,112,81,106)];
  const stopped=simulate(rows,bracket,{strategyConfig:{slippage:2}});
  assert.deepEqual(trades(stopped),[[1,2,100.5,84.5,1,'stop']]);
  const target=simulate([...rows.slice(0,2),candle(2,116,119,80,99)],bracket,{strategyConfig:{slippage:2}});
  assert.deepEqual(trades(target),[[1,2,100.5,116,1,'limit']]);
});

test('the nearer extreme leads on bars that hit both protection levels',()=>{
  const highFirst=simulate([candle(0,100),candle(1,105,112,85,99)],bracket);
  assert.deepEqual(trades(highFirst),[[1,1,105,110,1,'limit']]);
  const lowFirst=simulate([candle(0,100),candle(1,94,112,85,100)],bracket);
  assert.deepEqual(trades(lowFirst),[[1,1,94,90,1,'stop']]);
  const short=bracket.replace('strategy.long','strategy.short').replace('stop=90, limit=110','stop=110, limit=90');
  const tied=simulate([candle(0,100),candle(1,100,115,85,99)],short);
  assert.deepEqual(trades(tied),[[1,1,100,110,-1,'stop']]);
});

test('an exit cannot fill from a price visited before the entry in the same candle',()=>{
  const body=bracket.replace('strategy.long)','strategy.long, limit=94)').replace('stop=90, limit=110','limit=108');
  const rows=[candle(0,100),candle(1,100,108,90,100),candle(2,107,109,103,107)];
  assert.deepEqual(trades(simulate(rows,body)),[[1,2,94,108,1,'limit']]);
});

test('stop-limit activates first and can fill later on the same candle or wait for the next',()=>{
  const body='if bar_index == 0\n    strategy.entry("StopLimit", strategy.long, stop=106, limit=96)';
  const afterTrigger=simulate([candle(0,100),candle(1,103,108,94,100)],body);
  assert.deepEqual(fills(afterTrigger),[[1,'buy',96,1,'intrabar']]);
  const beforeTrigger=simulate([candle(0,100),candle(1,97,110,94,101),candle(2,95)],body);
  assert.deepEqual(fills(beforeTrigger),[[2,'buy',95,1,'open']]);
});

test('limit verification requires the extra ticks and fills the original limit',()=>{
  const rows=[candle(0,105),candle(1,103,108,100,107),candle(2,98,110,96,105)];
  const body='if bar_index == 0\n    strategy.entry("Limit", strategy.long, limit=100)';
  const plain=simulate(rows,body);
  assert.deepEqual(fills(plain),[[1,'buy',100,1,'intrabar']]);
  const verified=simulate(rows,body,{settings:', backtest_fill_limits_assumption=2, slippage=4'});
  assert.deepEqual(fills(verified),[[2,'buy',100,1,'open']]);
  assert.equal(verified.strat.limitTicks,2);
});

test('partial exits reserve quantities and leave the remaining position for its own target',()=>{
  const out=simulate([candle(0,100),candle(1,100,114,99,108),candle(2,120)],`
if bar_index == 0
    strategy.entry("Long", strategy.long, qty=4)
    strategy.exit("Partial", "Long", limit=110, qty_percent=25)
    strategy.exit("Rest", "Long", limit=118)`);
  assert.deepEqual(trades(out),[[1,1,100,110,1,'limit'],[1,2,100,120,3,'limit']]);
  assert.equal(out.strat.pos,0);
});

test('strategy.order nets size while entry reversal uses only one commission per fill',()=>{
  const rows=[candle(0,100),candle(1,110),candle(2,105)];
  const entry='if bar_index == 0\n    strategy.entry("Long", strategy.long, qty=3)\nif bar_index == 1\n    ';
  const partial=simulate(rows,entry+'strategy.order("Reduce", strategy.short, qty=1)');
  assert.equal(partial.strat.pos,2);
  assert.deepEqual(trades(partial),[[1,2,110,105,1,'order']]);
  const reverse=simulate(rows,entry+'strategy.entry("Short", strategy.short, qty=3)',{
    settings:', commission_type=strategy.commission.cash_per_order, commission_value=5'
  });
  assert.equal(reverse.strat.pos,-3);
  assert.deepEqual(fills(reverse),[[1,'buy',110,3,'open'],[2,'sell',105,6,'open']]);
  near(reverse.strat.trades[0].fees,7.5);
  near(reverse.strat.open.pnl,-7.5);
});

test('net trade results include entry and exit commission, slippage and estimated funding',()=>{
  const out=simulate([candle(0,100),candle(1,110),candle(2,120)],`
if bar_index == 0
    strategy.entry("Long", strategy.long, qty=2)
if bar_index == 1
    strategy.close("Long")`,{strategyConfig:{capital:5000,slippage:2,commission:1,funding:0.2}});
  assert.deepEqual(trades(out),[[1,2,110.5,119.5,2,'close']]);
  near(out.strat.commission,4.60);
  near(out.strat.funding,0.442);
  near(out.strat.realized,12.958);
  near(out.strat.net,12.958);
  near(out.strat.eq.at(-1),5012.958);
});

test('cancellation clears an activated stop-limit and immediate close uses the signal candle close',()=>{
  const cancelled=simulate([candle(0,100),candle(1,97,110,94,101),candle(2,95)],`
if bar_index == 0
    strategy.entry("CancelMe", strategy.long, stop=106, limit=96)
if bar_index == 1
    strategy.cancel("CancelMe")`);
  assert.deepEqual(fills(cancelled),[]);
  const immediate=simulate([candle(0,100),candle(1,103,112,101,110),candle(2,106)],`
if bar_index == 0
    strategy.entry("Long", strategy.long, qty=2)
if bar_index == 1
    strategy.close("Long", qty=1, immediately=true)`);
  assert.deepEqual(fills(immediate),[[1,'buy',103,2,'open'],[1,'sell',110,1,'close']]);
  assert.equal(immediate.strat.pos,1);
});

test('complete reconciled intrabars can reverse the OHLC outcome, and missing or mismatched parts fall back',()=>{
  const parents=[candle(0,100),candle(1,105,112,85,99)];
  const open=parents[1].t;
  const first=candle(1,105,106,85,94,{t:open,closeTime:open+hour/2});
  const second=candle(1,94,112,94,99,{t:open+hour/2,closeTime:open+hour});
  const full=groupStrategyIntrabars(parents,[first,second],3600,1800,.25);
  assert.equal(full.size,1);
  const out=simulate(parents,bracket,{intrabarFills:full});
  assert.deepEqual(trades(out),[[1,1,105,90,1,'stop']]);
  assert.equal(out.strat.execution.intrabar,1);
  assert.equal(out.strat.execution.ohlc,1);
  for(const source of [[first],[first,{...second,h:113}],[first,{...second,confirmed:false}],[parents[1]]]){
    const incomplete=groupStrategyIntrabars(parents,source,3600,1800,.25);
    assert.equal(incomplete.size,0);
    assert.deepEqual(trades(simulate(parents,bracket,{intrabarFills:incomplete})),[[1,1,105,110,1,'limit']]);
  }
});

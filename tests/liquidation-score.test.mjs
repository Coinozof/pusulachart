import {test} from 'node:test';
import assert from 'node:assert/strict';
import { WEEK_MS, usdMExecutedLiquidation, scoreLiquidationReversal as score } from '../liquidation-score.mjs';
const H = 3600000, open = 2 * WEEK_MS, start = open - WEEK_MS;
const make = (time, observedUsdt, extras={}) => ({symbol:'BTCUSDT', time, price:100, side:'long', observedUsdt, key:''+time, ...extras});
const history = Array.from({length: 20}, (_, i) => make(start+i*H+1, 100));
const args = {events:history, coverage:[[start,open+H]],symbol:'BTCUSDT',direction:'long',barOpen:open,barClose:open+H,zoneLow:95,zoneHigh:105,reclaimed:true};
test('scales a reclaimed same-zone burst against prior observed week', () => {
  for (const [amount, stars] of [[40,1], [150,2], [300,3]]) {
    const result = score({...args,events:[...history,make(open+123,amount)]});
    assert.equal(result.stars,stars);
    assert.equal(result.fraction,amount/2000);
  }
});
test('no fabricated score on feed gaps, open-ended coverage, or absent reclaim', () => {
  const events=[...history,make(open+20,300)];
  for (const extra of [{coverage:[[start,open],[open+1,open+H]]},{coverage:[[start,open+H-1]]},{reclaimed:false},{direction:'short'}]) {
    assert.equal(score({...args,events,...extra}),null);
  }
});
test('ignores future, out-of-zone, foreign, opposite, and duplicate events', () => {
  const x=make(open+1,40);
  assert.equal(score({...args,events:[...history,x,x,make(open+2,99999,{price:150}),make(open+3,99999,{symbol:'ETHUSDT'}),make(open+4,99999,{side:'short'}),make(open+H,99999)]}).observedUsdt,40);
});
test('estimates reported fill notional using last executed quantity, never full order size', () => {
  const raw={e:'forceOrder',o:{s:'BTCUSDT',S:'SELL',X:'PARTIALLY_FILLED',T:open,ap:'100',l:'2',q:'999',z:'3'}};
  const result=usdMExecutedLiquidation(raw,'BTCUSDT',open);
  assert.equal(result.side,'long'); assert.equal(result.observedUsdt,200);
  assert.equal(usdMExecutedLiquidation(raw,'ETHUSDT',open),null);
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const app = readFileSync(new URL('../index.html',import.meta.url),'utf8');
const start = app.indexOf('function acceptSpotBar(');
const end = app.indexOf('function startWS(',start);
assert.ok(start>=0 && end>start,'embedded Spot candle functions exist');
const handlers = app.slice(start,end);

const step = 300_000;
const candle = (index,c,confirmed) => ({t:index*step,closeTime:(index+1)*step,c,confirmed});
function chart(last) {
  const state = createContext({
    bars:[last],curTf:{ms:step},pendingSpotBar:null,marketFeedOnline:true,
    pineBarCloseTime:bar=>bar.closeTime,
    marketUnavailableMessage:()=> 'Eksik mumlar',
    showMarketChartStatus:message=>{ state.status = message; }
  });
  runInContext(handlers,state);
  return state;
}

test('buffers the live candle and resumes only after contiguous REST pages',()=>{
  const initial = candle(0,100,false);
  const state = chart(initial);
  assert.equal(state.acceptSpotBar(candle(4,444,false)),false);
  assert.equal(state.marketFeedOnline,false);
  assert.equal(state.acceptSpotBar(candle(4,445,false)),false);
  assert.equal(state.acceptSpotBar(candle(3,333,true)),false);
  assert.equal(state.bars.length,1);

  assert.equal(state.reconcileSpotTail([candle(1,111,true)],initial,state.curTf),false);
  assert.equal(state.bars.length,1);
  assert.equal(state.reconcileSpotTail([candle(0,101),candle(1,111),candle(2,222)],initial,state.curTf),false);
  assert.equal(state.bars[0].c,101);
  assert.equal(state.bars[0].confirmed,true);
  assert.equal(state.pendingSpotBar.c,445);

  const last = state.bars.at(-1);
  assert.equal(state.reconcileSpotTail([candle(2,222),candle(3,333),candle(4,440)],last,state.curTf),true);
  assert.equal(state.pendingSpotBar,null);
  assert.deepEqual(state.bars.map(row=>row.c),[101,111,222,333,445]);
});

test('repairs the preceding close when the next candle already arrived',()=>{
  const initial = candle(0,100,false);
  const state = chart(initial);
  assert.equal(state.acceptSpotBar(candle(1,111,false)),false);
  assert.equal(state.reconcileSpotTail([candle(0,101)],initial,state.curTf),true);
  assert.deepEqual(state.bars.map(row=>[row.c,row.confirmed]),[[101,true],[111,false]]);
});

test('rejects a late open update and preserves a newer WebSocket candle during polling',()=>{
  const initial = candle(0,100,false);
  const state = chart(initial);
  state.acceptSpotBar(candle(0,104,true));
  assert.equal(state.acceptSpotBar(candle(0,103,false)),false);
  assert.equal(state.reconcileSpotTail([candle(0,102)],initial,state.curTf),true);
  assert.equal(state.bars[0].c,104);
  assert.equal(state.bars[0].confirmed,true);
});

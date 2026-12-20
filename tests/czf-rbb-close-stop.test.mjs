import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const context=createContext({});
runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],context);
const {PusulaPine:pine,PINE_CATALOG:catalog}=context;
const ids=['p_czf_makine_rbb_vwap','p_czf_vwap_mtf','p_czf_vwap_fib','s_czf_makine_rbb_vwap'];
const ts=Date.UTC(2026,0,1);
const bars=(values,mirror=false)=>values.map(([o,h,l,c],i)=>({t:ts+i*3600000,confirmed:true,
  o:mirror?200-o:o,h:mirror?200-l:h,l:mirror?200-h:l,c:mirror?200-c:c,v:100}));
const setup=[[98,99,95,96],[96,99.8,96,99],[99,102,98,101]];
const continuation=[[101,103,101,102],[102,104,102,103]];
const crosses=[92,96,91,94]; // Bullish candle can still close below the anchor low.
const hits=(out,title)=>Array.from(out.plots.find(x=>x.title===title).v).flatMap((v,i)=>v===1?[i]:[]);
const run=(code,fixture,lastConfirmed=true)=>{const out=pine.run(code,fixture,{tf:'60',sym:'BINANCE:BTCUSDT',lastConfirmed,compatV6:true});assert.equal(out.err,null);return out;};
for(const id of ids) {
  const item=catalog.find(x=>x.id===id);
  const src=item.code;
  const helpers=src.slice(src.indexOf('var array<box> bearBoxes'),src.indexOf('ph = ta.pivothigh'));
  const scan=src.slice(src.indexOf('// Only pivots known'),src.indexOf('msbGetHigh'));
  const scanEnd=scan.indexOf('f_removeBullRBB(i, true)')+'f_removeBullRBB(i, true)'.length;
  assert.ok(scanEnd>1000);
  const signalCode=(newer=true,body='Fitil dahil')=>[`//@version=6
indicator("RBB fixture")
bool includeInter = true
int bearHHMinBars = 1
int bearHHMaxBars = 100
int bearLHMinBars = 1
int bearLHMaxBars = 100
int bullHLMinBars = 1
int bullHLMaxBars = 100
int bullLLMinBars = 1
int bullLLMaxBars = 100
int searchLimit = 20
int zoneLength = 90
int rbbDisplayBars = 90
int rbbConfirmBars = 2
bool rbbShowZones = true
string blockRange = "${body}"
color bearColor = color.orange
color bullColor = color.green
color purpleColor = color.purple
color softBlue = color.blue
color softRed = color.red
color grayColor = color.gray
color rbbBullFill = color.green
color rbbBearFill = color.red
float lastHH = 110
float lastHL = 100
float lastLH = 100
float lastLL = 90
int lastHHBar = ${newer?-2:0}
int lastLLBar = ${newer?-2:0}
int lastLHBar = -1
int lastHLBar = -1`,helpers,scan.slice(0,scanEnd),'plot(rawBuySignal ? 1 : 0,"buy")','plot(rawSellSignal ? 1 : 0,"sell")'].join('\n');
  for(const reverse of [false,true])test(id+' '+(reverse?'LONG':'SHORT')+' uses the confirmed break, later wick-boundary close and never promoted OB',()=>{
    const side=reverse?'buy':'sell', opposite=reverse?'sell':'buy';
    const code=signalCode();
    const closed=run(code,bars([...setup,crosses],reverse));assert.deepEqual(hits(closed,side),[3]);assert.deepEqual(hits(closed,opposite),[]);
    assert.deepEqual(hits(run(code,bars([...setup,crosses],reverse),false),side),[]);
    const delayed=run(signalCode(true,'Sadece gövde'),bars([...setup,[99,100,94,95],[96,98,95,95.5],crosses],reverse));
    assert.deepEqual(hits(delayed,side),[5]); // equality and a mere wick are not a close beyond the source candle.
    const doji=run(code,bars([setup[0],[98,99.8,97,98],setup[2],crosses],reverse));
    assert.deepEqual(hits(doji,side),[]);
    assert.deepEqual(hits(run(signalCode(false),bars([...setup,crosses],reverse)),side),[]); // newest HH/LL overrides older HL/LH
    const ob=run(code,bars([...setup,...continuation,crosses],reverse));
    assert.deepEqual(hits(ob,side),[]);
    assert.ok(ob.boxes.some(x=>x.text===(reverse?'BEAR-OB':'BULL OB')));
    const full=run(src,bars([...setup,...continuation,crosses],reverse));
    assert.equal(full.err,null);
  });
  for(const reverse of [false,true])test(id+' closes a stopped position without manufacturing an opposite signal',()=>{
    const strat=id.startsWith('s_');
    const start=src.indexOf('var float activeRbbTop'),end=src.indexOf(strat?'plotshape(stoppedLong':'// Dinamik alarm',start);
    const engine=src.slice(start,end);
    const code=[
      '//@version=6',strat?'strategy("Stop fixture",process_orders_on_close=true,pyramiding=0)':'indicator("Stop fixture")',
      'bool rawBuySignal = '+(reverse?'false':'bar_index == 0'),
      'bool rawSellSignal = '+(reverse?'bar_index == 0':'false'),
      'float rawBuyRbbTop = 105','float rawBuyRbbBottom = 95','float rawSellRbbTop = 105','float rawSellRbbBottom = 95',
      engine,'plot(triggeredBuy ? 1 : 0,"buy")','plot(triggeredSell ? 1 : 0,"sell")',
      'plot(stoppedLong ? 1 : 0,"stop-buy")','plot(stoppedShort ? 1 : 0,"stop-sell")'
    ].join('\n');
    const sample=bars([[100,110,90,100],[100,110,90,95],[100,110,90,94]],reverse);
    const out=run(code,sample);
    assert.deepEqual(hits(out,reverse?'sell':'buy'),[0]);
    assert.deepEqual(hits(out,reverse?'buy':'sell'),[]);
    assert.deepEqual(hits(out,reverse?'stop-sell':'stop-buy'),[2]);
    assert.deepEqual(hits(run(code,sample,false),reverse?'stop-sell':'stop-buy'),[]);
    const gated=code.replace(reverse?'bool rawBuySignal = false':'bool rawSellSignal = false',
      reverse?'bool rawBuySignal = bar_index == 2':'bool rawSellSignal = bar_index == 2');
    const confirmedFlip=run(gated,sample);
    assert.deepEqual(hits(confirmedFlip,reverse?'buy':'sell'),[2]);
    assert.deepEqual(hits(confirmedFlip,reverse?'stop-sell':'stop-buy'),[]);
    assert.deepEqual(hits(run(gated,sample,false),reverse?'buy':'sell'),[]);

  });
}

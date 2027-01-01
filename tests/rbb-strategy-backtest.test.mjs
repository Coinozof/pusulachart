import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const read = path => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
const html = read('../index.html'), chart = read('../bot-chart-tools.js');
const pick = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const ctx = vm.createContext({ performance, setTimeout, Date, window: {} });
vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1], ctx);
const item = ctx.PINE_CATALOG.find(x => x.id === 'p_czf_liq_next');
ctx.libraryDefaultById = new Map([[item.id, item]]);
vm.runInContext(pick(html, 'const REV_BOT_SIGNAL_INPUTS=', 'function czfPineOptions('), ctx);
vm.runInContext(pick(chart, 'function revProjected(', 'const revProjectionCache'), ctx);
const day = 86400000;
const candles = JSON.parse(read('rev-czf-btc-usdm-daily-2022-2026.json')).map(([t,o,h,l,c,v]) => ({t,o,h,l,c,v,confirmed:true}));
const compiled = bars => ctx.PusulaPine.run(item.code, bars, {
  tf:'1D', sym:'BINANCE:BTCUSDT.P', compatV6:true, lastConfirmed:true, inputs:ctx.revBotChartInputs(item,{})
});
const output = compiled(candles);
assert.ifError(output.err);
const marks = ctx.revProjected(output,candles,day);
const entries = marks.filter(m => m.kind === 'entry');
const reset = () => ({ signalPair:'long_short', capital:100, direction:'both', orderSizeType:'pct', orderSize:100,
  pyramiding:1, flipOnOpposite:true, commission:0.05, longLev:1, shortLev:1, execTiming:'close', currency:'USD' });
const ui = {};
const el = id => ui[id] ??= { value:'', dataset:{}, replaceChildren(option) { this.value = option.value; } };
const noop = () => {};
Object.assign(ctx, {
  window:{ __pcRevProjected:ctx.revProjected }, Option:class {constructor(label,value) {this.label=label;this.value=value;}},
  $:el, bars:candles, pineRunInst:()=>output, btStrategies:()=>[{item, inst:{uid:'rbb'}}],
  curTf:{ms:day,k:'1G'}, curSym:{s:'BTCUSDT.P',d:1}, state:{tfKey:'1G'}, sp:reset(), proResult:null, proHover:-1,
  saveSp:noop, renderProMetrics:noop, renderProLegend:noop, renderProTrades:noop, renderProStats:noop,
  applyStratViewTab:noop, paintProCurve:noop, fmtDateShort:String
});
vm.runInContext(pick(html,'function pineBarCloseTime(', 'function pineBarConfirmed(') +
  pick(html,'function pineBarConfirmed(', '\n}') + '\n}',ctx);
vm.runInContext(pick(html,'const SIGNAL_PAIR_DEFS =','function renderProMetrics('), ctx);
vm.runInContext(pick(html,'function clearRbbReport()', '// Excel (UTF-8 BOM CSV)'), ctx);
const plain = v => JSON.parse(JSON.stringify(v));
async function run({from='',until='',bars=candles,settings={}}={}) {
  el('#bt-from').value=from; el('#bt-until').value=until;
  Object.assign(ctx,{bars,sp:{...reset(),...settings}});
  await ctx.runProBacktest();
  assert.doesNotMatch(el('#bt-status').textContent, /hata:/i);
  return plain(ctx.proResult);
}

test('RBB uses its chart projection, not truncated shape text, duplicate divergence, TP or add markers', async()=>{
  const result=await run();
  assert.equal(el('#bt-sig-pair').value,'al_sat');
  assert.deepEqual([result.meta.buyCount,result.meta.sellCount],[46,38]);
  assert.deepEqual(result.trades.map(t=>[t.entryIdx,t.dir,t.entryPrice]),plain(entries.map(m=>[m.i,m.side,candles[m.i].c])));
  assert.deepEqual(result.trades.filter(t=>t.exitIdx!=null).map(t=>[t.exitIdx,t.dir]),
    plain(marks.filter(m=>['exit','stop'].includes(m.kind)).map(m=>[m.i,m.side])));
  assert.ok(result.trades.every(t=>/^(AL|SAT)( (NU|GU))?$/.test(t.entrySignal)));
  assert.ok(result.trades.some(t=>/ NU$/.test(t.entrySignal)) && result.trades.some(t=>/ GU$/.test(t.entrySignal)));
  assert.ok(marks.some(m=>m.kind==='tp') && marks.some(m=>m.kind==='add'));
  assert.equal(result.statsAll.count,83);
  assert.equal(result.trades.at(-1).status,'OPEN');
  assert.equal(el('#bt-save-journal').disabled,true);
});

test('one direction only; flip off exits but does not reopen on the same reversal', async()=>{
  for (const [direction,side] of [['long',1],['short',-1]]) {
    const result=await run({settings:{direction}});
    assert.deepEqual(result.trades.map(t=>t.entryIdx),plain(entries.filter(m=>m.side===side).map(m=>m.i)));
  }
  const result=await run({settings:{flipOnOpposite:false}});
  assert.ok(result.trades.length>0 && result.trades.length<entries.length);
  for(const [i,t] of result.trades.entries()) if(i) assert.ok(result.trades[i-1].exitIdx<t.entryIdx);
});

test('date filter warms up on earlier history, excludes following UTC midnight, never reuses stale results', async()=>{
  const i=entries.find((m,k)=>k>3&&m.i>entries[k-1].i+2).i;
  const iso=j=>new Date(candles[j].t).toISOString().slice(0,10);
  const dayOnly=await run({from:iso(i),until:iso(i)});
  assert.equal(dayOnly.barsTested,1);assert.equal(dayOnly.trades[0].entryIdx,i);
  assert.equal(await run({from:iso(i-2),until:iso(i-1)}),null);
  assert.match(el('#bt-status').textContent,/AL \/ SAT etiketi bulunamadı/);
  assert.equal(el('#bt-save-report').disabled,true);
  assert.equal(await run({from:'2030-01-01'}),null);
  assert.equal(await run({until:'2020-01-01'}),null);
  const prefix=candles.slice(0,i+1), reference=ctx.revProjected(compiled(prefix),prefix,day);
  assert.deepEqual(plain(reference),plain(marks.filter(m=>m.i<=i)));
  prefix[i]={...prefix[i],confirmed:false};
  assert.equal(await run({from:iso(i),bars:prefix}),null);
});

test('next-open only executes on the following bar and never on a range-ending signal', async()=>{
  const i=entries[15].i;
  const result=await run({bars:candles.slice(0,i+1),settings:{execTiming:'next_open'}});
  assert.equal(result.trades.length,15);
  assert.deepEqual(result.trades.map(t=>[t.entryIdx,t.entryPrice,t.dir]),
    plain(entries.slice(0,15).map(m=>[m.i+1,candles[m.i+1].o,m.side])));
  assert.equal(ctx.sp.execTiming,'next_open');
  assert.equal(result.equityCurve[entries[0].i].eq,100);
});

test('only canonical RBB gets this adapter; generic or edited indicators still require exact tokens',()=>{
  for (const other of [{...item,code:'custom'},{...item,id:'p_czf_makine_rbb_vwap'}]) assert.equal(ctx.isOriginalRevBotStudy(other),false);
  const sig=ctx.extractSignalsFromPineOut({shapes:[{i:0,text:'LO'},{i:1,text:'SH'},{i:2,text:'LONG'},{i:3,text:'SHORT'}]},
    candles.slice(0,4),ctx.getSignalPairSpec('long_short'));
  assert.deepEqual(plain(sig.sigs),[0,0,1,-1]);
  const other=ctx.simulatePortfolio(candles.slice(0,4),0,sig.sigs,sig.sigReasons);
  assert.equal(other.trades[0].entryIdx,2);assert.equal(other.trades[0].entryPrice,candles[2].c);
});

test('closing balance is realized cash after cost, not the next reversed entry fee or floating P/L',()=>{
  const quotes = [100,110,99,96].map((c,i)=>({t:day*i,o:c,h:c,l:c,c,v:1}));
  const settings = {...reset(),commission:1,funding:0.5};
  for (const exits of [undefined,[, {side:1,kind:'exit'}, {side:-1,kind:'exit'}]]) {
    ctx.sp = settings;
    const result = ctx.simulatePortfolio(quotes,0,[1,-1,1,0],['AL','SAT','AL',''],exits);
    assert.equal(result.trades.length,3);
    const [a,b,c]=result.trades;
    // 100 + 10 gross - (1 + 1.10) fees - 0.50 funding
    assert.equal(a.balanceAfterClose,107.4);
    assert.equal(a.exitIdx,b.entryIdx);
    assert.ok(Math.abs(b.balanceAfterClose-(a.balanceAfterClose+b.net))<1e-9);
    assert.equal(c.status,'OPEN'); assert.equal(c.balanceAfterClose,null);
    assert.notEqual(b.balanceAfterClose,result.equityCurve.at(-1).eq);
    assert.ok(Math.abs(b.balanceAfterClose-(100+result.statsAll.net))<1e-9);
  }
});

test('STRATEJİ TESTET names the tool across the rail, mobile picker and wheel, not the run action',()=>{
  assert.match(html,/id="btnStrat"[^>]*title="STRATEJİ TESTET" aria-label="STRATEJİ TESTET"/);
  assert.match(html,/data-workspace-tool="strat">STRATEJİ TESTET</);
  assert.match(html,/id="backtest" aria-label="STRATEJİ TESTET"/);
  assert.match(html,/\['strat','STRATEJİ TESTET'\]/);
  assert.match(html,/action\('test','STRATEJİ TESTET',\(\)=>api\(\)\?\.openDock\('strat'\)\)/);
  assert.match(html,/id="bt-run"[^>]*title="Test Et" aria-label="Test Et"/);
  assert.doesNotMatch(html,/Strateji Backtest/i);
});

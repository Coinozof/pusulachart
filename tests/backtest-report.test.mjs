import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createContext,runInContext} from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const context=createContext({crypto,TextEncoder,structuredClone});
const engine=html.slice(html.indexOf('var PusulaPine'),html.indexOf('/* ===== Gösterge kataloğu:'));
const packageSource=html.slice(html.indexOf('const backtestReportFormat='),html.indexOf('const backtest = {choices:'));
const api=runInContext(engine+packageSource+`
  ({backtestReportFormat,backtestEngineVersion,backtestJSON,parseBacktestJSON,backtestHash,
    runBacktestSnapshot,sealBacktestReport,verifyBacktestReport,backtestTradeRows,backtestTradesCSV,csvCell})
`,context);

const start=Date.UTC(2026,9,6), hour=3600e3;
const bar=(i,c,extra={})=>({t:start+i*hour,closeTime:start+(i+1)*hour,o:c,h:c+2,l:c-2,c,v:10,confirmed:true,...extra});
const code=`//@version=6
strategy("Fixture", commission_type=strategy.commission.percent, commission_value=0.1)
flow = request.security("TEST:FEED", "60", close)
if bar_index == 0 and flow > 50
    strategy.entry("Buy", strategy.long)
if bar_index == 1
    strategy.close("Buy")`;
function makeReport() {
  return {
    format:api.backtestReportFormat,engine:api.backtestEngineVersion,study:{id:'fixture',name:'Fixture'},
    market:{symbol:'TEST',frame:'1s',label:'1 Saat',feed:'Sabit test verisi',quote:'USD'},
    range:{from:start,until:start+3*hour,first:0},
    settings:{tf:'60',sym:'TEST',inputs:{},mintick:.01,nowMs:start+3*hour,config:{executionModel:'ohlc'}},
    data:{candles:[bar(0,100),bar(1,103),bar(2,110)],external:[],intrabars:[]}
  };
}

test('a report round-trips external candles, exact strategy output and non-finite numeric series',async()=>{
  const report=makeReport();
  const external=[bar(0,60),bar(1,NaN),bar(2,71,{sampleTime:start+3*hour})];
  let requests=0;
  const before=api.runBacktestSnapshot(code,report,()=>{requests++;return external;});
  assert.equal(before.err,null);
  assert.equal(before.strat.count,1);
  assert.equal(before.strat.pf,Infinity);
  assert.equal(requests,1);
  await api.sealBacktestReport(report,code,before.strat);

  external[0].c=20;
  const serialized=api.backtestJSON(report);
  const loaded=api.parseBacktestJSON(serialized);
  assert.equal(loaded.study.hash,await api.backtestHash(code));
  assert.equal(loaded.study.code,undefined);
  assert.ok(Number.isNaN(loaded.data.external[0][1][1].c));
  await api.verifyBacktestReport(loaded);
  const after=api.runBacktestSnapshot(code,loaded);
  assert.equal(await api.backtestHash(after.strat),loaded.resultId);
  assert.deepEqual(structuredClone(after.strat),structuredClone(before.strat));
});

test('the dataset identity is distinct from run settings and tampered versions are rejected',async()=>{
  const report=makeReport();
  const out=api.runBacktestSnapshot(code,report,()=>null);
  assert.equal(out.need.length,1);
  assert.equal(report.data.external[0][1],null);
  await api.sealBacktestReport(report,code,out.strat);
  const copy=api.parseBacktestJSON(api.backtestJSON(report));
  copy.settings.config.commission=1;
  await assert.rejects(api.verifyBacktestReport(copy),/ayar doğrulaması/);
  await api.sealBacktestReport(copy,code,api.runBacktestSnapshot(code,copy).strat);
  assert.equal(copy.dataId,report.dataId);
  assert.notEqual(copy.runId,report.runId);
  copy.data.candles[1].c+=.5;
  await assert.rejects(api.verifyBacktestReport(copy),/veri veya ayar/);
  copy.engine='pine-broker-0';
  await assert.rejects(api.verifyBacktestReport(copy),/farklı bir backtest motoru/);
});

test('the ordered intrabar snapshot reproduces the actual stop fill',async()=>{
  const report=makeReport();
  report.settings.config.executionModel='intrabar';
  const parent=bar(1,99,{o:105,h:112,l:85});
  report.data.candles[1]=parent;
  const halfway=parent.t+hour/2;
  report.data.intrabars=[[parent.t,[
    bar(1,94,{o:105,h:106,l:85,closeTime:halfway}),
    bar(1,99,{t:halfway,o:94,h:112,l:94})
  ]]];
  const script='//@version=6\nstrategy("Intrabar")\nif bar_index == 0\n    strategy.entry("Buy", strategy.long)\n    strategy.exit("Bracket", "Buy", stop=90, limit=110)';
  const result=api.runBacktestSnapshot(script,report).strat;
  assert.equal(result.trades[0].reason,'stop');
  assert.equal(result.trades[0].xp,90);
  const loaded=api.parseBacktestJSON(api.backtestJSON(await api.sealBacktestReport(report,script,result)));
  await api.verifyBacktestReport(loaded);
  assert.equal(await api.backtestHash(api.runBacktestSnapshot(script,loaded).strat),loaded.resultId);
});

test('trade exports preserve numbers, quote user text and neutralize spreadsheet formulas',async()=>{
  const report=makeReport();
  report.study.name='=SUM(1,2)';
  const out=api.runBacktestSnapshot(code,report,()=>[bar(0,60),bar(1,62),bar(2,63)]);
  await api.sealBacktestReport(report,code,out.strat);
  const rows=api.backtestTradeRows(out.strat,report.data.candles);
  rows[0].comment='  @trade "one"\nnot';
  const csv=api.backtestTradesCSV(rows,report);
  assert.equal(csv.charCodeAt(0),0xfeff);
  assert.ok(csv.includes('"\''+'=SUM(1,2)"'));
  assert.ok(csv.includes('"\''+'  @trade ""one""\nnot"'));
  assert.ok(csv.includes(new Date(start+hour).toISOString()));
  assert.ok(csv.includes(report.dataId));
  assert.equal(api.csvCell(-7.25),'-7.25');
  assert.equal(api.csvCell(NaN),'');
  assert.equal(api.csvCell('\tfree'),'"\'\tfree"');
});

test('old native reports reconstruct closed cash chronologically, including a same-candle close, without touching stored rows',()=>{
  const report=makeReport();
  report.settings.config.capital=100;
  const tx={ic:100,trades:[{e:0,x:1,id:'A',q:1,ep:100,xp:104,pnl:2.5,fees:1,funding:0.5},
    {e:0,x:1,id:'B',q:1,ep:108,xp:104,pnl:-5,fees:1,funding:0}]};
  const rows=api.backtestTradeRows(tx,report.data.candles);
  assert.deepEqual(Array.from(rows,t=>t.balanceAfterClose),[102.5,97.5]);
  const old=rows.map(({balanceAfterClose,...record})=>record);
  const balances=trades=>{
    const [header,...data]=api.backtestTradesCSV(trades,report).trim().split('\r\n');
    const index=header.split(',').indexOf('"Kapanış Sonrası Bakiye"');
    assert.ok(index>0);
    return data.map(line=>line.split(',')[index]);
  };
  assert.deepEqual(balances(old),['102.5','97.5']);
  assert.deepEqual(balances(old.slice(1)),['']);
  assert.ok(!Object.hasOwn(old[0],'balanceAfterClose'));
  delete report.settings.config.capital;
  assert.deepEqual(balances(old),['','']);
  assert.deepEqual(balances(rows),['102.5','97.5']);
});

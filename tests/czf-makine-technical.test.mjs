import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import matrix from '../czf-rule-matrix.js';
const html=read(new URL('../index.html',import.meta.url),'utf8');
const vm=createContext({setTimeout,performance});
runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],vm);
const pine=vm.PusulaPine,id='s_czf_makine_sta',item=vm.PINE_CATALOG.find(x=>x.id===id);
// Deterministic generic stress candles: a short at 116, a 3× price
// discontinuity on 120, then several genuine alternating technical signals.
// No exchange archive or account information is needed for CI.
const step=86400000,start=Date.UTC(2020,0,1);
let last=100;
const bars=Array.from({length:420},(_,i)=>{
 const price=(100+15*Math.sin(i/5)+.08*i+3*Math.cos(i/2.8)+Math.sin(i*.8)*1.1)*(i>=120?3:1);
 const o=last,c=price;last=c;
 const t=start+i*step;
 return {t,closeTime:t+step,confirmed:true,o,h:Math.max(o,c)+.95+(i%5)*.15,l:Math.min(o,c)-1.1-(i%4)*.12,c,v:100+i%11};
});
const rows=bars.map(b=>[b.t,b.o,b.h,b.l,b.c,b.v]);
const opts={tf:'1D',sym:'BTCUSD-BITSTAMP',lastConfirmed:true,compatV6:true};
const plain=x=>structuredClone(x);
const run=(code=item.code,source=bars,opt={})=>{
 const out=pine.run(code,source,{...opts,...opt});assert.equal(out.err,null);return out;
};
const entries=out=>plain(out.sigs.filter(x=>x.k==='entry').map(x=>[x.i,x.dir,x.p]));
const signals=out=>plain(out.makineSignals.map(x=>[x.i,x.dir,x.p]));
const shape=out=>plain(out.shapes.filter(x=>x.text==='AL'||x.text==='SAT').map(x=>[x.i,x.text==='AL'?1:-1]));
const iso=t=>new Date(t).toISOString().slice(0,10);
const markDate=x=>[iso(bars[x.i].t),x.dir,x.p];
test('synthetic stress history keeps alternating technical decisions even after funded simulation exhausts',()=>{
 const legacy=run(item.legacyCode),fixed=run();
 assert.equal(legacy.makineSignals,undefined);
 assert.ok(shape(legacy).some((s,i,a)=>i>0&&s[1]===1&&a[i-1][1]===1));
 assert.equal(fixed.makineSignals.length,5);
 assert.deepEqual(shape(fixed),signals(fixed).map(x=>x.slice(0,2)));
 assert.ok(fixed.makineSignals.every((s,i,a)=>!i||s.dir!==a[i-1].dir));
 assert.deepEqual(entries(fixed),entries(legacy));
 assert.deepEqual(signals(fixed).map(x=>x.slice(0,2)),[[116,-1],[120,1],[273,-1],[318,1],[398,-1]]);
 const e=fixed.strat.capitalExhaustion;
 assert.equal(e.i,120);assert.equal(e.closeTime,bars[120].closeTime);assert.equal(e.price,bars[120].c);
 assert.equal(fixed.strat.net,-1000);assert.equal(fixed.strat.netPct,-100);assert.equal(fixed.strat.open,null);assert.equal(fixed.strat.pos,0);
 assert.equal(fixed.strat.realized+e.adjustment,-1000);
 assert.equal(fixed.strat.trades.length,0);
 assert.ok(fixed.strat.eq.every(v=>v>=0));
 assert.ok(fixed.strat.eq.slice(e.i).every(v=>v===0));
 assert.ok(fixed.sigs.every(a=>a.i<e.i));assert.ok(fixed.orderAlerts.every(a=>a.i<e.i&&!a.pending));
 assert.match(fixed.strat.warnings[0],/sermaye tükendi/);
 const alarms=fixed.alertConds.flatMap(a=>a.bars.map(i=>[i,a.title==='Teknik AL'?1:-1])).sort((a,b)=>a[0]-b[0]);
 assert.deepEqual(plain(alarms),shape(fixed));
 assert.deepEqual(plain(fixed.inputs),plain(legacy.inputs));
});
test('date-selected test uses a fresh account and identical pre-range technical signals without future data',()=>{
 const full=run(),first=bars[121].t,until=bars.at(-1).closeTime;
 const fresh=run(item.code,bars,{strategyRange:{from:first,until},strategyConfig:{capital:1000}});
 assert.deepEqual(signals(fresh),signals(full));assert.equal(fresh.strat.capitalExhaustion,undefined);
 assert.equal(fresh.strat.eq[0],1000);assert.equal(fresh.strat.trades.length,2);
 assert.ok(fresh.sigs.every(s=>bars[s.i].t>=first&&bars[s.i].t<until));
 for(const n of [116,117,120,121,273,274,319,399]){
  assert.deepEqual(signals(run(item.code,bars.slice(0,n))),signals(full).filter(s=>s[0]<n));
  const altered=[...bars.slice(0,n-1),{...bars[n-1],confirmed:false}];
  const open=run(item.code,altered,{lastConfirmed:false});
  assert.deepEqual(signals(open),signals(full).filter(s=>s[0]<n-1));
  assert.deepEqual(signals(run(item.code,altered)),signals(open));
  assert.ok(open.sigs.every(s=>s.i<n-1));
 }
 const dying=run(item.code,bars.slice(0,121),{lastConfirmed:false});
 assert.equal(dying.strat.capitalExhaustion,undefined);
 assert.equal(dying.strat.eq.at(-1),dying.strat.eq.at(-2));
});
test('only the exact versioned official source opts into the broker boundary, not other scripts or edited copies',()=>{
 const legacy=run(item.legacyCode);
 for(const code of [item.legacyCode.replace('MAK-CZF','[CZF-MAKİNE]STA'),item.code+'\n// Kullanıcı tarafından düzenlenmiş özel Pine\n']){
  const out=run(code);
  assert.equal(out.makineSignals,undefined);assert.equal(out.strat.capitalExhaustion,undefined);
 }
 assert.ok(legacy.strat.eq.some(e=>e<0));assert.equal(legacy.strat.trades.length,0);
 const ctx=createContext({state:{lib:{edits:{},user:[],deleted:[]}},libraryDefaultById:new Map([[id,item]]),GRP_PICK:['strateji','benim'],CZF_STANDARD_NAMES:{[id]:'MAK-CZF'},czfStandardTitle:vm.czfStandardTitle});
 runInContext(html.slice(html.indexOf('function libraryDeleted('),html.indexOf('function libItems()')),ctx);
 assert.equal(ctx.libraryItem(id).code,item.code);
 ctx.state.lib.edits[id]={code:item.legacyCode};
 assert.equal(ctx.libraryItem(id).code,item.code); // exact old official copy, not actual user changes
 const edited=item.legacyCode.replace('input.int(8,','input.int(10,');
 ctx.state.lib.edits[id]={code:edited};
 assert.equal(ctx.libraryItem(id).code,edited);
});
test('matrix consumes real MAK technical decisions separately from historical strategy fills',async()=>{
 const result=run();
 const seq=await matrix.study(rows.map(r=>[...r,r[0]+step-1]),{id,code:item.code,compatV6:true},1440,pine,'BTCUSDT',new Map());
 const hits=plain(seq.flatMap((s,i)=>s.buy?[[i,1]]:s.sell?[[i,-1]]:[]));
 assert.deepEqual(hits,signals(result).map(x=>x.slice(0,2)));
 assert.ok(hits.some(x=>x[0]>result.strat.capitalExhaustion.i&&x[1]===-1));
});

test('visible STRATEJİ TESTET portfolio keeps risk settings and never reports a funded fill for account exhaustion',()=>{
 const sp={capital:1000,currency:'USD',orderSize:100,orderSizeType:'pct',pyramiding:1,direction:'both',
  tpPct:0,slPct:0,trailPct:0,executionModel:'ohlc',execTiming:'close',commission:.05,commissionType:'percent',
  longLev:1,shortLev:1,slippage:0,funding:0,flipOnOpposite:true};
 const ctx=createContext({sp,curSym:{d:2}});
 runInContext(html.slice(html.indexOf('  function simulatePortfolio('),html.indexOf('  function renderProMetrics(')),ctx);
 const full=run(),dirs=bars.map(()=>0),reasons=bars.map(()=>'');
 for(const mark of full.makineSignals){dirs[mark.i]=mark.dir;reasons[mark.i]=mark.dir===1?'Teknik AL':'Teknik SAT';}
 const noGuard=ctx.simulatePortfolio(bars,0,dirs,reasons,undefined);
 const guarded=ctx.simulatePortfolio(bars,0,dirs,reasons,undefined,true);
 const e=guarded.makineExecution.capitalExhaustion;
 assert.equal(e.i,120);assert.equal(e.reason,'Marjin Çağrısı');
 assert.equal(guarded.net,-1000);assert.equal(guarded.netPct,-100);assert.equal(guarded.makineExecution.entries,1);
 assert.ok(guarded.equityCurve.every(p=>p.eq>=0));
 assert.ok(guarded.equityCurve.slice(e.i).every(p=>p.eq===0));
 assert.ok(guarded.trades.every(t=>t.exitIdx<e.i)); // no false loss/flip closure
 assert.deepEqual(plain(guarded.equityCurve.slice(0,e.i)),plain(noGuard.equityCurve.slice(0,e.i)));
 assert.deepEqual(plain(guarded.trades),plain(noGuard.trades.filter(t=>t.exitIdx!==null&&t.exitIdx<e.i)));
 assert.ok(Math.abs(guarded.statsAll.net+e.adjustment+1000)<1e-9);
 assert.equal(noGuard.makineExecution,undefined);
 const first=121;
 const a=ctx.simulatePortfolio(bars,first,dirs,reasons,undefined),b=ctx.simulatePortfolio(bars,first,dirs,reasons,undefined,true);
 assert.equal(b.makineExecution.capitalExhaustion,null);
 const actual=plain(b);delete actual.makineExecution;
 assert.deepEqual(actual,plain(a));
});

// Optional external verification: save the public Bitstamp BTC/USD daily
// sequence as JSON rows [epoch_ms,open,high,low,close,volume]. Do not commit it.
test('optional official Bitstamp archive check', {skip:!process.env.MAKINE_BITSTAMP_FIXTURE},()=>{
 const payload=JSON.parse(read(process.env.MAKINE_BITSTAMP_FIXTURE,'utf8'));
 const data=(payload.rows||payload).map(([t,o,h,l,c,v])=>({t,o,h,l,c,v,confirmed:true,closeTime:t+step}));
 assert.equal(data[0].t,Date.UTC(2011,7,18));
 assert.equal(data.at(-1).t,Date.UTC(2026,11,31));
 assert.equal(data.length,5615);
 assert.ok(data.every((b,i)=>!i||b.t-data[i-1].t===step));
 const old=run(item.legacyCode,data),current=run(item.code,data);
 assert.equal(shape(old).length,259);
 assert.equal(current.makineSignals.filter(s=>s.dir===1).length,45);
 assert.equal(current.makineSignals.filter(s=>s.dir===-1).length,45);
 assert.ok(current.makineSignals.every((s,i,a)=>!i||s.dir!==a[i-1].dir));
 assert.deepEqual(entries(current),entries(old));
 assert.equal(current.strat.capitalExhaustion.closeTime,Date.UTC(2012,7,3));
 assert.ok(current.strat.eq.every(v=>v>=0));
});

test('watchlist decision-only worker preserves the last technical direction after capital exhaustion',()=>{
 const scope=createContext({setTimeout,performance});
 const source=html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1].split('/* ===== Gösterge kataloğu:')[0];
 const worker=html.slice(html.indexOf('function createPineChartRuntime()'),html.indexOf('function createPineChartWorker()'));
 const helper=html.slice(html.indexOf('function arsiTfKey('),html.indexOf('function arsiChartWindow('));
 runInContext(source+helper+worker+'\nthis.runChart=createPineChartRuntime()',scope);
 const report=scope.runChart({id:1,code:item.code,chart:bars,options:opts,changes:[],frames:[],noExternal:true,decisionOnly:true});
 assert.equal(report.out.err,null);assert.equal(report.out.strat.pos,0);
 assert.deepEqual(plain(report.out.makineSignals),plain(run().makineSignals.slice(-1)));
 const urls=[...html.matchAll(/src="\.\/(czf-mtf-backtest|czf-rule-matrix)\.js\?v=([^"]+)"/g)];
 assert.equal(urls.length,2);assert.deepEqual(Object.fromEntries(urls.map(x=>[x[1],x[2]])),{
  'czf-mtf-backtest':'20270101-makine-technical','czf-rule-matrix':'20270101-range-daily'
 });
});

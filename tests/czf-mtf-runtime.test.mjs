import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import engine from '../czf-mtf-backtest.js';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const runtime=html.slice(html.indexOf('  const czfMtfEventData = '),html.indexOf('  const botNotices = new Map();',html.indexOf('  const czfMtfEventData = ')));
const frame=4*3600000, e=100000*frame;
function harness({mobile=false}={}){
 const key='CZF MTF',sym='BTCUSDT.P',al={id:'test',active:true,createdAt:e-1000,openEnded:true,exchange:'bnf',listId:'watch'};
 if(mobile)al.runDevice='mobile';
 const journal=[], seen=[];let now=e+15000, side=1, ref=99,close=102, online=true, hasQuote=true, closedCount=0, history=[],entryRule='line',flags={lo2:true,hi2:true};
 const sandbox={
   window:{PusulaCzfMtf:{standardTime:engine.standardTime,closingAt:engine.closingAt,chartKey:engine.chartKey,H:3600000,WARM12:1236*3600000,pendingExit:engine.pendingExit,settings:engine.settings,timeframe:engine.timeframe,candleSpec:engine.candleSpec,warmup:engine.warmup,frameLabel:engine.frameLabel,pairMatches:engine.pairMatches,scanSettings:engine.scanSettings,activeFilters:engine.activeFilters,rankedAt:engine.rankedAt,normalize:engine.normalize,selectionScores:engine.selectionScores,signal12:async(r,end)=>({signalAt:end, side,rule:entryRule, fourHistory:[{t:end-2*frame,lo2:true,hi2:true},...history,{t:end,c:close,lowRef:ref,highRef:ref,...flags}]})}},
   PINE_CATALOG:[{id:'mtf',code:'fixture'}],CZF_VWAP_MTF_ID:'mtf',PusulaPine:{},
   Date:{now:()=>now},registeredSimAlarm:x=>x===al,canScanSimAlarm:()=>true,isPhoneUI:()=>false,navigator:{get onLine(){return online;}},
   botFlattening:new Set(),radarInFlight:new Map(),desktopBotOpen:()=>journal.filter(r=>r.source==='ai_sim' && r.botTag===key && r.status==='open'),
   mobileCzfValid:a=>mobile&&online&&a===al, mobileCzfBusy:false, phoneKey:()=> 'phone-A',
   ownedMobileCzfRow:r=>r.source==='ai_sim_mobile'&&r.botTag===key&&r.mobileOwner==='phone-A',
   mobileCzfOpen:()=>journal.filter(r=>r.source==='ai_sim_mobile'&&r.botTag===key&&r.mobileOwner==='phone-A'&&r.status==='open'),
   scannerMarkets:[['bnf','Binance',()=>true]],radarMarkets:async()=>({markets:[{s:sym}]}), URLSearchParams,
   state:{journal}, setDesktopBotDrain:()=>{al.botDraining=true;return true;},saveState:()=>true,
   binanceUsdMPublic:async path=>{seen.push(path);return Array(Number(new URLSearchParams(path.split('?')[1]).get('limit'))).fill(0);},
   runWithConcurrency:async (arr,_,fun)=>Promise.all(arr.map(fun)),
   PusulaAvwap3xSim:{isUsdtPerpetual:s=>s.endsWith('USDT.P'),readQuotes:async()=>hasQuote?new Map([[sym,{venue:'usd-m'}]]):new Map(),
     price:(_,side,entry)=>side==='LONG'?(entry?105:104):(entry?104:105)},
   avwap3xgBookJson(){},closeBotJournalTrade:(_s,k,p,_r,_n,_b,_a,id)=>{
     const row=journal.find(r=>r.id===id&&r.status==='open'&&r.botTag===k);if(!row)return false;
     row.exit=p;row.status='closed';closedCount++;return true;
   },
   botNotices:new Map(),renderRadarOpenCounts(){},finishDrainingBots(){},syncDesktopBotRows(){}
 };
 const scan=vm.runInNewContext(runtime+'\nObject.assign(scanCzfMtfPaper,{cycle:czfMtfCycle,scanning:czfMtfScanning})',sandbox);
 return {al,journal,seen,scan,run:()=>scan(al), set:(n,s,r,c,h=[],f={lo2:true,hi2:true})=>{now=n;side=s;ref=r;close=c;history=h;flags=f;},path:r=>{entryRule=r;},offline:()=>{online=false;},quote:v=>{hasQuote=v;},closed:()=>closedCount};
}
test('CZF MTF opens a simulated position once, leaves other bots alone, and drains only on a 4h close',async()=>{
 const t=harness();
 t.journal.push({status:'open',botTag:'AVWAP-3X',sym:'BTCUSDT.P',source:'ai_sim'});
 await t.run(); await t.run();
 assert.equal(t.journal.length,2);assert.equal(t.journal[0].entry,105);assert.equal(t.journal[0].source,'ai_sim');assert.equal(t.journal[0].botTag,'CZF MTF');
 assert.match(t.seen[0],/^\/klines\?symbol=BTCUSDT&interval=1h&/);assert.equal(t.seen.length,2);assert.equal(t.journal[0].czfMtfEntryRule,'line');
 t.al.botDraining=true;
 t.set(e+frame+20000,-1,99,108);
 await t.run();assert.equal(t.closed(),0);
 t.set(e+2*frame+20000,-1,110,109,[],{lo2:false});
 await t.run();assert.equal(t.closed(),1);assert.equal(t.journal.length,2);
 assert.equal(t.journal[0].exit,104);assert.equal(t.journal[1].status,'open');
});
test('CZF MTF skips stale entry, rejects unavailable quotes, and never starts offline',async()=>{
 const t=harness();t.quote(false);
 await t.run();assert.equal(t.journal.length,0);t.quote(true);
 t.set(e+45*60000,1,99,102);await t.run();assert.equal(t.journal.length,0);
 t.al.createdAt=e+frame-1000;t.set(e+frame+20000,1,99,102);t.offline();
 await t.run();assert.equal(t.journal.length,0);
});
test('CZF MTF after a gap uses a current quote on a missed opposite signal',async()=>{
 const t=harness();
 t.path('signal');t.set(e+20000,-1,99,98);await t.run();
 assert.equal(t.journal[0].side,'SHORT');
 t.al.botDraining=true;
 t.set(e+2*frame+20000,0,110,100,[{t:e+frame,c:115,lowRef:99,highRef:110,buy:true}]);
 await t.run();assert.equal(t.journal[0].exit,105);assert.equal(t.closed(),1);
});

test('CZF scans closed candles once and retries only the fresh quote within the same candle',async()=>{
 const t=harness();t.quote(false);
 await t.run();
 assert.equal(t.seen.length,2);
 assert.equal(t.journal.length,0);
 t.set(e+35000,1,99,102);t.quote(true);
 await t.run();
 assert.equal(t.seen.length,2);
 assert.equal(t.journal.length,1);
 t.set(e+6*60000,1,99,102);
 await t.run();
 assert.equal(t.seen.length,2);
 t.set(e+frame+20000,0,99,102);
 await t.run();
 assert.equal(t.seen.length,4);
});

test('CZF reports a valid signal when the open trade limit prevents entry',async()=>{
 const t=harness();
 t.al.botSetupStrategy={positionLimit:1};
 t.journal.push({status:'open',botTag:'CZF MTF',sym:'ETHUSDT.P',source:'ai_sim'});
 await t.run();
 assert.equal(t.journal.length,1);
 assert.equal(t.scan.cycle.get(t.al.id).signals.get('BTCUSDT.P').status,'İşlem sınırı dolu (1/1)');
 assert.equal(t.scan.scanning.has(t.al.id),false);
});


test('the CZF phone scanner tags its own fills and never exits desktop or another phone positions',async()=>{
 const t=harness({mobile:true});
 t.journal.push({id:'desktop',status:'open',botTag:'CZF MTF',sym:'BTCUSDT.P',source:'ai_sim',radarAlarmId:t.al.id},
   {id:'other',status:'open',botTag:'CZF MTF',sym:'BTCUSDT.P',source:'ai_sim_mobile',mobileOwner:'phone-B',radarAlarmId:t.al.id});
 await t.run();await t.run();
 assert.equal(t.journal.length,3);
 assert.equal(t.journal[0].source,'ai_sim_mobile');assert.equal(t.journal[0].mobileOwner,'phone-A');
 t.al.botDraining=true;
 t.set(e+frame+20000,-1,110,109,[],{lo2:false});
 await t.run();
 assert.equal(t.journal[0].status,'closed');
 assert.equal(t.journal[1].status,'open');assert.equal(t.journal[2].status,'open');
});

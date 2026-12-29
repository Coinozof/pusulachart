const test=require('node:test'),assert=require('node:assert/strict'),{metrics}=require('../bot-premium-summary.js');
test('real journal metrics, dedup, no backtest contamination, Istanbul month boundary',()=>{
 const at=Date.parse('2026-12-31T22:00:00Z');
 const r=[{id:'a',status:'open',side:'LONG',pnl:125},{id:'b',status:'open',side:'SHORT',pnl:-50},{id:'a',status:'open',side:'LONG',pnl:125},{id:'c',status:'closed',pnl:250.65,t:Date.parse('2026-12-31T20:59:00Z')},{id:'d',status:'closed',pnl:-20,t:Date.parse('2026-12-31T21:01:00Z')},{id:'e',status:'closed',pnl:70,t:Date.parse('2026-12-31T21:02:00Z')},{id:'f',status:'closed',pnl:999,note:'[Backtest]',t:at}];
 assert.deepEqual(metrics(r,at),{known:true,l:1,s:1,lp:125,sp:-50,closed:300.65,wr:100*2/3,monthly:50});
});
test('unknown and incomplete data must never fabricate balances',()=>{
 assert.equal(metrics(null).known,false);assert.equal(metrics(null).closed,null);assert.equal(metrics([]).wr,null);
 const r=metrics([{status:'open',side:'LONG'},{status:'closed',pnl:100}]);assert.equal(r.lp,null);assert.equal(r.monthly,null);assert.equal(r.closed,100);
});
test('Radar shares a current synchronous journal snapshot, then invalidates it',()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 const src=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
 const begin=src.indexOf('let radarReadDepth=0,radarReadSnapshot=null;'),end=src.indexOf('window.__pcSyncResearchJournal=',begin);
 assert.ok(begin>=0&&end>begin);let calls=0,rows=[{id:'first'}];
 const context={window:{},visibleBotTestRows:()=>{calls++;return rows;}};
 vm.runInNewContext(src.slice(begin,end),context);const w=context.window;
 w.__pcWithRadarSummaryRows(()=>{for(let i=0;i<26;i++)assert.equal(w.__pcRadarSummaryRows(),rows);w.__pcWithRadarSummaryRows(()=>assert.equal(w.__pcRadarSummaryRows(),rows));});
 assert.equal(calls,1);
 rows=[{id:'new'}];assert.equal(w.__pcRadarSummaryRows(),rows);assert.equal(calls,2);
 assert.throws(()=>w.__pcWithRadarSummaryRows(()=>{throw Error('render');}),/render/);
 assert.equal(w.__pcRadarSummaryRows(),rows);assert.equal(calls,4);
});

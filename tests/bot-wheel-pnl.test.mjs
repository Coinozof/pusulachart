import test from 'node:test';
import assert from 'node:assert/strict';
import P from '../bot-wheel-pnl.js';
import J from '../bot-journal-display.js';
const now=Date.parse('2026-12-30T03:00:04Z'),cut=Date.parse('2026-12-30T00:00:00Z');
const mk=(id,status,pnl,entryAt=cut-86400000,exitAt=cut,other={})=>({id,status,pnl,entryAt,exitAt,statusMark:1,mark:100,quote:'USDT',symbol:'BTCUSDT',side:'LONG',...other});
const shut=mk('closed','closed',12.5),open=mk('open','open',-3.25);
const run=(key,rows,active=true)=>({key,active,rows});
const unknown={closed:null,open:null,activeCount:null};
const keys=['rev','avwap','czf','alfa','ict','senior','hybrid','sniper','star','bakome','darula','apex','fractal','obvx','range'];
test('03:00 Istanbul inclusive cutoff, closed before cutoff excluded, open regardless of age',()=>{
 assert.equal(P.dayStart(cut),cut);assert.equal(P.dayStart(cut-1),cut-86400000);
 assert.deepEqual(P.aggregate([run('rev',[mk('old','closed',99,cut-86400000,cut-1),shut,open]),run('avwap',[mk('s','closed',.5),mk('q','open',6)]),run('alfa',[mk('inactive','closed',999)],false)],now),{closed:13,open:2.75,activeCount:2});
 assert.deepEqual(P.aggregate([],now),{closed:0,open:0,activeCount:0});
 assert.deepEqual(P.aggregate([run('rev',[shut,open],false)],now),{closed:0,open:0,activeCount:0});
});
test('duplicate rows or mirrored open -> confirmed close, never double counted or backtests',()=>{
 const mirror={...shut,status:'open',pnl:-9};
 assert.deepEqual(P.aggregate([run('rev',[mirror,shut,{...shut},open,{...open},mk('bt','closed',999,cut-1,cut,{note:'ALFA [Backtest]'})])],now),{closed:12.5,open:-3.25,activeCount:1});
 assert.deepEqual(P.aggregate([run('rev',[shut,{...shut,pnl:50},open])],now),{closed:null,open:-3.25,activeCount:1});
 assert.deepEqual(P.aggregate([run('rev',[shut,open,{...open,pnl:-8}])],now),{closed:12.5,open:null,activeCount:1});
});
test('unknown, invalid/ future timestamps, unconfirmed open or non-USDT does not become zero',()=>{
 assert.deepEqual(P.aggregate([run('rev',[],null)],now),unknown);
 assert.deepEqual(P.aggregate([run('rev',null)],now),{closed:null,open:null,activeCount:1});
 assert.deepEqual(P.aggregate([run('rev',[{...shut,exitAt:now+1},open])],now),{closed:null,open:-3.25,activeCount:1});
 assert.deepEqual(P.aggregate([run('rev',[shut,{...open,pnl:null,net:8}])],now),{closed:12.5,open:null,activeCount:1});
 assert.deepEqual(P.aggregate([run('rev',[{...shut,quote:'USD'},open])],now),{closed:null,open:-3.25,activeCount:1});
});
function snap(history=[],more={},client={}){return {loaded:true,checkedAt:now-1000,error:'',archives:[{history:[mk('oldarchive','closed',999)]}],session:{market:'KRAKEN_SPOT_PAPER',mode:'PAPER_ONLY',state:'running',startedAt:cut-86400000*2,lastCheckedAt:now-30000,history,...more},...client};}
test('current Kraken sessions only, server/client freshness, archives and legacy copies excluded',()=>{
 const data=snap([shut,open,mk('oldbnf','open',999,cut-1,null,{testExchange:'bnf'})]);
 const one=P.cloudRows('avwap',data,now);
 assert.deepEqual(P.aggregate([one],now),{closed:12.5,open:-3.25,activeCount:1});
 assert.deepEqual(P.cloudRows('alfa',snap([shut],{state:'paused'}),now),run('alfa',[],false));
 for(const x of [snap([],{}, {loaded:false}),snap([],{}, {error:'blocked'}),snap([],{}, {checkedAt:now-60001}),snap([],{}, {checkedAt:now,confirmedAt:now-60001,busy:true}),snap([],{market:'BINANCE_USDM'})])assert.equal(P.cloudRows('alfa',x,now).active,null);
 // Authenticated fresh status can verify the running record and closed
 // ledger independently of an unavailable/old market mark.
 for(const more of [{lastCheckedAt:now-180001},{error:'feed disconnected'}]){
  assert.deepEqual(P.aggregate([P.cloudRows('alfa',snap([shut,open],more),now)],now),{closed:12.5,open:null,activeCount:1});
  assert.deepEqual(P.aggregate([P.cloudRows('alfa',snap([shut],more),now)],now),{closed:12.5,open:0,activeCount:1});
 }
 assert.deepEqual(P.cloudRows('alfa',{loaded:true,checkedAt:now,error:''},now),{key:'alfa',active:null,rows:null});
 assert.deepEqual(P.cloudRows('alfa',{loaded:true,checkedAt:now,error:'',session:null},now),run('alfa',[],false));
});
test('RBB normalizes net + remaining real mark; missing mark makes open only unknown',()=>{
 const closed={...shut,net:12.5,pnl:undefined,exit:100};
 const held={...open,net:5,pnl:undefined,frame:'30m',entry:99,qty:1,exitAt:null};
 const s=snap([closed,held,{...held}],{unrealized:-9,lastQuote:{receivedAt:now-30000,price:95}});
 assert.deepEqual(P.aggregate([P.cloudRows('rev',s,now,J)],now),{closed:12.5,open:-4,activeCount:1});
 assert.deepEqual(P.aggregate([P.cloudRows('rev',snap([closed,held],{unrealized:-9}),now,J)],now),{closed:12.5,open:null,activeCount:1});
});
test('local adapter keeps forward paper of actual device, not mirrored Kraken or other research device',()=>{
 const own={...shut,id:'research:ict:dev:2:BTC:100:1',source:'ai_sim',researchPaper:true,testExchange:'bnf',runDevice:'desktop'};
 const other={...open,id:'research:ict:other:2:BTC:100:1',source:'ai_sim',researchPaper:true};
 assert.deepEqual(P.localRows([own,other,{...shut,source:'ai_sim',cloudPaper:true},mk('bad','closed',999,cut-1,cut,{source:'ai_sim',note:'[Backtest]'})],'ict',{device:'dev',mobile:false}),[own]);
 assert.equal(P.localRows([own],'ict',{device:null,mobile:false}),null);
});
test('public read uses verified account, bypasses stale cloud card, never reads archives or writes',()=>{
 const before=new Map(['__pcPaperContext','PusulaAccountWorkspace','PusulaPremiumBotSummary','PusulaBotJournalDisplay'].map(k=>[k,globalThis[k]]));
 try {
  let owner='verified',context={owner,pending:true,mobile:true};
  globalThis.__pcPaperContext=()=>context;
  globalThis.PusulaBotJournalDisplay=J;
  globalThis.PusulaPremiumBotSummary={readWheelSnapshots:()=>keys.map(k=>({key:k,active:k==='rev',cloud:['rev','avwap','alfa'].includes(k),owner:'verified',mountedOwner:'verified',at:now-1,rows:[mk('legacy','open',999)]}))};
  globalThis.PusulaAccountWorkspace={paperOwner:()=>owner,readSpotState:()=>snap([shut]),alfaCloudRead:()=>snap([open]),avwapCloudRead:()=>snap([],{state:'paused'})};
  assert.deepEqual(P.read(now),{closed:12.5,open:-3.25,activeCount:2});
  context={owner:'other',pending:true,mobile:true};assert.deepEqual(P.read(now),unknown);
  context={owner:null,pending:true,mobile:true};assert.deepEqual(P.read(now),unknown);
 }finally{for(const [k,v]of before)if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
});

test('detailed status explains a missing client or degraded server without calling a partial total complete',()=>{
 const before=new Map(['__pcPaperContext','PusulaAccountWorkspace','PusulaPremiumBotSummary','PusulaBotJournalDisplay'].map(k=>[k,globalThis[k]]));
 try{
  let owner='verified',context={owner,pending:true,mobile:true};
  globalThis.__pcPaperContext=()=>context;globalThis.PusulaBotJournalDisplay=J;
  globalThis.PusulaPremiumBotSummary={readWheelSnapshots:()=>keys.map(k=>({key:k,active:false,cloud:['rev','alfa','avwap'].includes(k),owner,mountedOwner:'guest',at:now-1000000,rows:null}))};
  let rev=snap([shut]),alfa=snap([open]),avwap={loaded:true,checkedAt:now,confirmedAt:now,error:'',session:null};
  globalThis.PusulaAccountWorkspace={paperOwner:()=>owner,readSpotState:()=>rev,alfaCloudRead:()=>alfa,avwapCloudRead:()=>avwap};
  // Long-idle local bots don't veto a valid result, including cards mounted
  // before this account login. All 3 current cloud states are still verified.
  const input=JSON.stringify([rev,alfa,avwap]);
  assert.deepEqual(P.readDetailed(now),{closed:12.5,open:-3.25,activeCount:2,status:'ready'});
  assert.equal(JSON.stringify([rev,alfa,avwap]),input);
  avwap.confirmedAt=now-65000;
  assert.deepEqual(P.readDetailed(now),{...unknown,status:'stale'});
  avwap.checkedAt=now;avwap.busy=true; // retry starts; old successful response remains old
  assert.deepEqual(P.readDetailed(now),{...unknown,status:'loading'});
  avwap.confirmedAt=now;avwap.busy=false;
  alfa.session.error='quotation timeout';
  assert.deepEqual(P.readDetailed(now),{closed:12.5,open:null,activeCount:2,status:'market'});
  alfa.session.history=[];
  assert.deepEqual(P.readDetailed(now),{closed:12.5,open:0,activeCount:2,status:'market'});
  alfa.session.error='';alfa.session.lastCheckedAt=now-181000;
  assert.deepEqual(P.readDetailed(now),{closed:12.5,open:0,activeCount:2,status:'stale'});
  alfa.session.lastCheckedAt=now;avwap.error='status unreachable';
  assert.deepEqual(P.readDetailed(now),{...unknown,status:'unavailable'});
  avwap.error='';avwap.loaded=false;
  assert.deepEqual(P.readDetailed(now),{...unknown,status:'loading'});
  context={owner:'next',pending:true,mobile:true};
  assert.deepEqual(P.readDetailed(now),{...unknown,status:'loading'});
 }finally{for(const [k,v]of before)if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
});

test('Radar displays only labelled, verified subtotals while preserving strict full-account API',()=>{
 const before=new Map(['__pcPaperContext','PusulaAccountWorkspace','PusulaPremiumBotSummary','PusulaBotJournalDisplay'].map(k=>[k,globalThis[k]]));
 try{
  const owner='verified',idle={loaded:true,confirmedAt:now,error:'',session:null};
  let rev=snap([shut]),alfa=snap([open]),avwap=idle,local;
  globalThis.__pcPaperContext=()=>({owner,mobile:true});
  globalThis.PusulaBotJournalDisplay=J;
  globalThis.PusulaPremiumBotSummary={readWheelSnapshots:()=>keys.map(key=>key==='ict'?local:{key,active:false,owner,mountedOwner:owner,cloud:false})};
  globalThis.PusulaAccountWorkspace={paperOwner:()=>owner,readSpotState:()=>rev,alfaCloudRead:()=>alfa,avwapCloudRead:()=>avwap};
  const card={key:'ict',owner,mountedOwner:owner,at:now,active:true,rows:[{...open,source:'ai_sim_mobile',mobileOwner:'abc',pnl:500}]};
  const combined={closed:12.5,open:-3.25};
  for(local of [null,{...card,at:now-60001},{...card,phase:'waiting'},{...card,phase:'stale'},{...card,mountedOwner:'previous'},{...card,owner:'previous'}]){
   const view=P.readHub(now);
   assert.deepEqual(P.read(now),unknown);
   assert.equal(view.confirmed,2);assert.deepEqual(view.partial,combined);
   assert.deepEqual(view.issues.map(x=>x.key),['ict']);
  }
  local={...card,active:false};
  assert.deepEqual(P.readHub(now),{...combined,activeCount:2,status:'ready'});
  // No cloud flag on the locally idle card: a fresh null is required.
  for(avwap of [null,{...idle,loaded:false},{...idle,confirmedAt:now-61000},{...idle,error:'failed'},{...idle,session:undefined}]){
   assert.deepEqual(P.read(now),unknown);
   assert.deepEqual(P.readHub(now).partial,combined);
  }
  avwap=idle;
  alfa=snap([open],{error:'disconnected'});
  assert.deepEqual(P.readHub(now).partial,{}); // no other observed open mark: not zero
  assert.equal(P.readHub(now).closed,12.5);assert.equal(P.readHub(now).open,null);
  alfa=snap([open]);rev=snap([null]);
  assert.deepEqual(P.readHub(now).partial,{open:-3.25});
  rev=snap([shut,{...shut,pnl:-100}]);
  assert.equal(P.readHub(now).closed,null);
  assert.equal(P.readHub(now).partial.closed,undefined);
  rev=snap([{...shut,exitAt:cut-1}]);avwap={...idle,error:'failed'};
  assert.deepEqual(P.readHub(now).partial,{open:-3.25}); // no 03:00 or later closures
  rev=snap([shut,{...shut,status:'open',pnl:-1}]);alfa=idle;
  assert.deepEqual(P.readHub(now).partial,{closed:12.5}); // mirrored open excluded
  globalThis.PusulaAccountWorkspace.paperOwner=()=>'other';
  assert.deepEqual(P.readHub(now),{...unknown,status:'loading'});
 }finally{for(const [k,v]of before)if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
});


test('fourteenth OBV-X bot is required in the wheel and contributes observed paper rows',()=>{
 const before=new Map(['__pcPaperContext','PusulaAccountWorkspace','PusulaPremiumBotSummary','localStorage'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 try{
  const owner='verified',device='dev',inactive={active:false,owner,mountedOwner:owner};
  const row={...shut,id:'research:obvx:dev:2:BTCUSDT:100:1',botTag:'OBV-X',source:'ai_sim',researchPaper:true,runDevice:'desktop',quote:'USDT',pnl:7};
  const carried={...open,id:'research:obvx:dev:2:BTCUSDT:200:-1',botTag:'OBV-X',source:'ai_sim',researchPaper:true,runDevice:'desktop',quote:'USDT',pnl:-3};
  let obvx={key:'obvx',...inactive,active:true,at:now,rows:[row,carried,{...row,id:'research:obvx:other:2:BTCUSDT:100:1',pnl:99},{...row,id:'research:obvx:dev:2:BTCUSDT:50:1',note:'[Backtest]',pnl:99}]};
  globalThis.__pcPaperContext=()=>({owner,mobile:false});
  globalThis.PusulaAccountWorkspace={paperOwner:()=>owner,
   ...Object.fromEntries(['readSpotState','alfaCloudRead','avwapCloudRead'].map(k=>[k,()=>({loaded:true,checkedAt:now,session:null})]))};
  globalThis.PusulaPremiumBotSummary={readWheelSnapshots:()=>keys.filter(k=>k!=='obvx'||obvx).map(k=>k==='obvx'?obvx:{key:k,...inactive})};
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>device}});
  assert.deepEqual(P.read(now),{closed:7,open:-3,activeCount:1});
  obvx=null;
  assert.deepEqual(P.read(now),unknown);
  assert.deepEqual(P.readHub(now).issues.map(x=>x.key),['obvx']);
  obvx={key:'obvx',...inactive};
  assert.deepEqual(P.read(now),{closed:0,open:0,activeCount:0});
 }finally{for(const [key,d]of before)if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key];}
});

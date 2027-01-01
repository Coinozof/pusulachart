import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';const require=createRequire(import.meta.url),J=require('../bot-journal-display.js');
const row=(id,extra={})=>({id,source:'ai_sim',status:'open',botTag:'AVWAP-3X',sym:'BTCUSDT.P',side:'LONG',entryAt:1000,tf:'1d',pnl:2,...extra});
test('both clients show cloud rows and never duplicate',()=>{const a=row('a'),b=row('b',{side:'SHORT'});assert.deepEqual(J.merge([a,b],[a,b],[a,b]),[a,b]);assert.deepEqual(J.merge([a,b],[],[]),[a,b]);});
test('remote close wins over stale device open, remote delete not resurrected',()=>{const a=row('a'),b=row('b'),closed={...a,status:'closed',t:2000,pnl:5};assert.deepEqual(J.merge([closed],[a,b],[a,b]),[closed]);});
test('local new or changed own rows pending without overwriting remote update',()=>{const a=row('a'),update={...a,pnl:3},n=row('n');assert.deepEqual(J.merge([a],[a],[update,n]),[update,n]);assert.deepEqual(J.merge([{...a,pnl:4}],[a],[update]),[{...a,pnl:4}]);});
test('local terminal close can be shown while waiting to publish; remote close remains terminal',()=>{const a=row('a'),c={...a,t:2000,status:'closed',pnl:5};assert.deepEqual(J.merge([a],[a],[c]),[c]);assert.deepEqual(J.merge([{...c,pnl:6}],[a],[c]),[{...c,pnl:6}]);});
test('only same local account owner mobile rows can be published',()=>{const a={...row('a'),source:'ai_sim_mobile',mobileOwner:'native'};assert.equal(J.ownedMobile(a,'research','native'),true);assert.equal(J.ownedMobile(a,'research','other'),false);assert.equal(J.ownedMobile({...a,researchPaper:true,mobileOwner:'research'},'research','native'),true);assert.equal(J.ownedMobile({...a,botTag:'ICT BOT',researchPaper:false},'research','native'),false);});
test('unknown cloud remains unknown if no local rows; backtests excluded',()=>{assert.equal(J.merge(null,[],[]),null);assert.deepEqual(J.merge([],[],[row('fake',{note:'[Backtest]'})]),[]);});
test('RBB aliases are display-only; distinguish VWAP and leave user notes alone',()=>{
 for(const old of ['REV-CZF','RBB-CZF','RBB']){
  assert.equal(J.isRbb(old),true);
  assert.equal(J.rbbLabel(old+' Bot'),'RBB Bot');
  assert.equal(J.rbbNote('Sanal ileri işlem · '+old),'Sanal ileri işlem · RBB');
  assert.equal(J.rbbNote('Özel not: '+old),'Özel not: '+old);
 }
 for(const other of ['RBB · VWAP','RBB-CZF · VWAP','DÖN-CZF','AVWAP-3XG'])assert.equal(J.isRbb(other),false);
});
test('RBB: display each Kraken ID once, including partial PnL, without mutating the source',()=>{
 const open={id:'rev:1',botTag:'REV-CZF',status:'open',side:'LONG',entryAt:50,t:50,entry:99,pnl:3,qty:0.5,initialQty:2};
 const closed={...open,id:'rev:2',side:'SHORT',status:'closed',exitAt:80,t:80,exit:95,pnl:8,qty:0};
 const session={market:'KRAKEN_SPOT_PAPER',symbol:'BTCUSDT',frame:'30m',lastQuote:{price:108},unrealized:4,history:[open,closed,{...open,id:'rev:2'}]};
 const input=structuredClone(session);
 const rows=J.rbbSpotRows({loaded:true,session});
 assert.equal(rows.length,2);
 assert.deepEqual(rows.map(r=>[r.botTag,r.sym,r.tf,r.qty,r.pnl,r.t,r.mark]),[
  ['RBB','BTCUSDT','30d',.5,7,null,108],['RBB','BTCUSDT','30d',2,8,80,95]
 ]);
 assert.ok(rows.every(r=>r.cloudPaper&&r.source==='ai_sim'&&r.testExchange==='kraken'&&r._jIdx===undefined));
 assert.deepEqual(session,input);
 for(const s of [null,{loaded:false,session},{loaded:true,session:{...session,market:'HISTORICAL_OHLC'}}])assert.deepEqual(J.rbbSpotRows(s),[]);
});
test('RBB directions are scoped, word-safe and do not translate arbitrary user text',()=>{
 assert.equal(J.rbbText('REV-CZF · LONG / Short · lo? SH, L-EKLE ve S-EKLE'),'RBB · AL / SAT · AL? SAT, AL-EKLE ve SAT-EKLE');
 assert.equal(J.rbbText('LONGUSDT SHIBUSDT ALGO HH LL Stop LOSS ÇLO LONG_EXT'),'LONGUSDT SHIBUSDT ALGO HH LL Stop LOSS ÇLO LONG_EXT');
 assert.equal(J.rbbLabel('RBB · VWAP LONG'), 'RBB · VWAP LONG');
 assert.deepEqual([1,-1,'L','S','LO','SH','long','short'].map(J.rbbSide),['AL','SAT','AL','SAT','AL','SAT','AL','SAT']);
 assert.equal(J.rbbAlarm('LONG veya SHORT (tek alarm)'),'AL veya SAT (tek alarm)');
 assert.equal(J.rbbAlarm('SHORT | {{ticker}} | {{interval}} | Kapanış: {{close}}'),'SAT | {{ticker}} | {{interval}} | Kapanış: {{close}}');
 assert.equal(J.rbbAlarm('Özel not LONG'), 'Özel not LONG');
 assert.equal(J.rbbAlarm('{"side":"LONG"}'),'{"side":"LONG"}');
});

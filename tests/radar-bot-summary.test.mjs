import {test} from 'node:test';
import assert from 'node:assert/strict';
import api from '../radar-bot-summary.js';
const r=(id,botTag,status,side,pnl,extra={})=>({id,botTag,status,side,pnl,source:'ai_sim',...extra});
test('real journal rows only, unique trade counts and realized/unrealized separated',()=>{
 const x=api.journalSummaries([r('1','AVWAP-3X','open','LONG',8),r('1','AVWAP-3XG','open','LONG',8),r('2','AVWAP-3X','open','SHORT',-3),r('3','AVWAP-3X','closed','SHORT',7),r('4','CZF MTF','open','SHORT',-2,{source:'ai_sim_mobile'}),r('5','ALFA BOT','closed','LONG',999,{note:'ALFA BOT [Backtest]'}),r('6','ALFA BOT','open','LONG',-1),r('7','ALFA BOT','open','SHORT',100,{source:'paper'})]);
 assert.deepEqual(x.avwap,{open:2,closed:1,long:1,short:1,pnl:5,closedPnl:7,known:true});
 assert.equal(x.czf.short,1);assert.equal(x.alfa.open,1);assert.equal(x.alfa.closed,0);
});
test('unknown data is not reported as zero or falsely netted',()=>{
 assert.equal(api.journalSummaries(null).avwap.known,false);
 const s=api.journalSummaries([r('1','ALFA BOT','open','SHORT',null),r('2','ALFA BOT','open','LONG',10),r('3','ALFA BOT','closed','LONG',null),r('4','ALFA BOT','closed','LONG',10)]).alfa;
 assert.equal(s.pnl,null);assert.equal(s.closedPnl,null);
});
test('ICT summary marks existing position with last closed candle; regime portfolio separates open and closed',()=>{
 const snaps=new Map([['BTCUSDT',{cfg:{notional:100,fee:.001},ledger:[{net:8}],open:{side:1,remaining:1,entry:100,fee:.1,fund:0,partialGross:0,partialFee:0}}]]);
 const out=api.ictSummary(snaps,null,new Map([['BTCUSDT',{rows:[[0,0,0,0,105]]}]]),false);
 assert.equal(out.closed,1);assert.equal(out.long,1);assert.ok(Math.abs(out.pnl-4.795)<1e-9);
 assert.equal(api.ictSummary(snaps,null,new Map(),false).pnl,null);
 assert.equal(api.ictSummary(snaps,{net:11},new Map(),true).pnl,3);
});

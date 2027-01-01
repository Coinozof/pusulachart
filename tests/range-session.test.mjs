import {test} from 'node:test';
import assert from 'node:assert/strict';
import {init,members,choose,buildLane,latchRemoved,advance,settle,pending,profileKey,display,MARKET,HOUR,receiptProfiles,readyProfileIds,saveReceipt,sameSetup} from '../range-session.mjs';
const A=Date.UTC(2026,0,1),list=[{id:'a',pairs:['BTCUSDT.P','BTCUSDT','BTC-USDT-OKX-F',{s:'ETHUSDT.P',src:'okx'},'SOLUSDT.P','WUSDT.P']},{id:'b',pairs:['BTCUSDT.P']}],
 profile={frame:'2h',period:8,multiplier:8,score:3.1,eligible:true,net:50,history:[]};
const quote=(t,price=100)=>({source:MARKET,bid:price,ask:price+.1,exchangeAt:t,receivedAt:t});
const market=(t,px=100)=>({now:t,quotes:{BTCUSDT:quote(t,px)},funding:{BTCUSDT:[]}});
test('scope is exact favorite list; unsupported exchange strings/objects do not turn into Binance',()=>{
 assert.deepEqual(members(list,'a'),['BTCUSDT','SOLUSDT','WUSDT']);
 assert.deepEqual(choose(list,'a','ETHUSDT'),[]);
 assert.deepEqual(members(list,'all_favs'),['BTCUSDT','SOLUSDT','WUSDT']);
});
test('removal latches, refuses old close price, closes just once without flipping, preserves ledger and re-add does not enable',()=>{
 let l=buildLane(profile,'a','BTCUSDT',100,A),id=l.id,t=A+2*HOUR;
 l=advance(l,{event:{at:t,side:1},quote:quote(t),market:market(t),now:t});
 const old={...init(),lanes:{[id]:l}};
 const removed=latchRemoved(old,[{id:'a',pairs:['SOLUSDT.P']},list[1]]);
 assert.equal(removed.lanes[id].blocked,true);assert.ok(pending(removed.lanes[id]));assert.ok(!old.lanes[id].blocked);
 const b=removed.lanes[id];assert.equal(latchRemoved(removed,list),removed);
 assert.equal(advance(b,{event:{at:t+2*HOUR,side:-1},now:t+2*HOUR}),b);
 assert.throws(()=>settle(b,market(b.removedAt-1000),'Favoriden çıkarıldı'),/taze fiyat/);
 const closed=settle(b,market(b.removedAt,101),'Favoriden çıkarıldı');
 assert.equal(closed.position,null);assert.equal(closed.ledger.length,1);assert.equal(closed.ledger[0].side,1);
 assert.equal(closed.ledger[0].before,100);assert.ok(closed.ledger[0].net>0);assert.ok(closed.blocked);
 assert.equal(settle(closed,market(b.removedAt+4000),'Favoriden çıkarıldı'),closed);
 assert.equal(display(closed).length,1);
});
test('a late signal or same direction cannot open after removal or add to position',()=>{
 let l=buildLane(profile,'a','BTCUSDT',100,A),t=A+2*HOUR;
 const delayed=advance(l,{event:{at:t,side:1},quote:quote(t+95000),market:market(t+95000),now:t+95000});
 assert.equal(delayed.position,null);assert.equal(delayed.edge,t);
 const first=advance(l,{event:{at:t,side:1},quote:quote(t),market:market(t),now:t});
 const same=advance(first,{event:{at:t+2*HOUR,side:1},quote:quote(t+2*HOUR),market:market(t+2*HOUR),now:t+2*HOUR});
 assert.deepEqual(same.position,first.position);
});

test('explicitly selected, eligible negative manual profile keeps exact settings and neutral reference',()=>{const l=buildLane({...profile,manual:true,net:-5,score:null,period:6,multiplier:2},'a','BTCUSDT',100,A);assert.equal(l.profile.period,6);assert.equal(l.profile.multiplier,2);assert.equal(l.reference,null);});

test('new receipt with same selection cannot start old optimum or failed member; exact same setup preserves lane data',()=>{
 const sig='same config',btc=profileKey('a','BTCUSDT'),sol=profileKey('a','SOLUSDT');
 const oldA={signature:sig,scope:'a',symbol:'BTCUSDT',cash:100,best:profile};
 const oldB={...oldA,symbol:'SOLUSDT'};
 const laneA={...buildLane(profile,'a','BTCUSDT',100,A),testSignature:sig},laneB={...buildLane(profile,'a','SOLUSDT',100,A),testSignature:sig};
 const original={...init(),saved:{[btc]:oldA,[sol]:oldB},lanes:{[btc]:laneA,[sol]:laneB},receipts:{[sig]:{ids:[btc,sol]}},plans:{[sig]:{ids:[btc,sol]}}};
 assert.deepEqual(readyProfileIds(original,sig,[btc,sol]),[btc,sol]);
 const newA={...oldA,best:{...profile,frame:'4h',period:6,multiplier:2}};
 const next=saveReceipt(original,{signature:sig,ids:[btc],saved:{...original.saved,[btc]:newA},form:{},completedAt:A+HOUR});
 assert.equal(next.plans[sig],undefined);
 assert.deepEqual(receiptProfiles(next,sig,[btc,sol]),[newA]);assert.deepEqual(readyProfileIds(next,sig,[btc,sol]),[]);
 // Even if an obsolete installation plan survived a restored snapshot, its
 // old parameter values and the failed member may not produce new fills.
 const obsolete={...next,plans:original.plans};
 assert.deepEqual(readyProfileIds(obsolete,sig,[btc,sol]),[]);
 const freshLane={...buildLane(newA.best,'a','BTCUSDT',100,A),testSignature:sig};
 const installed={...obsolete,lanes:{...obsolete.lanes,[btc]:freshLane}};
 assert.deepEqual(readyProfileIds(installed,sig,[btc,sol]),[btc]);
 assert.equal(sameSetup(freshLane,newA),true);assert.equal(sameSetup(laneA,newA),false);
 assert.equal(next.lanes[btc],laneA); assert.equal(next.lanes[sol],laneB);
});

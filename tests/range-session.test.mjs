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

test('GERAR uses current equity as the entire notional; a loss does not restore initial capital',()=>{
 for(const initial of [100,1000]){
  const enter=A+2*HOUR,flip=A+4*HOUR;
  const base=buildLane(profile,'a','BTCUSDT',initial,A);
  const short=advance(base,{event:{at:enter,side:-1},quote:quote(enter),market:market(enter),now:enter});
  assert.equal(short.position.entry*short.position.qty,initial);
  const next=advance(short,{event:{at:flip,side:1},quote:quote(flip,134),market:market(flip,134),now:flip});
  assert.ok(next.cash>0&&next.cash<initial);
  assert.ok(Math.abs(next.position.entry*next.position.qty-next.cash)<1e-8);
  assert.equal(next.ledger[0].cashAfter,next.cash);
  assert.equal(next.position.entryFee,next.cash*.0007);
 }
});
test('an insolvent GERAR pair cannot reverse, refill, or restart, and the other pairs are independent',()=>{
 const t=A+2*HOUR,u=A+4*HOUR;
 const base=buildLane(profile,'a','BTCUSDT',100,A);
 const short=advance(base,{event:{at:t,side:-1},quote:quote(t),market:market(t),now:t});
 const loss=advance(short,{event:{at:u,side:1},quote:quote(u,250),market:market(u,250),now:u});
 assert.ok(loss.cash<0);assert.equal(loss.ledger.length,1);assert.equal(loss.position,null);
 for(const cash of [0,loss.cash]){
  const lane={...loss,cash,testSignature:'cfg'},sol={...buildLane(profile,'a','SOLUSDT',100,A),testSignature:'cfg'};
  const ids=[lane.id,sol.id];
  const saved=Object.fromEntries([lane,sol].map(l=>[l.id,{signature:'cfg',scope:'a',symbol:l.symbol,best:profile,cash:100}]));
  assert.deepEqual(readyProfileIds({saved,lanes:{[lane.id]:lane,[sol.id]:sol},plans:{cfg:{ids}},receipts:{cfg:{ids}}},'cfg',ids),[sol.id]);
  assert.equal(advance(lane,{event:{at:u+2*HOUR,side:1},quote:quote(u+2*HOUR),now:u+2*HOUR}),lane);
 }
});

test('partial GERAR receipt survives deletion; additions and re-additions have no approval',async()=>{
 const {currentReceipt,pruneReceiptMembership,sameSelection,compactProfile}=await import('../range-session.mjs');
 const cfg=(symbols,opts={})=>JSON.stringify([opts.scope??'a',opts.pair??'all',[...symbols].sort(),opts.cash??100,opts.frame??'all',opts.period??null,opts.range??null,opts.from??'2025-01-01',opts.to??'2026-12-31']);
 const names=Array.from({length:20},(_,i)=>'QA'+(100+i)+'USDT'),pass=names.slice(0,-1),id=s=>profileKey('a',s),sig=cfg(names);
 const records=Object.fromEntries(pass.map(s=>[id(s),{signature:sig,scope:'a',symbol:s,cash:100,best:profile}]));
 const org=saveReceipt(init(),{signature:sig,ids:pass.map(id),saved:records,form:{},completedAt:10,rejected:{[names.at(-1)]:'Eksik veri'}});
 const originalPlan={...org,lanes:Object.fromEntries(pass.map(s=>[id(s),{...buildLane(profile,'a',s,100,A),testSignature:sig}])),plans:{[sig]:{ids:pass.map(id)}}};
 assert.equal(receiptProfiles(originalPlan,sig,names.map(id)).length,19);
 assert.equal(currentReceipt(originalPlan,cfg(pass)).signature,sig);
 const shrink=pruneReceiptMembership(originalPlan,[{id:'a',pairs:pass.map(x=>x+'.P')}]);
 assert.deepEqual(shrink.receipts[sig].symbols,pass);assert.equal(shrink.saved,originalPlan.saved);
 assert.deepEqual(readyProfileIds(shrink,sig,pass.map(id)),pass.map(id));
 // remove a passing symbol, then re-add: its existing lane and data are
 // preserved but its old receipt never authorizes it again.
 const drop=pass[0],rest=pass.slice(1);
 const removedState=pruneReceiptMembership(shrink,[{id:'a',pairs:rest.map(x=>x+'.P')}]);
 const expand=[...names,'NEWUSDT'];
 const readded=pruneReceiptMembership(removedState,[{id:'a',pairs:expand.map(x=>x+'.P')}]);
 assert.equal(readded,removedState);assert.equal(currentReceipt(readded,cfg(expand)).signature,sig);
 assert.deepEqual(receiptProfiles(readded,sig,expand.map(id)).map(p=>p.symbol),rest);
 for(const how of [{scope:'b'},{pair:drop},{cash:99},{frame:'8h'},{period:8},{range:2},{from:'2024-01-01'},{to:'2026-01-01'}]){
  assert.equal(currentReceipt(readded,cfg(expand,how)),null);assert.equal(sameSelection(sig,cfg(expand,how)),false);
 }
 const newSig=cfg(rest),later=saveReceipt(readded,{signature:newSig,ids:[],saved:records,form:{},completedAt:11,rejected:Object.fromEntries(rest.map(s=>[s,'Risk']))});
 assert.equal(currentReceipt(later,cfg(expand)).signature,newSig);assert.equal(receiptProfiles(later,newSig,expand.map(id)).length,0);
 const rec={...records[id(drop)],results:Array.from({length:2100},()=>({frame:'2h',period:8,multiplier:8,net:-1.234567890123456,score:2.1234567890123456,closed:100,openNet:1.9876543210987,total:.753086430975244,dd:.4213456789,exhausted:false,risk:false,eligible:false})),best:{...profile,history:Array.from({length:20},(_,k)=>({entryAt:A+k,exitAt:A+k+1,before:100,net:k-2}))}};
 const large=Object.fromEntries(names.map(s=>[id(s),{...rec,symbol:s}]));
 const bytes=x=>Buffer.byteLength(JSON.stringify(x));
 const compact=Object.fromEntries(Object.entries(large).map(([id,p])=>[id,compactProfile(p,sig)]));
 assert.ok(bytes(large)>5*1024*1024);assert.ok(bytes(compact)<100*1024);
 assert.ok(Object.values(compact).every(p=>!('results' in p)&&p.best.history.length===20));
 console.log('20×2100 size (bytes):',bytes(large),bytes(compact));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import J from '../bot-journal-display.js';
import R from '../research-journal.js';
import X from '../radar-trade-export.js';
import * as AV from '../cloudflare/avwap-cloud-runtime.mjs';
import * as AL from '../cloudflare/alfa-cloud-runtime.mjs';

const market='KRAKEN_SPOT_PAPER', t=1800000000000,period=1800000,frame='30m',symbol='BTCUSDT';
const quote=(at,price)=>({source:market,bid:price,ask:price+.1,exchangeAt:at,receivedAt:at,symbol});
const row={id:'1',status:'closed',source:'ai_sim',sym:'BTCUSDT.P',botTag:'REV-CZF',quote:'USDT',entryAt:t,t:t+period};
const near=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-8,JSON.stringify({a,b}));
test('exact final snapshot only: no active, entry cash, order size, stale TP, ADD or estimated open value',()=>{
 const partial={kind:'TP1',at:t+1,cashAfter:101};
 const p={...row,account:300,cashAtEntry:400,value:500,pnl:10,realizedPartialPnl:2,fills:[partial]};
 assert.equal(J.closeCash(p),null);
 assert.equal(J.closeCash({...p,fills:[partial,{kind:'ADD',at:p.t,cashAfter:1000}]}),null);
 assert.equal(J.closeCash({...p,status:'open',cashAfter:100}),null);
 assert.equal(J.closeCash({...p,cashAfter:0}),0);
 assert.equal(J.closeCash({...p,balanceAfter:-1}),-1);
 assert.equal(J.closeCash({...p,fills:[partial,{kind:'STOP',at:p.t,cashAfter:97.25}]}),97.25);
 assert.equal(J.closeCashText({...p,cashAfter:1001.5,quote:'USD'}),'1.001,50 USD');
 const csv=X.csv(X.journalRows([{...p,cashAfter:91.25},p,{...p,status:'open',cashAfter:5}],p.botTag,x=>x.botTag));
 assert.match(csv,/Kapanış Sonrası Bakiye/);assert.match(csv,/;91,25\r\n/);
 assert.equal(csv.trim().split('\r\n').length,3);
});
test('Kraken AVWAP real ledger replay: original TP+target/stop, no double counting or mutation',()=>{
 const k=symbol+'|'+frame;
 let r=AV.seed({symbols:[symbol],policy:{scope:'current',frame,strategy:'protected',cash:100,available:100,allocation:'percent',amount:100,leverage:1},strategy:{tpMode:'protected'}},{BTCUSDT:'XBTUSDT'},{[k]:{at:t}},t);
 const history=()=>{
  const s=AV.summarize(r);
  for(const p of s.history)delete p.cashAfter;
  const copy=structuredClone(s),items=J.cloudHistory({session:s});
  assert.deepEqual(s,copy);
  return items;
 };
 for(const [time,price,dir] of [[1,100,1],[1.5,103],[2,105,1],[3,100,-1],[4,110]]){
  const now=t+time*period;
  r=AV.step(r,{events:dir?{[k]:{at:now,price:100,line:100,side:dir,h3:dir===-1,l3:dir===1,frame,frameMs:period}}:{},quotes:{BTCUSDT:quote(now,price)},now});
  if([1,1.5,3].includes(time))assert.equal(J.closeCash(history().at(-1)),null);
  if([2,4].includes(time))near(J.closeCash(history().at(-1)),r.cash);
 }
 assert.equal(history().length,2);
 near(J.closeCash(history()[0]),100+r.ledger[0].net);
});
test('Kraken Alfa real fill prices and entry fees: both directions, open TP then stop',()=>{
 for(const side of [1,-1]){
  const config={symbols:[symbol],scope:'current',frame,variant:'trigger',minConfidence:55,wallet:{initial:1000}};
  let s=AL.create(config,{BTCUSDT:'XBTUSDT'},t);
  for(const [i,move]of [0,11,-3].entries()){
   const now=t+30000+i*60000,plan={id:'a',symbol,tf:frame,side,signalAt:now,entryAt:now,stop:100-5*side,tp1:100+10*side,tp2:100+15*side,confidence:70,reasons:['BULL_SWEEP']};
   s=AL.advance(s,{now,quotes:{BTCUSDT:quote(now,100+move*side)},plans:i?[]:[plan]});
   const summary=AL.summary(s);
   delete summary.history[0].cashAfter;
   const [p]=J.cloudHistory({session:summary});
   if(i<2)assert.equal(J.closeCash(p),null);
   else near(J.closeCash(p),s.ledger.cash);
  }
 }
});
function session(initial=100){
 const base={...row,market,botTag:'AVWAP-3XG',testExchange:'kraken',cloudPaper:true,side:'LONG',entry:100,funding:0,qty:0};
 const buy={kind:'ENTRY',at:t,price:100,qty:1};
 const first={...base,id:'A',pnl:5,net:5,fees:1,fills:[buy,{kind:'TARGET',price:106,qty:1,fee:1,at:t+period,net:5}]};
 const partial={...base,id:'B',status:'open',pnl:-1000,net:2,fees:.5,qty:.5,fills:[buy,{kind:'TP1',price:105,qty:.5,fee:.5,at:t+1,net:2}]};
 return {initialCash:initial,cash:initial+7,fees:1.5,strategy:'AVWAP-3XG',market,history:[first,partial]};
}
test('entire book before filtering, realized TP on another trade, never marked P/L; separate archive and session',()=>{
 const s=session(300),a=session(10),legacy={history:session(50).history};
 assert.deepEqual(J.cloudHistory({session:s,archives:[a,legacy]}).map(J.closeCash),[307,null,17,null,null,null]);
 for(const change of [x=>x.history.pop(),x=>x.history.push(x.history[0]),x=>x.history[1].quote='USD',x=>x.history[0].botTag='ALFA BOT',x=>x.history[1].funding=2,
  x=>x.history[1].fills[1].at=t+period,x=>x.history[0].fees=2,x=>x.cash=50,x=>x.fees=0,x=>x.initialCash=undefined]){
  const sample=session();change(sample);
  assert.equal(J.closeCash(J.cloudHistory({session:sample})[0]),null);
 }
});
test('all supported local forward ledgers are read only, complete and unfiltered; suppress ambiguous overlaps and missing history',()=>{
 const p={id:'a',symbol,side:1,entryAt:t+1,exitAt:t+2,entry:100,exitPrice:105,qty:1,net:4.50,realized:4.50,cardPolicy:true},
   q={...p,id:'b',symbol:'ETHUSDT',entryAt:t+3,exitAt:t+4,net:-6,realized:-6};
 for(const key of ['ict','hybrid','senior','sniper','star','bakome','darula','apex','fractal']){
  const result={initial:200,final:198.5,open:0,closed:2,ledger:[q,p],openPositions:[]};
  const before=structuredClone(result),list=x=>R.rows(key,x,t,'test',true).map(J.closeCash);
  assert.deepEqual(list(result),[198.5,204.5],key);
  assert.deepEqual(result,before);
  assert.deepEqual(list({...result,ledger:[{...q,entryAt:t+1},p]}),[198.5,null]);
  assert.deepEqual(list({...result,ledger:[p]}),[null]);
  assert.deepEqual(list({...result,final:199}),[null,null]);
  assert.deepEqual(list({...result,open:1,openPositions:[{...p,id:'c',mark:140,symbol:'SOLUSDT'}]}),[null,null,null]);
 }
 const existing={...p,cashAfter:19.75};
 assert.deepEqual(R.rows('rev',{ledger:[existing]},t,'test',false).map(J.closeCash),[19.75]);
});

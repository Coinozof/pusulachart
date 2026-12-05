import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createContext,runInContext} from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=html.slice(html.indexOf('const paperTypeNames='),html.indexOf('function paperFeedMatches('));
const frame={k:'5d',ms:300_000}, bar=(i,o,h,l,c,confirmed=true)=>({t:i*frame.ms,o,h,l,c,confirmed});
const {makePaperTrade,scanPaperTrade,paperHasHistoryGap}=runInContext(code+'\n({makePaperTrade,scanPaperTrade,paperHasHistoryGap})',
  createContext({pineBarCloseTime:(bar,tf)=>bar.t+tf.ms,pineBarConfirmed:(bar,tf,now)=>bar.confirmed ?? bar.t+tf.ms<=now,
    latestConfirmedBarIndex:bars=>bars.findLastIndex(bar=>bar.confirmed)}));
const first=bar(0,105,110,80,105), start=15_000;
const market={id:'test',sym:'BTCUSDT',tf:frame.k,feed:'bn',quote:'USDT'};
function order(values) {
  return makePaperTrade({kind:'market',side:'LONG',qty:2,feeRate:1,price:105,stop:null,target:null,...values},market,first,frame,start);
}
const end=i=>(i+1)*frame.ms;

test('market orders enter at the available quote, ignore the placement candle and charge both fills',()=>{
  const trade=order({stop:90,target:116});
  assert.equal(trade.entry,105);
  assert.equal(trade.entryAt,start);
  assert.equal(trade.entryFee,2.1);
  assert.equal(scanPaperTrade(trade,[first,bar(1,109,116,92,110,false)],frame,end(1)),false);
  assert.equal(trade.status,'open');
  assert.equal(scanPaperTrade(trade,[first,bar(1,109,116,92,110)],frame,end(1)),true);
  assert.equal(trade.exit,116);
  assert.equal(trade.reason,'target');
  assert.equal(trade.gross,22);
  assert.equal(trade.fees,4.42);
  assert.equal(trade.pnl,17.58);
  assert.equal(scanPaperTrade(trade,[first,bar(1,109,116,92,110)],frame,end(1)),false);
});

test('limit entry ignores a target crossed earlier in the candle and stops at a worse gap price',()=>{
  const trade=order({kind:'limit',price:100,stop:94,target:108,feeRate:0});
  const opened=bar(1,104,110,97,102);
  scanPaperTrade(trade,[first,opened],frame,end(1));
  assert.equal(trade.status,'open');
  assert.equal(trade.entry,100);
  assert.equal(trade.entryPhase,'intrabar');
  scanPaperTrade(trade,[first,opened,bar(2,92,110,89,109)],frame,end(2));
  assert.equal(trade.exit,92);
  assert.equal(trade.exitPhase,'open');
  assert.equal(trade.pnl,-16);
});

test('short stop gaps fill at the opening price and keep the signed result',()=>{
  const trade=order({kind:'stop',side:'SHORT',price:100,target:90,stop:111,feeRate:0});
  scanPaperTrade(trade,[first,bar(1,97,99,87,92)],frame,end(1));
  assert.equal(trade.entry,97);
  assert.equal(trade.entryAt,frame.ms);
  assert.equal(trade.exit,90);
  assert.equal(trade.pnl,14);
});

test('when both stops can be reached, nearest extreme is first and ties favor the adverse side',()=>{
  const long=order({stop:95,target:115,feeRate:0});
  const short=order({side:'SHORT',stop:115,target:95,feeRate:0});
  const both=bar(1,105,115,95,105);
  for(const trade of [long,short]) {
    scanPaperTrade(trade,[first,both],frame,end(1));
    assert.equal(trade.reason,'stop');
    assert.equal(trade.pnl,-20);
  }
});

test('paper tracking waits on missing continuous candles and can resume without duplicate fills',()=>{
  const trade=order({kind:'limit',price:95,feeRate:0});
  const gap=bar(2,100,110,88,102);
  assert.equal(scanPaperTrade(trade,[first,gap],frame,end(2)),false);
  assert.equal(paperHasHistoryGap(trade,[first,gap],frame),true);
  scanPaperTrade(trade,[first,bar(1,100,108,98,101),gap],frame,end(2));
  assert.equal(trade.status,'open');
  assert.equal(trade.entry,95);
  assert.equal(paperHasHistoryGap(trade,[first,gap],frame),false);
});

test('a pre-submission range and cancelled orders never supply a fill',()=>{
  const trade=order({kind:'limit',price:95,feeRate:0});
  trade.submittedAt=frame.ms+10_000;
  scanPaperTrade(trade,[first,bar(1,100,110,86,100)],frame,end(1));
  assert.equal(trade.status,'pending');
  trade.status='cancelled';
  assert.equal(scanPaperTrade(trade,[first,bar(2,90,99,85,92)],frame,end(2)),false);
  assert.equal(trade.entry,undefined);
});

test('invalid directions, bracket prices and order prices are rejected before saving',()=>{
  assert.throws(()=>order({qty:0}));
  assert.throws(()=>order({feeRate:-1}));
  assert.throws(()=>order({kind:'limit',price:106}));
  assert.throws(()=>order({side:'SHORT',stop:95}));
  assert.throws(()=>order({side:'LONG',target:0}));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {apply, create, closeMarket, FEE, history, mark, openNet} from '../obvx-bot-engine.mjs';
import {STEP, WARMUP, compute} from '../obvx-signals.mjs';

const start = Date.UTC(2026,0,1);
const btc = 'BTCUSDT', eth = 'ETHUSDT', key = btc+'|2h';
const policy = {market:'BINANCE_USDM',frame:'2h',strategy:'tzlema',target:'reverse',
  leverage:1,cash:100,available:100,allocation:'percent',amount:100,maxPair:1};
const event = (i,entry,price=100) => ({at:start+i*STEP,entry,price});
const rates = (at,rate=.001,symbol=btc) => ({symbol,fundingTime:at,markPrice:100,fundingRate:rate});
const quote = (at,bid=99,ask=100) => ({source:policy.market,bid,ask,exchangeAt:at,receivedAt:at});
const old = (s,evt,extra={}) => apply(s,{symbol:btc,frame:'2h',event:evt,historical:true,funding:[],...extra});
const paper = (s,evt,extra={}) => apply(s,{symbol:btc,frame:'2h',event:evt,now:evt.at+1,
  quote:quote(evt.at),funding:[],...extra});
const near = (x,y) => assert.ok(Number.isFinite(x) && Math.abs(x-y)<1e-9,x+' != '+y);

test('OBV-X rejects foreign sources, symbols, mixed modes and unsupported strategy overrides',()=>{
  for(const patch of [{frame:'1h'},{strategy:'rev75'},{leverage:2},{market:'KRAKEN_SPOT_PAPER'},
    {allocation:'broken'},{amount:101},{available:110},{maxPair:2},{maxFrame:0},{maxOpen:-1},
    {stopPct:3},{tp1Stop:'entry'},{target:'pct:1'},{aiScore:50},{slip:.02}]){
    assert.throws(()=>create({...policy,...patch},[btc]),/OBV-X/);
  }
  for(const symbols of [[],[btc,btc],['__proto__'],['BTCUSDT.P'],['BTCUSD'],['ETH/USDT']]){
    assert.throws(()=>create(policy,symbols),/OBV-X/);
  }
  const s=create(policy,[btc]);
  assert.throws(()=>old(s,event(0,1),{symbol:eth}),/OBV-X/);
  assert.throws(()=>old(s,event(0,1),{frame:'4h'}),/OBV-X/);
  assert.throws(()=>old(s,{...event(0,1),at:start-1}),/OBV-X/);
  assert.throws(()=>old(s,event(0,2)),/OBV-X/);
  assert.throws(()=>old(s,event(0,1,0)),/OBV-X/);
  assert.throws(()=>paper(s,event(0,1),{now:start-1}),/zaman/);
  assert.throws(()=>paper(old(s,event(0,1)),event(1,-1)),/birleştirilemez/);
  assert.throws(()=>old(paper(s,event(0,1)),event(1,-1)),/birleştirilemez/);
  assert.throws(()=>closeMarket(old(s,event(0,1)),{}),/ileri sanal/);
  assert.throws(()=>old({...s,engine:'rev'},event(0,1)),/oturum/);
});

for(const d of [1,-1])test('OBV-X '+(d===1?'AL':'SAT')+' charges each side once, flips entire quantity, and compounds',()=>{
  const s=old(create(policy,[btc]),event(0,d));
  const q=100/(100*1.001);
  near(s.cash,100-q*100*FEE);
  near(s.positions[key].initialQty,q);
  near(s.positions[key].entryFee+s.positions[key].initialMargin,100);
  assert.equal(s.positions[key].cashAfter,null);
  const unchanged=old(s,event(1,d,120));
  assert.equal(unchanged.sequence,1);
  assert.equal(unchanged.ledger.length,0);
  near(unchanged.positions[key].qty,q);
  const n=old(unchanged,event(2,-d,105));
  const net=q*(d*(105-100)-FEE*(100+105));
  const rows=history(n,{[key]:104});
  assert.deepEqual(rows.map(r=>r.status),['closed','open']);
  assert.equal(rows[0].reason,'REVERSE');
  assert.equal(rows[0].botTag,'OBV-X');
  assert.equal(rows[0].side,d===1?'LONG':'SHORT');
  assert.equal(rows[0].exitAt,rows[1].entryAt);
  assert.equal(rows[0].exitPrice,rows[1].entry);
  near(rows[0].initialQty,rows[0].fills[0].qty);
  near(rows[0].gross,d*5*q);
  near(rows[0].net,net);
  near(rows[0].pnl,net);
  near(rows[0].fees,q*205*FEE);
  near(rows[0].cashAfter,100+net);
  near(rows[1].cashAtEntry,rows[0].cashAfter);
  assert.equal(rows[1].cashAfter,null);
  near(rows[1].initialQty,(100+net)/(105*1.001));
  near(n.fees,rows[0].fees+rows[1].entryFee);
  assert.equal(rows[0].fills.length,1);
  assert.equal(rows[0].fills[0].kind,'REVERSE');
  near(rows[0].fills[0].net,net);
  rows[0].fills[0].net=0;
  near(n.ledger[0].fills[0].net,net);
  assert.equal(s.ledger.length,0);
});

test('OBV-X funding debits old position through exit, not new one, and retries are idempotent after reload',()=>{
  const a=event(0,1), b=event(1,0), c=event(2,-1);
  const entry=rates(a.at), one=rates(b.at), two=rates(c.at,-.0005);
  const s=old(create(policy,[btc]),a);
  const before=old(s,b,{funding:[entry,one,one,two]});
  const restored=JSON.parse(JSON.stringify(before));
  assert.equal(restored.positions[key].fundingEvents.length,1);
  assert.equal(old(restored,b,{funding:[one]}),restored);
  assert.equal(old(restored,a),restored);
  const q=restored.positions[key].qty;
  const n=old(restored,c,{funding:[entry,one,two]});
  assert.equal(n.ledger[0].fundingEvents.length,2);
  near(n.ledger[0].funding,-q*.05);
  near(n.ledger[0].net,-q*(.05+.20));
  near(n.funding,-q*.05);
  assert.equal(n.positions[key].funding,0);
  const later=old(n,event(3,0),{funding:[two,rates(c.at+1)]});
  near(later.positions[key].funding,n.positions[key].qty*.1);
  near(later.funding,n.funding+n.positions[key].qty*.1);
  near(mark(later,{[key]:100}).equity,100+n.ledger[0].net+openNet(later.positions[key],100));
  assert.deepEqual(restored,before);
});

test('OBV-X malformed funding and conflicting duplicates leave all previous state untouched',()=>{
  const s=old(create(policy,[btc]),event(0,1));
  const x=rates(start+500),prior=JSON.stringify(s);
  for(const funding of [undefined,null,[{...x,fundingRate:null}],[{...x,markPrice:0}],
    [x,{...x,fundingRate:-.0001}],[x,{...x,symbol:eth}],[x,{...x,markPrice:'NaN'}]]){
    assert.throws(()=>old(s,event(1,-1),{funding}),/fonlama/);
    assert.equal(JSON.stringify(s),prior);
  }
});

test('OBV-X isolates equal pair balances, fees, and exits; missing marks never stand in for a price',()=>{
  const s=create(policy,[btc,eth]);
  const x=old(s,event(0,1)), y=old(x,event(0,-1,25),{symbol:eth});
  const z=old(y,event(1,-1,85));
  assert.equal(s.cash,200);
  assert.equal(x.accounts[eth].cash,100);
  near(z.accounts[eth].cash,y.accounts[eth].cash);
  near(z.cash,z.accounts[btc].cash+z.accounts[eth].cash);
  near(z.ledger[0].cashAfter,100+z.ledger[0].net);
  assert.deepEqual(mark(z,{[key]:85}),{equity:null,unrealized:null});
  assert.equal(history(z).at(-1).pnl,null);
  assert.equal(history(z).at(-1).historyUnrealized,null);
  const prices={[key]:86,[eth+'|2h']:22};
  const rows=history(z,prices);
  const m=mark(z,prices);
  near(z.cash+m.unrealized,m.equity);
  near(200+rows.reduce((n,r)=>n+r.pnl,0),m.equity);
  near(rows.find(r=>r.symbol===eth).pnl,openNet(z.positions[eth+'|2h'],22));
  assert.ok(z.drawdown>0);
  assert.equal(history(s).length,0);
});

test('OBV-X fixed and percent sizing respect reserved capital, maxOpen/maxFrame and account boundaries',()=>{
  for(const limit of ['maxOpen','maxFrame']){
    const p={...policy,available:60,amount:50,[limit]:1};
    const s=old(create(p,[btc,eth]),event(0,1));
    near(s.positions[key].initialQty,30/100.1);
    const n=old(s,event(0,-1),{symbol:eth});
    assert.equal(n.sequence,1);
    assert.equal(n.accounts[eth].cash,100);
  }
  const s=old(create({...policy,allocation:'fixed',amount:100},[btc]),event(0,1));
  const n=old(s,event(1,-1,99));
  assert.equal(n.ledger.length,1);
  assert.equal(n.sequence,1); // no additional cash for a new fixed 100 USDT
  assert.deepEqual(n.positions,{});
});

test('OBV-X forward fills use current ask/bid only; stale, swapped and future books cannot consume a signal',()=>{
  const entry=event(0,1,1),s=create(policy,[btc]);
  const book=quote(start,99,101);
  for(const q of [null,{...book,source:'KRAKEN_SPOT_PAPER'},{...book,symbol:eth},
    {...book,bid:102},{...book,exchangeAt:start-1},{...book,exchangeAt:start+1},
    {...book,receivedAt:start+1000}]){
    assert.throws(()=>paper(s,entry,{quote:q}),/kotasyonu/);
  }
  const x=paper(s,entry,{quote:book});
  assert.equal(x.positions[key].entry,101);
  const next=event(1,-1,500);
  const n=paper(x,next,{quote:quote(next.at,108,110)});
  assert.equal(n.ledger[0].exitPrice,108);
  assert.equal(n.positions[key].entry,108);
  assert.equal(n.ledger[0].exitAt,next.at+1);
  assert.equal(n.positions[key].entryAt,next.at+1);
  const last=event(2,1,500);
  const z=paper(n,last,{quote:quote(last.at,80,81),allowEntry:false});
  assert.equal(z.ledger[1].exitPrice,81);
  assert.deepEqual(z.positions,{});
});

test('OBV-X reconnect closes stale reversal at current price without reopening on a missed signal',()=>{
  for(const [i,delay] of [[1,90001],[2,1]]){
    const s=paper(create(policy,[btc]),event(0,1));
    const reverse=event(i,-1),now=reverse.at+delay;
    const n=paper(s,reverse,{quote:quote(now,102,103),now});
    assert.equal(n.ledger[0].exitAt,now);
    assert.equal(n.ledger[0].exitPrice,102);
    assert.deepEqual(n.positions,{});
    assert.equal(paper(n,reverse,{now}),n);
  }
});

test('OBV-X manual paper market close is atomic for the whole bot, preserves history and reconciles commissions',()=>{
  const s=paper(create(policy,[btc,eth]),event(0,1));
  const both=paper(s,event(0,-1),{symbol:eth});
  const now=start+60000;
  const original=JSON.stringify(both);
  const funding={[btc]:[rates(now)], [eth]:[rates(now,.002,eth)]};
  const quotes={[btc]:quote(now,101,102), [eth]:quote(now,90,91)};
  for(const bad of [
    {quotes:{[btc]:quotes[btc]}},
    {quotes:{...quotes,[eth]:quote(start)}},
    {funding:{[btc]:[]}},
    {funding:{...funding,[eth]:[rates(now,.002,btc)]}}
  ]){
    assert.throws(()=>closeMarket(both,{now,quotes,funding,...bad}),/OBV-X/);
    assert.equal(JSON.stringify(both),original);
  }
  const n=closeMarket(both,{now,quotes,funding});
  assert.deepEqual(n.positions,{});
  assert.equal(n.ledger.length,2);
  assert.ok(n.ledger.every(r=>r.reason==='MANUAL_MARKET'));
  assert.equal(n.ledger[0].exitPrice,101);
  assert.equal(n.ledger[1].exitPrice,91);
  near(n.cash,n.ledger.reduce((cash,p)=>cash+p.net,200));
  near(n.fees,n.ledger.reduce((fee,p)=>fee+p.fees,0));
  near(n.funding,n.ledger.reduce((balance,p)=>balance+p.funding,0));
  assert.deepEqual(closeMarket(n,{now,quotes,funding}),n);
  assert.equal(JSON.stringify(both),original);
});

test('OBV-X historical stress uses adverse slippage on both sides only and never changes the base case',()=>{
  const s=create({...policy,slip:.0005},[btc]);
  const x=old(s,event(0,1)), y=old(x,event(1,-1,101));
  near(x.positions[key].entry,100*1.0005);
  near(y.ledger[0].exitPrice,101*.9995);
  near(y.positions[key].entry,101*.9995);
  near(mark(y,{[key]:100}).equity,100+y.ledger[0].net+openNet(y.positions[key],100));
  assert.throws(()=>paper(s,event(0,1)),/kayması/);
});

test('OBV-X BTC USD-M 16–21 Oct 2026: confirmed decisions, next opens and funding match the independent replay',()=>{
  // Reuse the public hourly fixture. The first 62 days warm up the averages.
  const data = JSON.parse(readFileSync(new URL('rev-czf-btc-1h-aug-dec.json',import.meta.url),'utf8'));
  const end = Date.UTC(2026,9,21,8), bars = [];
  for(let j=0;data[j][0]<end;j+=2){
    const [t,o,h,l,,v]=data[j], [u,,h2,l2,c2,v2]=data[j+1];
    assert.equal(u,t+STEP/2);
    bars.push({openTime:t,closeTime:t+STEP,open:o,high:Math.max(h,h2),low:Math.min(l,l2),close:c2,volume:v+v2});
  }
  assert.equal(bars[WARMUP].openTime,Date.UTC(2026,9,16));
  // Binance public rate and mark candle OPEN at each settlement during
  // the held interval, starting 18 Oct 16:00 UTC, including 21 Oct 00:00.
  const ratesAndMarks = [
    [.00005841,81139.03242754], [.00004958,82086.07718116],
    [.0001,82700.35194928], [.00007964,81915.7],
    [.00009208,81907.60434783], [.00007102,81520],
    [.00007856,82580.90706522], [.00006542,82984.7]
  ].map(([fundingRate,markPrice],j)=>({symbol:btc,fundingTime:Date.UTC(2026,9,18,16)+j*4*STEP,
      fundingRate,markPrice,markPriceSource:'BINANCE_MARK_KLINE_OPEN'}));
  const {signals}=compute(bars,{now:end});
  let s=create(policy,[btc]);
  for(let i=WARMUP;i<bars.length;i++){
    const at=bars[i].openTime;
    s=old(s,{at,price:bars[i].open,entry:signals[i-1]},
      {funding:ratesAndMarks.filter(x=>x.fundingTime===at)});
  }
  const prices={[key]:bars.at(-1).close};
  const rows=history(s,prices);
  assert.deepEqual(rows.map(r=>[r.entryAt,r.entry,r.side,r.status]),[
    [Date.UTC(2026,9,18,14),81501,'SHORT','closed'],
    [Date.UTC(2026,9,21),82984.7,'LONG','closed'],
    [Date.UTC(2026,9,21,6),82635.5,'SHORT','open']
  ]);
  assert.notEqual(rows[1].entry,bars[803].close);
  near(rows[0].cashAfter,98.03961057515883);
  near(rows[1].cashAfter,97.43200038226001);
  assert.equal(rows[2].cashAfter,null);
  near(rows[2].pnl,-.7779490428053635);
  near(s.funding,.05987923546871209);
  near(s.fees+rows[2].estimatedExitFee,.5923420768767685);
  near(mark(s,prices).equity,96.65405133945465);
});

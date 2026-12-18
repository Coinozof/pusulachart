import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import '../avwap3x-panel.js';

const sim = globalThis.PusulaAvwap3xSim;
const now = 1_800_000_000_000;
const quote = (overrides = {}) => ({ venue: 'usd-m', bid: 100, ask: 101, receivedAt: now, exchangeAt: now - 100, ...overrides });
const asNumber = value => Number(value);
const entryQuote=(overrides={})=>quote({ask:100.1,...overrides});
const qualityFixture={avwap3xEntryAtr:1,avwap3xEval:{l3Val:99.85,h3Val:100.25}};

test('separate public venue quote books; rejects stale/crossed USD-M and never uses Spot for .P', async () => {
  const seen = [];
  const q = await sim.readQuotes(['BTCUSDT', 'BTCUSDT.P', 'BADUSDT.P', 'OLDUSDT.P', 'ETHUSDT.P'],
    async url => {
      seen.push(url);
      if (url.includes('fapi')) return [
        { symbol: 'BTCUSDT', bidPrice: 100, askPrice: 101, time: now - 100 },
        { symbol: 'BADUSDT', bidPrice: 101, askPrice: 100, time: now },
        { symbol: 'OLDUSDT', bidPrice: 100, askPrice: 101, time: now - 6000 }
      ];
      return [{ symbol: 'BTCUSDT', bidPrice: 110, askPrice: 111 }, { symbol: 'ETHUSDT', bidPrice: 90, askPrice: 91 }];
    }, () => now);
  assert.equal(seen.length, 2);
  assert.equal(q.get('BTCUSDT.P').bid, 100);
  assert.equal(q.get('BTCUSDT').bid, 110);
  for (const s of ['BADUSDT.P', 'OLDUSDT.P', 'ETHUSDT.P']) assert.equal(q.has(s), false);
});

test('fills use the right side of a current quote and reject invalid time', () => {
  assert.equal(sim.price(quote(), 'LONG', true, now), 101);
  assert.equal(sim.price(quote(), 'SHORT', true, now), 100);
  assert.equal(sim.price(quote(), 'LONG', false, now), 100);
  assert.equal(sim.price(quote(), 'SHORT', false, now), 101);
  assert.equal(sim.price(quote({ exchangeAt: NaN }), 'SHORT', true, now), null);
  assert.equal(sim.price(quote({ exchangeAt: now + 3000 }), 'SHORT', true, now), null);
  assert.equal(sim.price(quote({ receivedAt: now - 6000 }), 'SHORT', true, now), null);
});

test('preserves single position and 60s cooldown without a price-distance veto', () => {
  const open = (rows = [], q = quote(), signal = 100, plan = {}) =>
    sim.entry(rows, 'BTCUSDT.P', 'LONG', q, signal, plan, asNumber, now);
  assert.equal(sim.defaults.maxPerScan, 12);
  assert.equal(sim.defaults.margin, 100);
  assert.equal(open().fill, 101);
  assert.equal(open([{ sym: 'BTCUSDT.P', status: 'open', side: 'SHORT' }]), null);
  assert.equal(open([{ sym: 'BTCUSDT.P', status: 'closed', source: 'ai_sim', t: now - 59000 }]), null);
  assert.equal(open([{ sym: 'BTCUSDT', status: 'open' }]).fill, 101);
  assert.equal(open([], quote(), 95).fill, 101);
  assert.equal(open([], null), null);
  const plan = open([], quote(), 100, { tp1: 110, tp2: 102, sl: 105 });
  assert.ok(plan.stop < plan.fill && plan.fill < plan.tp1 && plan.tp1 < plan.tp2);
});

const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
function harness(rows = [], viewer = false, risk, journalSize = 1000) {
  const clock={time:now};
  const env = {
    clock, PusulaAvwap3xSim: sim, state: { journal: rows, journalSize, avwap3xgRisk: risk }, Date: class extends Date { static now() { return clock.time; } },
    avwapPriceWatch:sim.createPriceWatch(), watchedAvwapSymbols:()=>rows.filter(r=>r.status==='open').map(r=>r.sym),
    window: {}, avwap3xgAllowed: () => true, avwap3xgSettings: () => sim.settings(risk), accountWorkspace: { viewer: () => viewer }, saveState() {}, getAiMinOpenConf: () => 90,
    isPhoneUI:()=>viewer, isAvwapPhone:()=>viewer, ownsSimRow:row=>row?.source==='ai_sim',
    canScanSimAlarm:()=>!viewer, getFvg4sSettings:()=>({beEnabled:false}), mobileAvwap:null, mobileCanRun:()=>false,
    avwapRecovery:sim.createRecoveryWatch(), radarAlarms:[], botFlattening:new Set(),
    botJournalTag:row=>row.botTag, desktopBotQuoteSymbol:row=>row.sym,
    parsePriceNumber: asNumber, fmtAiPrice: String, normPairKey: raw => raw.replace(/\.P$/, ''),
    curTf: { k: '30d' }, notifyAiSimTradeClosed() {}
  };
  const from = index.indexOf('  const avwap3xQuoteInfo = ');
  const to = index.indexOf('  // === İşlem Kapanışına Özel', from);
  assert.ok(from > 0 && to > from);
  const qf=index.indexOf('  function radarUsdMBot('), qe=index.indexOf('  // Top-K Ranking',qf);
  vm.runInNewContext(index.slice(qf,qe),env);
  vm.runInNewContext(index.slice(from, to), env);
  return env;
}

test('journal never fills AVWAP-3X at a candle/Spot price; gap stop uses the actual observed quote', () => {
  const row = { source: 'ai_sim', sym: 'BTCUSDT.P', botTag: 'AVWAP-3X', status: 'open', side: 'LONG',
    entry: 105, entryAt: now - 10000, qty: 1, tp1: 110, tp2: 115, stop: 103, target: 110 };
  const other = { ...row, sym: 'ETHUSDT.P', botTag: 'AVWAP-3X S' };
  const env = harness([row, other]);
  assert.equal(env.window.pcUpdateAiSimTrades({ 'BTCUSDT.P': 120 }), false);
  assert.equal(row.status, 'open');
  assert.equal(env.window.pcUpdateAiSimTrades({}, new Map([['BTCUSDT.P', quote()], ['ETHUSDT.P', quote()]]), true), true);
  assert.equal(row.status, 'closed');
  assert.equal(row.reason, 'stop');
  assert.equal(row.exit, 100);
  assert.equal(row.avwap3xExitQuote.exchangeAt, now - 100);
  assert.equal(other.status, 'open');
});

test('opening AVWAP-3X with a book quote and protecting it from cross-bot additions', () => {
  const env = harness(), sym = 'BTCUSDT.P';
  const hit = { sym, signalClose: 100, livePrice: 110, priceStr: '99', ...qualityFixture };
  const plan = { confidence: 95, score: 95, decision: 'AL', rrPlan: { entry: 100 } };
  assert.equal(env.window.pcOpenAiSimTrade(hit, plan, { bot: 'AVWAP-3X' }), null);
  const row = env.window.pcOpenAiSimTrade(hit, plan, { bot: 'AVWAP-3X' }, entryQuote());
  assert.equal(row.entry, 100.1);
  assert.equal(row.value, 100);
  assert.equal(row.maxBuys, 1);
  assert.equal(row.avwap3xSignalPrice, 100);
  assert.equal(env.window.pcOpenAiSimTrade(hit, plan, { bot: 'AVWAP-3X' }, entryQuote()), null);
  assert.equal(env.window.pcOpenAiSimTrade(hit, plan, {bot:'AVWAP-3X S'}),null);
  const other = env.window.pcOpenAiSimTrade(hit, plan, { bot: 'AVWAP-3X S' },entryQuote());
  assert.equal(other.botTag, 'AVWAP-3X S');
  assert.equal(other.entry, 100.1);
  assert.equal(other.maxBuys, 3);
  assert.equal(row.buyCount, 1);
  assert.equal(harness([], true).window.pcOpenAiSimTrade(hit, plan, { bot: 'AVWAP-3X' }, entryQuote()), null);
});

test('one leverage applies to both directions and keeps the lower of the old leverages', () => {
  assert.deepEqual(sim.settings(), {leverage:1,margin:100,maxOpen:12,maxPerScan:12,scoreFloor:90,balance:null,balanceAt:null});
  assert.equal(sim.settings({longX:2,shortX:7}).leverage,2);
  assert.equal(sim.settings({leverage:20}).leverage,10);
  assert.equal(sim.settings({leverage:-1}).leverage,1);
  assert.equal(sim.settings({scoreFloor:97}).scoreFloor,97);
  assert.equal(sim.settings({scoreFloor:96}).scoreFloor,90);
  const cfg={margin:25,leverage:4,maxOpen:1,maxPerScan:4};
  assert.deepEqual(sim.size([],250,'SHORT',cfg),{x:4,margin:25,notional:100,balance:250});
  assert.deepEqual(sim.size([],250,'LONG',cfg),{x:4,margin:25,notional:100,balance:250});
  const open={source:'ai_sim',botTag:'AVWAP-3X',status:'open',avwap3xMarginRemaining:10,value:100};
  assert.equal(sim.size([open],250,'SHORT',cfg),null);
  assert.equal(sim.size([{...open,botTag:'AVWAP-3X S'}], 110, 'LONG', cfg),null);
  assert.deepEqual(sim.budget([open,{...open,status:'closed',pnl:-15}],250),{cash:235,free:225,open:1});
  assert.equal(sim.size([],24.99,'LONG',cfg),null);
});
test('manual balance drives both calculation and budget without double-counting old returns', () => {
  const cfg=sim.settings({balance:1000,balanceAt:now,margin:20,maxOpen:8,leverage:5});
  assert.deepEqual(sim.summary(cfg,2000),{balance:1000,perPosition:100,total:800,marginPct:16});
  const closed=(pnl,t)=>({source:'ai_sim',status:'closed',pnl,t});
  assert.equal(sim.budget([closed(-500,now-100),closed(25,now+1)],3000,cfg).cash,1025);
  assert.equal(sim.summary({balance:0},1000).marginPct,null);
  assert.equal(sim.size([],2000,'LONG',{...cfg,balance:0}),null);
});

test('ranking compares the last three closed 30-minute bars to the previous three, without funding', () => {
  const ms=30*60*1000;
  const bar=(net,i)=>({t:now+i*ms,v:100,takerNet:net,confirmed:true});
  const bars=[-70,-20,0,0,40,60].map(bar);
  const flow=sim.flowDeltas(bars);
  assert.ok(Math.abs(flow.pressure-19/30)<1e-9);
  assert.equal(sim.frameKey,'30d');
  assert.equal(sim.rank('LONG',flow),92.53);
  assert.equal(sim.rank('SHORT',flow),87.47);
  assert.equal(sim.rank('LONG',{...flow,fundingChange:100}),92.53);
  const reversed=sim.flowDeltas(bars.map(b=>({...b,takerNet:-b.takerNet})));
  assert.equal(sim.rank('SHORT',reversed),92.53);
  const later=[...bars,bar(100,6),bar(100,7)];
  assert.deepEqual(sim.flowDeltas(later,6),flow);
  for (const missing of [bars.slice(1),bars.map((b,i)=>i===5?{...b,takerNet:null}:b),
    bars.map((b,i)=>i===5?{...b,takerNet:101}:b),bars.map((b,i)=>i===5?{...b,confirmed:false}:b),
    bars.map((b,i)=>i===5?{...b,t:b.t+ms}:b)]) {
    const neutral=sim.flowDeltas(missing);
    assert.equal(neutral.pressure,null);
    assert.equal(sim.rank('LONG',neutral),90);
    assert.equal(sim.rank('SHORT',neutral),90);
  }
});

test('journal shows one position sized by margin × leverage; Spot and insufficient margin are rejected', () => {
  const env=harness([], false,{leverage:5,margin:30,maxOpen:4},60);
  const open=(sym, decision, q=entryQuote())=>env.window.pcOpenAiSimTrade(
    {sym,signalClose:100,...qualityFixture},{decision,confidence:95,score:98},{bot:'AVWAP-3X'},q
  );
  assert.equal(open('BTCUSDT','AL',quote({venue:'spot'})),null);
  assert.equal(open('BTCUSDT.P','AL',quote({venue:'spot'})),null);
  const long=open('BTCUSDT.P','AL'), short=open('ETHUSDT.P','SAT');
  assert.equal(long.avwap3xMargin,30);
  assert.equal(long.avwap3xLeverage,5);
  assert.equal(long.value,150);
  assert.equal(long.qty,150/100.1);
  assert.equal(short.avwap3xLeverage,5);
  assert.equal(short.value,150);
  assert.equal(short.qty,150/100);
  assert.equal(short.avwap3xAiScore,sim.proximity(100,100.25).score);
  assert.equal(open('SOLUSDT.P','AL'),null);
});

test('the actual radar ranks the closest adjusted score before a higher base score', () => {
  const env=harness([],false,{maxOpen:3,maxPerScan:1});
  Object.assign(env,{
    avwap3xgSettings:()=>sim.settings(env.state.avwap3xgRisk), updateRightRailAlarmBadge(){},
    evaluateRadarRowAI(h){return {score:h.score,confidence:95,grade:'A+',decision:'AL',side:'LONG',shouldOpen:true};},
    saveRadarAlarms(){},renderRadarAlarms(){},aiNotifiedKeys:new Set(),recordAiSignalLog(){},broadcastAllDevicesAlarm(){},
  });
  const from=index.indexOf('  function applyRadarAlarmHits(');
  const to=index.indexOf('\n  }\n',from)+4;
  assert.ok(from>0 && to>from);
  vm.runInNewContext(index.slice(from,to),env);
  const low={sym:'BTCUSDT.P',signalClose:100,score:95,volumeEntryEligible:true,...qualityFixture,avwap3xEval:{l3Val:100.1}}, high={sym:'ETHUSDT.P',signalClose:100,score:98,volumeEntryEligible:true,...qualityFixture,avwap3xEval:{l3Val:99.6}};
  const excluded={sym:'SOLUSDT.P',signalClose:100,score:100,volumeEntryEligible:false};
  env.applyRadarAlarmHits({bot:'AVWAP-3X',hits:[],notify:{sound:false,pop:false}},[low,high,excluded],
    new Map([[low.sym,entryQuote()],[high.sym,entryQuote()],[excluded.sym,entryQuote()]]));
  assert.equal(env.state.journal.length,1);
  assert.equal(env.state.journal[0].sym,low.sym);
  assert.equal(high.aiRank,0);
  assert.equal(low.aiRank,1);
});


test('low proximity does not veto a fresh 3/3 entry, but stopping still blocks it', () => {
  const env=harness([],false,{scoreFloor:97});
  const open=()=>env.window.pcOpenAiSimTrade({sym:'SOLUSDT.P',signalClose:100,
    avwap3xEval:{l3Val:90}},{score:15,confidence:95,decision:'AL'},{bot:'AVWAP-3X'},entryQuote());
  env.avwap3xgAllowed=()=>false;
  assert.equal(open(),null);
  env.avwap3xgAllowed=()=>true;
  assert.ok(open().avwap3xAiScore<20);
});
test('independent strategy overrides include zero commission and actual net target modes', () => {
  const a=sim.strategy({len1:8,len2:18,feePct:0,tpMode:'net_2'});
  const b=sim.strategy({len1:30,feePct:.24,tpMode:'pure'});
  assert.deepEqual(a,{len1:8,len2:18,len3:100,feePct:0,tpMode:'net_2'});
  assert.deepEqual(b,{len1:30,len2:50,len3:100,feePct:.24,tpMode:'pure'});
  for (const side of ['LONG','SHORT']) {
    const q=quote({bid:100,ask:100});
    const entry=(mode, fee)=>sim.entry([], 'BTCUSDT.P',side,q,100,{avwapTpMode:mode,avwapFeeFrac:fee},asNumber,now);
    assert.equal(entry('pure',0).tp1,null);
    assert.equal(entry('net_2',.0024).tp1, side==='LONG'?102.24:97.76);
    assert.equal(entry('net_2',.0024).tp2,null);
    assert.equal(entry('tp1_1_pure',0).tp1,side==='LONG'?101:99);
    assert.equal(entry('protected',0).tp1,side==='LONG'?102.7:97.3);
  }
});

test('saved TP mode and commission settle new paper trades without rewriting older positions', () => {
  const open = (mode,fee,sym='BTCUSDT.P')=>({source:'ai_sim',sym,status:'open',botTag:'AVWAP-3X',side:'LONG',
    entry:100,entryAt:now-10000,qty:1,value:100,stop:98,
    target:mode==='pure'?null:101,tp1:mode==='pure'?null:101,tp2:null,
    avwap3xStrategy:sim.strategy({tpMode:mode,feePct:fee*100}),avwapTpMode:mode,avwapFeeFrac:fee});
  const q=price=>new Map([['BTCUSDT.P',quote({bid:price,ask:price+.01})]]);
  const pure=open('pure',0);
  const p=harness([pure]);
  p.window.pcUpdateAiSimTrades({},q(104),true);
  assert.equal(pure.status,'open');
  const whole=open('net_1',.001);
  harness([whole]).window.pcUpdateAiSimTrades({},q(102),true);
  assert.equal(whole.status,'closed');
  assert.equal(whole.pnl,1.9);
  const half=open('tp1_1_pure',0);
  const h=harness([half]);
  h.avwapRecovery.open(half,quote({exchangeAt:now-9000,receivedAt:now-9000}));
  h.window.pcUpdateAiSimTrades({},q(102),true);
  assert.equal(half.qty,.5);
  assert.equal(half.stop,98);
  h.clock.time+=1000;
  h.window.pcUpdateAiSimTrades({},new Map([['BTCUSDT.P',quote({bid:97,ask:97.01,exchangeAt:now+900,receivedAt:now+1000})]]),true);
  assert.equal(half.status,'closed');
  assert.equal(half.pnl,-.5);
});

test('AVWAP quote watch separates loading, partial coverage, outage and recovery without editing positions',()=>{
  const watch=sim.createPriceWatch(), symbols=['BTCUSDT.P','ETHUSDT.P','btcusdt.p'];
  assert.deepEqual(watch.snapshot(symbols,now),{asOf:now,total:2,fresh:0,missing:0,lastAt:null});
  watch.valid('BTCUSDT.P',now+1000);
  assert.deepEqual(watch.snapshot(symbols,now+2000),{asOf:now+2000,total:2,fresh:1,missing:0,lastAt:now+1000});
  watch.valid('BTCUSDT.P',now+11000);
  assert.deepEqual(watch.snapshot(symbols,now+12000),{asOf:now+12000,total:2,fresh:1,missing:1,lastAt:now+11000});
  assert.deepEqual(watch.snapshot(symbols,now+23000),{asOf:now+23000,total:2,fresh:0,missing:2,lastAt:now+11000});
  watch.valid('BTCUSDT.P',now+24000);
  watch.valid('ETHUSDT.P',now+24000);
  assert.equal(watch.snapshot(symbols,now+24000).fresh,2);
  assert.equal(watch.snapshot([],now+25000).total,0);
  assert.equal(watch.snapshot(symbols,now+26000).lastAt,null);
});

test('recovery uses full active target, current bid/ask, and does not fabricate a past fill', ()=>{
  for(const [side,bid,ask,reason,expected,level] of [
    ['LONG',94,94.1,'stop',94,95],
    ['LONG',106,106.1,'target',106,105],
    ['LONG',100,100.1,'open',null,null],
    ['SHORT',104.9,106,'stop',106,105],
    ['SHORT',94,94.1,'target',94.1,95],
    ['SHORT',94,96,'open',null,null]
  ]){
    const short=side==='SHORT';
    const row={id:'recover',source:'ai_sim',sym:'BTCUSDT.P',botTag:'AVWAP-3X',status:'open',side,
      entry:100,entryAt:now-15000,qty:2,stop:short?105:95,target:short?95:105,tp1:short?95:105,tp2:short?90:110};
    const env=harness([row]), check=env.window.pcUpdateAiSimTrades;
    env.avwapRecovery.open(row,quote({exchangeAt:now-14000,receivedAt:now-14000}));
    env.avwapRecovery.gap(row,now-2000);
    check({},new Map([['BTCUSDT.P',quote({bid,ask,exchangeAt:now-2100})]]),true);
    assert.equal(row.status,'open','must ignore a quote from before the interruption');
    assert.equal(row.avwap3xRecovery,undefined);
    const fresh=quote({bid,ask,exchangeAt:now-100});
    check({},new Map([['BTCUSDT.P',fresh]]),true);
    assert.equal(row.status,reason==='open'?'open':'closed');
    assert.equal(row.exit??null,expected);assert.equal(row.qty,2);
    assert.equal(row.avwap3xRecovery.action,reason==='open'?'hold':reason);
    assert.equal(row.avwap3xRecovery.level,level);
    if(reason!=='open') {assert.equal(row.reason,reason);assert.equal(row.t,now);}
    const recovered=row.avwap3xRecovery;
    check({},new Map([['BTCUSDT.P',fresh]]),true);
    assert.equal(row.avwap3xRecovery,recovered,'duplicate quote is not a new fill');
  }
});

test('recovery respects the remaining TP2 and stop-only modes',()=>{
  assert.equal(sim.recoveryExit({side:'LONG',stop:101,target:110,tp1:104,tp2:110,tp1Taken:true},105),null);
  assert.deepEqual(sim.recoveryExit({side:'LONG',stop:101,target:110,tp1:104,tp2:110,tp1Taken:true},110),{reason:'target',level:110});
  assert.equal(sim.recoveryExit({side:'LONG',stop:95,target:null,avwapTpMode:'pure'},150),null);
  assert.equal(sim.recoveryExit({side:'LONG',stop:95,target:120,tp2:120,tp1Taken:true,avwapTpMode:'tp1_1_pure'},150),null);
  assert.deepEqual(sim.recoveryExit({side:'SHORT',stop:105},105),{reason:'stop',level:105});
});

test('a failed market read or long silent feed both start recovery, independently per position',()=>{
  const a={id:'a',side:'LONG'}, b={id:'b',side:'SHORT'};
  const tracker=sim.createRecoveryWatch();
  const old=quote({exchangeAt:now-13000,receivedAt:now-13000});
  tracker.open(a,old);tracker.open(b,old);
  const fresh=quote({exchangeAt:now-100});
  assert.equal(tracker.observe(a,fresh,now),'recovery');
  assert.equal(tracker.observe(a,fresh,now),'wait');
  const fresh2=quote({exchangeAt:now,receivedAt:now+100});
  assert.equal(tracker.observe(a,fresh2,now+100),'live');
  assert.equal(tracker.waiting(b,now),true);
  tracker.gap(a,now+120);
  assert.equal(tracker.observe(a,fresh2,now+200),'wait');
  assert.equal(tracker.observe(a,quote({exchangeAt:now+145,receivedAt:now+180}),now+200),'recovery');
});

test('proximity separates all distances while only fresh executable USD-M quotes are valid', () => {
  for (const side of ['LONG','SHORT']) {
    const fill=side==='LONG'?100.1:100;
    const q=(line,quote=entryQuote())=>sim.entryQuality({quote,side,line,now});
    assert.equal(q(fill).score,100);
    assert.ok(q(fill+1).score>q(fill+5).score);
    assert.ok(q(fill+10).ok);
    assert.ok(q(fill+2,quote()).ok); // spread is not an extra entry condition
    assert.equal(q(fill,entryQuote({exchangeAt:now-5100})).reason,'quote');
    assert.equal(q(null).reason,'line');
  }
});
test('entry scan waits up to eight seconds without loosening the exchange age or exit request budget', async () => {
  async function check(delay, exchangeAge, entryScan, expectedBudget) {
    let time=now;
    return sim.readQuotes(['BTCUSDT.P'], async (_, timeout) => {
      assert.equal(timeout,expectedBudget);
      time+=delay;
      return [{symbol:'BTCUSDT',bidPrice:100,askPrice:100.1,time:time-exchangeAge}];
    },()=>time,{entryScan});
  }
  assert.equal((await check(6200,100,true,8000)).has('BTCUSDT.P'),true);
  assert.equal((await check(6200,5100,true,8000)).size,0);
  assert.equal((await check(8001,100,true,8000)).size,0);
  assert.equal((await check(2600,100,false,2500)).size,0);
  assert.equal((await check(1000,100,false,2500)).has('BTCUSDT.P'),true);
});

test('all legacy Radar bot entries and stops require a fresh USD-M quote on the correct side',()=>{
 const tags=['ARSI','FVG 4S','AVWAP-CZF','AVWAP-CZF 2','AVWAP-CZF 3','AVWAP-3X S','AVWAP-2X'];
 for(const bot of tags)for(const side of ['LONG','SHORT']){
  const env=harness(),sym='BTCUSDT.P',hit={sym,signalClose:99,priceStr:'150'};
  const rrPlan=side==='LONG'?{entry:99,sl:95,tp1:110,tp2:115}:{entry:99,sl:107,tp1:93,tp2:89};
  const ev={decision:side==='LONG'?'AL':'SAT',confidence:95,rrPlan};
  const open=q=>env.window.pcOpenAiSimTrade(hit,ev,{id:'fixture',bot,exchange:'bnf'},q);
  assert.equal(open(null),null);
  assert.equal(open(quote({venue:'spot'})),null);
  assert.equal(open(quote({receivedAt:now-6000,exchangeAt:now-6000})),null);
  const row=open(quote({bid:100,ask:101}));
  assert.equal(row.entry,side==='LONG'?101:100,bot+side);
  assert.equal(row.testExchange,'bnf');
  assert.equal(row.signalPrice,99);
  const close=side==='LONG'?93:108;
  env.window.pcUpdateAiSimTrades({[sym]:close});
  assert.equal(row.status,'open',bot+side);
  const q=side==='LONG'?quote({bid:close,ask:94}):quote({bid:107,ask:close});
  env.window.pcUpdateAiSimTrades({},new Map([[sym,q]]));
  assert.equal(row.status,'closed',bot+side);
  assert.equal(row.exit,close,bot+side);
  assert.equal(row.exitQuote.venue,'usd-m');
 }
});

test('archived real Binance book replay is optional and covers 12 actual pairs on both sides', {skip:!process.env.CZF_AUDIT_DIR},()=>{
 const path=process.env.CZF_AUDIT_DIR;
 const snap=JSON.parse(fs.readFileSync(path+'/futures-book.json'));
 const spot=new Map(JSON.parse(fs.readFileSync(path+'/spot.json')).map(r=>[r.symbol,Number(r.price)]));
 const pairs=['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','DOGEUSDT','ADAUSDT','AVAXUSDT','LINKUSDT','SUIUSDT','LTCUSDT','BCHUSDT'];
 for(const p of pairs){
  const r=snap.find(r=>r.symbol===p);assert.ok(r?.time>0);
  const m=JSON.parse(fs.readFileSync(path+'/'+p+'.json')).at(-2);const candle=Number(m[4]);assert.ok(m[6]<r.time&&r.time-m[6]<120000);
  const q={venue:'usd-m',bid:+r.bidPrice,ask:+r.askPrice,receivedAt:r.time,exchangeAt:r.time};
  assert.ok(spot.get(p)<q.bid||spot.get(p)>q.ask,p);
  for(const side of ['LONG','SHORT']){
    const env=harness();env.clock.time=r.time;const sym=p+'.P';
    const enter=side==='LONG'?q.ask:q.bid,exit=side==='LONG'?q.bid:q.ask;
    const rrPlan={entry:candle,sl:enter*(side==='LONG'?.9:1.1),tp1:enter*(side==='LONG'?1.2:.8),tp2:enter*(side==='LONG'?1.3:.7)};
    const row=env.window.pcOpenAiSimTrade({sym,signalClose:candle},{decision:side==='LONG'?'AL':'SAT',confidence:95,rrPlan},
      {bot:'AVWAP-CZF 2',exchange:'bnf'},q);
    assert.equal(row.entry,enter,p+side);
    // Exercise the stop path deterministically at the captured executable price.
    row.stop=exit;
    env.window.pcUpdateAiSimTrades({[sym]:spot.get(p)});
    assert.equal(row.status,'open');
    env.window.pcUpdateAiSimTrades({},new Map([[sym,q]]));
    assert.equal(row.exit,exit,p+side);
  }
 }
});

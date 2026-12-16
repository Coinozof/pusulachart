import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import '../avwap3x-sim.js';

const sim = globalThis.PusulaAvwap3xSim;
const now = 1_800_000_000_000;
const quote = (overrides = {}) => ({ venue: 'usd-m', bid: 100, ask: 101, receivedAt: now, exchangeAt: now - 100, ...overrides });
const asNumber = value => Number(value);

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

test('single $100 entry, 12 new positions per scan, 60s cooldown and 2.5% drift guard', () => {
  const open = (rows = [], q = quote(), signal = 100, plan = {}) =>
    sim.entry(rows, 'BTCUSDT.P', 'LONG', q, signal, plan, asNumber, now);
  assert.equal(sim.maxPerScan, 12);
  assert.equal(sim.notional, 100);
  assert.equal(open().fill, 101);
  assert.equal(open([{ sym: 'BTCUSDT.P', status: 'open', side: 'SHORT' }]), null);
  assert.equal(open([{ sym: 'BTCUSDT.P', status: 'closed', source: 'ai_sim', t: now - 59000 }]), null);
  assert.equal(open([{ sym: 'BTCUSDT', status: 'open' }]).fill, 101);
  assert.equal(open([], quote(), 95), null);
  assert.equal(open([], null), null);
  const plan = open([], quote(), 100, { tp1: 110, tp2: 102, sl: 105 });
  assert.ok(plan.stop < plan.fill && plan.fill < plan.tp1 && plan.tp1 < plan.tp2);
});

const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
function harness(rows = [], viewer = false) {
  const env = {
    PusulaAvwap3xSim: sim, state: { journal: rows }, Date: class extends Date { static now() { return now; } },
    window: {}, accountWorkspace: { viewer: () => viewer }, saveState() {}, getAiMinOpenConf: () => 90,
    parsePriceNumber: asNumber, fmtAiPrice: String, normPairKey: raw => raw.replace(/\.P$/, ''),
    curTf: { k: '30d' }, notifyAiSimTradeClosed() {}
  };
  const from = index.indexOf('  const avwap3xQuoteInfo = ');
  const to = index.indexOf('  // === İşlem Kapanışına Özel', from);
  assert.ok(from > 0 && to > from);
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
  const hit = { sym, signalClose: 100, livePrice: 110, priceStr: '99' };
  const plan = { confidence: 95, decision: 'AL', rrPlan: { entry: 100 } };
  assert.equal(env.window.pcOpenAiSimTrade(hit, plan, { bot: 'AVWAP-3X' }), null);
  const row = env.window.pcOpenAiSimTrade(hit, plan, { bot: 'AVWAP-3X' }, quote());
  assert.equal(row.entry, 101);
  assert.equal(row.value, 100);
  assert.equal(row.maxBuys, 1);
  assert.equal(row.avwap3xSignalPrice, 100);
  assert.equal(env.window.pcOpenAiSimTrade(hit, plan, { bot: 'AVWAP-3X' }, quote()), null);
  const other = env.window.pcOpenAiSimTrade(hit, plan, { bot: 'AVWAP-3X S' });
  assert.equal(other.botTag, 'AVWAP-3X S');
  assert.equal(other.entry, 100);
  assert.equal(other.maxBuys, 3);
  assert.equal(row.buyCount, 1);
  assert.equal(harness([], true).window.pcOpenAiSimTrade(hit, plan, { bot: 'AVWAP-3X' }, quote()), null);
});

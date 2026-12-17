import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const start = html.indexOf('  function runAvwap3xCore(');
const end = html.indexOf('  const avwap3xUniverse', start);
assert.ok(start >= 0 && end > start);

function harness({ lowest = [], highest = [], opposing = [], score = 95, eligibleScore = () => score } = {}) {
  const config = { scoreFloor: 90, feePct: 0, tpMode: 'pure' };
  const context = vm.createContext({
    getAvwap3xSettings: () => config,
    avwap3xTpLabel: m => m,
    avwap3xCalcAll6: bars => {
      const flags = indices => bars.map((_, i) => indices.includes(i));
      const l = flags(lowest), h = flags(highest), h3 = flags([...highest, ...opposing]);
      const values = bars.map(() => 100);
      return { l1Vis: l, l2Vis: l, l3Vis: l, h1Vis: h, h2Vis: h, h3Vis: h3,
        m3: { topH: values, botL: values } };
    },
    PusulaAvwap3xSim: { flowDeltas: (series, length = series.length) => ({ length }), rank: (_, flow) => eligibleScore(flow.length), proximity:()=>({score:100}) }
  });
  vm.runInContext(html.slice(start, end), context);
  const bars = Array.from({ length: 26 }, (_, i) => ({ c: 100, h: 101, l: 99, t: 1797523200000 + i * 1800000 }));
  const scan = n => context.evaluateAvwap3xRadarRow({}, {}, bars.slice(0, n));
  return { bars, scan, run: () => context.runAvwap3xCore(bars) };
}

test('live Long stays ready across consecutive closed 3/3 candles', () => {
  const { scan } = harness({ lowest: [24, 25] });
  assert.equal(scan(24).shouldOpen, false);
  assert.equal(scan(25).side, 'LONG');
  assert.equal(scan(26).side, 'LONG');
  assert.equal(scan(26).avwap3xEval.lCnt, 3);
});

test('live Long is eligible again after the 3/3 condition disappears and reappears', () => {
  const { scan } = harness({ lowest: [23, 25] });
  assert.equal(scan(24).side, 'LONG');
  assert.equal(scan(25).shouldOpen, false);
  assert.equal(scan(26).side, 'LONG');
});

test('a standalone opposite #3 does not veto a complete 3/3; two complete directions wait', () => {
  const { scan, run } = harness({ lowest: [24, 25], opposing: [24], highest: [25] });
  assert.equal(scan(25).side, 'LONG');
  assert.equal(scan(26).shouldOpen, false);
  assert.equal(run().kpis.longCnt, 1);
});

test('backtest enters on the first 3/3 candle and preserves the opposite exit', () => {
  const { bars, run } = harness({ lowest: [23, 24], opposing: [25] });
  const result = run();
  assert.equal(result.kpis.longCnt, 1);
  assert.equal(result.trades[0].entryTime, bars[23].t);
  assert.equal(result.trades[0].exitTime, bars[25].t);
});

test('backtest uses the 3/3 signal even with a formerly restrictive score floor', () => {
  const { run } = harness({ lowest: [24, 25], eligibleScore: length => length === 25 ? 85 : 95 });
  assert.equal(run().kpis.longCnt, 1);
});

test('Short can still qualify on consecutive 3/3 Highest candles', () => {
  const { scan } = harness({ highest: [24, 25] });
  assert.equal(scan(25).side, 'SHORT');
  assert.equal(scan(26).side, 'SHORT');
});

test('automatic AVWAP entry scans wait 5 minutes per alarm without overlapping; mobile stays isolated', () => {
  const scanStart = html.indexOf('  function scanAvwapWhenDue(');
  const scanEnd = html.indexOf('  // Bu sayaç', scanStart);
  assert.ok(scanStart >= 0 && scanEnd > scanStart);
  const desktop = { active: true, id: 'pc', bot: 'AVWAP-3X' };
  const other = { active: true, id: 'other', bot: 'AVWAP-2X' };
  const mobile = { active: true, id: 'phone', bot: 'AVWAP-3X' };
  const avwapLastScanStart = new WeakMap([[desktop, 1000], [mobile, 1000]]);
  const radarInFlight = new Map();
  let phone = false;
  const calls = [];
  const ctx = vm.createContext({
    isAvwapPhone: () => phone, radarAlarms: [desktop, other], mobileAvwap: mobile, radarInFlight,
    avwapLastScanStart, avwapAutomaticScanMs: 300000, evaluateRadarAlarm: ({ id }) => calls.push(id)
  });
  vm.runInContext(html.slice(scanStart, scanEnd), ctx);
  ctx.scanAvwapWhenDue(300999);
  assert.deepEqual(calls, []);
  ctx.scanAvwapWhenDue(301000);
  assert.deepEqual(calls, ['pc']);
  radarInFlight.set('pc', 301000);
  ctx.scanAvwapWhenDue(601000);
  assert.deepEqual(calls, ['pc']);
  phone = true;
  ctx.scanAvwapWhenDue(601000);
  assert.deepEqual(calls, ['pc', 'phone']);
});

// Observed executed Binance USD-M liquidation flow, not estimated levels.
// A closed signal bar is compared with prior, equally sized closed bars.
export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function usdMExecutedLiquidation(packet, symbol, now = Date.now()) {
  const e = packet?.data ?? packet, o = e?.o;
  if (e?.e !== 'forceOrder' || o?.s !== symbol ||
      !['BUY', 'SELL'].includes(o.S) || !['FILLED', 'PARTIALLY_FILLED'].includes(o.X)) return null;
  const time = Number(o.T), price = Number(o.ap), quantity = Number(o.l);
  const observedUsdt = price * quantity;
  if (![time, price, quantity, observedUsdt].every(x => Number.isFinite(x) && x > 0) || time > now + 30_000) return null;
  return { symbol, time, price, side: o.S === 'SELL' ? 'long' : 'short', observedUsdt,
    key: JSON.stringify([symbol, time, o.S, price, quantity, o.z]) };
}

export function scoreLiquidationReversal({
  events, coverage, symbol, direction, barOpen, barClose, zoneLow, zoneHigh, reclaimed
}) {
  const tf = barClose - barOpen, start = barOpen - WEEK_MS;
  if (!reclaimed || !['long', 'short'].includes(direction) || !Number.isSafeInteger(tf) ||
      tf <= 0 || WEEK_MS % tf !== 0 || tf >= WEEK_MS || !(zoneLow <= zoneHigh)) return null;
  // A connected feed may carry zero events. A disconnection is not a zero.
  const coverageRows = [...coverage].sort((a,b)=>a[0]-b[0]);
  let seenThrough = start, missing = 0;
  for (const [from,to] of coverageRows) {
    if (!Number.isFinite(from) || !Number.isFinite(to) || to <= seenThrough || from >= barClose || to <= from) continue;
    if (from > seenThrough) {
      // Planned reconnects can leave short gaps over the reference week.
      // The signal candle itself must be fully covered.
      if (to <= start || from > barOpen || seenThrough >= barOpen || from-seenThrough > 60_000) return null;
      missing += from-seenThrough;
    }
    seenThrough = to;
    if (seenThrough >= barClose) break;
  }
  if (seenThrough < barClose || missing > WEEK_MS * 0.005) return null;
  const prior = new Float64Array(WEEK_MS / tf), seen = new Set();
  let current = 0, total = 0;
  for (const row of events) {
    if (row.symbol !== symbol || row.side !== direction || !Number.isFinite(row.time) ||
        row.time < start || row.time >= barClose || !Number.isFinite(row.observedUsdt) ||
        row.observedUsdt <= 0 || !row.key || seen.has(row.key)) continue;
    seen.add(row.key);
    if (row.time < barOpen) {
      prior[Math.floor((row.time - start) / tf)] += row.observedUsdt;
      total += row.observedUsdt;
    } else if (row.price >= zoneLow && row.price <= zoneHigh) {
      current += row.observedUsdt;
    }
  }
  const positiveBars = prior.filter(x => x > 0);
  if (positiveBars.length < 10 || current === 0) return null;
  const fraction = current / total;
  const multiple = current / (total / positiveBars.length);
  // Size thresholds are configurable candidates, not win probabilities.
  const stars = multiple >= 3 ? 3 : multiple >= 1.5 ? 2 : 1;
  return { stars, observedUsdt: current, weekObservedUsdt: total, fraction, multiple };
}

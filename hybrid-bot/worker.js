/* Generated from the independent paper source modules. No trading or network side effects. */
'use strict';
importScripts('../bot-settings-policy.js?v=card3','../bot-settings-structure.js?v=card3','../sniper-model.js?v=202612261608','../star-model.js?v=202612251259','../session-ifvg.js?v=20261225ifvg1','../bakome-model.js?v=202612251259','../darula-model.js?v=202612251259','../phase-context.js?v=20261225phase1','../fib-evidence.js?v=20261225fib1','../myict-context.js?v=20261225myict1','../brooks-context.js?v=20261225quality1','../rejection-context.js?v=20261225quality1','../ict-model.js?v=202612251259','../ict-portfolio.js?v=202612261608');
importScripts('../alfa-pa-v2/candidates.js?v=20261225pa2','../alfa-pa-v2/mtf.js?v=202612251259');
const modules={"alfa-candidates.js":function(module,exports,require){
'use strict';
// Extracted from production 7f68ad68088e6f0bf91e898749b150941d9a216a, candidate-only research.
  function calcAtrSeries(bars, period = 14) {
    const n = bars.length;
    const out = new Float64Array(n);
    if (n < 2) return out;
    const tr = new Float64Array(n);
    tr[0] = bars[0].h - bars[0].l;
    for (let i = 1; i < n; i++) {
      const h = bars[i].h, l = bars[i].l, pc = bars[i - 1].c;
      tr[i] = Math.max(h - l, Math.abs(h - pc), Math.abs(l - pc));
    }
    let sum = 0;
    for (let i = 0; i < n; i++) {
      sum += tr[i];
      if (i >= period) sum -= tr[i - period];
      out[i] = i >= period - 1 ? sum / period : sum / (i + 1);
    }
    return out;
  }

  function calcRsiSeries(bars, period = 34) {
    const n = bars.length;
    const out = new Array(n).fill(null);
    if (n <= period) return out;
    let gainSum = 0, lossSum = 0;
    for (let i = 1; i <= period; i++) {
      const d = bars[i].c - bars[i - 1].c;
      if (d > 0) gainSum += d; else lossSum -= d;
    }
    let ag = gainSum / period;
    let al = lossSum / period;
    out[period] = al === 0 ? 100 : 100 - (100 / (1 + ag / al));
    for (let i = period + 1; i < n; i++) {
      const d = bars[i].c - bars[i - 1].c;
      ag = (ag * (period - 1) + (d > 0 ? d : 0)) / period;
      al = (al * (period - 1) + (d < 0 ? -d : 0)) / period;
      out[i] = al === 0 ? 100 : 100 - (100 / (1 + ag / al));
    }
    return out;
  }

  function buildHtfBars(bars, factor = 4) {
    const out = [];
    for (let i = 0; i < bars.length; i += factor) {
      const slice = bars.slice(i, i + factor);
      if (!slice.length) continue;
      let h = -Infinity, l = Infinity, v = 0;
      for (const b of slice) {
        if (b.h > h) h = b.h;
        if (b.l < l) l = b.l;
        v += b.v || 0;
      }
      out.push({ t: slice[0].t, o: slice[0].o, h, l, c: slice[slice.length - 1].c, v });
    }
    return out;
  }

  function computeHtfTrend(htfBars, swingLen) {
    if (htfBars.length < swingLen * 3) return 'RANGE';
    let trend = 'RANGE';
    let lastSh = null, lastSl = null;
    for (let i = swingLen; i < htfBars.length; i++) {
      const pIdx = i - swingLen;
      if (pIdx >= swingLen) {
        let isH = true, isL = true;
        const ph = htfBars[pIdx].h, pl = htfBars[pIdx].l;
        for (let k = pIdx - swingLen; k <= pIdx + swingLen; k++) {
          if (htfBars[k].h > ph) isH = false;
          if (htfBars[k].l < pl) isL = false;
        }
        if (isH) lastSh = ph;
        if (isL) lastSl = pl;
      }
      if (lastSh !== null && htfBars[i].c > lastSh) { trend = 'UP'; lastSh = null; }
      if (lastSl !== null && htfBars[i].c < lastSl) { trend = 'DOWN'; lastSl = null; }
    }
    return trend;
  }

  function computeOpenLevels(bars) {
    if (!bars.length) return null;
    const last = bars[bars.length - 1];
    const lastTs = last.t;
    const dLast = new Date(lastTs);

    const h4Start = Math.floor(lastTs / (4 * 3600000)) * (4 * 3600000);
    const dayStart = Date.UTC(dLast.getUTCFullYear(), dLast.getUTCMonth(), dLast.getUTCDate());
    const dow = (dLast.getUTCDay() + 6) % 7;
    const weekStart = dayStart - dow * 86400000;
    const monthStart = Date.UTC(dLast.getUTCFullYear(), dLast.getUTCMonth(), 1);

    const findOpenAt = (tsThreshold) => {
      for (let i = 0; i < bars.length; i++) {
        if (bars[i].t >= tsThreshold) return bars[i].o;
      }
      return bars[0].o;
    };

    const h4_open = findOpenAt(h4Start);
    const daily_open = findOpenAt(dayStart);
    const weekly_open = findOpenAt(weekStart);
    const monthly_open = findOpenAt(monthStart);

    const cur = last.c;
    let score = 0;
    for (const lvl of [monthly_open, weekly_open, daily_open, h4_open]) {
      if (Number.isFinite(lvl)) score += cur >= lvl ? 1 : -1;
    }

    let bias = 'NEUTRAL';
    if (Number.isFinite(daily_open) && Number.isFinite(weekly_open)) {
      if (cur >= daily_open && cur >= weekly_open) bias = 'BULLISH';
      else if (cur < daily_open && cur < weekly_open) bias = 'BEARISH';
      else bias = cur >= daily_open ? 'BULLISH' : 'BEARISH';
    } else {
      bias = score > 0 ? 'BULLISH' : score < 0 ? 'BEARISH' : 'NEUTRAL';
    }

    return { monthly_open, weekly_open, daily_open, h4_open, bias, score };
  }

  function detectCandlePatternsAt(bars, i, atr) {
    const patterns = [];
    if (i < 2) return patterns;
    const c2 = bars[i - 2], c1 = bars[i - 1], c0 = bars[i];
    const body0 = Math.abs(c0.c - c0.o);
    const body1 = Math.abs(c1.c - c1.o);
    const full0 = Math.max(c0.h - c0.l, 1e-9);
    const lowWick0 = Math.min(c0.o, c0.c) - c0.l;
    const upWick0 = c0.h - Math.max(c0.o, c0.c);

    if (c0.c > c0.o && c1.c < c1.o && c0.c >= c1.o && c0.o <= c1.c && body0 >= atr * 0.25) patterns.push('BULL_ENGULF');
    if (c0.c < c0.o && c1.c > c1.o && c0.c <= c1.o && c0.o >= c1.c && body0 >= atr * 0.25) patterns.push('BEAR_ENGULF');
    if (lowWick0 >= body0 * 2.0 && lowWick0 >= full0 * 0.55 && c0.c > c0.o) patterns.push('BULL_PINBAR');
    if (upWick0 >= body0 * 2.0 && upWick0 >= full0 * 0.55 && c0.c < c0.o) patterns.push('BEAR_PINBAR');

    if (body0 >= atr * 0.5 && body1 >= atr * 0.5) {
      const ratio = body0 / Math.max(body1, 1e-9);
      if (ratio >= 0.7 && ratio <= 1.35) {
        if (c1.c < c1.o && c0.c > c0.o && c0.c >= c1.o * 0.998) patterns.push('BULL_RAILROAD');
        else if (c1.c > c1.o && c0.c < c0.o && c0.c <= c1.o * 1.002) patterns.push('BEAR_RAILROAD');
      }
    }

    const isInside = c1.h <= c2.h && c1.l >= c2.l;
    if (isInside) {
      if (c0.l < c2.l && c0.c > c2.l && c0.c >= Math.min(c1.o, c1.c)) patterns.push('BULL_FAKE_SETUP');
      else if (c0.h > c2.h && c0.c < c2.h && c0.c <= Math.max(c1.o, c1.c)) patterns.push('BEAR_FAKE_SETUP');
      else if (c0.c > c2.h) patterns.push('BULL_INSIDE_BREAK');
      else if (c0.c < c2.l) patterns.push('BEAR_INSIDE_BREAK');
    }
    return patterns;
  }

  function runAlfaAnalysis(bars, symName, tfKey, cfg, opts = {}) {
    cfg = {...cfg,mode:'SIGNAL_ONLY'};
    const minTradeTs = Number.isFinite(opts.minTradeTs) ? opts.minTradeTs : 0;
    const maxTradeTs = Number.isFinite(opts.maxTradeTs) ? opts.maxTradeTs : 0;
    const n = bars.length;
    const sw = Math.max(2, Math.min(15, Number(cfg.swingLen) || 7));
    const atrSeries = calcAtrSeries(bars, 14);
    const rsiSeries = calcRsiSeries(bars, Math.max(5, Number(cfg.rsiPeriod) || 34));
    // Research candidate mode only: closed/as-of context provider is mandatory.
    if (typeof opts.contextAt !== 'function' || !(opts.mainMs > 0)) throw Error('causal context required');
    let htfTrend = 'RANGE', openLevels = null;

    let trend = 'RANGE';
    let lastSh = null, prevSh = null;
    let lastSl = null, prevSl = null;
    let shBroken = false, slBroken = false;

    const zones = [];
    const fvgs = [];
    const liq = [];
    const events = [];

    let rState = 0, rAnchor = 0;
    let rsiRange = null;

    const rsiSwHighs = [];
    const rsiSwLows = [];

    let equity = Number(cfg.initialEquity) || 10000;
    const initEq = equity;
    let peakEquity = equity;
    let maxDdPct = 0;
    const feeRate = (Number(cfg.commissionPct) || 0.05) / 100;
    const tp1Ratio = Math.max(0.1, Math.min(0.95, (Number(cfg.tp1CloseRatio) || 90) / 100));
    const positions = [];
    let openPos = null;

    for (let i = 0; i < n; i++) {
      const c = bars[i];
      const decisionAt = c.t + opts.mainMs;
      if (maxTradeTs && decisionAt > maxTradeTs) break;
      const ctx = opts.contextAt(decisionAt);
      htfTrend = ctx.htfTrend;
      openLevels = ctx.openLevels;
      const atr = atrSeries[i] || Math.max((c.h - c.l), 1e-9);
      let barEvent = null;

      const pIdx = i - sw;
      if (pIdx >= sw) {
        let isH = true, isL = true;
        const ph = bars[pIdx].h, pl = bars[pIdx].l;
        for (let k = pIdx - sw; k <= pIdx + sw; k++) {
          if (bars[k].h > ph) isH = false;
          if (bars[k].l < pl) isL = false;
        }
        if (isH) {
          if (lastSh && Math.abs(ph - lastSh.val) <= atr * (Number(cfg.eqTolAtr) || 0.15)) {
            liq.push({ kind: 'EQH', price: ph, idx: pIdx, ts: bars[pIdx].t, swept: false });
          }
          prevSh = lastSh;
          lastSh = { idx: pIdx, val: ph };
          shBroken = false;
          if (rsiSeries[pIdx] !== null) rsiSwHighs.push({ idx: pIdx, val: ph, rsi: rsiSeries[pIdx] });
        }
        if (isL) {
          if (lastSl && Math.abs(pl - lastSl.val) <= atr * (Number(cfg.eqTolAtr) || 0.15)) {
            liq.push({ kind: 'EQL', price: pl, idx: pIdx, ts: bars[pIdx].t, swept: false });
          }
          prevSl = lastSl;
          lastSl = { idx: pIdx, val: pl };
          slBroken = false;
          if (rsiSeries[pIdx] !== null) rsiSwLows.push({ idx: pIdx, val: pl, rsi: rsiSeries[pIdx] });
        }
      }

      if (i >= 1 && rsiSeries[i - 1] !== null && rsiSeries[i] !== null) {
        const rp = rsiSeries[i - 1], rc = rsiSeries[i];
        const sw3 = i - 3;
        let isSw3Low = false, isSw3High = false;
        if (sw3 >= 3) {
          isSw3Low = true; isSw3High = true;
          for (let k = sw3 - 3; k <= sw3 + 3; k++) {
            if (bars[k].l < bars[sw3].l) isSw3Low = false;
            if (bars[k].h > bars[sw3].h) isSw3High = false;
          }
        }
        if (rp <= cfg.rsiOb && rc > cfg.rsiOb) { rAnchor = c.h; rState = 1; }
        else if (rState === 1) {
          if (c.h > rAnchor) rAnchor = c.h;
          if (isSw3Low && bars[sw3].l < rAnchor) {
            const rh = rAnchor, rl = bars[sw3].l, span = rh - rl;
            if (span > 0) {
              rsiRange = {
                high: rh, low: rl, eq: rl + span * 0.5,
                devUp1272: rl + span * 1.272, devUp1414: rl + span * 1.414, devUp1500: rl + span * 1.5,
                devDn0272: rl - span * 0.272, devDn0414: rl - span * 0.414, devDn0500: rl - span * 0.5,
                createdIdx: i
              };
              rState = 2;
            }
          }
        }
        if (rp >= cfg.rsiOs && rc < cfg.rsiOs) { rAnchor = c.l; rState = -1; }
        else if (rState === -1) {
          if (c.l < rAnchor) rAnchor = c.l;
          if (isSw3High && bars[sw3].h > rAnchor) {
            const rl = rAnchor, rh = bars[sw3].h, span = rh - rl;
            if (span > 0) {
              rsiRange = {
                high: rh, low: rl, eq: rl + span * 0.5,
                devUp1272: rl + span * 1.272, devUp1414: rl + span * 1.414, devUp1500: rl + span * 1.5,
                devDn0272: rl - span * 0.272, devDn0414: rl - span * 0.414, devDn0500: rl - span * 0.5,
                createdIdx: i
              };
              rState = 2;
            }
          }
        }
      }

      if (i >= 2) {
        if (c.l > bars[i - 2].h && (c.l - bars[i - 2].h) > atr * 0.25) {
          fvgs.push({ kind: 'BULL_FVG', top: c.l, bottom: bars[i - 2].h, idx: i - 1, filled: false });
        } else if (c.h < bars[i - 2].l && (bars[i - 2].l - c.h) > atr * 0.25) {
          fvgs.push({ kind: 'BEAR_FVG', top: bars[i - 2].l, bottom: c.h, idx: i - 1, filled: false });
        }
      }

      if (lastSh && !shBroken) {
        if (c.c > lastSh.val) {
          shBroken = true;
          const isChoch = trend === 'DOWN';
          barEvent = isChoch ? 'BULL_CHOCH' : 'BULL_BOS';
          events.push({ type: barEvent, idx: i, fromIdx: lastSh.idx, price: lastSh.val });
          trend = 'UP';
          if (lastSl) {
            const orig = bars[lastSl.idx];
            const zTop = Math.max(orig.o, orig.c, lastSl.val + atr * 0.2);
            zones.push({ kind: 'DEMAND', tag: 'VALID_OB', top: zTop, bottom: lastSl.val, originIdx: lastSl.idx, bosIdx: i, mitigated: false, strength: isChoch ? 2 : 1 });
            if (isChoch && prevSl && lastSl.val < prevSl.val) {
              const qc = bars[prevSl.idx];
              zones.push({ kind: 'DEMAND', tag: 'QML', top: Math.max(qc.o, qc.c), bottom: qc.l, originIdx: prevSl.idx, bosIdx: i, mitigated: false, strength: 3 });
            }
            const span = c.h - lastSl.val;
            if (span > atr * 1.5) {
              zones.push({ kind: 'DEMAND', tag: 'OTE', top: c.h - span * 0.618, bottom: c.h - span * 0.786, originIdx: lastSl.idx, bosIdx: i, mitigated: false, strength: 2 });
            }
          }
        } else if (c.h > lastSh.val && c.c <= lastSh.val) {
          barEvent = 'BEAR_SWEEP';
          events.push({ type: 'BEAR_SWEEP', idx: i, fromIdx: lastSh.idx, price: lastSh.val });
        }
      }

      if (lastSl && !slBroken) {
        if (c.c < lastSl.val) {
          slBroken = true;
          const isChoch = trend === 'UP';
          barEvent = isChoch ? 'BEAR_CHOCH' : 'BEAR_BOS';
          events.push({ type: barEvent, idx: i, fromIdx: lastSl.idx, price: lastSl.val });
          trend = 'DOWN';
          if (lastSh) {
            const orig = bars[lastSh.idx];
            const zBot = Math.min(orig.o, orig.c, lastSh.val - atr * 0.2);
            zones.push({ kind: 'SUPPLY', tag: 'VALID_OB', top: lastSh.val, bottom: zBot, originIdx: lastSh.idx, bosIdx: i, mitigated: false, strength: isChoch ? 2 : 1 });
            if (isChoch && prevSh && lastSh.val > prevSh.val) {
              const qc = bars[prevSh.idx];
              zones.push({ kind: 'SUPPLY', tag: 'QML', top: qc.h, bottom: Math.min(qc.o, qc.c), originIdx: prevSh.idx, bosIdx: i, mitigated: false, strength: 3 });
            }
            const span = lastSh.val - c.l;
            if (span > atr * 1.5) {
              zones.push({ kind: 'SUPPLY', tag: 'OTE', top: c.l + span * 0.786, bottom: c.l + span * 0.618, originIdx: lastSh.idx, bosIdx: i, mitigated: false, strength: 2 });
            }
          }
        } else if (c.l < lastSl.val && c.c >= lastSl.val) {
          barEvent = 'BULL_SWEEP';
          events.push({ type: 'BULL_SWEEP', idx: i, fromIdx: lastSl.idx, price: lastSl.val });
        }
      }

      if (openPos) {
        if (openPos.direction === 'LONG') {
          if (c.l <= openPos.sl) {
            const exitP = openPos.sl;
            const gross = (exitP - openPos.entry) * openPos.remQty;
            const fee = exitP * openPos.remQty * feeRate;
            openPos.realizedPnl += (gross - fee);
            equity += (gross - fee);
            openPos.remQty = 0; openPos.status = 'CLOSED'; openPos.exitIdx = i; openPos.exitTs = c.t; openPos.exitPrice = exitP;
            openPos.closeReason = openPos.beActive ? 'BE_STOP' : 'STOP_LOSS';
            openPos = null;
          } else {
            if (!openPos.tp1Hit && c.h >= openPos.tp1) {
              const cQty = Math.min(openPos.qty * tp1Ratio, openPos.remQty);
              const gross = (openPos.tp1 - openPos.entry) * cQty;
              const fee = openPos.tp1 * cQty * feeRate;
              const netTp1 = gross - fee;
              openPos.realizedPnl += netTp1;
              openPos.tp1Pnl = netTp1;
              equity += netTp1;
              openPos.remQty = Math.max(0, openPos.remQty - cQty);
              openPos.tp1Hit = true; openPos.tp1Idx = i; openPos.tp1Ts = c.t;
              if (cfg.moveToBeOnTp1) { openPos.sl = openPos.entry; openPos.beActive = true; }
            }
            if (openPos && c.h >= openPos.tp2) {
              const exitP = openPos.tp2;
              const gross = (exitP - openPos.entry) * openPos.remQty;
              const fee = exitP * openPos.remQty * feeRate;
              openPos.realizedPnl += (gross - fee);
              equity += (gross - fee);
              openPos.remQty = 0; openPos.status = 'CLOSED'; openPos.exitIdx = i; openPos.exitTs = c.t; openPos.exitPrice = exitP;
              openPos.closeReason = 'TP2_TARGET';
              openPos = null;
            }
          }
        } else {
          if (c.h >= openPos.sl) {
            const exitP = openPos.sl;
            const gross = (openPos.entry - exitP) * openPos.remQty;
            const fee = exitP * openPos.remQty * feeRate;
            openPos.realizedPnl += (gross - fee);
            equity += (gross - fee);
            openPos.remQty = 0; openPos.status = 'CLOSED'; openPos.exitIdx = i; openPos.exitTs = c.t; openPos.exitPrice = exitP;
            openPos.closeReason = openPos.beActive ? 'BE_STOP' : 'STOP_LOSS';
            openPos = null;
          } else {
            if (!openPos.tp1Hit && c.l <= openPos.tp1) {
              const cQty = Math.min(openPos.qty * tp1Ratio, openPos.remQty);
              const gross = (openPos.entry - openPos.tp1) * cQty;
              const fee = openPos.tp1 * cQty * feeRate;
              const netTp1 = gross - fee;
              openPos.realizedPnl += netTp1;
              openPos.tp1Pnl = netTp1;
              equity += netTp1;
              openPos.remQty = Math.max(0, openPos.remQty - cQty);
              openPos.tp1Hit = true; openPos.tp1Idx = i; openPos.tp1Ts = c.t;
              if (cfg.moveToBeOnTp1) { openPos.sl = openPos.entry; openPos.beActive = true; }
            }
            if (openPos && c.l <= openPos.tp2) {
              const exitP = openPos.tp2;
              const gross = (openPos.entry - exitP) * openPos.remQty;
              const fee = exitP * openPos.remQty * feeRate;
              openPos.realizedPnl += (gross - fee);
              equity += (gross - fee);
              openPos.remQty = 0; openPos.status = 'CLOSED'; openPos.exitIdx = i; openPos.exitTs = c.t; openPos.exitPrice = exitP;
              openPos.closeReason = 'TP2_TARGET';
              openPos = null;
            }
          }
        }
      }

      // 1. Mitigate broken zones BEFORE evaluating entries so broken OB/QML never triggers a wrong-side stop!
      for (let zi = 0; zi < zones.length; zi++) {
        const z = zones[zi];
        if (z.mitigated) continue;
        if (z.kind === 'DEMAND' && c.c < z.bottom) {
          z.mitigated = true;
          if (z.tag === 'VALID_OB') zones.push({ kind: 'SUPPLY', tag: 'BREAKER', top: z.top, bottom: z.bottom, originIdx: z.originIdx, bosIdx: i, mitigated: false, strength: 2 });
        } else if (z.kind === 'SUPPLY' && c.c > z.top) {
          z.mitigated = true;
          if (z.tag === 'VALID_OB') zones.push({ kind: 'DEMAND', tag: 'BREAKER', top: z.top, bottom: z.bottom, originIdx: z.originIdx, bosIdx: i, mitigated: false, strength: 2 });
        }
      }

      // Track equity curve & drawdown
      let curEq = equity;
      if (openPos) {
        curEq += openPos.direction === 'LONG'
          ? (c.c - openPos.entry) * openPos.remQty
          : (openPos.entry - c.c) * openPos.remQty;
      }
      if (curEq > peakEquity) peakEquity = curEq;
      const curDdFromPeak = peakEquity > 0 ? ((peakEquity - curEq) / peakEquity) * 100 : 0;
      if (curDdFromPeak > maxDdPct) maxDdPct = curDdFromPeak;

      const ddPct = 0; // per-account DD is handled by portfolio executor
      const inTradeWindow = (!minTradeTs || decisionAt >= minTradeTs) && (!maxTradeTs || decisionAt <= maxTradeTs);
      if (i >= Math.max(20, sw * 4) && !openPos && inTradeWindow && ddPct < (Number(cfg.maxDailyDdPct) || 5)) {
        const prev = bars[i - 1];
        const activeZ = zones.filter(z => !z.mitigated);
        // Demand hit MUST hold above zone bottom on close; Supply hit MUST hold below zone top on close
        const demHit = [...activeZ].reverse().find(z => z.kind === 'DEMAND' && c.l <= z.top && c.h >= z.bottom && c.c >= z.bottom);
        const supHit = [...activeZ].reverse().find(z => z.kind === 'SUPPLY' && c.l <= z.top && c.h >= z.bottom && c.c <= z.top);
        const patterns = detectCandlePatternsAt(bars, i, atr);

        let bullDvg = false, bearDvg = false;
        if (rsiSwLows.length >= 2) {
          const a = rsiSwLows[rsiSwLows.length - 2], b = rsiSwLows[rsiSwLows.length - 1];
          if (i - b.idx <= 18 && b.val < a.val && b.rsi > a.rsi + 1.5) bullDvg = true;
        }
        if (rsiSwHighs.length >= 2) {
          const a = rsiSwHighs[rsiSwHighs.length - 2], b = rsiSwHighs[rsiSwHighs.length - 1];
          if (i - b.idx <= 18 && b.val > a.val && b.rsi < a.rsi - 1.5) bearDvg = true;
        }

        let lScore = 0; const lReasons = [];
        if (demHit) { lScore += 25 + demHit.strength * 5; lReasons.push('Valid ' + demHit.tag + ' Demand'); }
        const rangeDevL = rsiRange && prev.l < rsiRange.low && prev.l >= rsiRange.devDn0500 && c.c > rsiRange.low;
        if (rangeDevL) { lScore += 35; lReasons.push('RSI Range Dev. İçe Dönüş'); }
        if (barEvent === 'BULL_CHOCH' || barEvent === 'BULL_SWEEP') { lScore += 20; lReasons.push(barEvent); }
        const bPats = patterns.filter(p => p.startsWith('BULL_'));
        if (bPats.length) { lScore += bPats.includes('BULL_FAKE_SETUP') ? 20 : 15; lReasons.push(bPats.join('+')); }
        if (bullDvg) { lScore += 15; lReasons.push('BULL_RSI_DVG'); }
        if (openLevels && openLevels.bias === 'BULLISH') { lScore += 10; lReasons.push('Open Bullish'); }
        if (htfTrend === 'UP') { lScore += 10; lReasons.push('HTF UP'); }

        let sScore = 0; const sReasons = [];
        if (supHit) { sScore += 25 + supHit.strength * 5; sReasons.push('Valid ' + supHit.tag + ' Supply'); }
        const rangeDevS = rsiRange && prev.h > rsiRange.high && prev.h <= rsiRange.devUp1500 && c.c < rsiRange.high;
        if (rangeDevS) { sScore += 35; sReasons.push('RSI Range Dev. İçe Dönüş'); }
        if (barEvent === 'BEAR_CHOCH' || barEvent === 'BEAR_SWEEP') { sScore += 20; sReasons.push(barEvent); }
        const sPats = patterns.filter(p => p.startsWith('BEAR_'));
        if (sPats.length) { sScore += sPats.includes('BEAR_FAKE_SETUP') ? 20 : 15; sReasons.push(sPats.join('+')); }
        if (bearDvg) { sScore += 15; sReasons.push('BEAR_RSI_DVG'); }
        if (openLevels && openLevels.bias === 'BEARISH') { sScore += 10; sReasons.push('Open Bearish'); }
        if (htfTrend === 'DOWN') { sScore += 10; sReasons.push('HTF DOWN'); }

        const minConf = Number(cfg.minConfidence) || 55;
        const minRR = Number(cfg.minRR) || 2.0;
        const slBuf = Number(cfg.slAtrBuffer) || 0.1;
        const activeLiq = liq.filter(lv => !lv.swept);
        const minRiskDist = Math.max(atr * 0.2, c.c * 0.0005);

        let sig = null;
        if ((demHit || rangeDevL) && lScore >= minConf && lScore >= sScore && (!cfg.strictHtfAlignment || htfTrend === 'UP')) {
          const entry = c.c;
          // Structural stop strictly BELOW both zone bottom and trigger candle wick
          const slBase = demHit ? Math.min(demHit.bottom, c.l) : Math.min(prev.l, c.l);
          const sl = slBase - atr * slBuf;
          const risk = entry - sl;
          if (Number.isFinite(sl) && sl > 0 && sl < entry && risk >= minRiskDist) {
            const eqhTargets = activeLiq.filter(lv => lv.kind === 'EQH' && lv.price >= entry + risk * minRR).map(lv => lv.price).sort((a, b) => a - b);
            const tp2 = eqhTargets.length ? eqhTargets[0] : (rsiRange && rsiRange.high >= entry + risk * minRR ? rsiRange.high : entry + risk * Math.max(minRR, 2.5));
            const tp1Cand = (rsiRange && rsiRange.eq > entry + risk * 0.8 && rsiRange.eq < tp2 - risk * 0.25) ? rsiRange.eq : (entry + risk * 1.5);
            const tp1 = Math.min(tp1Cand, entry + (tp2 - entry) * 0.65);
            const rr = (tp2 - entry) / risk;
            if (sl < entry && tp1 > entry && tp2 > tp1 && rr >= minRR) {
              sig = { direction: 'LONG', entry, sl, tp1, tp2, rr, confidence: Math.min(100, lScore), reasons: lReasons };
            }
          }
        } else if ((supHit || rangeDevS) && sScore >= minConf && (!cfg.strictHtfAlignment || htfTrend === 'DOWN')) {
          const entry = c.c;
          // Structural stop strictly ABOVE both zone top and trigger candle wick
          const slBase = supHit ? Math.max(supHit.top, c.h) : Math.max(prev.h, c.h);
          const sl = slBase + atr * slBuf;
          const risk = sl - entry;
          if (Number.isFinite(sl) && sl > entry && risk >= minRiskDist) {
            const eqlTargets = activeLiq.filter(lv => lv.kind === 'EQL' && lv.price <= entry - risk * minRR).map(lv => lv.price).sort((a, b) => b - a);
            const tp2 = eqlTargets.length ? eqlTargets[0] : (rsiRange && rsiRange.low <= entry - risk * minRR ? rsiRange.low : entry - risk * Math.max(minRR, 2.5));
            const tp1Cand = (rsiRange && rsiRange.eq < entry - risk * 0.8 && rsiRange.eq > tp2 + risk * 0.25) ? rsiRange.eq : (entry - risk * 1.5);
            const tp1 = Math.max(tp1Cand, entry - (entry - tp2) * 0.65);
            const rr = (entry - tp2) / risk;
            if (sl > entry && tp1 < entry && tp2 < tp1 && tp2 > 0 && rr >= minRR) {
              sig = { direction: 'SHORT', entry, sl, tp1, tp2, rr, confidence: Math.min(100, sScore), reasons: sReasons };
            }
          }
        }

        if (sig) {
          const riskUsd = equity * ((Number(cfg.riskPct) || 1.0) / 100);
          const slDist = Math.abs(sig.entry - sig.sl);
          const qtyByRisk = slDist > 0 ? riskUsd / slDist : 0;
          const maxQty = (equity * (Number(cfg.maxLeverage) || 2)) / Math.max(sig.entry, 1e-9);
          const qty = 1; // placeholder; never a trade size
          if (qty > 0) {
            const entryFee = cfg.mode === 'PAPER' ? sig.entry * qty * feeRate : 0;
            if (cfg.mode === 'PAPER') equity -= entryFee;
            const pos = {
              id: symName + '_' + sig.direction + '_' + c.t,
              sym: symName,
              tf: tfKey,
              direction: sig.direction,
              mode: cfg.mode,
              entryIdx: i,
              entryTs: decisionAt,
              tp1Idx: null,
              tp1Ts: null,
              tp1Pnl: null,
              exitIdx: null,
              exitTs: null,
              entry: sig.entry,
              exitPrice: null,
              initSl: sig.sl,
              sl: sig.sl,
              tp1: sig.tp1,
              tp2: sig.tp2,
              rr: sig.rr,
              confidence: sig.confidence,
              reasons: sig.reasons,
              qty,
              remQty: qty,
              tp1Hit: false,
              beActive: false,
              status: cfg.mode === 'PAPER' ? 'OPEN' : 'SIGNAL',
              realizedPnl: -entryFee,
              unrealPnl: 0,
              lastPrice: sig.entry,
              closeReason: cfg.mode === 'PAPER' ? '' : 'SİNYAL'
            };
            positions.push(pos);
            if (cfg.mode === 'PAPER') openPos = pos;
          }
        }
      }

      for (const f of fvgs) {
        if (!f.filled) {
          if (f.kind === 'BULL_FVG' && c.l <= f.bottom) f.filled = true;
          else if (f.kind === 'BEAR_FVG' && c.h >= f.top) f.filled = true;
        }
      }
      for (const lv of liq) {
        if (!lv.swept) {
          if (lv.kind === 'EQH' && c.h > lv.price) lv.swept = true;
          else if (lv.kind === 'EQL' && c.l < lv.price) lv.swept = true;
        }
      }
    }

    const activeZones = zones.filter(z => !z.mitigated).slice(-10);
    const activeFvgs = fvgs.filter(f => !f.filled).slice(-8);
    const activeLiq = liq.filter(lv => !lv.swept).slice(-8);
    const recentEvents = events.slice(-16);

    const closed = positions.filter(p => p.status === 'CLOSED');
    const wins = closed.filter(p => p.realizedPnl > 0).length;
    const losses = closed.filter(p => p.realizedPnl <= 0).length;
    const grossProfit = closed.reduce((s, p) => s + (p.realizedPnl > 0 ? p.realizedPnl : 0), 0);
    const grossLoss = closed.reduce((s, p) => s + (p.realizedPnl < 0 ? Math.abs(p.realizedPnl) : 0), 0);
    const lastPrice = n ? bars[n - 1].c : 0;
    let unrealPnl = 0;
    if (openPos && lastPrice > 0) {
      unrealPnl = openPos.direction === 'LONG'
        ? (lastPrice - openPos.entry) * openPos.remQty
        : (openPos.entry - lastPrice) * openPos.remQty;
      openPos.lastPrice = lastPrice;
      openPos.unrealPnl = unrealPnl;
    }

    return {
      sym: symName,
      tf: tfKey,
      barCount: n,
      chartTimes: bars.map(c=>c.t),
      swingLen: sw,
      htfTrend,
      mtfTrend: trend,
      openLevels,
      zones: activeZones,
      fvgs: activeFvgs,
      liq: activeLiq,
      rsiRange,
      events: recentEvents,
      positions,
      openPos,
      equity: equity + unrealPnl,
      netPnl: (equity + unrealPnl) - initEq,
      grossProfit,
      grossLoss,
      maxDdPct,
      wins,
      losses,
      closedCount: closed.length
    };
  }


module.exports={runAlfaAnalysis,calcAtrSeries,detectCandlePatternsAt,computeHtfTrend};

},
"mtf.js":function(module,exports,require){
'use strict';const {runAlfaAnalysis,calcAtrSeries,detectCandlePatternsAt}=require('./alfa-candidates');
const H=3600000;const CFG={mode:'SIGNAL_ONLY',swingLen:7,minConfidence:55,minRR:2,rsiPeriod:34,rsiOb:80,rsiOs:20,slAtrBuffer:.1,eqTolAtr:.15,initialEquity:1000,riskPct:1,maxLeverage:2,commissionPct:.05,tp1CloseRatio:90,moveToBeOnTp1:true,strictHtfAlignment:false,maxDailyDdPct:5};
const MAP={2:{main:2*H,htf:8*H,ltf:H},4:{main:4*H,htf:24*H,ltf:H},6:{main:6*H,htf:24*H,ltf:H}};
function canonical(raw){const dup=new Set(),m=new Map();for(const r of raw){const [t,o,h,l,c,v]=r.map(Number);if(![t,o,h,l,c,v].every(Number.isFinite)||t%H||o<=0||c<=0||l<=0||h<Math.max(o,c)||l>Math.min(o,c))continue;if(m.has(t)){dup.add(t);m.delete(t);}else if(!dup.has(t))m.set(t,{t,o,h,l,c,v});}return [...m.values()].sort((a,b)=>a.t-b.t);}
function aggregate(bars,ms){if(ms%H)throw new Error('whole hours only');const groups=new Map();for(const b of bars){const k=Math.floor(b.t/ms)*ms;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(b);}const out=[];for(const [t,a] of groups){if(a.length!==ms/H||a.some((x,i)=>x.t!==t+i*H))continue;out.push({t,o:a[0].o,h:Math.max(...a.map(x=>x.h)),l:Math.min(...a.map(x=>x.l)),c:a.at(-1).c,v:a.reduce((s,x)=>s+x.v,0)});}return out;}
// Confirm pivot exactly when right-hand swing candles have CLOSED. A broken level is consumed.
function trendSeries(bars,len,ms){let trend='RANGE',hi=null,lo=null;const out=[];for(let i=0;i<bars.length;i++){const c=bars[i],p=i-len;let event=null;if(i&&c.t!==bars[i-1].t+ms){trend='RANGE';hi=null;lo=null;}
 if(p>=len&&bars[i].t-bars[p-len].t===2*len*ms){const ph=bars[p].h,pl=bars[p].l;let isH=true,isL=true;for(let k=p-len;k<=p+len;k++){if(bars[k].h>ph)isH=false;if(bars[k].l<pl)isL=false;}if(isH)hi=ph;if(isL)lo=pl;}
 if(hi!==null&&c.c>hi){event=trend==='DOWN'?'BULL_CHOCH':'BULL_BOS';trend='UP';hi=null;}else if(lo!==null&&c.c<lo){event=trend==='UP'?'BEAR_CHOCH':'BEAR_BOS';trend='DOWN';lo=null;}
 out.push({at:c.t+ms,trend,event});}return out;}
function periods(t){const d=new Date(t),day=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()),week=day-((d.getUTCDay()+6)%7)*24*H;return {h4_open:Math.floor(t/(4*H))*4*H,daily_open:day,weekly_open:week,monthly_open:Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)};}
function binary(arr,t){let a=0,b=arr.length;while(a<b){const m=(a+b)>>1;if(arr[m].at<=t)a=m+1;else b=m;}return a?a-1:-1;}
function contextFactory(hours,htfBars,htfMs,sw){const trend=trendSeries(htfBars,Math.max(2,Math.min(6,sw)),htfMs);const by=new Map(hours.map(b=>[b.t,b]));const cache=new Map();return t=>{if(cache.has(t))return cache.get(t);const i=binary(trend,t);const last=by.get(t-H);let opens=null;if(last){const k=periods(t-1),v={};for(const [f,ts]of Object.entries(k))v[f]=by.get(ts)?.o??null;const valid=Number.isFinite(v.daily_open)&&Number.isFinite(v.weekly_open);v.bias=!valid?'NEUTRAL':last.c>=v.daily_open&&last.c>=v.weekly_open?'BULLISH':last.c<v.daily_open&&last.c<v.weekly_open?'BEARISH':last.c>=v.daily_open?'BULLISH':'BEARISH';v.score=Object.values(k).reduce((a,ts)=>{const z=by.get(ts);return z?a+(last.c>=z.o?1:-1):a},0);opens=v;}const trendAt=i<0?null:trend[i].at;const v={htfTrend:i<0||t-trendAt>=htfMs?'RANGE':trend[i].trend,openLevels:opens,htfClosedAt:trendAt};cache.set(t,v);return v;};}
function candidatesFor(hours,symbol,mainHours,cfg={},opts={}){const spec=MAP[mainHours];if(!spec)throw Error('unsupported frame');const main=aggregate(hours,spec.main),htf=aggregate(hours,spec.htf),params={...CFG,...cfg};const contextAt=contextFactory(hours,htf,spec.htf,params.swingLen);const z=runAlfaAnalysis(main,symbol,`${mainHours}h`,params,{...opts,mainMs:spec.main,contextAt});const atr=calcAtrSeries(hours);const lower=trendSeries(hours,3,H);const byAt=new Map(hours.map((b,i)=>[b.t+H,i]));const ready=[];let invalid=0,noConfirm=0;
 for(const signal of z.positions){const decisionAt=signal.entryTs;const direction=signal.direction;const sign=direction==='LONG'?1:-1;const startIdx=byAt.get(decisionAt);if(startIdx===undefined){invalid++;continue;}let at=null,reason='ANA';
  if(!opts.requireLtf)at=decisionAt;
  else for(let j=startIdx;j<hours.length&&hours[j].t+H<=decisionAt+spec.main;j++){
   const c=hours[j];if(j>startIdx&&(hours[j-1].t+H!==c.t)){break;}
   // Pending setup is invalidated if initial stop or TP1 is touched before any subsequent entry. Current main close already fixed setup.
   if(j>startIdx&&(sign===1?c.l<=signal.initSl||c.h>=signal.tp1:c.h>=signal.initSl||c.l<=signal.tp1)){invalid++;break;}
   const pat=detectCandlePatternsAt(hours,j,atr[j]||Math.max(c.h-c.l,1e-9)).find(x=>x.startsWith(sign===1?'BULL_':'BEAR_'));
   const e=lower[j].event;if(pat||(e&&e.startsWith(sign===1?'BULL_':'BEAR_'))){at=c.t+H;reason=pat||e;break;}
  }
  if(at===null){noConfirm++;continue;}
  ready.push({id:`${symbol}:${mainHours}h:${direction}:${decisionAt}`,symbol,side:sign,signalAt:decisionAt,entryAt:at,entryReference:signal.entry,stop:signal.initSl,tp1:signal.tp1,tp2:signal.tp2,confidence:signal.confidence,reasons:[...signal.reasons,reason],htfAt:contextAt(decisionAt).htfClosedAt,htfTrend:contextAt(decisionAt).htfTrend});
 }
 return {ready,rawCount:z.positions.length,invalid,noConfirm,mainCount:main.length,htfCount:htf.length};}
module.exports={H,CFG,MAP,canonical,aggregate,trendSeries,contextFactory,candidatesFor};

},
"market-pulse-engine.js":function(module,exports,require){
/* Piyasa Nabzı Motoru — standalone, v0.1, research/shadow only. No order or bot side effects. */
(function(root,factory){ if(typeof module==='object'&&module.exports)module.exports=factory();else root.PiyasaNabziMotoru=factory(); })(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const VERSION='pulse-shadow-0.1', FRAME=14_400_000, CORE_SOURCE='BINANCE_USDM';
const clamp=x=>Math.max(-1,Math.min(1,x)), mean=a=>a.reduce((s,x)=>s+x,0)/a.length, med=a=>{const n=a.slice().sort((x,y)=>x-y);return n.length%2?n[n.length>>1]:(n[n.length/2-1]+n[n.length/2])/2;};
const finite=Number.isFinite, norm=s=>{const v=String(s||'').toUpperCase().replace(/\.P$/,'');return /^[A-Z0-9]{2,32}$/.test(v)?v:'';};
const OPTIONAL=Object.freeze({
 fearGreed:{maxAge:2*86400000,unit:'index_0_100',sources:['ALTERNATIVE_ME'],scope:'GLOBAL'},
 stableSupplyUsdUnits:{maxAge:2*86400000,unit:'pegged_usd_units',sources:['DEFILLAMA'],scope:'GLOBAL'},
 stableSupplyGrowth7d:{maxAge:2*86400000,unit:'fraction',sources:['DEFILLAMA'],scope:'GLOBAL'},
 fundingRate:{maxAge:12*3600000,unit:'fraction',sources:[CORE_SOURCE],scope:'PAIR'},
 openInterest:{maxAge:FRAME,unit:'contracts_or_base_quantity',sources:[CORE_SOURCE],scope:'PAIR'},
 openInterestChange:{maxAge:FRAME,unit:'fraction',sources:[CORE_SOURCE],scope:'PAIR'},
 observedLiquidationDelta:{maxAge:FRAME,unit:'observed_quote_usdt',sources:[CORE_SOURCE],scope:'PAIR'},
 btcDominance:{maxAge:2*86400000,unit:'fraction',sources:['COINGECKO','COINMARKETCAP'],scope:'GLOBAL'},
 nonBtcDominance:{maxAge:2*86400000,unit:'fraction',sources:['COINGECKO','COINMARKETCAP'],scope:'GLOBAL'},
 altDominanceExStable:{maxAge:2*86400000,unit:'fraction',sources:['COINGECKO','COINMARKETCAP'],scope:'GLOBAL'},
 pairDominance:{maxAge:2*86400000,unit:'fraction',sources:['COINGECKO','COINMARKETCAP'],scope:'PAIR'}
});
function normalizeKline(raw,availableAt,source=CORE_SOURCE){
 if(!Array.isArray(raw)||raw.length<11||source!==CORE_SOURCE)return null;
 const [openAt,o,h,l,c,q,closeAt,qv,trades,buy,buyq]=raw.map(Number);
 if(![openAt,o,h,l,c,q,closeAt,qv,trades,buy,buyq,availableAt].every(finite)||closeAt-openAt!==FRAME-1||openAt%FRAME!==0||availableAt<closeAt+1||qv<=0||buyq<0||buyq>qv||o<=0||c<=0||l<=0||h<Math.max(o,c)||l>Math.min(o,c))return null;
 return Object.freeze({openAt,closeAt:closeAt+1,availableAt,source,c,qv,buyq});
}
function metricAt(rows,key,scope,at){
 const def=OPTIONAL[key];if(!def)return {status:'UNREGISTERED',value:null};
 let best=null;
 for(const r of (rows||[])){
  if(r.key!==key||r.scope!==scope||r.unit!==def.unit||!def.sources.includes(r.source)||![r.eventAt,r.availableAt,r.value].every(finite)||r.availableAt<r.eventAt||r.availableAt>at||r.eventAt>at)continue;
  if(!best||r.eventAt>best.eventAt||(r.eventAt===best.eventAt&&r.availableAt>best.availableAt))best=r;
 }
 if(!best)return {status:'UNAVAILABLE',value:null};
 if(at-best.eventAt>=def.maxAge)return {status:'STALE',value:null,source:best.source,eventAt:best.eventAt,availableAt:best.availableAt,unit:def.unit};
 return {status:'READY',value:best.value,source:best.source,eventAt:best.eventAt,availableAt:best.availableAt,unit:def.unit};
}
function perPair(rawRows,at){
 // Input is source-verified bars. No receive-time assumption in live caller.
 const m=new Map(),dupes=new Set();for(const b of rawRows||[]){
  if(!b||b.source!==CORE_SOURCE||![b.openAt,b.closeAt,b.availableAt,b.c,b.qv,b.buyq].every(finite)||b.closeAt-b.openAt!==FRAME||b.openAt%FRAME!==0||b.availableAt<b.closeAt||b.availableAt>at||b.closeAt>at||b.c<=0||b.qv<=0||b.buyq<0||b.buyq>b.qv)continue;
  if(m.has(b.closeAt)){dupes.add(b.closeAt);m.delete(b.closeAt);}else if(!dupes.has(b.closeAt))m.set(b.closeAt,b);
 }
 const expected=Math.floor(at/FRAME)*FRAME,last=m.get(expected);
 if(!last)return {status:'INCOMPLETE',trend:null,flow:null,ret:null,closedBarAt:null};
 function window(n){const a=[];for(let j=n-1;j>=0;j--){const b=m.get(expected-j*FRAME);if(!b)return null;a.push(b);}return a;}
 const w72=window(72),w18=window(18),w6=window(6),previous=m.get(expected-6*FRAME);
 const trend=w18&&w72?clamp((mean(w18.map(x=>x.c))/mean(w72.map(x=>x.c))-1)/.025):null;
 const flow=w6?clamp(w6.reduce((s,x)=>s+2*x.buyq-x.qv,0)/w6.reduce((s,x)=>s+x.qv,0)/.055):null;
 const ret=previous?last.c/previous.c-1:null;
 return {status:[trend,flow,ret].every(finite)?'READY':'INCOMPLETE',trend,flow,ret,closedBarAt:expected,availableAt:last.availableAt};
}
function analyze({barsBySymbol,observations=[],universe,at,minimumAltCoverage=10}){
 if(!finite(at))throw new TypeError('UTC epoch milliseconds required');
 if(!Array.isArray(universe))throw new TypeError('explicit as-of universe required');
 const symbols=[...new Set(universe.map(norm).filter(Boolean))],by={};for(const s of symbols)by[s]=perPair(barsBySymbol[s],at);
 const b=by.BTCUSDT||{}, alts=symbols.filter(s=>s!=='BTCUSDT');
 const altTr=alts.map(s=>by[s].trend).filter(finite),altFl=alts.map(s=>by[s].flow).filter(finite);
 const breadth=altTr.length>=minimumAltCoverage?altTr.filter(x=>x>0).length/altTr.length*2-1:null;
 const basketFlow=altFl.length>=minimumAltCoverage?med(altFl):null;
 const globalTrend=finite(b.trend)&&finite(breadth)?(b.trend+breadth)/2:null;
 const globalFlow=finite(b.flow)&&finite(basketFlow)?(b.flow+basketFlow)/2:null;
 const globals={globalTrend,globalFlow,breadth,observedAltCount:altTr.length,universeCount:symbols.length,btcTrend:b.trend??null,btcFlow:b.flow??null};
 const optionalGlobal={};for(const [key,d] of Object.entries(OPTIONAL))if(d.scope==='GLOBAL')optionalGlobal[key]=metricAt(observations,key,'GLOBAL',at);
 const out={};for(const s of symbols){const p=by[s];const btc=s==='BTCUSDT';const relative=btc||!finite(p.ret)||!finite(b.ret)?null:clamp((p.ret-b.ret)/.06);
  const features={globalTrend,globalFlow,pairTrend:btc?null:p.trend,pairFlow:btc?null:p.flow,relativeStrength:relative};
  const required=btc?[features.globalTrend,features.globalFlow]:Object.values(features);
  const valid=required.every(finite);const score=valid?mean(required):null;const direction=!valid?'UNKNOWN':score>=.15?'BULL':score<=-.15?'BEAR':'NEUTRAL';
  const pairMetrics={};for(const [key,d] of Object.entries(OPTIONAL))if(d.scope==='PAIR')pairMetrics[key]=metricAt(observations,key,s,at);
  out[s]=Object.freeze({symbol:s,asOf:at,closedBarAt:p.closedBarAt,status:valid?'READY':'INCOMPLETE',coreCoverage:required.filter(finite).length/required.length,contextScore:score,direction,features,optionalMetrics:Object.assign({},optionalGlobal,pairMetrics),source:CORE_SOURCE,mode:'SHADOW_ONLY',adjustment:0,allowTradeOverride:false});
 }
 return Object.freeze({name:'Piyasa Nabzı Motoru',version:VERSION,asOf:at,frameMs:FRAME,mode:'SHADOW_ONLY',global:globals,optionalGlobal,bySymbol:out});
}
function readForBot(snapshot,symbol,decisionAt){
 const row=snapshot?.bySymbol?.[norm(symbol)];if(!finite(decisionAt)||!row||snapshot.asOf>decisionAt||decisionAt-snapshot.asOf>=FRAME||!finite(row.closedBarAt)||decisionAt>=row.closedBarAt+FRAME||row.status!=='READY')return {available:false,direction:'UNKNOWN',score:null,adjustment:0,allowTradeOverride:false,mode:'SHADOW_ONLY'};
 return {available:true,direction:row.direction,score:row.contextScore,coreCoverage:row.coreCoverage,asOf:row.asOf,adjustment:0,allowTradeOverride:false,mode:'SHADOW_ONLY'};
}
return Object.freeze({VERSION,FRAME,OPTIONAL,normalizeKline,metricAt,analyze,readForBot});
});

},
"engine.cjs":function(module,exports,require){
'use strict';
// Paper only. Independent technical engines, shared event-time allocation.
const {stagedActions}=require('../ict-model.js'),B=require('../bot-settings-policy.js'),S=require('../bot-settings-structure.js');
const H=3600000,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const DEFAULT={initial:1000,risk:.01,maxRisk:.03,maxExposure:1,maxPositions:3,fee:.0005,slip:.0002,dailyLoss:.05,minNotional:10,alphaPartial:.9,technicalWeight:15,pulseWeight:20,agreementWeight:8,calibrationWeight:12,lookback:24*H,minScore:0,mode:'both'};
function decisionScore(c,t,context,other,history,cfg){
 if(c.signalAt>t)throw Error('future signal');
 const p=Object.hasOwn(c,'pulseSnapshot')?c.pulseSnapshot:context?.(c.symbol,t),valid=p&&p.status==='READY'&&Number.isFinite(p.score)&&Math.abs(p.score)<=1&&Number.isFinite(p.asOf)&&p.asOf<=t&&t-p.asOf<4*H;
 const alignment=valid?c.side*p.score:0;
 const corroboration=other?.side&&other.signalAt<=t&&t-other.signalAt<=cfg.lookback?c.side*other.side:0;
 const h=history.filter(x=>x.exitAt<=t&&Number.isFinite(x.netR)).slice(-100);
 const reliability=h.reduce((s,x)=>s+clamp(x.netR,-2,3),0)/(20+h.length); // shrink to neutral; ranking, not a win probability
 // Native Alfa confidence is relative technical strength, not a calibrated probability. ICT's optional quality value has a different scale; until calibrated do not manufacture a comparable value.
 const technical=c.engine==='ALFA'&&Number.isFinite(c.confidence)?clamp((c.confidence-70)/30,-1,1):0;
 const score=clamp(50+cfg.technicalWeight*technical+cfg.pulseWeight*alignment+cfg.agreementWeight*corroboration+cfg.calibrationWeight*clamp(reliability,-1,1)-(c.ynAdxPenalty??0),0,100);
 return {score,technical,alignment:valid?alignment:null,pulseAsOf:valid?p.asOf:null,corroboration,calibrationSamples:h.length,reliability};
}
function run({barsBySymbol,candidates,context,fundingBySymbol={},start,end,config={},inactiveWindows=[],recoveryQuotes=[],unit=H,contextSeeds={}}){
 const cfg={...DEFAULT,...config},card=cfg.cardPolicy==null?null:B.normalize(cfg.cardPolicy);
 if(card){if(card.allocation!==null&&card.amount===null||card.allocation==='percent'&&card.available===null)throw Error('Teminat ayarı eksik.');if(card.tp3Stop!==null)throw Error('TP3 sonrası kalan pozisyon yok.');if(card.cash!==null)cfg.initial=card.cash;if(card.available!==null&&card.available>cfg.initial)throw Error('Kullanılabilir bakiye kasadan büyük olamaz.');if(card.maxOpen!==null)cfg.maxPositions=Math.min(cfg.maxPositions,card.maxOpen);}
 if(!Number.isFinite(start)||!Number.isFinite(end)||![300000,900000,1800000,H].includes(unit)||start%unit||end%unit||end<=start)throw Error('invalid date window');
 const bars=new Map(Object.entries(barsBySymbol).map(([s,rows])=>[s,new Map(rows.map(b=>[b.t,b]))]));
 const schedule=new Map(),funding=new Map(),active=new Map(),pending=new Map(),marks=new Map(),latest={ALFA:new Map(),ICT:new Map()},history={ALFA:[],ICT:[]},ledger=[],entries=[],monthly=new Map();
 const frame=p=>{const tf=p.tf??p.hours;return typeof tf==='string'?tf:tf<1?Math.round(tf*60)+'m':tf===24?'1d':tf===168?'1w':Number.isFinite(tf)?tf+'h':null;},id=p=>card&&card.maxPair!==null?p.symbol+'|'+frame(p)+'|'+p.id:p.symbol,slot=p=>({symbol:p.symbol,frame:frame(p)}),goal=p=>p.engine==='ALFA'?p.tp2:p.target,hit=(p,price)=>Number.isFinite(goal(p))&&p.side*(price-goal(p))>=0,
 structural=card&&[card.target,card.tp1Stop,card.tp2Stop].some(x=>['ltf','htf'].includes(x))?S.create(Object.fromEntries(Object.entries(barsBySymbol).map(([s,a])=>[s,a.map(b=>[b.t,b.o,b.h,b.l,b.c])])),contextSeeds,unit):null;
 const ny=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',hourCycle:'h23'}),sessionOk=(p,t)=>!cfg.ictNative||p.model!=='silver'||[3,10,14].includes(Number(ny.format(new Date(t))));
 const stats={candidates:0,skipScore:0,skipSymbol:0,skipRisk:0,skipData:0,skipGeometry:0,expired:0,filled:0,missingPulse:0,ambiguousOpposite:0,fee:0,funding:0,lockDays:0};
 let cash=cfg.initial,peak=cash,maxDd=0,day=null,dayStart=cash,locked=false,peakRisk=0,peakExposure=0;
 for(const c of candidates){if(!['ALFA','ICT'].includes(c.engine)||![-1,1].includes(c.side)||!Number.isFinite(c.signalAt)||!Number.isFinite(c.decisionAt)||c.signalAt>c.decisionAt||c.decisionAt%unit||!bars.has(c.symbol))throw Error('invalid candidate');if(c.decisionAt>=end)continue;if(!schedule.has(c.decisionAt))schedule.set(c.decisionAt,[]);schedule.get(c.decisionAt).push(c);}
 for(const [s,events] of Object.entries(fundingBySymbol)){const seen=new Set();for(const f of events){const t=Number(f.fundingTime),rate=Number(f.fundingRate),mark=Number(f.markPrice);if(!Number.isFinite(t)||!Number.isFinite(rate)||seen.has(t))continue;seen.add(t);let hour=Math.floor(t/unit)*unit;if(!funding.has(hour))funding.set(hour,[]);funding.get(hour).push({s,rate,mark,t});}}
 const eq=()=>cash+[...active.values()].reduce((s,p)=>s+p.side*p.rem*((marks.get(p.symbol)??p.entry)-p.entry),0);
 const stopCost=(side,entry,stop)=>side*(entry-stop*(1-side*cfg.slip))+cfg.fee*(entry+stop*(1-side*cfg.slip));
 const riskUsed=()=>[...active.values()].reduce((s,p)=>s+p.rem*Math.max(0,stopCost(p.side,p.entry,p.stop)),0)+[...pending.values()].reduce((s,p)=>s+p.riskCash,0);
 const exposure=()=>[...active.values()].reduce((s,p)=>s+p.rem*(marks.get(p.symbol)??p.entry),0)+[...pending.values()].reduce((s,p)=>s+p.nominal,0);
 const lock=()=>{if(!locked&&eq()<=dayStart*(1-cfg.dailyLoss)){locked=true;stats.lockDays++;pending.clear();}};
 function close(p,q,ref,t,kind){if(!(q>0))return;const price=ref*(1-p.side*cfg.slip),fee=q*price*cfg.fee,net=p.side*q*(price-p.entry)-fee;cash+=net;p.realized+=net;p.fees+=fee;p.rem-=q;stats.fee+=fee;p.fills.push({at:t,kind,price,q,fee});if(p.rem<=p.qty*1e-9){p.rem=0;p.exitAt=t;p.exitReason=kind;p.netR=p.realized/p.riskCash;ledger.push({...p});history[p.engine].push({exitAt:t,netR:p.netR});active.delete(id(p));}}
 const doneRecovery=new Set();function recover(from,to){for(const q of recoveryQuotes){if(doneRecovery.has(q.at)||q.at<from||q.at>=to)continue;doneRecovery.add(q.at);pending.clear();for(const p of [...active.values()]){const v=q.prices?.[p.symbol];if(!v||!(v.bid>0&&v.ask>=v.bid))continue;const px=p.side===1?v.bid:v.ask;marks.set(p.symbol,px);if(p.side*(px-p.stop)<=0)close(p,p.rem,px,q.at,'GAP_STOP');else if(hit(p,px))close(p,p.rem,px,q.at,'GAP_TARGET');}}}
 function open(c,qty,ref,t){const entry=ref*(1+c.side*cfg.slip),riskCash=qty*stopCost(c.side,entry,c.stop),fee=qty*entry*cfg.fee;cash-=fee;stats.fee+=fee;const p={...c,entry,entryAt:t,qty,rem:qty,riskCash,initialStop:c.stop,realized:-fee,fees:fee,funding:0,tp1Done:false,fills:[{at:t,kind:'ENTRY',price:entry,q:qty,fee}]};active.set(id(c),p);entries.push({symbol:c.symbol,engine:c.engine,signalAt:c.signalAt,entryAt:t,score:c.score,entry,side:c.side,riskCash,reason:c.reasons??[],pulseAsOf:c.pulseAsOf,alignment:c.alignment});stats.filled++;}
 function selectedStop(p,stage,t,native){if(!card?.['tp'+stage+'Stop'])return native;const rule=card['tp'+stage+'Stop'],ev=structural?.evidence(p.symbol,frame(p),rule,p.side,t);return B.postTpStop(card,stage,{entry:p.entry,side:p.side,currentStop:native,tp1:p.cardTp1,ltf:rule==='ltf'?ev?.level:null,htf:rule==='htf'?ev?.level:null});}
 function staged(p,b,t){const z=stagedActions(card&&p.exitRule?{...p,target:p.side===1?Infinity:-Infinity}:p,b);if(!card){for(const a of z.actions){close(p,Math.min(p.rem,p.qty*a.fraction),a.ref,t,'ICT_TP'+a.stage);p.stageCount=a.stage;}p.stop=z.stop;return;}
  p.stop=z.stop;for(const a of z.actions){close(p,Math.min(p.rem,p.qty*a.fraction),a.ref,t,'ICT_TP'+a.stage);p.stageCount=a.stage;if(a.stage===1)p.cardTp1=a.ref;p.stop=selectedStop(p,a.stage,t,p.stop);}}
 function size(c,ref){const entry=ref*(1+c.side*cfg.slip),target=c.engine==='ALFA'?c.tp2:c.target;
  if(!card){const dist=stopCost(c.side,entry,c.stop);if(![entry,dist,target,c.stop].every(Number.isFinite)||dist<=0||entry<=0||c.side*(entry-c.stop)<=0||c.side*(target-entry)<=0||c.side*(target-entry)/(c.side*(entry-c.stop))<2-1e-9||(c.engine==='ALFA'&&(!(c.side*(c.tp1-entry)>0)||!(c.side*(c.tp2-c.tp1)>0))))return null;const equity=eq(),freeRisk=equity*cfg.maxRisk-riskUsed(),freeExposure=equity*cfg.maxExposure-exposure(),cost=cfg.fee*entry+Math.abs(entry-ref);return {qty:Math.min(equity*cfg.risk/dist,freeRisk/(dist+cost*cfg.maxRisk),freeExposure/(entry+cost*cfg.maxExposure)),entry,dist};}
  let z;try{z=B.pricePlan(card,{entry,side:c.side,stop:c.baseStop??c.stop,target:c.baseTarget??target});}catch{return null;}const dist=stopCost(c.side,entry,z.stop);if(!(dist>0&&entry>0&&(z.exitRule||c.side*(z.target-entry)>0&&(card.target!==null||c.side*(z.target-entry)/(c.side*(entry-z.stop))>=2-1e-9))))return null;
  const equity=eq(),freeRisk=equity*cfg.maxRisk-riskUsed(),freeExposure=equity*cfg.maxExposure-exposure(),cost=cfg.fee*entry+Math.abs(entry-ref),lev=card.leverage??1,avail=Math.min(equity,card.available??equity),free=Math.max(0,avail-exposure()/lev),margin=card.allocation==='fixed'?card.amount:card.allocation==='percent'?card.available*card.amount/100:null;
  const maxQty=Math.min(equity*cfg.risk/dist,freeRisk/(dist+cost*cfg.maxRisk),freeExposure/(entry+cost*cfg.maxExposure),free/(entry/lev+cost));let qty=maxQty;if(margin!==null){qty=margin*lev/entry;if(qty>maxQty+1e-9)return null;}
  return {qty,entry,dist,stop:z.stop,target:z.target,exitRule:z.exitRule};
 }
 const adjusted=(p,z)=>card?{...p,baseStop:p.baseStop??p.stop,baseTarget:p.baseTarget??goal(p),stop:z.stop,...(p.engine==='ALFA'?{tp2:z.target,skipNativeTP1:!(p.side*(p.tp1-z.entry)>0)||Number.isFinite(z.target)&&p.side*(z.target-p.tp1)<=0}:{target:z.target}),exitRule:z.exitRule,setupTf:frame(p),cardPolicy:true}:p;
 for(let t=start;t<end;t+=unit){const date=new Date(t).toISOString().slice(0,10);if(day!==date){day=date;dayStart=eq();locked=false;}
  for(const p of active.values()){const s=p.symbol,b=bars.get(s).get(t);if(!b)throw Error('missing active candle '+s+' '+t);marks.set(s,b.o);}
  for(const f of funding.get(t)||[]){for(const p of card&&card.maxPair!==null?[...active.values()].filter(p=>p.symbol===f.s):[active.get(f.s)]){if(!p||p.entryAt>=t)continue;const m=f.mark>0?f.mark:marks.get(f.s);if(!(m>0))throw Error('missing funding mark');const n=-p.side*p.rem*m*f.rate;cash+=n;p.realized+=n;p.funding+=n;stats.funding+=n;}}
  recover(t,t+unit);
  // A stopped/disconnected forward session cannot invent entries or observed intrabar exits.
  if(inactiveWindows.some(w=>t>=w.from&&t<w.to)){pending.clear();for(const p of active.values())marks.set(p.symbol,bars.get(p.symbol).get(t).c);const mark=eq();peak=Math.max(peak,mark);maxDd=Math.max(maxDd,(peak-mark)/Math.max(peak,1e-9));lock();monthly.set(date.slice(0,7),mark);continue;}
  for(const p of [...active.values()]){const b=bars.get(p.symbol).get(t),s=p.side;if(p.engine==='ICT'&&t>=p.entryAt+48*H&&(!cfg.ictNative||cfg.ictTimeFirst)){close(p,p.rem,b.o,t,'TIME');continue;}if(s*(b.o-p.stop)<=0){close(p,p.rem,b.o,t,'GAP_STOP');continue;}if(structural&&['ltf','htf'].includes(p.exitRule)&&p.entryAt<t&&structural.opposite(p.symbol,frame(p),p.exitRule,s,t)){close(p,p.rem,b.o,t,p.exitRule==='ltf'?'LTF_BREAK':'HTF_BREAK');continue;}if(p.engine==='ALFA'&&!p.skipNativeTP1&&!p.tp1Done&&s*(b.o-p.tp1)>=0){close(p,Math.min(p.rem,p.qty*cfg.alphaPartial),p.tp1,t,'TP1');p.tp1Done=true;if(card)p.cardTp1=p.tp1;p.stop=card?.tp1Stop?selectedStop(p,1,t,p.stop):p.entry;}const target=p.engine==='ALFA'?p.tp2:p.target;if(active.has(id(p))&&hit(p,b.o)){if(p.engine==='ICT'&&p.ynStage&&p.entryAt<t)staged(p,{o:b.o,h:b.o,l:b.o},t);close(p,p.rem,p.engine==='ALFA'?target:b.o,t,'TARGET');}}
  for(const [k,p] of pending){const b=bars.get(p.symbol).get(t);if(!b)throw Error('missing pending candle '+p.symbol);if(t>=p.expiry||!sessionOk(p,t)||p.side*(b.o-p.stop)<=0||hit(p,b.o)){pending.delete(k);stats.expired++;}}
  lock();const cs=schedule.get(t)||[];for(const c of cs){const old=latest[c.engine].get(c.symbol);if(!old||c.signalAt>old.signalAt)latest[c.engine].set(c.symbol,c);else if(c.signalAt===old.signalAt&&c.side!==old.side)latest[c.engine].set(c.symbol,{...c,side:0});}
  if(card?.target==='reverse'){for(const p of [...active.values()])if(p.exitRule==='reverse'&&cs.some(c=>c.symbol===p.symbol&&c.engine===p.engine&&frame(c)===frame(p)&&c.side===-p.side))close(p,p.rem,bars.get(p.symbol).get(t).o,t,'REVERSE');for(const [k,p]of pending)if(p.exitRule==='reverse'&&cs.some(c=>c.symbol===p.symbol&&c.engine===p.engine&&frame(c)===frame(p)&&c.side===-p.side))pending.delete(k);}
  const ranked=cs.filter(c=>cfg.mode==='both'||cfg.mode===c.engine).map(c=>({...c,...decisionScore(c,t,context,cfg.mode==='both'?latest[c.engine==='ALFA'?'ICT':'ALFA'].get(c.symbol):null,history[c.engine],cfg)})).sort((a,b)=>b.score-a.score||a.symbol.localeCompare(b.symbol)||a.engine.localeCompare(b.engine)||String(a.id).localeCompare(String(b.id)));
  const conflict=new Set();for(const c of ranked){if(ranked.some(d=>d!==c&&d.symbol===c.symbol&&d.side!==c.side&&Math.abs(d.score-c.score)<1e-9))conflict.add(c.symbol);}
  for(const c of ranked){stats.candidates++;if(c.alignment===null)stats.missingPulse++;if(conflict.has(c.symbol)){stats.ambiguousOpposite++;continue;}if(c.score<cfg.minScore){stats.skipScore++;continue;}if(active.has(id(c))||pending.has(id(c))){stats.skipSymbol++;continue;}if(card){if(!B.slotGate(card,[...active.values(),...pending.values()].map(slot),slot(c)).allowed){stats.skipSymbol++;continue;}if(card.aiScore!==null){const native=decisionScore(c,t,context,cfg.mode==='both'?latest[c.engine==='ALFA'?'ICT':'ALFA'].get(c.symbol):null,history[c.engine],{...cfg,pulseWeight:0});if(!B.scoreGate(card,{botScore:cfg.nativeScoreMode==='ict-quality'?c.nativeScore:native.score,marketScore:Number.isFinite(c.alignment)?50+50*c.alignment:null}).allowed){stats.skipScore++;continue;}}}if(cfg.maxPerEngine&&[...active.values(),...pending.values()].filter(p=>p.engine===c.engine).length>=cfg.maxPerEngine){stats.skipRisk++;continue;}if(locked||active.size+pending.size>=cfg.maxPositions){stats.skipRisk++;continue;}const b=bars.get(c.symbol).get(t);if(!b){stats.skipData++;continue;}const ref=c.engine==='ICT'?c.limit:b.o;const z=size(c,ref);if(!z){stats.skipGeometry++;continue;}if(!(z.qty>0&&z.qty*z.entry>=cfg.minNotional)){stats.skipRisk++;continue;}if(c.engine==='ICT'){if(!Number.isFinite(c.expiry)||c.expiry<=t||!sessionOk(c,t)){stats.expired++;continue;}pending.set(id(c),{...adjusted(c,z),qty:z.qty,riskCash:z.qty*z.dist,nominal:z.qty*z.entry});}else{marks.set(c.symbol,b.o);open(adjusted(c,z),z.qty,b.o,t);lock();}peakRisk=Math.max(peakRisk,riskUsed()/Math.max(eq(),1e-9));peakExposure=Math.max(peakExposure,exposure()/Math.max(eq(),1e-9));}
  // Limit orders selected/reserved BEFORE seeing intra-hour high/low. Do not pick among fills retrospectively.
  for(const [k,p] of [...pending]){const symbol=p.symbol,b=bars.get(symbol).get(t);if(!b)throw Error('missing pending candle');const s=p.side;if(s*(b.o-p.stop)<=0||hit(p,b.o)){pending.delete(k);stats.expired++;continue;}if(s===1?b.l<=p.limit:b.h>=p.limit){pending.delete(k);const ref=s===1?Math.min(b.o,p.limit):Math.max(b.o,p.limit),z=size(p,ref);if(!z){stats.skipGeometry++;continue;}const qty=card&&card.allocation!==null?z.qty:Math.min(p.qty,z.qty);if(!(qty*z.entry>=cfg.minNotional)){stats.skipRisk++;continue;}marks.set(symbol,ref);open(adjusted(p,z),qty,ref,t);}else if(hit(p,s===1?b.h:b.l)){pending.delete(k);stats.expired++;}}
  for(const p of [...active.values()]){const b=bars.get(p.symbol).get(t),s=p.side,stop=s===1?b.l<=p.stop:b.h>=p.stop;if(stop){close(p,p.rem,p.stop,t+unit,'STOP');continue;}if(p.engine==='ICT'&&p.entryAt===t)continue;if(p.engine==='ICT'&&p.ynStage)staged(p,b,t+unit);if(cfg.ictNative&&p.engine==='ICT'&&!p.ynStage&&p.nativePartial>0&&!p.tp1Done){const level=p.entry+p.side*Math.abs(p.entry-p.initialStop);if((!Number.isFinite(p.target)||p.side*(p.target-level)>0)&&(p.side===1?b.h>=level:b.l<=level)){close(p,p.qty*p.nativePartial,level,t+unit,'ICT_TP1');p.tp1Done=true;p.cardTp1=level;if(card?.tp1Stop)p.stop=selectedStop(p,1,t+unit,p.stop);else if(p.nativeBE)p.stop=p.entry;if(active.has(id(p))&&(card?.tp1Stop||p.nativeBE)&&(p.side===1?b.l<=p.stop:b.h>=p.stop)){close(p,p.rem,p.stop,t+unit,'TP1_THEN_BE');continue;}}}if(p.engine==='ALFA'&&!p.skipNativeTP1&&!p.tp1Done&&(s===1?b.h>=p.tp1:b.l<=p.tp1)){close(p,Math.min(p.rem,p.qty*cfg.alphaPartial),p.tp1,t+unit,'TP1');p.tp1Done=true;if(card)p.cardTp1=p.tp1;p.stop=card?.tp1Stop?selectedStop(p,1,t+unit,p.stop):p.entry;if(active.has(id(p))&&(s===1?b.l<=p.stop:b.h>=p.stop)){close(p,p.rem,p.stop,t+unit,'TP1_THEN_BE');continue;}}const target=p.engine==='ALFA'?p.tp2:p.target;if(active.has(id(p))&&hit(p,s===1?b.h:b.l))close(p,p.rem,target,t+unit,'TARGET');else if(cfg.ictNative&&p.engine==='ICT'&&active.has(id(p))&&t>=p.entryAt+48*H)close(p,p.rem,b.o,t+unit,'TIME');}
  for(const p of active.values()){marks.set(p.symbol,bars.get(p.symbol).get(t).c);}const mark=eq();peak=Math.max(peak,mark);maxDd=Math.max(maxDd,(peak-mark)/Math.max(peak,1e-9));lock();monthly.set(date.slice(0,7),mark);
 }
 if(recoveryQuotes.some(q=>q.at>=end&&q.at<end+unit)){for(const f of funding.get(end)||[]){for(const p of [...active.values()].filter(p=>p.symbol===f.s&&p.entryAt<end)){if(!(f.mark>0))throw Error('missing recovery funding mark');const n=-p.side*p.rem*f.mark*f.rate;cash+=n;p.realized+=n;p.funding+=n;stats.funding+=n;}}}
 recover(end,end+unit);
 const final=eq(),byEngine=Object.fromEntries(['ALFA','ICT'].map(e=>{const a=ledger.filter(p=>p.engine===e);return[e,{closed:a.length,net:a.reduce((s,p)=>s+p.realized,0),win:a.length?a.filter(p=>p.realized>0).length/a.length:0}]}));
 return {initial:cfg.initial,final,net:final-cfg.initial,maxDd,closed:ledger.length,open:active.size,pending:pending.size,win:ledger.length?ledger.filter(p=>p.realized>0).length/ledger.length:0,byEngine,peakRisk,peakExposure,stats,monthly:[...monthly],ledger,entries,openPositions:[...active.values()],pendingOrders:[...pending.values()]};
}
function manualMarketClose(result,{now,since,quotes,funding,config={}}){
 if(!result||!Array.isArray(result.ledger)||!Array.isArray(result.openPositions)||!Number.isSafeInteger(now)||!Number.isSafeInteger(since)||since>now||!funding)throw Error('Doğrulanmış oturum ve fonlama gerekli.');
 const cfg={...DEFAULT,...config},valid=q=>q?.source==='BINANCE_USDM'&&[q.bid,q.ask,q.exchangeAt,q.receivedAt].every(Number.isFinite)&&q.bid>0&&q.ask>=q.bid&&q.exchangeAt<=q.receivedAt&&q.receivedAt<=now&&now-q.exchangeAt<=15000&&now-q.receivedAt<=10000;
 if(result.openPositions.some(p=>!valid(quotes?.[p.symbol])||!Array.isArray(funding[p.symbol])))throw Error('Güncel market kotasyonu veya fonlama verisi eksik.');
 const r=JSON.parse(JSON.stringify(result));
 for(const p of r.openPositions){
  if(![-1,1].includes(p.side)||!(p.rem>0&&p.qty>=p.rem&&p.entry>0&&Number.isFinite(p.realized)&&Number.isFinite(p.fees)&&Number.isFinite(p.funding))||p.entryAt>now)throw Error('Açık pozisyon kaydı geçersiz.');
  const q=quotes[p.symbol],ref=p.side===1?q.bid:q.ask,price=ref*(1-p.side*cfg.slip),fee=p.rem*price*cfg.fee,net=p.side*p.rem*(price-p.entry)-fee;
  let extra=0;const seen=new Set();for(const item of funding[p.symbol]){const t=Number(item.fundingTime),rate=Number(item.fundingRate),mark=Number(item.markPrice);if(!Number.isFinite(t)||!Number.isFinite(rate)||!(mark>0)||seen.has(t)||t<since||t<=p.entryAt||t>now)continue;seen.add(t);extra+=-p.side*p.rem*mark*rate;}
  p.realized+=net+extra;p.funding+=extra;p.fees+=fee;r.stats.fee+=fee;r.stats.funding+=extra;p.fills.push({at:now,kind:'MANUAL_MARKET',price,q:p.rem,fee,ref,exchangeAt:q.exchangeAt,receivedAt:q.receivedAt});p.rem=0;p.exitAt=now;p.exitReason='MANUAL_MARKET';p.exitPrice=price;p.netR=p.realized/p.riskCash;r.ledger.push(p);
 }
 r.openPositions=[];r.pendingOrders=[];r.open=0;r.pending=0;r.closed=r.ledger.length;r.win=r.closed?r.ledger.filter(p=>p.realized>0).length/r.closed:0;r.net=r.ledger.reduce((a,p)=>a+p.realized,0);r.final=r.initial+r.net;
 r.byEngine=Object.fromEntries(['ALFA','ICT'].map(e=>{const a=r.ledger.filter(p=>p.engine===e);return[e,{closed:a.length,net:a.reduce((v,p)=>v+p.realized,0),win:a.length?a.filter(p=>p.realized>0).length/a.length:0}]}));r.manualMarketClosedAt=now;return r;
}
module.exports={run,decisionScore,DEFAULT,manualMarketClose};

},
"adapter.cjs":function(module,exports,require){
'use strict';
const A=require('./mtf'),P=require('../ict-portfolio.js'),I=require('../ict-model.js'),Pulse=require('./market-pulse-engine.js'),E=require('./engine.cjs');const H=3600000,F=4*H;
function frame4(raw,unit=H){const out=[],count=F/unit;for(let i=0;i<raw.length;i++){const r=raw[i];if(Number(r[0])%F)continue;const a=raw.slice(i,i+count).map(x=>x.map(Number));if(a.length!==count||a.some((x,j)=>x.length<11||x[0]!==+r[0]+j*unit||x[6]!==x[0]+unit-1||!x.every(Number.isFinite)||x[7]<=0||x[10]<0||x[10]>x[7]))continue;const t=a[0][0],q=a.reduce((s,x)=>s+x[7],0),b=a.reduce((s,x)=>s+x[10],0);const k=[t,a[0][1],Math.max(...a.map(x=>x[2])),Math.min(...a.map(x=>x[3])),a.at(-1)[4],a.reduce((s,x)=>s+x[5],0),t+F-1,q,0,0,b];const v=Pulse.normalizeKline(k,t+F);if(v)out.push(v);}return out;}
function prepare(x){const unit=x.unit,grid=x.ict?.gridV2===true,eight=x.alphaFrame==='all8',modern=eight||grid;if(x.market!=='BINANCE_USDM'||!Number.isSafeInteger(x.start)||!Number.isSafeInteger(x.end)||x.start%x.unit!==0||x.end%x.unit!==0||unit!==(grid?P.baseUnit(x.alphaFrame):eight?900000:H)||x.end<=x.start)throw Error('UTC kapanmış USD-M saatlik mumlar gerekli.');const symbols=Object.keys(x.bars).sort();if(!symbols.length||symbols.some(s=>!/^[A-Z0-9]{2,25}USDT$/.test(s)))throw Error('Geçersiz USD-M parite listesi.');const tradeSymbols=x.tradeSymbols||symbols;if(!tradeSymbols.length||tradeSymbols.some(s=>!symbols.includes(s)))throw Error('İşlem evreni eksik.');const data=new Map(),bars={},four={},funding={};
 for(const s of symbols){const raw=x.bars[s],a=modern?globalThis.PusulaAlfaMtfV2.canonical(raw,unit):A.canonical(raw);if(a.length!==raw.length||!a.length||a[0].t>x.start-30*24*H||a.at(-1).t!==x.end-unit||a.some((b,i)=>i&&b.t!==a[i-1].t+unit))throw Error(s+' mumlarında boşluk, tekrar veya yetersiz ısınma verisi.');if(!Array.isArray(x.funding[s])||!x.funding[s].length)throw Error(s+' fonlama verisi eksik.');if(raw.some(r=>r.length<11||+r[6]!==+r[0]+unit-1))throw Error(s+' kapalı mum veya taker hacmi eksik.');if(grid&&x.sources?.[s]){const q=x.sources[s];Object.defineProperty(a,'seeds',{value:{hours:globalThis.PusulaAlfaMtfV2.canonical(q.hours,H),days:globalThis.PusulaAlfaMtfV2.canonical(q.days,24*H)}});}bars[s]=a;four[s]=frame4(raw,unit);funding[s]=x.funding[s];const f={},fm={},by=new Map(a.map(b=>[b.t,b]));for(const z of funding[s]){const t=Math.floor(Math.round(Number(z.fundingTime)/60000)*60000/unit)*unit,rate=Number(z.fundingRate),b=by.get(t);if(!b||!Number.isFinite(rate))continue;f[t]=(f[t]||0)+rate;fm[t]=(fm[t]||0)+rate*(Number(z.markPrice)>0?Number(z.markPrice):b.o);}data.set(s,{sources:x.sources?.[s],rows:a.map(b=>[b.t,b.o,b.h,b.l,b.c,b.v]),f,fm});}
 const pulseSymbols=x.pulseUniverse?[...new Set([...symbols,...x.pulseUniverse])]:symbols;if(x.pulseBars)for(const [s,rs]of Object.entries(x.pulseBars)){if(!rs?.length)continue;four[s]=rs.map(r=>Pulse.normalizeKline(r.map(Number),+r[0]+F,'BINANCE_USDM')).filter(Boolean);}
 const pulseCache=new Map();function context(symbol,t){const at=Math.floor(t/F)*F;if(!pulseCache.has(at)){const by={};for(const s of pulseSymbols){const a=four[s]||[];let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if(a[m].closeAt<=at)lo=m+1;else hi=m;}by[s]=a.slice(Math.max(0,lo-73),lo);}const p=Pulse.analyze({barsBySymbol:by,observations:x.observations||[],universe:pulseSymbols,at,minimumAltCoverage:10});pulseCache.set(at,p);}const q=pulseCache.get(at).bySymbol[symbol];return q?{status:q.status,score:q.contextScore,asOf:q.closedBarAt}:null;}
 const alpha=[];for(const s of tradeSymbols){const cfg={...x.alpha,...{strictHtfAlignment:x.alpha?.strictHtfAlignment!==false}};for(const frame of grid?P.frameHours(x.alphaFrame).filter(h=>h>=.25):eight?[.25,.5,1,2,4,6,12,24]:x.alphaFrame==='multi'?[2,4,6]:[x.alphaFrame||6]){const b=(modern?globalThis.PusulaAlfaMtfV2:A).candidatesFor(bars[s],s,frame,cfg,{requireLtf:!!x.alphaRequireLtf,minTradeTs:x.start,maxTradeTs:x.end,...(modern?{unit}:{} )});alpha.push(...b.ready.filter(c=>c.entryAt>=x.start&&(x.includeEnd?c.entryAt<=x.end:c.entryAt<x.end)).map(c=>({...c,engine:'ALFA',decisionAt:c.entryAt,...(modern||x.alphaFrame==='multi'?{id:c.id+'|'+frame,tf:frame}:{})})));}}
 const icfg={start:x.start,end:x.includeEnd?x.end+unit:x.end,baseMs:unit,barsPerSignal:4,model:'2022',target:'liquidity',gate:true,rrMin:2,pivot:3,entry:'edge',...x.ict,balance:x.risk?.initial??1000,fee:x.risk?.fee??.0005,slip:x.risk?.slip??.0002};if(grid){icfg.allowedModels=['2022','ob','breaker','ote'];icfg.tf=x.alphaFrame;icfg.baseMs=unit;}else if(eight)icfg.portfolioMode='all8';if(!['shared','auto','all8'].includes(icfg.portfolioMode))throw Error('ICT ortak kasa seçili model veya otomatik rejim gerekli.');if(icfg.portfolioMode==='auto'&&!data.has('BTCUSDT'))throw Error('BTC rejim verisi eksik.');const chosen=new Map(tradeSymbols.map(s=>[s,data.get(s)]));const ict=P.candidates(chosen,data.get('BTCUSDT')?.rows||[],{...icfg,smtEthRows:data.get('ETHUSDT')?.rows,smtEthHours:data.get('ETHUSDT')?.sources?.hours,smtBtcHours:data.get('BTCUSDT')?.sources?.hours});const orders=[];for(const [symbol,r]of ict.bySym)for(const e of r.events)if(e.type==='FVG_ORDER'&&e.signal>=x.start&&(x.includeEnd?e.signal<=x.end:e.signal<x.end))orders.push({...e,engine:'ICT',symbol,id:`${symbol}:${e.signal}:${e.hours}:${e.side}:${e.model}`,signalAt:e.signal,decisionAt:e.signal,reasons:[e.model,`${e.hours}h`,e.zoneKind]});
 return {unit,contextSeeds:Object.fromEntries(Object.entries(x.sources||{}).map(([s,q])=>[s,{hours:q.hours,days:q.days}])),spreadQuotes:x.spreadQuotes??{},barsBySymbol:bars,candidates:[...alpha,...orders],context,fundingBySymbol:funding,start:x.start,end:x.end,counts:{alfa:alpha.length,ict:orders.length,tradeSymbols:tradeSymbols.length,pulseSymbols:pulseSymbols.length}};
}
function backtest(x){if(x.ict?.smc?.ynSpread)throw Error('Gerçek tarihsel kotasyon yok: spread süzgeci yalnız ileri Test Et modunda.');const p=prepare(x),common={...x.risk};if(common.cardPolicy){p.candidates=p.candidates.filter(c=>c.engine!=='ICT'||c.expiry>c.decisionAt+p.unit).map(c=>({...c,originalDecisionAt:c.decisionAt,decisionAt:c.decisionAt+p.unit,observedAt:c.decisionAt,pulseSnapshot:p.context(c.symbol,c.decisionAt)}));}const config={alfa:{...common,mode:'ALFA',minScore:0,pulseWeight:0,agreementWeight:0,calibrationWeight:0},ict:{...common,mode:'ICT',minScore:0,pulseWeight:0,agreementWeight:0,calibrationWeight:0},union:{...common,minScore:0,pulseWeight:0,agreementWeight:0,calibrationWeight:0},hybrid:{...common}};const results={};for(const [name,cfg]of Object.entries(config))results[name]=E.run({...p,config:cfg});return {mode:'PAPER_BACKTEST',counts:p.counts,results};}
module.exports={prepare,backtest,frame4};

},
"forward.cjs":function(module,exports,require){
'use strict';const A=require('./adapter.cjs'),E=require('./engine.cjs'),I=require('../ict-model.js'),H=3600000;
// Captured plans are fixed before the next complete UTC candle opens. No backfill.
function init(now){if(!Number.isFinite(now))throw Error('invalid clock');const start=Math.ceil(now/H)*H;return {version:1,start,lastBoundary:null,candidates:[],inactive:[],checkpoint:null,paused:false};}
function paused(s){return {...s,paused:true};}
function digest(r){return JSON.stringify([r.final,r.maxDd,r.entries,r.ledger,r.openPositions,r.pendingOrders]);}
function freeze(p,at,observedAt){const unit=p.unit??H;if(observedAt<at||observedAt>=at+unit)throw Error('Capture missed its execution hour');return p.candidates.filter(c=>c.decisionAt===at&&c.signalAt<=at&&(c.engine!=='ICT'||c.expiry>at+unit)&&(!c.ynSpread||I.spreadAllowed(p.spreadQuotes?.[c.symbol],observedAt,c.ynAtr))).map(c=>({...c,originalDecisionAt:at,decisionAt:at+unit,observedAt,pulseSnapshot:p.context(c.symbol,at)}));}
function runPrepared(p,state,boundary,now,config){const unit=p.unit??H;if(!state||state.version!==1||!Number.isSafeInteger(state.start)||state.start%unit||!Number.isSafeInteger(boundary)||boundary%unit||boundary<state.start||now<boundary||now>=boundary+unit)throw Error('Forward clock/state invalid');
 if(state.lastBoundary!=null&&boundary<=state.lastBoundary)throw Error('Already processed or stale boundary');
 let s=JSON.parse(JSON.stringify(state));const previous=s.lastBoundary??s.start;
 // Never silently re-evaluate a prior observed ledger if the exchange revises historical data.
 if(s.checkpoint&&previous>s.start){const r=E.run({...p,start:s.start,end:previous,candidates:s.candidates,config,inactiveWindows:s.inactive});if(digest(r)!==s.checkpoint)throw Error('Eski mum/işlem kaydı değişti; oturum durduruldu.');}
 // Explicit stop or missed hourly observation cancels older unobserved plans and leaves existing positions for gap-open checking.
 if(s.paused||boundary>previous+unit){s.candidates=s.candidates.filter(c=>c.decisionAt<previous);if(boundary>previous)s.inactive.push({from:previous,to:boundary});}
 s.paused=false;let result=null;if(boundary>s.start){result=E.run({...p,start:s.start,end:boundary,candidates:s.candidates,config,inactiveWindows:s.inactive});s.checkpoint=digest(result);}
 const batch=freeze(p,boundary,now);s.candidates.push(...batch);s.lastBoundary=boundary;
 const watchPlans=s.candidates.filter(c=>c.originalDecisionAt<=boundary&&c.decisionAt>=boundary&&(c.engine==='ALFA'?c.decisionAt:c.expiry)>now).map(c=>({...c,executionAt:c.decisionAt,decisionAt:c.originalDecisionAt,tf:c.tf??c.hours??(c.engine==='ALFA'?config?.alphaFrame:undefined),...(c.engine==='ALFA'?{entryKind:'market_after_confirmation',expiry:c.decisionAt}:{})}));return {mode:'PAPER_FORWARD',state:s,result,watchPlans,planned:batch.length,asOf:boundary,counts:p.counts};}
function tick(input,state,boundary,now){const p=A.prepare({...input,start:state.start-(input.unit??H),end:boundary,includeEnd:true});return runPrepared(p,state,boundary,now,input.risk);}
module.exports={init,paused,freeze,runPrepared,tick,digest};

}},cache={};
function localRequire(key){if(key==='../bot-settings-policy.js')return self.PusulaBotSettingsPolicy;if(key==='../bot-settings-structure.js')return self.PusulaBotSettingsStructure;if(key==='../ict-model.js')return self.PusulaICT;if(key==='../ict-portfolio.js')return self.PusulaICTPortfolio;key=key.replace(/^\.\//,'');if(!modules[key]&&modules[key+'.js'])key+='.js';if(!modules[key])throw Error('Unknown module '+key);if(cache[key])return cache[key].exports;const m={exports:{}};cache[key]=m;modules[key](m,m.exports,localRequire);return m.exports;}
self.onmessage=e=>{try{if(e.data?.type==='BACKTEST')postMessage({ok:true,result:localRequire('adapter.cjs').backtest(e.data.input)});else if(e.data?.type==='MANUAL_CLOSE')postMessage({ok:true,result:localRequire('engine.cjs').manualMarketClose(e.data.input.result,e.data.input.data)});else if(e.data?.type==='FORWARD')postMessage({ok:true,result:localRequire('forward.cjs').tick(e.data.input,e.data.state,e.data.boundary,Date.now())});else throw Error('Only paper tests allowed');}catch(err){postMessage({ok:false,error:err?.message||String(err)});}};

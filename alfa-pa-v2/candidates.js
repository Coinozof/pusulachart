(function(){'use strict';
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
    const usedZones=new Set(),usedRanges=new Set();const pa=opts.pa||{};let bullSweep=-Infinity,bearSweep=-Infinity;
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

      if(pa.setupModel){
        if(barEvent==='BULL_SWEEP')bullSweep=i;if(barEvent==='BEAR_SWEEP')bearSweep=i;
        const body=Math.abs(c.c-c.o),width=c.h-c.l,up=(barEvent==='BULL_BOS'||barEvent==='BULL_CHOCH')&&c.c>c.o,down=(barEvent==='BEAR_BOS'||barEvent==='BEAR_CHOCH')&&c.c<c.o;
        if((up||down)&&width>=atr*1.05&&body>=width*.55){
          const sign=up?1:-1,sweep=up?bullSweep:bearSweep,afterSweep=i>sweep&&i-sweep<=16,inTrend=htfTrend===(up?'UP':'DOWN');
          const allowed=pa.setupModel==='reversal'?afterSweep:pa.setupModel==='continuation'?inTrend:afterSweep||inTrend;
          if(allowed){let origin=-1;for(let j=i-1;j>=Math.max(0,i-8);j--){if(sign*(bars[j].c-bars[j].o)<0){origin=j;break;}}
            if(origin>=0){const base=bars[origin];if(up?c.c>base.h:c.c<base.l){zones.push({kind:up?'DEMAND':'SUPPLY',tag:'PA_BASE',top:base.h,bottom:base.l,originIdx:origin,bosIdx:i,mitigated:false,strength:3,setup:pa.setupModel});}}}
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
        const activeZ = zones.filter(z => !z.mitigated && (!pa.setupModel||z.tag==='PA_BASE') && (!pa.retest || (z.bosIdx < i && i-z.bosIdx <= (pa.zoneMaxBars||240) && !usedZones.has(z) && z.departed===true)));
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
        const rangeDevL = !pa.setupModel && rsiRange && (!pa.retest || (rsiRange.createdIdx<i-1&&!usedRanges.has(rsiRange))) && prev.l < rsiRange.low && prev.l >= rsiRange.devDn0500 && c.c > rsiRange.low;
        if (rangeDevL) { lScore += 35; lReasons.push('RSI Range Dev. İçe Dönüş'); }
        if (barEvent === 'BULL_CHOCH' || barEvent === 'BULL_SWEEP') { lScore += 20; lReasons.push(barEvent); }
        const bPats = patterns.filter(p => p.startsWith('BULL_'));
        if (bPats.length) { lScore += bPats.includes('BULL_FAKE_SETUP') ? 20 : 15; lReasons.push(bPats.join('+')); }
        if (bullDvg) { lScore += 15; lReasons.push('BULL_RSI_DVG'); }
        if (openLevels && openLevels.bias === 'BULLISH') { lScore += 10; lReasons.push('Open Bullish'); }
        if (htfTrend === 'UP') { lScore += 10; lReasons.push('HTF UP'); }

        let sScore = 0; const sReasons = [];
        if (supHit) { sScore += 25 + supHit.strength * 5; sReasons.push('Valid ' + supHit.tag + ' Supply'); }
        const rangeDevS = !pa.setupModel && rsiRange && (!pa.retest || (rsiRange.createdIdx<i-1&&!usedRanges.has(rsiRange))) && prev.h > rsiRange.high && prev.h <= rsiRange.devUp1500 && c.c < rsiRange.high;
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
        const activeLiq = liq.filter(lv => !lv.swept && (!pa.trigger || (lv.kind==='EQH'?c.h<lv.price:c.l>lv.price)));
        const longTrigger=bPats.length>0||((barEvent==='BULL_CHOCH'||barEvent==='BULL_SWEEP'||rangeDevL)&&c.c>c.o)||(bullDvg&&c.c>prev.h);
        const shortTrigger=sPats.length>0||((barEvent==='BEAR_CHOCH'||barEvent==='BEAR_SWEEP'||rangeDevS)&&c.c<c.o)||(bearDvg&&c.c<prev.l);
        const longReady=(demHit||rangeDevL)&&lScore>=minConf&&(!cfg.strictHtfAlignment||htfTrend==='UP')&&(!pa.trigger||longTrigger)&&(!pa.retest||!demHit||c.c>=(demHit.top+demHit.bottom)/2);
        const shortReady=(supHit||rangeDevS)&&sScore>=minConf&&(!cfg.strictHtfAlignment||htfTrend==='DOWN')&&(!pa.trigger||shortTrigger)&&(!pa.retest||!supHit||c.c<=(supHit.top+supHit.bottom)/2);
        const chooseLong=pa.trigger?longReady&&(!shortReady||lScore>sScore):longReady&&lScore>=sScore;
        const chooseShort=pa.trigger?shortReady&&(!longReady||sScore>lScore):shortReady;
        const targetCap=(entry,stop,target,sign)=>{if(!pa.clearPath)return target;const candidates=zones.filter(z=>!z.mitigated&&z.bosIdx<i&&z.kind===(sign===1?'SUPPLY':'DEMAND')).map(z=>sign===1?z.bottom:z.top).filter(v=>sign*(v-entry)>0);if(!candidates.length)return target;return sign===1?Math.min(target,...candidates):Math.max(target,...candidates);};
        const minRiskDist = Math.max(atr * 0.2, c.c * 0.0005);

        let sig = null;
        if (chooseLong) {
          const entry = c.c;
          // Structural stop strictly BELOW both zone bottom and trigger candle wick
          const slBase = demHit ? Math.min(demHit.bottom, c.l) : Math.min(prev.l, c.l);
          const sl = slBase - atr * slBuf;
          const risk = entry - sl;
          if (Number.isFinite(sl) && sl > 0 && sl < entry && risk >= minRiskDist) {
            const eqhTargets = activeLiq.filter(lv => lv.kind === 'EQH' && lv.price >= entry + risk * minRR).map(lv => lv.price).sort((a, b) => a - b);
            const tp2 = targetCap(entry,sl,eqhTargets.length ? eqhTargets[0] : (rsiRange && rsiRange.high >= entry + risk * minRR ? rsiRange.high : entry + risk * Math.max(minRR, 2.5)),1);
            const tp1Cand = (rsiRange && rsiRange.eq > entry + risk * 0.8 && rsiRange.eq < tp2 - risk * 0.25) ? rsiRange.eq : (entry + risk * 1.5);
            const tp1 = Math.min(tp1Cand, entry + (tp2 - entry) * 0.65);
            const rr = (tp2 - entry) / risk;
            if (sl < entry && tp1 > entry && tp2 > tp1 && rr >= minRR) {
              sig = { direction: 'LONG', entry, sl, tp1, tp2, rr, confidence: Math.min(100, lScore), reasons: lReasons };
            }
          }
        } else if (chooseShort) {
          const entry = c.c;
          // Structural stop strictly ABOVE both zone top and trigger candle wick
          const slBase = supHit ? Math.max(supHit.top, c.h) : Math.max(prev.h, c.h);
          const sl = slBase + atr * slBuf;
          const risk = sl - entry;
          if (Number.isFinite(sl) && sl > entry && risk >= minRiskDist) {
            const eqlTargets = activeLiq.filter(lv => lv.kind === 'EQL' && lv.price <= entry - risk * minRR).map(lv => lv.price).sort((a, b) => b - a);
            const tp2 = targetCap(entry,sl,eqlTargets.length ? eqlTargets[0] : (rsiRange && rsiRange.low <= entry - risk * minRR ? rsiRange.low : entry - risk * Math.max(minRR, 2.5)),-1);
            const tp1Cand = (rsiRange && rsiRange.eq < entry - risk * 0.8 && rsiRange.eq > tp2 + risk * 0.25) ? rsiRange.eq : (entry - risk * 1.5);
            const tp1 = Math.max(tp1Cand, entry - (entry - tp2) * 0.65);
            const rr = (entry - tp2) / risk;
            if (sl > entry && tp1 < entry && tp2 < tp1 && tp2 > 0 && rr >= minRR) {
              sig = { direction: 'SHORT', entry, sl, tp1, tp2, rr, confidence: Math.min(100, sScore), reasons: sReasons };
            }
          }
        }

        if (sig) {
          if(pa.retest){const z=sig.direction==='LONG'?demHit:supHit;if(z)usedZones.add(z);else if(rsiRange)usedRanges.add(rsiRange);}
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
              confidence: sig.confidence,signalCandleAt:c.t,decisionAt,htfTrend,openBias:openLevels?.bias||'NEUTRAL',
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

      for(const z of zones){if(z.bosIdx<=i&&(z.kind==='DEMAND'?c.c>z.top:c.c<z.bottom))z.departed=true;}
      if(opts.boundZones){for(let j=zones.length-1;j>=0;j--)if(zones[j].mitigated||i-zones[j].bosIdx>opts.boundZones)zones.splice(j,1);}
      if(opts.boundZones){for(let j=liq.length-1;j>=0;j--)if(liq[j].swept||i-liq[j].idx>opts.boundZones)liq.splice(j,1);for(let j=fvgs.length-1;j>=0;j--)if(fvgs[j].filled||i-fvgs[j].idx>opts.boundZones)fvgs.splice(j,1);}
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


globalThis.PusulaAlfaCandidatesV2={runAlfaAnalysis,calcAtrSeries,detectCandlePatternsAt,computeHtfTrend};

})();

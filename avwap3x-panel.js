// AVWAP-3X paper execution only. Quotes must be obtained from their own Binance market.
(() => {
  const maxQuoteAge = 5000;
  const floors = Object.freeze([80, 85, 90, 95, 97]);
  const defaults = Object.freeze({ leverage: 1, margin: 100, maxOpen: 12, maxPerScan: 12, scoreFloor: 90, balance: null, balanceAt: null });
  const label = value => value === 'AVWAP-3X' ? 'AVWAP-3XG' : value;
  const bounded = (value, min, max, fallback) => {
    const n = Number(value);
    return value === '' || value == null || !Number.isFinite(n) ? fallback : Math.max(min, Math.min(max, n));
  };
  function settings(raw = {}) {
    raw ||= {};
    // Keep a higher, side-specific legacy setting from increasing exposure on the other side.
    const legacy = Math.min(bounded(raw.longX, 1, 10, 1), bounded(raw.shortX, 1, 10, 1));
    return {
      leverage: Math.round(bounded(raw.leverage, 1, 10, legacy)),
      margin: Math.round(bounded(raw.margin, .01, 1e9, defaults.margin) * 100) / 100,
      maxOpen: Math.floor(bounded(raw.maxOpen, 1, 1000, defaults.maxOpen)),
      maxPerScan: Math.floor(bounded(raw.maxPerScan, 1, 1000, defaults.maxPerScan)),
      scoreFloor: floors.includes(Number(raw.scoreFloor)) ? Number(raw.scoreFloor) : defaults.scoreFloor,
      balance: raw.balance == null || raw.balance === '' ? null : Math.round(bounded(raw.balance, 0, 1e9, 0) * 100) / 100,
      balanceAt: Number.isFinite(raw.balanceAt) && raw.balanceAt > 0 ? raw.balanceAt : null
    };
  }
  function summary(raw, fallback) {
    const cfg=settings(raw), balance=cfg.balance ?? (Number.isFinite(fallback) && fallback > 0 ? fallback : 1000);
    const perPosition = cfg.margin*cfg.leverage;
    const totalMargin = cfg.margin*cfg.maxOpen;
    return {
      balance, perPosition, total: perPosition*cfg.maxOpen,
      marginPct: balance > 0 ? 100*totalMargin/balance : null
    };
  }
  function budget(rows, balance, override) {
    const manual=override?.balance != null;
    let cash = manual ? override.balance : Number.isFinite(balance) && balance > 0 ? balance : 1000;
    const since = manual ? (override.balanceAt ?? Infinity) : -Infinity;
    let reserved = 0, open = 0;
    for (const row of rows) {
      if (!row || !['ai_sim','ai_sim_mobile'].includes(row.source)) continue;
      if (row.status === 'closed' && Number.isFinite(row.pnl) && (!manual || row.t >= since)) cash += row.pnl;
      if (row.status !== 'open') continue;
      const thisBot = /^AVWAP[ -]+3XG?$/.test(String(row.botTag || '').trim().toUpperCase());
      if (thisBot) ++open;
      if (Number.isFinite(row.realizedPartialPnl) && (!manual || row.avwap3xPartialFill?.receivedAt >= since)) cash += row.realizedPartialPnl;
      // Legacy or other bots reserved one dollar per dollar of remaining notional.
      const margin = thisBot && Number.isFinite(row.avwap3xMarginRemaining)
        ? row.avwap3xMarginRemaining : Number(row.value);
      if (Number.isFinite(margin) && margin > 0) reserved += margin;
    }
    return { cash: Math.max(0, cash), free: Math.max(0, cash - reserved), open };
  }
  function size(rows, balance, side, raw) {
    const cfg = settings(raw);
    const info = budget(rows, balance, cfg);
    if (info.open >= cfg.maxOpen || Math.floor((info.free + 1e-7) * 100) < Math.round(cfg.margin * 100)) return null;
    const x = cfg.leverage;
    return { x, margin: cfg.margin, notional: Math.round(cfg.margin * 100 * x) / 100, balance: info.cash };
  }
  function isUsdtPerpetual(sym) {
    return /^[A-Z0-9]{1,16}USDT\.P$/.test(sym);
  }
  const frameKey = '30d', frameMs = 30 * 60 * 1000;
  const pressureWindow = 3;
  // Input is chronological and closed. Use two disjoint, consecutive windows.
  function flowDeltas(bars, end = bars?.length) {
    if (!Array.isArray(bars) || !Number.isInteger(end) || end < pressureWindow * 2 || end > bars.length) return { pressure: null };
    const recent = bars.slice(end - pressureWindow * 2, end);
    let past = 0, current = 0;
    for (let i = 0; i < recent.length; i++) {
      const bar = recent[i];
      if (bar?.confirmed === false || !Number.isFinite(bar?.t) ||
          (i && bar.t - recent[i - 1].t !== frameMs) ||
          !Number.isFinite(bar.v) || bar.v <= 0 ||
          !Number.isFinite(bar.takerNet) || Math.abs(bar.takerNet) > bar.v) return { pressure: null };
      const imbalance = bar.takerNet / bar.v;
      if (i < pressureWindow) past += imbalance;
      else current += imbalance;
    }
    return { pressure: (current - past) / pressureWindow };
  }
  function rank(side, flow) {
    const dir = side === 'SHORT' ? -1 : 1;
    const pressure = bounded(flow?.pressure, -2, 2, 0);
    return Math.round((90 + dir * 4 * pressure) * 100) / 100;
  }
  const key = raw => String(raw || '').trim().toUpperCase();
  const venue = sym => /^[A-Z0-9]{4,20}\.P$/.test(sym) ? 'usd-m' :
    /^[A-Z0-9]{4,20}$/.test(sym) ? 'spot' : null;
  const price = (quote, side, opening, now) => {
    if (!quote || now < quote.receivedAt || now - quote.receivedAt > maxQuoteAge) return null;
    if (quote.venue === 'usd-m' && (!Number.isFinite(quote.exchangeAt) ||
        quote.exchangeAt > now + 1500 || now - quote.exchangeAt > maxQuoteAge)) return null;
    const buy = opening ? side !== 'SHORT' : side === 'SHORT';
    return buy ? quote.ask : quote.bid;
  };

  async function readQuotes(symbols, fetchJson, clock = Date.now, { entryScan = false } = {}) {
    const byVenue = { 'usd-m': new Set(), spot: new Set() };
    for (const raw of symbols) {
      const sym = key(raw), market = venue(sym);
      if (market) byVenue[market].add(sym);
    }
    const quotes = new Map();
    await Promise.all(Object.entries(byVenue).map(async ([market, wanted]) => {
      if (!wanted.size) return;
      const usd = market === 'usd-m';
      const base = usd ? 'https://fapi.binance.com/fapi/v1/ticker/bookTicker' :
        'https://api.binance.com/api/v3/ticker/bookTicker';
      const startedAt = clock();
      // Slower entry scans still require a fresh exchange timestamp at receipt.
      const waitMs = usd && entryScan ? 8000 : 2500;
      // USD-M only supports one symbol or the entire book-ticker list.
      const suffix = usd ? '' : '?symbols=' + encodeURIComponent(JSON.stringify([...wanted]));
      let rows;
      try { rows = await fetchJson(base + suffix, waitMs); } catch (_) { return; }
      const receivedAt = clock();
      if (!Array.isArray(rows) || receivedAt < startedAt || receivedAt - startedAt > waitMs) return;
      for (const row of rows) {
        const sym = key(row?.symbol) + (usd ? '.P' : '');
        const bid = Number(row?.bidPrice), ask = Number(row?.askPrice);
        if (!wanted.has(sym) || !Number.isFinite(bid) || !Number.isFinite(ask) || !(bid > 0 && ask >= bid)) continue;
        const exchangeAt = usd ? Number(row.time) : null;
        const q = { venue: market, bid, ask, exchangeAt, receivedAt };
        if (price(q, 'LONG', true, receivedAt) !== null) quotes.set(sym, q);
      }
    }));
    return quotes;
  }

  // In Test Et, cross the saved active stop or profit boundary at the first
  // executable price after a gap. At an exact touch the boundary is reached.
  function recoveryExit(row, value) {
    const level=n=>Number.isFinite(n) && n>0 ? n : null;
    if (level(value)===null || !['LONG','SHORT'].includes(row?.side)) return null;
    const short=row.side==='SHORT', stop=level(row.stop);
    const profit=row.tp1Taken
      ? (row.avwapTpMode==='tp1_1_pure' ? null : level(row.target) ?? level(row.tp2))
      : level(row.target) ?? level(row.tp1) ?? level(row.tp2);
    if (stop!==null && (short ? value>=stop : value<=stop)) return {reason:'stop',level:stop};
    if (profit!==null && (short ? value<=profit : value>=profit)) return {reason:'target',level:profit};
    return null;
  }
  function createRecoveryWatch(gapMs=12000) {
    const seen=new Map();
    const stateFor=row=>{
      if (!seen.has(row.id)) seen.set(row.id,{quoteAt:row.avwap3xEntryQuote?.exchangeAt ?? -Infinity,observedAt:null,gapAt:null});
      return seen.get(row.id);
    };
    return Object.freeze({
      open(row,quote){seen.set(row.id,{quoteAt:quote.exchangeAt,observedAt:quote.receivedAt,gapAt:null});},
      gap(row,at){const entry=stateFor(row); entry.gapAt??=at;},
      prune(rows){const ids=new Set(rows.map(row=>row.id));for(const id of seen.keys()) if (!ids.has(id)) seen.delete(id);},
      observe(row,quote,now) {
        const value=price(quote,row.side,false,now);
        if (quote?.venue!=='usd-m' || !Number.isFinite(value) || value<=0 || !Number.isFinite(quote.receivedAt) ||
            !Number.isFinite(quote.bid) || !Number.isFinite(quote.ask) || !(quote.bid>0 && quote.ask>=quote.bid)) return 'wait';
        const entry=stateFor(row);
        if (entry.observedAt!==null && now-entry.observedAt>=gapMs) entry.gapAt??=entry.observedAt+gapMs;
        if (quote.exchangeAt<=entry.quoteAt || (entry.gapAt!==null && quote.exchangeAt<entry.gapAt)) return 'wait';
        const recovered=entry.gapAt!==null || entry.observedAt===null;
        entry.quoteAt=quote.exchangeAt;
        entry.observedAt=quote.receivedAt;
        entry.gapAt=null;
        return recovered?'recovery':'live';
      },
      waiting(row,now) {
        const entry=seen.get(row.id);
        return !entry || entry.gapAt!==null || entry.observedAt===null || now-entry.observedAt>=gapMs;
      },
      clear(){seen.clear();}
    });
  }

  function canOpen(rows, sym, now) {
    return !rows.some(row => {
      if (!row || key(row.sym) !== sym) return false;
      if (row.status === 'open') return true;
      return ['ai_sim','ai_sim_mobile'].includes(row.source) && [row.entryAt, row.t].some(
        at => Number.isFinite(at) && at > 0 && now >= at && now - at < 60000
      );
    });
  }

  const strategyModes = ['protected','pure','net_1','net_2','net_5','tp1_1_pure'];
  function strategy(raw = {}, fallback = {}) {
    raw ||= {};
    const n = (key, lo, hi, def) => bounded(raw[key], lo, hi, bounded(fallback[key],lo,hi,def));
    return {
      len1: Math.round(n('len1',2,150,17)), len2: Math.round(n('len2',2,150,50)), len3: Math.round(n('len3',2,150,100)),
      feePct: n('feePct',0,1,.1),
      tpMode: strategyModes.includes(raw.tpMode) ? raw.tpMode :
        (strategyModes.includes(fallback.tpMode) ? fallback.tpMode : 'protected')
    };
  }
  function strategyTargets(fill, side, priceStep, plan) {
    const mode = plan?.avwapTpMode;
    if (!strategyModes.includes(mode) || mode === 'protected') return undefined;
    if (mode === 'pure') return {tp1:null,tp2:null};
    const netPct = ({net_1:1,net_2:2,net_5:5,tp1_1_pure:1})[mode];
    const fee = Number.isFinite(plan.avwapFeeFrac) ? plan.avwapFeeFrac : .001;
    const signedTarget = fill * (1 + (side === 'SHORT' ? -1 : 1) * (netPct/100 + fee));
    const tick = signedTarget / priceStep;
    const rounded = Number(((side === 'SHORT' ? Math.floor(tick+1e-6) : Math.ceil(tick-1e-6))*priceStep).toPrecision(14));
    if (!(rounded > 0 && (side === 'SHORT' ? rounded < fill : rounded > fill))) return null;
    return {tp1:rounded,tp2:null};
  }
  function levels(entry, side, plan, number) {
    const short = side === 'SHORT';
    const stop = number(plan?.sl), tp1 = number(plan?.tp1), tp2 = number(plan?.tp2);
    const dec = entry < 1 ? 8 : 4;
    const rounded = value => Number(value.toFixed(dec));
    const validStop = Number.isFinite(stop) && (short ? stop > entry * 1.004 && stop < entry * 1.08 : stop < entry * .996 && stop > entry * .92);
    const validTp1 = Number.isFinite(tp1) && (short ? tp1 < entry * .994 && tp1 > entry * .85 : tp1 > entry * 1.006 && tp1 < entry * 1.15);
    const first = validTp1 ? rounded(tp1) : rounded(entry * (short ? .973 : 1.027));
    let second = Number.isFinite(tp2) && (short ? tp2 < first && tp2 > entry * .75 : tp2 > first && tp2 < entry * 1.25)
      ? rounded(tp2) : rounded(entry * (short ? .955 : 1.045));
    // When an explicit TP1 is beyond the default TP2, extend rather than swapping the targets.
    if (short ? second >= first : second <= first) second = rounded(first * (short ? .982 : 1.018));
    const sl = validStop ? rounded(stop) : rounded(entry * (short ? 1.02 : .98));
    if (!(sl > 0 && first > 0 && second > 0 && (short ? second < first && first < entry && entry < sl :
      sl < entry && entry < first && first < second))) return null;
    return { stop: sl, tp1: first, tp2: second };
  }

  function entry(rows, sym, side, quote, signal, plan, number, now) {
    const fill = price(quote, side, true, now);
    if (fill === null || !Number.isFinite(signal) || !(signal > 0) ||
        Math.abs(fill - signal) / signal > .025 || !canOpen(rows, sym, now)) return null;
    const targets = levels(fill, side, plan, number);
    const selected = strategyTargets(fill, side, fill < 1 ? 1e-8 : 1e-4, plan);
    return targets && selected !== null ? { fill, ...targets, ...selected } : null;
  }

  const entryQualityLimits = Object.freeze({ spread: .0015, chase: .005, atrMultiple: .5, lineFraction: .0075, points: 2 });
  function entryAtr(bars) {
    if (!Array.isArray(bars) || bars.length < 15) return null;
    let atr = 0, n = 0;
    for (let i = 1; i < bars.length; i++) {
      const bar = bars[i], prev = bars[i-1], { h, l } = bar;
      if (bar.confirmed === false || prev.confirmed === false || bar.t-prev.t !== frameMs ||
          ![h,l,prev.c,bar.c].every(v=>Number.isFinite(v) && v>0) || h<l || bar.c<l || bar.c>h) {
        atr=0; n=0; continue;
      }
      const tr=Math.max(h-l,Math.abs(h-prev.c),Math.abs(l-prev.c));
      n++;
      if (n<=14) { atr+=tr; if (n===14) atr/=14; }
      else atr=(atr*13+tr)/14;
    }
    return n>=14 && atr>0 ? atr : null;
  }
  function entryQuality({ quote, side, signal, line, atr, score, now }) {
    const lim=entryQualityLimits, eps=1e-12;
    const fill=price(quote,side,true,now);
    const valid = side==='LONG' || side==='SHORT';
    const positive=v=>Number.isFinite(v) && v>0;
    const issues=[];
    if (quote?.venue!=='usd-m' || !positive(fill) || !positive(quote?.bid) ||
        !positive(quote?.ask) || quote.ask<quote.bid) issues.push('quote');
    if (!positive(line)) issues.push('line');
    if (!positive(atr)) issues.push('atr');
    if (!valid || !positive(signal) || !Number.isFinite(score)) issues.push('signal');
    if (issues.length) return {ok:false,reason:issues[0],issues,score,points:null};
    const spread=(quote.ask-quote.bid)/((quote.ask+quote.bid)/2);
    const chase=(side==='LONG' ? fill-signal : signal-fill)/signal;
    const distance=Math.abs(fill-line);
    const maxDistance=Math.min(atr*lim.atrMultiple,line*lim.lineFraction);
    const points=Math.round((lim.points*(1-2*Math.min(1,distance/maxDistance)))*100)/100;
    const adjusted=Math.round(Math.max(0,Math.min(100,score+points))*100)/100;
    const reason = spread>lim.spread+eps ? 'spread' : chase>lim.chase+eps ? 'chase' :
      distance>maxDistance+eps ? 'distance' : Math.abs(fill-signal)/signal>.025+eps ? 'legacy' : null;
    return {ok:reason===null,reason,score:adjusted,points,spread,chase,distance,maxDistance,fill};
  }

  // Read-only diagnostics; never influence quote acceptance or position decisions.
  function createPriceWatch(gapMs=12000) {
    const marks=new Map();
    function sync(symbols,now) {
      const open=new Set(symbols.map(key).filter(Boolean));
      for (const symbol of marks.keys()) if (!open.has(symbol)) marks.delete(symbol);
      for (const symbol of open) if (!marks.has(symbol)) marks.set(symbol,{since:now,at:null});
    }
    return Object.freeze({
      sync,
      valid(symbol,now) {
        const row=marks.get(key(symbol));
        if (row && now>=row.since && (row.at===null || now>row.at)) row.at=now;
      },
      snapshot(symbols,now) {
        sync(symbols,now);
        let lastAt=null, fresh=0, missing=0;
        for (const {since,at} of marks.values()) {
          if (at!==null && now>=at) lastAt=Math.max(lastAt||0,at);
          if (at!==null && now>=at && now-at<gapMs) fresh++;
          else if (now-(at??since)>=gapMs || now<(at??since)) missing++;
        }
        return {asOf:now,total:marks.size,fresh,missing,lastAt};
      }
    });
  }

  globalThis.PusulaAvwap3xSim = Object.freeze({
    key, price, readQuotes, createPriceWatch, createRecoveryWatch, recoveryExit, canOpen, entry, label, defaults, settings, strategy, summary, budget, size, isUsdtPerpetual, frameKey, flowDeltas, rank, entryAtr, entryQuality,
    // Older open tabs may still request this script with the previous cache version.
    maxPerScan: defaults.maxPerScan, notional: defaults.margin
  });
})();

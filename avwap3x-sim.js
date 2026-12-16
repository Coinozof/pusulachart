// AVWAP-3X paper execution only. Quotes must be obtained from their own Binance market.
(() => {
  const maxQuoteAge = 5000;
  const maxPerScan = 12;
  const notional = 100;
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

  async function readQuotes(symbols, fetchJson, clock = Date.now) {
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
      // USD-M only supports one symbol or the entire book-ticker list.
      const suffix = usd ? '' : '?symbols=' + encodeURIComponent(JSON.stringify([...wanted]));
      let rows;
      try { rows = await fetchJson(base + suffix, 2500); } catch (_) { return; }
      const receivedAt = clock();
      if (!Array.isArray(rows) || receivedAt < startedAt || receivedAt - startedAt > 2500) return;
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

  function canOpen(rows, sym, now) {
    return !rows.some(row => {
      if (!row || key(row.sym) !== sym) return false;
      if (row.status === 'open') return true;
      return row.source === 'ai_sim' && [row.entryAt, row.t].some(
        at => Number.isFinite(at) && at > 0 && now >= at && now - at < 60000
      );
    });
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
    return targets ? { fill, ...targets } : null;
  }

  globalThis.PusulaAvwap3xSim = Object.freeze({ key, price, readQuotes, canOpen, entry, maxPerScan, notional });
})();

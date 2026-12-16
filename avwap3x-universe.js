// Public Binance market data for the AVWAP-3XG paper scanner.
(() => {
  const candleMs = 4 * 3600000;
  const sample = 500;
  const choices = Object.freeze([25, 50, 75, 100]);
  const hosts = Object.freeze({
    bn: 'https://api.binance.com/api/v3/klines',
    bnf: 'https://fapi.binance.com/fapi/v1/klines'
  });
  const supports = v => Object.hasOwn(hosts, v);
  const config = values => ({
    exchange: supports(values?.exchange) ? values.exchange : 'bnf',
    volumeTop: choices.includes(Number(values?.volumeTop)) ? Number(values.volumeTop) : 100
  });
  const forRadar = (value, fallback) => value === 'binance_usdm' ? 'bnf' : supports(value) ? value
    : (!value || value === 'all' || value === 'kripto' ? config({ exchange: fallback }).exchange : null);
  const lastClose = now => Math.floor(now / candleMs) * candleMs - 1;
  const key = market => market.src + ':' + market.id;
  function candidates(markets, exchange, quote) {
    const unique=new Map();
    for(const m of markets || []) {
      if (m?.src!==exchange || typeof m.s!=='string' || (exchange==='bnf' && !m.s.endsWith('.P'))) continue;
      const id=String(m.id || m.s.replace(/\.P$/,''));
      if (!id || id.length>=65 || (m.quote ? m.quote!==quote : !id.endsWith(quote))) continue;
      const row=m.id ? m : {...m,id,quote};
      unique.set(key(row),row);
    }
    return [...unique.values()];
  }

  // Kline quote turnover is comparable across bases only within the same quote currency.
  // Short lists from newly listed pairs are excluded; corrupt/incomplete data isn't silently ranked.
  function turnover(rows, endTime) {
    if (!Array.isArray(rows) || rows.length > sample) throw Error('Binance mum verisi geçersiz.');
    if (!rows.length) return null;
    let total = 0;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i], expected = endTime - (rows.length - 1 - i) * candleMs;
      const raw = row?.[7], q = Number(raw);
      if (Number(row?.[6]) !== expected || Number(row?.[0]) !== expected - candleMs + 1 ||
          raw == null || raw === '' || !Number.isFinite(q) || q < 0) throw Error('Binance mum dizisi eksik veya geçersiz.');
      total += q;
    }
    if (!Number.isFinite(total)) throw Error('Hacim toplamı geçersiz.');
    return rows.length === sample ? total : null;
  }

  function create({ read, storage, clock = Date.now, wait = ms => new Promise(resolve => setTimeout(resolve, ms)), spacing = 275 }) {
    const cacheKey = 'pusula.avwap3xg.volume.v1';
    let cutoff = null, cache = new Map(), pending = new Map(), queue = Promise.resolve();
    let nextRequest = 0, cooldown = 0, saved = 0;
    const selectBucket = end => {
      if (cutoff === end) return;
      cutoff = end; cache = new Map(); pending = new Map(); saved = 0;
      try {
        const seed = JSON.parse(storage?.getItem(cacheKey) || 'null');
        if (seed?.cutoff === end && Array.isArray(seed.rows)) {
          cache = new Map(seed.rows.filter(row => Array.isArray(row) && typeof row[0] === 'string' &&
            (row[1] === null || (Number.isFinite(row[1]) && row[1] >= 0))).slice(0, 2200));
        }
      } catch (_) {}
    };
    const persist = () => {
      try { storage?.setItem(cacheKey, JSON.stringify({ cutoff, rows: [...cache].slice(0, 2200) })); } catch (_) {}
    };
    const candles = async (m, interval, end, alive = () => true) => {
      const host = hosts[m.src];
      if (!host) throw Error('Bu borsa desteklenmiyor.');
      const ticket = queue.then(async () => {
        if (!alive()) throw Error('Tarama durduruldu.');
        const idle = nextRequest - clock();
        if (idle > 0) await wait(idle);
        if (!alive()) throw Error('Tarama durduruldu.');
        if (clock() < cooldown) throw Error('Binance hızı sınırladı. Biraz sonra yeniden denenecek.');
        nextRequest = clock() + spacing;
      });
      queue = ticket.catch(() => {});
      await ticket;
      try {
        return await read(host + '?' + new URLSearchParams({
          symbol: m.id, interval, limit: sample, endTime: end
        }), 8000);
      } catch (error) {
        if (/(?:^|\D)(418|429)(?:\D|$)/.test(error?.message || '')) cooldown = clock() + 120000;
        throw error;
      }
    };
    async function rank(markets, top, { alive = () => true, progress = () => {} } = {}) {
      const end = lastClose(clock());
      selectBucket(end);
      const current = cache, running = pending;
      const readVolume = m => {
        const id = key(m);
        if (current.has(id)) return Promise.resolve(current.get(id));
        if (running.has(id)) return running.get(id);
        const task = candles(m, '4h', end, alive).then(rows => {
          const result = turnover(rows, end);
          current.set(id, result);
          if (end === cutoff && ++saved % 24 === 0) persist();
          return result;
        }).finally(() => running.delete(id));
        running.set(id, task);
        return task;
      };
      let offset = 0, done = 0, failure = null;
      const ranked = [];
      progress(0,markets.length);
      await Promise.all(Array.from({ length: Math.min(markets.length, 5) }, async () => {
        while (!failure && alive() && offset < markets.length) {
          const m = markets[offset++];
          try {
            const volume = await readVolume(m);
            if (volume !== null && volume > 0) ranked.push({ market: m, volume });
            progress(++done,markets.length);
          } catch (error) { failure = error; }
        }
      }));
      if (end === cutoff) persist();
      if (failure) throw failure;
      if (!alive()) throw Error('Tarama durduruldu.');
      if (end !== lastClose(clock())) throw Error('Yeni mum kapandı. Hacim sıralaması yeniden hesaplanacak.');
      return ranked.sort((a,b)=>b.volume-a.volume || key(a.market).localeCompare(key(b.market)))
        .slice(0,config({ volumeTop: top }).volumeTop);
    }
    return { candles, rank };
  }
  globalThis.PusulaAvwapUniverse = Object.freeze({ candleMs, choices, supports, config, forRadar, lastClose, candidates, turnover, create });
})();

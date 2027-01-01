/**
 * OBV-X 2h TZLEMA virtual ledger. No I/O, exchange accounts or orders.
 * event.at = exclusive end of the confirmed bar, in UTC milliseconds.
 * Backtests supply the next bar's open; forward paper fills use only a fresh
 * book. Each pair compounds its own balance, including actual settlements.
 */
import { STEP } from './obvx-signals.mjs?v=1';

export const FEE = .001;
const MARKET = 'BINANCE_USDM';
const KEY = symbol => symbol + '|2h';
const positive = x => Number.isFinite(x) && x > 0;
const timestamp = x => Number.isSafeInteger(x) && x >= 0;
const fail = message => { throw Error('OBV-X: ' + message); };
const numeric = x => typeof x === 'string' && x.trim() ? Number(x) : x;
const checked = x => {
  if (!Number.isFinite(x)) fail('hesap doğrulanamadı; kayıtlar korundu.');
  return x;
};

function checkPolicy(c) {
  if (!c || c.frame !== '2h' || c.strategy !== 'tzlema' || c.leverage !== 1 ||
      c.market !== MARKET || (c.target ?? 'reverse') !== 'reverse' ||
      (c.maxPair ?? 1) !== 1 || [c.aiScore,c.stopPct,c.tp1Stop,c.tp2Stop,c.tp3Stop].some(x => x != null)) {
    fail('yalnız Binance USD-M, 2 saat, TZLEMA 50/100, 1× ve ters sinyal destekleniyor.');
  }
  if (!positive(c.cash) || !positive(c.available) || c.available > c.cash ||
      !positive(c.amount) || !['percent','fixed'].includes(c.allocation) ||
      (c.allocation === 'percent' ? c.amount > 100 : c.amount > c.available) ||
      [c.maxOpen,c.maxFrame].some(x => x != null && !(Number.isSafeInteger(x) && x > 0)) ||
      ![0,.0005].includes(c.slip ?? 0)) {
    fail('sanal kasa, işlem tutarı veya limit geçersiz.');
  }
}

export function create(policy, symbols) {
  checkPolicy(policy);
  if (!Array.isArray(symbols) || !symbols.length || symbols.length !== new Set(symbols).size ||
      symbols.some(x => typeof x !== 'string' || !/^[A-Z0-9_]{1,36}USDT$/.test(x))) {
    fail('ayrı kasalar için benzersiz USDT pariteleri gerekli.');
  }
  const initialCash = checked(policy.cash * symbols.length);
  return {
    engine:'obvx', version:1, mode:null, policy:{...policy}, symbols:[...symbols],
    accounts:Object.fromEntries(symbols.map(symbol => [symbol,{cash:policy.cash}])),
    initialCash, cash:initialCash, peak:initialCash, drawdown:0,
    positions:{}, boundaries:{}, ledger:[], fees:0, funding:0, sequence:0
  };
}

function checkState(s) {
  if (s?.engine !== 'obvx' || s.version !== 1 || !Number.isFinite(s.cash) ||
      !Array.isArray(s.symbols) || !s.accounts || !s.positions || !s.boundaries || !Array.isArray(s.ledger)) {
    fail('bağımsız sanal oturum doğrulanamadı.');
  }
  checkPolicy(s.policy);
}

// Copy-on-write keeps replay linear in candle count. Never mutate a previous
// position, its settlement records, or an archived ledger row on failed input.
function draft(s) {
  return {...s, accounts:{...s.accounts}, positions:{...s.positions}, boundaries:{...s.boundaries}};
}
function book(s, symbol, change) {
  const cash = checked(s.accounts[symbol].cash + change);
  s.accounts[symbol] = {cash};
  s.cash = checked(s.cash + change);
  return cash;
}
function workingPosition(s, key) {
  const p = s.positions[key];
  if (!p || key !== KEY(p.symbol) || !Object.hasOwn(s.accounts,p.symbol) || p.frame !== '2h' ||
      ![1,-1].includes(p.side) || !positive(p.qty) || !positive(p.entry) || !timestamp(p.entryAt) ||
      !Number.isFinite(p.net) || !Array.isArray(p.fundingEvents)) fail('açık işlem doğrulanamadı.');
  return s.positions[key] = {...p};
}

function executable(quote, symbol, direction, at, now) {
  if (!quote || quote.source !== MARKET || (quote.symbol != null && quote.symbol !== symbol) ||
      !positive(quote.bid) || !positive(quote.ask) || quote.ask < quote.bid ||
      !timestamp(quote.exchangeAt) || !timestamp(quote.receivedAt) ||
      quote.exchangeAt < at || quote.exchangeAt > quote.receivedAt || quote.receivedAt > now ||
      now - quote.exchangeAt > 15000 || now - quote.receivedAt > 10000) {
    fail('güncel USD-M kotasyonu yok; sanal kayıtlar korundu.');
  }
  return direction === 1 ? quote.ask : quote.bid;
}

// Include the old position's exit boundary, but never its entry boundary.
// Overlapping funding pages and retries must not debit the same charge twice.
function settle(s, p, rows, at) {
  if (!Array.isArray(rows)) fail('fonlama verisi eksik.');
  let seen;
  for (const r of rows) {
    const t = numeric(r?.fundingTime);
    const markPrice = numeric(r?.markPrice), rate = numeric(r?.fundingRate);
    if (!timestamp(t) || !positive(markPrice) || !Number.isFinite(rate) ||
        (r.symbol != null && r.symbol !== p.symbol)) fail('fonlama kaydı geçersiz.');
    if (t <= p.entryAt || t > at) continue;
    if (!seen) seen = new Map(p.fundingEvents.map(x => [x.at,x]));
    const prior = seen.get(t);
    if (prior) {
      if (prior.rate !== rate || prior.markPrice !== markPrice) fail('çelişkili fonlama kaydı.');
      continue;
    }
    const amount = checked(-p.side * p.qty * markPrice * rate);
    const settlement = {at:t, markPrice, rate, amount};
    if (r.markPriceSource) settlement.markPriceSource = r.markPriceSource;
    if (r.markPriceInterval) settlement.markPriceInterval = r.markPriceInterval;
    seen.set(t,settlement);
    p.fundingEvents = [...p.fundingEvents, settlement];
    p.funding = checked(p.funding + amount);
    p.net = checked(p.net + amount);
    s.funding = checked(s.funding + amount);
    book(s,p.symbol,amount);
  }
}

function open(s, symbol, event, price, at) {
  const c = s.policy, active = Object.keys(s.positions).length;
  if (active >= (c.maxOpen ?? Infinity) || active >= (c.maxFrame ?? Infinity)) return;
  const cashAtEntry = s.accounts[symbol].cash;
  const free = cashAtEntry - (c.cash - c.available);
  const budget = c.allocation === 'fixed' ? c.amount : free * (c.amount / 100);
  if (!positive(budget) || budget > free) return;
  const side = event.entry, slip = c.slip ?? 0;
  const entry = checked(price * (1 + side * slip));
  const qty = budget / (entry * (1 + FEE));
  if (!positive(qty)) fail('miktar hesaplanamadı.');
  const initialMargin = qty * entry, entryFee = initialMargin * FEE;
  book(s,symbol,-entryFee);
  s.fees = checked(s.fees + entryFee);
  const id = 'obvx:' + s.mode + ':' + event.at + ':' + symbol + ':2h:' + (++s.sequence);
  s.positions[KEY(symbol)] = {
    id, symbol, frame:'2h', side, signalAt:event.at, entryAt:at, entry, cashAtEntry,
    initialQty:qty, qty, initialMargin, marginRemaining:initialMargin, entryFee, slip,
    fees:entryFee, net:-entryFee, funding:0, fundingEvents:[], fills:[], partial:false,
    status:'open', cashAfter:null
  };
}

function exit(s, p, price, reason, at) {
  const exitPrice = checked(price * (1 - p.side * p.slip));
  const gross = checked(p.qty * p.side * (exitPrice - p.entry));
  const exitFee = checked(p.qty * exitPrice * FEE);
  const fees = checked(p.entryFee + exitFee), net = checked(gross - fees + p.funding);
  const cashAfter = book(s,p.symbol,gross - exitFee);
  s.fees = checked(s.fees + exitFee);
  const fills = [{kind:reason, at, price:exitPrice, qty:p.qty, net, fee:fees, cashAfter}];
  const row = {...p, status:'closed', reason, exitAt:at, exitPrice, gross, fees, net, exitFee,
    qty:0, marginRemaining:0, cashAfter, fills};
  s.ledger = [...s.ledger,row];
  delete s.positions[KEY(p.symbol)];
}

export function apply(s, {symbol, frame, event, quote, funding, historical=false, now, allowEntry=true}) {
  checkState(s);
  if (!Object.hasOwn(s.accounts,symbol) || !s.symbols.includes(symbol) || frame !== '2h' ||
      !timestamp(event?.at) || event.at % STEP !== 0 || !positive(event.price) ||
      ![0,1,-1].includes(event.entry) || typeof allowEntry !== 'boolean' || typeof historical !== 'boolean') {
    fail('geçersiz parite, 2 saatlik kapanış veya sinyal.');
  }
  const mode = historical ? 'historical' : 'paper';
  if (s.mode != null && s.mode !== mode) fail('ileri sanal işlem ve geçmiş test birleştirilemez.');
  if (!historical && (!timestamp(now) || now < event.at || s.policy.slip)) fail('ileri sanal işlem zamanı veya kayması geçersiz.');
  const key = KEY(symbol), prev = s.boundaries[key];
  if (prev != null && event.at <= prev) return s;
  const at = historical ? event.at : now;
  const timely = historical || (now - event.at <= 90000 && (prev == null || event.at - prev === STEP));
  const price = () => historical ? event.price : executable(quote,symbol,event.entry,event.at,now);
  const next = draft(s);
  next.mode = mode;
  if (next.positions[key]) {
    const p = workingPosition(next,key);
    if (at < p.entryAt) fail('kapanış girişten eski.');
    settle(next,p,funding,at);
    if (event.entry === -p.side) exit(next,p,price(),'REVERSE',at);
  }
  if (allowEntry && timely && event.entry && !next.positions[key]) open(next,symbol,event,price(),at);
  next.boundaries[key] = event.at;
  return next;
}

export function closeMarket(s,{quotes, funding, now}) {
  checkState(s);
  if (s.mode !== 'paper' || !timestamp(now)) fail('yalnız ileri sanal oturum marketten kapatılabilir.');
  const next = draft(s);
  for (const key of Object.keys(s.positions)) {
    const p = workingPosition(next,key);
    const px = executable(quotes?.[p.symbol],p.symbol,-p.side,Math.max(p.entryAt,s.boundaries[key]),now);
    settle(next,p,funding?.[p.symbol],now);
    exit(next,p,px,'MANUAL_MARKET',now);
  }
  return next;
}

function remaining(p,price) {
  const px = price * (1 - p.side * p.slip);
  return checked(p.qty * (p.side * (px - p.entry) - FEE * px));
}

// Full estimated net at the supplied liquidation price. Funding and the
// already debited entry commission are in cash and must not be counted twice.
export function openNet(p,price) {
  return p?.status === 'open' && positive(price) ? checked(p.net + remaining(p,price)) : null;
}

export function mark(s,prices={}) {
  checkState(s);
  let unrealized = 0;
  for (const [key,p] of Object.entries(s.positions)) {
    if (!positive(prices?.[key])) return {equity:null, unrealized:null};
    unrealized += remaining(p,prices[key]);
  }
  const equity = checked(s.cash + unrealized);
  s.peak = Math.max(s.peak,equity);
  s.drawdown = Math.max(s.drawdown,(s.peak - equity) / s.peak);
  return {equity,unrealized};
}

export function history(s,prices={}) {
  checkState(s);
  return [...s.ledger,...Object.values(s.positions)].map(p => {
    const open = p.status === 'open', px = prices?.[KEY(p.symbol)];
    const pnl = open ? openNet(p,px) : p.net;
    const estimatedExitFee = open && positive(px) ? p.qty * px * (1 - p.side*p.slip) * FEE : null;
    return {...p, fills:p.fills.map(f => ({...f})), fundingEvents:p.fundingEvents.map(f => ({...f})),
      botTag:'OBV-X', market:MARKET, executionMode:'PAPER_ONLY', quote:'USDT', sym:p.symbol,
      tf:p.frame, side:p.side === 1 ? 'LONG' : 'SHORT', value:p.initialQty * p.entry, pnl,
      realizedPnl:p.net, remainingQty:p.qty, leverage:s.policy.leverage, slippage:p.slip,
      mark:open && positive(px) ? px : null,
      historyUnrealized:open && pnl != null ? pnl - p.net : null,
      estimatedExitFee, t:p.exitAt ?? p.entryAt, exit:p.exitPrice ?? null};
  });
}

// Read-only AVWAP simulation pilot. No order API, account secrets or journal writes.
export const PILOT_INTERVAL=15_000, PILOT_DURATION=48*60*60*1000, PILOT_MAX=8;
const endpoint='https://fapi.binance.com/fapi/v1/ticker/bookTicker';
const price=v=>Number.isFinite(v) && v>0;
const validId=v=>typeof v==='string' && /^[a-z0-9_-]{1,100}$/i.test(v);

export function seedPilotRows(journal) {
  if (!Array.isArray(journal)) return [];
  const ids=new Set(), rows=[];
  for (const row of journal) {
    if (rows.length>=PILOT_MAX) break;
    if (!row || row.source!=='ai_sim' || row.botTag!=='AVWAP-3X' || row.status!=='open' ||
        !validId(row.id) || ids.has(row.id) || !/^[A-Z0-9]{1,16}USDT\.P$/.test(row.sym) ||
        !['LONG','SHORT'].includes(row.side) || !price(row.stop)) continue;
    const short=row.side==='SHORT';
    const two=price(row.tp1) && price(row.tp2) && (short?row.tp2<row.tp1:row.tp2>row.tp1);
    const target=row.avwap3xStrategy && row.avwapTpMode==='tp1_1_pure'?null:two?row.tp2:row.target;
    // Skip overlapping or impossible levels rather than interpreting them as a valid trade.
    if (price(target) && (short?target>=row.stop:target<=row.stop)) continue;
    ids.add(row.id);
    rows.push({id:row.id,sym:row.sym,side:row.side,stop:row.stop,target:price(target)?target:null,
      checkedAt:null,exchangeAt:null,price:null,samples:0,misses:0,first:null});
  }
  return rows;
}

export async function pilotQuotes(fetcher=fetch,clock=Date.now) {
  try {
    const response=await fetcher(endpoint,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(4500),
      headers:{Accept:'application/json'},cf:{cacheEverything:false,cacheTtl:0}});
    if (!response.ok) return {status:response.status,quotes:new Map()};
    const rows=await response.json(), now=clock(), quotes=new Map();
    if (!Array.isArray(rows)) return {status:502,quotes};
    for (const row of rows) {
      const t=Number(row?.time), bid=Number(row?.bidPrice),ask=Number(row?.askPrice),sym=row?.symbol;
      if (typeof sym==='string' && price(bid) && price(ask) && ask>=bid && Number.isSafeInteger(t) &&
          t>=now-5000 && t<=now+1500) quotes.set(sym,{t,bid,ask});
    }
    return {status:200,quotes};
  } catch { return {status:0,quotes:new Map()}; }
}

export function observePilot(current,{status,quotes},at) {
  const rows=current.rows.map(row=>{
    if (row.first) return row;
    const q=quotes.get(row.sym.slice(0,-2));
    if (!q || q.t<at-5000 || q.t>at+1500 || row.exchangeAt!==null && q.t<=row.exchangeAt)
      return {...row,misses:row.misses+1};
    const short=row.side==='SHORT', observed=short?q.ask:q.bid;
    const outcome=(short?observed>=row.stop:observed<=row.stop)?'stop':
      row.target!==null && (short?observed<=row.target:observed>=row.target)?'target':null;
    const quality=row.checkedAt===null?'initial':at-row.checkedAt>PILOT_INTERVAL*2?'gap':'sample';
    return {...row,checkedAt:at,exchangeAt:q.t,price:observed,samples:row.samples+1,
      first:outcome?{outcome,observed,at,exchangeAt:q.t,quality}:null};
  });
  return {...current,rows,lastStatus:status,lastPollAt:at,polls:current.polls+1,
    lastValidAt:rows.some(row=>row.checkedAt===at)?at:current.lastValidAt,
    ...(rows.every(row=>row.first)?{state:'observed',endedAt:at}:{})};
}

export function comparePilot(current,journal) {
  const map=new Map((Array.isArray(journal)?journal:[]).filter(row=>row?.source==='ai_sim').map(row=>[row.id,row]));
  return current.rows.map(row=>{
    const desktop=map.get(row.id);
    return {...row,desktop:!desktop?{state:'missing'}:desktop.status==='open'?{state:'open'}:
      {state:'closed',reason:['stop','target','exit','reverse'].includes(desktop.reason)?desktop.reason:'other',
        at:Number.isSafeInteger(desktop.t)?desktop.t:null,price:price(desktop.exit)?desktop.exit:null}};
  });
}

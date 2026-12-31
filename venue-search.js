// The public catalogue is the source of selectable markets. A symbol string alone
// is not a venue, and a search must never synthesize a market on the user's behalf.
(function (root) {
  'use strict';
  const marks = {
    binance: ['Binance','<path fill="#f0b90b" d="m12 1 7 7-2.7 2.7L12 6.4l-4.3 4.3L5 8zm-9 8.3L5.7 12 3 14.7.3 12zm18 0 2.7 2.7-2.7 2.7-2.7-2.7zM12 9.3l2.7 2.7-2.7 2.7L9.3 12zM7.7 13.3l4.3 4.3 4.3-4.3L19 16l-7 7-7-7z"/>'],
    okx: ['OKX','<rect width="24" height="24" fill="#101010" rx="5"/><path fill="white" d="M3 3h6v6H3zm12 0h6v6h-6zM9 9h6v6H9zM3 15h6v6H3zm12 0h6v6h-6z"/>'],
    kraken: ['Kraken','<rect width="24" height="24" fill="#7132f5" rx="6"/><path fill="white" d="M3 18v-6a9 9 0 1 1 18 0v6a1 1 0 0 1-2 0v-4a1 1 0 0 0-2 0v4a1 1 0 0 1-2 0v-4a1 1 0 0 0-2 0v4a1 1 0 0 1-2 0v-4a1 1 0 0 0-2 0v4a1 1 0 0 1-2 0v-4a1 1 0 0 0-2 0v4a1 1 0 0 1-2 0"/>'],
    coinbase: ['Coinbase','<circle cx="12" cy="12" r="12" fill="#0052ff"/><path d="M19.5 11a7.6 7.6 0 1 0 0 2H16a4.1 4.1 0 1 1 0-2Z" fill="white"/>'],
    gate: ['Gate','<path fill="#2354ed" d="M12 1h11v6h-6v-1a6.5 6.5 0 1 0 1 9h-6v-5h11v2A11 11 0 1 1 12 1"/>'],
    bitget: ['Bitget','<rect width="24" height="24" rx="5" fill="#00e5ed"/><path d="M4 6h10l-2.4-2.5H16l5.5 5.8H7.2L4 6Zm16 12H10l2.4 2.5H8l-5.5-5.8h14.3L20 18ZM6.4 13.6 9.5 10h4.3l-3.1 3.6zm11.2-3.2L14.5 14h-4.3l3.1-3.6z" fill="#101419"/>'],
    bitstamp: ['Bitstamp','<rect width="24" height="24" rx="5" fill="#00a478"/><path d="M6 4h9a4 4 0 0 1 2 7.5 4.5 4.5 0 0 1-2 8.5H6V4zm4 3v3h4a1.5 1.5 0 0 0 0-3zm0 6v4h4a2 2 0 0 0 0-4z" fill-rule="evenodd" fill="white"/>'],
    gemini: ['Gemini','<g fill="none" stroke="#00c9d9" stroke-width="2.1"><path d="M9 8.5A7 7 0 0 1 16 2a6 6 0 0 1 6 6 7 7 0 0 1-7 7H9z"/><path d="M15 15.5A7 7 0 0 1 8 22a6 6 0 0 1-6-6 7 7 0 0 1 7-7h6z"/></g>'],
    aster: ['Aster','<rect width="24" height="24" rx="6" fill="#161414"/><g fill="#f5d3b6"><path d="M3.1 12a9 9 0 0 1 10.3-8.9L4 16zM20.9 12a9 9 0 0 1-10.3 8.9L20 8zM5.4 18l10.5-14 2.9 2L8.2 20Z"/></g>'],
    hyperliquid: ['Hyperliquid','<rect width="24" height="24" rx="5" fill="#052923"/><path fill="#90fce0" d="M2 12c0-4 2-8 5-8 4 0 3 7 6 7 2 0 3-5 5-5 3 0 4 4 4 6s-1 6-4 6c-2 0-3-5-5-5-3 0-2 7-6 7-3 0-5-4-5-8Z"/>'],
    dydx: ['dYdX','<rect width="24" height="24" rx="5" fill="#151429"/><path fill="#fff" d="M3 3h6l12 18h-6z"/><path fill="#8c82ff" d="M15 3h6l-5.5 8-3-4.5zM8.5 13l3 4.5L9 21H3z"/>']
  };
  function icon(id) {
    if (!Object.hasOwn(marks,id)) return '';
    const [name,svg]=marks[id];
    return '<svg width="16" height="16" class="symbol-exchange" data-venue-mark="'+id+'" viewBox="0 0 24 24" role="img" aria-label="'+name+'"><title>'+name+'</title><g stroke="none">'+svg+'</g></svg>';
  }
  const venue = m => m?.venue || (m?.src==='kraken' ? 'kraken' : ['bn','bnf','bnd'].includes(m?.src) ? 'binance' : '');
  const kind = m => m?.kind || (m?.src==='bnf'||m?.src==='bnd' ? 'futures' : 'spot');
  const label = m => (m?.src==='venue'||m?.src==='kraken') && m.base && m.quote
    ? m.base+'/'+m.quote+(kind(m)==='futures'?'.P':'') : m?.s || '';
  const name = id => Object.hasOwn(marks,id) ? marks[id][0] : root.PCVenues?.venues().find(v=>v.id===id)?.name || '';
  const describe = m => label(m)+(venue(m)?' · '+name(venue(m))+' '+(kind(m)==='futures'?'Vadeli':'Spot'):'');
  const normalize = text => String(text||'').toUpperCase().replace(/İ/g,'I').replace(/[-/\s_]/g,'').replace(/^XBT/,'BTC');
  function score(m,q) {
    const base = normalize(m.base), pair = base+normalize(m.quote);
    if (q===pair || q===normalize(m.s)) return 0;
    if (q===base || m.aliases?.some(a=>normalize(a)===q)) return 1;
    if (pair.startsWith(q)) return 2;
    if (pair.includes(q)) return 4;
    if (q.length>=3 && normalize(m.n).includes(q)) return 5;
    return Infinity;
  }
  const quotes = {USDT:0,USDC:1,USD:2};
  const dated = market => /_\d{6}$/.test(market.s);
  function compare(a,b) {
    return a.score-b.score || Number(dated(a.market))-Number(dated(b.market)) || (quotes[a.market.quote]??3)-(quotes[b.market.quote]??3)
      || Number(kind(a.market)==='futures')-Number(kind(b.market)==='futures')
      || venue(a.market).localeCompare(venue(b.market)) || a.market.s.localeCompare(b.market.s);
  }
  async function search(query,{venue:id='',lanes=()=>true,onProgress}={}) {
    const raw = normalize(query), futuresOnly = raw.endsWith('.P');
    const q = futuresOnly ? raw.slice(0,-2) : raw;
    const targets=[];
    if(q && root.PCVenues) for(const source of root.PCVenues.venues()){
      if(id && id!==source.id) continue;
      for (const kind of futuresOnly ? ['futures'] : ['spot','futures']) {
        const lane={...source,kind};
        if(source[kind] && lanes(lane)) targets.push(lane);
      }
    }
    let pending=targets.length, rows=[];
    const matches=new Map(),failed=[];
    if(!pending) onProgress?.([],0,[]);
    await Promise.all(targets.map(async lane=>{
      try {
        const markets=await root.PCVenues.catalog(lane.id,lane.kind);
        for (const market of markets) {
          const rank=score(market,q);
          if(Number.isFinite(rank)) matches.set(market.s,{market,score:rank});
        }
      } catch { failed.push(lane); }
      rows=[...matches.values()].sort(compare).map(it=>it.market);
      onProgress?.(rows,--pending,failed.slice());
    }));
    return rows;
  }
  root.pcVenueIcon=icon;
  root.PCVenueSearch=Object.freeze({venue,kind,label,name,describe,compare,score,normalize,search});
})(typeof window==='undefined' ? globalThis : window);

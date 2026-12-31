// Read-only market data. Each lane must have an exchange catalog and chart API
// usable directly from the site. This is not a list of places that accept orders.
(function(root, make) {
  const api = make(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PCVenues = api;
})(globalThis, function(root) {
  'use strict';
  const definitions = [
    ['binance','Binance',true,true], ['okx','OKX',true,true], ['gate','Gate',true,true],
    ['bitget','Bitget',true,true], ['kraken','Kraken',true,false], ['coinbase','Coinbase',true,false],
    ['bitstamp','Bitstamp',true,true], ['gemini','Gemini',true,true],
    ['hyperliquid','Hyperliquid',true,true], ['aster','Aster',true,true], ['dydx','dYdX',false,true]
  ];
  const list = Object.freeze(definitions.map(([id,name,spot,futures])=>Object.freeze({id,name,spot,futures})));
  const venues = () => list;
  const lane = (id,kind) => (kind==='spot'||kind==='futures') && list.find(v=>v.id===id && v[kind]);
  const origin = {
    okx:'https://www.okx.com/api/v5', gate:'https://api.gateio.ws/api/v4', bitget:'https://api.bitget.com/api/v2',
    kraken:'https://api.kraken.com/0/public', coinbase:'https://api.exchange.coinbase.com',
    gemini:'https://api.gemini.com', bitstamp:'https://www.bitstamp.net/api/v2',
    hyperliquid:'https://api.hyperliquid.xyz/info', dydx:'https://indexer.dydx.trade/v4'
  };
  const aster = f => f ? 'https://fapi.asterdex.com/fapi/v1' : 'https://sapi.asterdex.com/api/v1';
  const minute=60000, hour=60*minute, day=24*hour;
  const invalid=()=>{throw Error('Borsa verisi doğrulanamadı.');};
  const num=x=>typeof x==='number'||typeof x==='string'&&x.trim()!=='' ? Number(x) : NaN;
  const isToken=x=>typeof x==='string' && /^[a-zA-Z0-9]{1,40}$/.test(x);
  const krakenCode=x=>x==='XBT'?'BTC':x;
  const krakenNative=x=>x==='BTC'?'XBT':x;
  // Keep legacy Binance and Kraken paper IDs. All other keys are venue- AND
  // market-specific, deterministic and reversible without waiting for a request.
  // Some Gate and Aster listings have non-ASCII Han tickers; encode keys only.
  function assetKey(name) {
    if (isToken(name)) return name.toUpperCase();
    if (typeof name==='string' && /^[\u3400-\u9FFF]{1,9}$/.test(name))
      return 'QZ00'+[...name].map(c=>c.charCodeAt(0).toString(16).toUpperCase()).join('');
    return null;
  }
  function assetName(key) {
    if (!/^QZ00(?:[0-9A-F]{4})+$/.test(key)) return key;
    const s=String.fromCharCode(...key.slice(4).match(/..../g).map(k=>parseInt(k,16)));
    return assetKey(s)===key?s:key;
  }
  function nativePair(id,f,b,q,tag) {
    switch(id) {
      case 'okx': return b+'-'+q+(f?'-SWAP':'');
      case 'gate': return b+'_'+q;
      case 'bitget': case 'aster': return b+q;
      case 'kraken': return tag || (krakenNative(b)+krakenNative(q));
      case 'coinbase': case 'dydx': return b+'-'+q;
      case 'bitstamp': return (b+q).toLowerCase()+(f?'-perp':'');
      case 'gemini': return (b+q).toLowerCase()+(f?'perp':'');
      case 'hyperliquid': return f ? tag==='K'?'k'+b.slice(1):b : tag==='0'?'PURR/USDC':'@'+tag;
    }
  }
  function market(id,kind,b,q,tag='',digits,extra={}) {
    const venue=lane(id,kind), f=kind==='futures';
    const bk=assetKey(b),qk=assetKey(q);
    if (!venue || id==='binance' || !bk || !qk || qk.length>20 || bk===qk) return null;
    if (id==='hyperliquid') {
      if (f ? q!=='USD'||!!tag&&!(tag==='K'&&bk.startsWith('K')) :
              !/^(?:0|[1-9][0-9]{0,8})$/.test(tag)||tag==='0'&&(bk!=='PURR'||qk!=='USDC')) return null;
    } else if (id==='kraken') {
      if (tag && !/^[A-Z0-9]{2,64}$/.test(tag)) return null;
    } else if (tag) return null;
    if (id==='dydx' && q!=='USD' || f && (id==='bitget'||id==='gate') && q!=='USDT') return null;
    const base=assetName(bk), quote=assetName(qk);
    const paper=id==='kraken' && !tag && qk==='USDT' && /^[A-Z0-9]{2,25}$/.test(bk);
    const s=paper?bk+qk+'-KRAKEN':bk+'-'+qk+'-'+id.toUpperCase()+'-'+(f?'F':'S')+(tag?'-'+tag:'');
    const native=nativePair(id,f,base,quote,tag);
    const d=Number.isInteger(digits)&&digits>=0 ? Math.min(12,digits) : base==='BTC'&&quote.startsWith('USD')?2:8;
    const aliases=[base,base+quote,base+'/'+quote,native];
    if (id==='kraken'&&base==='BTC') aliases.push('XBT','XBT'+quote);
    if (id==='kraken'&&base==='XDG') aliases.push('DOGE','DOGE'+quote);
    return {s,id:s,src:paper?'kraken':'venue',c:'kripto',d,base,quote,venue:id,kind,native,aliases,
      n:base+'/'+quote+' · '+venue.name+' '+(f?'Vadeli':'Spot'),...extra};
  }
  function resolve(key) {
    if(typeof key!=='string'||key.length>144) return null;
    const match=/^([A-Z0-9]{1,40})-([A-Z0-9]{1,20})-([A-Z]{2,14})-([SF])(?:-([A-Z0-9_]{1,64}))?$/.exec(key);
    if(!match) return null;
    const [,b,q,id,s,tag]=match, item=market(id.toLowerCase(),s==='S'?'spot':'futures',b,q,tag);
    return item?.s===key?item:null;
  }
  const requests=new Map(), cooldown=new Map();
  async function read(url,body,signal) {
    const host=new URL(url).hostname;
    if ((cooldown.get(host)||0)>Date.now()) throw Error('Borsanın istek sınırı için bekleniyor.');
    const ac=new AbortController(), abort=()=>ac.abort();
    if (signal?.aborted) abort();
    signal?.addEventListener('abort',abort,{once:true});
    const timer=setTimeout(abort,15000);
    try {
      const r=await root.fetch(url,{signal:ac.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
        ...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
      if (!r.ok) {
        if ([429,418].includes(r.status)) {
          const retry=r.headers?.get('Retry-After');
          const next=retry&&isNaN(+retry)?Date.parse(retry):Date.now()+(Number(retry)||60)*1000;
          cooldown.set(host,Math.max(Date.now()+30000,next||0));
        }
        throw Error('Borsa HTTP '+r.status);
      }
      return await r.json();
    } finally {
      clearTimeout(timer); signal?.removeEventListener('abort',abort);
    }
  }
  // No failed-promise poisoning; callers on the same page share active downloads.
  function cached(key,ttl,load) {
    const hit=requests.get(key);
    if(hit && hit.expires>Date.now()) return hit.promise;
    const state={expires:Infinity};
    state.promise=Promise.resolve().then(load).then(v=>{state.expires=Date.now()+ttl;return v;},
      error=>{requests.delete(key);throw error;});
    requests.set(key,state);
    return state.promise;
  }
  const shared=url=>cached(url,5*minute,()=>read(url));
  const data=(j,code)=>j?.code===code&&Array.isArray(j.data)?j.data:invalid();
  function precision(tick) {
    return typeof tick==='string'&&/^\d+(?:\.\d+)?$/.test(tick)?(tick.split('.')[1]||'').replace(/0+$/,'').length:undefined;
  }
  async function binanceCatalog(f) {
    if(typeof root.loadBinanceVenue!=='function') throw Error('Binance kataloğu hazır değil.');
    const groups=await Promise.allSettled((f?['bnf','bnd']:['bn']).map(async src=>{
      const rows=await root.loadBinanceVenue(src);
      return (rows||[]).filter(r=>r.src===src).map(r=>({...r,venue:'binance',kind:f?'futures':'spot',native:r.id}));
    }));
    return groups.flatMap(r=>r.value||[]);
  }
  function geminiParts(code,symbols) {
    // Gemini publishes concatenated symbols. Distinguish PAXG/USD and USDG/USD
    // from GUSD-quoted assets using companion listings, never strip a USD suffix blindly.
    const raw=code.toUpperCase().replace(/PERP$/,'');
    let q=['RLUSD','GUSD','USDC','USDT','USD','EUR','GBP','SGD','BTC','ETH','SOL','FIL'].find(x=>raw.endsWith(x));
    if (!q) return [];
    if (q==='GUSD' && symbols.has(raw.slice(0,-3)+'USDC') && !symbols.has(raw.slice(0,-4)+'USDC')) q='USD';
    return [raw.slice(0,-q.length),q];
  }
  async function download(id,kind) {
    const f=kind==='futures', host=origin[id], out=[];
    function add(base,quote,native,d,tag,extra) {
      const m=market(id,kind,base,quote,tag,d,extra);
      if(m && m.native===native) out.push(m);
    }
    switch(id) {
      case 'binance': return binanceCatalog(f);
      case 'okx': {
        const type=f?'SWAP':'SPOT';
        for (const row of data(await read(host+'/public/instruments?instType='+type),'0')) {
          if(row.state!=='live'||row.instType!==type) continue;
          const [b,q]=f?row.instId.split('-'):[row.baseCcy,row.quoteCcy];
          add(b,q,row.instId,precision(row.tickSz));
        }
        break;
      }
      case 'gate': {
        const rows=await read(host+(f?'/futures/usdt/contracts':'/spot/currency_pairs'));
        for(const r of rows) {
          if (f) {
            if(r.in_delisting||r.status!=='trading'||!(num(r.quanto_multiplier)>0)) continue;
            const [b,q]=r.name.split('_');
            add(b,q,r.name,precision(r.order_price_round),'',{multiplier:num(r.quanto_multiplier)});
          } else if(r.trade_status==='tradable') add(r.base,r.quote,r.id,num(r.precision));
        }
        break;
      }
      case 'bitget': {
        const rows=data(await read(host+(f?'/mix/market/contracts?productType=USDT-FUTURES':'/spot/public/symbols')),'00000');
        for (const r of rows) {
          if(f ? r.symbolStatus!=='normal'||r.symbolType!=='perpetual' : r.status!=='online')continue;
          add(r.baseCoin,r.quoteCoin,r.symbol,num(f?r.pricePlace:r.pricePrecision));
        }
        break;
      }
      case 'kraken': {
        const r=await read(host+'/AssetPairs');
        if(!Array.isArray(r?.error)||r.error.length||!r.result)invalid();
        for(const [native,item] of Object.entries(r.result)) {
          if(item.status!=='online'||typeof item.wsname!=='string') continue;
          const [b,q]=item.wsname.split('/');
          if(item.altname!==b+q) continue;
          add(krakenCode(b),krakenCode(q),native,num(item.pair_decimals),native===item.altname?'':native);
        }
        break;
      }
      case 'coinbase':
        for (const r of await read(host+'/products'))
          if(r.status==='online'&&!r.trading_disabled&&!r.cancel_only) add(r.base_currency,r.quote_currency,r.id,precision(r.quote_increment));
        break;
      case 'bitstamp':
        for(const r of await shared(host+'/markets/'))
          if(r.trading==='Enabled'&&r.matching!=='Disabled'&&r.market_type===(f?'PERPETUAL':'SPOT'))
            add(r.base_currency,r.counter_currency,r.market_symbol,num(r.counter_decimals));
        break;
      case 'gemini': {
        const rows=await shared(host+'/v1/symbols');
        const all=new Set(rows.map(x=>x.toUpperCase()));
        for(const code of rows) if(code.endsWith('perp')===f) {
          const [b,q]=geminiParts(code,all);add(b,q,code);
        }
        break;
      }
      case 'hyperliquid': {
        const j=await read(host,{type:f?'meta':'spotMeta'});
        if (f) {
          for(const coin of j.universe) if(!coin.isDelisted&&isToken(coin.name))
            add(coin.name,'USD',coin.name,undefined,coin.name.startsWith('k')?'K':'');
        } else {
          const tokens=new Map(j.tokens.map(t=>[t.index,t.name]));
          for(const pair of j.universe) if(Array.isArray(pair.tokens)&&pair.tokens.length===2 && Number.isInteger(pair.index))
            add(tokens.get(pair.tokens[0]),tokens.get(pair.tokens[1]),pair.name,undefined,String(pair.index));
        }
        break;
      }
      case 'aster':
        for(const r of (await read(aster(f)+'/exchangeInfo')).symbols)
          if (r.status==='TRADING' && (!f||r.contractType==='PERPETUAL') && r.baseAsset!=='TEST')
            add(r.baseAsset,r.quoteAsset,r.symbol,num(r.pricePrecision));
        break;
      case 'dydx':
        for(const r of Object.values((await read(host+'/perpetualMarkets')).markets))
          if(r.status==='ACTIVE'&&r.ticker.endsWith('-USD'))add(r.ticker.slice(0,-4),'USD',r.ticker,precision(r.tickSize));
        break;
    }
    return out;
  }
  async function catalog(id,kind) {
    if (!lane(id,kind)) throw Error('Bu borsa ve piyasa türü desteklenmiyor.');
    return cached(id+'/'+kind,5*minute,async()=>{
      const rows=await download(id,kind);
      const unique=new Map();
      for (const row of rows) unique.set(row.s,unique.has(row.s)?null:row);
      const result=[...unique.values()].filter(Boolean);
      if (!result.length) throw Error('Borsada doğrulanmış parite bulunamadı.');
      return Object.freeze(result.map(row=>Object.freeze(row)));
    });
  }
  async function verified(symbol) {
    const key=resolve(symbol?.s);
    if(!key||symbol.src!=='venue'||symbol.id!==key.id||symbol.venue!==key.venue||symbol.kind!==key.kind||symbol.native!==key.native)invalid();
    const item=(await catalog(key.venue,key.kind)).find(m=>m.s===key.s);
    if(!item||item.native!==key.native)throw Error('Bu parite artık borsa listesinde yok.');
    return item;
  }
  // Only UTC-aligned intervals. If a requested timeframe is not exchange-native
  // aggregate complete smaller candles from the very same market. Never invent
  // prices, fill gaps or treat a partial candle as closed.
  const frames={
    '1m':minute,'5m':5*minute,'15m':15*minute,'30m':30*minute,
    '1h':hour,'2h':2*hour,'4h':4*hour,'6h':6*hour,'12h':12*hour,
    '1d':day,'1w':7*day,'1M':30*day
  };
  const nativeFrames={
    okx:['1m','5m','15m','30m','1H','2H','4H','6Hutc','12Hutc','1Dutc'],
    gate:['1m','5m','15m','30m','1h',null,'4h',null,null,'1d'],
    bitget:['1min','5min','15min','30min','1h',null,'4h','6Hutc','12Hutc','1Dutc'],
    bitgetF:['1m','5m','15m','30m','1H',null,'4H','6Hutc','12Hutc','1Dutc'],
    kraken:[1,5,15,30,60,null,240,null,null,1440],
    coinbase:[60,300,900,null,3600,null,null,21600,null,86400],
    gemini:['1m','5m','15m','30m','1hr',null,null,'6hr',null,'1day'],
    bitstamp:[60,300,900,1800,3600,7200,14400,21600,43200,86400],
    hyperliquid:['1m','5m','15m','30m','1h','2h','4h',null,'12h','1d'],
    aster:['1m','5m','15m','30m','1h','2h','4h','6h','12h','1d'],
    dydx:['1MIN','5MINS','15MINS','30MINS','1HOUR',null,'4HOURS',null,null,'1DAY']
  };
  const caps={okx:300,gate:1000,bitget:1000,kraken:720,coinbase:300,gemini:1440,bitstamp:1000,hyperliquid:1000,aster:1000,dydx:100};
  const toBar=(t,o,h,l,c,v,closed)=>({t:num(t),o:num(o),h:num(h),l:num(l),c:num(c),v:num(v),closed});
  function singleKraken(json,key) {
    const result=json?.result;
    if(!Array.isArray(json?.error)||json.error.length||!result||!Object.hasOwn(result,key)||Object.keys(result).filter(x=>x!=='last').length!==1) invalid();
    return result[key];
  }
  async function candles(m,unit,interval,limit,before,signal) {
    const {venue:id,native,kind}=m, host=origin[id], f=kind==='futures';
    const end=before===null ? Date.now() : before-1, until=Math.floor(end/1000);
    const query=(url,params)=>read(url+'?'+new URLSearchParams(params),null,signal);
    const path=encodeURIComponent(native);
    switch(id) {
      case 'okx': {
        const hist=before!==null;
        const json=await query(host+'/market/'+(hist?'history-candles':'candles'),
          {instId:native,bar:interval,limit:hist?Math.min(100,limit):limit,...(hist?{after:before}:{})});
        return data(json,'0').map(r=>toBar(...r.slice(0,5),r[f?6:5],r[8]==='1'));
      }
      case 'gate': {
        const range=before===null?{limit}:{from:Math.floor((end-(limit-1)*unit)/1000),to:until};
        const rows=await query(host+(f?'/futures/usdt':'/spot')+'/candlesticks',
          {[f?'contract':'currency_pair']:native,interval,...range});
        // Derivatives report contract counts, not units of the underlying.
        return rows.map(r=>f ? toBar(num(r.t)*1000,r.o,r.h,r.l,r.c,num(r.v)*m.multiplier)
          : toBar(num(r[0])*1000,r[5],r[3],r[4],r[2],r[6],r[7]==='true'||r[7]===true));
      }
      case 'bitget': {
        const json=await query(host+(f?'/mix':'/spot')+'/market/candles',
          {symbol:native,granularity:interval,...(f?{productType:'USDT-FUTURES'}:{}),limit,...(before===null?{}:{endTime:end})});
        return data(json,'00000').map(r=>toBar(...r.slice(0,6)));
      }
      case 'kraken': {
        if (before!==null) return []; // Kraken's bounded 720-bar window ignores older since values.
        const json=await query(host+'/OHLC',{pair:native,interval});
        return singleKraken(json,native).map(r=>toBar(num(r[0])*1000,r[1],r[2],r[3],r[4],r[6]));
      }
      case 'coinbase': {
        const dates=before===null?{}:{start:new Date(end-(limit-1)*unit).toISOString(),end:new Date(end).toISOString()};
        const rows=await query(host+'/products/'+path+'/candles',{granularity:interval,...dates});
        return rows.map(r=>toBar(num(r[0])*1000,r[3],r[2],r[1],r[4],r[5]));
      }
      case 'bitstamp': {
        const json=await query(host+'/ohlc/'+path+'/',{step:interval,limit,...(before===null?{}:{end:until})});
        const name=json?.data?.market||json?.data?.pair;
        if (name!==m.base+'/'+m.quote+(f?'-PERP':''))invalid();
        return json.data.ohlc.map(r=>toBar(num(r.timestamp)*1000,r.open,r.high,r.low,r.close,r.volume));
      }
      case 'gemini': {
        if (before!==null) return []; // No end-time parameter.
        const rows=await read(host+'/v2/candles/'+path+'/'+interval,null,signal);
        return rows.map(r=>toBar(...r.slice(0,6)));
      }
      case 'hyperliquid': {
        const rows=await read(host,{type:'candleSnapshot',req:{coin:native,interval,startTime:end-limit*unit,endTime:end}},signal);
        return rows.map(r=>{
          if (r.s!==native||r.i!==interval) invalid();
          return toBar(r.t,r.o,r.h,r.l,r.c,r.v);
        });
      }
      case 'aster': {
        const rows=await query(aster(f)+'/klines',{symbol:native,interval,limit,...(before===null?{}:{endTime:end})});
        return rows.map(r=>toBar(...r.slice(0,6)));
      }
      case 'dydx': {
        const json=await query(host+'/candles/perpetualMarkets/'+path,
          {resolution:interval,limit,...(before===null?{}:{toISO:new Date(end).toISOString()})});
        return json.candles.map(r=>{
          if (r.ticker!==native||r.resolution!==interval) invalid();
          return toBar(Date.parse(r.startedAt),r.open,r.high,r.low,r.close,r.baseTokenVolume);
        });
      }
      default: invalid();
    }
  }
  function period(t,bi,ms) {
    if (bi==='1M') {
      const d=new Date(t),year=d.getUTCFullYear(),month=d.getUTCMonth();
      return [Date.UTC(year,month,1),Date.UTC(year,month+1,1)];
    }
    const shift=bi==='1w'?3*day:0;
    const start=Math.floor((t+shift)/ms)*ms-shift;
    return [start,start+ms];
  }
  function normalize(rows,unit,bi,ms,before,limit) {
    const now=Date.now(), unique=new Map(),bars=[];
    for(const r of rows) {
      const {t,o,h,l,c,v}=r;
      if (!Number.isSafeInteger(t)||t<=0||t%unit!==0||t>now+minute||
          ![o,h,l,c,v].every(Number.isFinite)||v<0||l<=0||l>Math.min(o,c)||h<Math.max(o,c)) invalid();
      if (before!==null && t>=before) continue;
      if (unique.has(t)) invalid();
      unique.set(t,r);
    }
    let bar=null,next=null,valid=true;
    const sorted=[...unique.values()].sort((a,b)=>a.t-b.t);
    for (const r of sorted) {
      const [start,end]=period(r.t,bi,ms);
      if (r.t===start) {
        bar={t:start,o:r.o,h:r.h,l:r.l,c:r.c,v:r.v,closeTime:end,confirmed:false};
        valid=true;
      } else if (bar && bar.t===start && next===r.t) {
        bar.h=Math.max(bar.h,r.h); bar.l=Math.min(bar.l,r.l); bar.c=r.c; bar.v+=r.v;
      } else bar=null;
      next=r.t+unit;
      valid=valid&&r.closed!==false;
      if (!bar) continue;
      if (next===end) {
        bar.confirmed=valid&&end<=now;
        bars.push(bar);
      } else if (before===null && r===sorted.at(-1) && next>now && start<=now) {
        bars.push(bar);
      }
    }
    if (!bars.length&&before===null) throw Error('Bu parite ve zaman diliminde mum bulunamadı.');
    return bars.slice(-limit);
  }
  async function series(symbol,timeframe,limit=500,{before=null,signal}={}) {
    if (before!==null&&(!Number.isSafeInteger(before)||before<=0)) invalid();
    const {bi,ms}=timeframe||{};
    const unitList=nativeFrames[symbol?.venue==='bitget' && symbol.kind==='futures'?'bitgetF':symbol?.venue];
    if (!Object.hasOwn(frames,bi)||frames[bi]!==ms||!Array.isArray(unitList)) {
      throw Object.assign(Error('Bu borsa zaman dilimini desteklemiyor.'),{code:'venue_interval'});
    }
    const m=await verified(symbol);
    const n=Math.max(1,Math.min(2000,Math.floor(num(limit))||500));
    const options=Object.values(frames);
    const i=unitList.findLastIndex((u,i)=>u && ms%options[i]===0);
    const unit=options[i], interval=unitList[i];
    const count=Math.min(caps[m.venue],Math.ceil((n+(unit===ms?0:1))*(bi==='1M'?31*day:ms)/unit));
    const rows=await candles(m,unit,interval,count,before,signal);
    return {bars:normalize(rows,unit,bi,ms,before,n),
      provenance:{symbol:m.native,interval:bi,evidence:'declared',venue:m.venue,kind:m.kind}};
  }
  // Optional single-market ticker. ts is the exchange's own timestamp where
  // available, not the local request time. Hyperliquid supplies a midpoint.
  async function quote(symbol,{signal}={}) {
    const kraken=symbol?.src==='kraken' && /^[A-Z0-9]{2,25}USDT-KRAKEN$/.test(symbol?.s) && symbol.id===symbol.s;
    const m=kraken ? (await catalog('kraken','spot')).find(x=>x.s===symbol.s) : await verified(symbol);
    if (!m) invalid();
    const {venue:id,native,kind}=m,host=origin[id],f=kind==='futures',path=encodeURIComponent(native);
    const get=(suffix)=>read(host+suffix,null,signal);
    let price,ts=null;
    switch(id) {
      case 'okx': {
        const [r]=data(await get('/market/ticker?instId='+path),'0');
        if (r?.instId!==native || r.instType!==(f?'SWAP':'SPOT')) invalid();
        price=r.last;ts=num(r.ts);break;
      }
      case 'gate': {
        const [r]=await get((f?'/futures/usdt/tickers?contract=':'/spot/tickers?currency_pair=')+path);
        if(r?.[f?'contract':'currency_pair']!==native)invalid();
        price=r.last;break;
      }
      case 'bitget': {
        const [r]=data(await get((f?'/mix/market/ticker?productType=USDT-FUTURES&symbol=':'/spot/market/tickers?symbol=')+path),'00000');
        if(r?.symbol!==native)invalid();
        price=r.lastPr;ts=num(r.ts);break;
      }
      case 'kraken': price=singleKraken(await get('/Ticker?pair='+path),native).c[0];break;
      case 'coinbase': {
        const r=await get('/products/'+path+'/ticker');
        price=r.price;ts=Date.parse(r.time);break;
      }
      case 'bitstamp': {
        const r=await get('/ticker/'+path+'/');
        if(r.market_type && r.market_type!==(f?'PERPETUAL':'SPOT'))invalid();
        price=r.last;ts=num(r.timestamp)*1000;break;
      }
      case 'gemini': price=(await get('/v1/pubticker/'+path)).last;break;
      case 'hyperliquid': {
        const mids=await cached('allMids',4000,()=>read(host,{type:'allMids'}));
        if (!Object.hasOwn(mids,native)) invalid();
        price=mids[native];break;
      }
      case 'aster': {
        const r=await read(aster(f)+'/ticker/price?symbol='+path,null,signal);
        if(r.symbol!==native)invalid();
        price=r.price;ts=num(r.time);break;
      }
      case 'dydx': {
        const [r]=(await get('/trades/perpetualMarket/'+path+'?limit=1')).trades;
        price=r?.price;ts=Date.parse(r?.createdAt);break;
      }
    }
    if (signal?.aborted) throw signal.reason || Error('İstek iptal edildi.');
    price=num(price);
    if (!Number.isFinite(price)||price<=0)invalid();
    return {price,ts:Number.isSafeInteger(ts)&&ts>0?ts:null,receivedAt:Date.now(),type:id==='hyperliquid'?'mid':'last'};
  }
  return Object.freeze({venues,catalog,resolve,series,quote});
});

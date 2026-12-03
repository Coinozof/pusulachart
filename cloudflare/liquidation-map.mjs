const maxAge=30*60000, refresh=10*60000;

function mapForBrowser(data,coin) {
  if (data?.market!==coin+'-PERP' || !Array.isArray(data.levels) || data.levels.length>1200) return null;
  const time=Date.parse(data.snapshot?.time || data.as_of);
  if (!Number.isFinite(time) || Date.now()-time>maxAge || !Number.isFinite(data.range_pct) || data.range_pct<=10) return null;
  return {market:data.market,range_pct:data.range_pct,stale:data.stale===true,
    snapshot:{time:data.snapshot?.time || data.as_of,height:data.snapshot?.height},
    levels:data.levels.map(level=>({
      price_lo:level.price_lo, price_hi:level.price_hi,
      long_usd:level.long_usd, long_positions:level.long_positions,
      short_usd:level.short_usd, short_positions:level.short_positions
    }))};
}

export class LiquidationMaps {
  constructor(storage,env) {
    this.storage=storage;
    this.env=env;
    this.inflight=new Map();
  }

  async get(coin) {
    // Limit the fixed public market set so requests cannot consume the account's daily quota.
    if (!this.env.IRONFLOW_API_KEY || !['BTC','ETH','SOL','HYPE'].includes(coin)) {
      return Response.json({error:'Anahtarlı harita etkin değil.'},{status:503});
    }
    let task=this.inflight.get(coin);
    if (!task) {
      task=this.load(coin).finally(()=>this.inflight.delete(coin));
      this.inflight.set(coin,task);
    }
    const data=await task;
    return data ? Response.json(data) : Response.json({error:'Tasfiye haritası alınamadı.'},{status:502});
  }

  async load(coin) {
    const key='liquidation-map:'+coin, now=Date.now();
    const cached=await this.storage.get(key);
    if (cached?.next>now) return cached.data ? mapForBrowser(cached.data,coin) : null;
    try {
      const url=new URL('https://api.ironflow.sh/v1/liquidations/map');
      url.search=new URLSearchParams({market:coin+'-PERP',range_pct:'30',side:'both'});
      const response=await fetch(url,{headers:{Authorization:'Bearer '+this.env.IRONFLOW_API_KEY},
        redirect:'manual',signal:AbortSignal.timeout(4500)});
      if (!response.ok) throw new Error('Ironflow HTTP '+response.status);
      const data=mapForBrowser(await response.json(),coin);
      if (!data) throw new Error('Geçersiz veya eski harita');
      await this.storage.put(key,{data,next:now+refresh});
      return data;
    } catch (_) {
      const retained=cached?.data ? mapForBrowser(cached.data,coin) : null;
      const data=retained ? {...retained,stale:true} : null;
      await this.storage.put(key,{data,next:now+refresh});
      return data;
    }
  }
}

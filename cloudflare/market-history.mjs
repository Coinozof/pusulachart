// Exact-calendar historical prices. Dedicated read-only route; does not change
// existing quotes, alarms, webhooks or market-liquidation requests.
const symbolPattern=/^[\^A-Za-z0-9.=\-]{1,24}$/;
const calendarIntervals=new Set(['1d','1wk','1mo']);
const cadence={'1d':[20,28],'1wk':[120,216],'1mo':[552,864]};
const DAY=86400000;
export async function historicalMarketResponse(request,yahooFetch,send){
  const url=new URL(request.url);
  if(url.pathname!=='/chart-history')return null;
  if(request.method!=='GET')return send({error:'Geçersiz yöntem'},405);
  const symbol=url.searchParams.get('symbol')||'', interval=url.searchParams.get('interval')||'1mo';
  const before=Number(url.searchParams.get('before')||0), now=Date.now();
  if(!symbolPattern.test(symbol)||!calendarIntervals.has(interval)||!Number.isFinite(before)||before<0||before>now+DAY)
    return send({error:'Geçersiz parametre'},400);
  const end=before||Math.ceil((now+1000)/60000)*60000;
  // Keep daily and weekly pages bounded. Monthly queries request the actual
  // provider history using explicit periods, not Yahoo's downsampled range=max.
  const start=interval==='1mo'?0:Math.max(0,end-DAY*(interval==='1d'?5*366:20*366));
  const path='/v8/finance/chart/'+encodeURIComponent(symbol)+'?'+new URLSearchParams({
    interval,period1:String(Math.floor(start/1000)),period2:String(Math.ceil(end/1000)),includePrePost:'false'
  });
  const result=await yahooFetch(path,60), data=result?.chart?.result?.[0], meta=data?.meta;
  if(!data||meta?.symbol?.toUpperCase()!==symbol.toUpperCase()||meta?.dataGranularity!==interval)
    return send({error:'Kaynak istenen parite ve mum aralığını doğrulamadı'},502);
  const q=data.indicators?.quote?.[0]||{}, rows=new Map();
  for(let i=0;i<(data.timestamp||[]).length;i++){
    const t=Number(data.timestamp[i])*1000, o=q.open?.[i], h=q.high?.[i], l=q.low?.[i], c=q.close?.[i], v=q.volume?.[i];
    if(!Number.isFinite(t)||t>=end||![o,h,l,c].every(value=>typeof value==='number'&&Number.isFinite(value))||h<Math.max(o,c)||l>Math.min(o,c)||h<l)continue;
    rows.set(t,[t,o,h,l,c,Number.isFinite(v)&&v>=0?v:null]);
  }
  let bars=[...rows.values()].sort((a,b)=>a[0]-b[0]);
  // Yahoo can append the current quote timestamp as one extra bar in a
  // calendar period. Keep the actual period OHLC, not a second quote row.
  if(interval!=='1d'&&bars.length>1){
    const tail=bars.at(-1), prev=bars.at(-2), quote=Number(meta.regularMarketTime)*1000;
    const zone=meta.exchangeTimezoneName||'UTC';
    const parts=t=>{const f=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(t);
      const d=Object.fromEntries(f.map(x=>[x.type,x.value]));return Date.UTC(+d.year,+d.month-1,+d.day);};
    const key=t=>{const d=new Date(parts(t));return interval==='1mo'?d.getUTCFullYear()*12+d.getUTCMonth():Math.floor((parts(t)+3*DAY)/(7*DAY));};
    if(Math.abs(tail[0]-quote)<1000&&key(tail[0])===key(prev[0]))bars.pop();
  }
  bars=bars.slice(-1000);
  // Even correct metadata must not disguise a downsampled response.
  if(bars.length>=4){
    const gaps=bars.slice(1).map((row,i)=>(row[0]-bars[i][0])/3600000);
    const [lo,hi]=cadence[interval], good=gaps.filter(gap=>gap>=lo&&gap<=hi).length;
    if(good<gaps.length/2)return send({error:'Kaynak mum sıklığı uyuşmuyor'},502);
  }
  return send({symbol,interval,bars,price:Number(meta.regularMarketPrice)||bars.at(-1)?.[4]||null,
    prevClose:Number(meta.previousClose)||null,time:Number(meta.regularMarketTime)*1000||0});
}

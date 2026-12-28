// Public data adapters; no authenticated trading endpoints.
// Return absent inputs rather than silently use OHLC proxies.
export function decodeKlines(rows,step){if(!Array.isArray(rows))throw Error('Mum verisi yok');return rows.map(r=>{const t=+r[0];if(!Number.isSafeInteger(t)||+r[6]!==t+step-1)throw Error('Kapanmış mum verisi geçersiz');const q={openTime:t,closeTime:t+step,open:+r[1],high:+r[2],low:+r[3],close:+r[4],volume:+r[5],quoteVolume:r[7]==null?undefined:+r[7],takerBuy:r[9]==null?undefined:+r[9]};if(![q.open,q.high,q.low,q.close,q.volume].every(Number.isFinite)||q.low<=0||q.volume<0||q.low>Math.min(q.open,q.close)||q.high<Math.max(q.open,q.close))throw Error('Geçersiz OHLC');return q;});}
const frameMs=tf=>tf==='1d'?86400000:tf.endsWith('h')?+tf.slice(0,-1)*3600000:+tf.slice(0,-1)*60000;
const settle=async fn=>{try{return await fn();}catch{return null;}};
export async function spotTape(request,symbol,tf,from,to,signal){
 const step=frameMs(tf),out=[];for(let t=from;t<to;){if(signal?.aborted)throw Error('İptal');const a=decodeKlines(await request('/klines',{symbol,interval:tf,startTime:t,endTime:to-1,limit:1000},signal),step).filter(r=>r.openTime>=t&&r.closeTime<=to);if(!a.length||a[0].openTime!==t||a.some((r,i)=>i&&a[i-1].closeTime!==r.openTime))throw Error('Spot mumları eksik');out.push(...a);t=a.at(-1).closeTime;}return out;
}
export async function readOI(request,symbol,tf,from,to,signal){
 const step=frameMs(tf);
 // Binance historical OI feed supports 5m/15m/30m/1h/2h/4h/6h/12h/1d; use 5m–4h depending on candle.
 const p=step>=86400000?'4h':step>=14400000?'1h':'5m',w=frameMs(p),out=[];let cursor=from;
 while(cursor<=to){if(signal?.aborted)throw Error('İptal');const end=Math.min(to,cursor+499*w),a=await request('/openInterestHist',{symbol,period:p,startTime:cursor,endTime:end,limit:500},signal);if(!Array.isArray(a)||!a.length)throw Error('OI geçmişi yok');for(const r of a){const at=+r.timestamp,contracts=+r.sumOpenInterest;if(Number.isSafeInteger(at)&&at>=cursor&&at<=to&&contracts>0)out.push({at,contracts});}cursor=end+1;}
 return [...new Map(out.map(x=>[x.at,x])).values()].sort((a,b)=>a.at-b.at);
}
// Exact aggregate-trade tape: bounded, strictly contiguous IDs, request a record
// crossing end to verify completeness. Busy periods can exceed the cap -> unavailable.
export async function tradeTape(request,symbol,from,to,signal,maxPages=8){
 const rows=[];let first=true,last=null;
 for(let page=0;page<maxPages;page++){
  if(signal?.aborted)throw Error('İptal');
  const q=first?{symbol,startTime:from,endTime:Math.min(to+60000,from+3599999),limit:1000}:{symbol,fromId:last+1,limit:1000};
  const a=await request('/aggTrades',q,signal);if(!Array.isArray(a)||!a.length)return null;let crossed=false;
  for(const t of a){const id=+t.a,at=+t.T,price=+t.p,qty=+t.q;if(!Number.isSafeInteger(id)||!Number.isSafeInteger(at)||!(price>0&&qty>0)||typeof t.m!=='boolean'||last!==null&&id!==last+1)return null;last=id;if(at<from)continue;if(at>=to){crossed=true;break;}rows.push({id,at,price,qty,buyerMaker:t.m});}
  if(crossed)return {complete:true,from,to,rows};
  first=false;
 }
 return null;
}
export async function readDonContext({request,spotRequest,symbol,tf,from,to,signal,funding=[],withTrades=false,depth=null}){
 const step=frameMs(tf),day=86400000;
 const [spot,oi,trades]=await Promise.all([spotRequest?settle(()=>spotTape(spotRequest,symbol,tf,from,to,signal)):null,settle(()=>readOI(request,symbol,tf,Math.max(from,to-29*day),to,signal)),withTrades?settle(()=>tradeTape(request,symbol,Math.min(to-step,Math.floor((to-step)/day)*day-day),to,signal)):null]);
 return {spot:spot?new Map(spot.map(b=>[b.openTime,b])):null,oi,trades,depth,funding:funding.map(r=>({at:+r.fundingTime,rate:+r.fundingRate})).filter(x=>Number.isFinite(x.at)&&Number.isFinite(x.rate))};
}

/* Historical only. Binance fundingRate carries settlement rates; older rows omit markPrice.
 * Authentic mark-price kline OPEN at the settlement minute/boundary is a disclosed proxy,
 * never replaced with spot/contract close or zero. Paper forward execution is unchanged. */
const H=3600000,M=60000;
const num=x=>x==null||typeof x==='string'&&!x.trim()?NaN:Number(x);
const validPrice=x=>Number.isFinite(num(x))&&num(x)>0;
const floor=(t,step)=>Math.floor(t/step)*step;
const err=(symbol,t,msg)=>Error(symbol+' '+msg+(Number.isSafeInteger(t)?' · '+new Date(t).toISOString():''));
export async function historicalFunding(request,symbol,from,to,signal,onProgress=()=>{}){
 if(typeof request!=='function'||!Number.isSafeInteger(from)||!Number.isSafeInteger(to)||to<=from)throw Error('Geçmiş fonlama aralığı geçersiz.');
 const rows=[];let cursor=from,previous=-1;
 while(cursor<to){
  signal?.throwIfAborted();const page=await request('/fundingRate',{symbol,startTime:cursor,endTime:to-1,limit:1000},signal);
  if(!Array.isArray(page))throw err(symbol,cursor,'fonlama verisi alınamadı');
  for(const raw of page){
   const t=num(raw?.fundingTime),rate=num(raw?.fundingRate);
   if(raw?.symbol!==symbol||!Number.isSafeInteger(t)||t<cursor||t>=to||t<=previous||!Number.isFinite(rate))throw err(symbol,t,'doğrulanmamış fonlama kaydı');
   previous=t;rows.push({...raw,fundingTime:t,fundingRate:rate});
  }
  if(page.length<1000)break;
  if(previous<cursor)throw err(symbol,cursor,'fonlama sayfası ilerlemedi');
  cursor=previous+1;onProgress(.5*(cursor-from)/(to-from),'Fonlama oranları okunuyor');
 }
 const missing=rows.filter(r=>!validPrice(r.markPrice));onProgress(.5,'Fonlama oranları alındı');
 if(!missing.length){onProgress(1,'Fonlama doğrulandı');return {rows,proxyCount:0};}
 // Real funding timestamps are often offset a few milliseconds from the scheduled minute.
 // Select the widest Binance mark kline grid whose opening matches every missing minute.
 const steps=[[8*H,'8h'],[4*H,'4h'],[H,'1h'],[M,'1m']];
 const [step,interval]=steps.find(([step])=>missing.every(r=>floor(r.fundingTime,M)%step===0));
 const wanted=[...new Set(missing.map(r=>floor(r.fundingTime,step)))].sort((a,b)=>a-b),marks=new Map();
 for(let i=0;i<wanted.length;){
  signal?.throwIfAborted();const start=wanted[i];let j=i+1;
  // Bounded windows; sparse missing rows do not cause a huge unnecessary scan.
  while(j<wanted.length&&wanted[j]-start<500*step&&wanted[j]-wanted[j-1]<=24*step)j++;
  const end=wanted[j-1]+step;const page=await request('/markPriceKlines',{symbol,interval,startTime:start,endTime:end-1,limit:Math.ceil((end-start)/step)},signal);
  if(!Array.isArray(page))throw err(symbol,start,'geçmiş mark fiyatı alınamadı');
  const keys=new Set(wanted.slice(i,j));
  for(const r of page){const t=num(r?.[0]);if(!keys.has(t))continue;
   if(!validPrice(r?.[1])||num(r?.[6])!==t+step-1||marks.has(t))throw err(symbol,t,'mark fiyatı doğrulanamadı');
   marks.set(t,num(r[1]));
  }
  for(const t of keys)if(!marks.has(t))throw err(symbol,t,'fonlama için geçmiş mark fiyatı yok');
  i=j;onProgress(.5+.5*i/wanted.length,'Eksik mark fiyatları tamamlanıyor');
 }
 // Do not mutate raw response objects and retain provenance in the report.
 for(const r of missing){r.markPrice=marks.get(floor(r.fundingTime,step));r.markPriceSource='BINANCE_MARK_KLINE_OPEN';r.markPriceInterval=interval;}
 onProgress(1,'Fonlama doğrulandı');return {rows,proxyCount:missing.length};
}

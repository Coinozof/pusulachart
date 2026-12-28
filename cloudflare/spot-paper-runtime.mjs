/* First isolated server-side REV-CZF paper adapter. No order endpoints or account keys. */
import {create,apply,mark,history,closeMarket} from '../rev-czf-bot-engine.mjs';
import {revCzfEvents,REV_VERSION} from './rev-czf-generated.mjs';
export const MARKET='BINANCE_SPOT_PAPER',DAY=86400000;
// Same official Binance Spot host already used by the alarm service. No alternate-host retries after an access denial.
const BASE='https://api-gcp.binance.com/api/v3/';
const validSymbol=s=>typeof s==='string'&&/^[A-Z0-9]{2,15}USDT$/.test(s);
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const terminal=(e)=>[403,418,429,451].includes(e?.status);
async function publicGet(path,params,fetcher){
 const r=await fetcher(BASE+path+'?'+new URLSearchParams(params),{method:'GET',redirect:'manual',signal:AbortSignal.timeout(6000),headers:{Accept:'application/json'},cf:{cacheTtl:0}});
 if(!r.ok)throw Object.assign(Error('Binance Spot HTTP '+r.status),{status:r.status,retryAfter:r.headers.get('Retry-After')});
 const rd=r.body?.getReader();if(!rd)throw Error('Boş spot yanıtı');const chunks=[];let n=0;
 try{for(;;){const {done,value}=await rd.read();if(done)break;n+=value.length;if(n>500000)throw Error('Spot yanıt boyutu sınırı');chunks.push(value)}}finally{await rd.cancel().catch(()=>{})}
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export async function spotCandles(symbol,now,fetcher=fetch,limit=1000){
 if(!validSymbol(symbol)||!Number.isSafeInteger(now)||limit<1||limit>1000)throw Error('Spot parite/mum aralığı geçersiz.');
 const end=Math.floor(now/DAY)*DAY;
 const rows=await publicGet('klines',{symbol,interval:'1d',endTime:String(end-1),limit:String(limit)},fetcher);
 if(!Array.isArray(rows)||!rows.length)throw Error('Spot mum verisi yok.');
 const candles=rows.map(r=>({openTime:Number(r[0]),closeTime:Number(r[6])+1,open:Number(r[1]),high:Number(r[2]),low:Number(r[3]),close:Number(r[4]),volume:Number(r[5])}));
 if(candles.at(-1).closeTime!==end||candles.some((b,i)=>!Number.isSafeInteger(b.openTime)||b.openTime%DAY||b.closeTime!==b.openTime+DAY||![b.open,b.high,b.low,b.close,b.volume].every(finite)||b.low<=0||b.low>Math.min(b.open,b.close)||b.high<Math.max(b.open,b.close)||b.volume<0||i&&b.openTime!==candles[i-1].closeTime))throw Error('Eksik veya kapanmamış spot mum; işlem yok.');
 return candles;
}
export async function spotTrade(symbol,fetcher=fetch,clock=Date.now){
 if(!validSymbol(symbol))throw Error('Spot parite geçersiz.');
 const rows=await publicGet('aggTrades',{symbol,limit:'1'},fetcher);
 const q=rows?.[0],price=Number(q?.p),exchangeAt=Number(q?.T),receivedAt=clock();
 if(!Array.isArray(rows)||rows.length!==1||!finite(price)||price<=0||!Number.isSafeInteger(exchangeAt)||exchangeAt>receivedAt||receivedAt-exchangeAt>15000)throw Error('Güncel Binance Spot işlem fiyatı alınamadı.');
 return {source:MARKET,symbol,price,exchangeAt,receivedAt};
}
export function seedServer({symbol,policy,candles,now}){
 if(!validSymbol(symbol)||candles.length<500||candles.at(-1).closeTime!==Math.floor(now/DAY)*DAY)throw Error('En az 500 kapanmış spot günlük mum gerekir.');
 const ledger=create({...policy,market:MARKET});ledger.boundaries[symbol+'|1d']=candles.at(-1).closeTime;
 return {version:1,mode:'PAPER_ONLY',market:MARKET,strategy:'REV-CZF',strategyVersion:REV_VERSION,symbol,frame:'1d',state:'running',startedAt:now,at:now,candles,ledger,lastCheckedAt:now,lastQuote:null,error:null,polls:0};
}
export function serverStep(record,{candles=[],quote=null,now}){
 if(!record||record.state!=='running'||record.market!==MARKET||record.strategyVersion!==REV_VERSION)throw Error('Sunucu sanal oturum sürümü uyuşmuyor.');
 const r=structuredClone(record),k=r.symbol+'|1d';
 if(quote&&(quote.source!==MARKET||quote.symbol!==r.symbol||!finite(quote.price)||quote.price<=0||quote.exchangeAt>quote.receivedAt||quote.receivedAt>now||now-quote.exchangeAt>15000||now-quote.receivedAt>10000))throw Error('Güncel spot fiyatı yok.');
 const last=r.candles.at(-1).closeTime,next=candles.filter(b=>b.closeTime>last);
 if(next.some((b,i)=>b.openTime!==(i?next[i-1].closeTime:last)))throw Error('Mum boşluğu; geçmiş fiyatla sanal işlem açılmaz.');
 if(r.candles.length+next.length>2000||r.ledger.ledger.length>=500)throw Object.assign(Error('Pilot güvenli veri sınırı; kayıtlar korundu.'),{capacity:true});
 if(next.length){
  r.candles.push(...next);
  const event=revCzfEvents(r.candles,'D',r.symbol).at(-1);
  // Never create historical fills after an outage. Risk exits use only a current real quote.
  const gap=next.length>1||now-event.at>120000;
  if((event.entry||event.exit||event.tp||r.ledger.positions[k])&&!quote)throw Error('Güncel spot fiyatı yok.');
  r.ledger=apply(r.ledger,{symbol:r.symbol,frame:'1d',event,quote,funding:[],now,allowEntry:!gap,reconnect:gap});
  r.lastEvent={at:event.at,entry:event.entry,exit:event.exit,tp:event.tp,gap};
 }
 if(quote){r.lastQuote=quote;const m=mark(r.ledger,{[k]:quote.price});r.equity=m.equity;r.unrealized=m.unrealized;}
 r.lastCheckedAt=now;r.polls++;r.error=null;r.nextAt=null;return r;
}
export function summarize(r){
 if(!r)return null;
 const {candles,ledger,...safe}=r;
 return {...safe,lastClosedAt:candles.at(-1)?.closeTime,history:history(ledger),equity:r.equity??ledger.cash,cash:ledger.cash,fees:ledger.fees,funding:0,drawdown:ledger.drawdown,policy:ledger.policy};
}
export function pauseServer(record,now){return {...record,state:'paused',pausedAt:now,error:null}}
export function failure(record,error,now){
 let backoff=terminal(error)?Math.max(600000,Number(error.retryAfter||0)*1000):60000;
 return {...record,error:String(error.message).slice(0,200),lastCheckedAt:now,nextAt:now+(finite(backoff)?backoff:600000),...(([403,451].includes(error.status)||error.capacity)?{state:'blocked'}:{})};
}

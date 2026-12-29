/* First isolated server-side REV-CZF paper adapter. No order endpoints or account keys. */
import {create,apply,mark,history,closeMarket} from '../rev-czf-bot-engine.mjs';
import {revCzfEvents,REV_VERSION} from './rev-czf-generated.mjs';
export const MARKET='KRAKEN_SPOT_PAPER',DAY=86400000;
const BASE='https://api.kraken.com/0/public/';
export const FRAMES=Object.freeze({'15m':15,'30m':30,'1h':60,'4h':240,'1d':1440});
export function frameStep(frame='1d'){const n=FRAMES[frame];if(!n)throw Error('Bu Kraken mum aralığı desteklenmiyor.');return n*60000;}
const validSymbol=s=>s==='BTCUSDT';
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const terminal=(e)=>[403,418,429,451].includes(e?.status);
async function publicGet(path,params,fetcher){
 const r=await fetcher(BASE+path+'?'+new URLSearchParams(params),{method:'GET',redirect:'manual',signal:AbortSignal.timeout(6000),headers:{Accept:'application/json'},cf:{cacheTtl:0}});
 if(!r.ok)throw Object.assign(Error('Kraken Spot HTTP '+r.status),{status:r.status,retryAfter:r.headers.get('Retry-After')});
 const rd=r.body?.getReader();if(!rd)throw Error('Boş spot yanıtı');const chunks=[];let n=0;
 try{for(;;){const {done,value}=await rd.read();if(done)break;n+=value.length;if(n>500000)throw Error('Spot yanıt boyutu sınırı');chunks.push(value)}}finally{await rd.cancel().catch(()=>{})}
 const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));
 if(!Array.isArray(data.error)||data.error.length){
  const message=Array.isArray(data.error)?data.error.join(', '):'geçersiz yanıt';
  throw Object.assign(Error('Kraken Spot '+message.slice(0,150)),{status:/Rate limit|Throttled/i.test(message)?429:undefined});
 }
 if(!Array.isArray(data.result?.XBTUSDT))throw Error('Kraken XBT/USDT veri eşleşmesi yok.');
 return data.result.XBTUSDT;
}
export async function spotCandles(symbol,now,fetcher=fetch,limit=720,frame='1d'){
 if(!validSymbol(symbol)||!Number.isSafeInteger(now)||!Number.isInteger(limit)||limit<1||limit>720)throw Error('Kraken BTC/USDT pilotu: mum aralığı geçersiz.');
 const step=frameStep(frame),end=Math.floor(now/step)*step;
 const rows=await publicGet('OHLC',{pair:'XBTUSDT',interval:String(FRAMES[frame]),since:String((end-limit*step)/1000)},fetcher);
 const candles=rows.map(r=>({openTime:Number(r[0])*1000,closeTime:Number(r[0])*1000+step,open:Number(r[1]),high:Number(r[2]),low:Number(r[3]),close:Number(r[4]),volume:Number(r[6])})).filter(b=>b.closeTime<=end).slice(-limit);
 if(!candles.length||candles.at(-1).closeTime!==end||candles.some((b,i)=>!Number.isSafeInteger(b.openTime)||b.openTime%step||b.closeTime!==b.openTime+step||![b.open,b.high,b.low,b.close,b.volume].every(finite)||b.low<=0||b.low>Math.min(b.open,b.close)||b.high<Math.max(b.open,b.close)||b.volume<0||i&&b.openTime!==candles[i-1].closeTime))throw Error('Eksik veya kapanmamış Kraken spot mum; işlem yok.');
 return candles;
}
export async function spotTrade(symbol,fetcher=fetch,clock=Date.now){
 if(!validSymbol(symbol))throw Error('Kraken BTC/USDT pilotu: parite geçersiz.');
 const rows=await publicGet('Trades',{pair:'XBTUSDT',count:'1'},fetcher);
 const q=rows[0],price=Number(q?.[0]),exchangeAt=Math.floor(Number(q?.[2])*1000),receivedAt=clock();
 if(rows.length!==1||!finite(price)||price<=0||!Number.isSafeInteger(exchangeAt)||exchangeAt>receivedAt)throw Error('Geçersiz Kraken Spot işlem verisi.');
 if(receivedAt-exchangeAt>15000)throw Object.assign(Error('Yeni Kraken Spot işlemi bekleniyor; eski fiyatla işlem yok.'),{stale:true});
 return {source:MARKET,symbol,price,exchangeAt,receivedAt};
}
export function seedServer({symbol,policy,candles,now,frame='1d'}){
 const step=frameStep(frame);if(!validSymbol(symbol)||candles.length<500||candles.at(-1).closeTime!==Math.floor(now/step)*step)throw Error('En az 500 kapanmış spot mum gerekir.');
 const ledger=create({...policy,market:MARKET});ledger.boundaries[symbol+'|'+frame]=candles.at(-1).closeTime;
 return {version:1,mode:'PAPER_ONLY',market:MARKET,strategy:'REV-CZF',strategyVersion:REV_VERSION,symbol,frame,state:'running',startedAt:now,at:now,candles,ledger,lastCheckedAt:now,lastQuote:null,error:null,polls:0};
}
export function serverStep(record,{candles=[],quote=null,now}){
 if(!record||record.state!=='running'||record.market!==MARKET||record.strategyVersion!==REV_VERSION)throw Error('Sunucu sanal oturum sürümü uyuşmuyor.');
 const r=structuredClone(record),frame=r.frame||'1d',k=r.symbol+'|'+frame;frameStep(frame);
 if(quote&&(quote.source!==MARKET||quote.symbol!==r.symbol||!finite(quote.price)||quote.price<=0||quote.exchangeAt>quote.receivedAt||quote.receivedAt>now||now-quote.exchangeAt>15000||now-quote.receivedAt>10000))throw Error('Güncel spot fiyatı yok.');
 const last=r.candles.at(-1).closeTime,next=candles.filter(b=>b.closeTime>last);
 if(next.some((b,i)=>b.openTime!==(i?next[i-1].closeTime:last)))throw Error('Mum boşluğu; geçmiş fiyatla sanal işlem açılmaz.');
 if(r.candles.length+next.length>2000||r.ledger.ledger.length>=500)throw Object.assign(Error('Pilot güvenli veri sınırı; kayıtlar korundu.'),{capacity:true});
 if(next.length){
  r.candles.push(...next);
  const event=revCzfEvents(r.candles,frame==='1d'?'D':String(FRAMES[frame]),r.symbol).at(-1);
  // Never create historical fills after an outage. Risk exits use only a current real quote.
  const gap=next.length>1||now-event.at>120000;
  if((event.entry||event.exit||event.tp||r.ledger.positions[k])&&!quote)throw Error('Güncel spot fiyatı yok.');
  r.ledger=apply(r.ledger,{symbol:r.symbol,frame,event,quote,funding:[],now,allowEntry:!gap,reconnect:gap});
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
export function closeServerMarket(record,quote,now){
 const r=structuredClone(record);if(r.market!==MARKET||r.state!=='paused')throw Error('Önce Bulut Botu durdurulmalı.');
 r.ledger=closeMarket(r.ledger,{quotes:{[r.symbol]:quote},funding:{},now});
 const m=mark(r.ledger,{[r.symbol+'|'+(r.frame||'1d')]:quote.price});
 return {...r,lastQuote:quote,equity:m.equity,unrealized:m.unrealized,lastCheckedAt:now,error:null};
}
export function pauseServer(record,now){return {...record,state:'paused',pausedAt:now,error:null}}
export function failure(record,error,now){
 let backoff=terminal(error)?Math.max(600000,Number(error.retryAfter||0)*1000):60000;
 return {...record,error:String(error.message).slice(0,200),lastCheckedAt:now,nextAt:now+(finite(backoff)?backoff:600000),...(([403,451].includes(error.status)||error.capacity)?{state:'blocked'}:{})};
}

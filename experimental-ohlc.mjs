// Separate, historical-only execution. No funding, quotes, account or journal writes.
import {revCzfEvents} from './cloudflare/rev-czf-generated.mjs?v=20261229-calendar';
import {create,apply,mark,history} from './rev-czf-bot-engine.mjs?v=20261229-calendar';
const DAY=86400000;
const frames={'1d':'1d','1w':'1wk','1mo':'1mo'};
export const supports=(key,strategy)=>key==='rev'&&/^rev(?:25|50|75)$/.test(strategy||'');
export function calendarCandles(raw,frame,until){
 if(!frames[frame]||!Array.isArray(raw))throw Error('Geçersiz tarihsel mum aralığı.');
 const ordered=[...raw].sort((a,b)=>a[0]-b[0]),out=[];
 for(let i=0;i<ordered.length;i++){
  const [t,o,h,l,c,v]=ordered[i];
  if(![t,o,h,l,c].every(Number.isFinite)||l<=0||l>Math.min(o,c)||h<Math.max(o,c)||v!=null&&(!Number.isFinite(v)||v<0))throw Error('Geçersiz kaynak mumu.');
  if(i&&ordered[i-1][0]===t)throw Error('Çift tarihsel mum.');
  const day=new Date(t),nominal=frame==='1d'?t+DAY:frame==='1w'?t+7*DAY:Date.UTC(day.getUTCFullYear(),day.getUTCMonth()+1,1,23,59,59);
  // Daily/weekly/monthly exchange dates are not actual intraday fill timestamps.
  // Wait conservatively until period end or the next actual period starts.
  const next=ordered[i+1]?.[0],closeTime=Math.min(nominal,next??Infinity);
  if(closeTime>until||closeTime<=t)continue;
  out.push({openTime:t,closeTime,open:o,high:h,low:l,close:c,volume:v??0,volumeKnown:v!=null});
 }return out;
}
export async function run({key,market,frame,from,to,policy,read,signal,progress=()=>{},now=Date.now()}){
 if(!supports(key,policy.strategy))throw Error('Bu strateji gerçek alt zaman/ek veri gerektiriyor; yalnız tarihsel mumla güvenilir test henüz desteklenmiyor.');
 if(!frames[frame])throw Error('Günlük, haftalık veya aylık mum seçin.');
 const start=Date.parse(from+'T00:00:00Z'),until=Math.min(Date.parse(to+'T00:00:00Z')+DAY,now);
 if(!Number.isFinite(start)||!Number.isFinite(until)||start>=until)throw Error('Geçerli tarih aralığını seçin.');
 const p={...policy,market:'HISTORICAL_OHLC',frame};
 let s=create(p),cursor=until,raw=[],oldest=Infinity;
 // Up to 500 warm-up real candles; history is never padded on holidays.
 for(let n=0;n<60;n++){
  signal?.throwIfAborted();progress('Tarihsel mumlar okunuyor · '+market.s+' · '+(n+1)+'. sayfa');
  const page=await read(market,frames[frame],cursor,signal);
  if(!Array.isArray(page))throw Error('Kaynak mum dizisi doğrulanamadı.');
  if(!page.length)break;
  const filtered=page.filter(b=>b[0]<cursor);
  if(!filtered.length)break;
  const earliest=Math.min(...filtered.map(b=>b[0]));
  if(earliest>=oldest)throw Error('Tarihsel sayfa ilerlemiyor.');
  raw.push(...filtered);oldest=earliest;cursor=earliest;
  if(raw.filter(b=>b[0]<start).length>=500)break;
  if(n===59)throw Error('Tarih aralığı fazla geniş; daha kısa dönem seçin.');
 }
 const candles=calendarCandles(raw,frame,until),test=candles.filter(b=>b.openTime>=start);
 if(test.length<2)throw Error('Seçilen tarih aralığında en az iki tamamlanmış gerçek mum bulunamadı.');
 const first=test[0].openTime,last=test.at(-1).openTime;
 const tf=frame==='1d'?'D':frame==='1w'?'W':'M';
 progress('REV-CZF gerçek mum sinyalleri hesaplanıyor.');
 // Give UI a chance to show the progress before running the unchanged strategy.
 await new Promise(r=>setTimeout(r,0));signal?.throwIfAborted();
 const volumeFree=candles.some(b=>!b.volumeKnown)||!candles.some(b=>b.volume>0);
 const events=revCzfEvents(candles,tf,market.s,{calendar:true,volumeFree}),prices={};
 for(let i=0;i<events.length;i++){
  if(candles[i].openTime<start)continue;
  if(i%50===0){await new Promise(r=>setTimeout(r,0));signal?.throwIfAborted();}
  const event=events[i];s=apply(s,{symbol:market.s,frame,event,funding:[],historical:true});prices[market.s+'|'+frame]=event.price;mark(s,prices);
 }
 const m=mark(s,prices);
 return {market:market.s,frame,first,last,bars:test.length,warmup:candles.length-test.length,initial:p.cash,cash:s.cash,equity:m.equity,unrealized:m.unrealized,net:m.equity-p.cash,drawdown:s.drawdown,closed:s.ledger.length,rows:history(s),source:market.src,volumeFree,fees:s.fees,funding:s.funding};
}

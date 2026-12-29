// Closed-candle-only chart preview of the actual REV engine. Never writes runtime,
// journal or backtest storage; never requests an exchange or sends an alarm.
import {revCzfEvents} from './cloudflare/rev-czf-generated.mjs?v=202612280050-revbot';
import {create,apply,mark,history} from './rev-czf-bot-engine.mjs?v=20261229-labels';
export const frameForMs=ms=>({900000:'15m',1800000:'30m',3600000:'1h',7200000:'2h',14400000:'4h',21600000:'6h',43200000:'12h',86400000:'1d'})[ms]||null;
export async function previewRev({bars,ms,symbol,policy,now=Date.now(),pause=()=>new Promise(r=>setTimeout(r,0))}){
 const frame=frameForMs(ms);
 if(!frame||!policy||!Array.isArray(bars)||!/^[A-Z0-9]{2,25}USDT\.P$/.test(symbol||''))return [];
 const confirmed=bars.filter(b=>b.confirmed!==false&&(b.closeTime??b.t+ms)<=now).map(b=>({openTime:b.t,closeTime:b.closeTime??b.t+ms,open:b.o,high:b.h,low:b.l,close:b.c,volume:b.v}));
 if(confirmed.length<2)return [];
 const events=revCzfEvents(confirmed,frame==='1d'?'D':String(ms/60000),symbol);
 let s=create(policy),prices={};const plain=symbol.slice(0,-2),k=plain+'|'+frame;
 for(let i=0;i<events.length;i++){
   if(i%60===0)await pause();
   const event=events[i];s=apply(s,{symbol:plain,frame,event,funding:[],historical:true});prices[k]=event.price;mark(s,prices);
 }
 return history(s).map(r=>({...r,preview:true}));
}

/* Single formatter for a paper-bot description and its corresponding alarm.
 * Only observed fills from the authoritative engine are accepted. */
(function(root,make){const x=make(typeof module==='object'&&module.exports?require('./bot-journal-display.js'):root.PusulaBotJournalDisplay);if(typeof module==='object'&&module.exports)module.exports=x;else root.PusulaBotEventText=x;})(globalThis,display=>{'use strict';
const n=x=>typeof x==='number'&&Number.isFinite(x);
const fmt=x=>x.toLocaleString('tr-TR',{maximumFractionDigits:8});
const seen=new Map(),latest=new Map();
function format(x){
 if(!x||!['entry','tp','exit'].includes(x.kind)||!x.sym||!n(x.price)||x.price<=0)return null;
 const kind=x.kind==='entry'?'İşlem açıldı':x.kind==='tp'?(x.detail||'TP')+' alındı':'İşlem kapandı';
 const net=n(x.net)?' · Net K/Z '+(x.net>0?'+':'')+fmt(x.net)+' USDT':'';
 const detail=x.kind==='exit'&&x.detail?' · '+x.detail:'';
 const rbb=x.bot==='OBV-X'||display?.isRbb(x.bot),show=text=>rbb?display.rbbText(text):text;
 const side=rbb?display.rbbSide(x.side):(x.side===1||x.side==='LONG'?'LONG':'SHORT');
 return {title:show(String(x.bot||'Bot')+' · '+kind),body:x.sym+' '+side+' · '+(x.tf||'—')+' · '+fmt(x.price)+show(detail)+net+' · Sanal'};
}
function record(key,events){
 for(const x of events||[]){const m=format(x);if(!m||!n(x.time)||!x.id||seen.has(x.id))continue;
  seen.set(x.id,x.time);if(seen.size>3000)seen.delete(seen.keys().next().value);
  if(!latest.has(key)||latest.get(key).time<=x.time)latest.set(key,{...m,time:x.time,id:x.id});
 }
}
function last(key,now=Date.now()){const x=latest.get(key);return x&&x.time<=now&&now-x.time<=3600000?x:null;}
return {format,record,last};
});

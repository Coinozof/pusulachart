/* Same configured public quotes worker, bounded fair rotation. No per-symbol polling. */
(function(root,make){const api=make();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaWatchMacro=api;})(globalThis,function(){'use strict';
const validId=x=>typeof x==='string'&&/^[\^A-Za-z0-9.=\-]{1,24}$/.test(x);
function create({limit=20,interval=8000,successTTL=30000,retryTTL=60000}={}){
 let next=0,seq=0,pending=null;const attempts=new Map();
 function start({visible=[],others=[],now=Date.now()}={}){if(pending||now<next)return null;const ids=[...new Set([...visible,...others].filter(validId))];const preferred=new Set(visible);const due=ids.filter(x=>now>=(attempts.get(x)?.due??0));
 // Oldest attempts within the active list first; remaining capacity covers other lists.
 due.sort((a,b)=>Number(preferred.has(b))-Number(preferred.has(a))||(attempts.get(a)?.at??-1)-(attempts.get(b)?.at??-1));
 const batch=due.slice(0,limit);if(!batch.length)return null;next=now+interval;pending={token:++seq,ids:batch};return {...pending,ids:[...batch]};}
 function finish(token,rows,now=Date.now()){if(!pending||token!==pending.token)return null;const ids=new Set(pending.ids),found=new Map();
 for(const q of Array.isArray(rows)?rows:[]){if(!q||!ids.has(q.symbol)||!Number.isFinite(q.price)||q.price<=0||!Number.isFinite(q.time)||q.time<=0||q.time>now+10000)continue;const clean={symbol:q.symbol,price:q.price,time:q.time,prevClose:Number.isFinite(q.prevClose)&&q.prevClose>0?q.prevClose:null,volume:Number.isFinite(q.volume)&&q.volume>=0?q.volume:null};if(!found.has(q.symbol)||found.get(q.symbol).time<=q.time)found.set(q.symbol,clean);}
 for(const id of pending.ids)attempts.set(id,{at:now,due:now+(found.has(id)?successTTL:retryTTL)});pending=null;
 if(attempts.size>2000)for(const [k] of attempts){if(attempts.size<=1500)break;attempts.delete(k);}return [...found.values()];
 }
 return {start,finish};
}
return {create,validId};});

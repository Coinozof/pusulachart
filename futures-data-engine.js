/* PusulaChart read-only Binance futures data broker.
 * All callers share request identity, queue, rolling IP budget and completed
 * candle pages; market identity, raw response and strategy logic are unchanged.
 * Binance reference: https://developers.binance.com/en/docs/catalog/core-trading-derivatives-trading-usd-s-m-futures/api/rest-api/market-data
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaFuturesData=api;})(globalThis,function(){'use strict';
const MIN=60000,DEFAULT_WEIGHT=600,DEFAULT_CALLS=120;
const finite=Number.isFinite,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const intervals={'1m':60000,'3m':180000,'5m':300000,'15m':900000,'30m':1800000,'1h':3600000,'2h':7200000,'4h':14400000,'6h':21600000,'8h':28800000,'12h':43200000,'1d':86400000};
function market(url){
 const u=new URL(url),host=u.hostname,p=u.pathname;
 const venue=host==='fapi.binance.com'||host==='www.binance.com'&&p.startsWith('/fapi/')?'USD-M':host==='dapi.binance.com'?'COIN-M':null;
 if(!venue)return null;
 const path=p.replace(/^\/(?:fapi|dapi)\/v\d+/,'');
 const params=[...u.searchParams.entries()].sort(([a,x],[b,y])=>a.localeCompare(b)||x.localeCompare(y)),q=new URLSearchParams(params);
 return {venue,path,q,key:venue+':'+path+'?'+q.toString()};
}
function cost(m){
 const p=m.path,lim=Number(m.q.get('limit'))||500,single=m.q.has('symbol');
 if(/(?:^|\/)(?:klines|\w+Klines|continuousKlines)$/i.test(p))return lim<100?1:lim<500?2:lim<=1000?5:10;
 if(p==='/depth')return lim<=50?2:lim<=100?5:lim<=500?10:20;
 if(p==='/ticker/24hr')return single?1:40;
 if(p==='/ticker/bookTicker')return single?2:10;
 if(p==='/ticker/price')return single?2:5;
 if(p==='/premiumIndex')return single?1:10;
 if(p==='/exchangeInfo'||p==='/time'||p==='/ping')return 1;
 if(p==='/fundingRate'||p==='/fundingInfo'||p.startsWith('/futures/data/'))return 5;
 if(p==='/openInterest')return 1;
 return 50; // unknown public endpoint is budgeted conservatively
}
function range(m,now){
 // Only USD-M normal trade candles with a known fixed interval, explicit
 // start and complete closed boundaries. Never synthesize/upsample OHLC.
 const q=m.q,u=intervals[q.get('interval')],rawStart=q.get('startTime'),rawEnd=q.get('endTime');
 if(m.venue!=='USD-M'||m.path!=='/klines'||!u||!q.get('symbol')||rawStart===null)return null;
 if([...q.keys()].some(k=>!['symbol','interval','startTime','endTime','limit'].includes(k)))return null;
 const start=Math.ceil(Number(rawStart)/u)*u,limit=clamp(Number(q.get('limit'))||500,1,1500);
 const end=rawEnd===null?start+(limit-1)*u:Math.min(Math.floor(Number(rawEnd)/u)*u,start+(limit-1)*u);
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<=0||end<start||end+u>now)return null;
 return {id:m.venue+':'+q.get('symbol')+':'+q.get('interval'),start,end,u,count:(end-start)/u+1};
}
function validPage(rows,r,now){
 return Array.isArray(rows)&&rows.length===r.count&&rows.every((x,i)=>Array.isArray(x)&&+x[0]===r.start+i*r.u&&+x[6]===+x[0]+r.u-1&&+x[6]<now&&[1,2,3,4,5].every(k=>finite(+x[k]))&&+x[3]>0&&+x[3]<=Math.min(+x[1],+x[4])&&+x[2]>=Math.max(+x[1],+x[4])&&+x[5]>=0);
}
function reusable(m,now,v){
 if(m.path==='/exchangeInfo'&&v&&Array.isArray(v.symbols))return 60000;
 if(m.path==='/fundingRate'&&m.q.has('startTime')&&m.q.has('endTime')&&+m.q.get('endTime')<now&&Array.isArray(v)&&v.length&&v.every(x=>finite(+x.fundingTime)&&+x.fundingTime<=+m.q.get('endTime')&&+x.fundingTime>=+m.q.get('startTime')&&finite(+x.fundingRate)))return 120000;
 if(m.path==='/ticker/24hr'&&v&&typeof v==='object')return 1000;
 return 0; // bookTicker, current candles and order books never use old quote cache
}
const copy=x=>typeof structuredClone==='function'?structuredClone(x):JSON.parse(JSON.stringify(x));
const error=(message,fields={})=>Object.assign(Error(message),fields);
function create({now=Date.now,storage=null,locks=null,setTimer=setTimeout,clearTimer=clearTimeout,maxWeight=DEFAULT_WEIGHT,maxCalls=DEFAULT_CALLS,maxConcurrent=3,cooldown=()=>0,onChange=()=>{},maxQueued=600}={}){
 let queue=[],running=0,timer=null,pumping=false,lastNotice='',ledger=[],hits=0,network=0,guardUntil=0,shareStorage=!!storage&&!!locks?.request;
 const exact=new Map(),pages=new Map(),active=new Map(),key='pc.futures.rest.budget.v1',guardKey=key+':ip-guard';
 const venueKey=m=>m.venue==='USD-M'?'bnf':'bnd';
 const prune=(rows,t)=>rows.filter(x=>Array.isArray(x)&&finite(x[0])&&finite(x[1])&&finite(x[2])&&x[0]>t-MIN&&x[0]<=t+MIN&&x[1]>0&&x[2]>0);
 const sums=rows=>rows.reduce((a,x)=>[a[0]+x[1],a[1]+x[2]],[0,0]);
 function currentGuard(){if(shareStorage)try{guardUntil=Math.max(guardUntil,Number(storage.getItem(guardKey))||0);}catch(_){shareStorage=false;}return guardUntil;}
 function observeWeight(weight){if(!finite(weight)||weight<1800)return;guardUntil=Math.max(guardUntil,now()+MIN);if(shareStorage)try{storage.setItem(guardKey,String(guardUntil));}catch(_){shareStorage=false;}notice();}
 function notice(){const [weight,calls]=sums(prune(ledger,now())),v={queued:queue.length,running,usedWeight:weight,usedCalls:calls,cacheHits:hits,networkRequests:network,limit:maxWeight,guardUntil:currentGuard()};const s=JSON.stringify(v);if(s!==lastNotice){lastNotice=s;try{onChange(v);}catch(_){}}return v;}
 async function reserve(job){
   const operation=()=>{
     const t=now(),until=cooldown(venueKey(job.m));if(until>t)return {blocked:until};
     if(!job.waiters.size)return {cancelled:true};
     if(currentGuard()>t)return {delay:Math.max(100,Math.min(1000,currentGuard()-t))};
     let rows=prune(ledger,t);
     // Web Lock + shared rolling data coordinates tabs of the same browser.
     // Without Web Locks the instance retains a deliberately conservative budget.
     if(shareStorage){try{const other=JSON.parse(storage.getItem(key)||'[]');if(Array.isArray(other))rows=prune(other,t);else shareStorage=false;}catch(_){shareStorage=false;}}
     const [weight,calls]=sums(rows),wl=job.priority?maxWeight:Math.max(50,maxWeight-100),cl=job.priority?maxCalls:Math.max(5,maxCalls-20);
     const recent=rows.filter(x=>x[0]>t-1000),last=sums(recent);
     // Smooth bursts too: not just minute-average compliance.
     if(weight+job.weight>wl||calls+1>cl||last[0]+job.weight>Math.max(50,Math.ceil(maxWeight/10))+(job.priority?40:0)||last[1]+1>Math.max(2,Math.ceil(maxCalls/20))+(job.priority?4:0)){
       ledger=rows;return {delay:Math.max(100,Math.min(1000,rows.length?rows[0][0]+MIN-t:1000))};
     }
     rows.push([t,job.weight,1]);ledger=rows;
     if(shareStorage)try{storage.setItem(key,JSON.stringify(rows));}catch(_){shareStorage=false;}
     return {ok:true};
   };
   if(locks?.request)try{return await locks.request('pusula-futures-market-data-budget-v1',{mode:'exclusive'},operation);}catch(_){}
   return operation();
 }
 function getPage(m,t){const r=range(m,t);if(!r)return null;const list=pages.get(r.id)||[];
   const recent=list.filter(e=>t-e.at<=15*MIN).sort((a,b)=>b.at-a.at),out=[];
   for(let at=r.start;at<=r.end;at+=r.u){
     const e=recent.find(x=>x.r.start<=at&&at<=x.r.end);
     if(!e)return null;
     out.push(e.rows[(at-e.r.start)/r.u]);
   }
   if(validPage(out,r,t)){hits++;return copy(out);}
   return null;
 }
 function putPage(m,v,t){const r=range(m,t);if(!r||!validPage(v,r,t))return;
   let list=(pages.get(r.id)||[]).filter(e=>t-e.at<=15*MIN&&!(r.start<=e.r.start&&r.end>=e.r.end));
   list.push({r,rows:copy(v),at:t});pages.delete(r.id);pages.set(r.id,list.slice(-8));
   // Keep at most ~100k real candles; reloads start cold rather than storing trading history.
   let total=[...pages.values()].flat().reduce((n,x)=>n+x.rows.length,0);
   for(const [k,entries]of pages)if(total>100000||pages.size>100){total-=entries.reduce((n,x)=>n+x.rows.length,0);pages.delete(k);}
 }
 function result(job,err,value){if(active.get(job.id)===job)active.delete(job.id);for(const w of job.waiters){w.signal?.removeEventListener('abort',w.abort);err?w.reject(err):w.resolve(copy(value));}job.waiters.clear();}
 function later(delay){if(timer!==null)return;timer=setTimer(()=>{timer=null;void drain();},delay);}
 async function drain(){
   if(pumping)return;pumping=true;
   try{
     while(running<maxConcurrent&&queue.length){
       queue=queue.filter(j=>{if(j.waiters.size)return true;active.delete(j.id);return false;});
       if(!queue.length)break;
       // Priority must remain ahead of old background jobs: otherwise a
       // saturated background budget would block the reserved foreground
       // allowance even when it can safely admit the foreground request.
       const t=now();queue.sort((a,b)=>Number(b.priority)-Number(a.priority)||a.added-b.added);
       const job=queue[0],until=cooldown(venueKey(job.m));
       if(until>t){queue.shift();result(job,error('Binance geçici istek sınırı',{status:429,retryAt:until}));continue;}
       const shared=getPage(job.m,t);if(shared){queue.shift();result(job,null,shared);continue;}
       const cached=exact.get(job.m.key);if(cached&&cached.until>t){queue.shift();hits++;result(job,null,cached.value);continue;}
       const slot=await reserve(job);
       if(slot.blocked){queue=queue.filter(x=>x!==job);result(job,error('Binance geçici istek sınırı',{status:429,retryAt:slot.blocked}));continue;}
       if(slot.cancelled){queue=queue.filter(x=>x!==job);active.delete(job.id);continue;}
       if(!slot.ok){later(slot.delay||500);break;}
       queue=queue.filter(x=>x!==job);running++;network++;
       Promise.resolve().then(()=>{const ban=cooldown(venueKey(job.m));if(ban>now())throw error('Binance geçici istek sınırı',{status:429,retryAt:ban});return job.send(job.url,job.controller.signal);}).then(v=>{
         const at=now();putPage(job.m,v,at);const ttl=reusable(job.m,at,v);if(ttl){if(exact.size>=128)exact.delete(exact.keys().next().value);exact.set(job.m.key,{value:copy(v),until:at+ttl});}
         result(job,null,v);
       },e=>result(job,e)).finally(()=>{running--;notice();void drain();});
     }
   }finally{pumping=false;notice();}
 }
 function request(url,{send,signal,priority=false}={}){
   const m=market(url);if(!m||typeof send!=='function')return Promise.reject(error('Geçersiz veri isteği'));
   if(signal?.aborted)return Promise.reject(signal.reason||error('İptal'));
   const until=cooldown(venueKey(m));if(until>now())return Promise.reject(error('Binance geçici istek sınırı',{status:429,retryAt:until}));
   const cached=exact.get(m.key);if(cached&&cached.until>now()){hits++;notice();return Promise.resolve(copy(cached.value));}
   const rows=getPage(m,now());if(rows){notice();return Promise.resolve(rows);}
   // Do not join a fallback host's failed network attempt with the primary.
   // Verified completed data caches remain venue-keyed, not hostname-keyed.
   const id=new URL(url).hostname+':'+m.key;
   let job=active.get(id);
   if(!job){if(queue.length>=maxQueued)return Promise.reject(error('Binance veri sırası dolu; yeniden denenecek.',{status:409,code:'PUSULA_QUEUE_FULL'}));
     job={id,m,url,send,priority:!!priority,weight:cost(m),added:now(),controller:new AbortController(),waiters:new Set()};active.set(id,job);queue.push(job);}
   else {hits++;if(priority)job.priority=true;}
   const p=new Promise((resolve,reject)=>{const w={resolve,reject,signal,abort:()=>{job.waiters.delete(w);reject(signal.reason||error('İptal'));if(!job.waiters.size){job.controller.abort();queue=queue.filter(x=>x!==job);if(active.get(job.id)===job)active.delete(job.id);}notice();}};job.waiters.add(w);signal?.addEventListener('abort',w.abort,{once:true});});
   // Priority can interrupt a waiting timer; the reservation still enforces the budget.
   if(timer!==null&&priority){clearTimer(timer);timer=null;}void drain();return p;
 }
 return {request,status:notice,observeWeight};
}
return {create,market,cost,range,validPage};
});

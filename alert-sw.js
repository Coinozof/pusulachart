'use strict';


// Refresh the app shell on navigation, independently of the push history and account data.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  if (event.request.method!=='GET' || event.request.mode!=='navigate') return;
  const app=new URL(self.registration.scope), target=new URL(event.request.url);
  if (target.origin!==app.origin ||
      ![app.pathname, app.pathname+'index.html'].includes(target.pathname)) return;
  event.respondWith(fetch(event.request,{cache:'reload'}).catch(()=>fetch(event.request)));
});

const alarmHistoryCache='pusula-alarm-history-v1';
async function rememberPush(message) {
  if (message.mode==='news' || message.mode==='test' || !message.eventId || !Number.isFinite(message.t ?? message.eventTime)) return;
  const cache=await caches.open(alarmHistoryCache);
  const key=new URL('.alarm-history/'+encodeURIComponent(message.eventId),self.registration.scope);
  await cache.put(key.href,Response.json({
    eventId:message.eventId,t:message.t??message.eventTime,sym:message.symbol||'',tf:message.tf||'',
    price:message.price,title:message.title,msg:message.body,mode:message.mode,group:message.group,received:true
  }));
  const keys=await cache.keys();
  await Promise.all(keys.slice(0,Math.max(0,keys.length-80)).map(request=>cache.delete(request)));
}
const recentPriceSounds=new Map();
self.addEventListener('push', event => {
  let message;
  try { message=event.data?.json(); } catch (_) { return; }
  if (!message || typeof message.id !== 'string') return;
  event.waitUntil((async()=>{
    const at=message.t ?? message.eventTime;
    const now=Date.now(), age=now-at;
    const delayed=Number.isFinite(at) && (age>90000 || age< -10000);
    // Separate pushes can arrive for the same notification while its sound is playing.
    for(const [id,until] of recentPriceSounds)if(until<=now)recentPriceSounds.delete(id);
    const repeat=Number.isFinite(message.price)&&recentPriceSounds.has(message.id);
    const silent=delayed||repeat||message.sound===false;
    if(!silent&&Number.isFinite(message.price))recentPriceSounds.set(message.id,now+5000);
    await rememberPush(message).catch(()=>{});
    await self.registration.showNotification(message.title || 'PusulaChart', {
      body: message.body || '',
      tag: message.eventId || message.id,
      renotify: !message.eventId,
      ...(Number.isFinite(at)?{timestamp:at}:{}),
      silent,
      data: { symbol: message.symbol, tf:message.tf, mode:message.mode }
    });
    const clients=await self.clients.matchAll({type:'window'});
    if(message.mode==='news')return;
    for (const client of clients) client.postMessage({
        type:'pusula-push-fired', id:message.id, price:message.price, once:message.once,
        shared:message.shared, eventId:message.eventId, eventTime:message.eventTime,t:message.t,mode:message.mode,group:message.group,
        symbol:message.symbol, tf:message.tf, title:message.title, body:message.body,
        sound:message.sound, tone:message.tone, duration:message.duration, pop:message.pop
    });
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL('./', self.registration.scope);
  const {symbol,tf,mode}=event.notification.data || {};
  if(mode==='news')target.searchParams.set('news','1');
  if (symbol) target.searchParams.set('symbol', symbol);
  if (typeof tf==='string' && /^\d{1,3}[dsGHA]$/.test(tf)) target.searchParams.set('tf',tf);
  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type:'window' });
    const client = clients.find(candidate => new URL(candidate.url).pathname === target.pathname);
    if (client) {
      client.postMessage(mode==='news'?{type:'pusula-open-news'}:{type:'pusula-open-symbol', symbol, tf});
      return client.focus();
    }
    return self.clients.openWindow(target.href);
  })());
});

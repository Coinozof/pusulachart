'use strict';

self.addEventListener('push', event => {
  const message = event.data?.json();
  if (!message || typeof message.id !== 'string') return;
  event.waitUntil(Promise.all([
    self.registration.showNotification(message.title || 'PusulaChart', {
      body: message.body || '',
      tag: message.shared && message.eventId ? message.eventId : message.id,
      renotify: !message.shared,
      silent: message.sound === false,
      data: { symbol: message.symbol }
    }),
    self.clients.matchAll({ type: 'window' }).then(clients => {
      clients.forEach(client => client.postMessage({
        type:'pusula-push-fired', id:message.id, price:message.price, once:message.once,
        shared:message.shared, eventId:message.eventId, eventTime:message.eventTime,
        symbol:message.symbol, tf:message.tf, title:message.title, body:message.body,
        sound:message.sound, tone:message.tone, duration:message.duration, pop:message.pop
      }));
    })
  ]));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL('./', self.registration.scope);
  const symbol = event.notification.data?.symbol;
  if (symbol) target.searchParams.set('symbol', symbol);
  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type:'window' });
    const client = clients.find(candidate => new URL(candidate.url).pathname === target.pathname);
    if (client) {
      client.postMessage({ type:'pusula-open-symbol', symbol });
      return client.focus();
    }
    return self.clients.openWindow(target.href);
  })());
});

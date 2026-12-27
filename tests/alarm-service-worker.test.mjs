import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createContext,runInContext} from 'node:vm';

const source=readFileSync(new URL('../alert-sw.js',import.meta.url),'utf8');
function serviceWorker() {
  const handlers=new Map(), history=new Map(), shown=[], pages=[];
  const cache={put:async(key,value)=>history.set(key,await value.json()),
    keys:async()=>[...history.keys()],delete:async key=>history.delete(key)};
  const self={registration:{scope:'https://example.test/pusulachart/',
    showNotification:async(title,options)=>shown.push({title,options:structuredClone(options)})},
  clients:{matchAll:async()=>[],openWindow:async url=>pages.push(url)},
  addEventListener:(name,listener)=>handlers.set(name,listener)};
  runInContext(source,createContext({self,URL,Response,caches:{open:async()=>cache}}));
  const receive=async message=>{
    let task;
    handlers.get('push')({data:{json:()=>message},waitUntil:promise=>{task=promise;}});
    await task;
  };
  return {receive,history,shown,handlers,pages};
}

test('a push with no client window is shown and retained once at the original candle close',async()=>{
  const sw=serviceWorker();
  const message={id:'al_close',title:'BTCUSDT',body:'Fiyat 130',eventId:'al_close:1:1000',
    t:1_000,eventTime:6_000,symbol:'BTCUSDT',tf:'4s',price:130,mode:'candle',sound:false};
  await sw.receive(message);
  await sw.receive({...message,eventTime:8_000});
  assert.equal(sw.history.size,1);
  const saved=[...sw.history.values()][0];
  assert.equal(saved.t,1_000);
  assert.equal(saved.received,true);
  assert.equal(saved.mode,'candle');
  assert.ok(sw.shown.every(entry=>entry.options.tag===message.eventId && entry.options.renotify===false && entry.options.silent===true));
});

test('the background history stays bounded and opening a notification preserves the chart interval',async()=>{
  const sw=serviceWorker();
  for (let t=0;t<82;t++) await sw.receive({id:'al',eventId:'event'+t,eventTime:t,symbol:'ETHUSDT',tf:'1G'});
  assert.equal(sw.history.size,80);
  assert.equal([...sw.history.values()][0].eventId,'event2');
  let task, closed=false;
  sw.handlers.get('notificationclick')({notification:{data:sw.shown.at(-1).options.data,close(){closed=true;}},
    waitUntil:promise=>{task=promise;}});
  await task;
  assert.equal(closed,true);
  const target=new URL(sw.pages[0]);
  assert.equal(target.searchParams.get('symbol'),'ETHUSDT');
  assert.equal(target.searchParams.get('tf'),'1G');
});

test('delayed push retains the original time without playing a late sound',async()=>{
  const sw=serviceWorker(),at=Date.now()-120000;
  await sw.receive({id:'example',eventId:'notice',t:at,eventTime:Date.now(),sound:true});
  assert.equal(sw.shown[0].options.timestamp,at);
  assert.equal(sw.shown[0].options.silent,true);
  assert.equal([...sw.history.values()][0].t,at);
});

test('two close price notices for one alert share sound but keep both rows and do not mute a different alert',async()=>{
  const sw=serviceWorker(),t=Date.now();
  await sw.receive({id:'a',eventId:'a1',t,price:101});
  await sw.receive({id:'a',eventId:'a2',t,price:102});
  await sw.receive({id:'b',eventId:'b1',t,price:102});
  assert.deepEqual(sw.shown.map(n=>n.options.silent),[false,true,false]);
  assert.equal(sw.history.size,3);
});

test('routed bot alarm uses same record ID on closed phone, keeps source, excludes preview test',async()=>{
 const sw=serviceWorker(),now=Date.now(),event={id:'al_radar_bot',eventId:'actual-original-id',eventTime:now,symbol:'BTCUSDT.P',tf:'1G',group:'bot',price:100,sound:false};
 await sw.receive(event);await sw.receive(event);await sw.receive({...event,eventId:'preview-id',mode:'test'});
 assert.equal(sw.history.size,1);const saved=[...sw.history.values()][0];assert.equal(saved.eventId,event.eventId);assert.equal(saved.group,'bot');
});

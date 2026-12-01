import assert from 'node:assert/strict';
import {createECDH,randomBytes} from 'node:crypto';
import {Miniflare} from 'miniflare';

const code = randomBytes(32).toString('hex');
const keys = createECDH('prime256v1');
const sub = {endpoint:'https://fcm.googleapis.com/fcm/send/test',keys:{p256dh:keys.generateKeys().toString('base64url'),auth:randomBytes(16).toString('base64url')}};
const rule = {id:'al_test',symbol:'BTCUSDT',level:100,op:'crossing_up',trigger:'once',expires:0};
let price=90, deliveries=0, attempts=0, updates=[], sent=[], hooks=[];
const sharedDeliveries = [];
let failPrimaryFeed = false, fallbackChecks = 0;
const hook='https://discord.com/api/webhooks/123456789012345678/'+'a'.repeat(68);
const mf = new Miniflare({modules:true,scriptPath:'dist/worker.js',compatibilityDate:'2026-03-01',
  compatibilityFlags:['nodejs_compat'],durableObjects:{ALARMS:{className:'AlarmStore',useSQLite:true}},
  bindings:{DEVICE_ENROLLMENT_KEY:code,TELEGRAM_BOT_TOKEN:'1:test'},outboundService:async req => {
    const host = new URL(req.url).hostname;
    if (host==='data-api.binance.vision') return failPrimaryFeed
      ? new Response(null,{status:503}) : Response.json([{symbol:'BTCUSDT',price}]);
    if (host==='api-gcp.binance.com') {
      fallbackChecks++;
      return Response.json([{symbol:'BTCUSDT',price}]);
    }
    if (host==='api.telegram.org') {
      if (req.url.endsWith('/getMe')) return Response.json({ok:true,result:{username:'pusula_test_bot'}});
      if (req.url.includes('/getUpdates')) return Response.json({ok:true,result:updates.splice(0)});
      sent.push(await req.json());
      return Response.json({ok:true});
    }
    if (host==='discord.com') { hooks.push(await req.json()); return new Response(null,{status:204}); }
    if (/^https:\/\/fcm\.googleapis\.com\/fcm\/send\/(desktop|phone)$/.test(req.url)) {
      assert.ok(req.headers.get('Authorization').startsWith('vapid '));
      assert.equal(req.headers.get('Content-Encoding'),'aes128gcm');
      assert.ok((await req.arrayBuffer()).byteLength > 100);
      sharedDeliveries.push(new URL(req.url).pathname.split('/').at(-1));
      return new Response(null,{status:201});
    }
    assert.equal(req.url,sub.endpoint);
    assert.ok(req.headers.get('Authorization').startsWith('vapid '));
    assert.equal(req.headers.get('Content-Encoding'),'aes128gcm');
    assert.ok((await req.arrayBuffer()).byteLength > 100);
    if (!attempts++) return new Response(null,{status:503});
    deliveries++;
    return new Response(null,{status:201});
  }});
try {
  const local = await mf.ready;
  const call = (action, headers={}, body) => fetch(local.origin+'/api/alert-push/'+action,{
    method:body?'POST':'GET',headers:{origin:'https://coinozof.github.io','content-type':'application/json',...headers},body:body && JSON.stringify(body)});
  const config = await (await call('config')).json();
  assert.equal(config.publicKey.length,87);
  const body={alarms:[rule],subscription:sub};
  assert.equal((await call('sync',{},body)).status,401);
  assert.equal((await call('sync',{origin:'https://elsewhere.example'},body)).status,403);
  const {token} = await (await call('sync',{'X-Pusula-Enrollment':code},body)).json();
  assert.equal(token.length,64);
  const worker=await mf.getWorker();
  await worker.scheduled();
  price=110;
  await worker.scheduled();
  await worker.scheduled();
  await worker.scheduled();
  assert.equal(attempts,2);
  assert.equal(deliveries,1);
  const auth={authorization:'Bearer '+token};
  assert.deepEqual((await (await call('sync',auth,body)).json()).completed,['al_test']);
  assert.equal((await call('remove',auth,{})).status,200);
  assert.equal((await call('sync',auth,body)).status,410);
  // Telegram ve Discord: tarayıcı aboneliği olmayan ikinci cihaz
  const body2 = {alarms:[{id:'al_two',symbol:'BTCUSDT',level:200,op:'crossing_up',trigger:'once',expires:0}]};
  const second = await (await call('sync',{'X-Pusula-Enrollment':code},body2)).json();
  assert.deepEqual(second.channels,{push:false,telegram:false,discord:false});
  const auth2 = {authorization:'Bearer '+second.token};
  assert.equal((await call('test',auth2,{})).status,409);
  assert.equal((await call('channels',auth2,{discord:'https://evil.example/hook'})).status,400);
  const link = await (await call('telegram-link',auth2,{})).json();
  const linkCode = link.url.split('start=')[1];
  assert.ok(link.url.startsWith('https://t.me/pusula_test_bot?start='));
  updates.push({update_id:7,message:{text:'/start '+linkCode,chat:{id:4242,type:'private'}}});
  await worker.scheduled();
  assert.equal(sent.length,1);
  assert.equal((await (await call('sync',auth2,body2)).json()).channels.telegram,true);
  assert.equal((await (await call('channels',auth2,{discord:hook})).json()).channels.discord,true);
  const probe = await (await call('test',auth2,{})).json();
  assert.deepEqual(probe.results,{tg:true,dc:true});
  sent.length = hooks.length = 0;
  price=190;
  await worker.scheduled();
  price=210;
  await worker.scheduled();
  assert.equal(sent.length,1);
  assert.equal(hooks.length,1);
  assert.match(sent[0].text,/BTCUSDT · Fiyat 210/);
  await worker.scheduled();
  assert.equal(sent.length,1);
  assert.deepEqual((await (await call('sync',auth2,body2)).json()).completed,['al_two']);
  const sharedRule = {...rule,id:'al_shared_test',level:300,tf:'4s',status:'active',name:'Ortak test'};
  const signup = async (device,alarms=[])=>{
    const subscription = {...sub,endpoint:'https://fcm.googleapis.com/fcm/send/'+device};
    const res = await call('sync',{'X-Pusula-Enrollment':code},{alarms,subscription});
    assert.equal(res.status,200);
    return {authorization:'Bearer '+(await res.json()).token};
  };
  const desktop = await signup('desktop',[sharedRule]);
  const phone = await signup('phone');
  const outsider = await signup('other');
  assert.equal((await call('shared-list',{},{})).status,401);
  price=290;
  await worker.scheduled();
  const sharedCall = async (action,headers,body={},expected=200)=>{
    const res = await call('shared-'+action,headers,body);
    const data = await res.json();
    assert.equal(res.status,expected,JSON.stringify(data));
    return data;
  };
  const invite = await sharedCall('invite',desktop,{alarms:[sharedRule]});
  assert.match(invite.code,/^[A-Za-z0-9_-]{16}$/);
  assert.equal(invite.alarms[0].tf,'4s');
  assert.equal(invite.devices,1);
  assert.equal((await sharedCall('list',outsider)).group,null);
  assert.equal((await (await call('sync',desktop,{alarms:[sharedRule]})).json()).count,0,'Legacy alarm must not be delivered twice');
  const joined = await sharedCall('join',phone,{code:invite.code});
  assert.equal(joined.devices,2);
  assert.deepEqual(joined.alarms,invite.alarms);
  await sharedCall('join',outsider,{code:invite.code},404);
  await sharedCall('save',outsider,{group:invite.group,changes:[{id:sharedRule.id,rev:1,rule:null}]},409);
  const edit = {...sharedRule,name:'Telefondan düzenlendi'};
  const saved = await sharedCall('save',phone,{group:invite.group,changes:[{id:edit.id,rev:1,rule:edit}]});
  assert.equal(saved.alarms[0].rev,2);
  assert.equal((await sharedCall('list',desktop)).alarms[0].name,edit.name);
  await sharedCall('save',desktop,{group:invite.group,changes:[{id:edit.id,rev:1,rule:null}]},409);
  price=310;
  await worker.scheduled();
  await worker.scheduled();
  assert.deepEqual(sharedDeliveries.sort(),['desktop','phone'],'One push per device for a single qualifying event');
  const desktopAfter = await sharedCall('list',desktop);
  const phoneAfter = await sharedCall('list',phone);
  assert.equal(desktopAfter.alarms[0].status,'done');
  assert.equal(desktopAfter.alarms[0].fireCount,1);
  assert.equal(phoneAfter.alarms[0].status,'done');
  assert.deepEqual(desktopAfter.events,phoneAfter.events);
  assert.equal(desktopAfter.events.length,1);
  const remove = {group:invite.group,changes:[{id:edit.id,rev:desktopAfter.alarms[0].rev,rule:null}]};
  assert.deepEqual((await sharedCall('save',phone,remove)).alarms,[]);
  const leftover = await sharedCall('list',desktop);
  assert.deepEqual(leftover.alarms,[]);
  assert.equal(leftover.events.length,1);
  // A once-only threshold must ring even if the price is already past the level on its first check.
  const threshold = {...sharedRule,id:'al_threshold',op:'greater',level:300,tone:'siren',duration:5,pop:false};
  const pending = await sharedCall('save',desktop,{group:invite.group,changes:[{id:threshold.id,rev:0,rule:threshold}]});
  assert.equal(pending.alarms[0].status,'active');
  const previousPushes = sharedDeliveries.length;
  failPrimaryFeed = true;
  await worker.scheduled();
  failPrimaryFeed = false;
  assert.equal(fallbackChecks,1);
  const thresholdResult = await sharedCall('list',phone);
  assert.equal(thresholdResult.alarms[0].status,'done');
  const notification = thresholdResult.events.find(event=>event.id===threshold.id);
  assert.equal(notification.tone,'siren');
  assert.equal(notification.duration,5);
  assert.equal(notification.pop,false);
  assert.equal(thresholdResult.cronOnline,true);
  assert.equal(thresholdResult.feedOnline,true);
  assert.equal(sharedDeliveries.length,previousPushes+2);
  assert.equal((await sharedCall('leave',phone,{group:invite.group})).group,null);
  assert.equal((await sharedCall('list',desktop)).devices,1);
  console.log('Cloudflare fiyat geçişi, yeniden deneme, tek bildirim, cihaz silme, Telegram ve Discord kanalları başarılı.');
  console.log('Ortak liste, tek kullanımlık kod, yetkilendirme, düzenleme, iki cihaza tek bildirim ve ayırma başarılı.');
} finally { await mf.dispose(); }

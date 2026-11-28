import assert from 'node:assert/strict';
import {createECDH,randomBytes} from 'node:crypto';
import {Miniflare} from 'miniflare';

const code = randomBytes(32).toString('hex');
const keys = createECDH('prime256v1');
const sub = {endpoint:'https://fcm.googleapis.com/fcm/send/test',keys:{p256dh:keys.generateKeys().toString('base64url'),auth:randomBytes(16).toString('base64url')}};
const rule = {id:'al_test',symbol:'BTCUSDT',level:100,op:'crossing_up',trigger:'once',expires:0};
let price=90, deliveries=0, attempts=0, updates=[], sent=[], hooks=[];
const hook='https://discord.com/api/webhooks/123456789012345678/'+'a'.repeat(68);
const mf = new Miniflare({modules:true,scriptPath:'dist/worker.js',compatibilityDate:'2026-03-01',
  compatibilityFlags:['nodejs_compat'],durableObjects:{ALARMS:{className:'AlarmStore',useSQLite:true}},
  bindings:{DEVICE_ENROLLMENT_KEY:code,TELEGRAM_BOT_TOKEN:'1:test'},outboundService:async req => {
    const host = new URL(req.url).hostname;
    if (host==='data-api.binance.vision') return Response.json([{symbol:'BTCUSDT',price}]);
    if (host==='api.telegram.org') {
      if (req.url.endsWith('/getMe')) return Response.json({ok:true,result:{username:'pusula_test_bot'}});
      if (req.url.includes('/getUpdates')) return Response.json({ok:true,result:updates.splice(0)});
      sent.push(await req.json());
      return Response.json({ok:true});
    }
    if (host==='discord.com') { hooks.push(await req.json()); return new Response(null,{status:204}); }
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
  console.log('Cloudflare fiyat geçişi, yeniden deneme, tek bildirim, cihaz silme, Telegram ve Discord kanalları başarılı.');
} finally { await mf.dispose(); }

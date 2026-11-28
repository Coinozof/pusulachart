import assert from 'node:assert/strict';
import {createECDH,randomBytes} from 'node:crypto';
import {Miniflare} from 'miniflare';

const code = randomBytes(32).toString('hex');
const keys = createECDH('prime256v1');
const sub = {endpoint:'https://fcm.googleapis.com/fcm/send/test',keys:{p256dh:keys.generateKeys().toString('base64url'),auth:randomBytes(16).toString('base64url')}};
const rule = {id:'al_test',symbol:'BTCUSDT',level:100,op:'crossing_up',trigger:'once',expires:0};
let price=90, deliveries=0, attempts=0;
const mf = new Miniflare({modules:true,scriptPath:'dist/worker.js',compatibilityDate:'2026-03-01',
  compatibilityFlags:['nodejs_compat'],durableObjects:{ALARMS:{className:'AlarmStore',useSQLite:true}},
  bindings:{DEVICE_ENROLLMENT_KEY:code},outboundService:async req => {
    if (new URL(req.url).hostname==='data-api.binance.vision') return Response.json([{symbol:'BTCUSDT',price}]);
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
  console.log('Cloudflare fiyat geçişi, yeniden deneme, tek bildirim, cihaz silme başarılı.');
} finally { await mf.dispose(); }

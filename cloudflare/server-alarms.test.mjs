import assert from 'node:assert/strict';
import {createECDH,randomBytes} from 'node:crypto';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {Miniflare} from 'miniflare';

test('confirmed watchlist prices, one event, retries, and a private delayed lock test',async()=>{
  const enrollment=randomBytes(32).toString('hex'), minute=60_000;
  const close=Math.ceil(Date.now()/minute)*minute+3*minute;
  let gap=true, failPhone=true;
  const requests=new Map(), sent=[];
  const mf=new Miniflare({modules:true,scriptPath:'dist/worker.js',compatibilityDate:'2026-03-01',
    compatibilityFlags:['nodejs_compat'],durableObjects:{ALARMS:{className:'AlarmStore',useSQLite:true}},
    bindings:{DEVICE_ENROLLMENT_KEY:enrollment},outboundService:async req=>{
      const url=new URL(req.url);
      if (url.pathname==='/api/v3/klines') {
        const end=Number(url.searchParams.get('endTime')), symbol=url.searchParams.get('symbol');
        requests.set(symbol,(requests.get(symbol)||0)+1);
        const edge=Math.floor((end+1)/minute)*minute;
        return Response.json(Array.from({length:13},(_,i)=>{
          const t=edge-(12-i)*minute, price=t+minute>=close?130:80;
          return [t,price,price,price,price,5,t+minute-1];
        }).filter(row=>!(symbol==='ETHUSDT'&&gap&&row[0]===close-2*minute)));
      }
      if (url.hostname==='fcm.googleapis.com') {
        const device=url.pathname.split('/').at(-1);
        assert.equal(req.headers.get('Content-Encoding'),'aes128gcm');
        assert.ok((await req.arrayBuffer()).byteLength>100);
        sent.push(device);
        if (device==='phone'&&failPhone) {failPhone=false;return new Response(null,{status:503});}
        return new Response(null,{status:201});
      }
      throw Error('Unexpected outbound host '+url.hostname);
    }});
  try {
    const {origin}=await mf.ready, worker=await mf.getWorker();
    const post=async (action,body={},auth={},expected=200)=>{
      const response=await fetch(origin+'/api/alert-push/'+action,{method:'POST',
        headers:{Origin:'https://coinozof.github.io','Content-Type':'application/json',...auth},body:JSON.stringify(body)});
      const value=await response.json();
      assert.equal(response.status,expected,JSON.stringify(value));
      return value;
    };
    const enroll=async device=>{
      const ecdh=createECDH('prime256v1');
      const subscription={endpoint:'https://fcm.googleapis.com/fcm/send/'+device,
        keys:{p256dh:ecdh.generateKeys().toString('base64url'),auth:randomBytes(16).toString('base64url')}};
      const result=await post('sync',{alarms:[],subscription,deviceKind:device},{'X-Pusula-Enrollment':enrollment});
      return {Authorization:'Bearer '+result.token};
    };
    const desktop=await enroll('desktop'), phone=await enroll('phone');
    const personal=await post('shared-start',{},desktop);
    assert.ok(personal.group);
    assert.equal(personal.devices,1);
    assert.equal((await post('shared-start',{},desktop)).group,personal.group);
    const invite=await post('shared-invite',{},desktop);
    await post('shared-join',{code:invite.code},phone);
    const symbols=['BTCUSDT','ETHUSDT'];
    const changes=symbols.map((symbol,index)=>{
      const id='al_watch_'+index;
      return {id,rev:0,rule:{id,symbol,kind:'indicator',exchange:'BINANCE',market:'spot',tf:'1d',op:'crossing_up',
        study:{id:'price-close',version:1,input:{}},level:100,trigger:'bar_close',status:'active',channels:['phone'],expires:0,
        message:'{{ticker}} {{close}} {{time}}'}};
    });
    await post('shared-save',{group:personal.group,changes},desktop);
    await post('shared-save',{group:personal.group,changes:[{id:'al_wrong',rev:0,
      rule:{...changes[0].rule,id:'al_wrong',tf:'1A'}}]},desktop,400);
    const read=auth=>post('shared-list',{},auth);
    await worker.scheduled({scheduledTime:close-1});
    assert.equal((await read(phone)).events.length,0,'An unclosed candle triggered');
    assert.equal(sent.length,0);
    await Promise.all([worker.scheduled({scheduledTime:close}),worker.scheduled({scheduledTime:close})]);
    let snapshot=await read(phone);
    assert.equal(snapshot.events.length,1,'The incomplete ETH sample was skipped');
    assert.equal(snapshot.events[0].t,close);
    assert.match(snapshot.events[0].body,/BTCUSDT 130/);
    assert.deepEqual(snapshot.events[0].deliveries,[{channel:'push',status:'retry',count:1,attempts:1}]);
    assert.equal(snapshot.candleOnline,true);
    assert.deepEqual(sent,['phone'],'The close event targeted only the selected phone');
    gap=false;
    await worker.scheduled({scheduledTime:close+minute});
    snapshot=await read(desktop);
    assert.deepEqual(snapshot.events.map(item=>item.sym).sort(),symbols);
    const btc=snapshot.events.find(item=>item.sym==='BTCUSDT');
    assert.deepEqual(btc.deliveries,[{channel:'push',status:'accepted',count:1,attempts:2}]);
    assert.ok(snapshot.alarms.every(row=>row.fireCount===1));
    await worker.scheduled({scheduledTime:close+minute});
    assert.deepEqual(sent,['phone','phone','phone']);

    const testRequest=await post('test',{lockScreen:true},phone);
    assert.equal((await post('test',{lockScreen:true},phone)).scheduledAt,testRequest.scheduledAt);
    assert.equal((await read(desktop)).events.some(item=>item.mode==='test'),false);
    assert.equal((await read(phone)).events.find(item=>item.mode==='test').deliveries[0].status,'pending');
    await worker.scheduled({scheduledTime:testRequest.scheduledAt-1});
    assert.equal(sent.length,3);
    await worker.scheduled({scheduledTime:Math.max(testRequest.scheduledAt,close+2*minute)});
    assert.deepEqual(sent,['phone','phone','phone','phone']);
    assert.equal((await read(phone)).events.find(item=>item.mode==='test').deliveries[0].status,'accepted');
    assert.ok(requests.get('BTCUSDT')>=2 && requests.get('ETHUSDT')>=2);
    // Drive the production browser relay into the real worker with paired test devices.
    const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
    const start=html.indexOf('function radarRelayId('), end=html.indexOf('function syncTvaOpRows(',start);
    assert.ok(start>=0 && end>start);
    let delivery,alerts=[];
    const report=runInNewContext(html.slice(start,end)+'; deliverIndicatorAlarm',{
      alarmDeviceKind:()=> 'desktop', state:{set:{}}, pushToken:'fixture',pushConfig:{routedAlarms:true},
      sharedGroup:personal.group,showPushStatus:text=>alerts.push(text),
      pushApi:(...args)=>(delivery=post(...args,desktop))
    });
    const deliver=id=>report({id,name:'AVWAP-3XG Test Et',sym:'BTCUSDT.P',tf:'30d',
      notify:{routes:['phone'],sound:false}},'Test Et',100,Date.now(),{radarRelay:true});
    deliver('aisim_test_z_b1_BTCUSDT.P_123');
    assert.deepEqual(await delivery,{sent:1,failed:0});
    deliver('close_aisim_test_z');
    assert.deepEqual(await delivery,{sent:1,failed:0});
    assert.deepEqual(alerts,[]);
    assert.deepEqual(sent.slice(4),['phone','phone']);

  } finally { await mf.dispose(); }
});

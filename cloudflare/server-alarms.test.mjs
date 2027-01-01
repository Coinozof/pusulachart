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

test('REV-CZF USD-M confirmed label reaches a paired phone with no page computing it; futures price is not spot',async()=>{
  const {revCzfSignals,REV_VERSION}=await import('./rev-czf-generated.mjs');
  const data=JSON.parse(readFileSync(new URL('../tests/czf-btc-30m-dec20.json',import.meta.url)));
  const step=data.step;
  const candles=data.bars.map(([open,high,low,close,volume],i)=>({openTime:data.start+i*step,closeTime:data.start+(i+1)*step,open,high,low,close,volume}));
  const settings={'RBB pivot sağ/sol mum':6};
  const labels=revCzfSignals(candles,settings,'30','BTCUSDT.P');
  const index=labels.findLastIndex((s,i)=>s&&i>120);
  assert.ok(index>120);
  const expected=labels[index]&1?'AL':'SAT';
  // Whole UTC day shift keeps the 30m daily-tier state unchanged and places
  // the test signal after server rule enrollment, with no future bars.
  const target=candles[index].closeTime;
  const shift=Math.ceil((Date.now()+step-target)/86400000)*86400000;
  const close=target+shift;
  const enrollment=randomBytes(32).toString('hex'),sent=[];
  const mf=new Miniflare({modules:true,scriptPath:'dist/worker.js',compatibilityDate:'2026-03-01',compatibilityFlags:['nodejs_compat'],
    durableObjects:{ALARMS:{className:'AlarmStore',useSQLite:true}},bindings:{DEVICE_ENROLLMENT_KEY:enrollment},outboundService:async req=>{
      const url=new URL(req.url);
      if(url.pathname==='/fapi/v1/klines'){
        assert.equal(url.searchParams.get('symbol'),'BTCUSDT');assert.equal(url.searchParams.get('interval'),'30m');
        const end=Number(url.searchParams.get('endTime'));
        return Response.json(candles.map(c=>[c.openTime+shift,c.open,c.high,c.low,c.close,c.volume,c.closeTime+shift-1]).filter(r=>r[6]<=end));
      }
      if(url.pathname==='/fapi/v1/ticker/price')return Response.json([{symbol:'BTCUSDT',price:'105'}]);
      if(url.hostname==='fcm.googleapis.com'){sent.push(url.pathname.split('/').at(-1));return new Response(null,{status:201});}
      throw Error('Unexpected source '+url.hostname+url.pathname);
    }});
  try{
    const {origin}=await mf.ready,worker=await mf.getWorker();
    const post=async(action,body,auth={})=>{
      const r=await fetch(origin+'/api/alert-push/'+action,{method:'POST',headers:{Origin:'https://coinozof.github.io','Content-Type':'application/json',...auth},body:JSON.stringify(body)});
      const value=await r.json();assert.equal(r.status,200,JSON.stringify(value));return value;
    };
    const enroll=async device=>{
      const ecdh=createECDH('prime256v1'),subscription={endpoint:'https://fcm.googleapis.com/fcm/send/'+device,keys:{p256dh:ecdh.generateKeys().toString('base64url'),auth:randomBytes(16).toString('base64url')}};
      const result=await post('sync',{alarms:[],subscription,deviceKind:device},{'X-Pusula-Enrollment':enrollment});
      return {Authorization:'Bearer '+result.token};
    };
    const phone=await enroll('phone'),desk=await enroll('desktop');
    const group=(await post('shared-start',{},desk)).group,invite=await post('shared-invite',{},desk);
    await post('shared-join',{code:invite.code},phone);
    const common={symbol:'BTCUSDT.P',tf:'30d',status:'active',channels:['phone'],expires:0};
    await post('shared-save',{group,changes:[
      {id:'al_rev_server',rev:0,rule:{...common,id:'al_rev_server',kind:'indicator',exchange:'BINANCE',market:'usdm',study:{id:'rev-czf',version:REV_VERSION,input:{direction:'either',settings}},trigger:'bar_close',name:'LONG veya SHORT (tek alarm)',message:'{{signal}} {{ticker}}'}},
      {id:'al_usdm_price',rev:0,rule:{...common,id:'al_usdm_price',op:'greater',level:100,trigger:'once',message:'{{ticker}} {{close}}'}}
    ]},desk);
    await worker.scheduled({scheduledTime:close});
    const snapshot=await post('shared-list',{},phone);
    const event=snapshot.events.find(e=>e.sym==='BTCUSDT.P'&&e.t===close&&e.body.includes(expected));
    assert.ok(event,JSON.stringify(snapshot.events));assert.equal(event.title,'AL veya SAT (tek alarm)');assert.match(event.body,new RegExp(expected+' BTCUSDT\\.P'));
    assert.ok(snapshot.events.some(e=>e.body==='BTCUSDT.P 105'));
    assert.ok(sent.length>=2);assert.ok(sent.every(device=>device==='phone'));
    const before=sent.length;await worker.scheduled({scheduledTime:close});assert.equal(sent.length,before);
  }finally{await mf.dispose();}
});

test('profile enrollment validates session, links phone and desktop, preserves isolated accounts and sends server alarm',async()=>{
  const accountA={handle:'test_alpha',token:'a'.repeat(64)},accountB={handle:'test_beta',token:'b'.repeat(64)};
  const proofId={'test_alpha':'1'.repeat(32),'test_beta':'2'.repeat(32)}, sent=[];
  const minute=60_000,close=Math.ceil(Date.now()/minute)*minute+3*minute;
  const mf=new Miniflare({modules:true,scriptPath:'dist/worker.js',compatibilityDate:'2026-03-01',compatibilityFlags:['nodejs_compat'],
    durableObjects:{ALARMS:{className:'AlarmStore',useSQLite:true}},serviceBindings:{ACCOUNT_AUTH:async req=>{
      const data=await req.json(),proof=data.handle===accountA.handle?accountA:data.handle===accountB.handle?accountB:null;
      assert.equal(req.headers.get('Origin'),'https://coinozof.github.io');assert.equal(data.action,'session');
      return proof&&req.headers.get('Authorization')==='Bearer '+proof.token?Response.json({account:{handle:data.handle,id:proofId[data.handle]}}):Response.json({error:'expired'},{status:401});
    }},outboundService:async req=>{
      const url=new URL(req.url);
      if(url.pathname==='/api/v3/klines'){
        const edge=Math.floor((Number(url.searchParams.get('endTime'))+1)/minute)*minute;
        return Response.json(Array.from({length:20},(_,i)=>{const t=edge-(20-i)*minute,px=t+minute>=close?130:80;return [t,px,px,px,px,5,t+minute-1]}));
      }
      if(url.hostname==='fcm.googleapis.com'){assert.equal(req.headers.get('Content-Encoding'),'aes128gcm');sent.push(url.pathname);return new Response(null,{status:201});}
      throw Error('Unexpected host '+url.hostname);
    }});
  try{
    const {origin}=await mf.ready,worker=await mf.getWorker();
    const post=async(action,body={},token=null,status=200)=>{
      const r=await fetch(origin+'/api/alert-push/'+action,{method:'POST',headers:{Origin:'https://coinozof.github.io','Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});const data=await r.json();assert.equal(r.status,status,JSON.stringify(data));return data;
    };
    const config=await (await fetch(origin+'/api/alert-push/config')).json();assert.equal(config.accountEnrollment,true);
    await post('sync',{alarms:[],account:{...accountA,token:'c'.repeat(64)},deviceKind:'desktop'},null,401);
    const desktop=await post('sync',{alarms:[],account:accountA,deviceKind:'desktop'});
    assert.ok(desktop.accountLinked&&desktop.group);assert.equal(desktop.channels.push,false);
    const ecdh=createECDH('prime256v1'),subscription={endpoint:'https://fcm.googleapis.com/fcm/send/profile-phone',keys:{p256dh:ecdh.generateKeys().toString('base64url'),auth:randomBytes(16).toString('base64url')}};
    const phone=await post('sync',{alarms:[],account:accountA,deviceKind:'phone',subscription});
    assert.equal(phone.group,desktop.group);assert.ok(phone.channels.phone);
    const oth=await post('sync',{alarms:[],account:accountB,deviceKind:'desktop'});assert.notEqual(oth.group,desktop.group);
    await post('sync',{alarms:[],account:accountB,deviceKind:'desktop'},desktop.token,409);
    const rule={id:'al_profile_watch',symbol:'BTCUSDT',kind:'indicator',exchange:'BINANCE',market:'spot',tf:'1d',op:'crossing_up',study:{id:'price-close',version:1,input:{}},level:100,trigger:'bar_close',status:'active',channels:['phone'],expires:0};
    const saved=await post('shared-save',{group:desktop.group,changes:[{id:rule.id,rev:0,rule}]},desktop.token);
    assert.equal(saved.alarms.length,1);assert.equal((await post('shared-list',{},phone.token)).alarms[0].id,rule.id);
    assert.equal((await post('shared-list',{},oth.token)).alarms.length,0);
    await worker.scheduled({scheduledTime:close-60000});await worker.scheduled({scheduledTime:close});
    assert.deepEqual(sent,['/fcm/send/profile-phone']);
    // Removing delivery devices does not erase profile alarms.
    await post('remove',{},desktop.token);await post('remove',{},phone.token);
    const relink=await post('sync',{alarms:[],account:accountA,deviceKind:'desktop'});
    assert.equal(relink.group,desktop.group);
    assert.equal((await post('shared-list',{},relink.token)).alarms.length,1);
  }finally{await mf.dispose();}
});

test('RBB notification display leaves engine fields, saved templates, custom text and event identity intact', async()=>{
  const {IndicatorAlarms}=await import('./indicator-alarms.mjs');
  const {findIndicatorStudy}=await import('./indicator-library.mjs');
  const {REV_VERSION}=await import('./rev-czf-generated.mjs');
  const study=findIndicatorStudy({id:'rev-czf',version:REV_VERSION});
  const send=(mask,name,message)=>{
    const rule={id:'rev_old',symbol:'BTCUSDT.P',tf:'30d',createdAt:10,trigger:'bar_close',name,message,
      study:{id:'rev-czf',version:REV_VERSION,input:{direction:'either',settings:{}}}};
    const before=structuredClone(rule),emitted=[];
    const fake={sql:{exec(){}},shared:{storage:{transactionSync:fn=>fn()},
      one:()=>({rev:3,status:'active',state:'{}'}),recordEvent:(_group,_id,_at,json)=>emitted.push(JSON.parse(json))},
      enqueue:(_group,_rule,msg)=>assert.deepEqual(JSON.parse(JSON.stringify(msg)),emitted[0])};
    IndicatorAlarms.prototype.apply.call(fake,{rule,study,rev:3,id:rule.id,group_id:'fixture'},
      [{closeTime:10},{closeTime:20,close:105}], [0,mask],21);
    assert.deepEqual(rule,before);
    assert.equal(study.fields(mask,rule).signal,mask===1?'LONG':'SHORT');
    assert.equal(emitted[0].eventId,'rev_old:3:20');
    return [emitted[0].title,emitted[0].body];
  };
  assert.deepEqual(send(1,'Long','LONG | {{ticker}} | {{interval}} | Kapanış: {{close}}'),['AL','AL | BTCUSDT.P | 30d | Kapanış: 105']);
  assert.deepEqual(send(2,'SH',''),['SAT','SAT | BTCUSDT.P | 30d | Kapanış: 105']);
  assert.deepEqual(send(2,'Özel LONG','Özel not LONG · {{signal}}'),['Özel LONG','Özel not LONG · SAT']);
});

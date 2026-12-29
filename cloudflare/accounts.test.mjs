import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {Miniflare} from 'miniflare';

const origin='https://coinozof.github.io';
const password=randomBytes(18).toString('hex');
const fixture={handle:'Deniz_01',name:'Deniz',color:'#00aacc',device:'Tablet',password};

test('Account registration, isolated devices and revocation in workerd', async t=>{
  const mf=new Miniflare({modules:true,scriptPath:'accounts.mjs',compatibilityDate:'2026-03-01',
    compatibilityFlags:['nodejs_compat'],bindings:{APP_ORIGIN:origin},
    durableObjects:{ACCOUNTS:{className:'AccountStore',useSQLite:true}}});
  t.after(()=>mf.dispose());
  const endpoint=(await mf.ready).origin+'/v1/account';
  const send=(action,data={},token,site=origin)=>fetch(endpoint,{method:'POST',
    headers:{Origin:site,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
    body:JSON.stringify({handle:fixture.handle,action,...data})});
  async function call(action,values,token,status=200) {
    const response=await send(action,values,token);
    assert.equal(response.headers.get('access-control-allow-origin'),origin);
    assert.match(response.headers.get('cache-control'),/no-store/);
    const result=await response.json();
    assert.equal(response.status,status,result.error||'unexpected response');
    assert.doesNotMatch(JSON.stringify(result),/verifier|passwordHash|salt|"hash"/);
    return result;
  }
  assert.equal((await send('session',{},null,'https://invalid.example')).status,403);
  assert.equal((await fetch(endpoint,{method:'OPTIONS',headers:{origin}})).status,204);
  await call('session',{},null,401);
  await call('register',{...fixture,password:'short'},null,400);
  await call('register',{...fixture,handle:'###'},null,400);
  const results=await Promise.all([send('register',fixture),send('register',{...fixture,handle:'deniz_01'})]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
  const first=await results.find(r=>r.ok).json();
  assert.match(first.token,/^[a-f0-9]{64}$/);
  await call('login',{...fixture,password:password+'X'},null,403);
  const second=await call('login',{...fixture,device:'Bilgisayar',handle:'DENIZ_01'});
  assert.equal(second.devices.length,2);
  assert.equal(second.account.id,first.account.id);
  assert.notEqual(first.token,second.token);
  const other=await call('register',{...fixture,handle:'ayri_kisi'});
  assert.notEqual(first.account.id,other.account.id);
  await call('session',{handle:'ayri_kisi'},first.token,401);
  await call('session',{},other.token,401);
  await call('profile',{name:'Ada',color:'#0088ff'},first.token);
  assert.equal((await call('session',{},second.token)).account.name,'Ada');
  assert.equal((await call('session',{handle:'ayri_kisi'},other.token)).account.name,fixture.name);
  await call('revoke',{id:second.devices.find(d=>!d.current).id},second.token);
  await call('session',{},first.token,401);
  assert.equal((await call('session',{},second.token)).devices.length,1);
  const nextPassword=randomBytes(16).toString('hex');
  await call('password',{password,nextPassword},second.token);
  await call('session',{},second.token,401);
  await call('login',fixture,null,403);
  const third=await call('login',{...fixture,password:nextPassword});
  const fourth=await call('login',{...fixture,password:nextPassword});
  await call('logoutAll',{},third.token);
  for(const s of [third,fourth]) await call('session',{},s.token,401);
  const fifth=await call('login',{...fixture,password:nextPassword});
  await call('delete',{password},fifth.token,403);
  await call('delete',{password:nextPassword},fifth.token);
  await call('session',{},fifth.token,401);
  await call('login',{...fixture,password:nextPassword},null,403);
  await call('logout',{handle:'ayri_kisi'},other.token);
  await call('session',{handle:'ayri_kisi'},other.token,401);
});

test('Request limits and input checks',async t=>{
  const mf=new Miniflare({modules:true,scriptPath:'accounts.mjs',compatibilityDate:'2026-03-01',
    compatibilityFlags:['nodejs_compat'],bindings:{APP_ORIGIN:origin},
    durableObjects:{ACCOUNTS:{className:'AccountStore',useSQLite:true}}});
  t.after(()=>mf.dispose());
  const url=(await mf.ready).origin+'/v1/account';
  const post=(body,headers={})=>fetch(url,{method:'POST',headers:{origin,'Content-Type':'application/json',...headers},body});
  assert.equal((await post('{')).status,400);
  assert.equal((await post('x'.repeat(4097))).status,400);
  assert.equal((await post('{}',{'Content-Type':'text/plain'})).status,415);
  const create=await post(JSON.stringify({...fixture,action:'register'}));
  assert.equal(create.status,200);
  const {token}=await create.json();
  const auth={Authorization:'Bearer '+token};
  assert.equal((await post(JSON.stringify({...fixture,action:'profile',color:'bad'}),auth)).status,400);
  const badLogin=JSON.stringify({...fixture,action:'login',password:password+'?'});
  for(let i=0;i<8;i++) assert.equal((await post(badLogin)).status,403);
  assert.equal((await post(badLogin)).status,429);
  assert.equal((await post(JSON.stringify({handle:fixture.handle,action:'session'}),auth)).status,200);
});

test('Exercise the release check and remove its temporary account in workerd', async t=>{
  const { verifyAccounts } = await import('./accounts.verify.mjs');
  const mf = new Miniflare({modules:true,scriptPath:'accounts.mjs',compatibilityDate:'2026-03-01',
    compatibilityFlags:['nodejs_compat'],bindings:{APP_ORIGIN:origin},
    durableObjects:{ACCOUNTS:{className:'AccountStore',useSQLite:true}}});
  t.after(()=>mf.dispose());
  await verifyAccounts((url,opts)=>mf.dispatchFetch(url,opts));
});

test('Account workspaces sync across sessions, reject stale writes and do not outlive an account',async t=>{
  const mf=new Miniflare({modules:true,scriptPath:'accounts.mjs',compatibilityDate:'2026-03-01',
    compatibilityFlags:['nodejs_compat'],bindings:{APP_ORIGIN:origin},
    durableObjects:{ACCOUNTS:{className:'AccountStore',useSQLite:true}}});
  t.after(()=>mf.dispose());
  const url=(await mf.ready).origin+'/v1/account';
  const call=async (action,token,values={},expected=200)=>{
    const response=await mf.dispatchFetch(url+(action.startsWith('workspace')?'/workspace':''),{
      method:'POST',headers:{origin,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
      body:JSON.stringify({action,handle:fixture.handle,...values})
    });
    const data=await response.json();
    assert.equal(response.status,expected,JSON.stringify(data));
    return data;
  };
  const desktop=await call('register',null,fixture);
  const phone=await call('login',null,{...fixture,device:'Telefon'});
  const stranger=await call('register',null,{...fixture,handle:'foreign'});
  await call('workspaceGet',null,{},401);
  await call('workspaceGet',stranger.token,{},401);
  await call('workspaceJournalGet',stranger.token,{},401);
  await call('workspaceJournalGet',null,{},401);
  await call('workspaceBotStatus',stranger.token,{},401);
  const archiveId='a'.repeat(64);
  const reportSummary={name:'Strateji A',symbol:'ETHUSDT',label:'Günlük',from:1,to:2,count:0};
  const gzip=gzipSync(JSON.stringify({runId:archiveId,package:{runId:archiveId},trades:[]})).toString('base64');
  assert.deepEqual(await call('workspaceArchiveList',phone.token),{reports:[]});
  await call('workspaceArchivePut',desktop.token,{id:archiveId,summary:reportSummary,gzip:'not-a-report'},400);
  await call('workspaceArchivePut',desktop.token,{id:archiveId,summary:reportSummary,gzip});
  const archiveList=(await call('workspaceArchiveList',phone.token)).reports;
  assert.equal(archiveList[0].runId,archiveId);
  assert.equal(archiveList[0].symbol,'ETHUSDT');
  assert.deepEqual(await call('workspaceArchiveGet',phone.token,{id:archiveId}),{gzip});
  await call('workspaceArchiveGet',phone.token,{id:archiveId,handle:'foreign'},401);
  await call('workspaceArchiveGet',stranger.token,{id:archiveId,handle:'foreign'},404);

  assert.deepEqual(await call('workspaceBotStatus',phone.token),{at:null,fresh:false,bots:[]});
  const bot={id:'rad_test',name:'Masaüstü taraması',type:'AVWAP-3X',status:'active',
    lastCheckAt:Date.now()-1000,matches:1,symbols:['ETHUSDT']};
  await call('workspaceBotReport',desktop.token,{bots:[{...bot,matches:-1}]},400);
  const published=await call('workspaceBotReport',desktop.token,{bots:[{...bot,hookUrl:'private-device-value'}]});
  assert.deepEqual(await call('workspaceBotStatus',phone.token),{at:published.at,fresh:true,bots:[bot]});
  assert.deepEqual(await call('workspaceBotStatus',stranger.token,{handle:'foreign'}),{at:null,fresh:false,bots:[]});
  const stamp=Date.now(), health={asOf:stamp,total:3,fresh:2,missing:1,lastAt:stamp-100};
  await call('workspaceBotReport',desktop.token,{bots:[bot],health:{...health,total:1}},400);
  await call('workspaceBotReport',desktop.token,{bots:[bot],health:{...health,lastAt:stamp+1}},400);
  const checked=await call('workspaceBotReport',desktop.token,{bots:[bot],health:{...health,positions:'never exported'}});
  assert.deepEqual(await call('workspaceBotStatus',phone.token),{at:checked.at,fresh:true,bots:[bot],health});
  assert.deepEqual(await call('workspaceBotStatus',stranger.token,{handle:'foreign'}),{at:null,fresh:false,bots:[]});
  await call('workspaceBotReport',phone.token,{bots:[{...bot,name:'Duplicate'}]},409);
  await call('workspaceBotStop',phone.token);
  assert.equal((await call('workspaceBotStatus',phone.token)).fresh,true);

  // Phone-to-desktop and desktop-to-phone REV states are independent of
  // workspace revisions. No account or device secrets may be returned.
  assert.deepEqual(await call('workspaceRevRuntime',desktop.token),{states:{desktop:null,mobile:null}});
  const mobileRev={phase:'running',sessionStart:Date.now()-1000,symbols:['BTCUSDT'],frame:'1d',strategy:'rev75',open:1,closed:2,long:1,short:0,net:12.34,cash:1012.34,initialCash:1000};
  await call('workspaceRevRuntime',phone.token,{kind:'mobile',report:{...mobileRev,long:3}},400);
  const mobileReport=await call('workspaceRevRuntime',phone.token,{kind:'mobile',report:{...mobileRev,privateSecret:'must not return'}});
  assert.equal(mobileReport.states.mobile.phase,'running');
  const readOnDesktop=await call('workspaceRevRuntime',desktop.token);
  assert.equal(readOnDesktop.states.mobile.net,12.34);assert.deepEqual(readOnDesktop.states.mobile.symbols,['BTCUSDT']);
  assert.equal(readOnDesktop.states.mobile.privateSecret,undefined);assert.equal(readOnDesktop.states.desktop,null);
  await call('workspaceRevRuntime',desktop.token,{kind:'desktop',report:{...mobileRev,symbols:['ETHUSDT'],frame:'4h',net:0,open:0,long:0,closed:0}});
  assert.equal((await call('workspaceRevRuntime',phone.token)).states.desktop.frame,'4h');
  await call('workspaceRevRuntime',desktop.token,{kind:'mobile',report:{...mobileRev,sessionStart:mobileRev.sessionStart-1000,phase:'stopped'}},409);
  assert.equal((await call('workspaceRevRuntime',desktop.token)).states.mobile.phase,'running');
  assert.deepEqual(await call('workspaceRevRuntime',stranger.token,{handle:'foreign'}),{states:{desktop:null,mobile:null}});
  await call('workspaceRevRuntime',stranger.token,{},401);
  await call('workspaceRevRuntime',phone.token,{kind:'mobile',report:{...mobileRev,phase:'stopped'}});
  assert.equal((await call('workspaceRevRuntime',desktop.token)).states.mobile.phase,'stopped');

  assert.deepEqual(await call('workspaceGet',phone.token),{revision:0,at:null,data:null});
  const chart='pusula_terminal_v5';
  const initial={[chart]:JSON.stringify({symKey:'ETHUSDT',alarms:[],favLists:[]})};
  assert.equal((await call('workspaceSave',desktop.token,{revision:0,data:initial})).revision,1);
  assert.deepEqual((await call('workspaceGet',phone.token)).data,initial);
  assert.ok(!Object.hasOwn(await call('workspaceGet',phone.token,{revision:1}),'data'));
  assert.deepEqual((await call('workspaceGet',stranger.token,{handle:'foreign'})).data,null);
  await call('workspaceSave',phone.token,{revision:1,data:{'pusula.push.token':'"forbidden"'}},400);
  await call('workspaceSave',phone.token,{revision:1,data:{[chart]:'{"__proto__":{}}'}},400);
  await call('workspaceSave',phone.token,{revision:1,data:{[chart]:'{"alarms":[{"notify":{"hookUrl":"private"}}]}'}},400);
  await call('workspaceSave',phone.token,{revision:1,data:{[chart]:JSON.stringify({oversize:'x'.repeat(4*1024*1024)})}},413);
  const values=[{[chart]:'{"symKey":"BTCUSDT"}'},{[chart]:'{"symKey":"SOLUSDT"}'}];
  const response=await Promise.all([desktop,phone].map((device,i)=>fetch(url+'/workspace',{
    method:'POST',headers:{origin,'Content-Type':'application/json',Authorization:'Bearer '+device.token},
    body:JSON.stringify({action:'workspaceSave',handle:fixture.handle,revision:1,data:values[i]})
  })));
  assert.deepEqual(response.map(r=>r.status).sort(),[200,409]);
  assert.equal((await call('workspaceRestore',phone.token,{revision:2,version:1})).revision,3);
  assert.deepEqual((await call('workspaceGet',desktop.token)).data,initial);
  assert.deepEqual((await call('workspaceHistory',desktop.token)).versions.map(item=>item.revision),[3,2,1]);
  const large={...initial,'pusula.chart-preset.v1.large-fixture':JSON.stringify({kind:'layout',data:'ü'.repeat(1700*1024)+'🧭'.repeat(4000)})};
  assert.equal((await call('workspaceSave',desktop.token,{revision:3,data:large})).revision,4);
  assert.deepEqual((await call('workspaceGet',phone.token)).data,large);
  const quick=await call('workspaceJournalGet',phone.token);
  assert.deepEqual(Object.keys(quick).sort(),['at','journal','revision','timezone']);
  assert.equal(quick.revision,4);assert.deepEqual(quick.journal,[]);
  assert.deepEqual(await call('workspaceJournalGet',phone.token,{revision:4}),{revision:4,at:quick.at});
  assert.ok(!Object.hasOwn(await call('workspaceGet',phone.token,{revision:4}),'data'));
  await call('workspaceSave',phone.token,{revision:4,data:{[chart]:JSON.stringify({oversize:'x'.repeat(4*1024*1024)})}},413);
  assert.deepEqual((await call('workspaceGet',phone.token)).data,large);
  assert.equal((await call('workspaceRestore',desktop.token,{revision:4,version:1})).revision,5);
  assert.deepEqual((await call('workspaceGet',phone.token)).data,initial);
  assert.equal((await call('workspaceRestore',phone.token,{revision:5,version:4})).revision,6);
  assert.deepEqual((await call('workspaceGet',desktop.token)).data,large);
  await call('revoke',desktop.token,{id:(await call('session',desktop.token)).devices.find(d=>!d.current).id});
  await call('workspaceGet',phone.token,{},401);
  await call('workspaceBotStop',desktop.token);
  assert.deepEqual(await call('workspaceBotStatus',desktop.token),{at:null,fresh:false,bots:[]});
  await call('workspaceBotReport',desktop.token,{bots:[bot]});
  await call('delete',desktop.token,{password});
  await call('workspaceGet',desktop.token,{},401);
  const reRegistration=await call('register',null,fixture);
  assert.notEqual(reRegistration.account.id,desktop.account.id);
  assert.equal((await call('workspaceGet',reRegistration.token)).revision,0);
  assert.deepEqual(await call('workspaceBotStatus',reRegistration.token),{at:null,fresh:false,bots:[]});
  assert.deepEqual(await call('workspaceRevRuntime',reRegistration.token),{states:{desktop:null,mobile:null}});
  assert.deepEqual(await call('workspaceArchiveList',reRegistration.token),{reports:[]});
});

test('bounded account pilot runs on an alarm without either browser and never changes the journal',async t=>{
  let quotes=0;
  const mf=new Miniflare({modules:true,scriptPath:'accounts.mjs',compatibilityDate:'2026-03-01',
    compatibilityFlags:['nodejs_compat'],bindings:{APP_ORIGIN:origin,AVWAP_PILOT_HANDLE_HASH:'1f9d653d0040bf9820b21df9c7119198aefd9d5626294e5dd2cd79201e31c795'},
    durableObjects:{ACCOUNTS:{className:'AccountStore',useSQLite:true}},
    outboundService:async req=>{
      assert.equal(req.url,'https://fapi.binance.com/fapi/v1/ticker/bookTicker');
      assert.equal(req.method,'GET');
      assert.equal(req.headers.get('Authorization'),null);
      ++quotes;
      return Response.json([{symbol:'BTCUSDT',bidPrice:'102',askPrice:'103',time:Date.now()}]);
    }});
  t.after(()=>mf.dispose());
  const url=(await mf.ready).origin+'/v1/account';
  async function call(action,token,values={},expected=200) {
    const response=await mf.dispatchFetch(url+(action.startsWith('workspace')?'/workspace':''),{
      method:'POST',headers:{origin,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
      body:JSON.stringify({action,handle:fixture.handle,...values})});
    assert.equal(response.status,expected);
    return response.json();
  }
  const desktop=await call('register',null,fixture), phone=await call('login',null,{password,device:'Phone'});
  const stranger=await call('register',null,{...fixture,handle:'pilot_foreign'});
  assert.equal((await call('workspacePilotStatus',desktop.token)).pilot,null);
  await call('workspacePilotStatus',null,{},401);
  await call('workspacePilotStart',stranger.token,{handle:'pilot_foreign'},403);
  await call('workspacePilotStart',desktop.token,{},409);
  const chart='pusula_terminal_v5', row={id:'aisim_example',source:'ai_sim',botTag:'AVWAP-3X',
    sym:'BTCUSDT.P',side:'LONG',status:'open',stop:90,target:101,qty:3,entry:100};
  const seeded={[chart]:JSON.stringify({journal:[row]})};
  await call('workspaceSave',desktop.token,{revision:0,data:seeded});
  const p=(await call('workspacePilotStart',desktop.token)).pilot;
  assert.equal(p.revision,1);
  assert.equal(p.until-p.startedAt,48*3600*1000);
  assert.equal(p.rows[0].qty,undefined);
  // No read/poll from a browser is required to trigger the sample.
  for(let i=0;i<40 && !quotes;i++) await new Promise(r=>setTimeout(r,75));
  assert.equal(quotes,1);
  let done;
  for(let i=0;i<40;i++){
    done=(await call('workspacePilotStatus',phone.token)).pilot;
    if(done.state==='observed') break;
    await new Promise(r=>setTimeout(r,50));
  }
  assert.equal(done.rows[0].first.outcome,'target');
  assert.equal(done.rows[0].first.quality,'initial');
  assert.equal(done.rows[0].first.observed,102);
  assert.deepEqual((await call('workspaceGet',phone.token)).data,seeded);
  await call('workspacePilotStart',desktop.token,{},409);
  const closed={[chart]:JSON.stringify({journal:[{...row,status:'closed',reason:'target',exit:102.2,t:Date.now()}]})};
  await call('workspaceSave',desktop.token,{revision:1,data:closed});
  const comparison=await call('workspacePilotCompare',phone.token);
  assert.equal(comparison.comparison.revision,2);
  assert.equal(comparison.pilot.rows[0].desktop.price,102.2);
  await call('delete',desktop.token,{password});
  await call('workspacePilotStatus',phone.token,{},401);
});

test('pilot quote rules preserve gaps, use the right book side and only retain the first hit',async()=>{
  const {seedPilotRows,observePilot,pilotQuotes}=await import('./exit-pilot.mjs');
  const now=1_800_000_000_000;
  const row={id:'good',source:'ai_sim',botTag:'AVWAP-3X',sym:'ETHUSDT.P',side:'SHORT',status:'open',stop:105,target:90};
  const seeds=seedPilotRows([{...row,id:'spot',sym:'ETHUSDT'},{...row,id:'live',source:'paper'},
    row,row,...Array.from({length:12},(_,i)=>({...row,id:'ok_'+i}))]);
  assert.equal(seeds.length,8);
  assert.equal(seeds[0].id,'good');
  const source=await pilotQuotes(async(location,opts)=>{
    assert.equal(opts.method,'GET');
    return Response.json([{symbol:'ETHUSDT',bidPrice:104,askPrice:106,time:now-100},
      {symbol:'XRPUSDT',bidPrice:0.5,askPrice:0.51,time:now-5001},
      {symbol:'AAVEUSDT',bidPrice:101,askPrice:100,time:now-1}]);
  },()=>now);
  assert.deepEqual([...source.quotes.keys()],['ETHUSDT']);
  const initial={state:'running',rows:[seeds[0]],polls:0,lastValidAt:null};
  const ready=observePilot(initial,{status:200,quotes:new Map([['ETHUSDT',{t:now,bid:100,ask:101}]])},now);
  const gap=observePilot(ready,{status:503,quotes:new Map()},now+20000);
  assert.equal(gap.rows[0].first,null);
  assert.equal(gap.rows[0].misses,1);
  const recovered=observePilot(gap,{status:200,quotes:new Map([['ETHUSDT',{t:now+50000,bid:104,ask:106}]])},now+50000);
  assert.equal(recovered.rows[0].first.quality,'gap');
  assert.equal(recovered.rows[0].first.outcome,'stop');
  assert.equal(recovered.rows[0].first.observed,106);
  assert.deepEqual(observePilot(recovered,source,now+60000).rows[0].first,recovered.rows[0].first);
});

test('desktop and phone AVWAP status are account scoped and independent of journal revisions',async t=>{
  const mf=new Miniflare({modules:true,scriptPath:'accounts.mjs',compatibilityDate:'2026-03-01',
    compatibilityFlags:['nodejs_compat'],bindings:{APP_ORIGIN:origin},
    durableObjects:{ACCOUNTS:{className:'AccountStore',useSQLite:true}}});
  t.after(()=>mf.dispose());
  const url=(await mf.ready).origin+'/v1/account';
  const send=async(action,values={},token,expected=200)=>{
    const res=await fetch(url+(action.startsWith('workspace')?'/workspace':''),{
      method:'POST',headers:{origin,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},
      body:JSON.stringify({action,handle:'runtime_device',...values})});
    assert.equal(res.status,expected); return res.json();
  };
  const desktop=await send('register',{...fixture,handle:'runtime_device',device:'Desktop'});
  const phone=await send('login',{password,device:'Phone'});
  await send('workspaceAvwapRuntime',{},null,401);
  await send('workspaceAvwapRuntime',{kind:'mobile',phase:'arbitrary'},phone.token,400);
  let {states}=await send('workspaceAvwapRuntime',{kind:'desktop',phase:'running'},desktop.token);
  assert.equal(states.desktop.phase,'running');
  assert.equal(states.mobile.phase,'unknown');
  ({states}=await send('workspaceAvwapRuntime',{kind:'mobile',phase:'scanning'},phone.token));
  assert.equal(states.desktop.phase,'running');
  assert.equal(states.mobile.phase,'scanning');
  ({states}=await send('workspaceAvwapRuntime',{kind:'desktop',phase:'stopped'},phone.token));
  assert.equal(states.desktop.phase,'running');
  ({states}=await send('workspaceAvwapRuntime',{kind:'mobile',phase:'stopped'},phone.token));
  assert.equal(states.desktop.phase,'running');
  assert.equal(states.mobile.phase,'stopped');
  assert.equal((await send('workspaceGet',{},desktop.token)).revision,0);
  await send('revoke',{id:phone.devices.find(d=>!d.current).id},phone.token);
  assert.equal((await send('workspaceAvwapRuntime',{},phone.token)).states.desktop.phase,'stale');
});

test('public TradingView importer is origin gated, ID only, and preserves source order',async t=>{
  const calls=[];
  const list={id:371,name:'Sıralı deneme',symbols:['###Vadeli','BINANCE:SENTUSDT.P','BINANCE:LITUSDT.P','###Spot','BINANCE:BTCUSDT','INDEX:BTCUSD']};
  const mf=new Miniflare({modules:true,scriptPath:'accounts.mjs',compatibilityDate:'2026-03-01',
    compatibilityFlags:['nodejs_compat'],bindings:{APP_ORIGIN:origin},
    outboundService:async req=>{
      calls.push(req.url);
      if(req.url==='https://www.tradingview.com/watchlists/888/')return new Response(null,{status:302,headers:{Location:'https://example.invalid/never-follow'}});
      if(req.url!=='https://www.tradingview.com/watchlists/371/')return new Response('not shared',{status:404});
      assert.equal(req.headers.get('authorization'),null);
      assert.equal(req.headers.get('cookie'),null);
      return new Response('<script type="application/prs.init-data+json">'+JSON.stringify({sharedWatchlist:{list}})+'</script>',{headers:{'Content-Type':'text/html; charset=utf-8'}});
    },
    durableObjects:{ACCOUNTS:{className:'AccountStore',useSQLite:true}}});
  t.after(()=>mf.dispose());
  const endpoint=(await mf.ready).origin+'/v1/public/watchlist';
  const send=(id,site=origin)=>fetch(endpoint,{method:'POST',headers:{Origin:site,'Content-Type':'application/json'},body:JSON.stringify({id})});
  assert.equal((await send('371','https://not-pusula.invalid')).status,403);
  assert.equal((await send('https://not-pusula.invalid/')).status,400);
  assert.equal((await send('371/?url=private')).status,400);
  assert.deepEqual(calls,[]);
  const good=await send('371');assert.equal(good.status,200);
  assert.equal(good.headers.get('access-control-allow-origin'),origin);
  assert.deepEqual(await good.json(),{name:list.name,symbols:list.symbols});
  assert.equal((await send('999')).status,404);
  assert.equal((await send('888')).status,502);
  assert.deepEqual(calls,['https://www.tradingview.com/watchlists/371/','https://www.tradingview.com/watchlists/999/','https://www.tradingview.com/watchlists/888/']);
});

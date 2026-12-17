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
  assert.deepEqual(await call('workspaceArchiveList',reRegistration.token),{reports:[]});
});

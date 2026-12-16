import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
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

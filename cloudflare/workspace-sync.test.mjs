import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {test} from 'node:test';
import {Miniflare} from 'miniflare';

test('private devices, one-use invitation, atomic version writes, bounded history and restoration',async()=>{
  const mf=new Miniflare({modules:true,scriptPath:'workspace-sync.mjs',compatibilityDate:'2026-03-01',
    durableObjects:{WORKSPACES:{className:'WorkspaceStore',useSQLite:true}}});
  try {
    const {origin}=await mf.ready, room=randomBytes(16).toString('hex'), path=origin+'/v1/workspace/'+room;
    const desktop=randomBytes(32).toString('hex'), phone=randomBytes(32).toString('hex'), other=randomBytes(32).toString('hex');
    const call=async (token,action,values={},status=200,site='https://coinozof.github.io')=>{
      const response=await fetch(path,{method:'POST',headers:{Origin:site,Authorization:'Bearer '+token,
        'Content-Type':'application/json'},body:JSON.stringify({action,...values})});
      const body=await response.json();
      assert.equal(response.status,status,JSON.stringify(body));
      return body;
    };
    const state={layouts:[{name:'Düzen A',snapshot:{symKey:'BTCUSDT'}}],
      lists:[{id:'watch',name:'Takip',pairs:['BTCUSDT']}],spot:[]};
    await call(desktop,'get',{},403,'https://other.site');
    await call(other,'get',{},401);
    assert.equal((await call(desktop,'create',{data:state})).revision,1);
    await call(other,'create',{data:state},409);
    assert.deepEqual((await call(desktop,'create',{data:state})).data,state);
    const {code}=await call(desktop,'invite');
    assert.match(code,/^[a-f0-9]{48}$/);
    assert.equal((await call(phone,'join',{code})).devices,2);
    assert.equal((await call(phone,'join',{code})).devices,2,'The same device can retry a lost response');
    await call(other,'join',{code},404);
    await call(other,'history',{},401);
    assert.equal((await call(phone,'get',{revision:1})).data,undefined);
    await call(phone,'save',{revision:1,data:{...state,lists:[{id:'watch',name:'Takip',pairs:Array(26).fill('X')}] }},400);
    const edits=['ETHUSDT','SOLUSDT'].map(pair=>({...state,lists:[{...state.lists[0],pairs:['BTCUSDT',pair]}]}));
    const results=await Promise.all([desktop,phone].map(async (device,index)=>{
      const response=await fetch(path,{method:'POST',headers:{Origin:'https://coinozof.github.io',
        Authorization:'Bearer '+device,'Content-Type':'application/json'},
        body:JSON.stringify({action:'save',revision:1,data:edits[index]})});
      return response.status;
    }));
    assert.deepEqual(results.sort(),[200,409]);
    assert.equal((await call(phone,'get',{revision:1})).revision,2);
    const restored=await call(phone,'restore',{version:1,revision:2});
    assert.equal(restored.revision,3);
    assert.deepEqual(restored.data,state);
    for(let revision=3;revision<13;revision++) {
      const saved=await call(desktop,'save',{revision,data:{...state,lists:[{...state.lists[0],name:'Takip '+revision}]}});
      assert.equal(saved.revision,revision+1);
    }
    assert.deepEqual((await call(phone,'history')).versions.map(item=>item.revision),[13,12,11,10,9,8,7,6]);
    await call(phone,'restore',{version:1,revision:13},404);
    await call(phone,'leave');
    await call(phone,'get',{},401);
    assert.equal((await call(desktop,'get')).devices,1);
    await call(desktop,'leave');
    await call(desktop,'history',{},401);
    assert.equal((await call(other,'create',{data:state})).revision,1);
  } finally {await mf.dispose();}
});

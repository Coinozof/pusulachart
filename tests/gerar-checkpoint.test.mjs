import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {init} from '../range-session.mjs';

const code=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const runtime=code('bot-runtime-state.js'),workspace=code('account-workspace.js');
const key=owner=>owner?'pc-paper-device-v2:'+owner+':runtime:range':'pc-paper-runtime-v1:range';
const first='a'.repeat(32),second='b'.repeat(32);
function storage(){
 const map=new Map();
 return {map,limit:Infinity,attempts:[],getItem:k=>map.get(k)??null,removeItem:k=>map.delete(k),
   setItem(k,v){
    this.attempts.push([k,v.length]);
    if(v.length>this.limit)throw new DOMException('fixture','QuotaExceededError');
    map.set(k,String(v));
   }};
}
function fixture(owner=first,local=storage(),tab=storage()){
 const identity={owner,workspace:!!owner,pending:false,mobile:false};
 const env=createContext({localStorage:local,sessionStorage:tab,addEventListener(){},dispatchEvent(){},
   location:{hostname:'localhost'},navigator:{onLine:false,userAgent:'test'},
   document:{addEventListener(){},querySelectorAll:()=>[],getElementById:()=>null},
   __pcPaperContext:()=>identity,Event,DOMException,TextEncoder,TextDecoder,setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){}});
 env.window=env;
 runInContext(workspace,env);runInContext(runtime,env);
 return {create:()=>env.PusulaPaperRuntime.create('range'),identity,store:owner?local:tab,tab,local};
}
const ledger=Array.from({length:140},(_,i)=>({id:'İşlem '+i+' 🌙',symbol:'BTCUSDT',reason:'Ters işlem',net:i/23}));
const payload={...init(),saved:{p:{symbol:'ETHUSDT',best:{period:7,frame:'12h'}}},receipts:{x:{ids:['p']}},
 lanes:{p:{ledger,position:{id:'open',qty:1.23},cash:82.67}},archives:[{net:-5}]};
const plain=x=>JSON.parse(JSON.stringify(x));

for(const owner of [null,first])test('GERAR '+(owner?'account':'guest')+': atomic quota retry; same receipt, positions, ledger and no start across reload',()=>{
 const {store,create,local,tab}=fixture(owner);
 const r=create(),old=init(),k=key(owner);
 assert.equal(r.save(old,false),true);
 const firstRaw=store.getItem(k);
 assert.deepEqual(JSON.parse(firstRaw).value,old);
 const other=key(second);store.map.set(other,'other');store.map.set('chart','chart');
 store.limit=1;
 assert.equal(r.save(payload,false),false);
 assert.equal(r.checkpointIssue(),'quota');
 assert.equal(store.getItem(k),firstRaw);
 assert.deepEqual(plain(r.load()),old);
 const [raw,packed]=store.attempts.slice(-2).map(x=>x[1]);assert.ok(packed<raw);
 store.limit=Math.floor((raw+packed)/2);
 assert.equal(r.save(payload,false),true);
 const header=JSON.parse(store.getItem(k));
 if(owner){assert.equal(header.owner,owner);assert.ok(header.stamp);assert.equal(header.active,false);}
 assert.match(header.packedValue,/^PCW1:/);
 assert.equal((owner?tab:local).getItem(k),null);
 const reopened=fixture(owner,local,tab).create();
 assert.equal(reopened.wasActive(),false);
 assert.deepEqual(plain(reopened.load()),payload);
 assert.equal(reopened.save(payload,true),false);
 assert.equal(store.getItem(other),'other');assert.equal(store.getItem('chart'),'chart');
 assert.ok(store.attempts.every(([name])=>name===k));
});
test('GERAR: no successful save on dropped, unreadable or changed writes; retry preserves prior state',()=>{
 const {store,create}=fixture(),r=create(),k=key(first);
 assert.ok(r.save(init(),false));
 const original=store.getItem(k),set=store.setItem;
 store.setItem=()=>{};
 assert.equal(r.save(payload,false),false);
 assert.equal(r.checkpointIssue(),'verify');
 assert.equal(store.getItem(k),original);
 const read=store.getItem;
 store.setItem=()=>{store.getItem=()=>{throw new DOMException('test','SecurityError');};};
 assert.equal(r.save(payload,false),false);assert.equal(r.checkpointIssue(),'verify');
 store.getItem=read;assert.equal(store.getItem(k),original);
 store.setItem=()=>{throw new DOMException('test','SecurityError');};
 assert.equal(r.save(payload,false),false);assert.equal(r.checkpointIssue(),'unavailable');
 store.setItem=set;assert.ok(r.save(payload,false));
 const previous=store.getItem(k);
 store.setItem=()=>store.map.set(k,original);
 assert.equal(r.save(init(),false),false);assert.equal(r.checkpointIssue(),'verify');
 assert.notEqual(previous,original);assert.equal(store.getItem(k),original);
 assert.equal(r.load(),null);assert.equal(r.checkpointIssue(),'changed');
});
test('GERAR: stale tab, expired workspace, account switch, malformed existing data never grant write or start',()=>{
 const {store,create,identity}=fixture(),r=create(),stale=create(),k=key(first);
 assert.ok(r.save(payload,false));
 const before=store.getItem(k);
 assert.equal(stale.canStop(),false);assert.equal(stale.load(),null);
 assert.equal(stale.save(init(),false),false);assert.equal(stale.checkpointIssue(),'changed');
 identity.workspace=false;assert.equal(r.load(),null);assert.equal(r.save(init(),false),false);
 identity.workspace=true;identity.owner=second;
 assert.equal(r.load(),null);assert.equal(r.save(payload,false),false);
 const other=create();assert.equal(other.load(),null);assert.ok(other.save(init(),false));
 assert.equal(store.getItem(k),before);
 identity.owner=first;
 for(const corrupt of ['{',store.getItem(key(second)),JSON.stringify({...JSON.parse(before),value:null}),JSON.stringify({...JSON.parse(before),value:undefined,packedValue:'PCW1:bad'})]){
  store.map.set(k,corrupt);
  const bot=create();
  assert.equal(bot.load(),null);assert.equal(bot.canStop(),false);
  assert.equal(bot.save(payload,false),false);assert.equal(bot.checkpointIssue(),'invalid');
  assert.equal(store.getItem(k),corrupt);
 }
});

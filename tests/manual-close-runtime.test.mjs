import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{create}=require('../bot-runtime-state.js');
function storage(){const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}}
test('stopped close owns the engine lock and blocks start/archive until settled',async()=>{
 const st=storage();let inLock=false,started=false;const locks={request:async(name,o,cb)=>{assert.equal(name,'pusula-paper-runtime:ict');inLock=true;try{return await cb({name})}finally{inLock=false}}};
 const r=create('ict',{storage:st,locks});r.save({open:2},false);
 const value=await r.withStoppedLock(async verify=>{assert.equal(inLock,true);assert.equal(r.canArchive(),false);r.start(()=>{started=true});verify();assert.equal(r.save({open:0},false),true);return 'closed'});
 assert.equal(value,'closed');assert.equal(started,false);assert.equal(r.load().open,0);assert.equal(r.canArchive(),true);
});
test('active session and foreign lock cannot execute close',async()=>{
 const st=storage(),r=create('sniper',{storage:st,locks:{request:async(n,o,cb)=>cb(null)}});
 r.save({open:2},true);await assert.rejects(r.withStoppedLock(()=>assert.fail()),/durdurulmalı/);
 r.off();await assert.rejects(r.withStoppedLock(()=>assert.fail()),/başka bir sekmede/);
 assert.equal(r.load().open,2);
});

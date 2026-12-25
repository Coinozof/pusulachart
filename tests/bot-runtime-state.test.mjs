import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{create}=require('../bot-runtime-state.js');
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
const tick=()=>new Promise(r=>setTimeout(r,0));
test('only same tab restores explicit session; stop and clean tab remain closed',()=>{
 const s=storage(),a=create('x',{storage:s,locks:null});assert.equal(a.wasActive(),false);
 assert.equal(a.save({settings:{risk:.5},state:{start:42,checkpoint:'abc'}},true),true);
 const b=create('x',{storage:s,locks:null});assert.equal(b.wasActive(),true);assert.equal(b.load().state.checkpoint,'abc');assert.equal(b.load().settings.risk,.5);
 assert.equal(create('x',{storage:storage(),locks:null}).wasActive(),false);
 b.save(b.load(),false);const c=create('x',{storage:s,locks:null});assert.equal(c.wasActive(),false);assert.equal(c.load().state.start,42);
});
test('exclusive locks do not run another tab or leave lock after stop',async()=>{
 let held=false;const locks={request:async(k,opt,cb)=>{if(held)return cb(null);held=true;try{return await cb({})}finally{held=false;}}};
 const a=create('x',{storage:storage(),locks}),b=create('x',{storage:storage(),locks});let n=0,blocked=0;
 a.start(()=>{n++;return true;});await tick();b.start(()=>{n++;return true;},()=>blocked++);await tick();assert.equal(n,1);assert.equal(blocked,1);a.unlock();await tick();b.start(()=>{n++;return true;});await tick();assert.equal(n,2);b.unlock();
});
test('storage quota failure clears intent and preserves last checkpoint',()=>{
 const s=storage(),a=create('x',{storage:s,locks:null});a.save({value:1},true);const set=s.setItem;s.setItem=(k,v)=>{if(k==='pc-paper-runtime-v1:x')throw Error('quota');set(k,v);};
 assert.equal(a.save({value:2},true),false);assert.equal(a.wasActive(),false);assert.equal(a.load().value,1);
});
test('verified account is device durable, a new tab resumes only same owner, explicit stop survives',async()=>{
 const local=storage();let tab=storage(),owner='account-a',pending=false,held=false;
 const locks={request:async(k,opt,cb)=>{if(held)return cb(null);held=true;try{return await cb({})}finally{held=false;}}};
 const originals=Object.fromEntries(['localStorage','sessionStorage','__pcPaperContext'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 try{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get:()=>local});
  Object.defineProperty(globalThis,'sessionStorage',{configurable:true,get:()=>tab});
  globalThis.__pcPaperContext=()=>({owner,pending,mobile:true});
  const a=create('star',{locks});a.start(()=>a.save({settings:{frame:'1w'},state:{start:42}},true));await tick();
  assert.equal(a.wasActive(),true);assert.equal(a.load().state.start,42);
  a.dataStorage.setItem('ledger','frozen-ledger-a');
  const other=create('star',{locks});const latest=other.load();let ran=false;other.start(()=>{ran=true;return true;},()=>{},true);await tick();assert.equal(ran,false);assert.equal(other.canStop(),false);assert.equal(other.save(latest,false),false);
  a.unlock();await tick();tab=storage();
  const b=create('star',{locks});assert.equal(b.wasActive(),true);assert.deepEqual(b.load(),{settings:{frame:'1w'},state:{start:42}});assert.equal(b.dataStorage.getItem('ledger'),'frozen-ledger-a');
  b.start(()=>{assert.equal(b.load().state.start,42);return true;},()=>{},true);await tick();assert.equal(b.canStop(),true);
  owner='account-b';assert.equal(b.load(),null);assert.equal(b.isCurrent(),false);
  const c=create('star',{locks});assert.equal(c.wasActive(),false);assert.equal(c.load(),null);assert.equal(c.dataStorage.getItem('ledger'),null);
  owner='account-a';assert.equal(b.off(),true);b.unlock();await tick();tab=storage();
  const d=create('star',{locks});assert.equal(d.wasActive(),false);assert.equal(d.load().state.start,42);assert.equal(d.dataStorage.getItem('ledger'),'frozen-ledger-a');
 }finally{for(const [k,d]of Object.entries(originals)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}}
});
test('verified account cannot start without a browser lock; saved enabled intent survives and can be stopped',()=>{
 const local=storage(),tab=storage(),originals=Object.fromEntries(['localStorage','sessionStorage','__pcPaperContext'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 try{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get:()=>local});
  Object.defineProperty(globalThis,'sessionStorage',{configurable:true,get:()=>tab});
  globalThis.__pcPaperContext=()=>({owner:'verified',pending:false,mobile:true});
  let called=0,blocked=0;
  create('star',{locks:null}).start(()=>{called++;return true;},()=>blocked++);
  assert.equal(called,0);assert.equal(blocked,1);
  const key='pc-paper-device-v2:verified:runtime:star';
  local.setItem(key,JSON.stringify({version:2,owner:'verified',id:'star',stamp:'saved',active:true,value:{checkpoint:'keep'}}));
  const a=create('star',{locks:null});assert.equal(a.wasActive(),true);assert.deepEqual(a.load(),{checkpoint:'keep'});
  a.start(()=>{called++;return true;},()=>blocked++,true);
  assert.equal(called,0);assert.equal(blocked,2);assert.equal(a.wasActive(),true);
  assert.equal(a.off(),true);assert.equal(a.wasActive(),false);assert.deepEqual(a.load(),{checkpoint:'keep'});
 }finally{for(const [k,d]of Object.entries(originals)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}}
});
test('cloud-owned checkpoint does not resume or publish against a local workspace; explicit local session still works',async()=>{
 const local=storage(),tab=storage(),originals=Object.fromEntries(['localStorage','sessionStorage','__pcPaperContext'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));let workspace=true,held=false;
 const locks={request:async(k,opt,cb)=>{if(held)return cb(null);held=true;try{return await cb({})}finally{held=false;}}};
 try{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get:()=>local});
  Object.defineProperty(globalThis,'sessionStorage',{configurable:true,get:()=>tab});
  globalThis.__pcPaperContext=()=>({owner:'verified',workspace,pending:false,mobile:true});
  const a=create('cloud',{locks});a.start(()=>a.save({checkpoint:'cloud-only'},true));await tick();a.dataStorage.setItem('ledger','saved-cloud');
  a.unlock();await tick();workspace=false;
  const before=local.getItem('pc-paper-device-v2:verified:runtime:cloud'),b=create('cloud',{locks});let ran=false;
  assert.equal(b.wasActive(),true);assert.equal(b.isCurrent(),false);assert.equal(b.load(),null);assert.equal(b.dataStorage.getItem('ledger'),null);
  b.start(()=>{ran=true;return true;},()=>{},true);await tick();assert.equal(ran,false);
  assert.equal(local.getItem('pc-paper-device-v2:verified:runtime:cloud'),before);
  const c=create('local',{locks});c.start(()=>c.save({checkpoint:'local-only'},true));await tick();c.unlock();await tick();
  const d=create('local',{locks});assert.equal(d.isCurrent(),true);assert.equal(d.wasActive(),true);assert.deepEqual(d.load(),{checkpoint:'local-only'});
  d.start(()=>{ran=true;return true;},()=>{},true);await tick();assert.equal(ran,true);d.off();d.unlock();await tick();
  workspace=true;const e=create('cloud',{locks});assert.equal(e.isCurrent(),true);assert.deepEqual(e.load(),{checkpoint:'cloud-only'});assert.equal(e.dataStorage.getItem('ledger'),'saved-cloud');
 }finally{for(const [k,d]of Object.entries(originals)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}}
});

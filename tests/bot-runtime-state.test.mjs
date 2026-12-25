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

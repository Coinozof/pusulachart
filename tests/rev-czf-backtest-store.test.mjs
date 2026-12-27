import test from 'node:test';import assert from 'node:assert/strict';
import {loadBacktest,saveBacktest} from '../rev-czf-backtest-store.mjs';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)}};
const record={version:1,completedAt:Date.UTC(2026,11,27),strategyVersion:'202612272245',from:'2023-01-01',to:'2026-12-26',message:'Geçmiş test tamamlandı',rows:[{botTag:'REV-CZF',symbol:'BTCUSDT',frame:'1d',side:'LONG',entryAt:1787000000000,entry:64706,status:'closed',fills:[{kind:'TP1',at:1788000000000,price:78000,qty:0.5,net:100}]}]};
test('reload keeps exact execution rows, including TP and fill price',()=>{const s=memory();assert.equal(saveBacktest(s,record),true);assert.deepEqual(loadBacktest(s),record)});
test('a different account-scoped storage cannot see the result',()=>{const a=memory(),b=memory();saveBacktest(a,record);assert.equal(loadBacktest(b),null)});
test('invalid or failed write retains the last successful result',()=>{const s=memory();saveBacktest(s,record);assert.equal(saveBacktest(s,{...record,rows:[{status:'open'}]}),false);assert.deepEqual(loadBacktest(s),record);const f={...s,setItem(){throw Error('quota')}};assert.equal(saveBacktest(f,{...record,rows:[]}),false);assert.deepEqual(loadBacktest(s),record)});
test('corrupt storage returns no result without changing record',()=>{const s=memory();s.setItem('pc-rev-czf-backtest-v1','{broken');assert.equal(loadBacktest(s),null);assert.equal(s.getItem('pc-rev-czf-backtest-v1'),'{broken')});

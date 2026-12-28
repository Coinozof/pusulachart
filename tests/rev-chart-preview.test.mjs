import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {previewRev} from '../rev-chart-preview.mjs';
import {revCzfEvents} from '../cloudflare/rev-czf-generated.mjs';
import {create,apply,mark,history} from '../rev-czf-bot-engine.mjs';
const D=86400000,raw=JSON.parse(fs.readFileSync(new URL('./rev-czf-btc-usdm-daily-2022-2026.json',import.meta.url)));
const bars=raw.map(([t,o,h,l,c,v])=>({t,o,h,l,c,v,confirmed:true})),policy={cash:100,available:100,leverage:1,allocation:'percent',amount:100,maxOpen:1,strategy:'rev75',target:'reverse'};
test('saved configuration chart preview uses exact normal bot engine and never writes real records',async()=>{
 const now=bars.at(-1).t+D,copy=JSON.stringify(policy),result=await previewRev({bars,ms:D,symbol:'BTCUSDT.P',policy,now,pause:()=>Promise.resolve()});
 const events=revCzfEvents(bars.map(b=>({openTime:b.t,closeTime:b.t+D,open:b.o,high:b.h,low:b.l,close:b.c,volume:b.v})),'D','BTCUSDT.P');
 let s=create(policy);for(const event of events){s=apply(s,{symbol:'BTCUSDT',frame:'1d',event,historical:true,funding:[]});mark(s,{'BTCUSDT|1d':event.price});}
 assert.deepEqual(result.map(({preview,...r})=>r),history(s));assert.ok(result.every(r=>r.preview===true));assert.ok(result.some(r=>r.addFills?.length));assert.equal(JSON.stringify(policy),copy);
 assert.deepEqual(await previewRev({bars,ms:D,symbol:'BTCUSDT',policy,now}),[]);
 assert.deepEqual(await previewRev({bars,ms:D,symbol:'BTCUSDT.P',policy:null,now}),[]);
});

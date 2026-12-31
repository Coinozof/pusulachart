import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const app=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('news batches are single-flight; one periodic trigger; no overlap after a source change',async()=>{
 const state={newsSourcesOff:[],newsTr:true},pending=[];
 const ctx=createContext({state,csSnap:null,loadNewsPass:()=>new Promise(resolve=>pending.push(resolve))});
 const a=app.indexOf('let newsLoadTask=null'),b=app.indexOf('async function loadNewsPass',a);
 runInContext(app.slice(a,b),ctx);
 const first=ctx.loadNews(true);
 assert.equal(ctx.loadNews(true),first);assert.equal(pending.length,1);
 state.newsSourcesOff=['tree'];ctx.loadNews(false);ctx.loadNews(false);assert.equal(pending.length,1);
 pending.shift()();await first;assert.equal(pending.length,1);pending.shift()();await new Promise(r=>setImmediate(r));
 assert.equal((app.match(/setInterval\(\(\) => \{ loadNews\(true\); \}, 20000\);/g)||[]).length,1);
 assert.ok(!app.includes('loadNews(true); }, 45_000)'));
});
test('the research panes remain available, with no repeating browser timer',()=>{
 const src=readFileSync(new URL('../intelligence/dashboard.js',import.meta.url),'utf8');
 assert.ok(app.includes('intelligence/dashboard.js?v=20261231-news-tone'));
 assert.ok(app.includes('intelligence/news-sentiment.js?v=1'));
 const tone=readFileSync(new URL('../intelligence/news-sentiment.js',import.meta.url),'utf8');
 assert.ok(!/\b(?:fetch|setInterval|WebSocket)\s*\(/.test(tone));
 assert.ok(src.includes('pcTradingAgentsBtn')&&src.includes('pcWorldMonitorBtn'));
 assert.ok(!/setInterval\(/.test(src));
 const schedule=readFileSync(new URL('../.github/workflows/pusula-daily-intelligence.yml',import.meta.url),'utf8');
 assert.ok(schedule.includes("cron: '30 0 * * *'"));
 assert.ok(schedule.includes('research/daily-intelligence-data'));
});
test('premium summary only constructs Istanbul month formatter once, including 5000 records',()=>{
 const src=readFileSync(new URL('../bot-premium-summary.js',import.meta.url),'utf8');
 let constructed=0;
 const dateTimeFormat=function(...args){constructed++;return new Intl.DateTimeFormat(...args)};
 const ctx=createContext({Intl:{DateTimeFormat:dateTimeFormat},module:{exports:{}},globalThis:{}});
 runInContext(src,ctx);
 const rows=Array.from({length:5000},(_,i)=>({id:i,status:'closed',side:'LONG',pnl:1,t:Date.UTC(2026,11,28)}));
 const result=ctx.module.exports.metrics(rows,Date.UTC(2026,11,28));
 assert.equal(constructed,1);assert.equal(result.monthly,5000);assert.equal(result.closed,5000);
});

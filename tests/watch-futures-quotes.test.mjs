import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const batch=html.slice(html.indexOf('const futuresWatchQuoteCache='),html.indexOf('function startPoll()'));
const start=html.indexOf('  async function refreshFuturesQuotes()');
const refresh=html.slice(start,html.indexOf('  async function run() {',start));
const pairs='BTC ETH SOL XRP BNB ADA AVAX DOT LINK DOGE LTC BCH LIT SENT'.split(' ').map(s=>s+'USDT.P');

function fixture({coins=[],deliver,failUsd=false,marketPairs=[]}={}){
 let time=100000,current=true;const requests=[],applied=[];
 const keys=[...pairs,...coins,'MISSINGUSDT.P'];
 const usd=[...new Set([...pairs.slice(1),...marketPairs.filter(s=>s.endsWith('USDT.P'))])].map((s,i)=>({symbol:s.slice(0,-2),lastPrice:String(i+1),openPrice:'2'}));usd.push({symbol:'MISSINGUSDT',lastPrice:'0',openPrice:'4'});
 const coin=coins.map(symbol=>({symbol,lastPrice:'101',openPrice:'100'}));
 const ctx=vm.createContext({Date:{now:()=>time},lastFuturesQuotes:0,symbol:{s:pairs[0]},currentPoll:()=>current,
  marketView:marketPairs.length?{pairs:marketPairs}:null,state:{favLists:[{pairs:keys.slice(0,9)},{pairs:[pairs[3],...keys.slice(9)]}]},binanceFutureApi:{bnd:'https://dapi.binance.com/dapi/v1'},
  watchAlarmSymbols:()=>new Set(),resolveSym:s=>s.endsWith('_PERP')?{s,src:'bnd',id:s}:{s,src:'bnf',id:s.slice(0,-2)},isBinanceFuture:()=>true,
  setPrice:(...args)=>applied.push(args),binanceUsdMPublic:async path=>{requests.push(['bnf',path]);if(failUsd)throw Error('temporarily unavailable');return deliver?deliver(usd):usd},
  fetchJson:async url=>{requests.push(['bnd',url]);return coin}
 });
 vm.runInContext(batch+'\n'+refresh,ctx);
 return{requests,applied,run:()=>vm.runInContext('refreshFuturesQuotes()',ctx),next:()=>{time+=1000;ctx.lastFuturesQuotes=0},stale:()=>{current=false}};
}

test('all listed contracts including LIT and SENT past twelve get their own matching quote',async()=>{
 const f=fixture({coins:['BTCUSD_PERP']});await f.run();
 assert.deepEqual(f.requests,[['bnf','/ticker/24hr'],['bnd','https://dapi.binance.com/dapi/v1/ticker/24hr']]);
 assert.equal(f.applied.length,14);
 for(const id of ['LITUSDT.P','SENTUSDT.P','BTCUSD_PERP'])assert.ok(f.applied.some(x=>x[0]===id&&x[1]>0));
 assert.equal(f.applied.filter(x=>x[0]===pairs[3]).length,1);
 assert.ok(!f.applied.some(x=>x[0]==='MISSINGUSDT.P'||x[0]===pairs[0]));
 f.next();await f.run();assert.equal(f.requests.length,2);
});

test('failed venue does not block the other venue and late updates are ignored',async()=>{
 const f=fixture({coins:['ETHUSD_PERP'],failUsd:true});await f.run();assert.deepEqual(f.applied,[['ETHUSD_PERP',101,100]]);
 let finish;const p=fixture({deliver:usd=>new Promise(r=>{finish=()=>r(usd)})});const run=p.run();p.stale();finish();await run;
 assert.deepEqual(p.applied,[]);
});

test('market view contracts receive quotes even when not in a saved list',async()=>{
 const f=fixture({marketPairs:['LINKUSDT.P','NEWUSDT.P']});await f.run();
 assert.equal(f.applied.filter(x=>x[0]==='LINKUSDT.P').length,1);
 assert.ok(f.applied.some(x=>x[0]==='NEWUSDT.P'&&x[1]>0));
});

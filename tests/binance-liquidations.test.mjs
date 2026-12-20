import test from 'node:test';
import assert from 'node:assert/strict';
import api from '../binance-liquidations.js';
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const p='BTCUSDT', hour=3600000, now=100*hour+1000;
test('Only exact USDT perpetual contracts and executed Binance snapshots are drawn',()=>{
 assert.equal(api.pair({src:'bnf',quote:'USDT',id:p}),p);
 assert.equal(api.pair({src:'bn',quote:'USDT',id:p}),'');
 const data={e:'forceOrder',o:{s:p,S:'SELL',X:'FILLED',ap:'100',l:'2',z:'2',T:now}};
 assert.equal(api.event(data,p,now).side,'long');
 assert.equal(api.event({data},p,now).price,100);
 assert.equal(api.event(data,'ETHUSDT',now),null);
 assert.equal(api.event({...data,o:{...data.o,X:'NEW',l:'0'}},p,now),null);
 assert.equal(api.event(data,p,now+api.maxLookback+1),null);
});
test('Scenario bands use only matching and closed hourly data; stale and sparse data is rejected',()=>{
 const oi=Array.from({length:12},(_,i)=>({symbol:p,timestamp:(i+89)*hour,sumOpenInterest:String(100+i)}));
 const candles=oi.map(x=>[x.timestamp-hour,0,0,0,100,0,x.timestamp-1]);
 const out=api.estimate(oi,candles,p,now);
 assert.ok(out.bands.length);
 assert.ok(out.bands.every(x=>x.side==='long'?x.price<100:x.price>100));
 assert.equal(api.estimate(oi.slice(0,5),candles,p,now),null);
 assert.equal(api.estimate(oi,candles,'ETHUSDT',now),null);
 assert.equal(api.estimate(oi,candles,p,now+3*hour),null);
});

test('Binance estimate bars are anchored at the price scale and grow by relative intensity',()=>{
 const bars=api.histogram([{price:105,score:8},{price:98,score:4},{price:90,score:0}],200,20);
 assert.deepEqual(bars.map(x=>[x.left,x.right,x.intensity]),[[160,200,100],[180,200,50]]);
 assert.deepEqual(api.histogram([],200,20),[]);
});

test('Matching price and direction bins add scores only after separate normalization',()=>{
 const hyper=[{price:99.96,side:'long',value:10000},{price:103,side:'short',value:5000}];
 const model=[{price:100.04,side:'long',score:5},{price:100,side:'short',score:10}];
 assert.deepEqual(api.combine(hyper,model,100,.2).map(r=>[Math.round(r.price),r.side,r.hyperScore,r.binanceScore,r.value]),
   [[100,'long',100,50,150],[100,'short',0,100,100],[103,'short',50,0,50]]);
 assert.equal(api.combine(hyper,[],100,.2),null);
});

test('Reported fills stack as separate directional dot rows from the price scale',()=>{
 const rows=api.actualDotRows([{price:99.95,side:'long',time:2},{price:100.02,side:'long',time:3},{price:100,side:'short',time:4},{price:110,side:'long',time:5}],100,.2,100);
 assert.deepEqual(rows.map(x=>[x.count,x.dots,x.offset,x.time,x.right-x.left]),[[2,2,4,3,16],[1,1,-4,4,7],[1,1,0,5,7]]);
 const big=api.actualDotRows(Array.from({length:20},()=>({price:100,side:'long',time:4})),100,.2,100)[0];
 assert.equal(big.count,20);assert.equal(big.dots,3);
});

test('Actual dots retain by symbol through chart resets, tab hides and same-tab reloads',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const code=html.slice(html.indexOf('let binanceLiqSession='),html.indexOf('function paintBinanceLiq'));
 const map=new Map(), sessionStorage={
   getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)
 };
 let time=now+4*hour;
 const config={binanceActual:true,binanceEstimate:false};
 const document={hidden:false};
 class Socket{close(){this.onclose?.()}}
 function launch(){
   const ctx={document,window:{PusulaBinanceLiquidations:{...api,event:(m,s)=>api.event(m,s,time),actualHistory:s=>api.actualHistory(s,()=>time)},sessionStorage},Date:{now:()=>time},WebSocket:Socket,
     focusedIndicatorPane:false,replay:{active:false},curSym:{src:'bnf',quote:'USDT',id:p},sched(){},
     modCfg:()=>({hyperLiq:config}),nativeIndicatorVisible:()=>true};
   runInNewContext(code,ctx);
   return ctx;
 }
 const first=launch();
 const data={data:JSON.stringify({e:'forceOrder',o:{s:p,S:'SELL',X:'FILLED',ap:'100',l:'2',z:'2',T:time}})};
 const state=first.syncBinanceLiq();
 assert.equal(state.retentionLabel,'4 saat');
 state.socket.onmessage(data);
 state.socket.onmessage(data);
 assert.equal(first.syncBinanceLiq().events.length,1);
 document.hidden=true;
 assert.equal(first.syncBinanceLiq(),null);
 document.hidden=false;
 assert.equal(first.syncBinanceLiq().events.length,1);
 first.curSym.id='ETHUSDT';
 assert.equal(first.syncBinanceLiq().events.length,0);
 first.curSym.id=p;
 assert.equal(first.syncBinanceLiq().events.length,1);
 const reloaded=launch();
 time+=2*hour;
 assert.equal(reloaded.syncBinanceLiq().events.length,1);
 config.binanceActualMinutes='60';
 assert.equal(reloaded.syncBinanceLiq().events.length,0);
 config.binanceActualMinutes='240';
 assert.equal(reloaded.syncBinanceLiq().events.length,1);
 time+=2*hour;
 assert.equal(reloaded.syncBinanceLiq().events.length,0);
 config.binanceActualMinutes='480';
 assert.equal(reloaded.syncBinanceLiq().events.length,1);
 time+=4*hour;
 assert.equal(reloaded.syncBinanceLiq().events.length,0);
});

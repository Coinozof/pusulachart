import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
function extract(start,end){const a=html.indexOf(start);assert.ok(a>=0);const b=html.indexOf(end,a+start.length);assert.ok(b>a);return html.slice(a,b);}
const source=extract('function priceCloseMonitor(a)', 'function summarizeAlarmCond')+
 extract('function setPrice(s, price, open, allowAlarm', 'const FULL_HISTORY_LIMIT')+
 extract('function updateMarketQuote(symbol,series,allowAlarm', 'function requestOlderHistory')+
 extract('function runIndicatorAlarms(symbol,frame,rows)', 'setInterval(pollIndicatorAlarms');
const s='BTCUSDT.P',f={k:'30d',ms:1800000},sym={s,id:'BTCUSDT',src:'bnf'};
function fixture(){
 let now=10_000_000;const hits=[];const trade={active:false};
 const alarm={id:'al_a',sym:s,src:'price',tf:f.k,status:'active',op:'crossing_up',val1:100,val2:100,trigger:'once',createdAt:now-1000,openEnded:true};
 const context=vm.createContext({console,Date:{now:()=>now},state:{alarms:[alarm],paused:false},replay:{active:false},curSym:sym,curTf:f,ALL_TFS:[f],T:{[s]:{live:true,price:90,feed:'bnf'}},bars:[],barsCache:new Map(),isLoading:false,marketFeedOnline:true,
 alarmPrevVal:new Map(),alarmLastBarTs:new Map(),priceAlarmPrevTick:new Map(),serverMonitorsAlarm:a=>!!a.sharedGroup,localPineAlarm:()=>false,isPineEventSrc:()=>false,
 currentAlarmTrade:()=>trade.active?{price:100,at:now}:null,resolveSym:()=>sym,alarmFrameGroups:new Map(),
 saveState:()=>true,renderAlarms:()=>{},getUtc3DayStartMs:()=>0,getUtc3Cache:()=>new Map(),getUtc3OpenFromBars:()=>null,ensureUtc3OpenForSymbol:()=>{},
 resetPriceAlarmBaselineForSym:()=>context.priceAlarmPrevTick.delete(alarm.id),
 fireTvAlarm:(a,price,m)=>{hits.push({id:a.id,price,deliveryPrice:m?.deliveryPrice});a.fireCount=(a.fireCount||0)+1;if(a.trigger==='once')a.status='done';},
 pineAlarmResumeAt:now-1000,pineBarConfirmed:b=>b.confirmed,latestConfirmedBarIndex:b=>b.findLastIndex(x=>x.confirmed),pineBarCloseTime:b=>b.closeTime,
 indicatorAlarmHit:(a,i,tf,sym,rows)=>rows[i]?.c>100&&rows[i-1]?.c<100?{}:null});
 vm.runInContext(source,context);
 const run=(s)=>vm.runInContext(s,context);
 return {context,alarm,hits,trade,run,advance:(ms)=>now+=ms};
}
test('fresh futures chart prices call alarm evaluation and the crossing is delivered at the actual price',()=>{
 const x=fixture();x.run("setPrice(curSym.s,99.8,90,true)");x.advance(6000);x.run("updateMarketQuote(curSym,{feed:'bnf',price:100.2,bars:[{o:90,c:100.2}]},true)");
 assert.equal(x.hits.length,1);assert.equal(x.hits[0].deliveryPrice,100.2);assert.equal(x.alarm.status,'done');
});
test('initial and recovery snapshots do not trigger crossings, or reset a healthy trade baseline',()=>{
 const x=fixture();x.run("setPrice(curSym.s,99.8,90,true)");x.advance(6000);x.run("updateMarketQuote(curSym,{feed:'bnf',price:105,bars:[{o:90,c:105}]},false)");
 assert.equal(x.hits.length,0);
 x.trade.active=true;x.run("checkPriceAlarms(curSym.s,90,95,'trade',true)");x.run("setPrice(curSym.s,102,90,false)");
 x.run("checkPriceAlarms(curSym.s,95,105,'trade',true)");assert.equal(x.hits.length,1);
});
test('trade ticks work without loaded chart and reject a stale quote fallback or different source',()=>{
 const x=fixture();x.trade.active=true;x.context.isLoading=true;x.context.marketFeedOnline=false;
 x.run("checkPriceAlarms(curSym.s,90,95,'trade',true)");x.run("setPrice(curSym.s,110,90,true)");assert.equal(x.hits.length,0);
 x.run("checkPriceAlarms(curSym.s,95,105,'trade',true)");assert.equal(x.hits.length,1);
 const y=fixture();y.run("checkPriceAlarms(curSym.s,90,95,'quote')");y.advance(26000);y.run("checkPriceAlarms(curSym.s,95,105,'quote')");assert.equal(y.hits.length,0);
});
test('local candle-close price alarm ignores intrabar ticks and only counts one confirmed bar',()=>{
 const x=fixture();x.alarm.trigger='bar_close';
 x.run("setPrice(curSym.s,99.8,90,true);setPrice(curSym.s,105,90,true)");assert.equal(x.hits.length,0);
 x.context.rows=[{t:1,c:90,confirmed:true,closeTime:9990000},{t:2,c:110,confirmed:true,closeTime:10000500},{t:3,c:200,confirmed:false,closeTime:11000000}];
 x.run('runIndicatorAlarms(curSym,curTf,rows); runIndicatorAlarms(curSym,curTf,rows)');assert.equal(x.hits.length,1);assert.equal(x.hits[0].price,110);
});
test('shared alarm never fires again locally, muted and paused states remain untouched',()=>{
 const x=fixture();x.alarm.sharedGroup='shared';x.run("checkPriceAlarms(curSym.s,90,95,'trade',true);checkPriceAlarms(curSym.s,95,110,'trade',true)");assert.equal(x.hits.length,0);
 x.alarm.sharedGroup=null;x.alarm.status='paused';x.run("checkPriceAlarms(curSym.s,90,95,'trade',true);checkPriceAlarms(curSym.s,95,110,'trade',true)");assert.equal(x.hits.length,0);
});
test('regular chart refresh enables alarms only for consecutive fresh same-feed quotes',()=>{
 assert.ok(html.includes('updateMarketQuote(symbol,requestedLast ? {feed,bars} : series,!recovery&&feed===series.feed&&first!==undefined)'));
 assert.ok(html.includes('updateMarketQuote(symbol,series);'));
});
test('confirmed RBB survives unavailable optional weekly/daily feeds, other studies and dependent MTF alerts still wait',()=>{
 const ctx=vm.createContext({performance,setTimeout});
 vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],ctx);
 const code=ctx.PINE_CATALOG.find(x=>x.id==='p_czf_liq').code;
 const raw=JSON.parse(fs.readFileSync(new URL('./czf-btc-30m-dec20.json',import.meta.url),'utf8'));
 const bars=raw.bars.map(([o,h,l,c,v],i)=>({o,h,l,c,v,t:raw.start+i*raw.step,closeTime:raw.start+(i+1)*raw.step,confirmed:true}));
 const out=ctx.PusulaPine.run(code,bars,{tf:'30',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs:{'Haftalık MTF Takip Çizgisi':true,'Günlük MTF Çizgi ve Blok Dönüşü':true},ext:()=>null});
 assert.equal(out.err,null);assert.ok(out.need.some(x=>x.tf==='W'));assert.ok(out.need.some(x=>x.tf==='D'));
 const a=out.alertConds.find(x=>x.title==='Long');assert.ok(a.bars.includes(55));
 const c=vm.createContext({id:'p_czf_liq',result:out,alarmPineInstance:()=>({id:c.id}),isPineEventSrc:()=>true,alarmDirection:t=>t.startsWith('Long')?'buy':'sell',alarm:{src:'pine_ac:fixture:'+a.id},bars});
 vm.runInContext(extract('function indicatorAlarmHit(alarm,index,frame,symbol,rows,out)', 'function signalMatches'),c);
 assert.equal(vm.runInContext('indicatorAlarmHit(alarm,55,null,null,bars,()=>result)?.action',c),'buy');
 c.id='p_other';assert.equal(vm.runInContext('indicatorAlarmHit(alarm,55,null,null,bars,()=>result)',c),null);
 c.id='p_czf_liq';c.result={...out,alertConds:[{id:'dep',title:'Long · Günlük MTF Blok Dönüşü',bars:[55]}]};c.alarm={src:'pine_ac:fixture:dep'};
 assert.equal(vm.runInContext('indicatorAlarmHit(alarm,55,null,null,bars,()=>result)',c),null);
});

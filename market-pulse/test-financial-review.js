const test=require('node:test'),assert=require('node:assert/strict'),F=require('./financial-review');
const at=Date.UTC(2026,11,26,9),t=at-86400000;
const row=(id,over={})=>({id,source:'ai_sim',botTag:'ALFA BOT',engineVersion:'ALFA_PA2',quote:'USDT',testExchange:'bnf',sym:'BTCUSDT.P',side:'LONG',status:'closed',entry:100,entryAt:t,t:t+60000,exit:99,pnl:-2,qty:2,value:200,riskCash:10,account:1000,...over});
test('private visible journal; null does not mean zero, ignore manual and backtest rows',()=>{assert.equal(F.audit(null,at).status,'UNAVAILABLE');assert.equal(F.audit([{source:'backtest'},row('x',{source:'manual'})],at).status,'EMPTY');});
test('first losses, duplicate IDs, same-pair overlaps, missing costs; no input mutation or cash assumption',()=>{
 const a=[row('a'),row('b',{entryAt:t+500,t:t+120000,pnl:-3,qty:3,value:300,riskCash:20}),row('c',{entryAt:t+200000,t:t+300000,pnl:7,sym:'ETHUSDT.P'}),row('a'),row('bad',{t:t-1})];const before=JSON.stringify(a),r=F.audit(a,at),g=r.groups[0];
 assert.equal(JSON.stringify(a),before);assert.equal(r.rows,5);assert.equal(r.counts.duplicate,1);assert.equal(r.counts.invalid,1);assert.equal(g.closed,3);assert.equal(g.reportedNet,2);assert.equal(g.lossStreak,2);assert.equal(g.lossDirection,'LONG');assert.equal(g.peakConcurrent,2);assert.equal(g.peakNotional,500);assert.equal(g.peakStoredRisk,30);assert.equal(g.overlapSamePair,1);assert.equal(g.sessionKnown,false);assert.equal(g.notionalRatio,.5);assert.equal(r.counts.missingCosts,3);
});
test('confirmed fill arithmetic uses fees, funding, partial exit, shows discrepancies without rewriting',()=>{
 const r=row('x',{pnl:9.5,qty:2,funding:.5,fees:1,realizedFills:[{kind:'ENTRY',price:100,qty:2,fee:.4,at:t},{kind:'TP1',price:103,qty:1,fee:.3,at:t+20000},{kind:'TP2',price:107,qty:1,fee:.3,at:t+60000}]});
 assert.deepEqual(F.closedFillCheck(r),{status:'MATCH',net:9.5,difference:0});assert.equal(F.closedFillCheck({...r,pnl:99}).status,'DIFFERENCE');assert.equal(F.closedFillCheck({...r,funding:undefined}).status,'MISSING');assert.equal(F.closedFillCheck({...r,realizedFills:r.realizedFills.slice(0,2)}).status,'INVALID');
});
test('explicit research sessions never pooled; currency and unspecified risk remain unknown',()=>{
 const mk=(start,id)=>row('research:star:dev:'+start+':BTCUSDT:'+id+':1',{researchPaper:true,botTag:'STAR',riskCash:null,quote:'USDT'});const a=F.audit([mk(t,1),mk(t+10,2),row('x',{quote:'EUR'})],at);
 assert.equal(a.groups.length,3);assert.ok(a.groups.filter(x=>x.bot==='STAR').every(x=>x.sessionKnown&&x.riskRatio===null));
});
test('only existing dated sources, excludes unsafe urls and dynamically invented calendar',()=>{
 const b=F.brief({now:at,news:[{orig:'A',src:'S',url:'https://example.com/article',ts:at-1},{orig:'wrong',src:'S',url:'javascript:alert(1)',ts:at-1},{orig:'old',src:'S',url:'https://example.com/old',ts:at-90000000},{orig:'future',src:'S',url:'https://example.com/future',ts:at+1}],events:[{title:'FOMC',ts:at+1000,imp:'high',cur:'USD'},{title:'fake',ts:at+1000,imp:'high',dynamicFallback:true}],calendarSource:'Pusula Veri',metrics:{vix:{status:'READY',value:20,eventAt:at-1,source:'YAHOO'},gold:{status:'STALE',value:1,eventAt:at-1,source:'YAHOO'}}});
 assert.equal(b.news.length,1);assert.equal(b.events.length,1);assert.equal(b.macro.length,1);assert.equal(b.events[0].source,'Pusula Veri');
});
test('sector data only compares valid price and change; never fabricates valuation',()=>{const r=F.sectors({at,rows:[{group:'sector',price:100,time:at,change:2,name:'A'},{group:'sector',price:100,time:at,change:-1,name:'B'},{group:'sector',price:100,time:at,change:null,name:'C'},{group:'index',price:100,time:at,change:1}]});assert.equal(r.count,2);assert.equal(r.up,1);assert.equal(r.down,1);assert.equal(r.best[0].name,'A');});
test('Alfa V2 distinct session IDs in same minute, legacy never merged; TP1 releases remaining entry basis',()=>{
 const make=(session,id,extra={})=>row('alfa_pa2-'+session+'|'+id,{status:'open',t:null,exit:null,pnl:0,entryAt:t,entry:100,stop:100,qty:10,value:1000,riskCash:10,realizedFills:[{kind:'ENTRY',price:100,qty:10,fee:.5,at:t},{kind:'TP1',price:105,qty:9,fee:.5,at:t+1000}],...extra});
 const a=make(t,'first'),b=make(t+49000,'different'),c=make(t,'second',{sym:'ETHUSDT.P',entryAt:t+2000,entry:100,qty:5,value:500,realizedFills:[{kind:'ENTRY',price:100,qty:5,fee:.25,at:t+2000}]}),l=row('old',{engineVersion:undefined});
 const audit=F.audit([a,b,c,l],at),same=audit.groups.find(g=>g.records===2);
 assert.equal(audit.groups.length,3);assert.equal(same.session,t);assert.equal(same.sessionKnown,false);assert.equal(same.fillCoverage,2);
 assert.equal(same.peakNotional,1500);assert.equal(same.fillBasisPeak,1000);assert.equal(same.openStopRisk,0);
 const after=F.audit([a,b,c,l],at);assert.deepEqual(audit,after);
});

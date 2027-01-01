import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import api from '../czf-mtf-backtest.js';
import matrix from '../czf-rule-matrix.js';
const html=read(new URL('../index.html',import.meta.url),'utf8');
const cx=createContext({setTimeout,performance});
runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const pine=cx.PusulaPine,catalog=cx.PINE_CATALOG;
const id='s_czf_makine_sta';
const item=catalog.find(x=>x.id===id);
const {start,step,bars:values}=JSON.parse(read(new URL('./czf-btc-30m-dec20.json',import.meta.url),'utf8'));
const bars=values.map(([o,h,l,c,v],i)=>({t:start+i*step,closeTime:start+(i+1)*step,confirmed:true,o,h,l,c,v}));
const spec={tf:'30',sym:'BINANCE:BTCUSDT.P',lastConfirmed:true,compatV6:true};
test('CZF-Makine preserves the uploaded Pine for old reports and has an isolated corrected library identity',()=>{
 assert.equal(item.name,'MAK-CZF');assert.equal(item.compatV6,true);
 assert.ok(item.legacyCode.includes('strategy.position_size > 0'));
 assert.ok(item.code.includes('pcMakineDirection > 0'));
 assert.ok(catalog.some(x=>x.id==='p_czf_vwap_mtf'));
 const c=pine.run(item.code,bars,spec);assert.equal(c.err,null);assert.ok(c.strat.trades.length>3);
 const trades=Array.from(c.strat.trades,t=>[t.e,t.x,t.comment]);
 assert.deepEqual(trades.slice(-3),[[158,211,'SAT (Ters Sinyal)'],[211,251,'AL (Ters Sinyal)'],[251,253,'SAT (Ters Sinyal)']]);
 assert.equal(pine.run(item.code,bars,{...spec,compatV6:false}).strat.trades.length,0);
});
test('matrix exposes valid separate AL/SAT combinations, no nonexistent AVWAP',async()=>{
 const rows=[{key:id,id,name:item.name,code:item.code,compatV6:true}];
 const plans=[...matrix.plans(rows,[30,60,120])];
 assert.equal(plans.length,9);
 assert.ok(plans.every(p=>matrix.valid(p,rows,[30,60,120])));
 assert.deepEqual([...matrix.options(id,'entry')],[['signal','AL / SAT']]);
 const raw=bars.map(b=>[b.t,b.o,b.h,b.l,b.c,b.v,b.closeTime-1]);
 const seq=await matrix.study(raw,rows[0],30,pine,'BTCUSDT',new Map());
 const filled=pine.run(item.code,bars,spec).sigs.filter(x=>x.k==='entry');
 assert.deepEqual(seq.flatMap((b,i)=>b.buy?[[i,1]]:b.sell?[[i,-1]]:[]),Array.from(filled,x=>[x.i,x.dir]));
});
test('normal backtest and live adapter use the same Pine direction, preserving raw flips',async()=>{
 const end=bars.at(-1).closeTime,rules={makine:true,mode:'signal',chart:.5,upper:1,chosenUpper:null};
 const warm=api.warmup(rules)/step;
 const flat=Array.from({length:warm-bars.length},(_,i)=>({t:end-warm*step+i*step,o:44176.6,h:44176.6,l:44176.6,c:44176.6,v:1}));
 const raw=[...flat,...bars].map(b=>[b.t,b.o,b.h,b.l,b.c,b.v,b.t+step-1]);
 const options={pair:'BTCUSDT',code:item.code,pine,rules};
 const live=await api.signal12(raw,end,options);
 const out=pine.run(item.code,[...flat,...bars],spec);
 const actions=new Map(Array.from(out.sigs.filter(x=>x.k==='entry'),x=>[x.i,x.dir]));
 for(const [i,x] of live.fourHistory.entries()){
  assert.equal(x.buy,actions.get(i)===1);
  assert.equal(x.sell,actions.get(i)===-1);
 }
 const upperRules={...rules,chosenUpper:1};
 const w=api.warmup(upperRules)/step;
 const extended=Array.from({length:w-raw.length},(_,i)=>{const t=end-w*step+i*step;return [t,44176.6,44176.6,44176.6,44176.6,1,t+step-1]}).concat(raw);
 const upper=await api.signal12(extended,end,{...options,rules:upperRules});
 assert.ok(upper.fourHistory.every(x=>!(x.lo3&&x.hi3)));
 assert.equal(upper.signalAt,end);
});
test('Oto Test runs only the selected rule and retains omitted pairs with reasons',async()=>{
 const scope=createContext({setTimeout,window:{PusulaCzfRuleMatrix:matrix}});
 runInContext(read(new URL('../czf-rule-builder.js',import.meta.url),'utf8'),scope);
 const date=Date.UTC(2026,11,19), favorites=[30,60,120];
 const study={key:id,id,name:item.name,code:item.code,compatV6:true};
 const requested=new Set();
 const load=async(sym,a,b,_signal,{step})=>{
  requested.add(step);
  assert.equal(sym,'BTCUSDT');
  return Array.from({length:(b-a)/step},(_,i)=>{
   const t=a+i*step,p=100+12*Math.cos(t/step/9),c=p+Math.sin(t/step/2);
   return [t,p,Math.max(p,c)+1,Math.min(p,c)-1,c,500,t+step-1];
  });
 };
 const plan={study:id,chart:60,entry:'signal',exit:'opposite',upperStudy:id,upper:120,condition:'sign'};
 const config={plan,studies:[study],favorites};
 const params={config,load,universe:async()=>({symbols:['BTCUSDT.P'],excluded:[{symbol:'OLDUSDT',reason:'Listeden kaldırıldı'}]}),pair:'',list:'Favorites',from:date,to:date+86400000,size:100,limit:50,
  signal:new AbortController().signal,onProgress(){},pine};
 await assert.rejects(scope.window.PusulaCzfRuleBuilder.execute({...params,config:{...config,plan:null}}),/Kurallar bölümünde/);
 assert.equal(requested.size,0);
 const res=await scope.window.PusulaCzfRuleBuilder.execute(params);
 assert.equal(res.total,2);assert.equal(res.coverage,1);assert.equal(res.rows.length,1);
 assert.match(res.rows[0].label,/MAK-CZF 60dk.*Üst: MAK-CZF 120dk Son kapanan AL \/ SAT yönü/);
 assert.deepEqual([...requested].sort((a,b)=>a-b),[3600000,7200000]);
 assert.deepEqual(Array.from(res.skips),['OLDUSDT: Listeden kaldırıldı']);
});
test('Oto Test reuses selected bot filters and rejects cap without historical rankings',async()=>{
 const scope=createContext({setTimeout,window:{PusulaCzfRuleMatrix:matrix,PusulaCzfMtf:api}});
 runInContext(read(new URL('../czf-rule-builder.js',import.meta.url),'utf8'),scope);
 const study={key:id,id,name:item.name,code:item.code,compatV6:true};
 const config={plan:{study:id,chart:30,entry:'signal',exit:'opposite',upperStudy:'',upper:null,condition:'none'},studies:[study],favorites:[30,60]};
 const calls=[];
 const params={config,pair:'BTCUSDT',from:bars[140].t,to:bars.at(-1).closeTime,size:100,limit:50,signal:new AbortController().signal,onProgress(){},pine,
  async load(sym,a,b,_signal,{step}){
   return Array.from({length:(b-a)/step},(_,i)=>{
    const t=a+i*step,q=bars[(t-start)/step]||{o:44176.6,h:44176.6,l:44176.6,c:44176.6,v:1};
    return [t,q.o,q.h,q.l,q.c,q.v,t+step-1,100,10,0,60];
   });
  },
  async loadAux(sym,from,to,rules,signal,scoreOnly){calls.push([rules.matrixMinutes,!!scoreOnly]);return {};}
 };
 const execute=scope.window.PusulaCzfRuleBuilder.execute;
 await assert.rejects(execute({...params,rules:{cap:80}}),/piyasa değeri sıralaması/);
 const base=await execute(params);
 assert.ok(base.rows[0].out.trades.length>0);assert.equal(calls.length,0);
 for(const key of ['volume','cvd']){
  const gated=await execute({...params,rules:{filters:{[key]:2}}});
  assert.equal(gated.coverage,1);assert.equal(gated.rows[0].out.trades.length+gated.rows[0].out.openCount,0);
 }
 const scored=await execute({...params,rules:{oiScorePercent:3,quality:80}});
 assert.deepEqual(calls,[[30,true]]);
 assert.match(scored.roster[0].reason,/OI geçmişi eksik/);
 assert.equal(scored.rows[0].out.trades.length+scored.rows[0].out.openCount,0);
 const funding=await execute({...params,rules:{filters:{funding:2}}});
 assert.deepEqual(calls,[[30,true],[30,false]]);
 assert.equal(funding.coverage,0);assert.match(funding.skips[0],/doğrulanmış geçmiş veri yok/);
});

test('Market filters use confirmed aggregated quote data, funding and OI points',()=>{
 const step=60000,T=1760000000000-(1760000000000%(2*step));
 const raw=Array.from({length:208},(_,i)=>{
  const recent=i>=202, t=T+i*step;
  return [t,100,recent?105:101,100,100,1,t+step-1,recent?500:100,1,0,recent?300:60];
 });
 const checked=matrix.checked(raw,T,T+208*step,step),agg=matrix.aggregate(checked,2);
 assert.equal(agg.at(-1).q,1000);assert.equal(agg.at(-1).buyQ,600);
 const at=agg.at(-1).closeTime, pair='BTCUSDT';
 const aux={funding:Array.from({length:104},(_,i)=>({symbol:pair,fundingTime:at-(103-i)*step,fundingRate:i>=101?-.05:-.01})),
  oi:[{symbol:pair,timestamp:at-6*step,sumOpenInterest:100},{symbol:pair,timestamp:at,sumOpenInterest:105}]};
 const rules={filters:{volume:2,volatility:2,cvd:2,funding:2},oiScorePercent:5};
 const map=api.ruleMarketFrames(agg,2,rules,aux,pair);
 assert.ok(map.get(at).scanScore>=2);assert.equal(map.get(at).qualityMetrics.volume,5);
 assert.ok(Math.abs(map.get(at).oiChange-5)<1e-9);
 assert.equal(api.qualityScore(map.get(at),rules,1),100);
 assert.equal(api.qualityScore(map.get(at),rules,-1),96);
});

function riskReplay({rules={},last={},upper=null,chartSignal={},to=6*3600000}={}){
 const H=3600000, price=[100,100,100,100,100,100]; 
 const chart=price.map((o,i)=>({t:i*H,closeTime:(i+1)*H,o,h:o+1,l:o-1,c:o,...(i===2?last:{})}));
 const ch=chart.map((b,i)=>({at:b.closeTime,buy:i===1,sell:i===3,...(i===2?chartSignal:{})}));
 const plan={study:'chart',chart:60,entry:'signal',exit:'opposite',upperStudy:upper?'up':'',upper:upper?180:null,condition:'sign'};
 const series=new Map([['chart|60',ch],...(upper?[['up|180',upper]]:[])]);
 const risk={stop:api.stopSettings(rules),check:api.stopReplayBar,avwap:api.avwapExit,pnl:api.stagePnl};
 return matrix.replay([{pair:'BTCUSDT',series,bars:new Map([[60,chart]]),stopBars:chart}],plan,{from:0,to,size:100,fee:0,risk});
}
test('selected rule replay applies only enabled stops, partial fills and same-candle conservative order',()=>{
 const last={h:105,l:96,c:99};
 const stopped=riskReplay({rules:{startStop:3,partialPct:50},last});
 assert.equal(stopped.trades[0].reason,'Başlangıç stopu: %3');assert.equal(stopped.trades[0].exit,97);
 assert.equal(stopped.trades[0].partial,undefined);
 const partial=riskReplay({rules:{startStop:4,partialPct:50,remainderStop:2},last:{...last,l:97}});
 assert.equal(partial.trades[0].exit,98);assert.equal(partial.trades[0].partial.price,102);
 assert.ok(Math.abs(partial.trades[0].net)<1e-9);
 assert.match(partial.trades[0].reason,/%50 kapandı · Kalan pozisyon stopu/);
 const signalOnly=riskReplay({last});
 assert.equal(signalOnly.trades[0].reason,'Ters sinyal');
 const final=riskReplay({rules:{startStop:3},last,to:3*3600000});
 assert.equal(final.trades[0].exitAt,3*3600000);
});

test('AVWAP stop uses graph or confirmed upper line after the chosen profit trigger',()=>{
 const H=3600000,last={h:106,l:99,c:100};
 const graph=riskReplay({rules:{avwapStop:'chart5'},last,chartSignal:{stopLo:101}});
 assert.match(graph.trades[0].reason,/Grafik zaman #1 AVWAP/);
 const noTrigger=riskReplay({rules:{avwapStop:'chart10'},last,chartSignal:{stopLo:101}});
 assert.equal(noTrigger.trades[0].reason,'Ters sinyal');
 const confirmed=[{at:0,dir:1,stopLo:98},{at:3*H,dir:1,stopLo:101}];
 const asYetUnclosed=[confirmed[0],{at:6*H,dir:1,stopLo:101}];
 assert.match(riskReplay({rules:{avwapStop:'upper5'},last,upper:confirmed}).trades[0].reason,/Üst zaman #1 AVWAP/);
 assert.equal(riskReplay({rules:{avwapStop:'upper5'},last,upper:asYetUnclosed}).trades[0].reason,'Ters sinyal');
});

test('every built-in CZF or MTF Pine study runs its actual signal calculation',async()=>{
 const raw=bars.map(b=>[b.t,b.o,b.h,b.l,b.c,b.v,b.closeTime-1]);
 const studies=catalog.filter(item=>!item.visualOnly&&matrix.family(item));
 assert.deepEqual(Array.from(studies,x=>x.id).sort(),['n_arsi','p_czf_liq','p_czf_liq_next','p_czf_makine_rbb_vwap','p_czf_vwap_fib','p_czf_vwap_mtf','p_rsi_pro_arsi_mtf','s_czf_makine_rbb_vwap','s_czf_makine_sta'].sort());
 for(const item of studies){
  assert.equal(matrix.adapter(item),item.id);
  const seq=await matrix.study(raw,item,30,pine,'BTCUSDT',new Map());
  assert.equal(seq.length,bars.length,item.id);
  assert.ok(seq.some(x=>x.buy||x.sell),item.id);
  if(matrix.hasAvwap(item.id))assert.ok(seq.some(x=>x.low[0]||x.high[0]),item.id);
 }
 assert.equal(matrix.adapter({id:'custom',name:'Benim MTF',code:'//@version=6\nstrategy("User")'}),'s_czf_makine_sta');
 assert.equal(matrix.adapter({id:'custom',name:'Renkli MTF',code:'//@version=6\nindicator("User")\nplot(close)'}),null);
});

test('independent function menus retain alternate values without pretending unsupported functions exist',()=>{
 assert.ok(matrix.optionCatalog('s_czf_makine_sta','entry').some(([key])=>key==='birth3'));
 assert.ok(!matrix.options('s_czf_makine_sta','entry').some(([key])=>key==='birth3'));
 assert.ok(matrix.optionCatalog('n_arsi','upper').some(([key])=>key==='visible3'));
 assert.ok(!matrix.options('n_arsi','upper').some(([key])=>key==='visible3'));
 assert.ok(matrix.hasAvwap('s_czf_makine_rbb_vwap'));
});

test('remaining stop Off prevents a new stop but retains the existing protection',()=>{
 const noNew=riskReplay({rules:{partialPct:50,remainderStop:'0'},last:{h:105,l:97,c:99}});
 assert.equal(api.stopSettings({remainderStop:'0'}).remainderStop,0);
 assert.equal(api.stopSettings({remainderStop:null}).remainderStop,2);
 assert.equal(api.stopSettings({}).remainderStop,2);
 assert.equal(noNew.trades[0].partial.pct,50);
 assert.match(noNew.trades[0].reason,/Ters sinyal/);

 const H=3600000,opts=api.stopSettings({partialPct:50,remainderStop:0,startStop:4});
 const p={side:1,price:100,remaining:1,peak:0};
 assert.equal(api.stopReplayBar(p,{t:0,o:100,h:103,l:98,c:101},opts,100,0,H),null);
 assert.equal(p.remaining,.5);
 const hit=api.stopReplayBar(p,{t:H,o:99,h:100,l:95,c:98},opts,100,0,H);
 assert.equal(hit.price,96);

 const q={side:-1,price:100,remaining:1,peak:0};
 const off=api.stopSettings({partialPct:50,remainderStop:0});
 assert.equal(api.stopReplayBar(q,{t:0,o:100,h:106,l:97,c:102},off,100,0,H),null);
 assert.equal(q.remaining,.5);
 assert.equal(api.stopReplayBar(q,{t:H,o:102,h:109,l:100,c:107},off,100,0,H),null);
});

test('CZF optional scan cap and classic AVWAP fields can explicitly be disabled',()=>{
 const rows=[{pair:'B',score:1},{pair:'A',score:2},{pair:'C',score:null}];
 assert.equal(api.scanSettings({scanLimit:'0'}).scanLimit,0);
 assert.equal(api.scanSettings({}).scanLimit,100);
 assert.deepEqual(api.rankedAt(rows,0).map(x=>x.pair),['A','B']);
 const prev={lo3:true,lows:[false,false,false]}, born={lo3:true,lows:[false,true,false]};
 assert.equal(api.entryRule(prev,born,{mode:'line',line:0}),null);
 assert.equal(api.entryRule(prev,{...born,buy:true},{mode:'none'}),null);
 assert.equal(api.entryRule(prev,{...born,lo3:false,buy:true},{mode:'signal',upperOff:true}).side,1);
 assert.equal(api.entryRule(prev,{...born,lo3:false,buy:true},{mode:'signal'}),null);
});

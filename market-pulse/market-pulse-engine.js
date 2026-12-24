/* Piyasa Nabzı Motoru — standalone, v0.1, research/shadow only. No order or bot side effects. */
(function(root,factory){ if(typeof module==='object'&&module.exports)module.exports=factory(require("./orderflow-context.js"));else root.PiyasaNabziMotoru=factory(root.PusulaOrderflowContext); })(typeof globalThis==='object'?globalThis:this,function(flowContext){
'use strict';
const VERSION='pulse-shadow-0.2', FRAME=14_400_000, CORE_SOURCE='BINANCE_USDM';
const clamp=x=>Math.max(-1,Math.min(1,x)), mean=a=>a.reduce((s,x)=>s+x,0)/a.length, med=a=>{const n=a.slice().sort((x,y)=>x-y);return n.length%2?n[n.length>>1]:(n[n.length/2-1]+n[n.length/2])/2;};
const finite=Number.isFinite, norm=s=>{const v=String(s||'').toUpperCase().replace(/\.P$/,'');return /^[A-Z0-9]{2,32}$/.test(v)?v:'';};
const OPTIONAL=Object.freeze({
 vix:{maxAge:3*86400000,unit:'index_or_usd',sources:['YAHOO_FINANCE'],scope:'GLOBAL'},
 dxy:{maxAge:3*86400000,unit:'index_or_usd',sources:['YAHOO_FINANCE'],scope:'GLOBAL'},
 us10y:{maxAge:3*86400000,unit:'percent',sources:['YAHOO_FINANCE'],scope:'GLOBAL'},
 gold:{maxAge:3*86400000,unit:'index_or_usd',sources:['YAHOO_FINANCE'],scope:'GLOBAL'},
 btcFee:{maxAge:15*60000,unit:'sat_per_vbyte',sources:['MEMPOOL_SPACE'],scope:'GLOBAL'},
 ethDominance:{maxAge:2*86400000,unit:'fraction',sources:['COINGECKO'],scope:'GLOBAL'},
 globalMcap:{maxAge:2*86400000,unit:'usd',sources:['COINGECKO'],scope:'GLOBAL'},
 fearGreed:{maxAge:2*86400000,unit:'index_0_100',sources:['ALTERNATIVE_ME'],scope:'GLOBAL'},
 stableSupplyUsdUnits:{maxAge:2*86400000,unit:'pegged_usd_units',sources:['DEFILLAMA'],scope:'GLOBAL'},
 stableSupplyGrowth7d:{maxAge:2*86400000,unit:'fraction',sources:['DEFILLAMA'],scope:'GLOBAL'},
 binanceFundingHourly:{maxAge:15*60000,unit:'fraction_per_hour',sources:[CORE_SOURCE],scope:'PAIR'},
 hyperFundingHourly:{maxAge:15*60000,unit:'fraction_per_hour',sources:['HYPERLIQUID'],scope:'PAIR'},
 topPositionRatio:{maxAge:30*60000,unit:'long_short_ratio',sources:[CORE_SOURCE],scope:'PAIR'},
 globalAccountRatio:{maxAge:30*60000,unit:'long_short_ratio',sources:[CORE_SOURCE],scope:'PAIR'},
 takerBuyShare:{maxAge:30*60000,unit:'fraction',sources:[CORE_SOURCE],scope:'PAIR'},
 hyperOpenInterest:{maxAge:15*60000,unit:'base_quantity',sources:['HYPERLIQUID'],scope:'PAIR'},
 hyperOracleBasis:{maxAge:15*60000,unit:'fraction',sources:['HYPERLIQUID'],scope:'PAIR'},
 fundingRate:{maxAge:12*3600000,unit:'fraction',sources:[CORE_SOURCE],scope:'PAIR'},
 openInterest:{maxAge:FRAME,unit:'contracts_or_base_quantity',sources:[CORE_SOURCE],scope:'PAIR'},
 openInterestChange:{maxAge:FRAME,unit:'fraction',sources:[CORE_SOURCE],scope:'PAIR'},
 observedLiquidationDelta:{maxAge:FRAME,unit:'observed_quote_usdt',sources:[CORE_SOURCE],scope:'PAIR'},
 btcDominance:{maxAge:2*86400000,unit:'fraction',sources:['COINGECKO','COINMARKETCAP'],scope:'GLOBAL'},
 nonBtcDominance:{maxAge:2*86400000,unit:'fraction',sources:['COINGECKO','COINMARKETCAP'],scope:'GLOBAL'},
 altDominanceExStable:{maxAge:2*86400000,unit:'fraction',sources:['COINGECKO','COINMARKETCAP'],scope:'GLOBAL'},
 pairDominance:{maxAge:2*86400000,unit:'fraction',sources:['COINGECKO','COINMARKETCAP'],scope:'PAIR'}
});
function normalizeKline(raw,availableAt,source=CORE_SOURCE){
 if(!Array.isArray(raw)||raw.length<11||source!==CORE_SOURCE)return null;
 const [openAt,o,h,l,c,q,closeAt,qv,trades,buy,buyq]=raw.map(Number);
 if(![openAt,o,h,l,c,q,closeAt,qv,trades,buy,buyq,availableAt].every(finite)||closeAt-openAt!==FRAME-1||openAt%FRAME!==0||availableAt<closeAt+1||qv<=0||buyq<0||buyq>qv||o<=0||c<=0||l<=0||h<Math.max(o,c)||l>Math.min(o,c))return null;
 return Object.freeze({openAt,closeAt:closeAt+1,availableAt,source,c,qv,buyq});
}
function metricAt(rows,key,scope,at){
 const def=OPTIONAL[key];if(!def)return {status:'UNREGISTERED',value:null};
 let best=null;
 for(const r of (rows||[])){
  if(r.key!==key||r.scope!==scope||r.unit!==def.unit||!def.sources.includes(r.source)||![r.eventAt,r.availableAt,r.value].every(finite)||r.availableAt<r.eventAt||r.availableAt>at||r.eventAt>at)continue;
  if(['takerBuyShare','ethDominance','btcDominance','nonBtcDominance','altDominanceExStable','pairDominance'].includes(key)&&(r.value<0||r.value>1)||['topPositionRatio','globalAccountRatio','openInterest','hyperOpenInterest'].includes(key)&&r.value<=0)continue;
  if(!best||r.eventAt>best.eventAt||(r.eventAt===best.eventAt&&r.availableAt>best.availableAt))best=r;
 }
 if(!best)return {status:'UNAVAILABLE',value:null};
 if(at-best.eventAt>=def.maxAge)return {status:'STALE',value:null,source:best.source,eventAt:best.eventAt,availableAt:best.availableAt,unit:def.unit};
 return {status:'READY',value:best.value,source:best.source,eventAt:best.eventAt,availableAt:best.availableAt,unit:def.unit};
}
function perPair(rawRows,at){
 // Input is source-verified bars. No receive-time assumption in live caller.
 const m=new Map(),dupes=new Set();for(const b of rawRows||[]){
  if(!b||b.source!==CORE_SOURCE||![b.openAt,b.closeAt,b.availableAt,b.c,b.qv,b.buyq].every(finite)||b.closeAt-b.openAt!==FRAME||b.openAt%FRAME!==0||b.availableAt<b.closeAt||b.availableAt>at||b.closeAt>at||b.c<=0||b.qv<=0||b.buyq<0||b.buyq>b.qv)continue;
  if(m.has(b.closeAt)){dupes.add(b.closeAt);m.delete(b.closeAt);}else if(!dupes.has(b.closeAt))m.set(b.closeAt,b);
 }
 const expected=Math.floor(at/FRAME)*FRAME,last=m.get(expected);
 if(!last)return {status:'INCOMPLETE',trend:null,flow:null,ret:null,closedBarAt:null};
 function window(n){const a=[];for(let j=n-1;j>=0;j--){const b=m.get(expected-j*FRAME);if(!b)return null;a.push(b);}return a;}
 const w72=window(72),w18=window(18),w6=window(6),previous=m.get(expected-6*FRAME);
 const trend=w18&&w72?clamp((mean(w18.map(x=>x.c))/mean(w72.map(x=>x.c))-1)/.025):null;
 const flow=w6?clamp(w6.reduce((s,x)=>s+2*x.buyq-x.qv,0)/w6.reduce((s,x)=>s+x.qv,0)/.055):null;
 const ret=previous?last.c/previous.c-1:null;
 return {status:[trend,flow,ret].every(finite)?'READY':'INCOMPLETE',trend,flow,ret,closedBarAt:expected,availableAt:last.availableAt};
}
function analyze({barsBySymbol,observations=[],universe,at,minimumAltCoverage=10}){
 if(!finite(at))throw new TypeError('UTC epoch milliseconds required');
 if(!Array.isArray(universe))throw new TypeError('explicit as-of universe required');
 const symbols=[...new Set(universe.map(norm).filter(Boolean))],by={};for(const s of symbols)by[s]=perPair(barsBySymbol[s],at);
 const b=by.BTCUSDT||{}, alts=symbols.filter(s=>s!=='BTCUSDT');
 const altTr=alts.map(s=>by[s].trend).filter(finite),altFl=alts.map(s=>by[s].flow).filter(finite);
 const breadth=altTr.length>=minimumAltCoverage?altTr.filter(x=>x>0).length/altTr.length*2-1:null;
 const basketFlow=altFl.length>=minimumAltCoverage?med(altFl):null;
 const globalTrend=finite(b.trend)&&finite(breadth)?(b.trend+breadth)/2:null;
 const globalFlow=finite(b.flow)&&finite(basketFlow)?(b.flow+basketFlow)/2:null;
 const globals={globalTrend,globalFlow,breadth,observedAltCount:altTr.length,universeCount:symbols.length,btcTrend:b.trend??null,btcFlow:b.flow??null};
 const optionalGlobal={};for(const [key,d] of Object.entries(OPTIONAL))if(d.scope==='GLOBAL')optionalGlobal[key]=metricAt(observations,key,'GLOBAL',at);
 const out={};for(const s of symbols){const p=by[s];const btc=s==='BTCUSDT';const relative=btc||!finite(p.ret)||!finite(b.ret)?null:clamp((p.ret-b.ret)/.06);
  const features={globalTrend,globalFlow,pairTrend:btc?null:p.trend,pairFlow:btc?null:p.flow,relativeStrength:relative};
  const required=btc?[features.globalTrend,features.globalFlow]:Object.values(features);
  const valid=required.every(finite);const score=valid?mean(required):null;const direction=!valid?'UNKNOWN':score>=.15?'BULL':score<=-.15?'BEAR':'NEUTRAL';
  const pairMetrics={};for(const [key,d] of Object.entries(OPTIONAL))if(d.scope==='PAIR')pairMetrics[key]=metricAt(observations,key,s,at);
  out[s]=Object.freeze({symbol:s,asOf:at,closedBarAt:p.closedBarAt,status:valid?'READY':'INCOMPLETE',coreCoverage:required.filter(finite).length/required.length,contextScore:score,direction,features,optionalMetrics:Object.assign({},optionalGlobal,pairMetrics),diagnostics:flowContext?.diagnostic(pairMetrics,at)||null,source:CORE_SOURCE,mode:'SHADOW_ONLY',adjustment:0,allowTradeOverride:false});
 }
 return Object.freeze({name:'Piyasa Nabzı Motoru',version:VERSION,asOf:at,frameMs:FRAME,mode:'SHADOW_ONLY',global:globals,optionalGlobal,bySymbol:out});
}
function readForBot(snapshot,symbol,decisionAt){
 const row=snapshot?.bySymbol?.[norm(symbol)];if(!finite(decisionAt)||snapshot?.synthetic===true||!row||snapshot.asOf>decisionAt||decisionAt-snapshot.asOf>=FRAME||!finite(row.closedBarAt)||decisionAt>=row.closedBarAt+FRAME||row.status!=='READY')return {available:false,direction:'UNKNOWN',score:null,adjustment:0,allowTradeOverride:false,mode:'SHADOW_ONLY'};
 return {available:true,direction:row.direction,score:row.contextScore,coreCoverage:row.coreCoverage,asOf:row.asOf,adjustment:0,allowTradeOverride:false,mode:'SHADOW_ONLY'};
}
return Object.freeze({VERSION,FRAME,OPTIONAL,normalizeKline,metricAt,analyze,readForBot});
});

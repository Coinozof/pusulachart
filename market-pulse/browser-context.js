/* Public-source read-only observation. Explicit click only; no interval polling.
 * Everything has source/receipt/event timestamps, absent is null; no order path. */
(function(root,make){const x=make();if(typeof module==='object'&&module.exports)module.exports=x;else root.PusulaBrowserPulse=x;})(globalThis,function(){'use strict';
const MIN=60000,H=60*MIN,DAY=24*H;
const defs={vix:3*DAY,dxy:3*DAY,us10y:3*DAY,gold:3*DAY,btcFee:15*MIN,fearGreed:2*DAY,btcDominance:2*DAY,ethDominance:2*DAY,globalMcap:2*DAY,binanceFundingHourly:15*MIN,hyperFundingHourly:15*MIN,topPositionRatio:30*MIN,globalAccountRatio:30*MIN,takerBuyShare:30*MIN,openInterestChange:2*H,hyperOpenInterest:15*MIN,hyperOracleBasis:15*MIN,binanceFunding:15*MIN};
const finite=Number.isFinite,numeric=x=>x===null||x===undefined||x===''?null:Number.isFinite(Number(x))?Number(x):null;
function observation(value,source,eventAt,availableAt,key){value=numeric(value);eventAt=numeric(eventAt);if(value===null||eventAt===null||!finite(availableAt)||eventAt>availableAt||['btcDominance','ethDominance','takerBuyShare'].includes(key)&&(value<0||value>1)||['topPositionRatio','globalAccountRatio','hyperOpenInterest','globalMcap'].includes(key)&&value<=0||key==='fearGreed'&&(value<0||value>100))return null;return {value,source,eventAt,availableAt};}
function status(row,key,at){if(!row||!finite(row.eventAt)||!finite(row.availableAt)||row.eventAt>row.availableAt||row.availableAt>at)return {status:'UNAVAILABLE',value:null};return at-row.eventAt>=(defs[key]||30*MIN)?{...row,status:'STALE',lastValue:row.value,value:null}:{...row,status:'READY'};}
const fapi='https://fapi.binance.com';
function create({get,post,now=Date.now}){
 const global={},pairs=new Map();let gp=null,globalAt=0,globalWait=5*MIN,mp=null,macroAt=0,macroWait=15*MIN;const last=new Map(),pairWait=new Map(),inflight=new Map();const RETRY=8000;
 const health=new Map();
 function track(url,result){const u=new URL(url),pair=u.searchParams.get('symbol')||'',key=u.hostname+u.pathname+'|'+pair;if(!health.has(key)&&health.size>=144)health.delete(health.keys().next().value);const old=health.get(key)||{};health.set(key,{source:u.hostname,path:u.pathname,pair,attemptAt:result.at,lastSuccess:result.ok?result.at:old.lastSuccess??null,lastFailure:result.ok?old.lastFailure??null:result.at,status:result.ok?'RECEIVED':'FAILED'});return result;}
 const run=(url,body)=>Promise.resolve().then(()=>body?post(url,body):get(url)).then(value=>({value,at:now(),ok:value!==null&&value!==undefined})).catch(()=>({value:null,at:now(),ok:false})).then(result=>track(url,result));
 function set(dst,key,value,source,event,at){const x=observation(value,source,event,at,key);if(x)dst[key]=x;}
 async function globalRefresh(){
 if(gp)return gp;if(globalAt&&now()-globalAt<globalWait)return;
 gp=(async()=>{const [a,b]=await Promise.all([run('https://api.alternative.me/fng/?limit=1'),run('https://api.coingecko.com/api/v3/global')]);const f=a.value?.data?.[0],g=b.value?.data;
 if(f)set(global,'fearGreed',f.value,'ALTERNATIVE_ME',Number(f.timestamp)*1000,a.at);
 if(g){const t=Number(g.updated_at)*1000;const btc=numeric(g.market_cap_percentage?.btc),eth=numeric(g.market_cap_percentage?.eth);if(btc!==null)set(global,'btcDominance',btc/100,'COINGECKO',t,b.at);if(eth!==null)set(global,'ethDominance',eth/100,'COINGECKO',t,b.at);set(global,'globalMcap',g.total_market_cap?.usd,'COINGECKO',t,b.at);}globalWait=a.ok&&b.ok&&f&&g?5*MIN:RETRY;globalAt=now();})().finally(()=>gp=null);return gp;
 }
 async function refreshMacro(){
 if(mp)return mp;if(macroAt&&now()-macroAt<macroWait)return view('');
 mp=(async()=>{const specs=[['vix','^VIX'],['dxy','DX-Y.NYB'],['us10y','^TNX'],['gold','GC=F']];
 const [batch,b]=await Promise.all([run('https://pusula-veri.coinozof.workers.dev/quotes?symbols='+encodeURIComponent(specs.map(x=>x[1]).join(','))),run('https://mempool.space/api/v1/fees/recommended')]);
 const rows=Array.isArray(batch.value?.quotes)?batch.value.quotes:[];let validCount=0;
 for(const [key,sym] of specs){const q=rows.find(x=>x.symbol===sym);if(q&&numeric(q.price)>0&&numeric(q.time)>0&&q.time<=batch.at){set(global,key,q.price,'PUSULA_VERI_YAHOO',q.time,batch.at);validCount++;}}
 if(b.value)set(global,'btcFee',b.value.fastestFee,'MEMPOOL_SPACE',b.at,b.at);
 macroWait=validCount===specs.length&&b.ok?15*MIN:RETRY;macroAt=now();return view('');})().finally(()=>mp=null);return mp;
 }
 async function pairRefresh(symbol){
 if(!/^[A-Z0-9]{2,20}USDT$/.test(symbol))return;if(inflight.has(symbol))return inflight.get(symbol);if(last.has(symbol)&&now()-last.get(symbol)<(pairWait.get(symbol)||MIN))return;
 if(!pairs.has(symbol)&&pairs.size>=24){const k=pairs.keys().next().value;pairs.delete(k);last.delete(k);pairWait.delete(k);}
 const p=pairs.get(symbol)||{};pairs.set(symbol,p);const coin=symbol.slice(0,-4);
 const q=(path,period,limit)=>fapi+'/futures/data/'+path+'?symbol='+encodeURIComponent(symbol)+'&period='+period+'&limit='+limit;
 const promise=(async()=>{
 const [fr,ints,hyper,accounts,top,taker,oi]=await Promise.all([run(fapi+'/fapi/v1/premiumIndex?symbol='+symbol),run(fapi+'/fapi/v1/fundingInfo'),run('https://api.hyperliquid.xyz/info',{type:'metaAndAssetCtxs'}),run(q('globalLongShortAccountRatio','5m',2)),run(q('topLongShortPositionRatio','5m',2)),run(q('takerlongshortRatio','5m',2)),run(q('openInterestHist','1h',25))]);
 const f=fr.value;if(f?.symbol===symbol){set(p,'binanceFunding',f.lastFundingRate,'BINANCE_USDM',f.time,fr.at);if(Array.isArray(ints.value)){const h=Number(ints.value.find(x=>x.symbol===symbol)?.fundingIntervalHours??8),v=numeric(f.lastFundingRate);if(v!==null&&h>0&&h<=12)set(p,'binanceFundingHourly',v/h,'BINANCE_USDM',f.time,Math.max(fr.at,ints.at));}}
 const hv=hyper.value;if(Array.isArray(hv)&&Array.isArray(hv[0]?.universe)&&Array.isArray(hv[1])){const idx=hv[0].universe.findIndex(x=>x.name===coin),x=hv[1][idx];if(idx>=0&&x){set(p,'hyperFundingHourly',x.funding,'HYPERLIQUID',hyper.at,hyper.at);set(p,'hyperOpenInterest',x.openInterest,'HYPERLIQUID',hyper.at,hyper.at);const m=numeric(x.markPx),o=numeric(x.oraclePx);if(m>0&&o>0)set(p,'hyperOracleBasis',m/o-1,'HYPERLIQUID',hyper.at,hyper.at);}}
 const latest=(result,field)=>Array.isArray(result.value)?result.value.filter(x=>Number(x.timestamp)<=result.at&&(!x.symbol||x.symbol===symbol)).sort((a,b)=>Number(a.timestamp)-Number(b.timestamp)).at(-1):null;
 for(const [r,key] of [[accounts,'globalAccountRatio'],[top,'topPositionRatio']]){const x=latest(r);if(x)set(p,key,x.longShortRatio,'BINANCE_USDM',x.timestamp,r.at);}
 const tr=latest(taker),buy=numeric(tr?.buyVol),sell=numeric(tr?.sellVol);if(buy!==null&&sell!==null&&buy>=0&&sell>=0&&buy+sell>0)set(p,'takerBuyShare',buy/(buy+sell),'BINANCE_USDM',tr.timestamp,taker.at);
 const rows=Array.isArray(oi.value)?oi.value.filter(x=>x.symbol===symbol&&Number(x.timestamp)<=oi.at).sort((a,b)=>Number(a.timestamp)-Number(b.timestamp)):[];const b=rows.at(-1),a=rows.find(x=>Number(x.timestamp)===Number(b?.timestamp)-24*H);const av=numeric(a?.sumOpenInterest),bv=numeric(b?.sumOpenInterest);if(av>0&&bv>0)set(p,'openInterestChange',bv/av-1,'BINANCE_USDM',b.timestamp,oi.at);
 pairWait.set(symbol,[fr,ints,hyper,accounts,top,taker,oi].every(x=>x.ok)?MIN:RETRY);last.set(symbol,now());})().finally(()=>inflight.delete(symbol));inflight.set(symbol,promise);return promise;
 }
 function view(symbol){const p=pairs.get(symbol)||{},at=now(),out={};for(const k of Object.keys(defs))out[k]=status(global[k]||p[k],k,at);return {at,symbol,metrics:out,health:[...health.values()].filter(x=>!x.pair||x.pair===symbol).map(x=>({...x}))};}
 async function refresh(symbol){await Promise.all([globalRefresh(),pairRefresh(symbol)]);return view(symbol);}
 return {view,refresh,refreshMacro};
}
return {create,observation,status,defs};
});

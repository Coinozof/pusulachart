/* Independent context-only diagnostics inspired by TradeBobby MIT. No trade execution. */
(function(root,factory){const x=factory();if(typeof module==='object'&&module.exports)module.exports=x;else root.PusulaOrderflowContext=x;})(globalThis,function(){'use strict';
const H=3600000;
function fundingGap(bin,hyper,at){
 const valid=(x,source)=>x?.status==='READY'&&x.source===source&&x.unit==='fraction_per_hour'&&Number.isFinite(x.value)&&Number.isFinite(x.eventAt)&&Number.isFinite(x.availableAt)&&x.availableAt>=x.eventAt&&x.availableAt<=at&&at-x.eventAt<15*60000;
 if(!valid(bin,'BINANCE_USDM')||!valid(hyper,'HYPERLIQUID')||Math.abs(bin.eventAt-hyper.eventAt)>5*60000)return {status:'UNAVAILABLE',value:null,unit:'fraction_per_hour'};
 return {status:'READY',value:bin.value-hyper.value,unit:'fraction_per_hour',eventAt:Math.min(bin.eventAt,hyper.eventAt),availableAt:Math.max(bin.availableAt,hyper.availableAt),source:'BINANCE_USDM / HYPERLIQUID'};
}
function diagnostic(metrics,at){
 const read=k=>{const x=metrics[k];return x?.status==='READY'&&Number.isFinite(x.value)&&x.availableAt<=at?x.value:null;};
 const funding=read('binanceFundingHourly'),oi=read('openInterestChange'),taker=read('takerBuyShare'),rat=read('topPositionRatio'),acc=read('globalAccountRatio');
 const matching=[funding,oi,taker,rat,acc].filter(Number.isFinite).length;
 const warnings=[];
 if(Number.isFinite(funding)&&Number.isFinite(oi)&&Number.isFinite(rat)){
  if(oi>0&&funding>0.00005&&rat>1.2)warnings.push('LONG_CROWD');
  if(oi>0&&funding<-.00005&&rat<.8)warnings.push('SHORT_CROWD');
 }
 if(Number.isFinite(taker)&&Number.isFinite(oi)&&oi<0)warnings.push('OI_DOWN_FLOW_NOT_CAPITAL');
 if(Number.isFinite(rat)&&Number.isFinite(acc)&&Math.sign(rat-1)!==Math.sign(acc-1)&&Math.abs(rat-1)>.1&&Math.abs(acc-1)>.1)warnings.push('POSITION_ACCOUNT_DIVERGENCE');
 const gap=fundingGap(metrics.binanceFundingHourly,metrics.hyperFundingHourly,at);
 return {coverage:matching/5,warnings,fundingGap:gap,mode:'SHADOW_ONLY',adjustment:0,allowTradeOverride:false};
}
function localFundingOverview(rows,receivedAt,at){
 if(!Number.isFinite(receivedAt)||receivedAt>at||at-receivedAt>=120000)return {status:'STALE',count:0,positive:null,negative:null};
 const x=[...(rows||[])].filter(z=>Number.isFinite(z?.funding)&&Number.isFinite(z.eventAt)&&z.eventAt<=at&&at-z.eventAt<120000);
 if(!x.length)return {status:'UNAVAILABLE',count:0,positive:null,negative:null};
 return {status:'READY',count:x.length,positive:x.filter(z=>z.funding>0).length/x.length,negative:x.filter(z=>z.funding<0).length/x.length};
}
return {fundingGap,diagnostic,localFundingOverview};
});

/* Independent cross-market evidence review; no network, model API or order decisions.
 * Inspired by ZhuLinsen/daily_stock_analysis market-specific support and diagnostics. */
(function(root,make){const api=make();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaMarketReview=api;})(globalThis,function(){'use strict';
const H=3600000,D=24*H,groups=[
 {id:'US',name:'ABD endeksleri',ids:['DJI','SPX','NDX']},
 {id:'EU',name:'Avrupa endeksleri',ids:['DAX','FTSE','CAC40','STOXX50']},
 {id:'ASIA',name:'Asya endeksleri',ids:['N225','HSI','SSEC']},
 {id:'TR',name:'BIST endeksleri',ids:['XU100','XU030']},
 {id:'FX',name:'Döviz (USD çaprazları)',ids:['EURUSD','GBPUSD','USDJPY','USDCHF','AUDUSD']},
 {id:'ETF',name:'ETF örneklemi',ids:['SPY','QQQ','IWM','GLD','SLV','TLT','IEF']}
];
function quote(q,at){if(!q||!Number.isFinite(at)||!Number.isFinite(q.eventAt)||q.eventAt<=0||q.eventAt>at||!Number.isFinite(q.price)||q.price<=0||!Number.isFinite(q.prevClose)||q.prevClose<=0)return {status:'UNAVAILABLE',change:null};const age=at-q.eventAt;if(age>3*D)return {status:'STALE',change:null,eventAt:q.eventAt};return {status:age>30*60000||!q.sessionOpen?'LAST_MARKET_VALUE':'RECENT',change:q.price/q.prevClose-1,eventAt:q.eventAt};}
function review(quotes,at){return groups.map(g=>{const rows=g.ids.map(id=>({id,...quote(quotes[id],at)})),recent=rows.filter(x=>x.status==='RECENT'),available=rows.filter(x=>x.change!==null),mixedTimes=recent.length!==available.length;
 const marketIndex=['US','EU','ASIA','TR'].includes(g.id),coherent=recent.length>=Math.max(2,Math.ceil(g.ids.length*.67))&&(Math.max(...recent.map(x=>x.eventAt))-Math.min(...recent.map(x=>x.eventAt))<=30*60000);
 const up=recent.filter(x=>x.change>.0005).length,down=recent.filter(x=>x.change<-.0005).length,flat=recent.length-up-down;
 let direction=marketIndex&&coherent?(up>down&&up/recent.length>=2/3?'UP':down>up&&down/recent.length>=2/3?'DOWN':'MIXED'):'UNAVAILABLE';
 // FX/ETF baskets combine dissimilar exposures, so no aggregate risk-on/risk-off conclusion.
 return {...g,rows,recent:recent.length,available:available.length,missing:g.ids.length-available.length,stale:rows.filter(x=>x.status==='STALE').length,up,down,flat,direction,mixedTimes};
});}
const required={crypto:['btcDominance','fearGreed','binanceFundingHourly','openInterestChange','takerBuyShare'],macro:['vix','dxy','us10y','gold']};
function evidence(metrics){return Object.entries(required).map(([kind,keys])=>{const missing=keys.filter(k=>{const x=metrics?.[k];return x?.status!=='READY'||!Number.isFinite(x.value);});return {kind,ready:keys.length-missing.length,total:keys.length,missing,complete:missing.length===0};});}
return {groups,quote,review,evidence};});

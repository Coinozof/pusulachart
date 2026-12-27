/* Executable USD-M quotes and settled funding only. This transport helper
 * performs no strategy, account, order or ledger mutation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaPaperMarketCloseData=api;})(globalThis,function(){'use strict';
async function fetchData(host,symbols,since,signal,clock=Date.now){
 if(!host?.request||!Array.isArray(symbols)||!Number.isSafeInteger(since)||since<0)throw Error('USD-M bağlantısı veya doğrulanmış son sınır eksik.');
 const syms=[...new Set(symbols)],funding={},quotes={};if(syms.some(s=>typeof s!=='string'||!/^[A-Z0-9_]{3,40}$/.test(s)))throw Error('Geçersiz açık parite.');
 const until=clock();if(since>until)throw Error('Son gözlem zamanı geçersiz.');
 const check=()=>{if(signal?.aborted)throw Error('İşlem iptal edildi; kayıtlar korundu.');};
 for(const symbol of syms){
  const out=[];let cursor=since;
  while(cursor<=until){
   check();const rows=await host.request('/fundingRate',{symbol,startTime:cursor,endTime:until,limit:1000},signal);
   if(!Array.isArray(rows)||rows.length>1000)throw Error(symbol+' fonlama verisi alınamadı.');
   let last=cursor-1;
   for(const r of rows){const t=Number(r?.fundingTime),rate=Number(r?.fundingRate),mark=Number(r?.markPrice);
    if(r?.symbol!==symbol||!Number.isSafeInteger(t)||t<=last||t>until||!Number.isFinite(rate)||!(mark>0&&Number.isFinite(mark)))throw Error(symbol+' fonlama kaydı doğrulanamadı.');
    out.push({symbol,fundingTime:t,fundingRate:rate,markPrice:mark});last=t;
   }
   if(rows.length<1000)break;
   cursor=last+1;
  }
  funding[symbol]=out;
 }
 check();if(!syms.length)return {now:clock(),since,quotes,funding};
 // Fetch the book last so earlier funding pagination cannot stale exit prices.
 const book=await host.request('/ticker/bookTicker',{},signal);check();const now=clock();
 if(!Array.isArray(book))throw Error('Güncel USD-M alış/satış kotasyonu alınamadı.');
 for(const symbol of syms){
  const matches=book.filter(x=>x?.symbol===symbol);
  if(matches.length!==1)throw Error(symbol+' için tek doğrulanmış kotasyon yok.');
  const q=matches[0],bid=Number(q.bidPrice),ask=Number(q.askPrice),exchangeAt=Number(q.time);
  if(![bid,ask,exchangeAt].every(Number.isFinite)||!(bid>0&&ask>=bid&&exchangeAt<=now&&now-exchangeAt<=15000))throw Error(symbol+' güncel kotasyon yok; pozisyon korunuyor.');
  quotes[symbol]={source:'BINANCE_USDM',bid,ask,exchangeAt,receivedAt:now};
 }
 return {now,since,quotes,funding};
}
return {fetchData};
});

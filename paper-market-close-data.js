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
 const data=await fetchQuotes(host,syms,signal,clock);
 return {...data,since,funding};
}
async function fetchQuotes(host,syms,signal,clock=Date.now){
 const quotes={},book=await host.request('/ticker/bookTicker',{},signal);
 if(signal?.aborted)throw Error('İşlem iptal edildi; kayıtlar korundu.');
 const now=clock();
 if(!Array.isArray(book))throw Error('Güncel USD-M alış/satış kotasyonu alınamadı.');
 for(const symbol of syms){
  const matches=book.filter(x=>x?.symbol===symbol);
  if(matches.length!==1)throw Error(symbol+' için tek doğrulanmış kotasyon yok.');
  const q=matches[0],bid=Number(q.bidPrice),ask=Number(q.askPrice),exchangeAt=Number(q.time);
  if(![bid,ask,exchangeAt].every(Number.isFinite)||!(bid>0&&ask>=bid&&exchangeAt<=now&&now-exchangeAt<=15000))throw Error(symbol+' güncel kotasyon yok; pozisyon korunuyor.');
  quotes[symbol]={source:'BINANCE_USDM',bid,ask,exchangeAt,receivedAt:now};
 }
 return {now,quotes};
}
// Native journal rows retain their own partial/add fills. Reconstruct remaining
// quantity at each real settlement, refusing ambiguous or incomplete records.
function nativeFunding(row,rows,now){
 const opened=Number(row.entryAt),remaining=Number(row.qty),side=row.side==='LONG'?1:row.side==='SHORT'?-1:0;
 if(!Number.isSafeInteger(opened)||!(remaining>0)||!side||!Array.isArray(rows))throw Error('Sanal pozisyonun fonlama geçmişi doğrulanamadı.');
 const required=rows.filter(x=>x.fundingTime>opened&&x.fundingTime<=now);
 if(!required.length)return 0;
 const events=[],put=(at,kind,qty,pct)=>{if(!Number.isSafeInteger(at)||at<opened||at>now||kind==='pct'&&!(pct>0&&pct<1)||kind!=='pct'&&!(qty>0))throw Error('Kısmi işlem zamanı veya miktarı eksik; fonlama hesaplanmadı.');events.push({at,kind,qty,pct});};
 const rev=Array.isArray(row.revFills)?row.revFills:[];
 for(const f of rev){if(f.kind==='ADD_REV')put(f.at,'add',f.qty);else if(f.kind==='TP_REV')put(f.at,'exit',f.qty);}
 if(!rev.some(f=>f.kind==='TP_REV')&&row.czfLiqPartialTaken){const f=row.czfLiqPartialFill;put(f?.at,'pct',null,Number(f?.pct)/100);}
 if(row.tp1Taken&&!row.czfLiqPartialTaken){const f=row.avwap3xPartialFill;put(f?.receivedAt??f?.exchangeAt,'pct',null,.5);}
 for(const f of (row.buyHistory||[]).slice(1)){if(!rev.some(r=>r.kind==='ADD_REV'&&r.at===f.at&&r.qty===f.qty))put(f.at,'add',f.qty);}
 events.sort((a,b)=>b.at-a.at);
 let total=0;
 for(const r of required){const t=Number(r.fundingTime),rate=Number(r.fundingRate),price=Number(r.markPrice);if(!Number.isSafeInteger(t)||!Number.isFinite(rate)||!(price>0))throw Error('Fonlama kaydı doğrulanamadı.');let qty=remaining;
  for(const f of events){if(f.at<=t)break;qty=f.kind==='pct'?qty/(1-f.pct):f.kind==='exit'?qty+f.qty:qty-f.qty;}
  if(!Number.isFinite(qty)||qty<0)throw Error('Fonlama miktarı doğrulanamadı.');total-=side*qty*price*rate;
 }
 return total;
}
return {fetchData,fetchQuotes,nativeFunding};
});

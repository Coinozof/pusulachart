/* News text interpretation (display only).
 * Adapted from TradingMCP's MIT-licensed keyword-score, exact symbol matching
 * and per-article +/-0.05 classification. See NEWS-SENTIMENT-NOTICE.md.
 * No provider, network access, personal data, trading or AI/macro score input.
 */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PusulaNewsSentiment=factory();})(globalThis,function(){
'use strict';
const DAY=86400000,THRESHOLD=.05;
const LABELS=Object.freeze({positive:'Olumlu',negative:'Olumsuz',neutral:'Nötr',uncertain:'Belirsiz',stale:'Eski veri',unavailable:'Veri yok'});
// Whole words/phrases: avoid e.g. "up" in "supply", "call" in "recall".
// Turkish inflections are explicit; no broad buy/sell/long/short labels.
const fold=s=>typeof s==='string'?s.slice(0,2400).replace(/<[^>]*>/g,' ').replace(/&(?:amp|lt|gt|nbsp|quot|apos|#\d+|#x[\da-f]+);/gi,' ').toLocaleLowerCase('tr-TR').normalize('NFKD').replace(/\p{M}/gu,'').replace(/ı/g,'i').replace(/\s+/g,' ').trim():'';
const market=/\b(?:bitcoin|btc|ethereum|eth|solana|sol|bnb|xrp|crypto|cryptocurrency|cryptocurrencies|kripto|coin|token|blockchain|markets?|marketin|piyasa(?:lar[ai]?|si)?|borsa(?:si|lar)?|hisse(?:ler[i]?)?|stocks?|shares?|equities|nasdaq|s&p|dow jones|etfs?|price[s]?|fiyat(?:lar[i]?)?|yatirim(?:ci|cilar)?|investor[s]?|earnings|bilanco|revenue|profit[s]?|kar[ıi]?|fonlar?)\b/i;
const positive=[
 ['Fiyat/kazanç artışı',/\b(?:rall(?:y|ies|ied|ying)|gain(?:s|ed|ing)?|surg(?:e|es|ed|ing)|jump(?:s|ed|ing)?|ris(?:e|es|ing)|rose|climb(?:s|ed|ing)?|yuksel(?:is(?:te)?|di|iyor|mis|en)|art(?:ti|iyor|is(?:ta)?)|deger kazan(?:di|iyor))\b/i],
 ['Toparlanma',/\b(?:rebound(?:s|ed|ing)?|recover(?:s|ed|y|ing)|toparlan(?:ma|di|iyor))\b/i],
 ['ETF/onay haberi',/\b(?:etf approval|etf approved|approved (?:the |a )?(?:spot )?(?:bitcoin |crypto )?etf|etf (?:onayi|onaylandi)|onaylanan etf)\b/i],
 ['Fon girişi',/\b(?:inflows?|net (?:fon |sermaye )?girisi|fon giris(?:i|leri))\b/i],
 ['Beklentiyi aşan sonuç',/\b(?:beat(?:s|ing)? (?:earnings |revenue )?(?:expectations|estimates|forecasts)|exceeded expectations|beklentiler?i as(?:ti|an)|beklentinin uzerinde (?:kar|bilanco))\b/i]
];
const negative=[
 ['Fiyat/kazanç düşüşü',/\b(?:crash(?:es|ed|ing)?|cok(?:tu|us|uyor)|plummet(?:s|ed|ing)?|tumble(?:s|d|ing)?|fall(?:s|ing)?|fell|drop(?:s|ped|ping)?|declin(?:e|es|ed|ing)|loss(?:es)?|dus(?:us(?:te)?|tu|uyor|mus|en)|gerile(?:me|di|yen|yor)|deger kayb(?:i|etti))\b/i],
 ['Satış baskısı',/\b(?:sell[\s-]?off|selling pressure|bearish|satis baskisi|ayi piyasasi)\b/i],
 ['ETF/ret haberi',/\b(?:etf rejection|etf rejected|rejected (?:the |a )?(?:spot )?(?:bitcoin |crypto )?etf|etf (?:reddi|reddedildi))\b/i],
 ['Fon çıkışı',/\b(?:outflows?|net (?:fon |sermaye )?cikisi|fon cikis(?:i|lari))\b/i],
 ['Beklentinin altında sonuç',/\b(?:miss(?:es|ed|ing)? (?:earnings |revenue )?(?:expectations|estimates|forecasts)|below expectations|beklentilerin altinda|beklentinin altinda)\b/i],
 ['Güvenlik/iflas olayı',/\b(?:hack(?:s|ed|ing)?|exploit(?:ed|s)?|bankrupt(?:cy)?|iflas(?: etti)?|hacklendi|saldiriya ugradi|calindi)\b/i]
];
const neutral=/\b(?:unchanged|held steady|holds? steady|kept unchanged|trades? flat|flat trading|sabit tut(?:tu|uldu)|degismedi|yatay seyretti|meeting minutes (?:published|released)|published (?:the )?meeting minutes|toplanti tutanaklari yayimlandi)\b/i;
const ambiguous=/\b(?:not|never|no|without|unlikely|could|might|may|rumou?rs?|alleged(?:ly)?|if|expects?|forecasts?|predicts?|risk of|delay(?:s|ed|ing)?|postpon(?:e|es|ed|ement)|pending|await(?:s|ed|ing)?|possibility|potential|ertelen(?:di|iyor|mesi)|ertelem(?:e|ek|esi)|onay bekliyor|onay bekleniyor|degil|degildir|yok|olabilir|olasi|iddia(?:si)?|soylenti|bekliyor|bekleniyor|tahmin(?:i)?|ihtimal|olursa|yukselmedi|dusmedi|artmadi|azalmadi|gerilemedi)\b/i;
// Macroeconomic increases/decreases (interest rates, inflation) have no
// universally positive/negative market meaning; never score from those alone.
const macro=/\b(?:interest rates?|inflation|consumer prices?|cpi|unemployment|jobless claims?|bond yields?|yield[s]?|tariffs?|faiz(?:ler| orani)?|enflasyon|tufe|issizlik|tahvil|vergi|tarife(?:ler)?)\b/i;
// Generic increases/decreases in supply, fees, losses, flows, funding or
// other metrics do not imply the underlying market moved in that direction.
const nonPriceMetric=/\b(?:supply|circulating supply|gas fees?|fees?|costs?|loss(?:es)?|liabilit(?:y|ies)|debt|outflows?|inflows?|funding(?: rates?)?|open interest|liquidations?|short interest|hashrate|volatility|volume|risk[s]?|arz(?:i|in)?|zarar(?:lar[i]?)?|kayip(?:lar[i]?)?|komisyon(?:lar[i]?)?|masraf(?:lar[i]?)?|maliyet(?:ler[i]?)?|gaz ucret(?:i|leri)|fonlam(?:a|asi)|acik pozisyon|hacim|volatilite|oynaklik|tasfiye(?:ler)?|risk(?:ler)?)\b/i;
const explicitMarketDirection=/\b(?:bitcoin|btc|ethereum|eth|solana|sol|crypto(?:currency)?|kripto(?: para)?|stocks?|shares?|equities|nasdaq|dow jones|hisseler|borsa|piyasa(?:lar)?)\s+(?:[\d.,%]+\s+)?(?:rall(?:y|ies|ied)|gain(?:s|ed)?|surges?|jumps?|jumped|rises?|rose|climbs?|falls?|fell|drops?|declines?|crash(?:es|ed)?|coktu|plummets?|yuksel(?:di|iyor)|artti|dustu|geriledi|deger kazandi)\b/i;
const result=(key,score,reason,method)=>Object.freeze({key,label:LABELS[key],score,reason,method});
function scoreResult(score,reason,method){
 return result(score>THRESHOLD?'positive':score< -THRESHOLD?'negative':'neutral',score,reason,method);
}
function classify(article,{symbol}={}){
 if(!article||typeof article!=='object')return result('unavailable',null,'Haber metni yok.','none');
 // Only a verified exact entity score can be reported as a specific asset's
 // sentiment. Unlike the upstream fallback, never borrow from other entities.
 if(symbol){
  const target=String(symbol).trim().toUpperCase();
  const entities=Array.isArray(article.entities)?article.entities:[];
  const scores=entities.filter(e=>e&&typeof e.symbol==='string'&&e.symbol.trim().toUpperCase()===target&&typeof e.sentiment_score==='number'&&Number.isFinite(e.sentiment_score)&&Math.abs(e.sentiment_score)<=1).map(e=>e.sentiment_score);
  if(!scores.length)return result('uncertain',null,'Bu varlığa ait doğrulanmış duyarlılık puanı yok.','none');
  return scoreResult(scores.reduce((a,b)=>a+b,0)/scores.length,'Kaynağın eşleşen varlık duyarlılığı.','entity');
 }
 const title=fold(article.orig||article.title),desc=fold(article.description||article.summary||article.snippet);
 if(!title)return result('unavailable',null,'Haber başlığı yok.','none');
 const combined=[title,desc].filter(Boolean).join(' ');
 const text=market.test(combined)?combined:'';
 if(!text){
  if(neutral.test(combined)&&!ambiguous.test(combined))return scoreResult(0,'Açıkça değişim bildirmeyen metin.','text');
  return result('uncertain',null,'Yeterli finansal yön ifadesi bulunamadı.','text');
 }
 // An article that asks, speculates, reports disputed claims or negates a
 // possible event is not an observed positive/negative event.
 if(combined.includes('?')||ambiguous.test(combined))return result('uncertain',null,'Soru, koşul, olasılık veya olumsuzlama içeriyor.','text');
 const bulls=positive.filter(([,re])=>re.test(text)).map(([name])=>name);
 const bears=negative.filter(([,re])=>re.test(text)).map(([name])=>name);
 const total=bulls.length+bears.length;
 if((bulls.includes('Fon girişi')||bears.includes('Fon çıkışı'))&&!/\b(?:etfs?|funds?|investment|fon(?:lar)?|sermaye)\b/i.test(text)&&!explicitMarketDirection.test(text))return result('uncertain',null,'Giriş/çıkışın hangi fon veya piyasaya ait olduğu belirsiz.','text');
 if(/\b(?:exchange inflows?|exchange outflows?|borsa giris(?:i|leri)|borsa cikis(?:i|lari))\b/i.test(text)&&!explicitMarketDirection.test(text))return result('uncertain',null,'Borsa giriş/çıkışı tek başına fiyat yönü göstermez.','text');
 if(bulls.some(x=>x==='Fon girişi')&&bears.some(x=>x==='Fon çıkışı'))return result('uncertain',null,'Çelişkili fon giriş/çıkış ifadeleri.','text');
 if(macro.test(text)&&!explicitMarketDirection.test(text)&&!bulls.some(x=>x!=='Fiyat/kazanç artışı'&&x!=='Toparlanma')&&!bears.some(x=>x!=='Fiyat/kazanç düşüşü'))return result('uncertain',null,'Makro haberin piyasa yönü tek başına çıkarılamaz.','text');
 if(nonPriceMetric.test(text)&&!explicitMarketDirection.test(text)){
  const directBulls=bulls.filter(x=>!['Fiyat/kazanç artışı','Toparlanma'].includes(x));
  const directBears=bears.filter(x=>!['Fiyat/kazanç düşüşü'].includes(x));
  if(!directBulls.length&&!directBears.length)return result('uncertain',null,'Metrik değişimi tek başına piyasa yönü göstermez.','text');
  // Specific "net inflow/outflow" phrases retain their text tone. If metric
  // direction itself is reversed, don't let the generic trend words score it.
  if(/\b(?:outflows?|inflows?|cikis(?:i|lari)|giris(?:i|leri))\b/i.test(text)&&/\b(?:fell|falls?|decreas(?:e|es|ed)|drop(?:s|ped)?|declin(?:e|es|ed)|dus(?:tu|uyor)|azal(?:di|iyor))\b/i.test(text))return result('uncertain',null,'Fon hareketindeki değişimin yönü belirsiz.','text');
  if(directBulls.length&&directBears.length)return result('uncertain',null,'Olumlu ve olumsuz ifadeler birlikte; metin çelişkili.','text');
  return scoreResult((directBulls.length-directBears.length)/(directBulls.length+directBears.length),[directBulls.length?'Olumlu ifade: '+directBulls.join(', '):'',directBears.length?'Olumsuz ifade: '+directBears.join(', '):''].filter(Boolean).join(' · '),'text');
 }
 if(bulls.length&&bears.length)return result('uncertain',null,'Olumlu ve olumsuz ifadeler birlikte; metin çelişkili.','text');
 if(total)return scoreResult((bulls.length-bears.length)/total,[bulls.length?'Olumlu ifade: '+bulls.join(', '):'',bears.length?'Olumsuz ifade: '+bears.join(', '):''].filter(Boolean).join(' · '),'text');
 if(neutral.test(text))return scoreResult(0,'Değişim bildirmeyen metin.','text');
 return result('uncertain',null,'Metin belirgin finansal yön ifadesi içermiyor.','text');
}
function evaluate(article,{now=Date.now(),sourceCurrent=true,symbol}={}){
 if(!article||article.sentimentTimeKnown===false)return result('unavailable',null,'Kaynak haber zamanı bilinmiyor.','none');
 const at=article.at??article.ts;
 if(!Number.isFinite(at)||at<=0||at>now+60000)return result('unavailable',null,'Geçerli kaynak haber zamanı yok.','none');
 if(!sourceCurrent)return result('stale',null,'Kaynağın güncel kontrolü doğrulanamadı.','none');
 if(now-at>DAY)return result('stale',null,'Son 24 saat dışındaki haber; özete dahil değil.','none');
 return classify(article,{symbol});
}
function summarize(results){
 const counts={positive:0,negative:0,neutral:0,uncertain:0,stale:0,unavailable:0};
 const scores=[];
 for(const r of results||[]){if(!r||!Object.hasOwn(counts,r.key))continue;counts[r.key]++;if(Number.isFinite(r.score)&&['positive','negative','neutral'].includes(r.key))scores.push(r.score);}
 const average=scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:null;
 const key=average===null?'unavailable':average>THRESHOLD?'positive':average< -THRESHOLD?'negative':'neutral';
 const label=average===null?'Değerlendirilebilir güncel haber yok':key==='positive'?'Olumlu ağırlıklı':key==='negative'?'Olumsuz ağırlıklı':'Nötr / dengeli';
 return {counts,key,label,average,analyzed:scores.length};
}
function safeURL(raw){try{if(typeof raw!=='string')return null;const u=new URL(raw);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null;}catch{return null;}}
// Shared DOM construction for both panels. All untrusted values stay text.
function node(doc,tag,cls,text){const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;}
function renderTone(doc,r){
 const row=node(doc,'div','pc-news-tone-line'),badge=node(doc,'span','pc-news-tone',r.label);
 badge.dataset.tone=r.key;row.append(badge,node(doc,'span','pc-news-tone-reason',r.reason));return row;
}
function renderSummary(doc,results,sourceNote=''){
 const r=summarize(results),root=node(doc,'section','pc-news-sentiment');
 root.setAttribute('aria-label','Haber metni duyarlılığı');
 const header=node(doc,'div','pc-news-sentiment-header'),title=node(doc,'strong','','Haber metni duyarlılığı · son 24 saat');
 const aggregate=node(doc,'span','pc-news-tone',r.label);aggregate.dataset.tone=r.key;header.append(title,aggregate);
 const counts=node(doc,'div','pc-news-sentiment-counts');
 for(const key of ['positive','negative','neutral','uncertain']){
  const item=node(doc,'span','pc-news-tone',LABELS[key]+' '+r.counts[key]);item.dataset.tone=key;counts.append(item);
 }
 const excluded=r.counts.stale+r.counts.unavailable;
 root.append(header,counts,node(doc,'div','pc-news-sentiment-note',r.analyzed+' değerlendirildi'+(excluded?' · '+excluded+' eski/eksik haber hariç':'')+(sourceNote?' · '+sourceNote:'')),
  node(doc,'div','pc-news-sentiment-note','Başlık ve varsa kısa açıklama, yerel Türkçe/İngilizce sözcük kuralları; fiyat yönü tahmini veya işlem sinyali değil.'));
 return root;
}
return Object.freeze({classify,evaluate,summarize,safeURL,renderTone,renderSummary,LABELS,DAY,THRESHOLD});
});

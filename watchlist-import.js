(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaWatchlistImport=api;
})(globalThis,function(){
 'use strict';
 const limit=250000, heading=['symbol','ticker','sembol','parite'], us=new Set(['NASDAQ','NYSE','AMEX','NYSEARCA','NYSEAMERICAN','ARCA','CBOE','BATS']);
 const trim=s=>String(s??'').trim();
 const nameKey=s=>trim(s).toLocaleLowerCase('tr-TR');
 function tradingViewId(raw){
  let url;try{url=new URL(trim(raw));}catch{return null;}
  if(url.protocol!=='https:'||url.username||url.password||url.port||
     !/^(?:www\.|tr\.|(?:[a-z]{2}|[a-z]{2}-[a-z]{2})\.)?tradingview\.com$/i.test(url.hostname))return null;
  return url.pathname.match(/^\/watchlists\/(\d{1,12})\/?$/)?.[1]||null;
 }
 const providerHosts={
  binance:'https://www.binance.com/en/markets/overview',
  alphaTokens:'https://www.binance.com/bapi/defi/v1/public/wallet-direct/buw/wallet/cex/alpha/all/token/list',
  spotProducts:'https://www.binance.com/bapi/asset/v2/public/asset-service/product/get-products?includeEtf=true',
  cap:'https://coinmarketcap.com/all/views/all/',
  capAPI:'https://pro-api.coinmarketcap.com/public-api/v3/cryptocurrency/listings/latest?limit=100'
 };
 const binanceMarkets={
  spot:{group:'Kripto',label:'Spot',series:'Kripto Spot',url:'https://data-api.binance.vision/api/v3/exchangeInfo'},
  usdm:{group:'Kripto',label:'USD-M',series:'Kripto',url:'https://fapi.binance.com/fapi/v1/exchangeInfo#crypto'},
  coinm:{group:'Kripto',label:'COIN-M',series:'Kripto COIN-M',url:'https://dapi.binance.com/dapi/v1/exchangeInfo'},
  options:{group:'Kripto',label:'Options',note:'Binance Options menüsü mevcut; PusulaChart’ta opsiyon kontratı içe aktarma henüz bağlı değil.'},
  usStocks:{group:'TradFi',label:'US Stocks',note:'Binance’in ABD hisse kataloğu API anahtarı gerektiriyor; bu bağlantı henüz kurulmadı.'},
  hkStocks:{group:'TradFi',label:'HK Stocks',note:'Binance Hong Kong hisse kataloğu için açık veri bağlantısı doğrulanmadı.'},
  tradSpot:{group:'TradFi',label:'Spot',series:'TradFi Spot',url:'https://data-api.binance.vision/api/v3/exchangeInfo#tradfi'},
  tradFutures:{group:'TradFi',label:'Futures',series:'TradFi Vadeli',url:'https://fapi.binance.com/fapi/v1/exchangeInfo#tradfi'},
  alpha:{group:'Alpha',label:'Alpha',series:'Binance Alpha',url:'https://www.binance.com/bapi/defi/v1/public/alpha-trade/get-exchange-info'}
 };
 // Binance publishes product categories as tags. Normalize spelling, never infer from a ticker.
 const spotCategories=[
  ["stocks","bStocks",["bstocks"]],
  ["commodities","tCommodities",["tcommodities"]],
  ["solana","Solana",["solana","solanaecosystem"]],
  ["rwa","RWA",["rwa"]],
  ["layer12","L1/L2",["layer1","layer2","layer12","layer","layer1layer2","l1","l2","l1l2","layer1andlayer2"]],
  ["ai","AI",["ai"]],
  ["meme","Meme",["meme"]],
  ["monitoring","Monitoring",["monitoring","monitoringtag"]],
  ["seed","Seed",["seed","seedtag"]],
  ["defi","DeFi",["defi"]],
  ["storage","Storage",["storage","storagezone"]],
  ["nft","NFT",["nft"]],
  ["gaming","Gaming",["gaming","gamefi"]],
  ["fan","Fan",["fan","fantoken","fantokens"]],
  ["launchpool","Launchpool",["launchpool"]],
  ["megadrop","Megadrop",["megadrop"]],
  ["infrastructure","Infrastructure",["infrastructure","infra"]],
  ["bnbchain","BSC",["bsc","bnbchain","bnbchainecosystem"]],
  ["payment","Payment",["payment","payments"]],
  ["launchpad","Launchpad",["launchpad"]]
 ];
 const spotTags=new Map(spotCategories.map(([key,,tags])=>[key,new Set(tags)]));
 const alphaChains=new Map([['bsc','56'],['robinhood','4663'],['ethereum','1'],['solana','CT_501'],['base','8453'],['arbitrum','42161'],['sonic','146'],['sui','CT_784'],['tron','CT_195']]);
 const marketTypes={
  spot:spotCategories.map(([key,label])=>[key,label]),
  usdm:[['usdt','USDT'],['usdc','USDC'],['usd1','USD1'],['perpetual','Sürekli'],['delivery','Vade tarihli']],
  coinm:[['perpetual','Sürekli'],['delivery','Vade tarihli']],
  tradSpot:[['stocks','bStocks'],['commodities','tCommodities']],
  tradFutures:[['stocks','Hisse'],['etf','ETF / Endeks'],['commodities','Emtia'],['forex','Forex']],
  options:['BTC','ETH','XAU','XAG','BNB','SOL','XRP','DOGE','CL','BZ'].map(code=>[code.toLowerCase(),code]),
  usStocks:[['stocks','Stocks'],['etf','ETFs']],
  alpha:[['points','Points+'],['securities','Tokenized Securities'],['bsc','BSC'],['robinhood','Robinhood'],['ethereum','Ethereum'],['solana','Solana'],['base','Base'],['arbitrum','Arbitrum'],['sonic','Sonic'],['sui','Sui'],['tron','TRON']]
 };
 function marketTypeOptions(market){
  if(!Object.hasOwn(marketTypes,market))return [];
  return ['options','usStocks'].includes(market)?marketTypes[market]:[['all','Tümü'],...marketTypes[market]];
 }
 function filterMarketType(rows,market,type){
  if(!type||type==='all')return rows;
  if(!marketTypeOptions(market).some(([key])=>key===type))throw Error('Bu piyasa için geçerli bir alt tür seç.');
  return rows.filter(row=>{
   if(market==='spot'||market==='tradSpot'){
    return row.productTags?.some(t=>typeof t==='string'&&spotTags.get(type)?.has(t.toLowerCase().replace(/[^a-z0-9]/g,'')));
   }
   if(market==='alpha'){
    if(type==='points')return row.alphaPoints;
    if(type==='securities')return row.alphaSecurity;
    return row.alphaChain===alphaChains.get(type);
   }
   if(market==='tradFutures'){
    const kind=String(row.underlyingType||'').toUpperCase();
    const tags=Array.isArray(row.underlyingSubType)?row.underlyingSubType:[], etf=/^(?:ETF|INDEX)$/.test(kind)||tags.some(t=>/^(?:ETF|INDEX)$/i.test(String(t).trim()));
    if(type==='etf')return etf;
    if(type==='stocks')return /EQUITY|STOCK/.test(kind)&&!etf;
    if(type==='commodities')return /COMM(?:ODITY|ODITIES)/.test(kind);
    return /^(?:FX|FOREX)$/.test(kind);
   }
   if(type==='perpetual')return String(row.contractType||'').toUpperCase()==='PERPETUAL';
   if(type==='delivery')return /^(?:(?:CURRENT|NEXT)_(?:MONTH|QUARTER)|DELIVERY)$/.test(String(row.contractType||'').toUpperCase());
   return String(row.quoteAsset||row.quote||'').toUpperCase()===type.toUpperCase();
  });
 }
 function isTradFi(x){
  return /(?:EQUITY|COMMODITY|^FX$|^FOREX$|^INDEX$|^ETF$|^STOCK$)/i.test(x?.underlyingType||'')||
   (Array.isArray(x?.underlyingSubType)&&x.underlyingSubType.some(y=>/^tradfi$/i.test(y)));
 }
 function marketSorts(market){
  if(market==='alpha')return ['alphabet'];
  if(market==='spot'||market==='tradSpot')return ['volume','volatility','alphabet'];
  if(market==='coinm')return ['volume','volatility','alphabet','onboard'];
  return Object.keys(sortLabels);
 }
 function alphaCatalog(info,tokens){
  if(!Array.isArray(info?.symbols))throw Error('Binance Alpha parite listesi okunamadı.');
  const ids=new Map();
  for(const x of Array.isArray(tokens)?tokens:[]){
   if(!/^ALPHA_\d{1,12}$/.test(x?.alphaId||''))continue;
   if(ids.has(x.alphaId)){ids.set(x.alphaId,null);continue;}
   ids.set(x.alphaId,x);
  }
  return info.symbols.flatMap(x=>{
   if(x?.status!=='TRADING'||!/^ALPHA_\d{1,12}$/.test(x.baseAsset)||!['U','USDT','USDC'].includes(x.quoteAsset)||x.symbol!==x.baseAsset+x.quoteAsset)return [];
   const tok=ids.get(x.baseAsset), n=typeof tok?.name==='string'?tok.name.trim().slice(0,160):'';
   const pub=typeof tok?.symbol==='string'?tok.symbol.trim().slice(0,25):'';
   const display=pub?pub+'/'+x.quoteAsset:x.symbol;
   return [{s:x.symbol,id:x.symbol,n:(n||x.baseAsset)+' / '+x.quoteAsset,display,c:'kripto',src:'bna',alphaChain:typeof tok?.chainId==='string'?tok.chainId:'',alphaPoints:Number(tok?.mulPoint)>1,alphaSecurity:tok?.stockState===true,base:x.baseAsset,quote:x.quoteAsset,d:Number.isInteger(x.pricePrecision)?Math.max(0,Math.min(12,x.pricePrecision)):8}];
  }).sort((a,b)=>a.display.localeCompare(b.display,'en',{numeric:true})||a.s.localeCompare(b.s,'en',{numeric:true}));
 }
 function spotProductsByMarket(rows,products,market){
  if(!Array.isArray(rows)||!Array.isArray(products)||!products.length)throw Error('Binance Spot ürün etiketleri okunamadı.');
  const byPair=new Map(products.filter(x=>x?.st==='TRADING'&&typeof x.s==='string'&&Array.isArray(x.tags)).map(x=>[x.s,x]));
  const out=[];let unclassified=0;
  for(const x of rows){
   if(x?.status!=='TRADING'||x.isSpotTradingAllowed===false)continue;
   const identity=byPair.get(x.symbol);
   if(!identity||identity.b!==x.baseAsset||identity.q!==x.quoteAsset){unclassified++;continue;}
   const trad=identity.tags.some(t=>typeof t==='string'&&/^(bstocks|tcommodities)$/i.test(t));
   if(trad!==(market==='tradSpot'))continue;
   out.push({...x,baseAssetName:identity.an,productTags:identity.tags});
  }
  return {rows:out,unclassified,tickers:[...byPair.values()].map(x=>({symbol:x.s,quoteVolume:x.qv,openPrice:x.o,highPrice:x.h,lowPrice:x.l,lastPrice:x.c}))};
 }
 function spotCoinRanks(rows,tickers,mode){
  const market=rows.some(x=>x.src==='bnd')?'coinm':'spot';
  const book=new Map((Array.isArray(tickers)?tickers:[]).map(x=>[x.symbol,x]));
  const valid=v=>v!==null&&v!==undefined&&String(v).trim()!==''&&Number.isFinite(Number(v));
  const fx=asset=>{
   if(asset==='USDT')return 1;
   const a=Number(book.get(asset+'USDT')?.lastPrice),b=Number(book.get('USDT'+asset)?.lastPrice);
   return a>0?a:b>0?1/b:0;
  };
  const scored=rows.map(x=>{
   const t=book.get(x.id),open=Number(t?.openPrice),high=Number(t?.highPrice),low=Number(t?.lowPrice);
   let v=null;
   if(mode==='alphabet')v=0;
   else if(mode==='onboard'&&valid(x.onboardDate)&&x.onboardDate>0)v=Number(x.onboardDate);
   else if(mode==='volatility'&&open>0&&high>=low&&low>0)v=(high-low)/open;
   else if(mode==='volume'&&market==='spot'&&valid(t?.quoteVolume)&&fx(x.quote)>0)v=Number(t.quoteVolume)*fx(x.quote);
   else if(mode==='volume'&&market==='coinm'&&valid(t?.volume)&&Number(x.contractSize)>0)v=Number(t.volume)*Number(x.contractSize);
   return {pair:x.s,v};
  });
  scored.sort((a,b)=>Number(a.v===null)-Number(b.v===null)||(b.v??0)-(a.v??0)||a.pair.localeCompare(b.pair,'en',{numeric:true}));
  return {pairs:scored.map(x=>x.pair),withoutScore:scored.filter(x=>x.v===null).length};
 }
 function linkSource(raw){
  let url;try{url=new URL(trim(raw));}catch{return null;}
  if(url.protocol!=='https:'||url.username||url.password||url.port)return null;
  const h=url.hostname,p=url.pathname.toLowerCase().replace(/\/$/,'');
  const tv=tradingViewId(url.href);
  if(tv)return {key:'tradingview',id:tv};
  if(/^(?:www\.)?binance\.com$/.test(h)){
   if(!url.search&&p==='/bapi/defi/v1/public/alpha-trade/get-exchange-info')return {key:'binance',market:'alpha'};
   const route=p.replace(/^\/[a-z]{2}(?:-[a-z]{2})?(?=\/)/,'');
   const pair=route.match(/^\/futures\/([a-z0-9]{2,24}usdt)$/)?.[1];
   if(pair)return {key:'binance',pair:pair.toUpperCase()};
   if(/^\/(?:markets(?:\/overview)?|futures(?:\/markets)?)$/.test(route))return {key:'binance'};
  }
  if(!url.search&&h==='data-api.binance.vision'&&p==='/api/v3/exchangeinfo')return {key:'binance',market:url.hash==='#tradfi'?'tradSpot':'spot'};
  if(!url.search&&h==='dapi.binance.com'&&p==='/dapi/v1/exchangeinfo')return {key:'binance',market:'coinm'};
  if(h==='fapi.binance.com'&&p==='/fapi/v1/exchangeinfo')return url.hash==='#tradfi'?{key:'binance',market:'tradFutures'}:url.hash==='#crypto'?{key:'binance',market:'usdm'}:{key:'binance'};
  if(/^(?:www\.)?coinmarketcap\.com$/.test(h)&&
     /^(?:|\/all\/views\/all|\/currencies)$/.test(p.replace(/^\/[a-z]{2}(?:-[a-z]{2})?(?=\/|$)/,'')))return {key:'cap'};
  // Standard public export files are read by the browser, not relayed through an app server.
  // Refuse IP literals, reserved/local names, and arbitrary HTML pages; fetch also requires CORS.
  if(!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/i.test(h)||
     /\.(?:localhost|local|internal|test|example|invalid|lan|home|onion)$/i.test(h))return null;
  if(/\.(?:csv|txt)$/i.test(p))return {key:'file',url:url.href};
  return null;
 }
const validContractId=id=>typeof id==='string'&&/^[\p{L}\p{N}\p{M}_]{2,40}$/u.test(id);
 function activeUsdM(rows){
  if(!Array.isArray(rows))throw Error('Binance vadeli parite listesi alınamadı.');
  const active=rows.filter(x=>x?.status==='TRADING');
  if(active.some(x=>!validContractId(x.symbol)||typeof x.contractType!=='string'||!x.contractType||typeof x.quoteAsset!=='string'||
    typeof x.baseAsset!=='string'))throw Error('Binance kataloğunda tanınmayan sözleşme var; hiçbir liste kaydedilmedi.');
  return active;
 }
 const contractCode=x=>x.contractType.endsWith('PERPETUAL')?x.symbol+'.P':x.symbol;
 const DAY=86400000;
 const sortLabels={volume:'24 saatlik hacim',volatility:'24 saatlik oynaklık',oi:'Açık pozisyon artışı',
  cvd:'CVD artışı',alphabet:'Alfabetik A–Z',onboard:'Borsaya en yeni eklenen'};
 function sortDescription(key,market){
  return ({
   volume:market==='coinm'?'Son 24 saatte işlem gören sözleşme adedi × sözleşmenin USD değeri. En yüksek hacim önce.':'Son 24 saatin işlem hacmi, karşılaştırma için USDT’ye çevrilir. En yüksek hacim önce.',
   volatility:'Son 24 saatin en yüksek ve en düşük fiyatı arasındaki fark, açılış fiyatına bölünür. En oynak pariteler önce.',
   oi:'Son iki günlük açık pozisyon ölçümü arasındaki yüzde değişim. En büyük artış önce.',
   cvd:'Son iki kapanmış UTC gününün net agresif alım-satım hacmi karşılaştırılır. İlk günün mutlak değerine göre en büyük oransal artış önce.',
   alphabet:'Parite sembolleri A’dan Z’ye sıralanır.',
   onboard:'Binance’in sözleşmeyi işleme açtığı tarihe göre en yeniler önce.'
  })[Object.hasOwn(sortLabels,key)?key:'']||'Sıralama seçin.';
 }
 const rankMode=raw=>Object.hasOwn(sortLabels,raw)?raw:'volume';
 function usdMRanks(exchangeInfo,tickers,mode='volume',extras=new Map()){
  const active=activeUsdM(exchangeInfo?.symbols),rank=rankMode(mode);
  const index=new Map((Array.isArray(tickers)?tickers:[]).filter(x=>x&&typeof x.symbol==='string').map(x=>[x.symbol,x]));
  const valid=x=>Number.isFinite(+x)&&+x>0;
  const rate=asset=>{
   if(asset==='USDT')return 1;
   const direct=index.get(asset+'USDT')?.lastPrice,inverse=index.get('USDT'+asset)?.lastPrice;
   return valid(direct)?+direct:valid(inverse)?1/(+inverse):0;
  };
  const score=x=>{
   const r=index.get(x.symbol);
   if(rank==='alphabet')return 0;
   if(rank==='onboard')return valid(x.onboardDate)?+x.onboardDate:null;
   if(rank==='oi'||rank==='cvd'){
    const v=extras.get(x.symbol);return Number.isFinite(v)?v:null;
   }
   if(rank==='volatility'){
    return valid(r?.openPrice)&&valid(r?.highPrice)&&valid(r?.lowPrice)&&+r.highPrice>=+r.lowPrice?
     (r.highPrice-r.lowPrice)/r.openPrice*100:null;
   }
   const v=r?.quoteVolume,k=rate(x.quoteAsset);return valid(v)&&k>0?+v*k:null;
  };
  const rows=[...new Map(active.map(x=>[x.symbol,x])).values()].map(x=>({symbol:x.symbol,pair:contractCode(x),score:score(x)}));
  rows.sort((a,b)=>Number(a.score===null)-Number(b.score===null)||
   (a.score!==null&&b.score!==null?b.score-a.score:0)||a.symbol.localeCompare(b.symbol,'en',{numeric:true}));
  return {pairs:rows.map(r=>r.pair),withoutScore:rows.filter(r=>r.score===null).length};
 }
 function binancePicks(exchangeInfo,tickers,limit=Infinity,pair=''){
  if(pair){const x=activeUsdM(exchangeInfo?.symbols).find(r=>r.symbol===pair);return x?[contractCode(x)]:[];}
  return usdMRanks(exchangeInfo,tickers).pairs.slice(0,limit);
 }
 function dailyMetric(rows,mode,today){
  if(!Array.isArray(rows))return null;
  const toNumber=value=>value===null||value===undefined||String(value).trim()===''?NaN:Number(value);
  if(mode==='oi'){
   const points=new Map();
   for(const row of rows){
    const t=Number(row?.timestamp),v=toNumber(row?.sumOpenInterest);
    if(Number.isSafeInteger(t)&&t<=today&&Number.isFinite(v)&&v>0)points.set(t,v);
   }
   const byTime=[...points.keys()].sort((a,b)=>b-a),[last,prev]=byTime;
   if(!Number.isFinite(prev)||last-prev!==DAY||last<today-DAY)return null;
   return (points.get(last)/points.get(prev)-1)*100;
  }
  if(mode==='cvd'){
   const delta=t=>{
    const row=rows.find(r=>Number(r?.[0])===t&&Number(r?.[6])<today);
    const total=toNumber(row?.[7]),buy=toNumber(row?.[10]);
    return total>0&&buy>=0&&buy<=total?2*buy-total:null;
   };
   const latest=delta(today-DAY),previous=delta(today-2*DAY);
   return latest!==null&&previous!==null&&Math.abs(previous)>1e-9?(latest-previous)/Math.abs(previous)*100:null;
  }
  return null;
 }
 function capPicks(exchangeInfo,ranked,limit=25){
  const active=activeUsdM(exchangeInfo?.symbols).filter(x=>x.contractType==='PERPETUAL'&&x.quoteAsset==='USDT');
  if(!Array.isArray(ranked)||!ranked.length)throw Error('Piyasa değeri sıralaması alınamadı.');
  const groups=new Map(),counts=new Map(),seen=new Set();
  for(const r of active)groups.set(r.baseAsset,[...(groups.get(r.baseAsset)||[]),r.symbol]);
  for(const x of ranked)if(typeof x?.symbol==='string'){
   const k=x.symbol.toUpperCase();counts.set(k,(counts.get(k)||0)+1);
  }
  const out=[];
  for(const item of ranked){
   const k=typeof item?.symbol==='string'?item.symbol.toUpperCase():'', contracts=groups.get(k);
   // Do not guess a multiplier or choose amongst ambiguous coins/contracts.
   if(counts.get(k)!==1||contracts?.length!==1||seen.has(contracts[0]))continue;
   seen.add(contracts[0]);out.push(contracts[0]+'.P');
   if(out.length>=limit)break;
  }
  return out;
 }
 // A one-time global rank snapshot: no filling the gaps with ranks 51+.
 // Markets are normalized entries from Binance's authenticated-free exchangeInfo catalogues.
 function capFirst50(ranked,usdM,spot){
  if(!Array.isArray(ranked)||!Array.isArray(usdM)||!Array.isArray(spot)||!usdM.length||!spot.length)throw Error('Piyasa değeri veya Binance kataloğu doğrulanamadı.');
  const byRank=new Map(),counts=new Map(),ids=new Set();
  for(const item of ranked){
   const key=trim(item?.symbol).toUpperCase();if(key)counts.set(key,(counts.get(key)||0)+1);
   const rank=item?.market_cap_rank;if(!Number.isInteger(rank)||rank<1||rank>50)continue;
   if(!key||!trim(item?.id)||!Number.isFinite(item.market_cap)||!(item.market_cap>0)||byRank.has(rank)||ids.has(item.id))throw Error('İlk 50 piyasa değeri sırası doğrulanamadı.');
   byRank.set(rank,item);ids.add(item.id);
  }
  if(byRank.size!==50)throw Error('İlk 50 piyasa değeri sırası eksik; liste oluşturulmadı.');
  const catalog=(items,src)=>{
   const out=new Map();for(const m of items){const key=trim(m?.base).toUpperCase(),symbol=key+'USDT';
    if(!key||m.src!==src||m.quote!=='USDT'||m.id!==symbol||m.s!==(src==='bnf'?symbol+'.P':symbol))continue;
    if(src==='bnf'&&m.c!=='kripto'&&!['PAXG','XAUT'].includes(key))continue;
    if(src==='bn'&&m.c!=='kripto'&&!['PAXG','XAUT'].includes(key))continue;
    out.set(key,[...(out.get(key)||[]),m]);
   }return out;
  };
  const futures=catalog(usdM,'bnf'),cash=catalog(spot,'bn'),markets=[],skipped=[];
  for(let rank=1;rank<=50;rank++){
   const item=byRank.get(rank),key=trim(item.symbol).toUpperCase(),f=futures.get(key)||[],s=cash.get(key)||[];
   const omit=reason=>skipped.push({rank,symbol:key,name:trim(item.name)||key,reason});
   if(counts.get(key)!==1||f.length>1||(!f.length&&s.length>1)){omit('Belirsiz sembol veya parite eşleşmesi');continue;}
   const m=f[0]||s[0];if(!m){omit('Binance USDT perpetual/spot paritesi doğrulanamadı');continue;}
   markets.push(m);
  }
  if(!markets.length)throw Error('İlk 50 içinde doğrulanmış Binance USDT paritesi yok; liste oluşturulmadı.');
  return {markets,skipped,futuresCount:markets.filter(m=>m.src==='bnf').length,spotCount:markets.filter(m=>m.src==='bn').length};
 }
 async function fileText(res){
  if(!res.ok)throw Error('Dosya bağlantısı okunamadı.');
  const type=(res.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
  if(!['text/plain','text/csv','text/tab-separated-values','application/csv','application/octet-stream'].includes(type))throw Error('Bu adres doğrudan CSV/TXT dosyası döndürmüyor.');
  const reader=res.body?.getReader(),decoder=new TextDecoder();
  if(!reader)throw Error('Dosya boş.');
  let size=0,text='';
  while(true){
   const {done,value}=await reader.read();
   if(done)break;
   size+=value.length;if(size>limit){await reader.cancel();throw Error('Dosya en fazla 250 KB olabilir.');}
   text+=decoder.decode(value,{stream:true});
  }
  text+=decoder.decode();
  if(/^\s*<(?:!doctype|html|head|script|\?xml)/i.test(text))throw Error('Bu adres dosya yerine web sayfası döndürüyor.');
  return text;
 }
 function symbol(raw,exchange=''){
  const text=trim(raw).toUpperCase(), parts=text.split(':');
  if(parts.length>2)return null;
  const venue=parts.length===2?parts[0]:trim(exchange).toUpperCase(), code=parts.at(-1);
  if(venue==='BINANCE'){
   if(!/^[\p{L}\p{N}\p{M}]{2,40}(?:\.P|_PERP|_\d{6})?$/u.test(code))return null;
   if(!/(?:USDT|USDC|USD1|FDUSD|BUSD|USD|BTC|ETH|BNB|TRY|EUR|U)(?:\.P|_PERP|_\d{6})?$/.test(code))return null;
   if(/USD\.P$/.test(code))return code.replace(/\.P$/,'_PERP');
   return code;
  }
  if(!/^[A-Z0-9][A-Z0-9.^=_-]{0,39}$/.test(code))return null;
  if(venue==='BIST')return /^[A-Z]{1,12}(?:\.IS)?$/.test(code)?code.replace(/\.IS$/,'')+'.IS':null;
  if(us.has(venue))return /^[A-Z]{1,8}(?:[.-][A-Z])?$/.test(code)?code.replace('.','-'):null;
  return venue?null:code;
 }
 function csv(text,delim){
  const rows=[];let r=[],field='',quoted=false;
  for(let i=0;i<text.length;i++){
   const c=text[i];
   if(c==='"'){
    if(quoted&&text[i+1]==='"'){field+='"';i++;}
    else if(quoted||!field.trim())quoted=!quoted;
    else field+=c;
   }else if(!quoted&&c===delim){r.push(trim(field));field='';}
   else if(!quoted&&(c==='\n'||c==='\r')){r.push(trim(field));if(r.some(Boolean))rows.push(r);r=[];field='';if(c==='\r'&&text[i+1]==='\n')i++;}
   else field+=c;
  }
  if(quoted)throw Error('Dosyada kapanmamış tırnak var.');
  r.push(trim(field));if(r.some(Boolean))rows.push(r);
  return rows;
 }
 function parse(raw,catalog){
  const text=String(raw??'').replace(/^\uFEFF/,'').trim();
  if(!text)throw Error('Dosya seç veya sembolleri yapıştır.');
  if(text.length>limit)throw Error('Liste dosyası çok büyük (en fazla 250 KB).');
  if(/^https?:\/\//i.test(text))throw Error('Bu bağlantıdan sembol alınmadı. Kaynak listenin TXT/CSV dışa aktarımını kullan.');
  const first=text.split(/\r?\n/,1)[0], delimiters=[',',';','\t'];
  let rows,cfg;
  for(const d of delimiters){const header=csv(first,d)[0]?.map(v=>v.toLowerCase())||[];
   const at=header.findIndex(x=>heading.includes(x));
   if(at!==-1){
    cfg={at,x:header.findIndex(n=>['exchange','borsa','market'].includes(n)),g:header.findIndex(n=>['section','bölüm','group','grup'].includes(n))};
    rows=csv(text,d).slice(1);break;
   }
  }
  const pairs=[],sections=[],unsupported=[];const seen=new Set();let duplicates=0,currentSection=null,staged=null;
  function section(rawName){const name=trim(rawName).slice(0,32);if(!name||name===currentSection)return;currentSection=name;staged=name;}
  function add(rawSymbol,venue){
   const token=trim(rawSymbol);if(!token)return;
   if(/^###/.test(token)){section(token.slice(3));return;}
   const native=token.startsWith("BINANCE:")?token.slice(8):null;
   const key=native&&catalog?.has(native)?native:symbol(token,venue);
   if(!key){unsupported.push(venue&&!token.includes(':')?venue+':'+token:token);return;}
   if(seen.has(key)){duplicates++;return;}
   seen.add(key);
   if(staged){sections.push({name:staged,offset:pairs.length});staged=null;}
   pairs.push(key);
  }
  if(rows)for(const r of rows){if(cfg.g>=0)section(r[cfg.g]);add(r[cfg.at],cfg.x>=0?r[cfg.x]:'');}
  else for(const row of csv(text,','))for(const token of row)for(const value of token.split(/[;\t]+/))add(value);
  return {pairs,sections,unsupported,duplicates};
 }
 function plan(parsed,rawName,{names=[],maxPairs=50,maxLists=Infinity,split=false,series=false}={}){
  if(parsed.unsupported.length)throw Error('Desteklenmeyen sembolleri düzeltmeden liste alınmadı.');
  const name=trim(rawName).slice(0,32);if(!name)throw Error('Yeni listeye bir ad ver.');
  if(!parsed.pairs.length)throw Error('Aktarılabilir sembol bulunamadı.');
  const count=Math.ceil(parsed.pairs.length/maxPairs);
  if(count>1&&!split)throw Error('Tek listeye en fazla '+maxPairs+' parite sığar. Hiçbirini atlamadan bölmek için seçeneği işaretle.');
  if(count>maxLists-names.length)throw Error(count+' yeni liste gerekiyor; yeterli boş liste yeri yok. Hiçbir kayıt değiştirilmedi.');
  const taken=new Set(names.map(nameKey));
  const getName=label=>{for(let i=1;;i++){const suffix=i>1?' ('+i+')':'';const val=label.slice(0,32-suffix.length)+suffix;if(!taken.has(nameKey(val))){taken.add(nameKey(val));return val}}};
  let ordinal=1;
  const nextSeries=()=>{let label;do{label=name+' '+ordinal++;}while(taken.has(nameKey(label)));taken.add(nameKey(label));return label;};
  return Array.from({length:count},(_,i)=>{
   const start=i*maxPairs,end=start+maxPairs, slice=parsed.sections.filter(s=>s.offset>=start&&s.offset<end).map(x=>({...x,offset:x.offset-start}));
   const prior=[...parsed.sections].reverse().find(s=>s.offset<start);
   if(prior&&slice[0]?.offset!==0)slice.unshift({name:prior.name,offset:0});
   const suffix=count>1?' '+(i+1)+'/'+count:'';
   return {name:series?nextSeries():getName(name.slice(0,32-suffix.length)+suffix),pairs:parsed.pairs.slice(start,end),sections:slice};
  });
 }
 return {parse,plan,symbol,tradingViewId,linkSource,binanceMarkets,marketTypeOptions,filterMarketType,isTradFi,marketSorts,alphaCatalog,spotProductsByMarket,spotCoinRanks,binancePicks,usdMRanks,rankMode,sortLabels,sortDescription,dailyMetric,capPicks,capFirst50,fileText,providerHosts,limit};
});

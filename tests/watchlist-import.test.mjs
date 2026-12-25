import test from 'node:test';
import assert from 'node:assert/strict';
import A from '../watchlist-import.js';
test('TradingView TXT preserves order, sections, Binance spot/derivatives and Turkish shares',()=>{
 const sample='\uFEFF###Kripto,BINANCE:BTCUSDT.P,BINANCE:BTCUSDT,\r\nBINANCE:BTCUSD.P,###Hisseler,BIST:THYAO,NASDAQ:AAPL,NYSE:BRK.B,BINANCE:BTCUSDT.P';
 const result=A.parse(sample);
 assert.deepEqual(result.pairs,['BTCUSDT.P','BTCUSDT','BTCUSD_PERP','THYAO.IS','AAPL','BRK-B']);
 assert.deepEqual(result.sections,[{name:'Kripto',offset:0},{name:'Hisseler',offset:3}]);
 assert.equal(result.duplicates,1);
 assert.deepEqual(result.unsupported,[]);
});
test('CSV identifies the symbol not prices, without changing unsupported source contracts',()=>{
 const result=A.parse('Exchange;Section;Symbol;Price\r\nBINANCE;Kripto;"LITUSDT.P";"2,17"\r\nBYBIT;Kripto;SENTUSDT.P;1\r\nNASDAQ;Hisse;MSFT;42');
 assert.deepEqual(result.pairs,['LITUSDT.P','MSFT']);
 assert.deepEqual(result.unsupported,['BYBIT:SENTUSDT.P']);
 assert.throws(()=>A.plan(result,'liste'),/Desteklenmeyen/);
 assert.throws(()=>A.parse('https://www.tradingview.com/watchlists/200225010/'),/bağlantıdan/);
});
test('large imports never silently trim, and opt-in split preserves all ordered symbols',()=>{
 const pairs=Array.from({length:27},(_,i)=>'ASSET'+i+'USDT.P');
 const d={pairs,sections:[{name:'İlk',offset:0},{name:'Son',offset:26}],unsupported:[]};
 assert.throws(()=>A.plan(d,'Kripto',{maxPairs:25}),/en fazla 25/);
 assert.throws(()=>A.plan(d,'Kripto',{split:true,maxPairs:25,maxLists:1}),/yeterli boş/);
 const out=A.plan(d,'Kripto',{split:true,maxPairs:25,names:['Kripto 1/2']});
 assert.deepEqual(out.flatMap(x=>x.pairs),pairs);
 assert.deepEqual(out.map(x=>x.name),['Kripto 1/2 (2)','Kripto 2/2']);
 assert.deepEqual(out[1].sections,[{name:'İlk',offset:0},{name:'Son',offset:1}]);
});

test('a TradingView link selects a numeric public list ID, never a destination host',()=>{
 assert.equal(A.tradingViewId('https://tr.tradingview.com/watchlists/12345678/?utm_source=test'),'12345678');
 assert.equal(A.tradingViewId('https://www.tradingview.com/watchlists/12345678'),'12345678');
 for(const url of ['http://tr.tradingview.com/watchlists/371/','https://fake-tradingview.com/watchlists/371/', 'https://tradingview.com.evil.invalid/watchlists/371/','https://tradingview.com/watchlists/371/extra','https://user@tradingview.com/watchlists/371/'])assert.equal(A.tradingViewId(url),null);
});

test('one import URL recognizes official catalogs and public HTTPS data files without accepting arbitrary web pages or local hosts',()=>{
 assert.deepEqual(A.linkSource('https://www.binance.com/tr/markets/overview'),{key:'binance'});
 assert.deepEqual(A.linkSource('https://www.binance.com/en/futures/BTCUSDT'),{key:'binance',pair:'BTCUSDT'});
 assert.deepEqual(A.linkSource('https://coinmarketcap.com/tr/all/views/all/'),{key:'cap'});
 assert.equal(A.linkSource('https://tr.tradingview.com/watchlists/21561897/').key,'tradingview');
 assert.equal(A.linkSource('https://example.com/shared/symbols.CSV?export=1').key,'file');
 for(const url of ['https://localhost/data.csv','https://127.0.0.1/data.csv','https://staging.lan/data.csv',
   'https://[::1]/data.csv','http://data.example.com/x.txt','https://u:p@data.example.com/x.csv',
   'https://binance.com.example.net/markets/overview','https://coinmarketcap.com/watchlist/abc',
   'https://www.binance.com/en/my/watchlist','https://example.com/my/list'])
  assert.equal(A.linkSource(url),null,url);
});

const instrument=(symbol,opts={})=>({symbol,baseAsset:symbol.replace(/USDT$/,''),status:'TRADING',contractType:'PERPETUAL',quoteAsset:'USDT',...opts});
test('Binance catalog includes all active USD-M types and sorts by comparable futures quote volume',()=>{
 const info={symbols:[instrument('BTCUSDT'),instrument('ETHUSDT'),instrument('OLDUSDT',{status:'BREAK'}),instrument('DELUSDT',{contractType:'CURRENT_QUARTER'}),instrument('SOLUSDC',{quoteAsset:'USDC'})]};
 assert.deepEqual(A.binancePicks(info,[{symbol:'BTCUSDT',quoteVolume:'8'},{symbol:'ETHUSDT',quoteVolume:'9'},{symbol:'OLDUSDT',quoteVolume:'1000'}]),['ETHUSDT.P','BTCUSDT.P','DELUSDT','SOLUSDC.P']);
 assert.deepEqual(A.binancePicks(info,null,25,'BTCUSDT'),['BTCUSDT.P']);
 assert.deepEqual(A.binancePicks(info,null,25,'OLDUSDT'),[]);
});
test('CoinMarketCap rank is preserved, unlisted coins and ambiguous symbols are not guessed',()=>{
 const info={symbols:['ETHUSDT','BTCUSDT','ALTUSDT','1000PEPEUSDT'].map(x=>instrument(x))};
 assert.deepEqual(A.capPicks(info,[{symbol:'ETH'},{symbol:'MISS'},{symbol:'ALT'},{symbol:'PEPE'},{symbol:'ALT'},{symbol:'BTC'}]),['ETHUSDT.P','BTCUSDT.P']);
});
test('one-time USD-M first 50 uses consecutive global ranks, exact active perpetuals, and deeper eligible ranks without Spot',()=>{
 const ranks=Array.from({length:70},(_,i)=>({id:'asset-'+(i+1),symbol:'COIN'+(i+1),name:'Asset '+(i+1),market_cap_rank:i+1,market_cap:100000-i}));
 ranks[1].symbol='USDT';ranks[3].symbol='DUP';ranks[50].symbol='DUP';
 const entry=(base,extra={})=>({s:base+'USDT.P',id:base+'USDT',base,quote:'USDT',src:'bnf',c:'kripto',contractType:'PERPETUAL',status:'TRADING',...extra});
 const futures=[...ranks.filter(x=>![2,5,6,7,8,9,10,51].includes(x.market_cap_rank)).map(x=>entry(x.symbol)),
   entry('COIN5',{src:'bn',s:'COIN5USDT'}),entry('1000COIN6'),entry('COIN7',{quote:'USDC'}),entry('COIN8',{c:'abd',tradFi:true}),entry('COIN9',{status:'PENDING_TRADING'}),entry('COIN10',{contractType:'CURRENT_QUARTER',s:'COIN10USDT'})];
 const incomplete=A.capUsdMFirst50(ranks.slice(0,50),futures);
 assert.equal(incomplete.complete,false);assert.equal(incomplete.markets.length,43);
 const result=A.capUsdMFirst50([...ranks].reverse(),futures);
 assert.equal(result.complete,true);assert.equal(result.markets.length,50);
 assert.deepEqual(result.marketRanks.slice(0,5),[1,3,11,12,13]);
 assert.deepEqual(result.skipped.map(x=>x.rank),[2,4,5,6,7,8,9,10,51]);
 assert.equal(result.lastRank,59);assert.equal(result.scanned,70);
 assert.ok(result.markets.every(x=>x.src==='bnf'&&x.s.endsWith('.P')&&x.quote==='USDT'&&x.contractType==='PERPETUAL'));
 assert.ok(!result.markets.some(x=>x.base==='DUP'||x.base==='1000COIN6'));
 assert.throws(()=>A.capUsdMFirst50(ranks.filter(x=>x.market_cap_rank!==7),futures),/eksik/);
 assert.throws(()=>A.capUsdMFirst50([...ranks,ranks[0]],futures),/doğrulanamadı/);
 assert.throws(()=>A.capUsdMFirst50(ranks,[]),/kataloğu/);
});
test('public export must be a bounded real CSV or TXT response',async()=>{
 assert.equal(await A.fileText(new Response('symbol\nBINANCE:BTCUSDT.P',{headers:{'content-type':'text/csv'}})),'symbol\nBINANCE:BTCUSDT.P');
 await assert.rejects(A.fileText(new Response('<html>login</html>',{headers:{'content-type':'text/html'}})),/doğrudan/);
 await assert.rejects(A.fileText(new Response('x'.repeat(A.limit+1))),/250 KB/);
});


test('50-symbol groups are unlimited, named sequentially, and preserve every active cross-currency contract',()=>{
 const raw={symbols:Array.from({length:828},(_,i)=>instrument('T'+i+'USDT'))};
 raw.symbols[3]=instrument('牛来USDT');
 raw.symbols[7]=instrument('BTCUSD1',{quoteAsset:'USD1'});
 raw.symbols[11]=instrument('ETHBTC',{quoteAsset:'BTC'});
 const volumes=[{symbol:'T0USDT',quoteVolume:'1000'},{symbol:'ETHBTC',quoteVolume:'1',lastPrice:'0.05'},
  {symbol:'BTCUSDT',lastPrice:'40000'},{symbol:'BTCUSD1',quoteVolume:'900000'}];
 const picks=A.binancePicks(raw,volumes);
 assert.deepEqual(picks.slice(0,2),['ETHBTC.P','T0USDT.P']);
 const parsed=A.parse(picks.map(x=>'BINANCE:'+x).join('\n'));
 assert.equal(parsed.unsupported.length,0);assert.equal(parsed.pairs.length,828);
 const groups=A.plan(parsed,'Kripto',{split:true,series:true,names:['Kripto 1','Reading List']});
 assert.equal(groups.length,17);assert.equal(groups[0].name,'Kripto 2');
 assert.equal(groups.at(-1).pairs.length,28);assert.deepEqual(groups.flatMap(x=>x.pairs),picks);
 assert.throws(()=>A.plan(parsed,'Kripto',{split:false}),/en fazla 50/);
});

test('the six ranking choices keep missing metrics last instead of eliminating contracts',()=>{
 const symbols=[instrument('AAA2USDT',{onboardDate:10}),instrument('AAA10USDT',{onboardDate:20}),instrument('ZUSDT')];
 const catalog={symbols},tickers=[{symbol:'AAA2USDT',openPrice:'100',highPrice:'102',lowPrice:'100'},
  {symbol:'AAA10USDT',openPrice:'100',highPrice:'140',lowPrice:'100'}];
 assert.equal(Object.keys(A.sortLabels).length,6);
 assert.deepEqual(A.usdMRanks(catalog,tickers,'alphabet').pairs,['AAA2USDT.P','AAA10USDT.P','ZUSDT.P']);
 assert.deepEqual(A.usdMRanks(catalog,tickers,'onboard').pairs,['AAA10USDT.P','AAA2USDT.P','ZUSDT.P']);
 assert.deepEqual(A.usdMRanks(catalog,tickers,'volatility'),{pairs:['AAA10USDT.P','AAA2USDT.P','ZUSDT.P'],withoutScore:1});
 const points=new Map([['AAA2USDT',-10],['AAA10USDT',0],['ZUSDT',9]]);
 for(const mode of ['oi','cvd'])assert.deepEqual(A.usdMRanks(catalog,tickers,mode,points).pairs,['ZUSDT.P','AAA10USDT.P','AAA2USDT.P']);
});

test('open interest uses two complete adjacent snapshots and CVD compares two closed UTC daily net flows',()=>{
 const day=86400000, at=Date.UTC(2026,11,19);
 const historical=[{timestamp:at+day,sumOpenInterest:'200'}, {timestamp:at,sumOpenInterest:'120'},{timestamp:at-day,sumOpenInterest:'100'}];
 assert.ok(Math.abs(A.dailyMetric(historical,'oi',at)-20)<1e-9);
 assert.equal(A.dailyMetric(historical.slice(0,2),'oi',at),null);
 assert.equal(A.dailyMetric([{timestamp:at-day,sumOpenInterest:'120'},{timestamp:at-3*day,sumOpenInterest:'100'}],'oi',at),null);
 const k=(t,total,taker)=>[t,0,0,0,0,0,t+day-1,total,0,0,taker];
 assert.equal(A.dailyMetric([k(at-2*day,100,30),k(at-day,100,60),k(at,100,100)],'cvd',at),150);
 assert.equal(A.dailyMetric([k(at-2*day,100,50),k(at-day,100,60)],'cvd',at),null);
});

test('Binance market URLs and explanations keep distinct product identities',()=>{
 for(const key of ['spot','usdm','coinm','tradFutures','tradSpot','alpha'])assert.deepEqual(A.linkSource(A.binanceMarkets[key].url),{key:'binance',market:key});
 for(const key of ['usStocks','hkStocks'])assert.ok(A.binanceMarkets[key].note&&!A.binanceMarkets[key].url);
 assert.equal(A.isTradFi({underlyingType:'COIN',underlyingSubType:['TradFi']}),true);
 assert.equal(A.isTradFi({underlyingType:'HK_EQUITY'}),true);
 assert.equal(A.isTradFi({underlyingType:'COIN'}),false);
 assert.deepEqual(A.marketSorts('spot'),['volume','volatility','alphabet']);
 assert.match(A.sortDescription('cvd'),/UTC/);
 assert.match(A.sortDescription('volume','coinm'),/sözleşme adedi/);
 assert.equal(A.sortDescription(''),'Sıralama seçin.');
 assert.deepEqual(A.parse('BINANCE:ETHEURITE',new Map([['ETHEURITE',{}]])).pairs,['ETHEURITE']);
 assert.deepEqual(A.spotCoinRanks([{src:'bnd',s:'A_PERP',id:'A_PERP',contractSize:10},{src:'bnd',s:'B_PERP',id:'B_PERP',contractSize:100}],[{symbol:'A_PERP',volume:'20'},{symbol:'B_PERP',volume:'3'}],'volume').pairs,['B_PERP','A_PERP']);
});


test('classified Spot markets use exact Binance product tags, not ticker suffix guesses',()=>{
 const rows=[['AAPLBUSDT','AAPLB'],['BNTUSDT','BNT'],['MISSINGUSDT','MISSING']].map(([symbol,baseAsset])=>({symbol,baseAsset,quoteAsset:'USDT',status:'TRADING'}));
 const p=[{s:'AAPLBUSDT',b:'AAPLB',q:'USDT',st:'TRADING',tags:['bStocks'],an:'Apple (bStocks)'},{s:'BNTUSDT',b:'BNT',q:'USDT',st:'TRADING',tags:['DeFi']}];
 assert.deepEqual(A.spotProductsByMarket(rows,p,'spot').rows.map(x=>x.symbol),['BNTUSDT']);
 const trad=A.spotProductsByMarket(rows,p,'tradSpot');
 assert.deepEqual(trad.rows.map(x=>[x.symbol,x.baseAssetName]),[['AAPLBUSDT','Apple (bStocks)']]);
 assert.equal(trad.unclassified,1);
});


test('Alpha uses exact API pair identity and never substitutes a Spot ticker',()=>{
 const s={status:'TRADING',symbol:'ALPHA_42USDT',baseAsset:'ALPHA_42',quoteAsset:'USDT',pricePrecision:8};
 const r=A.alphaCatalog({symbols:[s,{...s,symbol:'TOKENUSDT'},{...s,status:'HALT'}]},[{alphaId:'ALPHA_42',name:'Token Name',symbol:'TOKEN'}]);
 assert.deepEqual(r.map(x=>[x.s,x.display,x.n,x.src]),[['ALPHA_42USDT','TOKEN/USDT','Token Name / USDT','bna']]);
});

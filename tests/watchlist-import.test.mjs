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
 assert.throws(()=>A.plan(d,'Kripto'),/en fazla 25/);
 assert.throws(()=>A.plan(d,'Kripto',{split:true,maxLists:1}),/yeterli boş/);
 const out=A.plan(d,'Kripto',{split:true,names:['Kripto 1/2']});
 assert.deepEqual(out.flatMap(x=>x.pairs),pairs);
 assert.deepEqual(out.map(x=>x.name),['Kripto 1/2 (2)','Kripto 2/2']);
 assert.deepEqual(out[1].sections,[{name:'İlk',offset:0},{name:'Son',offset:1}]);
});

test('a TradingView link selects a numeric public list ID, never a destination host',()=>{
 assert.equal(A.tradingViewId('https://tr.tradingview.com/watchlists/12345678/?utm_source=test'),'12345678');
 assert.equal(A.tradingViewId('https://www.tradingview.com/watchlists/12345678'),'12345678');
 for(const url of ['http://tr.tradingview.com/watchlists/371/','https://fake-tradingview.com/watchlists/371/', 'https://tradingview.com.evil.invalid/watchlists/371/','https://tradingview.com/watchlists/371/extra','https://user@tradingview.com/watchlists/371/'])assert.equal(A.tradingViewId(url),null);
});

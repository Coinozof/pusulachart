import test from 'node:test';
import assert from 'node:assert/strict';
import api from '../intelligence/news-sentiment.js';
const {classify,evaluate,summarize,safeURL}=api;
const now=Date.UTC(2026,11,31,15);
const a=(title,extra={})=>({title,at:now-60000,...extra});
const cases=[
 ['Bitcoin rallies as crypto prices gain 5%','positive'],
 ['Bitcoin jumps 10%','positive'],
 ['Ethereum plunged after Nasdaq crash','negative'],
 ['Kripto piyasası çöktü','negative'],
 ['BITCOIN FİYATI YÜKSELDİ','positive'],
 ['Ethereum fiyatı düştü','negative'],
 ['Bitcoin ETF approval','positive'],
 ['Bitcoin ETF onayı ertelendi','uncertain'],
 ['Bitcoin ETF approval delayed','uncertain'],
 ['Bitcoin ETF rejected','negative'],
 ['Kripto ETF reddedildi','negative'],
 ['Could Bitcoin surge?','uncertain'],
 ['Bitcoin did not rise','uncertain'],
 ['Bitcoin yükselmedi','uncertain'],
 ['Bitcoin arzı arttı','uncertain'],
 ['Kripto piyasasında zarar arttı','uncertain'],
 ['Kripto borsasında kayıplar arttı','uncertain'],
 ['Ethereum gas fees rose','uncertain'],
 ['Bitcoin losses fell','uncertain'],
 ['Crypto outflows rise','uncertain'],
 ['Bitcoin ETF net outflows fell','uncertain'],
 ['Bitcoin ETF net outflows rose','negative'],
 ['Bitcoin ETF net inflows rose','positive'],
 ['Bitcoin ETF inflows reach $53M','positive'],
 ['Bitcoin exchange inflows rise','uncertain'],
 ['Federal Reserve interest rates rise','uncertain'],
 ['Stocks fall after inflation rises','uncertain'],
 ['Bitcoin rises, Ethereum falls','uncertain'],
 ['Crypto trading unchanged','neutral'],
 ['Meeting minutes published','neutral'],
 ['Federal Reserve statement announced','uncertain'],
 ['New Bitcoin supply recall and rooftop backdrop','uncertain'],
 ['Ethereum market update','uncertain'],
 ['Bitcoin news','uncertain']
];
test('bilingual whole-word article tone and conservative ambiguous cases',()=>{
 for(const [title,key] of cases)assert.equal(classify(a(title)).key,key,title);
});
test('uses existing description and original title, not translated guess',()=>{
 assert.equal(classify(a('Bitcoin market update',{description:'<p>ETF net inflows.</p>'})).key,'positive');
 assert.equal(classify(a('Bitcoin market update',{description:'<p>Price fell.</p>'})).key,'negative');
 assert.equal(classify(a('BTC ETFs see $53M inflows',{description:'Annual net outflows continued.'})).key,'uncertain');
 assert.equal(classify(a('Market update',{orig:'Bitcoin fell',tr:'Bitcoin yükseldi'})).key,'negative');
});
test('thresholds and exact entity match, never borrow another symbol or parse strings',()=>{
 const entities=[{symbol:'F',sentiment_score:.05},{symbol:'FB',sentiment_score:1},{symbol:'FDX',sentiment_score:-1},{symbol:'F',sentiment_score:'1'},{symbol:'F',sentiment_score:Infinity},{symbol:'F',sentiment_score:2}];
 const row=a('Market headline',{entities});
 assert.equal(classify(row,{symbol:'f'}).key,'neutral');
 assert.equal(classify(row,{symbol:'FB'}).key,'positive');
 assert.equal(classify(row,{symbol:'FDX'}).key,'negative');
 assert.equal(classify(row,{symbol:'FBX'}).key,'uncertain');
 assert.equal(classify(a('Bitcoin rises',{entities:[{symbol:'BTC',sentiment_score:-.05}]}),{symbol:'BTC'}).key,'neutral');
});
test('stale, failed, missing and future source evidence do not count as neutral',()=>{
 assert.equal(evaluate(a('Bitcoin falls',{at:now-86400001}),{now}).key,'stale');
 assert.equal(evaluate(a('Bitcoin falls',{at:now-86400000}),{now}).key,'negative');
 assert.equal(evaluate(a('Bitcoin is unchanged'),{now,sourceCurrent:false}).key,'stale');
 assert.equal(evaluate(a('BTC gains',{at:undefined}),{now}).key,'unavailable');
 assert.equal(evaluate(a('BTC gains',{at:now+60001}),{now}).key,'unavailable');
 assert.equal(evaluate(a('BTC gains',{sentimentTimeKnown:false}),{now}).key,'unavailable');
 assert.equal(evaluate(a(''),{now}).key,'unavailable');
});
test('summary only analyzes scored current articles and labels no evidence as unavailable',()=>{
 const measured=[
  evaluate(a('Bitcoin rallies'),{now}),
  evaluate(a('Bitcoin crashes'),{now}),
  evaluate(a('Crypto trading unchanged'),{now}),
  evaluate(a('Bitcoin supply'),{now}),
  evaluate(a('Bitcoin gains',{at:now-90000000}),{now}),
  evaluate(a('Bitcoin gains',{sentimentTimeKnown:false}),{now})
 ];
 const s=summarize(measured);assert.equal(s.analyzed,3);assert.equal(s.average,0);assert.equal(s.key,'neutral');
 assert.deepEqual(s.counts,{positive:1,negative:1,neutral:1,uncertain:1,stale:1,unavailable:1});
 assert.equal(summarize(measured.slice(3)).key,'unavailable');
 assert.equal(summarize([]).average,null);
});
test('safe source links only, no scripts/credentials or relative link guessing',()=>{
 assert.equal(safeURL('https://example.com/article?a=1'),'https://example.com/article?a=1');
 for(const s of ['javascript:alert(1)','data:text/html,foo','https://user:pass@example.com','/relative','#',null])assert.equal(safeURL(s),null);
});

import fs from 'node:fs';import {replay} from './hummingbot-mm-paper.mjs';
const rows=fs.readFileSync(process.argv[2]??new URL('./kraken-trades.jsonl',import.meta.url),'utf8').trim().split('\n').map(x=>JSON.parse(x));
const period=(a)=>({from:new Date(a[0].ts*1000).toISOString(),to:new Date(a.at(-1).ts*1000).toISOString(),trades:a.length,btcStart:a[0].price,btcEnd:a.at(-1).price});
const cut=rows[0].ts+(rows.at(-1).ts-rows[0].ts)*.5;
const train=rows.filter(x=>x.ts<cut),test=rows.filter(x=>x.ts>=cut);
const candidates=[];
for(const spread of [.0045,.006,.008,.012,.02])for(const refresh of [30,60,300,900,1800])for(const skew of [true,false]){
 const config={spread,refresh,skew};const a=replay(train,config).summary;
 candidates.push({config,train:a,score:a.alphaVsPassive-2*a.drawdownPct});
}
candidates.sort((a,b)=>b.score-a.score);
const eligible=candidates.filter(x=>x.train.filledAsks>=10&&x.train.filledBids>=10&&x.train.turnover>=500);
const win=eligible[0]??null,base={spread:.006,refresh:300,skew:true};
const selected=[{name:'predeclared',config:base,train:replay(train,base).summary,test:replay(test,base).summary,full:replay(rows,base).summary},...(win?[{name:'train_selected_active',config:win.config,train:win.train,test:replay(test,win.config).summary,full:replay(rows,win.config).summary}]:[])];
const sensitivity=[.004,.003,.0022,.001].map(feeMaker=>({feeMaker,feeTaker:feeMaker===.004?.008:feeMaker===.003?.006:feeMaker===.0022?.0038:.0022,config:base})).map(x=>({...x,train:replay(train,{...x.config,feeMaker:x.feeMaker,feeTaker:x.feeTaker}).summary,test:replay(test,{...x.config,feeMaker:x.feeMaker,feeTaker:x.feeTaker}).summary,full:replay(rows,{...x.config,feeMaker:x.feeMaker,feeTaker:x.feeTaker}).summary}));
const out={source:'Kraken XBTUSDT trades API, real trades; actual historical best bid/ask and queue unavailable; last-trade quote reference, strict directional cross with 10% participation assumed; not exchange execution.',period:period(rows),trainPeriod:period(train),holdoutPeriod:period(test),selected,sensitivity,eligibleCount:eligible.length,candidates,gate:'Positive net and outperformance of passive 50% BTC benchmark in both periods; at least 10 distinct filled bids and 10 distinct filled asks and 500 USDT turnover in each; no production performance claim even if this passes.'};
fs.writeFileSync(process.argv[3]??new URL('./results.json',import.meta.url),JSON.stringify(out,null,2));
console.log(JSON.stringify({period:out.period,trainPeriod:out.trainPeriod,holdoutPeriod:out.holdoutPeriod,selected:out.selected.map(x=>({name:x.name,config:x.config,train:x.train,test:x.test,full:x.full})),top5:candidates.slice(0,5).map(x=>({config:x.config,ret:x.train.returnPct,alpha:x.train.alphaVsPassive,sells:x.train.sells,dd:x.train.drawdownPct}))},null,2));

'use strict';
const fs=require('node:fs'),m=require('./mtf'),p=require('./portfolio');
if(process.argv.length!==3)throw new Error('Usage: node replay.js input.json > replay-output.json');
const x=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
if(x.market!=='BINANCE_USDM'||!m.MAP[x.frame]||!Number.isSafeInteger(x.start)||!Number.isSafeInteger(x.end)||x.start>=x.end||x.start%m.H||x.end%m.H)throw Error('Expected USD-M and UTC hour bounds, frame 2, 4 or 6');
const variant=x.variant;if(!['causal_shared','strict_htf','strict_mtf'].includes(variant))throw Error('Unknown variant');
const symbols=Object.keys(x.bars||{});if(!symbols.length||symbols.some(s=>!/^[A-Z0-9]{2,32}USDT$/.test(s)))throw Error('Explicit USD-M symbols required');
const missingFunding=symbols.filter(s=>!Array.isArray(x.funding?.[s]));if(missingFunding.length)throw Error('Missing funding: '+missingFunding.join(','));
const bars={},candidates=[];for(const s of symbols){bars[s]=m.canonical(x.bars[s]);candidates.push(...m.candidatesFor(bars[s],s,x.frame,{strictHtfAlignment:variant!=='causal_shared'},{requireLtf:variant==='strict_mtf',minTradeTs:x.start,maxTradeTs:x.end}).ready)}
const r=p.runPortfolio({barsBySymbol:bars,candidates,fundingBySymbol:x.funding,start:x.start,end:x.end,config:p.DEFAULT});
console.log(JSON.stringify({mode:'PAPER_REPLAY_ONLY',market:x.market,variant,frame:x.frame,start:x.start,end:x.end,config:p.DEFAULT,sourceCaveat:'Input-provided USD-M candles and funding; no exchange order filters, liquidation model or intrabar tick ordering. Mark recovered funding flagged.',result:r},null,2));

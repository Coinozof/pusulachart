import fs from 'node:fs';import {create,trade,quotes,summary} from './hummingbot-mm-paper.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
const book=read(process.argv[2]??new URL('./live-public.jsonl',import.meta.url)).filter(x=>x.delay<=5&&x.ask>=x.bid&&x.bid>0);
const allTrades=read(process.argv[3]??new URL('./forward-trades.jsonl',import.meta.url)),first=book[0],last=book.at(-1);
if(book.length<2)throw Error('Not enough actual book snapshots');
const s=create({refresh:60,maxGap:300},(first.bid+first.ask)/2,first.ts);
const events=[...book,...allTrades.filter(x=>x.ts>=first.ts&&x.ts<=last.ts)].sort((a,b)=>a.ts-b.ts||Number(a.kind==='book')-Number(b.kind==='book'));
for(const e of events){
 if(e.kind==='book'){if(e.ts-s.lastQuote>=s.c.refresh)quotes(s,{...e,kind:'actual-book'});}
 else trade(s,e);
}
const spreads=book.map(e=>(e.ask-e.bid)/((e.ask+e.bid)/2)*100).sort((a,b)=>a-b);
console.log(JSON.stringify({bookSnapshots:book.length,from:new Date(first.ts*1000).toISOString(),to:new Date(last.ts*1000).toISOString(),bookSpreadMin:spreads[0],bookSpreadMedian:spreads[Math.floor(spreads.length/2)],bookSpreadMax:spreads.at(-1),tradeTicks:events.length-book.length,summary:summary(s),note:'Short live data smoke test, no order sent. Queue is not known; no profitability validation.'},null,2));

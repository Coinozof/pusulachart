import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{run}=require('../ict-model.js');
const H=3600000,t=Date.UTC(2025,0,1);
let seed=37,prev=100;const raw=[],rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(let i=0;i<12000;i++){const o=prev,c=o*(1+(rand()-.5)*.035),h=Math.max(o,c)*(1+rand()*.006),l=Math.min(o,c)*(1-rand()*.006);raw.push([t+i*H,o,h,l,c,100]);prev=c;}
for(const n of [2,4,6])test(n+'h: closed base candle executes pending orders and exits without a new signal',()=>{
 const cfg={start:t+30*24*H,end:raw.at(-1)[0]+H,hours:n,target:'fixed',gate:false,timeFirst:true};
 const full=run(raw,{},cfg);let fills=0,exits=0;
 for(const p of full.ledger){for(const [key,kind] of [['entryTime','fill'],['exit','exit']]){
  const when=p[key],end=when+H;if(end%(n*H)===0)continue;
  const rows=raw.filter(r=>r[0]<end),r=run(rows,{}, {...cfg,end}),signalEnd=Math.floor(end/(n*H))*n*H;
  assert.ok(r.events.filter(x=>!['ENTRY','TP1'].includes(x.type)).every(x=>x.t<=signalEnd));
  if(kind==='fill'){assert.ok(r.events.some(e=>e.type==='ENTRY'&&e.t===when));assert.ok(r.open?.entryTime===when||r.ledger.some(x=>x.entryTime===when));fills++;}
  else{assert.deepEqual(r.ledger.find(x=>x.exit===when&&x.entryTime===p.entryTime),p);exits++;}
  if(fills>=3&&exits>=3)break;
 }if(fills>=3&&exits>=3)break;}
 assert.ok(fills>=3&&exits>=3);
});

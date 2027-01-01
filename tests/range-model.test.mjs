import {test} from 'node:test';
import assert from 'node:assert/strict';
import {computeGridSize,optimize,FRAMES,GRID_SIZE,rawSignals,scoreChange,stability} from '../range-model.mjs';
const H=3600000,DAY=24*H,from=Date.UTC(2025,0,1),until=from+84*DAY;
function fixture(){
 const barsByFrame={}; const price=t=>100+9*Math.sin((t-from)/DAY*1.1)+4*Math.cos((t-from)/DAY*.33);
 for(const frame of FRAMES){
  const step=parseInt(frame)*H, bars=barsByFrame[frame]=[];
  for(let t=from-72*DAY;t<until;t+=step){
   const o=price(t),c=price(t+step);
   bars.push({t,o,h:Math.max(o,c)+1,l:Math.min(o,c)-1,c,v:1});
  }
 }
 const funding=[];
 for(let t=from;t<until;t+=8*H)funding.push({fundingTime:t+1,markPrice:price(t),fundingRate:.0001});
 return {from,until,cash:100,fee:.0007,slip:.0005,barsByFrame,funding};
}
const hist=arr=>arr.map((net,k)=>({entryAt:k,exitAt:k+1,before:100,net}));
test('direction of deviation and numerical edge cases',()=>{
 assert.deepEqual(scoreChange(2.6,2.34),{points:-.26,percent:-10,tone:'down'});
 assert.deepEqual(scoreChange(2.6,2.86),{points:.26,percent:10,tone:'up'});
 assert.equal(scoreChange(0,1).percent,null);
 assert.equal(scoreChange(null,1).tone,'neutral');
 assert.equal(scoreChange(2.6,2.6).tone,'neutral');
});
test('stable baseline anchored, only last 20 closed percentage returns affect the new score',()=>{
 const closed=hist([2,-2,2,-2,2,-2]);const s=stability({closed});
 assert.equal(s.score,2.5);
 assert.equal(stability({closed:closed.slice(0,4)}).score,null);
 assert.equal(stability({closed:hist([0,0,0,0,0])}).score,null);
 assert.equal(stability({closed:closed.concat({status:'open',net:500,exitAt:null})}).score,s.score);
 assert.equal(stability({closed:closed.map((x,i)=>({...x,net:x.net*(i+1),before:100*(i+1)}))}).score,s.score);
 assert.equal(stability({closed:hist([1000,...Array(20).fill(-1)])}).score,0);
 assert.equal(stability({closed:hist([1000,...Array(20).fill(1)])}).score,5);
 assert.equal(s.score,2.5);
});
test('GERAR-CZF direction is causal and no open candle is actionable',()=>{
 const tape=fixture().barsByFrame['2h'], all=rawSignals(tape,8,8);
 const i=all.findIndex((x,k)=>k>500&&x);assert.ok(i>0);
 assert.deepEqual(rawSignals(tape.slice(0,i+1),8,8),all.slice(0,i+1));
 assert.equal(rawSignals(tape.slice(0,i).concat({...tape[i],confirmed:false}),8,8).at(-1),0);
 assert.throws(()=>rawSignals(tape,0,8));assert.throws(()=>rawSignals(tape,1,1.23));
});
test('2100 distinct choices, independent manual next-open executions with true funding sign',async()=>{
 const data=fixture(),{rows,best}=await optimize(data);
 assert.equal(rows.length,2100);assert.equal(new Set(rows.map(r=>[r.frame,r.period,r.multiplier].join('/'))).size,GRID_SIZE);
 assert.ok(best&&best.net>0&&best.closed>=5);
 assert.equal(best.net,Math.max(...rows.filter(x=>x.eligible).map(x=>x.net)));
 assert.equal(stability({closed:best.history}).score,best.score);
 assert.ok(best.history.length<=20);
 const bars=data.barsByFrame[best.frame],sg=rawSignals(bars,best.period,best.multiplier);
 let bal=100,side=0,entry,closed=0;
 for(let i=1;i<bars.length;i++){
   const signal=sg[i-1];
   if(!signal||bars[i-1].t<from)continue;
   if(side){
     const qty=bal/(1+data.fee)/entry.p,exit=bars[i].o*(1-side*data.slip);
     let fund=0;
     for(const f of data.funding){
       const t=Math.floor(f.fundingTime/60000)*60000;
       if(entry.t<t&&t<=bars[i].t)fund-=side*f.fundingRate*f.markPrice*qty;
     }
     bal+=side*qty*(exit-entry.p)-qty*(exit+entry.p)*data.fee+fund;closed++;
   }
   side=signal;entry={p:bars[i].o*(1+side*data.slip),t:bars[i].t};
 }
 assert.equal(closed,best.closed);assert.ok(Math.abs(bal-100-best.net)<1e-7);
});
test('incomplete tape, broken funding, or cancellation return no candidate',async()=>{
 const f=fixture();
 await assert.rejects(optimize({...f,funding:[]}),/Fonlama/);
 const cancel=new AbortController();cancel.abort();
 await assert.rejects(optimize({...f,signal:cancel.signal}),{name:'AbortError'});
 f.barsByFrame['2h'].splice(200,1);
 await assert.rejects(optimize(f),/eksik/);
});
test('unrecoverable wick is reported and never recommended even if close recovers',async()=>{
 const f=fixture();
 for(const frame of FRAMES)for(const b of f.barsByFrame[frame])b.h=10000;
 const {best,rows}=await optimize(f);
 assert.ok(rows.some(r=>r.net>0&&r.risk));
 assert.ok(rows.every(r=>!r.risk||!r.eligible));
 assert.ok(!best||!best.risk);
});
test('manual 4h never consults another timeframe, even if it would win automatically',async()=>{
 const data=fixture();
 const auto=await optimize(data);
 const progress=[];
 const barsByFrame=new Proxy({'4h':data.barsByFrame['4h']},{get(target,key){
  assert.equal(key,'4h');return target[key];
 }});
 const manual=await optimize({...data,barsByFrame,frames:['4h'],onProgress:x=>progress.push(x)});
 assert.equal(manual.rows.length,420);
 assert.equal(manual.best.frame,'4h');
 assert.deepEqual(manual.rows,auto.rows.filter(r=>r.frame==='4h'));
 assert.equal(manual.best.net,manual.rows.find(r=>r.eligible).net);
 assert.ok(progress.every((x,i)=>x>0&&x<=1&&(!i||x>=progress[i-1])));
 assert.equal(progress.at(-1),1);
});
test('manual timeframe cannot silently fall back to the automatic grid',async()=>{
 const data=fixture();
 for(const frames of [[],['4h','4h'],['3h'],'4h',null])await assert.rejects(optimize({...data,frames}),/zaman dilimi/);
 delete data.barsByFrame['4h'];
 await assert.rejects(optimize({...data,frames:['4h']}),/4h: mum bulunamadı/);
 for(const frame of FRAMES.filter(f=>f!=='4h')){
  const {rows}=await optimize({...data,frames:[frame]});
  assert.equal(rows.length,420);assert.ok(rows.every(r=>r.frame===frame));
 }
});
test('manual GERAR-CZF 4h 6/2 uses exactly the requested settings, never the automatic winner',async()=>{
 const data=fixture(),cfg={frames:['4h'],period:6,multiplier:2};
 assert.equal(computeGridSize(cfg),1);
 const auto=await optimize(data),one=await optimize({...data,...cfg});
 const reference=auto.rows.find(r=>r.frame==='4h'&&r.period===6&&r.multiplier===2);
 assert.equal(one.rows.length,1);assert.equal(one.best.manual,true);
 for(const key of ['frame','period','multiplier','net','closed','openNet','score'])assert.equal(one.best[key],reference[key]);
 const {best,rows}=await optimize({...data,frames:['4h'],period:6,multiplier:1.2});
 assert.equal(rows.length,1);assert.equal(best.multiplier,1.2);
 for(const v of [0,-1,.05,Infinity,NaN,'','2'])assert.throws(()=>computeGridSize({...cfg,multiplier:v}));
 for(const v of [0,-1,1.5,NaN,'6'])assert.throws(()=>computeGridSize({...cfg,period:v}));
});
test('only free parameters vary, including when timeframe remains automatic',async()=>{
 const data=fixture();
 for (const [cfg,n] of [[{period:6},100],[{frames:['6h'],period:6},20],[{frames:['8h'],multiplier:2},21],[{period:6,multiplier:2},5],[{frames:['12h'],period:100,multiplier:3},1]]){
   const {rows}=await optimize({...data,...cfg});
   assert.equal(computeGridSize(cfg),n);assert.equal(rows.length,n);
   assert.ok(rows.every(r=>(!cfg.frames||r.frame===cfg.frames[0])&&(!cfg.period||r.period===cfg.period)&&(!cfg.multiplier||r.multiplier===cfg.multiplier)));
 }
 assert.equal(computeGridSize(),2100);
});
test('a specified loss stays a loss rather than getting replaced; exhaustion cannot be installed',async()=>{
 const data=fixture(),cfg={frames:['4h'],period:6,multiplier:2,fee:.08};
 const forced=await optimize({...data,...cfg});
 assert.equal(forced.rows.length,1);assert.ok(forced.best?.manual&&forced.best.net<0);
 for(const b of data.barsByFrame['4h'])b.h=10000;
 const blocked=await optimize({...data,...cfg});
 assert.equal(blocked.best,null);assert.equal(blocked.rows[0].risk,true);
});

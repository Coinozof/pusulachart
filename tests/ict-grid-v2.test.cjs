const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {run,aggregate}=require('../ict-model.js'),P=require('../ict-portfolio.js'),H=3600000,D=24*H,F=300000;
const clock=Date.UTC(2025,0,6),range=(n,u)=>Array.from({length:n},(_,i)=>[clock+i*u,100,103,99,101,10,clock+(i+1)*u-1]);
test('eight signal frames; all five real ICT model runs per symbol; selection and legacy 12h stay distinct',()=>{
 const calls=[],ctx=vm.createContext({PusulaICT:{run(rows,f,c){calls.push([c.model,c.barsPerSignal*c.baseMs,c.executionRows?.length]);return {zones:[],events:[],ledger:[],bias:0};}}});
 vm.runInContext(fs.readFileSync(require.resolve('../ict-portfolio.js'),'utf8'),ctx);const q=ctx.PusulaICTPortfolio;
 const d=new Map([['ETHUSDT',{rows:range(24,F),f:{},sources:{hours:range(2,H)}}]]);
 const cfg={gridV2:true,tf:'all',model:'all',portfolioMode:'shared',baseMs:F,start:clock,end:clock+2*H};
 q.candidates(d,[],cfg);assert.equal(calls.length,40);assert.equal(new Set(calls.map(a=>a[0])).size,5);assert.deepEqual([...new Set(calls.map(a=>a[1]))],[900000,H/2,H,2*H,4*H,6*H,D,7*D]);
 assert.ok(calls.filter(a=>a[1]>=H).every(a=>a[2]===24));calls.length=0;q.candidates(d,[],{...cfg,tf:'5m',model:'ob'});assert.deepEqual(calls,[]);
 q.candidates(d,[],{...cfg,tf:'5m',model:'ob',observedGrid:{captureAt:cfg.end,lanes:{['ETHUSDT|'+1/12+'|ob']:{[clock]:clock+F}}}});assert.deepEqual(calls,[['ob',F,undefined]]);
 assert.equal(P.frameHours('12h')[0],12);assert.ok(!P.frameHours('all').includes(12));
});
test('weekly signal candle opens Monday, never at the Unix Thursday epoch',()=>{
 const a=aggregate(range(14,D),7,D);assert.deepEqual(a.map(x=>x.t),[clock,clock+7*D]);assert.equal(aggregate(range(6,D),7,D).length,0);
});
test('historical candidate cannot be inserted into a forward journal; only the captured order may execute',()=>{
 let seed=37,last=100;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 const bars=Array.from({length:5000},(_,i)=>{const o=last,c=o*(1+(rand()-.5)*.035);last=c;return [clock+i*H,o,Math.max(o,c)*(1+rand()*.006),Math.min(o,c)*(1-rand()*.006),c,100];});
 const cfg={start:clock+30*D,end:clock+5000*H,hours:2,gate:false,target:'fixed',includeLatestSignal:true};
 const first=run(bars,{},cfg).events.find(e=>e.type==='FVG_ORDER');assert.ok(first);
 const no=run(bars,{}, {...cfg,observedGrid:{captureAt:cfg.end+H,accepted:{},executionMs:H}});assert.equal(no.ledger.length,0);assert.equal(no.events.filter(e=>e.type==='FVG_ORDER').length,0);
 const at=first.signal,cap=run(bars.filter(r=>r[0]<at),{}, {...cfg,end:at,observedGrid:{captureAt:at,accepted:{},executionMs:H}});assert.equal(cap.pending.signal,at);assert.equal(cap.pending.executableFrom,at+H);
 const stamp={from:at+H,side:first.side,limit:first.limit,stop:first.stop,target:first.target};const accepted=run(bars,{}, {...cfg,observedGrid:{captureAt:cfg.end+H,accepted:{[at]:stamp},executionMs:H}});
 assert.deepEqual(accepted.events.filter(x=>x.type==='FVG_ORDER').map(x=>x.signal),[at]);assert.ok(accepted.events.filter(x=>x.type==='ENTRY').every(x=>x.t>=at+H));
 assert.throws(()=>run(bars,{}, {...cfg,observedGrid:{captureAt:cfg.end+H,accepted:{[at]:{...stamp,limit:stamp.limit+1}},executionMs:H}}),/fiyatları değişti/);
});
test('hourly/daily seeds use native intervals, checked close timestamp, and incremental cached ranges',async()=>{
 const count=[];const read=async(_,p)=>{count.push(p);const u=p.interval==='1h'?H:D;return Array.from({length:(p.endTime+1-p.startTime)/u},(_,i)=>[p.startTime+i*u,10,11,9,10,1,p.startTime+(i+1)*u-1]);};
 const s=await P.gridSources(read,'ETHUSDT',clock,clock+H,null,undefined,true);assert.equal(s.hours.length,266*24+1);assert.equal(s.days.length,1280);
 const n=count.length;await P.gridSources(read,'ETHUSDT',clock,clock+2*H,null,s,true);assert.equal(count.length-n,1);assert.equal(count.at(-1).startTime,clock+H);
 await assert.rejects(P.gridSources(async()=>[[0,1,2,1,2,3,999]],'ETHUSDT',clock,clock,null),/doğrulanamadı/);
});

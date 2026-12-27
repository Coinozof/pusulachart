const test=require('node:test'),assert=require('node:assert/strict'),C=require('../ict-card-execution.js'),P=require('../ict-portfolio.js');
const u=300000,T=Date.UTC(2025,0,1),S='BTCUSDT';
const base={gridV2:true,portfolioMode:'shared',cardNativeMode:'shared',baseMs:u,tf:'card:4h',start:T,balance:1000,risk:.01,fee:0,slip:0,model:'2022',cardPolicy:{cash:1000,allocation:'fixed',amount:50,leverage:1,stopPct:2,target:'pct:4'}};
const event=(side=1)=>({type:'FVG_ORDER',signal:T,hours:4,model:'2022',side,limit:100,stop:side===1?98:102,target:side===1?104:96,expiry:T+8*u,quality:3,executableFrom:T+u});
const raw=[[101,101,100,101],[101,101,100,100],[100,130,70,100],[100,129,71,100],[100,101,99,100]].map((r,i)=>[T+i*u,...r,100]);
const quoteAt=T+3*u+20000,window={from:T+2*u,to:T+4*u};
function execute(side,price,end=T+3*u,events=[event(side)],includeQuote=true){const d=side===1?raw:raw.map(([t,o,h,l,c,v])=>[t,200-o,200-l,200-h,200-c,v]);const data=new Map([[S,{rows:d.filter(x=>x[0]<end),f:{},fm:{},fundingRows:[]}]]),snapshots=new Map([[S,{sym:S,cfg:{notional:100,baseMs:u},events,ledger:[],pendings:[]}]]);return C.execute(data,snapshots,{...base,end,observedGrid:{captureAt:end,executionMs:u,lanes:{}},inactiveWindows:[window],recoveryQuotes:includeQuote?[{at:quoteAt,prices:{[S]:{bid:price,ask:price}}}]:[]});}
test('closed missed candles never cause fake fills/exits; exact recovered bid/ask safely exits immediately and remains immutable on next replay',()=>{
 for(const side of [1,-1]){
  const next=side===1?95:105;
  const no=execute(side,next,T+3*u,[event(side)],false);
  assert.equal(no.portfolio.closed.length,0);assert.equal(no.portfolio.open.length,1);
  const r=execute(side,next);assert.equal(r.portfolio.closed.length,1);assert.equal(r.portfolio.open.length,0);
  const p=r.portfolio.closed[0];assert.equal(p.exit,quoteAt);assert.equal(p.exitPrice,next);assert.equal(p.reason,'GAP_STOP');
  const replay=execute(side,next,T+5*u);assert.deepEqual(replay.portfolio.closed[0],p);
  const target=execute(side,side===1?105:95);assert.equal(target.portfolio.closed[0].reason,'GAP_TARGET');
  const inside=execute(side,100);assert.equal(inside.portfolio.closed.length,0);assert.equal(inside.portfolio.open.length,1);
  const expired=execute(side,100,T+5*u,[{...event(side),signal:T+u,executableFrom:T+2*u}]);assert.equal(expired.cardResult.entries.length,0);
 }
});
test('legacy shared allocator accepts only verified quote exits, including current incomplete execution candle',()=>{
 const cfg={...base,cardPolicy:null,end:T+3*u,inactiveWindows:[window],recoveryQuotes:[{at:quoteAt,prices:{[S]:{bid:95,ask:95}}}]},d=new Map([[S,{rows:raw.slice(0,3),f:{},fm:{}}]]);
 const p={...event(),sym:S,entryTime:T+u,entry:100,initialStop:98,stop:98,exit:quoteAt,exitPrice:95,recoveryAt:quoteAt,recoveryPrice:95,reason:'GAP_STOP',qty:1};
 const r=P.allocate(d,[p],cfg);assert.equal(r.closed.length,1);assert.equal(r.closed[0].exit,quoteAt);assert.equal(r.closed[0].exitPrice,95);
 const falsePrice=P.allocate(d,[{...p,exitPrice:94}],cfg);assert.equal(falsePrice.closed.length,0);assert.equal(falsePrice.skip,1);
});
test('funding at reconnect boundary is included exactly once; closed quote record remains identical after next candle',()=>{
 const p=event(),q={at:quoteAt,prices:{[S]:{bid:95,ask:95}}},funding=[{fundingTime:T+3*u,fundingRate:.01,markPrice:100}];
 function calc(end){const data=new Map([[S,{rows:raw.filter(b=>b[0]<end),f:{[T+3*u]:.01},fm:{[T+3*u]:1},fundingRows:funding}]]),snapshots=new Map([[S,{sym:S,cfg:{notional:100,baseMs:u},events:[p],ledger:[],pendings:[]}]]);return C.execute(data,snapshots,{...base,end,observedGrid:{captureAt:end,executionMs:u,lanes:{}},inactiveWindows:[window],recoveryQuotes:[q]});}
 const first=calc(T+3*u),later=calc(T+5*u);
 assert.ok(first.portfolio.closed[0].fund<0);assert.deepEqual(later.portfolio.closed[0],first.portfolio.closed[0]);
});

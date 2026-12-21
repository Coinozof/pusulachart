import test from 'node:test';
import assert from 'node:assert/strict';
import api from '../binance-depth-heatmap.js';
const t=Date.now(), symbol='BTCUSDT';
const snapshot={lastUpdateId:10,bids:Array.from({length:1000},(_,i)=>[1000-i,1]),asks:Array.from({length:1000},(_,i)=>[1001+i,1])};
const event=(o={})=>api.read({e:'depthUpdate',s:symbol,T:t,U:9,u:11,pu:8,b:[],a:[],...o},symbol,t);
test('USD-M stream parses exact symbol and discards stale or invalid deltas',()=>{
 assert.equal(api.pair({src:'bnf',quote:'USDT',id:symbol}),symbol);
 assert.equal(api.pair({src:'bn',quote:'USDT',id:symbol}),'');
 assert.equal(api.pair({src:'bnf',s:symbol+'.P',id:symbol}),symbol);
 assert.equal(api.pair({src:'bnf',s:symbol+'.P',id:symbol,quote:'USDC'}),'');
 assert.equal(api.pair({src:'bnf',s:symbol,id:symbol}),'');
 assert.match(api.socketUrl(symbol),/public\/ws\/btcusdt@depth@500ms$/);
 assert.equal(event({s:'ETHUSDT'}),null);
 assert.equal(event({T:t-13000}),null);
 assert.equal(event({b:[[1000,-1]]}),null);
 assert.equal(event({st:2}),null);
});
test('Snapshot and sequenced deltas give up to 1000 actual levels per side; a gap is detected',()=>{
 const book=api.fromSnapshot(snapshot);
 assert.equal(api.apply(book,event({U:12,u:13,pu:11})),'gap');
 assert.equal(api.apply(book,event({b:[[1000,0],[999,3]]})),'ok');
 const q=api.quote(book,event());
 assert.equal(q.bids.length,999);
 assert.equal(q.asks.length,1000);
 assert.deepEqual(q.bids[0],[999,2997]);
 assert.deepEqual(q.asks[0],[1001,1001]);
 assert.equal(api.apply(book,event()),'old');
 assert.equal(api.apply(book,event({U:15,u:15,pu:14})),'gap');
 assert.equal(book.id,11);
});
test('History rolls after 30 minutes and gaps are never painted as observations',()=>{
 const history=[], start=Math.floor(t/5000)*5000-20000;
 assert.ok(api.append(history,{t:start,u:1,bids:[[100,1000]],asks:[[110,1100]]},t));
 assert.ok(api.append(history,{t:start+10000,u:2,bids:[[90,900]],asks:[[110,1100]]},t));
 const cells=api.cells(history,{x:ts=>(ts-start)/100,y:p=>p,width:250,height:200,now:t});
 assert.equal(cells.length,4);
 assert.ok(cells.every(c=>c.x<1||c.x>=100));
 assert.ok(cells.every(c=>c.w===50));
 assert.ok(cells.some(c=>c.side==='bid'&&c.x===0&&c.y===99));
 assert.ok(cells.some(c=>c.side==='bid'&&c.x===100&&c.y===90));
 api.prune(history,start+api.span);
 assert.equal(history.length,1);
});
test('The depth control changes both sides instead of applying a combined budget',()=>{
 const history=[{t:t-5000,slot:t-5000,bids:Array.from({length:1000},(_,i)=>[4000-i*3,1]),asks:Array.from({length:1000},(_,i)=>[4001+i*3,2])}];
 const env={x:ms=>(ms-t+1000)/100,y:p=>p,width:80,height:7200,now:t};
 for(const depth of [10,20,50,100,200,500,1000]){
   const out=api.cells(history,{...env,depth});
   assert.equal(out.filter(x=>x.side==='bid').length,depth);
   assert.equal(out.filter(x=>x.side==='ask').length,depth);
 }
});

test('The heatmap is attached to the price scale, with liquidation levels beside it',()=>{
 const desktop=api.stripLayout(1200), phone=api.stripLayout(340);
 assert.deepEqual(desktop,{left:1106,right:1200,width:94,liquidationRight:1101});
 assert.deepEqual(phone,{left:289,right:340,width:51,liquidationRight:284});
 assert.equal(api.stripLayout(100),null);
 for(const layout of [desktop,phone]){
   assert.equal(layout.left+layout.width,layout.right);
   assert.equal(api.stripTimeX(t-api.span,t,layout.width),0);
   assert.equal(api.stripTimeX(t-api.span/2,t,layout.width),layout.width/2);
   assert.equal(api.stripTimeX(t,t,layout.width),layout.width);
 }
});

test('The first fresh sample draws readable right-edge bars, even when bid and ask share one pixel row',()=>{
 const snapshot={t,slot:Math.floor(t/api.step)*api.step,bids:[[100,4000]],asks:[[101,1000]]};
 const env={y:()=>100,height:400,width:28,now:t};
 const profile=api.liveProfile(snapshot,env);
 assert.deepEqual(profile.map(r=>[r.side,r.y,r.w,r.h]),[['bid',99,28,3],['ask',96,21,3]]);
 assert.ok(profile.every(r=>r.alpha>=.65));
 assert.deepEqual(api.liveProfile(snapshot,{...env,now:t+api.staleMs+1}),[]);
 assert.deepEqual(api.liveProfile(null,env),[]);
 assert.equal(api.liveProfile({...snapshot,asks:[]},env)[0].h,5);
});

 test('wide defaults to up to 1000 real levels per side and marks their exact price coverage',()=>{
  const book=api.fromSnapshot(snapshot);
  assert.equal(api.apply(book,event({b:[[0.5,1000]],a:[[3000,1000]]})),'ok');
  const q=api.quote(book,event());
  assert.deepEqual(api.coverage(q),{lo:1,hi:2000,bids:1000,asks:1000});
  assert.deepEqual(api.coverage(q,50),{lo:951,hi:1050,bids:50,asks:50});
  assert.equal(api.selectedDepth('500'),500);
  assert.equal(api.selectedDepth('other'),1000);
 });

test('1000 USDT buckets use one shared scale, split exact boundaries and never fabricate remote rows',()=>{
 const s={t,bids:[[45000,100],[44500,300],[44000,200],[43700,50]],asks:[[45002,100],[45500,100],[46001,200],[46900,40]]};
 const d=api.bands(s,45001,1000,1000);
 assert.equal(d.anchor,45001);
 assert.deepEqual(d.groups.map(x=>[x.side,x.lo,x.hi,x.amount,x.partial]),[
  ['bid',44001,45001,400,false],['bid',43001,44001,250,true],
  ['ask',45001,46001,200,false],['ask',46001,47001,240,true]]);
 assert.equal(d.groups[1].coveredLo,43700);
 assert.equal(d.groups[3].coveredHi,46900);
 assert.equal(api.bands(s,55000).anchor,45001);
 const env={price:45001,y:p=>(48000-p)/10,height:1000,width:40,now:t,band:1000};
 assert.deepEqual(api.bandProfile(s,env).map(x=>x.w),[40,25,20,24]);
 assert.deepEqual(api.bandProfile(s,{...env,now:t+api.staleMs+1}),[]);
});

 test('250 USDT ranges continue away from price; timeframes stop above one hour',()=>{
  const t=Date.now();const s={t,bids:[[45000,2],[44751,4],[44500,1]],asks:[[45002,8],[45251,4],[45999,2]]};
  assert.deepEqual(api.bands(s,45001).groups.map(b=>[b.side,b.lo,b.hi,b.amount]),[['bid',44751,45001,2],['bid',44501,44751,4],['bid',44251,44501,1],['ask',45001,45251,8],['ask',45251,45501,4],['ask',45751,46001,2]]);
  assert([5,10,15,30,60].every(n=>api.supportsTimeframe(n*60000)));
  assert(!api.supportsTimeframe(61*60000));assert(!api.supportsTimeframe(86400000));
  assert.equal(api.amountLabel(40770000),'41M');assert.equal(api.amountLabel(40400000),'40M');
  assert.equal(api.amountLabel(40500000),'41M');assert.equal(api.amountLabel(750000),'750B');
  assert.equal(api.amountLabel(1.4e9),'1Mr');assert.equal(api.amountLabel(5),'5');
 });

test('valid distant updates contribute only to the observed partial bands; cancels and disconnects remove them',()=>{
 const book=api.fromSnapshot(snapshot);
 assert.equal(api.apply(book,event({a:[[5500,2]],b:[[.5,8]]})),'ok');
 const q=api.quote(book,event());
 assert.equal(q.asks.at(-1)[0],2000);
 const all=api.bands({...q,...api.farLevels(book)},1000.5);
 const far=all.groups.find(g=>g.side==='ask'&&g.lo>5000);
 assert.equal(far.amount,11000);assert(far.observed&&far.partial);
 assert.equal(far.coveredLo,5500);assert.equal(far.coveredHi,5500);
 assert(!all.groups.some(g=>g.lo>3000&&g.hi<5000));
 assert.equal(api.apply(book,event({U:12,u:12,pu:11,a:[[5500,0]]})),'ok');
 assert.equal(api.farLevels(book).farAsks.length,0);
 assert.equal(api.apply(book,event({U:14,u:14,pu:13,a:[[5500,3]]})),'gap');
 assert.equal(api.farLevels(book).farAsks.length,0);
 assert.equal(api.farLevels(api.fromSnapshot(snapshot)).farBids.length,0);
});

 test('all band options regroup the same distant and nearby amounts without losing depth',()=>{
  const s={t,bids:[[45000,3],[44901,4]],asks:[[45002,5],[45500,6]],farBids:[[40000,70]],farAsks:[[55000,80]]};
  for(const n of api.bandChoices){
   const groups=api.bands(s,45001,1000,api.selectedBand(String(n))).groups;
   assert(groups.every(g=>g.hi-g.lo===n));
   assert(groups.some(g=>g.side==='ask'&&g.observed&&g.partial&&g.amount===80));
   assert(groups.some(g=>g.side==='bid'&&g.observed&&g.partial&&g.amount===70));
   assert.equal(groups.reduce((sum,g)=>sum+g.amount,0),168);
  }
  assert.deepEqual(api.bandChoices,Array.from({length:20},(_,i)=>(i+1)*50));
  assert.equal(api.selectedBand(),250);assert.equal(api.selectedBand('2'),250);
 });
test('live labels rank each side independently, emphasize three, and lighten smaller values',()=>{
 const rows=[2,100,10,40,50,1].flatMap((n,i)=>[
   {side:'ask',amount:n*1000000,lo:2000+i},{side:'bid',amount:n,lo:1000-i}
 ]);
 const rank=api.bandLabelStyles(rows);
 for(const offset of [0,1]){
   const ordered=rows.map((r,i)=>[r,i]).filter((_,i)=>i%2===offset).sort((a,b)=>b[0].amount-a[0].amount);
   const styles=ordered.map(([,i])=>rank[i]);
   assert.deepEqual(styles.map(x=>x.top),[true,true,true,false,false,false]);
   assert.equal(styles[0].color,offset?'#179849':'#da2d37');
   const red=x=>parseInt(x.color.slice(1,3),16);
   assert.ok(red(styles[3])<red(styles[4])&&red(styles[4])<red(styles[5]));
 }
});

test('paint keeps ranked text visible at 0% and lets bars cross the strip without scaling opacity',async()=>{
 const fs=await import('node:fs/promises');
 const vm=await import('node:vm');
 const html=await fs.readFile(new URL('../index.html',import.meta.url),'utf8');
 const paint=html.slice(html.indexOf('function paintDepthHeatmap('),html.indexOf('function depthBandTooltip('));
 const row={side:'ask',amount:4000000,y:20,h:4,w:75,partial:false};
 const cfg={view:'bands',bidColor:'#3898ff',askColor:'#a859f6',bandWidth:250,opacity:85};
 const lib={...api,cells:()=>[],bandProfile:()=>[row],coverage:()=>({lo:100,hi:100})};
 const env=vm.createContext({window:{PusulaBinanceDepthHeatmap:lib},modCfg:()=>({depthHeatmap:cfg})});
 vm.runInContext(paint,env);
 for(const opacity of [undefined,0,35,100]){
   cfg.barOpacity=opacity;
   const fills=[],labels=[];
   const noop=()=>{};
   const ctx={save:noop,restore:noop,translate:noop,beginPath:noop,rect:noop,clip:noop,strokeText:noop,
      measureText:()=>({width:16}),
      fillRect(x,y,w,h){if(this.fillStyle==='#da2d37')fills.push({x,y,w,h,alpha:this.globalAlpha,color:this.fillStyle});},
      fillText(s){labels.push([s,this.fillStyle,this.globalAlpha]);}};
   env.paintDepthHeatmap(ctx,{history:[{}],liveSample:{},book:{bridged:true},socket:{readyState:1}},
      {strip:{width:78,left:320,right:398},mainH:120,y:()=>-1,price:500});
   assert.deepEqual(labels,[['4M','#da2d37',1]]);
   if(opacity===0)assert.equal(fills.length,0);
   else{
     assert.equal(fills.length,1);
     assert.ok(fills[0].x<0&&fills[0].x>=-320);
     assert.equal(fills[0].alpha,(opacity??20)/100);
     assert.equal(fills[0].w,188); // half of the former 375px lane
     assert.equal(fills[0].color,labels[0][1]);
   }
 }
});

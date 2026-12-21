(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PusulaBinanceDepthHeatmap=api;
})(globalThis,function(){
 'use strict';
 const span=30*60000, step=5000, staleMs=12000, maxDepth=1000;
 const bandSize=250, maxTimeframeMs=3600000, maxObserved=24000;
 const bandChoices=Array.from({length:20},(_,i)=>(i+1)*50);
 const selectedBand=value=>bandChoices.includes(Number(value))?Number(value):bandSize;
 const supportsTimeframe=ms=>Number.isFinite(ms)&&ms>0&&ms<=maxTimeframeMs;
 const sizeUnits=[[1e12,'T'],[1e9,'Mr'],[1e6,'M'],[1e3,'B']];
 function amountLabel(value){
   if(!Number.isFinite(value)||value<0)return '—';
   const tier=sizeUnits.find(([n])=>value>=n*.9995);
   return tier?Math.round(value/tier[0])+tier[1]:(value>0&&value<.5?'<1':String(Math.round(value)));
 }
 // Rank the labels separately so a large bid never washes out the ask side.
 function bandLabelStyles(rows){
   const result=new Array(rows.length);
   for(const [side,pale,strong] of [['ask',[255,172,172],[218,45,55]],['bid',[167,243,187],[23,152,73]]]){
     const ranked=rows.map((row,index)=>({row,index})).filter(({row})=>row.side===side&&Number.isFinite(row.amount)&&row.amount>0)
       .sort((a,b)=>b.row.amount-a.row.amount||a.row.lo-b.row.lo||a.index-b.index);
     const low=ranked.at(-1)?.row.amount||1, ceiling=ranked[3]?.row.amount||low;
     const span=Math.log(ceiling)-Math.log(low);
     ranked.forEach(({row,index},rank)=>{
       const top=rank<3;
       const t=top?1:span>0?.7*(Math.log(row.amount)-Math.log(low))/span:0;
       const rgb=pale.map((base,i)=>Math.round(base+(strong[i]-base)*t));
       result[index]={top,color:'#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join('')};
     });
   }
   return result;
 }
 const depthChoices=[10,20,50,100,200,500,maxDepth];
 const selectedDepth=value=>depthChoices.includes(Number(value))?Number(value):maxDepth;
 function pair(symbol){
   const id=symbol?.id;
   if(symbol?.src!=='bnf'||typeof id!=='string'||!/^[A-Z0-9]{2,32}USDT$/.test(id))return '';
   // An explicit perpetual link resolves before the exchange catalogue supplies quote.
   return symbol.quote==='USDT'||(symbol.quote==null&&symbol.s===id+'.P')?id:'';
 }
 function socketUrl(symbol){
   return 'wss://fstream.binance.com/public/ws/'+symbol.toLowerCase()+'@depth@500ms';
 }
 function levels(rows){
   if(!Array.isArray(rows)||rows.length>3000)return null;
   const result=[];
   for(const row of rows){
     if(!Array.isArray(row)||row.length<2||!['number','string'].includes(typeof row[0])||
        !['number','string'].includes(typeof row[1]))return null;
     const p=Number(row[0]),q=Number(row[1]);
     if(!Number.isFinite(p*q)||p<=0||q<0)return null;
     result.push([p,q]);
   }
   return result;
 }
 function read(message,symbol,now=Date.now()){
   const e=message?.data??message;
   if(!symbol||e?.e!=='depthUpdate'||e.s!==symbol||e.st===2||
     ![e.U,e.u,e.pu].every(Number.isSafeInteger)||e.U>e.u)return null;
   const t=Number(e.T??e.E), bids=levels(e.b), asks=levels(e.a);
   if(!bids||!asks||!Number.isSafeInteger(t)||Math.abs(now-t)>staleMs)return null;
   return {t,U:e.U,u:e.u,pu:e.pu,bids,asks};
 }
 function fromSnapshot(s){
   const bids=levels(s?.bids),asks=levels(s?.asks);
   if(!Number.isSafeInteger(s?.lastUpdateId)||!bids?.length||!asks?.length)return null;
   return {id:s.lastUpdateId,bridged:false,farBids:new Map(),farAsks:new Map(),bids:new Map(bids.filter(x=>x[1]>0)),asks:new Map(asks.filter(x=>x[1]>0)),
     bidFloor:bids.length<maxDepth?0:bids.reduce((n,[p])=>Math.min(n,p),Infinity),askCeil:asks.length<maxDepth?Infinity:asks.reduce((n,[p])=>Math.max(n,p),0)};
 }
 function apply(book,e){
   if(e.u<book.id||(book.bridged&&e.u===book.id))return 'old';
   if(book.bridged?e.pu!==book.id:!(e.U<=book.id||e.pu===book.id))return 'gap';
   for(const [rows,map,far,bid] of [[e.bids,book.bids,book.farBids,true],[e.asks,book.asks,book.farAsks,false]]){
     for(const [p,q] of rows){
       const isFar=bid?p<book.bidFloor:p>book.askCeil;
       const target=isFar?far:map;
       if(q===0)target.delete(p);
       else if(!isFar||target.has(p)||target.size<maxObserved)target.set(p,q);
     }
   }
   book.id=e.u;book.bridged=true;
   return book.bids.size+book.asks.size>6000?'gap':'ok';
 }
 function quote(book,e){
   if(!book?.bridged)return null;
   const top=(map,sign,fence)=>[...map].filter(([p])=>sign*(p-fence)>=0)
     .sort((a,b)=>sign*(b[0]-a[0])).slice(0,maxDepth).map(([p,q])=>[p,p*q]);
   const bids=top(book.bids,1,book.bidFloor),asks=top(book.asks,-1,book.askCeil);
   if(!bids.length||!asks.length||(book.bidFloor>0&&bids.length<500)||(book.askCeil<Infinity&&asks.length<500)||bids[0][0]>=asks[0][0])return null;
   return {t:e.t,u:e.u,bids,asks};
 }
 function farLevels(book){
   const values=map=>[...map].map(([p,q])=>[p,p*q]);
   return {farBids:values(book.farBids),farAsks:values(book.farAsks)};
 }
 function append(history,snapshot,now=Date.now()){
   prune(history,now);
   const prev=history.at(-1);
   if(!snapshot||snapshot.t<=now-span||snapshot.t>now+staleMs||
     (prev&&(snapshot.u<=prev.u||snapshot.t<prev.t)))return false;
   const point={...snapshot,slot:Math.floor(snapshot.t/step)*step};
   if(prev?.slot===point.slot)history[history.length-1]=point;
   else history.push(point);
   return true;
 }
 function prune(history,now=Date.now()){
   const cut=now-span;
   let i=0;
   while(i<history.length&&history[i].t<=cut)i++;
   if(i)history.splice(0,i);
 }
 // Strip has its own rolling clock; candle zoom, scroll and timeframe leave it anchored.
 function stripLayout(plotWidth){
   const right=Number(plotWidth);
   if(!Number.isFinite(right)||right<120)return null;
   const width=Math.round(Math.floor(Math.min(144,Math.max(48,Math.round(right*.23)),Math.floor(right*.32))/2)*1.3);
   const left=right-width;
   return {left,right,width,liquidationRight:left-5};
 }
 function stripTimeX(time,now,width){
   return (time-(now-span))*width/span;
 }
 function cells(history,{x,y,width,height,depth=maxDepth,now=Date.now(),row=3}){
   const out=new Map(), sizes=[];
   const unit=2, start=now-span;
   for(const s of history){
     if(s.t<=start||s.t>now+staleMs)continue;
     const right=Math.min(width,x(Math.min(now,s.slot+step))), left=Math.max(0,x(Math.max(start,s.slot)));
     if(!Number.isFinite(left+right)||left>=width||right<=0||right<left)continue;
     const lanes=[new Map(),new Map()];
     for(const [i,levels] of [s.bids,s.asks].entries()){
       for(let level=0;level<Math.min(depth,levels.length);level++){
         const [price,notional]=levels[level];
         const py=y(price);
         if(!Number.isFinite(py)||py<0||py>=height)continue;
         const slot=Math.floor(py/row)*row;
         lanes[i].set(slot,(lanes[i].get(slot)||0)+notional);
       }
       for(const [py,amount] of lanes[i]){
         const px=Math.floor(left/unit)*unit, key=i+':'+px+':'+py;
         const w=Math.max(1,right-left);
         const prev=out.get(key);
         if(!prev||prev.amount<amount)out.set(key,{side:i?'ask':'bid',x:left,y:py,w,h:row,amount});
       }
     }
   }
   for(const c of out.values())sizes.push(c.amount);
   sizes.sort((a,b)=>a-b);
   const ref=sizes[Math.floor((sizes.length-1)*.95)]||1;
   return [...out.values()].map(c=>({...c,alpha:.64*Math.sqrt(Math.min(1,c.amount/ref))}));
 }
 // The current snapshot is a price profile, not an expansion of historical time.
 function liveProfile(sample,{y,height,width,depth=maxDepth,now=Date.now()}){
   if(!sample||Math.abs(now-sample.t)>staleMs||!(width>=8))return [];
   const rows=cells([sample],{x:()=>1,y,width:2,height,depth,now,row:6});
   const peak=rows.reduce((v,r)=>Math.max(v,r.amount),0);
   if(!peak)return [];
   const mask=new Map();
   for(const r of rows)mask.set(r.y,(mask.get(r.y)||0)|(r.side==='bid'?1:2));
   return rows.map(r=>{
     const intensity=Math.sqrt(r.amount/peak);
     const collision=mask.get(r.y)===3;
     const minBar=Math.min(14,width);
     return {...r,y:r.y+(collision&&r.side==='bid'?3:0),h:collision?3:5,
       w:Math.round(minBar+(width-minBar)*intensity),alpha:.65+.35*intensity};
   });
 }
 function coverage(sample,depth){
   if(!sample?.bids?.length||!sample?.asks?.length)return null;
   const n=selectedDepth(depth),bids=Math.min(n,sample.bids.length),asks=Math.min(n,sample.asks.length);
   return {lo:sample.bids[bids-1][0],hi:sample.asks[asks-1][0],bids,asks};
 }
 // Price buckets are anchored to the latest traded price when that price is
 // inside the synchronized book spread, otherwise to the book midpoint.
 function bands(sample,price,depth=maxDepth,band=bandSize){
   const cap=coverage(sample,depth);
   const bid=sample?.bids?.[0]?.[0],ask=sample?.asks?.[0]?.[0];
   if(!cap||!(ask>bid)||!(band>0))return null;
   const anchor=Number.isFinite(price)&&price>=bid&&price<=ask?price:(bid+ask)/2;
   const groups=[];
   for(const [side,rows,outer,toward,count,limit] of [['bid',sample.bids,sample.farBids,-1,cap.bids,cap.lo],['ask',sample.asks,sample.farAsks,1,cap.asks,cap.hi]]){
     const totals=new Map();
     const add=([level,value],observed)=>{
       const distance=toward*(level-anchor);
       if(distance<0||!(value>0))return;
       const k=Math.floor(distance/band);
       const r=totals.get(k)||{amount:0,seenLo:Infinity,seenHi:0,observed:false};
       r.amount+=value;r.seenLo=Math.min(r.seenLo,level);r.seenHi=Math.max(r.seenHi,level);
       r.observed||=observed;
       totals.set(k,r);
     };
     for(let i=0;i<count;i++)add(rows[i],false);
     for(const row of outer||[])if(toward*(row[0]-limit)>0)add(row,true);
     for(const [k,r] of [...totals].sort((a,b)=>a[0]-b[0])){
       const edge=anchor+toward*k*band,far=anchor+toward*(k+1)*band;
       const covered=toward===1?Math.min(far,limit):Math.max(far,limit);
       const inRange=toward*(covered-edge)>=0;
       groups.push({side,lo:Math.min(edge,far),hi:Math.max(edge,far),coveredLo:inRange?Math.min(edge,covered,r.seenLo):r.seenLo,
         coveredHi:inRange?Math.max(edge,covered,r.seenHi):r.seenHi,partial:covered!==far||r.observed,observed:r.observed,amount:r.amount});
     }
   }
   return {anchor,groups,coverage:cap};
 }
 function bandProfile(sample,{price,y,height,width,depth=maxDepth,band=bandSize,now=Date.now()}){
   if(!sample||Math.abs(now-sample.t)>staleMs||width<8)return [];
   const data=bands(sample,price,depth,band);
   if(!data)return [];
   const peak=data.groups.reduce((v,b)=>Math.max(v,b.amount),0);
   return data.groups.flatMap(b=>{
     const a=y(b.coveredLo),c=y(b.coveredHi);
     const top=Math.max(0,Math.min(a,c)),bottom=Math.min(height,Math.max(a,c));
     if(!Number.isFinite(top+bottom)||bottom<top||top>=height)return [];
     const h=Math.min(8,Math.max(2,bottom-top));
     return [{...b,y:Math.min(height-h,Math.max(0,(top+bottom-h)/2)),h,w:Math.max(1,Math.round(width*(b.amount/peak))),alpha:b.partial?.65:.96}];
   });
 }
 return {bandSize,bandLabelStyles,bandChoices,selectedBand,supportsTimeframe,amountLabel,depthChoices,maxDepth,selectedDepth,coverage,bands,bandProfile,farLevels,pair,socketUrl,read,fromSnapshot,apply,quote,append,prune,cells,stripLayout,stripTimeX,liveProfile,span,step,staleMs};
});

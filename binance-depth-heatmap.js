(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PusulaBinanceDepthHeatmap=api;
})(globalThis,function(){
 'use strict';
 const span=30*60000, step=5000, staleMs=12000, maxDepth=1000;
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
   return {id:s.lastUpdateId,bridged:false,bids:new Map(bids.filter(x=>x[1]>0)),asks:new Map(asks.filter(x=>x[1]>0)),
     bidFloor:bids.length<maxDepth?0:bids.reduce((n,[p])=>Math.min(n,p),Infinity),askCeil:asks.length<maxDepth?Infinity:asks.reduce((n,[p])=>Math.max(n,p),0)};
 }
 function apply(book,e){
   if(e.u<book.id||(book.bridged&&e.u===book.id))return 'old';
   if(book.bridged?e.pu!==book.id:!(e.U<=book.id||e.pu===book.id))return 'gap';
   for(const [rows,map] of [[e.bids,book.bids],[e.asks,book.asks]]){
     for(const [p,q] of rows){
       if(map===book.bids?p<book.bidFloor:p>book.askCeil)continue;
       if(q>0)map.set(p,q);else map.delete(p);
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
   const width=Math.floor(Math.min(144,Math.max(48,Math.round(right*.23)),Math.floor(right*.32))/2);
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
 return {depthChoices,maxDepth,selectedDepth,coverage,pair,socketUrl,read,fromSnapshot,apply,quote,append,prune,cells,stripLayout,stripTimeX,liveProfile,span,step,staleMs};
});

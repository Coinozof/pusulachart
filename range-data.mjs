import {frameMs,boundary,HOUR} from './range-session.mjs?v=1';
import {historicalFunding} from './rev-czf-funding.mjs?v=1';
const STEP=2*HOUR;
export async function candles(host,symbol,begin,end,signal,progress=()=>{},frame='2h'){
 const bars=[],unit=frameMs(frame);if(!unit||begin%unit||end%unit||end<begin)throw Error('Mum aralığı geçersiz.');
 for(let cursor=begin;cursor<end;){
  signal?.throwIfAborted();
  const limit=Math.min(1000,(end-cursor)/unit),rows=await host.request('/klines',{symbol,interval:frame,startTime:cursor,endTime:cursor+limit*unit-1,limit},signal);
  signal?.throwIfAborted();
  if(!Array.isArray(rows)||rows.length!==limit)throw Error(symbol+' · Eksik '+frame+' mum; işlem yapılmadı.');
  for(const r of rows){
   const [t,o,h,l,c,v]=r.slice(0,6).map(Number);
   if(t!==cursor||+r[6]!==t+unit-1||!(l>0&&l<=Math.min(o,c)&&h>=Math.max(o,c)&&v>=0&&[o,h,l,c,v].every(Number.isFinite)))throw Error(symbol+' · Mum sırası/fiyat doğrulanamadı.');
   bars.push({t,o,h,l,c,v});cursor+=unit;
  }
  progress((cursor-begin)/(end-begin));
 }
 return bars;
}
export function aggregate(rows,frame,until=Infinity){
 const step=frameMs(frame),n=step/STEP,out=[];
 for(let i=0;i<rows.length;){
   const t=rows[i].t;
   if(t%step){i++;continue;}
   if(i+n>rows.length||t+step>until)break;
   const a=rows.slice(i,i+n);
   if(!a.every((b,j)=>b.t===t+j*STEP))throw Error('Üst zaman mumu eksik.');
   if(a.some(b=>!Number.isFinite(b.v)))throw Error('Hacim doğrulanamadı.');
   const traded=a.filter(b=>b.v>0),g=traded.length?traded:a;
   out.push({t,o:g[0].o,h:Math.max(...g.map(b=>b.h)),l:Math.min(...g.map(b=>b.l)),c:g.at(-1).c,v:g.reduce((s,b)=>s+b.v,0)});
   i+=n;
 }
 return out;
}
export function fundingCoverage(symbol,rows,from,until){
 let prev=from;
 for(const r of rows.filter(x=>+x.fundingTime>from&&+x.fundingTime<=until)){
  if(+r.fundingTime-prev>8*HOUR+120000)throw Error(symbol+' · Fonlama boşluğu; açık işlem korunuyor.');
  prev=+r.fundingTime;
 }
 if(until-prev>8*HOUR+120000)throw Error(symbol+' · Fonlama kapsamı doğrulanamadı.');
}
export async function historical({host,symbol,from,until,frames,signal,progress}){
 const native=frames.length===1?frames[0]:'2h';
 const end=boundary(native,until),start=boundary(frames.length===1?native:'12h',from)-72*24*HOUR;
 const rows=await candles(host,symbol,start,end,signal,q=>progress(.45*q,'Kapanmış mumlar doğrulanıyor'),native);
 const funding=await historicalFunding(host.request.bind(host),symbol,from,until,signal,(q,phase)=>progress(.45+.25*q,phase||'Fonlama kayıtları doğrulanıyor'));
 fundingCoverage(symbol,funding.rows,from,until);
 return {barsByFrame:Object.fromEntries(frames.map(tf=>[tf,tf===native?rows:aggregate(rows,tf)])),funding:funding.rows,proxyCount:funding.proxyCount};
}
export async function forward({host,lane,end,cache,signal,rawSignals}){
 const frame=lane.profile.frame,unit=frameMs(frame);
 let rows=cache.get(lane.id)||[];
 const last=rows.at(-1)?.t;
 if(last!=null&&(last+unit>end||rows[0].t!==lane.anchor))rows=[];
 const start=rows.length?rows.at(-1).t+unit:lane.anchor;
 if(end-start>unit*30000)throw Error(lane.symbol+' · Çok uzun veri boşluğu.');
 const bar=rows.concat(await candles(host,lane.symbol,start,end,signal,()=>{},frame));cache.set(lane.id,bar);
 if(bar.length<144||bar.at(-1)?.t+frameMs(frame)!==end)throw Error('Kapanmış strateji mumu eksik.');
 const raw=rawSignals(bar,lane.profile.period,lane.profile.multiplier);
 let side=raw.at(-1)||0,exitOnly=false;
 if(lane.position&&end-lane.edge>frameMs(frame)&&raw.slice(-Math.ceil((end-lane.edge)/frameMs(frame))).includes(-lane.position.side)){
   side=-lane.position.side;exitOnly=true;
 }
 return {at:end,side,exitOnly};
}

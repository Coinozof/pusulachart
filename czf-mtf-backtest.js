(function(root,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaCzfMtf=api})(globalThis,function(){
'use strict';
const H=3600000,WARM=101*8*H;
function normalize(raw){return raw.map(r=>Array.isArray(r)?{t:+r[0],o:+r[1],h:+r[2],l:+r[3],c:+r[4],v:+r[5]}:r);}
function validate(bars,from,to){
 if(bars.length!==(to-from)/H)throw Error('Eksik saatlik Binance verisi; test çalıştırılmadı.');
 for(let i=0;i<bars.length;i++){const {t,o,h,l,c,v}=bars[i];
 if(t!==from+i*H||![o,h,l,c,v].every(Number.isFinite)||!(0<l&&l<=Math.min(o,c)&&Math.max(o,c)<=h&&v>=0))throw Error('Saatlik veri eksik, yinelenmiş veya geçersiz.');}
}
function aggregate(bars,n){
 const out=[];let b=null;
 for(const r of bars){const start=Math.floor(r.t/(n*H))*n*H;
 if(!b||b.start!==start){if(b?.count===n)out.push(b);b={...r,start,t:start+n*H,count:1};}
 else{b.h=Math.max(b.h,r.h);b.l=Math.min(b.l,r.l);b.c=r.c;b.v+=r.v;b.count++}}
 if(b?.count===n)out.push(b);return out;
}
function avwap(bars,i,n,k,w,p){
 if(i<n-1)return null;
 let a=i;
 for(let j=i-1;j>i-n;j--)if(k==='h'?bars[j][k]>bars[a][k]:bars[j][k]<bars[a][k])a=j;
 const vol=w[i+1]-w[a+1];return i>a&&vol>0?(p[i+1]-p[a+1])/vol:null;
}
function frames(bars,n){
 const bb=aggregate(bars,n),w=[0],ph=[0],pl=[0];
 for(const b of bb){w.push(w.at(-1)+b.v);ph.push(ph.at(-1)+b.v*b.h);pl.push(pl.at(-1)+b.v*b.l);}
 let lowRef=null,highRef=null;
 return bb.map((b,i)=>{
 const lows=[17,50,100].map(l=>avwap(bb,i,l,'l',w,pl)), highs=[17,50,100].map(l=>avwap(bb,i,l,'h',w,ph));
 const low=lows.map((p,j)=>p!==null&&p<b.h&&(j===0||lows[j-1]===null||lows[j-1]>p));
 const high=highs.map((p,j)=>p!==null&&p>b.l&&(j===0||highs[j-1]===null||highs[j-1]<p));
 lowRef=lows[0]??lowRef;highRef=highs[0]??highRef;
 const prev=bb.slice(Math.max(0,i-20),i);const mean=prev.reduce((s,v)=>s+v.v,0)/prev.length;
 return {t:b.t,c:b.c,low,high,lowRef,highRef,volumeRatio:mean>0?b.v/mean:null};
 });
}
function direction(a,b){if(!a||!b)return 0;return b.low[2]&&!b.high[2]&&a.low[0]&&a.low[1]?1:b.high[2]&&!b.low[2]&&a.high[0]&&a.high[1]?-1:0}
function testFrames(bars,four,eight,{from,to,fee=.001,size=100}){
 let i=0,j=0,a=null,b=null,previous=0,pos=null,net=0,peak=0,dd=0,mark=0;const trades=[];
 const pnl=(p,px)=>size*(p.side*(px/p.price-1)-fee*(1+px/p.price));
 for(const r of bars){
 if(r.t>=to)break;
 const updated4=i<four.length&&four[i].t===r.t,updated8=j<eight.length&&eight[j].t===r.t;
 if(updated4)a=four[i++];
 if(updated8)b=eight[j++];
 if(updated4||updated8){
  const side=direction(a,b),edge=side!==0&&side!==previous;
  previous=side;
  if(r.t>=from){
   if(pos&&updated4&&(pos.side===1?a.lowRef!==null&&a.c<a.lowRef:a.highRef!==null&&a.c>a.highRef)){
    const result=pnl(pos,r.o);trades.push({...pos,exitAt:r.t,exit:r.o,net:result});net+=result;pos=null;}
   if(!pos&&edge)pos={side,at:r.t,price:r.o,source:updated4&&updated8?'4+8s':updated8?'8s':'4s',volumeRatio:a.volumeRatio};
  }
 }
 if(r.t>=from){mark=net+(pos?pnl(pos,r.c):0);peak=Math.max(peak,mark);dd=Math.max(dd,peak-mark);}
 }
 function group(t){return {n:t.length,wins:t.filter(x=>x.net>0).length,net:t.reduce((s,x)=>s+x.net,0)};}
 return {...group(trades),drawdown:dd,open:pos,unrealized:mark-net,trades,long:group(trades.filter(x=>x.side===1)),short:group(trades.filter(x=>x.side===-1))};
}
function backtest(raw,opts){
 const bars=normalize(raw);validate(bars,opts.from-WARM,opts.to);
 return testFrames(bars,frames(bars,4),frames(bars,8),opts);
}
function latestSignal(fourFrames,eightFrames){
 const four=fourFrames.at(-1)??null,eight=eightFrames.at(-1)??null;
 if(!four||!eight)return {side:0,signalAt:null,four,eight};
 const signalAt=Math.max(four.t,eight.t);
 const prev4=four.t===signalAt?fourFrames.at(-2):four;
 const prev8=eight.t===signalAt?eightFrames.at(-2):eight;
 const current=direction(four,eight);
 const side=prev4&&prev8&&current!==direction(prev4,prev8)?current:0;
 return {side,signalAt,four,eight};
}
function liveSignal(raw,end){
 if(!Number.isSafeInteger(end)||end%H!==0||end<WARM||!Array.isArray(raw))
  throw Error('Geçersiz kapanmış Binance saatlik mum aralığı.');
 for(const r of raw)if(!r||(Array.isArray(r)&&(r.length<6||
  r.slice(0,6).some(x=>x===null||x===undefined||String(x).trim()==='')||
  (r.length>6&&Number(r[6])!==Number(r[0])+H-1))))
  throw Error('Geçersiz veya kapanmamış Binance saatlik mumu.');
 const bars=normalize(raw);
 validate(bars,end-WARM,end);
 const fourHistory=frames(bars,4);
 return {...latestSignal(fourHistory,frames(bars,8)),fourHistory};
}
const WARM12=103*12*H;
const chartOptions=[1,2,4,6,8,12], upperOptions=[2,4,6,8,12,24];
const frameLabel=n=>n===24?'1 gün':n+' sa';
function timeframe(raw={}){
 const chart=chartOptions.includes(Number(raw.chart))?Number(raw.chart):4;
 const upper=upperOptions.includes(Number(raw.upper))&&Number(raw.upper)>chart?Number(raw.upper):(chart<12?12:24);
 return {chart,upper};
}
const warmup=rules=>103*timeframe(rules).upper*H;
function pairMatches(raw,query){
 const q=String(query||'').trim().toUpperCase().replace(/[\s/.\-]/g,'').replace(/USDTP$/,'USDT');
 if(!q)return [];
 return [...new Set(raw)].filter(s=>/^[A-Z0-9]{2,14}USDT\.P$/.test(s)&&s.includes(q))
  .sort((a,b)=>Number(b===q+'.P'||b===q+'USDT.P')-Number(a===q+'.P'||a===q+'USDT.P')||Number(b.startsWith(q))-Number(a.startsWith(q))||a.localeCompare(b)).slice(0,5);
}
function scanSettings(raw={}){
 const key=['default','volume','volatility','funding'].includes(raw.scanMetric)?raw.scanMetric:'default';
 const count=Number(raw.scanLimit);
 return {scanMetric:key,scanLimit:[10,25,50,80].includes(count)?count:25};
}
function rankPairs(pairs,rows,mode,count){
 const num=v=>v==null||String(v).trim()===''?NaN:Number(v);
 const vals=new Map();
 for(const t of rows){
  if(!t||typeof t.symbol!=='string')continue;
  const h=num(t.highPrice),l=num(t.lowPrice);
  const score=mode==='funding'?num(t.lastFundingRate):mode==='volatility'?
   (h>=l&&l>0?(h/l-1)*100:NaN):num(t.quoteVolume);
  if(Number.isFinite(score)&&(mode!=='volume'||score>0))vals.set(t.symbol+'.P',score);
 }
 return [...new Set(pairs)].filter(p=>vals.has(p)).sort((a,b)=>vals.get(b)-vals.get(a)||a.localeCompare(b)).slice(0,count);
}
function settings(raw={}){
 const line=Number(raw?.line);
 return {indicator:'p_czf_vwap_mtf',line:[1,2,3].includes(line)?line:2,
  mode:['both','signal','line'].includes(raw?.mode)?raw.mode:'both'};
}
function visible(frame,side,line){
 const values=side===1?frame?.lows:frame?.highs;
 return Boolean(values?.[line-1]??(line===2&&(side===1?frame?.lo2:frame?.hi2)));
}
const chartBar=b=>({...b,t:b.start,closeTime:b.t,confirmed:true});
function strictHours(raw,from,to){
 if(!Array.isArray(raw)||raw.some(r=>!r||(Array.isArray(r)&&(r.length<7||
  r.slice(0,7).some(x=>x==null||String(x).trim()==='')||Number(r[6])!==Number(r[0])+H-1))))
  throw Error('Geçersiz veya kapanmamış Binance saatlik mumu.');
 const bars=normalize(raw);validate(bars,from,to);return bars;
}
async function indicatorHistory(bars,{pine,code,pair,signal,rules}){
 const {chart,upper}=timeframe(rules),upperTf=String(upper*60);
 const f4=aggregate(bars,chart),four=f4.map(chartBar),higher=aggregate(bars,upper).map(chartBar),daily=aggregate(bars,24).map(chartBar);
 const sym='BINANCE:'+pair+'.P';
 signal?.throwIfAborted();
 const opts={tf:String(chart*60),sym,lastConfirmed:true,compatV6:true,
  inputs:{'VWAP · Üst Zaman Dilimi / Üst zaman dilimi':upperTf},
  ext:(ticker,tf)=>ticker!==sym?[]:tf===upperTf?higher:['D','1D','1440'].includes(tf)?daily:[]};
 const out=await (pine.runPaced||pine.run)(code,four,opts);
 signal?.throwIfAborted();
 if(out?.err)throw Error('CZF MTF gösterge hesabı başarısız: '+out.err);
 const read=title=>{
  const p=out?.plots?.find(p=>p.title===title)?.v;
  if(!p||p.length!==four.length)throw Error('CZF MTF görünürlük serisi alınamadı: '+title);
  return p;
 };
 const lows=[1,2,3].map(n=>read('#'+n+' Lowest AVWAP')),highs=[1,2,3].map(n=>read('#'+n+' Highest AVWAP'));
 const lo3=read('Üst TF · #3 Lowest AVWAP'),hi3=read('Üst TF · #3 Highest AVWAP');
 const marks=new Map();
 for(const s of out.shapes||[]){
  const dir=s.title==='Ek gösterge · Long flip işareti'&&s.text==='AL'?1:
   s.title==='Ek gösterge · Short flip işareti'&&s.text==='SAT'?-1:0;
  const i=s.barIndex;
  if(dir&&Number.isInteger(i))marks.set(i,(marks.get(i)||0)|(dir===1?1:2));
 }
 const legacy=frames(bars,chart);
 return f4.map((b,i)=>({...legacy[i],chart,buy:!!(marks.get(i)&1),sell:!!(marks.get(i)&2),
  lows:lows.map(p=>Number.isFinite(p[i])),highs:highs.map(p=>Number.isFinite(p[i])),
  lo3:Number.isFinite(lo3[i]),hi3:Number.isFinite(hi3[i])}));
}
function entryRule(prev,now,opts){
 if(!prev||!now)return null;
 const {line,mode}=settings(opts);
 const rule=(side,signal)=>mode!=='line'&&signal?'signal':
   mode!=='signal'&&visible(now,side,line)&&!visible(prev,side,line)?'line':null;
 const long=now.lo3&&rule(1,now.buy),short=now.hi3&&rule(-1,now.sell);
 // Same-side overlaps choose the explicit AL/SAT path; opposing entries skip.
 const side=long&&!short?1:short&&!long?-1:0;
 if(!side)return null;
 const trigger=side===1?long:short;
 return {side,rule:trigger,...(trigger==='line'?{line}: {})};
}
function exitRule(pos,prev,now){
 if(!pos||!now)return null;
 const long=pos.side===1, label=(now.chart||4)+'s';
 if(pos.rule==='signal')return long&&now.sell?label+' SAT sinyali':!long&&now.buy?label+' AL sinyali':null;
 if(pos.rule==='line'){
  const {line}=settings(pos);
  return prev&&visible(prev,pos.side,line)&&!visible(now,pos.side,line)?label+' #'+line+' '+(long?'Lowest':'Highest')+' AVWAP kayboldu':null;
 }
 // Old, already-open Test Et positions keep the exit they were opened with.
 return (long?Number.isFinite(now.lowRef)&&now.c<now.lowRef:Number.isFinite(now.highRef)&&now.c>now.highRef)?
  'Eski CZF MTF · 4s #1 '+(long?'Lowest altı':'Highest üstü'):null;
}
function pendingExit(row,history){
 const pos={side:row.side==='LONG'?1:-1,rule:row.czfMtfEntryRule,line:row.czfMtfLine};
 for(let i=1;i<history.length;i++){
  const now=history[i];
  if(now.t<=row.entryAt)continue;
  const why=exitRule(pos,history[i-1],now);
  if(why)return why;
 }
 return null;
}
function tradeAlert(row,kind){
 if(row?.botTag!=='CZF MTF'||row.source!=='ai_sim'||!row.id)return null;
 const closing=kind==='exit';
 if((kind!=='entry'&&!closing)||(closing?row.status!=='closed':row.status!=='open'))return null;
 const price=closing?row.exit:row.entry,at=closing?row.t:row.entryAt;
 if(!Number.isFinite(price)||price<=0||!Number.isFinite(at))return null;
 return {id:'czfm_'+kind+'_'+row.id,kind,symbol:row.sym,side:row.side,price,at,entry:row.entry,
  size:row.value,reason:closing?row.reasonDetail||'İşlem kapandı':row.czfMtfEntryRule==='signal'?'AL/SAT sinyali':'#'+(row.czfMtfLine||2)+' AVWAP doğuşu',
  pnl:closing&&Number.isFinite(row.pnl)?row.pnl:null};
}
function tradeRisk(trades){
 let gain=0,loss=0,worst=null,streak=0,longestLoss=0;
 for(const {net} of trades){
  if(net>0)gain+=net;
  if(net<0){loss-=net;longestLoss=Math.max(++streak,longestLoss);}
  else streak=0;
  worst=worst===null?net:Math.min(worst,net);
 }
 return {worst,longestLoss,profitFactor:loss>0?gain/loss:gain>0?Infinity:null};
}
function test12Frames(bars,history,{from,to,fee=.001,size=100,rules}){
 let i=0,pos=null,net=0,peak=0,drawdown=0,mark=0;const trades=[];
 const pnl=(p,px)=>size*(p.side*(px/p.price-1)-fee*(1+px/p.price));
 for(const r of bars){
  if(r.t>=to)break;
  if(i<history.length&&r.t===history[i].t){
   const prev=history[i-1],now=history[i++];
   if(r.t>=from){
    const why=exitRule(pos,prev,now),entry=entryRule(prev,now,rules);
    if(why){const result=pnl(pos,r.o);trades.push({...pos,exitAt:r.t,exit:r.o,net:result,reason:why});net+=result;pos=null;}
    if(!pos&&entry)pos={...entry,at:r.t,price:r.o,volumeRatio:now.volumeRatio};
   }
  }
  if(r.t>=from){mark=net+(pos?pnl(pos,r.c):0);peak=Math.max(peak,mark);drawdown=Math.max(drawdown,peak-mark);}
 }
 const group=rows=>({n:rows.length,wins:rows.filter(r=>r.net>0).length,net:rows.reduce((sum,r)=>sum+r.net,0)});
 return {...group(trades),...tradeRisk(trades),trades,open:pos,unrealized:mark-net,drawdown,long:group(trades.filter(r=>r.side===1)),
  short:group(trades.filter(r=>r.side===-1)),byRule:{signal:group(trades.filter(r=>r.rule==='signal')),line:group(trades.filter(r=>r.rule==='line'))}};
}
async function backtest12(raw,opts){
 const bars=strictHours(raw,opts.from-warmup(opts.rules),opts.to);
 return test12Frames(bars,await indicatorHistory(bars,opts),opts);
}
async function signal12(raw,end,opts){
 if(!Number.isSafeInteger(end)||end%(timeframe(opts.rules).chart*H)!==0)throw Error('Geçersiz grafik mumu kapanışı.');
 const history=await indicatorHistory(strictHours(raw,end-warmup(opts.rules),end),opts);
 const entry=entryRule(history.at(-2),history.at(-1),opts.rules);
 return {side:entry?.side||0,rule:entry?.rule||null,line:entry?.line||null,signalAt:history.at(-1)?.t,fourHistory:history};
}

return {chartOptions,upperOptions,frameLabel,timeframe,warmup,pairMatches,scanSettings,rankPairs,H,WARM,backtest,direction,validate,testFrames,latestSignal,liveSignal,WARM12,backtest12,signal12,entryRule,exitRule,pendingExit,test12Frames,tradeRisk,tradeAlert,settings};
});


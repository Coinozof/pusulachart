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
return {H,WARM,backtest,direction,validate,testFrames,latestSignal,liveSignal};
});


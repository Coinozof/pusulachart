// OBV-X 2h: one read-only chart projection for the strategy and the Radar eye.
import {compute,STEP,WARMUP} from './obvx-signals.mjs?v=1';
const symbolOf=s=>String(s||'').replace(/\.P$/,'');
export function chartSignals(bars){
  if(bars.length<WARMUP)throw Error('OBV-X · 744 kapanmış mum gerekli.');
  const input=bars.map(b=>({openTime:b.t,closeTime:b.t+STEP,open:b.o,high:b.h,low:b.l,close:b.c,
    volume:b.v,volumeKnown:b.volumeKnown,confirmed:b.confirmed}));
  return compute(input,{now:input.at(-1).closeTime}).signals;
}
// The last bar supplies an opening price only. It never decides its own entry.
export function forecast(bars){
  if(bars.length<=WARMUP)return [];
  const sig=chartSignals(bars.slice(0,-1)),out=[];
  let side=0;
  for(let i=WARMUP;i<bars.length;i++){
    const b=bars[i],next=sig[i-1];
    if(b.t!==bars[i-1].t+STEP||!(b.o>0&&Number.isFinite(b.o)))throw Error('OBV-X · 2 saatlik mum eksik.');
    if(!next||next===side)continue;
    if(side)out.push({i,kind:'exit',side,price:b.o,at:b.t,source:'preview'});
    side=next;
    out.push({i,kind:'entry',side,price:b.o,at:b.t,source:'preview'});
  }
  return out;
}
function locate(bars,t){
  let a=0,b=bars.length;
  while(a<b){const m=(a+b)>>1;if(bars[m].t<=t)a=m+1;else b=m;}
  return a&&t<bars[a-1].t+STEP?a-1:-1;
}
export function project(bars,preview,symbol,tape={}){
  const {paper=[],test=[],ranges=[]}=tape;
  const rows=new Map(),covered=ranges.filter(r=>r.symbol===symbol).map(r=>[r.start,r.end,r.source]);
  const inRange=(t,src)=>covered.some(([a,b,s])=>(!src||s===src)&&t>=a&&t<b);
  function add(ev){
    if(ev.i<0||!Number.isFinite(ev.price)||ev.price<=0)return;
    rows.set([ev.i,ev.kind,ev.side].join(':'),ev);
  }
  const collect=(items,source)=>{
    for(const r of items){
      const sym=symbolOf(r.sym||r.symbol);
      if(sym!==symbol||r.botTag!=='OBV-X'||!['2h','2s'].includes(r.tf||r.frame)||
        (r.testExchange&&r.testExchange!=='bnf')||(r.market&&r.market!=='BINANCE_USDM'))continue;
      const side=r.side==='LONG'||r.side===1?1:r.side==='SHORT'||r.side===-1?-1:0;
      if(!side||!Number.isFinite(r.entryAt)||!(r.entry>0))continue;
      const closed=r.status==='closed',t=r.exitAt??r.t,price=r.exitPrice??r.exit;
      if(!closed&&r.status!=='open')continue;
      if(closed&&(!Number.isFinite(t)||t<r.entryAt||!(price>0)))continue;
      if(source==='test'&&inRange(r.entryAt,'paper'))continue;
      if(source==='paper'||!inRange(r.entryAt,'test'))covered.push([Math.floor(r.entryAt/STEP)*STEP,closed?(Math.floor(t/STEP)+1)*STEP:Infinity,source]);
      add({i:locate(bars,r.entryAt),kind:'entry',side,at:r.entryAt,price:r.entry,source,amount:r.initialMargin});
      if(closed&&!(source==='test'&&inRange(t,'paper')))add({i:locate(bars,t),kind:'exit',side,at:t,price,source,net:r.net??r.pnl});
    }
  };
  collect(paper,'paper');collect(test,'test');
  for(const ev of preview)if(!inRange(ev.at))add(ev);
  return [...rows.values()].sort((a,b)=>a.i-b.i||Number(a.kind==='entry')-Number(b.kind==='entry'));
}
const color={buy:'#155cca',sell:'#bf4b0e',exit:'#475569'};
const fmt=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:2});
function badge(ctx,e,m){
  const b=e.bars[m.i],buy=m.side>0,exit=m.kind==='exit',under=buy;
  const text=exit?'ÇIKIŞ':buy?'AL':'SAT',bg=exit?(m.net>0?'#087551':m.net<0?'#be2648':color.exit):buy?color.buy:color.sell;
  const money=exit?m.net:m.amount;
  const sub=Number.isFinite(money)?(exit&&money>0?'+':'')+fmt(money)+'$':'';
  const height=sub?29:17, labelW=Math.max(ctx.measureText(text).width,ctx.measureText(sub).width)+10;
  // Clamp a paired entry/exit by the same width so both arrows point to one candle.
  const x=e.xOf(m.i),edge=Math.max(labelW,ctx.measureText('ÇIKIŞ').width+10)/2,cx=Math.min(e.pw-edge,Math.max(edge,x));
  const key=m.i+'|'+(under?'belowbar':'abovebar'),prior=e.tradeSlots.get(key)||0;
  const anchor=under?e.y(b.l)+prior+4:e.y(b.h)-prior-4;
  if(!Number.isFinite(anchor)||!Number.isFinite(x)||x<0||x>e.pw)return;
  const y=anchor+(under?5:-height-5);
  e.tradeSlots.set(key,prior+height+12);
  ctx.fillStyle=bg;ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(cx-labelW/2,y,labelW,height,4);
  else ctx.rect(cx-labelW/2,y,labelW,height);
  ctx.fill();
  const y0=y+(under?0:height),tip=Math.max(cx-labelW/2+5,Math.min(cx+labelW/2-5,x));
  ctx.beginPath();ctx.moveTo(tip-4,y0);ctx.lineTo(x,y0+(under?-5:5));ctx.lineTo(tip+4,y0);ctx.fill();
  ctx.fillStyle='#fff';ctx.fillText(text,cx,y+height/2+(sub?(under?-6:6):0));
  if(sub)ctx.fillText(sub,cx,y+height/2+(under?6:-6));
}
let cache,moreKey='';
export function paint(ctx,e){
  const {bars,curTf,curSym,feed,i0,i1,mainH,pw,replay}=e;
  if(!bars.length)return;
  const symbol=symbolOf(curSym.s);
  ctx.save();
  try{
    ctx.beginPath();ctx.rect(0,0,pw,mainH);ctx.clip();
    ctx.font='bold 10px sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';
    const caption=(s)=>{
      const w=ctx.measureText(s).width+12;
      ctx.fillStyle='rgba(23,39,57,.87)';ctx.fillRect(pw-w-5,5,w,18);
      ctx.fillStyle='#fff';ctx.fillText(s,pw-5-w/2,14);
    };
    if(curSym.src!=='bnf'||feed!=='bnf'||!(/^[A-Z0-9]{2,25}USDT\.P$/).test(curSym.s)||e.loadingMismatch)
      return caption('OBV-X · Binance USD-M (.P) seçin');
    if(curTf.ms!==STEP)return caption('OBV-X · 2 saat seçin');
    // Keep the last open candle's changes out of the cached decision.
    const last=bars.at(-1),prior=bars.at(-2);
    const id=[symbol,bars[0].t,bars.length,last.t,last.o,prior?.c,prior?.v,prior?.confirmed].join('|');
    if(!cache||cache.id!==id||cache.bars!==bars||cache.prior!==prior){
      let preview=[],invalid=false;
      try{preview=forecast(bars);}catch{invalid=true;}
      cache={id,bars,prior,preview,invalid};
    }
    if(bars.length<=WARMUP&&!replay&&moreKey!==symbol+':'+bars[0].t){
      moreKey=symbol+':'+bars[0].t;
      queueMicrotask(()=>{if(cache?.bars===bars)e.more();});
    }
    const tape=replay?null:globalThis.__pcObvxChartTape?.(symbol);
    if(cache.tape!==tape||!cache.marks){
      cache.marks=project(bars,cache.preview,symbol,tape||{});
      cache.tape=tape;
    }
    const marks=cache.marks.filter(m=>m.i>=i0&&m.i<=i1);
    const seen=new Set();
    for(const mark of marks){
      const k=mark.i+'|'+mark.price;
      if(!seen.has(k))globalThis.PusulaBotEntryLabel?.drawPrice(ctx,e,mark.i,mark.price);
      seen.add(k);
      badge(ctx,e,mark);
    }
    const labels=[...new Set(marks.map(m=>({paper:'Sanal',preview:'Önizleme',test:'Test'})[m.source]))];
    caption('OBV-X · '+(cache.invalid?'Mum verisi eksik':bars.length<=WARMUP?'744 kapanış gerekli':labels.join(' / ')||'2 saat'));
  }finally{ctx.restore();}
}

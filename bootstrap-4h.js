(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PusulaBootstrap4h = api;
})(globalThis, function() {
  'use strict';
  const KEY = 'BOOTSTRAP 4S', M = 1800000, H = 8*M, LOOKBACK = 256, HORIZON = 12, EQUITY = 10000;
  const FEE = .0005, SLIP = .0002, epoch = Date.UTC(2025,10,1);
  const mask = (1n<<64n)-1n, mask128 = (1n<<128n)-1n;
  // NumPy default_rng SeedSequence + PCG64; preserves the research draws at each UTC 4h close.
  function pcg(seed) {
    let k = 0x43b0d7e5;
    const hash=x=>{x=(x^k)>>>0;k=Math.imul(k,0x931e8875);x=Math.imul(x,k);return (x^(x>>>16))>>>0;};
    const mix=(x,y)=>{const z=(Math.imul(0xca01f9dd,x)-Math.imul(0x4973f715,y))|0;return (z^(z>>>16))>>>0;};
    const pool=[hash(seed),hash(0),hash(0),hash(0)];
    for(let i=0;i<4;i++)for(let j=0;j<4;j++)if(i!==j)pool[j]=mix(pool[j],hash(pool[i]));
    k=0x8b51f9dd;
    const u=Array.from({length:8},(_,i)=>{let x=pool[i%4]^k;k=Math.imul(k,0x58f38ded);x=Math.imul(x,k);return BigInt((x^(x>>>16))>>>0);});
    const v=i=>u[i]|(u[i+1]<<32n);
    const init=(v(0)<<64n)|v(2), inc=((((v(4)<<64n)|v(6))<<1n)|1n)&mask128;
    const mul=0x2360ed051fc65da44385df649fccf645n;
    let state=((init+inc)*mul+inc)&mask128;
    return ()=>{state=(state*mul+inc)&mask128;const x=((state>>64n)^state)&mask,r=state>>122n;
      return Number((((x>>r)|(x<<((64n-r)%64n)))&mask)>>11n)/9007199254740992;};
  }
  function aggregate(bars) {
    if(bars.length%8||bars[0]?.t%H)throw Error('4 saatlik mum sınırları geçersiz.');
    const out=[];
    for(let i=0;i<bars.length;i+=8){
      const a=bars.slice(i,i+8);
      if(a.some((b,j)=>b.t!==bars[0].t+(i+j)*M))throw Error('Eksik Binance vadeli mumları.');
      out.push({t:a[0].t,o:a[0].o,h:Math.max(...a.map(b=>b.h)),l:Math.min(...a.map(b=>b.l)),c:a[7].c});
    }
    return out;
  }
  const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
  function sd(a,delta=0){const m=avg(a);return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-delta));}
  function plan(bars, seed) {
    if(bars.length!==LOOKBACK||bars.some((b,i)=>b.t!==bars[0].t+i*H||![b.o,b.h,b.l,b.c].every(x=>Number.isFinite(x)&&x>0)||
      b.l>Math.min(b.o,b.c)||b.h<Math.max(b.o,b.c)))throw Error('256 kesintisiz Binance 4 saatlik mumu gerekli.');
    const last=bars.at(-1), rng=pcg(seed??((42+Math.floor((last.t-epoch)/H))>>>0));
    let atr=bars[0].h-bars[0].l;
    const lr=[], rel=bars.map((b,i)=>{
      const p=i?bars[i-1].c:b.o;
      if(i){
        atr+=(Math.max(b.h-b.l,Math.abs(b.h-p),Math.abs(b.l-p))-atr)/14;
        lr.push(Math.log(b.c)-Math.log(p));
      }
      return [b.h/p,b.l/p,b.c/p];
    });
    const entry=last.c,risk=1.5*atr;
    if(!(risk>0))return null;
    const logs=[], ev=[0,0], dirs=[1,-1];
    for(let i=0;i<96;i++){
      let px=entry, result=[null,null];
      for(let block=0;block<2;block++){
        const start=Math.floor(rng()*(LOOKBACK-6));
        for(let k=0;k<6;k++){
          const [h,l,c]=rel[start+k], high=h*px,low=l*px;
          if(result[0]===null)result[0]=low<=entry-risk?-1:high>=entry+2*risk?2:null;
          if(result[1]===null)result[1]=high>=entry+risk?-1:low<=entry-2*risk?2:null;
          px*=c;
        }
      }
      logs.push(Math.log(px/entry));
      for(let j=0;j<2;j++)ev[j]+=result[j]??((px-entry)*dirs[j]/risk);
    }
    const up=logs.filter(x=>x>0).length/96,s=sd(logs),hist=sd(lr,1)*Math.sqrt(12),snr=s>0?Math.abs(avg(logs))/s:0;
    const j=ev[1]>ev[0]?1:0,d=dirs[j],prob=j===0?up:1-up,net=ev[j]/96-2*(FEE+SLIP)*entry/risk;
    if((hist>0&&s/hist>=1.6)||snr<.25||prob<.62||net<.15)return null;
    return {side:d===1?'LONG':'SHORT',d,entry,stop:entry-d*risk,target:entry+d*2*risk,ev:net,prob};
  }
  function sizeAt(p,quote,equity,{slippage=SLIP}={}) {
    const entry=quote*(1+p.d*slippage);
    if(!(p.d*(entry-p.stop)>0&&p.d*(p.target-entry)>0&&p.target>0&&p.stop>0&&equity>0))return null;
    return {...p,entry,qty:Math.min(equity*.01/Math.abs(entry-p.stop),equity*3/entry)};
  }
  function exitAt(p,b,timed) {
    const f=1-p.d*SLIP;
    if(p.d>0){
      if(b.o<=p.stop)return {exit:b.o*f,reason:'STOP'};
      if(b.l<=p.stop)return {exit:p.stop*f,reason:'STOP'};
      if(b.o>=p.target)return {exit:b.o,reason:'TARGET'};
      if(b.h>=p.target)return {exit:p.target,reason:'TARGET'};
    }else{
      if(b.o>=p.stop)return {exit:b.o*f,reason:'STOP'};
      if(b.h>=p.stop)return {exit:p.stop*f,reason:'STOP'};
      if(b.o<=p.target)return {exit:b.o,reason:'TARGET'};
      if(b.l<=p.target)return {exit:p.target,reason:'TARGET'};
    }
    return timed?{exit:b.c*f,reason:'TIME'}:null;
  }
  function funding(rows, from, to) {
    return rows.reduce((out,r)=>r.t>from&&r.t<=to?out+r.rate*r.mark:out,0);
  }
  function validateFunding(rows,from,to) {
    // USDⓈ-M settlement intervals can change. Reject runs with a gap exceeding the normal
    // maximum interval, and never assume missing rates or marks are zero.
    if(!rows.length||rows[0].t-from>8*3600000+5000||to-rows.at(-1).t>8*3600000+5000||
       rows.some((r,i)=>![r.t,r.mark,r.rate].every(Number.isFinite)||r.mark<=0||r.t<from||r.t>to||
         (i&&(r.t<=rows[i-1].t||r.t-rows[i-1].t>8*3600000+5000))))
      throw Error('Binance vadeli fonlama kaydı eksik veya geçersiz; sonuç üretilmedi.');
    return rows;
  }
  function backtest(bars,rates,{from,to,equity=EQUITY,planAt=plan}) {
    if(bars[0]?.t!==from-LOOKBACK*H||bars.at(-1)?.t!==to-M||!(to-from>=HORIZON*H)||!(equity>0))
      throw Error('Test için eksik mum veya geçersiz tarih aralığı.');
    validateFunding(rates,from,to);
    const h=aggregate(bars),rows=[],long={n:0,net:0},short={n:0,net:0};
    let busy=-Infinity,net=0,peak=0,drawdown=0,wins=0,fees=0,totalFunding=0;
    for(let i=LOOKBACK;i<=h.length-HORIZON;i++){
      const a=h[i].t;if(a<=busy)continue;
      const forecast=planAt(h.slice(i-LOOKBACK,i));if(!forecast)continue;
      const ia=i*8,p=sizeAt(forecast,bars[ia].o,equity+net);if(!p)continue;
      for(let k=ia;k<ia+HORIZON*8;k++){
        const b=bars[k],x=exitAt(p,b,k===ia+HORIZON*8-1);if(!x)continue;
        const cash=-p.d*p.qty*funding(rates,a,b.t),cost=p.qty*(p.entry+x.exit)*FEE,pnl=p.d*p.qty*(x.exit-p.entry)-cost+cash;
        rows.push({...p,...x,entryTime:a,exitTime:b.t,net:pnl,funding:cash,fees:cost});
        busy=b.t;net+=pnl;fees+=cost;totalFunding+=cash;peak=Math.max(peak,net);drawdown=Math.max(drawdown,peak-net);wins+=pnl>0;
        const side=p.d===1?long:short;side.n++;side.net+=pnl;break;
      }
    }
    return {rows,net,drawdown,wins,long,short,fees,funding:totalFunding};
  }
  return {KEY,M,H,LOOKBACK,HORIZON,EQUITY,FEE,SLIP,pcg,plan,aggregate,sizeAt,exitAt,funding,validateFunding,backtest};
});

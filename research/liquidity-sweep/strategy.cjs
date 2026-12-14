const assert=require('node:assert/strict');

const BASE_BAR=300000;
const FOUR_HOURS=14400000;
const RULES=Object.freeze({
  takerShare:.51,
  rewardR:1.5,
  notional:100,
  feePerSide:.0005,
  slippage:.0002,
  stressSlippage:.0005,
});

function aggregate(rows,period) {
  const size=period/BASE_BAR;
  assert(Number.isInteger(size) && size>0);
  const offset=((period-rows[0].t%period)%period)/BASE_BAR;
  const result=[];
  for(let i=offset;i+size<=rows.length;i+=size) {
    const first=rows[i], last=rows[i+size-1];
    let h=first.h, l=first.l, quote=0, buyQuote=0;
    for(let j=i;j<i+size;j++) {
      const bar=rows[j];
      assert.equal(bar.t,first.t+(j-i)*BASE_BAR);
      h=Math.max(h,bar.h);
      l=Math.min(l,bar.l);
      quote+=bar.quote;
      buyQuote+=bar.buyQuote;
    }
    result.push({t:first.t,closeAt:last.t+BASE_BAR,o:first.o,h,l,c:last.c,quote,buyQuote});
  }
  return result;
}

function trendByClose(rows) {
  let fast=null, slow=null;
  return aggregate(rows,FOUR_HOURS).map((bar,i)=>{
    const previous=fast;
    fast=fast===null?bar.c:fast+2/21*(bar.c-fast);
    slow=slow===null?bar.c:slow+2/51*(bar.c-slow);
    let direction=0;
    if(i>=49 && bar.c>fast && fast>slow && fast>previous) direction=1;
    if(i>=49 && bar.c<fast && fast<slow && fast<previous) direction=-1;
    return {closeAt:bar.closeAt,direction};
  });
}

function roundTick(price,tick,direction) {
  const units=price/tick;
  return (direction===1?Math.ceil(units-1e-8):Math.floor(units+1e-8))*tick;
}

function findSignals(bars,trend,tick,share=RULES.takerShare) {
  const signals=new Map(), pivots={high:null,low:null};
  const counts={pivotSweeps:0,reclaims:0,aligned:0,takerConfirmed:0};
  let direction=0, j=0;
  for(let i=0;i<bars.length;i++) {
    const bar=bars[i];
    while(j<trend.length && trend[j].closeAt<=bar.closeAt) direction=trend[j++].direction;
    for(const [name,side,extreme] of [['low',1,bar.l],['high',-1,bar.h]]) {
      const pivot=pivots[name];
      if(!pivot || (pivot.price-extreme)*side+tick*1e-6<tick) continue;
      pivots[name]=null;
      counts.pivotSweeps++;
      if((bar.c-pivot.price)*side<=0) continue;
      counts.reclaims++;
      if(direction!==side) continue;
      counts.aligned++;
      const buyShare=bar.quote>0?bar.buyQuote/bar.quote:NaN;
      const flow=side===1?buyShare:1-buyShare;
      if(!Number.isFinite(flow) || flow+1e-12<share) continue;
      counts.takerConfirmed++;
      const stop=roundTick(extreme-side*tick,tick,-side);
      signals.set(bar.closeAt,{side,signalAt:bar.closeAt,pivotAt:pivot.t,pivotConfirmedAt:pivot.confirmedAt,
        pivot: pivot.price,sweep:extreme,stop,takerShare:flow});
    }

    // Detect the pivot after handling this candle's sweep. Its right-hand bars are now closed.
    if(i<4) continue;
    const candidate=bars[i-2];
    const neighbors=[bars[i-4],bars[i-3],bars[i-1],bar];
    if(neighbors.every(other=>candidate.l<other.l)) pivots.low={price:candidate.l,t:candidate.t,confirmedAt:bar.closeAt};
    if(neighbors.every(other=>candidate.h>other.h)) pivots.high={price:candidate.h,t:candidate.t,confirmedAt:bar.closeAt};
  }
  return {signals,counts};
}

function marketFill(price,action,tick,slippage) {
  return roundTick(price+action*Math.max(tick,price*slippage),tick,action);
}

function pnl(position,exit,feePerSide) {
  const {side,entry,qty,funding}=position;
  const gross=(exit-entry)*side*qty;
  const fee=(entry+exit)*qty*feePerSide;
  return {gross,fee,net:gross-fee+funding};
}

function targetPrice(position,tick,rule) {
  const {side,entry,qty,initialRisk,funding}=position;
  const fee=rule.feePerSide;
  const required=(rule.rewardR*initialRisk-Math.min(0,funding))/qty;
  const raw=(entry*(1+side*fee)+side*required)/(1-side*fee);
  return roundTick(raw,tick,side);
}

function openPosition(signal,bar,tick,rule) {
  const {side,stop}=signal;
  // A gap beyond the planned stop invalidates the setup before opening an order.
  if(stop<=0 || (bar.o-stop)*side<=0) return null;
  const entry=marketFill(bar.o,side,tick,rule.slippage);
  const stopFill=marketFill(stop,-side,tick,rule.slippage);
  if(entry<=0 || stopFill<=0) return null;
  const position={...signal,entryAt:bar.t,entry,qty:rule.notional/entry,funding:0,fundingCount:0};
  position.initialRisk=-pnl(position,stopFill,rule.feePerSide).net;
  position.initialTarget=targetPrice(position,tick,rule);
  position.target=position.initialTarget;
  return position.initialRisk>0 && position.target>0 ? position : null;
}

function runBacktest(market,signals,rule=RULES) {
  const {rows,tick,window,funding}=market;
  const fromIndex=(window.from-rows[0].t)/BASE_BAR;
  const endIndex=(window.to-rows[0].t)/BASE_BAR;
  assert(Number.isInteger(fromIndex) && Number.isInteger(endIndex) && fromIndex>=0 && endIndex<=rows.length);
  const trades=[];
  let next=null, position=null, event=0, skippedGap=0, skippedOpen=0;
  const nowFrom=window.from;

  function settleFunding(time,inclusive) {
    while(event<funding.length) {
      const payment=funding[event];
      if(payment.t>time || (!inclusive && payment.t===time)) break;
      event++;
      if(!position || payment.t<=position.entryAt) continue;
      position.funding-=position.side*position.qty*payment.mark*payment.rate;
      position.fundingCount++;
      const updated=targetPrice(position,tick,rule);
      if((updated-position.target)*position.side>0) position.target=updated;
    }
  }

  function close(exit,exitAt,reason) {
    const amounts=pnl(position,exit,rule.feePerSide);
    const netR=amounts.net/position.initialRisk;
    if(reason==='target') assert(netR>=rule.rewardR-1e-8);
    trades.push({...position,exit,exitAt,reason,netR,...amounts});
    position=null;
  }

  function passedTarget(price) {
    return position.target>0 && (price-position.target)*position.side>=tick*(1-1e-6);
  }

  for(let i=fromIndex;i<endIndex;i++) {
    const bar=rows[i], closeAt=bar.t+BASE_BAR;
    settleFunding(bar.t,true);
    if(position) {
      const {side,stop,target}=position;
      if((bar.o-stop)*side<=0) close(marketFill(bar.o,-side,tick,rule.slippage),bar.t,'stop_gap');
      else if(passedTarget(bar.o)) close(target,bar.t,'target');
    }
    if(next) {
      assert(!position && next.signalAt===bar.t);
      position=openPosition(next,bar,tick,rule);
      if(!position) skippedGap++;
      next=null;
    }
    settleFunding(closeAt,false);
    if(position) {
      const {side,stop,target}=position;
      if(((side===1?bar.l:bar.h)-stop)*side<=0) close(marketFill(stop,-side,tick,rule.slippage),closeAt,'stop');
      else if(passedTarget(side===1?bar.h:bar.l)) close(target,closeAt,'target');
    }
    const signal=signals.get(closeAt);
    if(!signal || i+1===endIndex) continue;
    if(position) skippedOpen++;
    else next=signal;
  }

  if(position) {
    const final=rows[endIndex-1];
    close(marketFill(final.c,-position.side,tick,rule.slippage),window.to,'period_end');
  }
  assert(trades.every((trade,i)=>trade.entryAt>nowFrom && trade.exitAt<=window.to &&
    trade.pivotConfirmedAt<trade.signalAt && (!i || trades[i-1].exitAt<=trade.entryAt)));
  return {trades,skippedGap,skippedOpen,signals:[...signals.keys()].filter(t=>t>window.from && t<window.to).length};
}

function summarize(trades) {
  let net=0,gross=0,fee=0,funding=0,peak=0,maxDrawdown=0,wins=0,profit=0,loss=0,totalR=0;
  let targets=0,stops=0,periodEnds=0,fundingCount=0;
  for(const trade of trades) {
    net+=trade.net;
    gross+=trade.gross;
    fee+=trade.fee;
    funding+=trade.funding;
    fundingCount+=trade.fundingCount;
    totalR+=trade.netR;
    if(trade.net>0) {wins++;profit+=trade.net;}
    else loss-=trade.net;
    if(trade.reason==='target') targets++;
    else if(trade.reason==='period_end') periodEnds++;
    else stops++;
    peak=Math.max(peak,net);
    maxDrawdown=Math.max(maxDrawdown,peak-net);
  }
  const count=trades.length;
  return {count,wins,winRate:count?wins/count:null,net,gross,fee,funding,maxDrawdown,profitFactor:loss?profit/loss:null,
    averageNet:count?net/count:null,averageNetR:count?totalR/count:null,targets,stops,periodEnds,fundingCount};
}

module.exports={BASE_BAR,FOUR_HOURS,RULES,aggregate,trendByClose,findSignals,openPosition,pnl,runBacktest,summarize};

/* Independent REV-CZF paper ledger. No account or exchange order API. */
export const TP1=.75, FEE=.0005, SLIP=.0002;
export function tp1Ratio(strategy){if(strategy==null||strategy==='rev75')return TP1;if(strategy==='rev25')return .25;if(strategy==='rev50')return .50;throw Error('REV-CZF TP1 stratejisi geçersiz.');}
const finite=n=>typeof n==='number'&&Number.isFinite(n),pos=n=>finite(n)&&n>0;
const key=(symbol,frame)=>symbol+'|'+frame;
const candleOnly=s=>s.policy.market==='HISTORICAL_OHLC';
const costs=s=>candleOnly(s)?{fee:0,slip:0}:{fee:FEE,slip:SLIP};
const spotMarket=market=>market==='BINANCE_SPOT_PAPER'||market==='KRAKEN_SPOT_PAPER';
export function create(policy){
 if(!policy||!pos(policy.cash)||!finite(policy.available)||policy.available<0||policy.available>policy.cash||!pos(policy.leverage)||!['fixed','percent'].includes(policy.allocation)||!pos(policy.amount)||policy.allocation==='percent'&&policy.amount>100)throw Error('REV-CZF kayıtlı kasa veya işlem tutarı geçersiz.');
 if(policy.market!=null&&!['BINANCE_USDM','BINANCE_SPOT_PAPER','KRAKEN_SPOT_PAPER','HISTORICAL_OHLC'].includes(policy.market))throw Error('REV-CZF veri kaynağı geçersiz.');
 tp1Ratio(policy.strategy);
 if(policy.aiScore!=null||policy.tp2Stop!=null||policy.tp3Stop!=null||policy.target&& !['reverse','pct:1','pct:2','pct:3','pct:4','r:1','r:2','r:3','r:4'].includes(policy.target)||policy.tp1Stop&&!['entry','entry+1'].includes(policy.tp1Stop))throw Error('Seçilen ayar REV-CZF özgün stratejisinde desteklenmiyor.');
 return {version:1,policy:{...policy},cash:policy.cash,positions:{},ledger:[],boundaries:{},fees:0,funding:0,peak:policy.cash,drawdown:0,sequence:0};
}
const marginUsed=s=>Object.values(s.positions).reduce((sum,p)=>sum+p.marginRemaining,0);
const free=s=>Math.max(0,Math.min(s.cash,s.policy.available+s.cash-s.policy.cash)-marginUsed(s));
function exit(s,p,price,qty,reason,at){
 if(!pos(price)||!pos(qty)||qty>p.qty+1e-8)throw Error('REV-CZF kapanış miktarı veya fiyatı geçersiz.');
 const {fee:rate,slip}=costs(s),px=price*(1-p.side*slip),ratio=qty/p.qty,fee=qty*px*rate,basis=p.basisEntry??p.entry,remainingFee=p.basisFee??p.entryFee*p.qty/p.initialQty,entryFee=remainingFee*ratio;
 const gross=p.side*qty*(px-basis),n=gross-fee-entryFee;
 s.cash+=n;s.fees+=fee+entryFee;p.net+=n;p.fees+=fee+entryFee;
 p.fills.push({kind:reason,at,price:px,qty,net:n,fee:fee+entryFee,cashAfter:s.cash});
 p.qty=Math.max(0,p.qty-qty);p.marginRemaining=Math.max(0,p.marginRemaining*(1-ratio));p.basisFee=Math.max(0,remainingFee-entryFee);
 if(p.qty<1e-9){s.ledger.push({...p,qty:0,marginRemaining:0,exitAt:at,exitPrice:px,reason,status:'closed',cashAfter:s.cash});delete s.positions[key(p.symbol,p.frame)];}
}
function open(s,event,symbol,frame,price,at){
 const c=s.policy,list=Object.values(s.positions);
 if(list.length>=(c.maxOpen??3)||list.filter(p=>p.frame===frame).length>=(c.maxFrame??Infinity)||list.filter(p=>p.symbol===symbol).length>=(c.maxPair??Infinity))return;
 const remaining=free(s),margin=c.allocation==='fixed'?c.amount:remaining*c.amount/100;
 if(!pos(margin)||margin>remaining+1e-9)return;
 const {fee,slip}=costs(s),entry=price*(1+event.entry*slip),qty=margin*c.leverage/entry;
 if(qty*entry<10)return;
 const side=event.entry, stop=c.stopPct?entry*(1-side*c.stopPct/100):null,reference=stop??(side===1?event.low:event.high),risk=side*(entry-reference),target=c.target?.startsWith('pct:')?entry*(1+side*Number(c.target.slice(4))/100):c.target?.startsWith('r:')&&risk>0?entry+side*risk*Number(c.target.slice(2)):null;if(c.target?.startsWith('r:')&&!pos(target))return;
 const id='rev:'+event.at+':'+symbol+':'+frame+':'+(++s.sequence);
 s.positions[key(symbol,frame)]={id,symbol,frame,side,signalAt:event.at,entryAt:at,entry,cashAtEntry:s.cash,initialQty:qty,qty,initialMargin:margin,marginRemaining:margin,entryFee:qty*entry*fee,net:0,fees:0,funding:0,fundingEvents:[],partial:false,signalLow:event.low,signalHigh:event.high,stop,target,fills:[],status:'open'};
}
function applyFunding(s,p,rows,at){
 if(!Array.isArray(rows))throw Error('REV-CZF fonlama verisi eksik.');
 for(const r of rows){const t=Number(r.fundingTime),mark=Number(r.markPrice),rate=Number(r.fundingRate);
  if(!Number.isSafeInteger(t)||!pos(mark)||!finite(rate))throw Error('REV-CZF fonlama kaydı geçersiz.');
  if(t<=p.entryAt||t>at||p.fundingEvents.includes(t))continue;
  const paid=-p.side*p.qty*mark*rate;p.fundingEvents.push(t);p.funding+=paid;s.funding+=paid;s.cash+=paid;p.net+=paid;
 }
}
function executable(q,side,entry,now,market){
 if(spotMarket(market)){
  if(!q||q.source!==market||!pos(q.price)||!finite(q.exchangeAt)||!finite(q.receivedAt)||q.exchangeAt>q.receivedAt||q.receivedAt>now||now-q.exchangeAt>15000||now-q.receivedAt>10000)throw Error('Güncel SPOT işlem fiyatı yok; sanal kayıtlar korundu.');
  return q.price;
 }
 if(!q||q.source!=='BINANCE_USDM'||!pos(q.bid)||!pos(q.ask)||q.ask<q.bid||!finite(q.exchangeAt)||!finite(q.receivedAt)||q.exchangeAt>q.receivedAt||q.receivedAt>now||now-q.exchangeAt>15000||now-q.receivedAt>10000)throw Error('Güncel USD-M kotasyonu yok; REV-CZF işlemleri korundu.');return side===(entry?1:-1)?q.ask:q.bid;}
export function apply(s,{symbol,frame,event,quote,funding=[],historical=false,now=event?.at,allowEntry=true,reconnect=false}){
 if(!s||!symbol||!frame||!event||!Number.isSafeInteger(event.at)||!pos(event.price)||![0,1,-1].includes(event.entry)||![0,1,-1].includes(event.exit)||![0,1].includes(event.tp))throw Error('REV-CZF kapanış olayı geçersiz.');
 if(candleOnly(s)&&(!historical||!Array.isArray(funding)||funding.length))throw Error('Tarihsel OHLC modu yalnız fonlamasız geçmiş test içindir.');
 if(spotMarket(s.policy.market)&&(!Array.isArray(funding)||funding.length))throw Error('Spot referanslı sanal işlemde vadeli fonlama uygulanamaz.');
 const k=key(symbol,frame);if(event.at<=(s.boundaries[k]??-1))return s;
 // Work on a copy; a missing quote/funding cannot leave a partial mutation.
 const n=structuredClone(s),{fee:rate,slip}=costs(n),at=historical?event.at:now;let p=n.positions[k];
 const px=(dir,isEntry)=>historical?event.price:executable(quote,dir,isEntry,now,n.policy.market);
 if(p){
  applyFunding(n,p,funding,at);
  const current=reconnect&&!historical?px(p.side,false):event.price;
  const stopped=p.stop!=null&&p.side*(current-p.stop)<0||reconnect&&p.nativeStop!=null&&p.side*(current-p.nativeStop)<0,target=p.target!=null&&p.side*(current-p.target)>=0;
  if(stopped||target||event.exit===p.side||event.entry===-p.side){exit(n,p,px(p.side,false),p.qty,stopped?'STOP':target?'TARGET':'REV_EXIT',at);p=null;}
 }
 if(!p&&allowEntry&&event.entry)open(n,event,symbol,frame,px(event.entry,true),at);
 else if(p&&event.at>p.signalAt){
  const r=event.reentry,active=r?.side===p.side,hasLine=pos(r?.line),hasTrail=pos(r?.trail),anchor=Number.isSafeInteger(r?.anchor)?r.anchor:null;
  let take=false;
  if(!p.partial){
   if(!p.reentryCycle&&event.tp){
    const liquidation=px(p.side,false)*(1-p.side*slip),basis=p.basisEntry??p.entry;
    take=p.side*(liquidation-basis)>rate*(liquidation+basis);
   }else if(p.reentryCycle&&active){
    if(pos(p.reentryWatch)&&hasTrail&&p.side*(event.price-r.trail)<0){take=true;p.reentryWatch=null;}
    else if(pos(p.reentryWatch)&&hasTrail)p.reentryWatch=r.trail;
    else if(!pos(p.reentryWatch)&&hasLine&&p.side*(event.price-r.line)>0)p.reentryWatch=r.line;
   }
   if(take){
    const q=p.reentryCycle?Math.min(p.qty,p.addedQty):p.qty*tp1Ratio(n.policy.strategy);
    exit(n,p,px(p.side,false),q,'TP1',at);p.partial=true;p.lastTpQty=q;p.tpAt=event.at;p.tpAnchor=anchor;p.reentryWatch=null;
    const configured=n.policy.tp1Stop==='entry'?p.entry:n.policy.tp1Stop==='entry+1'?p.entry*(1+p.side*.01):null;
    if(configured!==null)p.stop=configured;
   }
  }else if(allowEntry&&active&&pos(p.lastTpQty)&&event.at>p.tpAt&&anchor!==null&&anchor!==p.tpAnchor&&hasLine&&p.side*(event.price-r.line)>0&&!event.entry&&!event.exit){
   const fill=px(p.side,true)*(1+p.side*slip),q=p.lastTpQty,margin=q*fill/n.policy.leverage;
   p.tpAnchor=anchor;
   if(margin<=free(n)+1e-8&&q*fill>=10){
    const oldQty=p.qty,oldBasis=p.basisEntry??p.entry,oldFee=p.basisFee??p.entryFee*oldQty/p.initialQty,fee=q*fill*rate;
    p.basisEntry=(oldBasis*oldQty+fill*q)/(oldQty+q);p.basisFee=oldFee+fee;p.qty+=q;p.marginRemaining+=margin;p.partial=false;p.reentryWatch=r.line;p.reentryCycle=(p.reentryCycle??0)+1;p.addedQty=q;
    (p.addFills??=[]).push({kind:'ADD',at,price:fill,qty:q,amount:q*fill,margin,fee,cashAtAdd:n.cash});
   }
  }
 }
 const remaining=n.positions[k];if(remaining&&event.nativeStop!=null&&remaining.side*(event.price-event.nativeStop)>=0)remaining.nativeStop=event.nativeStop;n.boundaries[k]=event.at;return n;
}
export function mark(s,prices){const {fee,slip}=costs(s),unrealized=Object.values(s.positions).reduce((sum,p)=>{const price=prices[key(p.symbol,p.frame)]??p.entry,px=price*(1-p.side*SLIP);const basis=p.basisEntry??p.entry,entryFee=p.basisFee??p.entryFee*p.qty/p.initialQty;return sum+p.qty*(p.side*(px-basis)-fee*px)-entryFee;},0);const equity=s.cash+unrealized;s.peak=Math.max(s.peak,equity);s.drawdown=Math.max(s.drawdown,(s.peak-equity)/Math.max(s.peak,1e-9));return {equity,unrealized};}
export function closeMarket(s,{quotes,funding,now}){
 if(candleOnly(s))throw Error('Tarihsel OHLC modu canlı işlem yapamaz.');
 const n=structuredClone(s);for(const p of Object.values(n.positions)){const rows=spotMarket(n.policy.market)?[]:funding?.[p.symbol];if(spotMarket(n.policy.market)&&funding?.[p.symbol]?.length)throw Error('Spot işlemde vadeli fonlama uygulanamaz.');applyFunding(n,p,rows,now);exit(n,p,executable(quotes?.[p.symbol],p.side,false,now,n.policy.market),p.qty,'MANUAL_MARKET',now);}return n;
}
export function history(s){return [...s.ledger,...Object.values(s.positions)].map(p=>({...p,botTag:'REV-CZF',...(spotMarket(s.policy.market)||candleOnly(s)?{market:s.policy.market,executionMode:'PAPER_ONLY'}:{}),sym:p.symbol,tf:p.frame,side:p.side===1?'LONG':'SHORT',value:p.initialQty*p.entry,pnl:p.net,t:p.exitAt??p.entryAt,exit:p.exitPrice??null,fees:p.fees,funding:p.funding}));}

/* PusulaChart clean-room PMM market-making research adapter.
 * Inspired by Hummingbot PMM documentation, not the Hummingbot runtime.
 * No private exchange calls or real orders; actual public trade side/volume only.
 */
const finite=x=>Number.isFinite(x);
const roundDown=(x,step)=>Math.floor(x/step+1e-9)*step;
const roundUp=(x,step)=>Math.ceil(x/step-1e-9)*step;
const DEFAULT={cash:1000,seedRatio:.5,feeMaker:.004,feeTaker:.008,spread:.006,refresh:300,latency:1,maxGap:300,participation:.1,orderFraction:.05,inventoryMin:.25,inventoryMax:.75,skew:true,priceTick:.1,lot:1e-8,minQty:.00006,minNotional:.5};
export function create(config={}, mark, ts){
 const c={...DEFAULT,...config};
 if(!finite(mark)||mark<=0||!finite(ts)||c.cash<=0||c.feeMaker<0||c.feeTaker<0||c.spread<=0||c.spread>=.5||c.refresh<=c.latency||c.maxGap<=0||c.latency<0||c.participation<=0||c.participation>1||c.inventoryMin<0||c.inventoryMax>1||c.inventoryMin>=c.seedRatio||c.inventoryMax<=c.seedRatio||c.orderFraction<=0||c.orderFraction>1)throw Error('invalid configuration');
 const qty=roundDown(c.cash*c.seedRatio/(mark*(1+c.feeTaker)),c.lot),cost=qty*mark,fee=cost*c.feeTaker;
 return {c,cash:c.cash-cost-fee,base:qty,seedBase:qty,seedCash:c.cash-cost-fee,lots:[{qty,cost:cost+fee}],fills:[],fees:fee,buy:0,sell:0,wins:0,losses:0,realized:0,peak:c.cash,dd:0,mark,ts,lastId:null,lastQuote:-Infinity,orders:{},gaps:0};
}
export function quotes(s,{bid,ask,ts,kind='book'}){
 if(!finite(bid)||!finite(ask)||bid<=0||ask<bid||!finite(ts)||ts<s.ts)throw Error('invalid/no fresh reference');
 const c=s.c,mid=(bid+ask)/2,equity=s.cash+s.base*mid,ratio=s.base*mid/equity;
 const bias=c.skew?Math.max(-.9,Math.min(.9,(ratio-c.seedRatio)/Math.max(.01,(c.inventoryMax-c.inventoryMin)/2))):0;
 const bidPx=roundDown(Math.min(mid*(1-c.spread),bid),c.priceTick),askPx=roundUp(Math.max(mid*(1+c.spread),ask),c.priceTick);
 const buy=roundDown(Math.max(0,Math.min(equity*c.orderFraction*(1-bias)/bidPx,s.cash/(bidPx*(1+c.feeMaker)),(c.inventoryMax*equity-s.base*mid)/mid)),c.lot);
 const sell=roundDown(Math.max(0,Math.min(equity*c.orderFraction*(1+bias)/askPx,s.base,(s.base*mid-c.inventoryMin*equity)/mid)),c.lot);
 s.orders={bid:buy>=c.minQty&&buy*bidPx>=c.minNotional?{price:bidPx,qty:buy,active:ts+c.latency,expires:ts+c.refresh,quoteTime:ts}:null,ask:sell>=c.minQty&&sell*askPx>=c.minNotional?{price:askPx,qty:sell,active:ts+c.latency,expires:ts+c.refresh,quoteTime:ts}:null};
 s.lastQuote=ts;s.referenceKind=kind;
 return s.orders;
}
function fifo(s,q){let n=q,cost=0;while(n>1e-10&&s.lots.length){const l=s.lots[0],take=Math.min(n,l.qty),part=l.cost*take/l.qty;cost+=part;l.qty-=take;l.cost-=part;n-=take;if(l.qty<1e-10)s.lots.shift();}if(n>1e-7)throw Error('inventory mismatch');return cost;}
export function trade(s,t){
 if(!finite(t.price)||t.price<=0||!finite(t.qty)||t.qty<=0||!finite(t.ts)||!Number.isSafeInteger(t.id)||!['b','s'].includes(t.side))throw Error('invalid trade');
 if(t.ts<s.ts||s.lastId!==null&&t.id<=s.lastId)return false;
 const c=s.c;
 if(t.ts-s.ts>c.maxGap||s.lastId!==null&&t.id!==s.lastId+1){s.orders={};s.lastQuote=-Infinity;s.gaps++;}
 s.ts=t.ts;s.lastId=t.id;s.mark=t.price;
 const key=t.side==='s'?'bid':'ask',o=s.orders[key];
 if(o&&t.ts>=o.active&&t.ts<o.expires&&(key==='bid'?t.price<=o.price-c.priceTick:t.price>=o.price+c.priceTick)){
  // Strict trade through limit, bounded by actual trade size; no touch or blanket fill.
  const q=roundDown(Math.min(o.qty,t.qty*c.participation,key==='bid'?s.cash/(o.price*(1+c.feeMaker)):s.base),c.lot);
  if(q>0){
   const notional=q*o.price,fee=notional*c.feeMaker;let pnl=null;
   if(key==='bid'){s.cash-=notional+fee;s.base+=q;s.lots.push({qty:q,cost:notional+fee});s.buy++;}
   else{pnl=notional-fee-fifo(s,q);s.cash+=notional-fee;s.base-=q;s.realized+=pnl;if(pnl>0)s.wins++;else if(pnl<0)s.losses++;s.sell++;}
   s.fees+=fee;o.qty-=q;s.fills.push({id:t.id,ts:t.ts,quoteTime:o.quoteTime,side:key==='bid'?'BUY':'SELL',price:o.price,qty:q,fee,pnl});if(o.qty<c.lot/2)s.orders[key]=null;
  }
 }
 const eq=s.cash+s.base*t.price;s.peak=Math.max(s.peak,eq);s.dd=Math.max(s.dd,1-eq/s.peak);
 return true;
}
export function summary(s){
 const mark=s.mark,eq=s.cash+s.base*mark,liquidation=s.base*mark*s.c.feeTaker,net=eq-liquidation,passive=s.seedCash+s.seedBase*mark*(1-s.c.feeTaker);
 const filledBids=new Set(s.fills.filter(f=>f.side==='BUY').map(f=>f.quoteTime)).size,filledAsks=new Set(s.fills.filter(f=>f.side==='SELL').map(f=>f.quoteTime)).size,turnover=s.fills.reduce((a,f)=>a+f.price*f.qty,0);
 return {filledBids,filledAsks,turnover,begin:s.c.cash,endCash:s.cash,base:s.base,mark,equity:eq,netLiquidated:net,returnPct:100*(net/s.c.cash-1),passiveNet:passive,alphaVsPassive:net-passive,fees:s.fees,exitFee:liquidation,realizedSellPnL:s.realized,buys:s.buy,sells:s.sell,wins:s.wins,losses:s.losses,drawdownPct:s.dd*100,gaps:s.gaps,inventoryPct:s.base*mark/eq*100,fills:s.fills.length};
}
export function replay(rows,config={}){
 if(rows.length<2)throw Error('insufficient tape');
 const first=rows[0],s=create(config,first.price,first.ts);
 for(const t of rows){if(!trade(s,t))continue;if(t.ts-s.lastQuote>=s.c.refresh)quotes(s,{bid:t.price,ask:t.price,ts:t.ts,kind:'historical-last-trade-proxy'});}
 return {summary:summary(s),state:s};
}

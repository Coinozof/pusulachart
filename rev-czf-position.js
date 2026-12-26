/* REV-CZF paper position lifecycle. Input only closed signal/watch bars.
 * No exchange order placement. The same-candle close is an estimated paper fill;
 * protective stops trigger only on a confirmed close beyond the most recent confirmed HH/LL. */
(function(root,make){const a=make();if(typeof module==='object'&&module.exports)module.exports=a;else root.PusulaRevCzfPosition=a})(globalThis,function(){'use strict';
const fractions=[0,25,50,75];const finite=x=>Number.isFinite(x)&&x>0;
function create(opts={}){const partial=Number(opts.partial??50),fee=Number(opts.fee??.0005),slip=Number(opts.slippage??.0002);if(!fractions.includes(partial)||!Number.isFinite(fee)||fee<0||!Number.isFinite(slip)||slip<0||slip>=1)throw Error('Geçersiz REV-CZF kâr/stop ayarı');return {partial,fee,slip,position:null,trades:[],events:[],realized:0,lastAt:null,peak:0,drawdown:0,previous:{sell:null,buy:null}};}
function fill(side,price,slip,entry){return price*(1+(entry?1:-1)*side*slip);}
function open(s,b,side){const price=fill(side,b.c,s.slip,true);s.position={side,entry:price,entryAt:b.closeTime,signalLow:b.l,signalHigh:b.h,remaining:1,stop:null,watch:null,armedAt:null,armed:false,partialDone:false,net:0,fills:[]};s.events.push({type:'entry',side,at:b.closeTime,price,qty:1});}
function closePart(s,b,price,qty,reason,at){const p=s.position,px=fill(p.side,price,s.slip,false),n=qty*(p.side*(px/p.entry-1)-s.fee*(1+px/p.entry));p.net+=n;p.remaining=Math.max(0,p.remaining-qty);s.realized+=n;const f={type:reason,side:p.side,at,price:px,qty,net:n};p.fills.push(f);s.events.push(f);if(p.remaining<1e-10){s.trades.push({...p,exit:px,exitAt:at,reason,remaining:0});s.position=null;}return n;}
// Shared closed-candle observation used by the native CZF paper runner.
// It returns intent, not a fill. Quote acquisition remains the caller's job.
function addPlan(p,price,free=Infinity){if(!finite(p.qty)||!finite(p.entry)||!finite(price))return null;const margin=Number(p.marginRemaining??p.cardMarginRemaining),lev=Number(p.leverage??(finite(margin)?(p.qty*p.entry)/margin:1));if(!finite(lev)||lev<1-1e-8)return null;const addQty=p.qty,addNotional=addQty*price,addMargin=addNotional/lev;if(addMargin>free+1e-8)return null;return {entry:(p.entry+price)/2,qty:p.qty+addQty,addQty,addNotional,addMargin,marginRemaining:(finite(margin)?margin:p.qty*p.entry/lev)+addMargin,leverage:lev};}
function protection(p){if(Object.hasOwn(p,'revProtectStop'))return {stop:p.stop??null,protect:p.revProtectStop??null};if(!p.revPartialPct)return {stop:p.stop??null,protect:null};let initial=p.entry;for(const f of [...(p.revFills||[])].reverse())if(f.kind==='ADD_REV'&&finite(f.price))initial=2*initial-f.price;const dir=p.side===1||p.side==='LONG'?1:-1,pct=p.cardPolicy?.stopPct,hard=finite(pct)&&finite(initial)?initial*(1-dir*pct/100):null;const old=finite(p.stop)?p.stop:null;return {stop:hard,protect:old!==null&&(hard===null||dir*(old-hard)>1e-8)?old:null};}
function broke(side,close,level){return [1,-1].includes(side)&&finite(close)&&finite(level)&&side*(close-level)<0;}
function reference(p,bar){const k=p.side===1?'revLL':'revHH';if(Object.hasOwn(bar||{},k))return finite(bar[k])?bar[k]:null;return null;}
function tp1Stop(p){const dir=p.side===1||p.side==='LONG'?1:-1,level=dir===1?(p.revSignalLow??p.signalLow):(p.revSignalHigh??p.signalHigh),old=p.revTpStop;if(!finite(level))return finite(old)?old:null;return finite(old)?(dir===1?Math.max(old,level):Math.min(old,level)):level;}
function observe(p,bar,prev,fee=.0005){const dir=p.side,entry=p.entry,key=dir===1?'sellWatch':'buyWatch',trailKey=dir===1?'trendLow':'trendHigh',line=finite(bar?.[key])?bar[key]:null,prior=finite(prev?.[key])?prev[key]:null,trail=finite(bar?.[trailKey])?bar[trailKey]:null;let armed=p.revProtectArmed??finite(protection(p).protect),fixed=finite(p.revTpStop)?p.revTpStop:(p.tp1Done||p.revPartialDone)?tp1Stop(p):null,stop=armed?(finite(fixed)?fixed:reference(p,bar)):null,watch=p.revWatch??null,take=false,stopNow=broke(dir,bar?.c,stop);if(![1,-1].includes(dir)||!finite(entry)||!finite(bar?.c)||bar.confirmed===false)return {stop:protection(p).protect,armed,watch,take,stopNow:false,reverseSide:0};if(stopNow||p.tp1Done||p.revPartialDone)return {stop,armed,watch,take,stopNow,reverseSide:stopNow?-dir:0,tpStop:fixed};
 const active=finite(watch)?(trail??watch):null;
 if(finite(active)&&dir*(bar.c-active)<0){take=dir*(bar.c/entry-1)>fee*(1+bar.c/entry);watch=null;}
 else if(finite(active)&&finite(trail))watch=trail;
 if(!take&&!finite(watch)&&finite(line)&&(finite(trail)||line!==prior)&&dir*(bar.c-line)>0){armed=true;stop=finite(p.revTpStop)?p.revTpStop:reference(p,bar);if(broke(dir,bar.c,stop))stopNow=true;if(finite(trail)||dir*(line-entry)>0)watch=line;}
 return {stop,armed,watch,take,stopNow,reverseSide:stopNow?-dir:0,tpStop:fixed};}
function onBar(s,b){if(!b||b.confirmed===false)return s;const {t,closeTime,o,h,l,c}=b;if(s.lastAt===closeTime)return s;if(!(Number.isFinite(t)&&Number.isFinite(closeTime)&&closeTime>t&&[o,h,l,c].every(finite)&&h>=Math.max(o,c)&&l<=Math.min(o,c)&&(!s.lastAt||t>=s.lastAt)))throw Error('Eksik veya sırasız REV mumu');s.lastAt=closeTime;
 const prior=s.previous,watch={sell:finite(b.sellWatch)?b.sellWatch:null,buy:finite(b.buyWatch)?b.buyWatch:null};let signal=b.long&&!b.short?1:b.short&&!b.long?-1:0;let p=s.position;
 // A stop known on the previous closed candle has priority over any close signal.
 if(p&&p.armed)p.stop=finite(p.revTpStop)?p.revTpStop:reference(p,b);
 if(p&&broke(p.side,c,p.stop)){signal=-p.side;closePart(s,b,c,p.remaining,'stop',closeTime);p=null;}
 // Signal closes remainder then starts new virtual direction. Same-direction label is not a new position.
 if(signal&&p&&signal!==p.side){closePart(s,b,c,p.remaining,'reverse',closeTime);p=null;}
 if(signal&&!p){open(s,b,signal);p=s.position;}
 else if(signal&&p&&signal===p.side&&s.partial===50&&p.partialDone){const price=fill(p.side,c,s.slip,true),qty=p.remaining/p.entry,addCost=qty*price;p.entry=(p.entry+price)/2;p.remaining+=addCost;p.signalLow=l;p.signalHigh=h;p.partialDone=false;p.watch=null;p.entryAtCycle=closeTime;p.fills.push({type:'add',side:p.side,at:closeTime,price,qty:addCost});s.events.push({type:'add',side:p.side,at:closeTime,price,qty:addCost});}
 if(p&&(p.entryAtCycle??p.entryAt)<closeTime&&s.partial>0){const key=p.side===1?'sell':'buy',line=watch[key],oldLine=prior[key],trailKey=p.side===1?'trendLow':'trendHigh',trail=finite(b[trailKey])?b[trailKey]:null,active=finite(p.watch)?(trail??p.watch):null;
  // A known line may disappear on its own invalidating close. Only actual closed-price crossing counts.
  if(!p.partialDone&&finite(active)&&p.side*(c-active)<0){const netIfClosed=p.side*(fill(p.side,c,s.slip,false)/p.entry-1)-s.fee*(1+fill(p.side,c,s.slip,false)/p.entry);if(netIfClosed>0){const qty=Math.min(p.remaining,s.partial/100);closePart(s,b,c,qty,'partial',closeTime);p.partialDone=true;p.watch=null;p.revTpStop=tp1Stop(p);p.stop=p.revTpStop??p.stop;p.armed=true;}else p.watch=null;}
  else if(finite(active)&&finite(trail))p.watch=trail;
  if(p&&!p.partialDone&&!finite(p.watch)&&finite(line)&&(finite(trail)||line!==oldLine)&&p.side*(c-line)>0){
   const stop=finite(p.revTpStop)?p.revTpStop:reference(p,b);p.armed=true;if(broke(p.side,c,stop)){const reverse=-p.side;closePart(s,b,c,p.remaining,'stop_at_arm',closeTime);open(s,b,reverse);p=s.position;}else if(stop!==p.stop){p.stop=stop;p.armedAt=closeTime;if(finite(stop))s.events.push({type:'arm',side:p.side,at:closeTime,price:stop,line});}
   if(p&&(finite(trail)||p.side*(line-p.entry)>0)&&p.entryAt!==closeTime){p.watch=line;s.events.push({type:'watch',side:p.side,at:closeTime,price:line});}
  }
 }
 s.previous=watch;const mark=s.realized+(s.position?s.position.remaining*(s.position.side*(fill(s.position.side,c,s.slip,false)/s.position.entry-1)-s.fee*(1+fill(s.position.side,c,s.slip,false)/s.position.entry)):0);s.peak=Math.max(s.peak,mark);s.drawdown=Math.max(s.drawdown,s.peak-mark);return s;}
const replay=(bars,opts)=>{const s=create(opts);bars.forEach(b=>onBar(s,b));return s;};return {fractions,create,onBar,replay,observe,addPlan,protection,tp1Stop,broke};});

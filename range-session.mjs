// RANGE is a device-local SANAL execution ledger. No account or order transport.
export const MARKET='BINANCE_USDM',FEE=.0007,SLIP=.0005,HOUR=3600000;
const good=n=>Number.isFinite(n)&&n>0;
export const frameMs=frame=>({'2h':2*HOUR,'4h':4*HOUR,'6h':6*HOUR,'8h':8*HOUR,'12h':12*HOUR})[frame];
export const boundary=(frame,at)=>Math.floor(at/frameMs(frame))*frameMs(frame);
export const profileKey=(scope,symbol)=>MARKET+'|'+scope+'|'+symbol;
const pair=x=>{
 const k=String(x?.s??x?.sym??x?.symbol??x).toUpperCase();
 return /^[A-Z0-9]{1,25}USDT\.P$/.test(k)&&(!x?.src||x.src==='bnf')&&(!x?.kind||x.kind==='futures')?k.slice(0,-2):null;
};
export function members(lists,scope){
 const found=(lists||[]).filter(l=>scope==='all_favs'||String(l.id)===scope);
 return [...new Set(found.flatMap(l=>(l.pairs||l.syms||l.items||[]).map(pair)).filter(Boolean))].sort();
}
export function choose(lists,scope,symbol='all'){
 const set=members(lists,scope);
 if(symbol==='all')return set;
 return set.includes(symbol)?[symbol]:[];
}
export const init=()=>({version:1,saved:{},lanes:{},archives:[]});
// Receipts keep their original test identity. Removing members does not alter
// their tested settings or results, but re-adding is not permission to trade.
function selectionOf(sig){
 try{
  const a=JSON.parse(sig);
  if(!Array.isArray(a)||a.length!==9||typeof a[0]!=='string'||typeof a[1]!=='string'||!Array.isArray(a[2])||!a[2].every(s=>typeof s==='string'))return null;
  return {scope:a[0],pair:a[1],symbols:a[2],key:JSON.stringify([a[0],a[1],...a.slice(3)])};
 }catch{return null;}
}
export function sameSelection(a,b){const left=selectionOf(a),right=selectionOf(b);return !!(left&&right&&left.key===right.key);}
export function coversSelection(original,current,allowed){
 const a=selectionOf(original),b=selectionOf(current);
 return !!(a&&b&&a.key===b.key&&b.symbols.length&&b.symbols.every(s=>a.symbols.includes(s)&&allowed.includes(s)));
}
export function currentReceipt(state,signature){
 const target=selectionOf(signature);
 if(!target)return null;
 // A newer test of this same source/settings supersedes older receipts, even
 // if the earlier receipt happened to pass a pair rejected by the new test.
 let newest=null;
 for(const [sig,r] of Object.entries(state.receipts||{})){
  const base=selectionOf(sig);
  if(base?.key!==target.key||!Array.isArray(r?.ids))continue;
  if(!newest||(r.completedAt||0)>=(newest.receipt.completedAt||0))newest={signature:sig,receipt:r,base};
 }
 return newest;
}
export function pruneReceiptMembership(state,lists){
 const receipts={...state.receipts};let changed=false;
 for(const [sig,r] of Object.entries(receipts)){
  const base=selectionOf(sig);
  if(!base||!Array.isArray(r?.ids))continue;
  const allowed=r.symbols??base.symbols,current=new Set(members(lists,base.scope)),keep=allowed.filter(s=>current.has(s));
  if(keep.length!==allowed.length){receipts[sig]={...r,symbols:keep};changed=true;}
 }
 return changed?{...state,receipts}:state;
}
export const eligibleProfile=p=>!!p?.best?.eligible&&(p.best.manual===true||p.best.net>0);
export function sameSetup(l,p){
 return !!(l&&p?.best&&l.profile?.frame===p.best.frame&&l.profile.period===p.best.period&&l.profile.multiplier===p.best.multiplier&&l.initial===p.cash);
}
export function receiptProfiles(state,sig,selectedIds=[]){
 const r=state.receipts?.[sig];if(!Array.isArray(r?.ids))return [];
 const picked=new Set(selectedIds),base=selectionOf(sig),allowed=base?new Set((r.symbols??base.symbols).map(s=>profileKey(base.scope,s))):null;
 return [...new Set(r.ids)].filter(id=>picked.has(id)&&(!allowed||allowed.has(id))).map(id=>state.saved?.[id]).filter(p=>p?.signature===sig&&eligibleProfile(p));
}
export function readyProfileIds(state,sig,selectedIds=[]){
 const plan=state.plans?.[sig],passed=new Map(receiptProfiles(state,sig,selectedIds).map(p=>[profileKey(p.scope,p.symbol),p]));
 if(!Array.isArray(plan?.ids))return [];
 return [...new Set(plan.ids)].filter(id=>{
   const lane=state.lanes?.[id],p=passed.get(id);
   return !!(lane&&!lane.blocked&&!depleted(lane)&&lane.testSignature===sig&&sameSetup(lane,p));
 });
}
// Keep only the winning parameters and their bounded scoring history in storage.
// 2,100 trial rows per pair are transient and remain available for test Excel.
export function compactProfile(profile,signature){
 const {results,...record}=profile;
 return {...record,signature};
}
export function saveReceipt(state,{signature,ids,saved,form,completedAt,rejected={}}){
 const plans={...(state.plans||{})};delete plans[signature];
 const base=selectionOf(signature);
 return {...state,saved,form,plans,receipts:{...(state.receipts||{}),[signature]:{ids:[...new Set(ids)],completedAt,...(base?{symbols:[...base.symbols],rejected}:{})}}};
}
export function buildLane(profile,scope,symbol,cash,at){
 if(!good(cash)||!frameMs(profile.frame)||!Number.isFinite(profile.net)||(!profile.manual&&(profile.net<=0||profile.score==null))||!profile.eligible)throw Error('Geçerli, risksiz test profili gerekli.');
 return {id:profileKey(scope,symbol),scope,symbol,market:MARKET,profile:{...profile},reference:profile.score,
  initial:cash,cash,sessionStart:at,edge:boundary(profile.frame,at),anchor:boundary(profile.frame,at)-72*24*HOUR,
  blocked:false,position:null,ledger:[],version:1};
}
export function removed(lanes,lists){
 const cache=new Map();
 return Object.values(lanes||{}).filter(l=>{
  if(l.blocked)return false;
  if(!cache.has(l.scope))cache.set(l.scope,new Set(members(lists,l.scope)));
  return !cache.get(l.scope).has(l.symbol);
 });
}
export function latchRemoved(state,lists){
 const changes=removed(state.lanes,lists);
 if(!changes.length)return state;
 const lanes={...state.lanes};
 for(const l of changes)lanes[l.id]={...l,blocked:true,removedAt:Date.now()};
 return {...state,lanes};
}
export const depleted=l=>!!l&&!l.position&&Number.isFinite(l.cash)&&l.cash<=0;
export const pending=l=>l.blocked&&!!l.position;
function price(quote,symbol,dir,at,now){
 if(!quote||quote.source!==MARKET||quote.symbol&&quote.symbol!==symbol||!good(quote.bid)||!good(quote.ask)||quote.ask<quote.bid||
 !Number.isFinite(quote.exchangeAt)||!Number.isFinite(quote.receivedAt)||quote.exchangeAt<at||quote.exchangeAt>quote.receivedAt||
 quote.receivedAt>now||now-quote.exchangeAt>15000||now-quote.receivedAt>10000)throw Error(symbol+' · taze fiyat yok, açık işlem korunuyor.');
 return dir===1?quote.ask:quote.bid;
}
export function fundingNet(p,funding,until){
 if(!Array.isArray(funding))throw Error('Fonlama doğrulanamadı.');
 let total=0,prior=-Infinity;
 for(const f of funding){
  const t=+f.fundingTime,r=+f.fundingRate,m=+f.markPrice;
  if(!Number.isFinite(t)||t<=prior||!Number.isFinite(r)||!good(m)||f.symbol&&p.symbol!==f.symbol)throw Error('Fonlama doğrulanamadı.');
  prior=t;if(t>p.entryAt&&t<=until)total-=p.side*p.qty*r*m;
 }
 return total;
}
export function settle(l,data,reason){
 if(!l.position)return l;
 const p=l.position,quote=data.quotes?.[l.symbol],at=quote?.exchangeAt;
 const exit=price(quote,l.symbol,-p.side,Math.max(p.entryAt,l.blocked?l.removedAt:0),data.now);
 const fund=fundingNet(p,data.funding?.[l.symbol],at);
 const exitFee=p.qty*exit*FEE,gross=p.side*p.qty*(exit-p.entry),net=gross-p.entryFee-exitFee+fund,cash=l.cash+net;
 if(!Number.isFinite(cash))throw Error('Kasa hesaplanamadı.');
 const row={...p,exitAt:at,exit,exitPrice:exit,exitFee,fund,funding:fund,gross,net,pnl:net,fees:p.entryFee+exitFee,cashAfter:cash,status:'closed',reason,qty:p.qty,initialQty:p.qty,frame:l.profile.frame,tf:l.profile.frame,sym:l.symbol+'.P',botTag:'GERAR-CZF',testExchange:'bnf'};
 return {...l,position:null,cash,ledger:[...l.ledger,row]};
}
export function advance(l,{event,quote,market,now=Date.now(),allowEntry=true}){
 if(l.blocked||depleted(l))return l; // no restart on depleted capital; deletion has its own close path, no flip
 if(!event||event.at<=l.edge||event.at%frameMs(l.profile.frame)!==0||event.at>now)throw Error('Kapanış zamanı doğrulanamadı.');
 let next={...l,edge:event.at};
 if(l.position&&event.side===-l.position.side){
   next=settle(next,market,'Ters sinyal');
 }
 // If a reversal happened while disconnected, exit only; don't invent a past fill.
 if(!next.position&&event.side&&allowEntry&&!event.exitOnly&&now-event.at<=90000&&good(next.cash)){
   const fill=price(quote,l.symbol,event.side,event.at,now),before=next.cash,qty=before/fill,entryFee=before*FEE,entryAt=quote.exchangeAt;
   next.position={id:l.id+'|'+l.sessionStart+'|'+event.at+'|'+event.side,symbol:l.symbol,side:event.side,qty,initialQty:qty,entry:fill,
    initialMargin:before,before,cashAtEntry:before,entryFee,entryAt,signalAt:event.at,sessionStart:l.sessionStart,
    frame:l.profile.frame,tf:l.profile.frame,sym:l.symbol+'.P',botTag:'GERAR-CZF',testExchange:'bnf',status:'open',market:MARKET};
 }
 return next;
}
export function display(l,mark){
 const closed=l.ledger.map(p=>({...p,side:p.side===1?'AL':'SAT',t:p.exitAt,source:'ai_sim',researchPaper:true}));
 if(!l.position)return closed;
 const p=l.position;
 const value=mark&&Number.isFinite(mark.price)&&Number.isFinite(mark.funding)?p.side*p.qty*(mark.price-p.entry)-p.entryFee-p.qty*mark.price*FEE+mark.funding:null;
 return [...closed,{...p,side:p.side===1?'AL':'SAT',t:null,mark:mark?.price??null,net:value,pnl:value,funding:mark?.funding??null,source:'ai_sim',researchPaper:true,status:'open',reason:l.blocked?'Favoriden çıkarıldı · Kapanış bekliyor':'Açık'}];
}

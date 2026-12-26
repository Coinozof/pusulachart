/* Read-only summaries: never initiate a quote request, trade, or scan. */
(function(root){
'use strict';
const keys=['avwap','czf','alfa','ict'];
const tags={'AVWAP-3X':'avwap','AVWAP-3XG':'avwap','CZF MTF':'czf','ALFA BOT':'alfa'};
const isFiniteNumber=x=>typeof x==='number'&&Number.isFinite(x);
const empty=()=>({open:0,closed:0,long:0,short:0,pnl:0,closedPnl:0,known:true});
function journalSummaries(rows){
 const out=Object.fromEntries(keys.slice(0,3).map(k=>[k,empty()]));
 if(rows==null){for(const s of Object.values(out))s.known=false;return out;}
 const seen=new Set();
 for(const r of rows){
  if(!r||!['ai_sim','ai_sim_mobile'].includes(r.source)||!['open','closed'].includes(r.status))continue;
  let tag=String(r.botTag||'').trim().toUpperCase().replace(/\s+/g,' ').replace(/^AVWAP[ -]+/,'AVWAP-');
  const k=tags[tag];if(!k||/\[Backtest\]/i.test(r.note||''))continue;
  if(r.id!=null){const id=k+':'+r.id;if(seen.has(id))continue;seen.add(id);}
  const s=out[k];
  if(r.status==='closed'){s.closed++;if(isFiniteNumber(r.pnl)&&s.closedPnl!==null)s.closedPnl+=r.pnl;else s.closedPnl=null;continue;}
  s.open++;if(r.side==='LONG')s.long++;else if(r.side==='SHORT')s.short++;
  if(isFiniteNumber(r.pnl)&&s.pnl!==null)s.pnl+=r.pnl;else s.pnl=null;
 }
 return out;
}
function ictSummary(snapshots,portfolio,liveData,regime){
 const s=empty();
 for(const [sym,r] of snapshots){
  const scale=r.cfg.notional/100;
  for(const p of r.ledger){s.closed++;if(isFiniteNumber(p.net)&&s.closedPnl!==null)s.closedPnl+=p.net*scale;else s.closedPnl=null;}
  for(const p of r.opens||(r.open?[r.open]:[])){s.open++;if(p.side===1)s.long++;if(p.side===-1)s.short++;
  if(regime)continue;
  const mark=liveData.get(sym)?.rows?.at(-1)?.[4];
  if(!isFiniteNumber(mark)||!isFiniteNumber(p.remaining)||!isFiniteNumber(p.entry)||!isFiniteNumber(p.fee)||!isFiniteNumber(p.fund)){s.pnl=null;continue;}
  if(s.pnl!==null)s.pnl+=(p.side*p.remaining*(mark-p.entry)+p.fund-p.fee-(r.cfg.fee??.0005)*p.remaining*mark+(p.partialGross||0)-(p.partialFee||0))*scale;}
 }
 if(regime&&s.open)s.pnl=isFiniteNumber(portfolio?.net)&&isFiniteNumber(s.closedPnl)?portfolio.net-s.closedPnl:null;
 return s;
}
const icons={
 avwap:'<path d="M3 17 9 11 13 14 21 5M3 12 9 7 13 10 20 3M3 22 9 16 13 19 21 10"/>',
 czf:'<path d="M3 7h18M3 12h18M3 17h18"/><circle cx="8" cy="7" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="17" r="2"/>',
 alfa:'<path d="m12 3 8 18h-4l-4-10-4 10H4L12 3Z"/><path d="M8 16h8"/>',
 ict:'<path d="M3 18h18M6 14V5m6 12V8m6 6V4M4 9h4m2 3h4m2-5h4"/>'
};
const cells=new Map(),summary=new Map(),phase=new Map();
function draw(k){
 const c=cells.get(k);if(!c)return;
 const s=summary.get(k)||empty(),p=phase.get(k)||'idle',known=s.known!==false;
 const state=p==='active'?'Açık':p==='draining'?'Kapanıyor':p==='waiting'?'Bekliyor':p==='unknown'?'Durum —':'Kapalı';
 const txt=(v)=>known?v:'—', money=v=>isFiniteNumber(v)?(v>0?'+':'')+v.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' $':'—';
 const vals={state,open:txt(s.open),closed:txt(s.closed),long:txt(s.long),short:txt(s.short),pnl:known?money(s.pnl):'—',closedPnl:known?money(s.closedPnl):'—'};
 for(const [name,val] of Object.entries(vals)){if(c[name].textContent!==String(val))c[name].textContent=String(val);}
 c.state.dataset.phase=p;c.pnl.dataset.tone=isFiniteNumber(s.pnl)&&known?(s.pnl>0?'up':s.pnl<0?'down':'neutral'):'neutral';
 c.root.dataset.stale=String(!!s.stale||p==='waiting');
 c.root.title=p==='waiting'?'Kayıtlı çalışma bekliyor; son geçerli test verisi, güncel veri değil.':s.stale?'Son geçerli test verisi; güncel veri eksik.':p==='idle'?'Son kayıtlı test işlemleri; bot kapalı.':'Mevcut test kayıtları ve son hesaplanan açık K/Z; yeni fiyat sorgusu yok.';
}
function setPhase(k,p){phase.set(k,p);draw(k);}
function setJournal(rows){for(const[k,v]of Object.entries(journalSummaries(rows))){summary.set(k,v);draw(k);}}
function setICT(k,s){summary.set(k,s);draw(k);}
function mount(){
 for(const card of document.querySelectorAll('#scBotRows :is([data-radar-bot],[data-research-bot])')){
  const k=card.dataset.researchBot||tags[card.dataset.radarBot];if(!keys.includes(k)||cells.has(k))continue;
  const title=card.querySelector('.radar-bot-titleline'),head=card.querySelector('.radar-bot-head'),name=title?.querySelector('.radar-bot-name'),gear=title?.querySelector('.research-bot-settings');
  if(!name||!gear)continue;
  card.classList.add('pc-summary-card');
  const emblem=card.querySelector('.radar-bot-emblem');if(emblem){emblem.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>';emblem.setAttribute('aria-hidden','true');title.insertBefore(emblem,name);}
  const old=card.querySelector('.radar-bot-state');if(old){old.classList.add('pc-summary-old-state');if(card.dataset.radarBot)setPhase(k,card.dataset.pcSummaryPhase||old.dataset.phase||'unknown');else if(k==='alfa')setPhase(k,gear.classList.contains('alfa-running')?'active':'idle');}
  const status=document.createElement('span');status.className='pc-summary-state';title.insertBefore(status,gear);
  const bar=document.createElement('div');bar.className='pc-bot-summary';bar.innerHTML='<span>Açık <b data-stat="open"></b></span><span>Kapalı <b data-stat="closed"></b></span><span class="pc-summary-long">LONG <b data-stat="long"></b></span><span class="pc-summary-short">SHORT <b data-stat="short"></b></span><span class="pc-summary-pnl">Anlık K/Z <b data-stat="pnl"></b></span><span class="pc-summary-closed-pnl">Kapalı K/Z <b data-stat="closedPnl"></b></span>';
  head.append(bar);const c={root:bar,state:status};for(const n of bar.querySelectorAll('[data-stat]'))c[n.dataset.stat]=n;cells.set(k,c);draw(k);
 }
}
const api={journalSummaries,ictSummary,mount,setPhase,setJournal,setICT,setStale:k=>{const s=summary.get(k)||empty();summary.set(k,{...s,stale:true});draw(k);},resetICT:k=>{summary.set(k,{...empty(),known:false});draw(k);}};
if(typeof module==='object')module.exports=api;
if(root&&root.document){const style=document.createElement('style');style.id='pcRadarSummaryActiveSettings';style.textContent='html #scanProWrap #scBotRows .pc-summary-card .research-bot-settings[aria-expanded=true]{box-shadow:inset 0 0 0 2px var(--pc-ui-accent,var(--accent))!important}html #scanProWrap #scBotRows .pc-summary-card.side-bot-open .legacy-compact-count{display:inline-flex!important}';document.head.append(style);root.pcRadarSummary=api;mount();try{setJournal(root.__pcRadarSummaryRows?.()??null);}catch{}}
})(typeof window==='object'?window:null);

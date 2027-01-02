import {FRAMES,GRID_SIZE,SETTINGS_PER_FRAME,computeGridSize,optimize,rawSignals,stability,scoreChange} from './range-model.mjs?v=1';
import {MARKET,FEE,SLIP,depleted,choose,members,profileKey,init,buildLane,eligibleProfile,sameSetup,sameSelection,currentReceipt,pruneReceiptMembership,compactProfile,receiptProfiles,readyProfileIds,saveReceipt,removed,latchRemoved,pending,boundary,advance,settle,display,fundingNet} from './range-session.mjs?v=2';
import {historical,forward,fundingCoverage} from './range-data.mjs?v=1';
const root=globalThis,$=id=>document.getElementById(id),host=()=>root.__pcIctHost?.(),DAY=86400000,KEY='range';
const fmt=x=>Number.isFinite(x)?x.toLocaleString('tr-TR',{maximumFractionDigits:2,minimumFractionDigits:2}):'—';
const signed=x=>Number.isFinite(x)?(x>0?'+':'')+fmt(x):'—';
const day=t=>new Date(t).toISOString().slice(0,10);
const E=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
// A preset is deliberately a different shape from an execution receipt.
// Keep at most one verified parameter tuple per (list, symbol); a later
// rejection or removal supersedes an earlier result, even after re-adding.
function sourceOf(value){
 if(value==='all_favs')return value;
 if(value?.startsWith('fl:'))return value.slice(3);
 if(/^pair:[A-Z0-9]+USDT$/.test(value))return 'all_favs';
 if(/^one:[^:]+:[A-Z0-9]+USDT$/.test(value)){
   try{return decodeURIComponent(value.split(':')[1]);}catch{}
 }
 return null;
}
function settingsOnly(part,parameters){
 const {scope,frame,period,multiplier,cash,from,to}=part;
 return {scope,frame,period,multiplier,cash,from,to,parameters:parameters.map(({symbol,frame,period,multiplier})=>({symbol,frame,period,multiplier}))};
}
function collectParts(parts,lists){
 const found=[],seen=new Set();
 for(const part of parts){
   const id=sourceOf(part?.scope);if(!id)continue;
   const pair=/^(one|pair):/.test(part.scope)?part.scope.split(':').at(-1):'all';
   const permitted=new Set(choose(lists,id,pair));
   const parameters=part.parameters.filter(p=>{
     const key=profileKey(id,p.symbol);
     if(!permitted.has(p.symbol)||seen.has(key))return false;
     seen.add(key);return true;
   });
   if(parameters.length)found.push(settingsOnly(part,parameters));
 }
 const [first,...groups]=found;
 return first?{...first,groups}:null;
}
export function retainRangePreferences(previous,lists){
 return previous?collectParts([previous,...(previous.groups||[])],lists):null;
}
export function rangePreferences(state,lists,previous){
 const f=state.form;
 if(!f?.scopeValue)return;
 const picks=choose(lists,f.scope,f.pair),ids=picks.map(s=>profileKey(f.scope,s));
 const sig=currentReceipt(state,JSON.stringify([f.scope,f.pair,f.symbols,f.cash,f.frame,f.period,f.multiplier,f.from,f.to]))?.signature;
 const params=rows=>rows.map(({symbol,best})=>({symbol,frame:best.frame,period:best.period,multiplier:best.multiplier}));
 const active=settingsOnly({...f,scope:f.scopeValue},params(receiptProfiles(state,sig,ids)));
 const parts=[active],covered=new Set(ids);
 if(previous){
   // A named profile keeps its own inactive lists; do not import a different
   // layout's local receipts just because it uses the same device.
   for(const part of [previous,...(previous.groups||[])]){
     const id=sourceOf(part.scope);
     parts.push(settingsOnly(part,part.parameters.filter(p=>!covered.has(profileKey(id,p.symbol)))));
   }
 }else{
   // One-time migration of older device preferences. Read validation metadata
   // only here; it must not be serialized into the account or the chart.
   const receipts=Object.entries(state.receipts||{}).reverse().sort((a,b)=>(b[1]?.completedAt||0)-(a[1]?.completedAt||0));
   for(const [key,r] of receipts){
     if(!Array.isArray(r?.ids))continue;
     let spec;try{spec=JSON.parse(key);}catch{continue;}
     if(!Array.isArray(spec)||spec.length!==9)continue;
     const [id,pair,symbols,cash,frame,period,multiplier,from,to]=spec;
     if(typeof id!=='string'||typeof pair!=='string'||!Array.isArray(symbols))continue;
     const available=[];
     for(const symbol of symbols){
       const k=profileKey(id,symbol);
       if(!covered.has(k))available.push(k);
       covered.add(k);
     }
     if(!available.length)continue;
     const scope=pair==='all'?(id==='all_favs'?id:'fl:'+id):(id==='all_favs'?'pair:'+pair:'one:'+encodeURIComponent(id)+':'+pair);
     parts.push({scope,cash,frame,period,multiplier,from,to,parameters:params(receiptProfiles(state,key,available))});
   }
 }
 return collectParts(parts,lists);
}
function mount(){
 if(!root.__pcUnifiedSettingsEnabled||$('rangeBotCard')||!$('scBotRows'))return;
 const card=E('section',null,'radar-bot research-bot-card pc-summary-card');card.id='rangeBotCard';card.dataset.botPalette='royal-violet-luxury';card.style.setProperty('--bot-card-head','#EDE9FE');card.style.setProperty('--bot-card-head-ink','#1e302d');
 card.innerHTML='<div class="radar-bot-head"><div class="radar-bot-titleline"><span class="radar-bot-emblem" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 8h7l3 8h6M4 4h16M4 20h16"/></svg></span><strong class="radar-bot-name">GERAR-CZF Bot</strong><span id="rangeBadge" class="pc-summary-state">Kapalı</span><button type="button" id="rangeSettings" class="research-bot-settings" aria-expanded="false" aria-controls="rangeBody" title="Ayarlar" aria-label="Ayarlar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M19 5l-2 2"/><circle cx="12" cy="12" r="8"/></svg></button></div><div class="pc-bot-summary"></div></div><div class="radar-bot-body"><div id="rangeBody" class="sc-ai-perf-panel" hidden><div class="alfa-scope-bar"></div><div class="range-paper-note">Binance USD-M · SANAL · 1× · AVWAP yok</div><div class="range-grid"><label>Favori listesi<select id="rangeList" class="sel"></select></label><label>Parite<select id="rangePair" class="sel"></select></label><label>Test başlangıcı<input id="rangeFrom" type="date" class="inp"></label><label>Test bitişi<input id="rangeTo" type="date" class="inp"></label><label>Parite başına kasa ($)<input id="rangeCash" type="number" min="1" value="100" class="inp"></label><label>Strateji<b>2/4/6/8/12 saat · 2.100 kombinasyon</b></label></div><div class="range-actions"><button type="button" id="rangeTest" class="sc-ai-perf-btn">TEST ET</button><button type="button" id="rangeCancel" class="sc-ai-perf-btn" hidden>TESTİ DURDUR</button><button type="button" id="rangeSave" class="sc-ai-perf-btn pc-save">KAYDET</button><button type="button" id="rangeStart" class="sc-ai-perf-btn pc-start">BOTU BAŞLAT</button><button type="button" id="rangeStop" class="sc-ai-perf-btn pc-stop">BOTU DURDUR</button><button type="button" id="rangeExcel" class="sc-ai-perf-btn">EXCEL</button><button type="button" id="rangeClose" class="sc-ai-perf-btn">AÇIKLARI KAPAT</button><button type="button" id="rangeHistory" class="sc-ai-perf-btn">GEÇMİŞ İŞL.</button><button type="button" id="rangeHistoryExcel" class="sc-ai-perf-btn">GEÇMİŞ EXCEL</button><button type="button" id="rangeAlarm" class="sc-ai-perf-btn">ALARM</button></div><p id="rangeStatus" role="status" aria-live="polite"></p><p class="range-paper-note">Kapanmış mum · AL/SAT · ters sinyalde kapanış. Test: komisyon yön başına %0,07, kayma %0,05, gerçek fonlama. Sanal ileri dolum: taze alış/satış. Testte mum içindeki kaybı 1× kasayı tüketen aday elenir; bu tasfiye simülasyonu değildir. İstikrar (0–5) = 2,5 × (kazanan oranı + pozitif net getiri / mutlak net getiri); en az 5, en çok 20 kapanış. Referans sabit; yeni gerçekleşmiş kapanışlardan sonra güncellenir. Favoriden silme onayı açık işlemi kapatır; veri eksikse kapanış bekler. Tekrar eklemek kendiliğinden başlatmaz.</p><div class="range-scroll"><table id="rangeProfiles"><thead><tr><th>Parite</th><th>Profil</th><th>Kapanan net</th><th>Referans</th><th>Güncel</th><th>Sapma %</th><th>Puan Δ</th><th>Son hareket</th><th>Gerçekleşen kasa</th><th>Durum</th></tr></thead><tbody></tbody></table></div><div id="rangeHistoryBody" class="range-scroll" hidden></div><div id="rangeAlarmBody" hidden></div></div></div>';
 $('scBotRows').insertBefore(card,$('scBotRows').querySelector('#scAiBridgeBtn')||null);
 const style=E('style');
 style.textContent='#rangeBody{max-width:100%;min-width:0;box-sizing:border-box}#rangeBody .range-scroll{max-width:100%;overflow:auto;margin:6px 0}#rangeBody table{border-collapse:collapse;font-size:10px;width:100%;white-space:nowrap}#rangeBody th,#rangeBody td{padding:4px;border:1px solid var(--line,#bdc7c4);text-align:right}#rangeBody :is(th,td):first-child{text-align:left}#rangeBody [data-tone=up]{color:#168345;font-weight:800}#rangeBody [data-tone=down]{color:#c52b38;font-weight:800}#rangeBody .range-paper-note{font-size:10px;line-height:1.4}#rangeBody .range-install-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin:5px 0}#rangeBody .range-install-tools button{min-width:0;height:auto;white-space:normal}#rangeBody [data-save-warning=true] span{font-size:18px!important;font-weight:900!important;color:#b91c1c!important;line-height:1.25!important}';

 document.head.append(style);
 let syncManualUI=()=>{},profileHint=null;
 const runtime=root.PusulaPaperRuntime.create(KEY),cache=new Map(),read=()=>runtime.load();
 let state=read()??init(),draft=null,job=null,scan=null,running=false,starting=false,closing=false,quotes={},message='Liste veya parite seç. Tarih aralığını ve isteğe bağlı ayarları belirle. Test Et → Kaydet → Botu Başlat.',highlightStatus=false,draftSaved=false,lastMarks=0,lastPending=0,view=null,scopeValue='',selectedFrame='all',manualPeriod='',manualMultiplier='',manualPeriodBad=false,manualRangeBad=false,activeIds=new Set(),lastMembersKey='',jobMembers=null;
 if(!runtime.isCurrent())card.hidden=true;
 const own=()=>runtime.isCurrent()&&!card.hidden,lists=()=>host()?.favLists||[];
 const scope=()=>!scopeValue?'':scopeValue.startsWith('fl:')?scopeValue.slice(3):scopeValue.startsWith('one:')?decodeURIComponent(scopeValue.slice(4).split(':')[0]):'all_favs';
 const pair=()=>scopeValue.startsWith('one:')?scopeValue.slice(4).split(':')[1]:scopeValue.startsWith('pair:')?scopeValue.slice(5):'all';
 const selected=()=>choose(lists(),scope(),pair()),frames=()=>selectedFrame==='all'?FRAMES:[selectedFrame];
 const rows=()=>Object.values(state.lanes).flatMap(l=>display(l,Date.now()-(quotes[l.id]?.at??0)<90000?quotes[l.id]:null)).concat(state.archives||[]);
 function summaryRows(){
   const device=host()?.journalOwner?.(),mobile=!!root.__pcPaperContext?.()?.mobile;
   if(!device)return null;
   return rows().map(p=>{
     const side=p.side==='AL'?1:-1,id=['research',KEY,device,p.sessionStart,p.symbol,p.entryAt,side].join(':')+':card3:'+encodeURIComponent(p.id);
     return {...p,id,side:side===1?'LONG':'SHORT',source:mobile?'ai_sim_mobile':'ai_sim',runDevice:mobile?'mobile':'desktop',quote:'USDT',researchPaper:true};
   });
 }
 function checkpointError(){
  const reason=runtime.checkpointIssue?.();
  const detail={
   quota:'Tarayıcıda yer yetersiz. Testi Excel’e indirin. Yer açılınca tekrar Kaydet’e basın.',
   changed:'Başka bir sekme kaydı değiştirdi. Testi Excel’e indirin; güncel kayıtla devam edin.',
   unavailable:'Tarayıcı depolamasına erişilemiyor. Testi Excel’e indirin.',
   profile:'Profil değişti. Doğru hesabı kontrol edin.',
   verify:'Kayıt doğrulanamadı. Testi Excel’e indirin ve tekrar deneyin.',
   invalid:'Sanal kayıt okunamadı. Mevcut veriler silinmedi.'
  };
  return Error('Kayıt yapılamadı: '+(detail[reason]||'Önceki sanal durum korunuyor.'));
 }
 const persist=next=>{
  if(!own()||!runtime.save(next,false))throw checkpointError();
  state=next;
 };
 const busy=()=>running||starting||closing||!!job;
 const canSet=()=>!busy()&&own();
 const options=(el,entries,old)=>{const sig=JSON.stringify(entries);if(el.dataset.options!==sig){el.replaceChildren(...entries.map(([v,t])=>{const op=E('option',t);op.value=v;return op}));el.dataset.options=sig;}if(old&&entries.some(([v])=>v===old))el.value=old;};
 function reconcileSelect(){
  const l=$('rangeList'),p=$('rangePair'),sl=lists();
  options(l,[['all_favs','Tüm Favoriler'],...sl.map(x=>[String(x.id),String(x.name||x.id)])],l.value);
  options(p,[['all','Tüm uygun vadeli pariteler'],...members(sl,l.value).map(s=>[s,s+'.P'])],p.value);
 }
 const period=()=>manualPeriodBad?NaN:manualPeriod.trim()===''?null:Number(manualPeriod);
 const multiplier=()=>manualRangeBad?NaN:manualMultiplier.trim()===''?null:Number(manualMultiplier);
 const validParams=()=> (period()===null||Number.isSafeInteger(period())&&period()>=1)&&(multiplier()===null||Number.isFinite(multiplier())&&multiplier()>=.1&&Math.abs(multiplier()*10-Math.round(multiplier()*10))<1e-7);
 const eligible=eligibleProfile;
 const config=()=>({scope:scope(),pair:pair(),symbols:selected(),cash:Number($('rangeCash').value),frame:selectedFrame,period:period(),multiplier:multiplier(),from:$('rangeFrom').value,to:$('rangeTo').value});
 const signature=c=>JSON.stringify([c.scope,c.pair,c.symbols,c.cash,c.frame,c.period,c.multiplier,c.from,c.to]);
 const configKey=()=>signature(config());
 const validDraft=()=>!!(validParams()&&draft&&sameSelection(draft.signature,configKey())&&draft.symbols.some(s=>selected().includes(s)));
 const savedReceipt=()=>validParams()?currentReceipt(state,configKey()):null;
 const receipt=()=>savedReceipt()?.receipt??null;
 const receiptSig=()=>savedReceipt()?.signature??null;
 const covered=()=>{const r=savedReceipt();if(!r)return [];
  return selected().filter(s=>{
   if(!(r.receipt.symbols??r.base.symbols).includes(s))return false;
   const id=profileKey(scope(),s),p=state.saved[id];
   return !r.receipt.ids.includes(id)||p?.signature===r.signature&&eligible(p);
  });
 };
 const untested=()=>selected().filter(s=>!covered().includes(s));
 const selectedIds=()=>selected().map(s=>profileKey(scope(),s));
 const matches=()=>validParams()?receiptProfiles(state,receiptSig(),selectedIds()):[];
 const savedProfiles=()=>validDraft()&&!draftSaved?[]:matches().filter(p=>eligible(p)&&(selectedFrame==='all'||p.best.frame===selectedFrame));
 const draftCanSave=()=>validDraft()&&(draft.profiles.some(eligible)||(draft.incremental&&matches().length>0));
 const validTest=()=>validParams()&&!!selected().length&&(validDraft()&&!draftSaved?draftCanSave():matches().length>0);
 const readyIds=()=>validParams()?readyProfileIds(state,receiptSig(),selectedIds()):[];
 const canTest=()=>own()&&!starting&&!closing&&!job&&(!running||untested().length>0&&(!validDraft()||draftSaved));
 const canSave=()=>own()&&!starting&&!closing&&!job&&draftCanSave()&&(!running||draft.incremental&&!draftSaved);
 const passText=(n,tested,total=selected().length)=>n+'/'+total+' uygun profil.'+(n<tested?' '+(tested-n)+' parite uygun değil; yalnız uygun pariteler kullanılacak.':'')+(tested<total?' '+(total-tested)+' parite test bekliyor.':'');
 function selectionMessage(){
   if(!scopeValue||!selected().length)return 'Liste veya parite seç.';
   if(!validParams())return 'Periyot en az 1 tam sayı, Range en az 0,1 ve 0,1 adımlı olmalı. Otomatik için alanı tamamen boş bırakın.';
   if(validDraft()&&!draftSaved){
    const passed=draft.profiles.filter(eligible).length+(draft.incremental?matches().length:0),tested=draft.symbols.length+(draft.incremental?covered().length:0);
    if(passed)return 'Test tamamlandı. Kaydet, ardından '+(running?'mevcut bot çalışmaya devam eder.':'botu başlat.')+' · '+passText(passed,tested);
    return 'Kaydedilebilir profil yok; ret nedenleri tabloda.';
   }
   if(matches().length)return (running?'Sanal bot çalışıyor.':'Kayıtlı test ve ayarlar hazır. Botu Başlat.')+' · '+passText(matches().length,covered().length);
   if(running)return 'Sanal bot açık. Yeni pariteler test bekliyor.';
   if(draft||Object.keys(state.receipts||{}).length)return 'Liste üyeleri veya test ayarları değişti ya da uygun profil yok. Geçmişi test et.';
   return 'Tarih aralığını ve isteğe bağlı ayarları belirle. Test Et → Kaydet → Botu Başlat.';
 }
 function selectionChanged(){
   draft=null;draftSaved=false;lastMembersKey=JSON.stringify(selected());
   message=selectionMessage();highlightStatus=false;view?.clearError?.();refresh();
 }
 function score(l,p){
   const history=l?.profile.history||p?.best?.history||[];
   const ref=l?.reference??p?.best?.score??null;
   const now=l?.ledger.length?stability({closed:[...history,...l.ledger],cash:l.initial}).score:ref;
   const prev=l?.ledger.length>1?stability({closed:[...history,...l.ledger.slice(0,-1)],cash:l.initial}).score:ref;
   return {ref,now:(l?.ledger.length?now:null),...scoreChange(ref,l?.ledger.length?now:null),movement:l?.ledger.length?scoreChange(prev,now):{points:null,tone:'neutral'}};
 }
 function table(){
  const records=new Map();
  for(const p of Object.values(state.saved)) if(p.scope===scope())records.set(profileKey(p.scope,p.symbol),p);
  const approvedSymbols=new Set(matches().map(p=>p.symbol)),coveredSymbols=new Set(covered()),rejected=receipt()?.rejected||{},picked=new Set(selected());
  for(const symbol of picked){
   if(!coveredSymbols.has(symbol))records.set(profileKey(scope(),symbol),{scope:scope(),symbol,best:null,waiting:true});
   else if(!approvedSymbols.has(symbol))records.set(profileKey(scope(),symbol),{scope:scope(),symbol,best:null,reason:rejected[symbol]||'Yetersiz/kârsız'});
  }
  if(validDraft())for(const p of draft.profiles)records.set(profileKey(p.scope,p.symbol),p);
  for(const l of Object.values(state.lanes))if(!records.has(l.id))records.set(l.id,{symbol:l.symbol,scope:l.scope,best:l.profile});
  const tbody=$('rangeProfiles').tBodies[0],frag=document.createDocumentFragment();
  for(const [id,p] of records){const l=state.lanes[id],b=l?.profile??p.best,s=score(l,p),tr=E('tr');
   const vals=[p.symbol+'.P',b?b.frame+' · '+b.period+'/'+b.multiplier+(b.manual?' · Elle':''):'—',b?fmt(b.net):'—',fmt(s.ref),fmt(s.now),Number.isFinite(s.percent)?signed(s.percent)+'%':'—',signed(s.points),signed(s.movement.points),
    l?fmt(l.cash)+'$':'—',depleted(l)?'Bakiye tükendi · giriş kapalı':l?.blocked?(l.position?'Kapanış bekliyor':'Listeden çıkarıldı'):l?(running&&activeIds.has(l.id)?'Çalışıyor':'Kurulu')+(p.best&&(p.best.frame!==l.profile.frame||p.best.period!==l.profile.period||p.best.multiplier!==l.profile.multiplier)?' · Yeni aday '+p.best.frame+' '+p.best.period+'/'+p.best.multiplier:''):p.best?'Test / saklanan':'Uygun değil: '+(p.reason||'Yetersiz/kârsız')];
   if(p.scope===scope()&&!picked.has(p.symbol)&&!l?.position)vals[9]='Listede değil / eski kayıt';
   else if(p.scope===scope()&&!p.best){vals[1]='—';vals[2]='—';vals[9]=(p.waiting?'Test bekliyor':'Uygun değil: '+(p.reason||'Yetersiz/kârsız'))+(l?.position?' · Açık sanal işlem korunuyor':'');}
   const hint=p.scope===scope()&&picked.has(p.symbol)&&profileHint?.get(id);
   // Account preferences are display-only if the operator has no matching
   // local test. Never invent or edit eligibility, receipts, or the ledger.
   if(hint&&!validDraft()){
     const saved=hint.frame+' · '+hint.period+'/'+hint.multiplier;
     if(!p.best&&!l&&p.waiting){
       vals[1]=saved;
       vals[9]='Profil ayarı · Bu cihazda test gerekli · Ayarlı tutar: '+fmt(hint.cash)+'$ · '+hint.from+' / '+hint.to;
     }else if(b&&(b.frame!==hint.frame||b.period!==hint.period||b.multiplier!==hint.multiplier)){
       vals[9]+=' · Profil: '+saved+' · Yerel kayıt ayrı';
     }
   }
   vals.forEach((v,i)=>{const td=E('td',v);if(i===4||i===5||i===6)td.dataset.tone=s.tone;if(i===7)td.dataset.tone=s.movement.tone;tr.append(td)});frag.append(tr);
  }
  tbody.replaceChildren(frag);
 }
 function updateChart(sync=false){
   const ledger=[],openPositions=[];
   for(const l of Object.values(state.lanes)){
    const ownLedger=l.ledger.map(p=>({...p,cardPolicy:true,tf:p.frame})),ownOpen=[];
    ledger.push(...ownLedger);
    if(l.position){const p=l.position,mark=Date.now()-(quotes[l.id]?.at??0)<90000?quotes[l.id]:null;ownOpen.push({...p,cardPolicy:true,tf:p.frame,mark:mark?.price,pnl:mark?display(l,mark).at(-1).pnl:null,net:mark?display(l,mark).at(-1).net:null});}
    openPositions.push(...ownOpen);
    if(sync)root.__pcSyncResearchJournal?.(KEY,{ledger:ownLedger,openPositions:ownOpen},l.sessionStart);
   }
   ledger.push(...(state.archives||[]).filter(p=>p.status==='closed').map(p=>({...p,side:p.side==='AL'?1:-1,cardPolicy:true,tf:p.frame})));
   root.__pcResearchBotResult?.(KEY,{ledger,openPositions},false);
   root.PusulaPremiumBotSummary?.refreshAll();
 }

 function refresh(){
  if(!own())return;
  reconcileSelect();
  $('rangeBadge').textContent=running?'Açık':Object.values(state.lanes).some(pending)?'Bekliyor':'Kapalı';
  $('rangeStatus').textContent=message;
  for(const id of ['rangeList','rangePair','rangeFrom','rangeTo','rangeCash'])$(id).disabled=busy();
  $('rangeTest').disabled=!canTest()||!selected().length;$('rangeCancel').hidden=!job;
  $('rangeSave').disabled=!canSave();
  $('rangeStart').disabled=busy();
  $('rangeStop').disabled=!running&&!starting;
  $('rangeClose').disabled=!!job||closing||!Object.values(state.lanes).some(l=>l.position);
  $('rangeExcel').disabled=!!job||!Object.keys(state.saved).length&&!draft;
  $('rangeHistoryExcel').disabled=!rows().length;
  table();if(!$('rangeHistoryBody').hidden)renderHistory();view?.refresh();syncManualUI();root.PusulaPremiumBotSummary?.refreshAll();
 }
 function status(s,highlight=false){message=s;highlightStatus=highlight;refresh();}
 function renderHistory(){
  const data=rows(),table=E('table'),thead=E('thead'),h=E('tr'),body=E('tbody');
  for(const v of ['Bot','Parite','Zaman','Yön','Giriş','TP','Çıkış','Kasa','Net K/Z'])h.append(E('th',v));thead.append(h);
  const dt=t=>Number.isFinite(t)?new Date(t).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'}):'—';
  for(const p of data.sort((x,y)=>(y.exitAt??y.entryAt)-(x.exitAt??x.entryAt))){
   const row=E('tr');for(const v of ['GERAR-CZF',p.symbol+'.P',p.frame,p.side,dt(p.entryAt)+' · '+p.entry,'—',dt(p.exitAt)+' · '+(p.exit??'—'),fmt(p.cashAfter),fmt(p.pnl??p.net)])row.append(E('td',v));body.append(row);
  }
  table.append(thead,body);$('rangeHistoryBody').replaceChildren(table);
 }
 async function runTest(){
  if(!canTest())return;
  membership();
  const cfg=config(),incremental=!!receipt()&&untested().length>0,testSignature=signature(cfg),symbols=incremental?untested():cfg.symbols,s=cfg.scope,p=cfg.pair,cash=cfg.cash,from=Date.parse(cfg.from+'T00:00:00Z'),until=Math.min(Date.parse(cfg.to+'T00:00:00Z')+DAY,boundary(selectedFrame==='all'?'12h':selectedFrame,Date.now()));
  if(!scopeValue||!symbols.length){status('Liste veya parite seç.');return;}
  if(!validParams()){status('Periyot en az 1 tam sayı, Range en az 0,1 ve 0,1 adımlı olmalı.');return;}
  if(!symbols.length||!(cash>0)||!(until-from>=2*DAY)){status('Geçerli tarih, pozitif kasa ve uygun Binance vadeli parite seçin.');return;}
  const ctrl=job=new AbortController(),signal=ctrl.signal,profiles=[],requestedFrames=[...frames()],gridCount=computeGridSize({frames:requestedFrames,period:cfg.period,multiplier:cfg.multiplier});draft=null;draftSaved=false;jobMembers={scope:s,symbols:new Set(symbols)};status('Test başladı · Geçmiş veri ve tarihler doğrulanıyor.');
  try{
   for(const symbol of symbols){
    signal.throwIfAborted();
    try{
     const progress=(q,phase)=>{if(signal.aborted||!own())return;const t='Parite '+(profiles.length+1)+'/'+symbols.length+' · '+symbol+'.P · %'+Math.floor((profiles.length+q)*100/symbols.length)+' · '+gridCount+' kombinasyon · '+phase;message=t;$('rangeStatus').textContent=t;view?.progress(t);};
     progress(0,'Kapanmış mumlar alınıyor');
     const tape=await historical({host:host(),symbol,from,until,frames:requestedFrames,signal,progress});
     progress(.7,'Kombinasyonlar test ediliyor');await new Promise(r=>setTimeout(r,0));signal.throwIfAborted();
     const result=await optimize({...tape,from,until,cash,fee:FEE,slip:SLIP,frames:requestedFrames,period:cfg.period,multiplier:cfg.multiplier,signal,onProgress:q=>progress(.7+.3*q,'Kombinasyonlar test ediliyor')});
     signal.throwIfAborted();
     profiles.push({scope:s,symbol,signature:testSignature,selectedFrame:cfg.frame,selectedPeriod:cfg.period,selectedMultiplier:cfg.multiplier,best:result.best,results:result.rows,from,until,cash,reason:result.best?null:result.rows.length&&result.rows.every(r=>r.exhausted)?'Bakiye tükendi · yeni emir yok':'Uygun veya yeterli kapanış yok',proxyCount:tape.proxyCount});
    }catch(e){if(signal.aborted)throw e;profiles.push({scope:s,symbol,signature:testSignature,selectedFrame:cfg.frame,selectedPeriod:cfg.period,selectedMultiplier:cfg.multiplier,best:null,results:[],from,until,cash,reason:e.message});}
   }
   if(!own()||signal.aborted)return;
   const stillThere=new Set(members(lists(),s)),retained=symbols.filter(x=>jobMembers.symbols.has(x)&&stillThere.has(x));
   draft={scope:s,pair:p,cash,symbols:retained,profiles:profiles.filter(row=>retained.includes(row.symbol)),signature:testSignature,incremental};
   status(selectionMessage(),draftCanSave());
  }catch(e){status(signal.aborted?'Test durduruldu; daha önce kaydedilmiş ayarlar korundu.':e.message);}
  finally{job=null;jobMembers=null;refresh();}
 }
 function saveProfiles(){
  return runtime.saveRangeProfiles(commitProfiles);
 }
 function commitProfiles(){
  if(!own()||starting||closing||job)throw Error('Kayıt yapılamadı: bot durumu değişti.');
  membership();
  if(!canSave())throw Error('ÖNCE GEÇMİŞİ TEST ET');
  const cfg=config(),tested=new Set(draft.incremental?covered():[]),picks=new Set(cfg.symbols),profiles=new Map();
  // A new member's test augments this exact setup, not the other active lanes.
  // A full retest instead supersedes the previous approval and rejection list.
  if(draft.incremental){
   const reasons=receipt()?.rejected||{};
   for(const symbol of tested)profiles.set(symbol,{scope:cfg.scope,symbol,best:null,reason:reasons[symbol]||'Yetersiz/kârsız'});
   for(const p of matches())profiles.set(p.symbol,p);
  }
  for(const p of draft.profiles)if(picks.has(p.symbol)){profiles.set(p.symbol,p);tested.add(p.symbol);}
  const sig=signature({...cfg,symbols:[...tested].sort()}),saved={...state.saved},ids=[],rejected=Object.create(null);
  for(const p of profiles.values()){
    if(eligible(p)){const id=profileKey(p.scope,p.symbol);saved[id]=compactProfile(p,sig);ids.push(id);}
    else rejected[p.symbol]=p.reason||'Yetersiz/kârsız';
  }
  if(!ids.length)throw Error('Kaydedilebilir profil yok; ret nedenleri tabloda.');
  const completedAt=Math.max(Date.now(),...Object.values(state.receipts||{}).map(r=>(r.completedAt||0)+1));
  let next=saveReceipt(state,{signature:sig,ids,saved,form:{...cfg,scopeValue},completedAt,rejected});
  const enabled=new Set(activeIds),at=Date.now(),skipped=[];
  if(running){
   const lanes={...state.lanes},archives=[...(state.archives||[])],newIds=new Set(draft.profiles.filter(eligible).map(p=>profileKey(p.scope,p.symbol)));
   // Keep every open position, trade history, current balance, and signal
   // anchor of existing lanes. Only add lanes whose new test was just saved.
   for(const id of ids){
    const p=saved[id],lane=lanes[id],same=sameSetup(lane,p);
    if(enabled.has(id)){if(!same||lane.blocked||depleted(lane))throw Error('Çalışan profil değiştirilemez. Önce botu durdurun.');lanes[id]={...lane,testSignature:sig};continue;}
    if(!newIds.has(id))continue;
    if(lane?.position&&(lane.blocked||!same)||depleted(lane)){skipped.push(p.symbol+'.P');continue;}
    if(same)lanes[id]={...lane,testSignature:sig,blocked:false,removedAt:null,...(!lane.position?{edge:boundary(lane.profile.frame,at)}:{})};
    else {if(lane)archives.push(...display(lane));lanes[id]={...buildLane(p.best,p.scope,p.symbol,p.cash,at),testSignature:sig};}
    enabled.add(id);
   }
   next={...next,lanes,archives,plans:{...next.plans,[sig]:{ids:[...enabled].filter(id=>ids.includes(id)),installedAt:at}}};
  }
  persist(next);
  if(running){activeIds=new Set([...enabled].filter(id=>ids.includes(id)&&!state.lanes[id]?.blocked));updateChart(false);}
  draftSaved=true;
  status('Ayarlar kaydedildi. '+(running?'Mevcut bot çalışıyor.':'Botu başlat.')+' · '+passText(ids.length,tested.size)+(skipped.length?' Açık işlemi/bakiyesi nedeniyle eklenmedi: '+skipped.join(', '):''));
 }
 function prepareInstall(replaced){
  if(!validTest())throw Error('ÖNCE GEÇMİŞİ TEST ET');
  const sig=receiptSig(),lanes={...state.lanes},arch=[...(state.archives||[])],at=Date.now(),ids=[];
  for(const p of savedProfiles()){
   const id=profileKey(p.scope,p.symbol),l=lanes[id],same=sameSetup(l,p);
   if(l?.position&&(!same||l.blocked))continue;
   if(same){lanes[id]={...l,testSignature:sig,...(l.blocked?{blocked:false,removedAt:null,edge:boundary(l.profile.frame,at)}:{})};ids.push(id);continue;}
   if(l){arch.push(...display(l));replaced.push(id);}
   lanes[id]={...buildLane(p.best,p.scope,p.symbol,p.cash,at),testSignature:sig};ids.push(id);
  }
  if(!ids.length)throw Error('Geçerli kayıt bulunamadı. Açık veya geçersiz profiller değiştirilmedi.');
  const plans={...(state.plans||{}),[sig]:{ids,installedAt:at}};
  return {...state,lanes,plans,archives:arch,form:{...config(),scopeValue}};
 }

 function membership(){
  if(!own()||!Array.isArray(host()?.favLists))return;
  const current=lists();
  // Keep tested subsets when a list shrinks, even before the first save.
  // Removing then re-adding a symbol never restores its old permission.
  if(jobMembers){const remain=new Set(members(current,jobMembers.scope));for(const sym of jobMembers.symbols)if(!remain.has(sym))jobMembers.symbols.delete(sym);}
  if(draft){const remain=new Set(members(current,draft.scope)),symbols=draft.symbols.filter(sym=>remain.has(sym));
   if(symbols.length!==draft.symbols.length)draft={...draft,symbols,profiles:draft.profiles.filter(p=>remain.has(p.symbol))};
  }
  const before=state,next=latchRemoved(pruneReceiptMembership(state,current),current);
  if(next!==before){
   // Latch synchronously, even if storage failed. Keep all histories and
   // explicitly fail closed: a removed member cannot reopen from old results.
   try{persist(next);}catch(e){
    state=next;draft=null;draftSaved=false;stop();
    status('Favori değişikliği kaydedilemedi; bot durduruldu. '+e.message,true);return;
   }
  }
  const key=JSON.stringify(selected()),changed=key!==lastMembersKey;
  lastMembersKey=key;
  if(next.lanes!==before.lanes)status('Favoriden çıkarılan pariteye yeni AL/SAT yasak. Açık işlem taze veride kapatılacak.');
  else if(changed&&!job&&!starting&&!closing){view?.clearError?.();status(selectionMessage(),validDraft()&&!draftSaved);}
  for(const id of activeIds)if(state.lanes[id]?.blocked)activeIds.delete(id);
 }
 root.__pcRangeConfirmFavoriteChange=nextLists=>{
   if(!own())return true;
   const targets=removed(state.lanes,nextLists);
   if(!targets.length)return true;
   const names=targets.map(l=>l.symbol+'.P'+(l.position?' (açık sanal işlem)':'')).join(', ');
   return root.confirm((running?'Bu parite için çalışan bot vardır.':'Bu parite için kurulu bot vardır.')+' '+names+'\nSilmek istediğinizden emin misiniz? Açık sanal pozisyonlar güncel market fiyatından kapatılacak; veri yoksa kapanış bekleyecek. Yeni işlemler açılmayacak.');
 };
 root.__pcRangeFavoriteChanged=()=>{membership();if(own()&&Array.isArray(host()?.favLists))view?.pruneProfile?.();if(!scan&&Object.values(state.lanes).some(pending))void tick();};
 async function closeLane(l,ctrl,reason){
   const data=await root.PusulaPaperMarketCloseData.fetchData(host(),[l.symbol],l.position.entryAt,ctrl.signal);
   ctrl.signal.throwIfAborted();if(!own())return;
   membership();const now=state.lanes[l.id];if(!now?.position||now.position.id!==l.position.id)return;
   fundingCoverage(l.symbol,data.funding[l.symbol],now.position.entryAt,data.now);
   const out=settle(now,data,reason),next={...state,lanes:{...state.lanes,[l.id]:out}};
   persist(next);delete quotes[l.id];updateChart(true);
 }
 function stop(){
  running=starting=false;activeIds.clear();scan?.abort();runtime.unlock();status('Durduruldu. Açık işlemler korunur; favoriden çıkarılanlar kapanış bekler.');
 }
 async function tick(){
  if(!own()||scan||closing||job&&!running||navigator.onLine===false||document.hidden&&root.__pcPaperContext?.()?.mobile)return;
  const ctrl=scan=new AbortController(),sig=ctrl.signal;
  const live=()=>own()&&!sig.aborted&&scan===ctrl;
  const liveStatus=(msg,highlight=false)=>{if(!job&&(!validDraft()||draftSaved))status(msg,highlight);else refresh();};
  try{
   membership();
   const execute=async verify=>{
    for(const l of Object.values(state.lanes).filter(pending)){
     try{verify?.();if(live())await closeLane(l,ctrl,'Favoriden çıkarıldı');}
     catch(e){if(live())liveStatus(l.symbol+' · Kapanış bekliyor: '+e.message);}
    }
   };
   if(Object.values(state.lanes).some(pending)){if(running)await execute();else await runtime.withStoppedLock(execute);}
   if(!running||!live())return;
   for(const id of Object.keys(state.lanes)){
    membership();let l=state.lanes[id];if(l.blocked||depleted(l)||!activeIds.has(id))continue;
    const end=boundary(l.profile.frame,Date.now());if(end<=l.edge)continue;
    try{
     const event=await forward({host:host(),lane:l,end,cache,signal:sig,rawSignals});
     if(!live()||!running)return;
     membership();l=state.lanes[id];if(l.blocked)continue;
     let data={now:Date.now(),funding:{},quotes:{}};
     if(l.position||event.side)data=await root.PusulaPaperMarketCloseData.fetchData(host(),[l.symbol],l.position?.entryAt??end,sig);
     if(!live()||!running)return;
     membership();l=state.lanes[id];if(l.blocked)continue; // decisive, synchronous just before fill
     if(l.position)fundingCoverage(l.symbol,data.funding[l.symbol],l.position.entryAt,data.now);
     const out=advance(l,{event,quote:data.quotes[l.symbol],market:data,now:data.now,allowEntry:true});
     if(out.position&&data.quotes[l.symbol]){
       const q=data.quotes[l.symbol];quotes[id]={price:out.position.side===1?q.bid:q.ask,funding:fundingNet(out.position,data.funding[l.symbol]||[],q.exchangeAt),at:q.exchangeAt,fundingAt:data.now};
     }else if(!out.position)delete quotes[id];
     persist({...state,lanes:{...state.lanes,[id]:out}});
     updateChart(true);
     if(depleted(out)){
       activeIds.delete(id);
       if(!activeIds.size){running=false;runtime.unlock();}
       liveStatus(l.symbol+' · Bakiye tükendi ('+fmt(out.cash)+'$). Yeni işlem açılmayacak.',true);
       if(!running)return;
       continue;
     }
     liveStatus(l.symbol+' · '+(event.side===1?'AL':event.side===-1?'SAT':'Yeni sinyal yok'));
    }catch(e){if(live())liveStatus(e.message);}
   }
   // One batch read per minute, settlement refresh only when needed. Never
   // poll hundreds of funding endpoints on each timer tick.
   if(Date.now()-lastMarks>=60000){
    lastMarks=Date.now();
    const positions=Object.values(state.lanes).filter(l=>l.position&&!l.blocked);
    for(const l of positions){
     if(!live())return;
     try{
      const old=quotes[l.id];if(old&&Date.now()-old.fundingAt<15*60000&&Math.floor(Date.now()/(8*3600000))===Math.floor(old.fundingAt/(8*3600000)))continue;
      const d=await root.PusulaPaperMarketCloseData.fetchData(host(),[l.symbol],l.position.entryAt,sig);
      if(!live())return;fundingCoverage(l.symbol,d.funding[l.symbol],l.position.entryAt,d.now);
      const q=d.quotes[l.symbol];quotes[l.id]={price:l.position.side===1?q.bid:q.ask,funding:fundingNet(l.position,d.funding[l.symbol],q.exchangeAt),at:q.exchangeAt,fundingAt:d.now};
     }catch{delete quotes[l.id];}
    }
    if(positions.length){
     try{const d=await root.PusulaPaperMarketCloseData.fetchQuotes(host(),positions.map(l=>l.symbol),sig);if(!live())return;
      for(const l of positions){const q=d.quotes[l.symbol];if(quotes[l.id])quotes[l.id]={...quotes[l.id],price:l.position.side===1?q.bid:q.ask,at:q.exchangeAt};}
     }catch{for(const l of positions)delete quotes[l.id];}
    }
   }
   updateChart(true);
  }catch(e){if(live())liveStatus(e.message);}
  finally{if(scan===ctrl)scan=null;refresh();}
 }
 function start(){
  if(!canSet())return;
  if(!runtime.canStop())throw checkpointError();
  membership();
  // Never accept a different list, ticker, test range or cash setting's receipt.
  if(!validTest())throw Error('ÖNCE GEÇMİŞİ TEST ET');
  if(validDraft()&&!draftSaved)throw Error('Önce Kaydet’e bas.');
  membership();const ids=readyIds();
  if(!ids.length){
   const profiles=savedProfiles();
   if(!profiles.length)throw Error('Önce Kaydet’e bas.');
   if(profiles.every(p=>{const l=state.lanes[profileKey(p.scope,p.symbol)];return depleted(l)&&sameSetup(l,p);}))throw Error('Bakiye tükendi. Yeni işlem açılamaz.');
   for(const p of profiles){const l=state.lanes[profileKey(p.scope,p.symbol)];if(l?.position&&(l.blocked||l.profile.frame!==p.best.frame||l.profile.period!==p.best.period||l.profile.multiplier!==p.best.multiplier||l.initial!==p.cash))throw Error('Açık sanal işlem korunuyor. Farklı kurulum için önce kapatın.');}
  }
  const requested=configKey();
  starting=true;refresh();
  runtime.start(()=>{
   starting=false;try{
    // Stage installation + start under the same lock as Save. One verified
    // write commits both; no half-installed lanes if quota runs out.
    membership();
    if(requested!==configKey()||!validTest()||validDraft()&&!draftSaved)throw Error('ÖNCE GEÇMİŞİ TEST ET');
    const replaced=[],next=ids.length?state:prepareInstall(replaced);
    const checked=readyProfileIds(next,receiptSig(),selectedIds());
    if(!checked.length||ids.length&&checked.join()!==ids.join())throw Error('ÖNCE GEÇMİŞİ TEST ET');
    const lanes={...next.lanes},at=Date.now();
    for(const id of checked){const l=lanes[id];if(!l.position&&!l.blocked)lanes[id]={...l,edge:boundary(l.profile.frame,at)};}
    persist({...next,lanes});
    for(const id of replaced){delete quotes[id];cache.delete(id);}
    activeIds=new Set(checked);running=true;status('Sanal bot çalışıyor. İlk yeni mum kapanışı bekleniyor. · '+passText(checked.length,covered().length));void tick();return true;
   }catch(e){status(e.message);return false;}
  },e=>{starting=false;status(e);});
 }

 async function closeAll(confirmed=false){
  if(!confirmed&&!root.confirm('Yalnız GERAR-CZF açık sanal işlemlerini güncel market fiyatından kapatıp botu durdurmak istiyor musunuz?'))return;
  stop();closing=true;refresh();const ctrl=new AbortController();
  try{await runtime.withStoppedLock(async verify=>{
   for(const l of Object.values(state.lanes).filter(l=>l.position)){verify();await closeLane(l,ctrl,'Market kapatma');}
  });status('Açık sanal işlemler kapatıldı.');}catch(e){status(e.message);}finally{closing=false;refresh();}
 }
 function excel(){
  if(!root.__pcBuildXlsxBlob)throw Error('Excel hazırlanamadı.');
  const all=draft?.profiles||Object.values(state.saved),output=[];
  for(const p of all)for(const row of p.results?.length?p.results:p.best?[p.best]:[])output.push([p.symbol,p.scope,row.frame,row.period,row.multiplier,row.closed,row.net,row.openNet,row.total,row.score,p.from,p.until,p.best?.frame===row.frame&&p.best?.period===row.period&&p.best?.multiplier===row.multiplier?'Seçili':'',p.selectedFrame??'all',p.selectedPeriod??'Otomatik',p.selectedMultiplier??'Otomatik',row.exhausted?'Bakiye tükendi':row.risk?'Mum içi risk':'',p.cash,p.cash+row.net]);
  const headers=['Parite','Liste','Zaman','Periyot','Range','Kapanan','Net K/Z','Açık net','Toplam','İstikrar','Başlangıç UTC','Bitiş UTC','Profil','Zaman seçimi','Periyot seçimi','Range seçimi','Risk durumu','Başlangıç kasası','Gerçekleşen kasa'];
  saveExcel('GERAR-CZF-Test','GERAR-CZF Test',headers,output);
 }
 function saveExcel(filename,sheet,headers,data){
  if(typeof root.__pcBuildXlsxBlob!=='function')throw Error('Excel modülü hazır değil.');
  const blob=root.__pcBuildXlsxBlob(sheet,headers,data),a=E('a');a.href=URL.createObjectURL(blob);a.download=filename+'.xlsx';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 }
 function historyExcel(){
  const headers=['Bot','Borsa','Parite','Zaman','Yön','Giriş UTC','Giriş fiyatı','Çıkış UTC','Çıkış fiyatı','Durum','TP','Giriş kasa','Gerçekleşen kasa','Net K/Z','Komisyon','Fonlama','Neden'];
  const date=x=>Number.isFinite(x)?new Date(x).toISOString():null;
  const data=rows().map(p=>['GERAR-CZF','Binance USD-M',p.symbol,p.frame,p.side,date(p.entryAt),p.entry,date(p.exitAt),p.exit,p.status,null,p.before,p.cashAfter,p.pnl??p.net,p.fees,p.funding,p.reason].map(x=>x??null));
  saveExcel('GERAR-CZF-Sanal-Geçmiş','İşlemler',headers,data);

 }
 const hook=(id,fn)=>$(id).onclick=()=>Promise.resolve().then(fn).catch(e=>status(e.message));
 hook('rangeTest',runTest);hook('rangeCancel',()=>job?.abort());hook('rangeSave',saveProfiles);hook('rangeStart',start);hook('rangeStop',stop);hook('rangeClose',closeAll);hook('rangeExcel',excel);
 hook('rangeHistory',()=>{$('rangeHistoryBody').hidden=!$('rangeHistoryBody').hidden;if(!$('rangeHistoryBody').hidden)renderHistory();});
 hook('rangeHistoryExcel',historyExcel);hook('rangeAlarm',()=>{const body=$('rangeAlarmBody');body.hidden=!body.hidden;if(!body.hidden)root.__pcRenderResearchAlarm?.(KEY,body);});
 $('rangeSettings').onclick=()=>{const body=$('rangeBody');body.hidden=!body.hidden;$('rangeSettings').setAttribute('aria-expanded',String(!body.hidden));card.classList.toggle('side-bot-open',!body.hidden);refresh();};
 const savedForm=state.form;manualPeriod=savedForm?.period==null?'':String(savedForm.period);manualMultiplier=savedForm?.multiplier==null?'':String(savedForm.multiplier);if(savedForm?.scopeValue)scopeValue=savedForm.scopeValue;if(['all',...FRAMES].includes(savedForm?.frame))selectedFrame=savedForm.frame;
 $('rangeFrom').value=savedForm?.from||day(Date.now()-365*DAY);$('rangeTo').value=savedForm?.to||day(Date.now()-DAY);
 $('rangeCash').value=savedForm?.cash||100;
 reconcileSelect();
 if(savedForm&&lists().some(x=>String(x.id)===savedForm.scope)||savedForm?.scope==='all_favs'){$('rangeList').value=savedForm.scope;reconcileSelect();$('rangePair').value=savedForm.pair;scopeValue=savedForm.scopeValue||'all_favs';}
 const scopeOptions=()=>{
   const opts=[['all_favs','Tüm Favoriler']];
   for(const l of lists()){const id=String(l.id),name=String(l.name||id);opts.push(['fl:'+id,name]);for(const sym of members([l],id))opts.push(['one:'+encodeURIComponent(id)+':'+sym,sym+'.P · '+name]);}
   if(scopeValue.startsWith('pair:'))opts.push([scopeValue,scopeValue.slice(5)+'.P']);if(scopeValue&&!opts.some(([v])=>v===scopeValue))opts.push([scopeValue,'Silinmiş / uygunsuz seçim']);
   return opts;
 };
 function changeScope(v){
   if(v===scopeValue)return;
   if(!v){scopeValue='';selectionChanged();return;}
   let list='all_favs',symbol='all';
   if(v.startsWith('fl:'))list=v.slice(3);
   else if(v.startsWith('one:')){const [id,s]=v.slice(4).split(':');list=decodeURIComponent(id);symbol=s;}
   else if(v.startsWith('pair:'))symbol=v.slice(5);
   else if(v!=='all_favs')throw Error('Uygun favori listesi veya parite seçin.');
   if(symbol!=='all'&&!members(lists(),list).includes(symbol))throw Error('Önce Binance USD-M paritesini favorilere ekleyin.');
   $('rangeList').value=list;reconcileSelect();$('rangePair').value=symbol;scopeValue=v;selectionChanged();
 }
 function rememberPreferences(item){
   profileHint=new Map();
   if(item)for(const part of [item,...(item.groups||[])]){
     const list=sourceOf(part.scope);
     for(const p of part.parameters)profileHint.set(profileKey(list,p.symbol),{...p,cash:part.cash,from:part.from,to:part.to});
   }
   return item;
 }
 const adapter={
  readProfile(previous){
    if(!own()||!state.form?.scopeValue)return;
    return rememberPreferences(rangePreferences(state,lists(),previous));
  },
  retainProfile(previous){
    if(!own()||!Array.isArray(host()?.favLists))return;
    return rememberPreferences(retainRangePreferences(previous,lists()));
  },
  restoreProfile(item){
    if(!canSet()||scan||draft&&!draftSaved)return false;
    rememberPreferences(retainRangePreferences(item,lists()));
    const {scope:v,period:p,multiplier:m,cash,from,to,frame}=item;
    if(!/^(all_favs|fl:.+|one:[^:]+:[A-Z0-9]+USDT|pair:[A-Z0-9]+USDT)$/.test(v))return false;
    const id=v.startsWith('fl:')?v.slice(3):v.startsWith('one:')?decodeURIComponent(v.split(':')[1]):'all_favs';
    const symbol=/^(one|pair):/.test(v)?v.split(':').at(-1):'all';
    if(id!=='all_favs'&&!lists().some(x=>String(x.id)===id)||symbol!=='all'&&!members(lists(),id).includes(symbol))return false;
    scopeValue=v;$('rangeList').value=id;reconcileSelect();$('rangePair').value=symbol;
    selectedFrame=frame;$('rangeCash').value=cash;$('rangeFrom').value=from;$('rangeTo').value=to;
    manualPeriod=pField.value=p==null?'':String(p);manualMultiplier=mField.value=m==null?'':String(m);
    manualPeriodBad=manualRangeBad=false;
    lastMembersKey=JSON.stringify(selected());message=selectionMessage();highlightStatus=false;refresh();
  },
  key:KEY,supportsTestCancel:true,dates:()=>({from:$('rangeFrom').value,to:$('rangeTo').value}),
  current(){const c=config();return {values:{scope:scopeValue,frame:selectedFrame,strategy:'gerar',leverage:1,allocation:'percent',amount:100,cash:c.cash,available:c.cash,maxPair:1,target:'reverse'},
   capabilities:{scope:true,frame:true,strategy:true,cash:true},scopes:scopeOptions(),frames:[['all','Otomatik'],...FRAMES.map(f=>[f,parseInt(f,10)+' saat'])],strategies:[['gerar','GERAR-CZF']],strategyAll:false,
   market:'GERAR-CZF · Binance USD-M · SANAL · 1× · %100 özkaynak',description:message,highlightStatus,expandedStatus:true,phase:running?'active':'idle',locked:busy(),canSave:canSave(),canSaveWhileActive:running&&canSave(),lockTestDates:running,needsSave:false,
   canStart:canSet(),canStop:running||starting,canBacktest:canTest()&&validParams(),testRunning:!!job,canDownloadTest:!!draft||!!Object.keys(state.saved).length,canAlarm:true};},
  set(k,v){if(!canSet())throw Error('Önce botu durdurun.');if(k==='scope')changeScope(v);else if(k==='frame'){if(!['all',...FRAMES].includes(v))throw Error('Geçersiz zaman seçimi.');if(selectedFrame!==v){selectedFrame=v;selectionChanged();}}else if(k==='cash'){if(Number($('rangeCash').value)!==Number(v)){$('rangeCash').value=v;selectionChanged();}}},
  setDate(k,v){if(!canSet())throw Error('Önce botu durdurun.');const el=$(k==='from'?'rangeFrom':'rangeTo');if(el.value!==v){el.value=v;selectionChanged();}},
  riskContext:()=>({leverage:1,frameCount:1,pairCount:selected().length}),
  save:saveProfiles,start,stop,backtest:runTest,stopTest:()=>job?.abort(),downloadTest:excel,history:summaryRows,
  exportHistory:historyExcel,closeMarket:()=>closeAll(true),
  rules:()=>['AVWAP yok. Ham GERAR-CZF kapanış sinyali, sonraki taze kotasyonda AL/SAT. Ters sinyal tam kapanış ve yeni yön.', 'Test Et → Kaydet → Botu Başlat. Her parite ayrı kasa ve istikrar referansı. Çalışan listeye eklenen pariteler aynı ayarlarla Test Et ve Kaydet yapıldığında takibe girer; mevcut pariteler çalışmayı sürdürür.', '1× · Güncel özkaynağın %100’ü. Ücretler ayrıca düşülür. Kapanış sonrası bakiye sıfır veya eksiyse ilgili parite yeni işlem açmaz. Otomatik bakiye takviyesi yok.'],
  info:()=>['Otomatik: 2.100 kombinasyon, 2/4/6/8/12 saat, Periyot 1–21, Range 0,5–10. Elle seçilen her alan sabit kalır; yalnız otomatik alanlar taranır. Elle seçilen ve test şartlarını karşılayan 1× profilin kârı negatif olsa bile kullanıcı kendi seçimini saklayabilir. Maliyet sonrası en iyi uygun profil. Komisyon %0,07 ve kayma %0,05; gerçek fonlama. 1× kasayı mum içinde tüketen aday elenir; tasfiye simülasyonu değildir.','İstikrar 0–5, son en çok 20 kapanış (en az 5); yeni kapanışlar puanı günceller, referans sabit. Favoriden çıkarma onayı sonrası yeni giriş yok; açık sanal pozisyon güncel fiyatla kapanır.'],
  renderAlarm:el=>root.__pcRenderResearchAlarm(KEY,el),
  summaryContext:()=>({active:running,symbols:Object.values(state.lanes).filter(l=>!l.blocked&&!depleted(l)&&(!running||activeIds.has(l.id))).map(l=>l.symbol)})
 };
 $('rangeBody').dataset.pcUnifiedPreview='1';
 view=root.PusulaBotSettingsView.mount($('rangeBody'),adapter);
 const tools=E('div',null,'range-install-tools'),historyDownload=$('rangeHistoryExcel');
 for(const el of [historyDownload]){el.classList.remove('pc-unified-retired');el.removeAttribute('aria-hidden');tools.append(el);}
 const tableWrap=$('rangeProfiles').parentElement;tableWrap.classList.remove('pc-unified-retired');tableWrap.removeAttribute('aria-hidden');
 view.root.append(tools,tableWrap);
 const manual=E('section',null,'gerar-strategy-card');
 manual.id='gerarStrategyCard';manual.hidden=true;manual.setAttribute('aria-label','GERAR-CZF strateji ayarları');
 manual.style.cssText='border:1px solid var(--line,#a9b9b5);border-radius:8px;margin:3px 0 5px;padding:5px;min-width:0;background:var(--panel2,transparent)';
 const manualGrid=E('div',null,'pc-unified-grid gerar-manual-grid');manualGrid.style.gridTemplateColumns='repeat(2,minmax(0,1fr))';manual.append(manualGrid);
 function manualField(title,id,v,min,step,change){
   const label=E('label',null,'pc-unified-field'),span=E('span',title,'pc-unified-label'),input=E('input');
   input.id=id;input.type='number';input.min=String(min);input.step=String(step);input.placeholder='Otomatik';input.value=v;input.setAttribute('aria-label',title);
   label.append(span,input);manualGrid.append(label);
   input.addEventListener('input',()=>{if(!canSet())return;const key=configKey(),valid=validParams();change(input.value,input.validity.badInput);if(key!==configKey()||valid!==validParams())selectionChanged();});
   return input;
 }
 const pField=manualField('Periyot','gerarPeriod',manualPeriod,1,1,(v,bad)=>{manualPeriod=v;manualPeriodBad=bad;}),mField=manualField('Range','gerarMultiplier',manualMultiplier,.1,.1,(v,bad)=>{manualMultiplier=v;manualRangeBad=bad;});
 const gridText=E('div',null,'gerar-grid-info');gridText.style.cssText='font-size:10px;font-weight:700;padding:3px 0';gridText.setAttribute('aria-live','polite');manual.append(gridText);
 const firstRow=view.root.querySelector(':scope > .pc-unified-grid');firstRow.after(manual);
 const original=view.controls.get('strategy'),strategyButton=E('button','GERAR-CZF ▾','sc-ai-perf-btn');
 strategyButton.type='button';strategyButton.dataset.field='strategy';strategyButton.value='gerar';strategyButton.setAttribute('aria-label','Strateji');strategyButton.setAttribute('aria-expanded','false');strategyButton.setAttribute('aria-controls','gerarStrategyCard');
 strategyButton.style.cssText='width:100%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-inline:3px;font-size:10px';
 original.replaceWith(strategyButton);view.controls.set('strategy',strategyButton);
 function toggle(){manual.hidden=!manual.hidden;strategyButton.setAttribute('aria-expanded',String(!manual.hidden));strategyButton.textContent='GERAR-CZF '+(manual.hidden?'▾':'▴');}
 strategyButton.addEventListener('click',toggle);
 function syncManual(){
   if(pField.disabled!==busy())pField.disabled=busy();if(mField.disabled!==busy())mField.disabled=busy();
   // When already running, the drawer may still be opened to see its read-only selection.
   if(strategyButton.disabled)strategyButton.disabled=false;
   gridText.textContent=validParams()?computeGridSize({frames:frames(),period:period(),multiplier:multiplier()})+' kombinasyon · Boş alan otomatik':'Geçersiz Periyot veya Range';
 }
 syncManualUI=syncManual;
 // No observer is needed: every state mutation and relevant standard control
 // uses refresh(), which updates the two real input controls and strategy drawer.
 syncManual();
 const timer=setInterval(()=>{if(!own())return;membership();const entries=Object.values(state.lanes),now=Date.now();
   if(entries.some(pending)&&now-lastPending>=5000){lastPending=now;void tick();}
   else if(running&&(entries.some(l=>!l.blocked&&activeIds.has(l.id)&&l.edge<boundary(l.profile.frame,now))||now-lastMarks>=60000))void tick();
 },1000);
 const onOnline=()=>void tick();
 const onPageHide=()=>{job?.abort();stop();clearInterval(timer);};
 const onAccount=()=>{
   if(own())return;
   // Fail closed while an identity is transitioning. The old engine is not
   // resumed or copied, including pending quote and historical fetches.
   card.hidden=true;running=starting=false;activeIds.clear();
   job?.abort();scan?.abort();clearInterval(timer);runtime.unlock();
   cache.clear();quotes={};draft=null;state=init();
   root.removeEventListener('online',onOnline);root.removeEventListener('pagehide',onPageHide);
   root.removeEventListener('pusula-paper-account-ready',onAccount);
   root.__pcRangeConfirmFavoriteChange=()=>true;root.__pcRangeFavoriteChanged=()=>{};
   if(root.__pcDisposeRangeChart)root.__pcDisposeRangeChart();
   else {root.__pcOtherBotBacktest?.(KEY,[]);root.__pcResearchBotResult?.(KEY,null,false);}
   style.remove();card.remove();
   // ready() waits through an unresolved authentication context; the fresh
   // runtime reads only that identity's own durable storage and never auto-starts.
   queueMicrotask(()=>root.PusulaPaperRuntime?.ready(mount));
 };
 root.addEventListener('online',onOnline);
 root.addEventListener('pagehide',onPageHide);
 root.addEventListener('pusula-paper-account-ready',onAccount);
 lastMembersKey=JSON.stringify(selected());
 membership();
 if(savedForm)message=selectionMessage();
 refresh();updateChart(false);
}
root.PusulaPaperRuntime?.ready(mount);

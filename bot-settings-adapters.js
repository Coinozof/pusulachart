/* Real six-research-bot adapter, staged behind a local development opt-in.
 * Native motor, archive, stop and alarm handlers remain authoritative. */
(function(root){'use strict';if(!root.document)return;const P=()=>root.PusulaBotSettingsPolicy,V=()=>root.PusulaBotSettingsView,S=()=>root.PusulaBotScope,$=id=>document.getElementById(id);
const labels={sniper:'SNIPER SMC BOT',star:'STAR SENARYO BOT',bakome:'BAKOME SCALPER BOT',darula:'DARULA ICT-EA BOT',apex:'APEX KILL ZONE BOT',fractal:'FRACTAL ULTRA PRO BOT'};
const timeKey={sniper:'mode',star:'hours',apex:'frame',bakome:'frame',darula:'frame',fractal:'frame'};
const nativeFrame={sniper:'Mode',star:'Hours',apex:'Frame',bakome:'Frame',darula:'Frame',fractal:'Frame'};
const toFrame=v=>typeof v==='string'&&v.startsWith('card:')?v.slice(5):v;
const numericOrNull=x=>typeof x==='number'&&Number.isFinite(x)?x:null;
function summaryScope(host,scope,active,actual,defaults=[]){if(Array.isArray(actual))return {active:!!active,symbols:[...actual]};if(active)return {active:true,symbols:null};try{return {active:!!active,symbols:S().resolve(host(),scope,{radar:$('scan-bar-list')?.value||'',defaults})};}catch{return {active:!!active,symbols:null};}}
function download(name,headers,rows){
 if(typeof root.__pcBuildXlsxBlob!=='function')throw Error('Excel dışa aktarma modülü hazır değil.');
 const blob=root.__pcBuildXlsxBlob('İşlemler',headers,rows),href=URL.createObjectURL(blob),a=document.createElement('a');a.href=href;a.download=name+'.xlsx';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),1000);
}
function testRows(key,test){return (test?.result?.ledger||[]).map(p=>({botTag:labels[key],sym:p.symbol,tf:p.setupTf||p.signalTf||'—',side:p.side===1?'LONG':'SHORT',entryAt:p.entryAt,t:p.exitAt,entry:p.entry,exit:p.exitPrice,initialQty:p.qty,value:p.qty*p.entry,pnl:p.net,fees:p.fees,funding:p.fund,stop:p.stop,reason:p.reason,status:'closed'}));}
function journalRows(key){return (root.__pcRadarSummaryRows?.()||[]).filter(r=>r.botTag===labels[key]).sort((a,b)=>(b.t||b.entryAt||0)-(a.t||a.entryAt||0));}

// Settings are editable drafts, separate from an immutable running checkpoint.
function draftDefaults(raw={}){const cash=raw.cash==null||raw.cash===''?1000:raw.cash;return {...raw,cash,available:raw.available==null||raw.available===''?Math.min(1000,Number(cash)):raw.available};}
function policySignature(raw){try{return JSON.stringify(P().normalize(raw||{}));}catch{return null;}}
function hasUnfinishedCheckpoint(value){
 const pending=new Set(['open','opens','positions','openPositions','pending','pendings','pendingOrders','activePositions','activeOrders']);
 const containers=new Set(['state','last','snapshot','snapshots','portfolio','live','value','result']);
 const nonempty=v=>typeof v==='number'?v>0:Array.isArray(v)?v.some(x=>x&&x.status!=='closed'&&x.status!=='cancelled'&&x.status!=='filled'):v&&typeof v==='object'?Object.keys(v).length>0:v===true;
 function visit(v,depth=0){if(!v||depth>8||typeof v!=='object')return false;if(Array.isArray(v))return v.some(x=>visit(x,depth+1));for(const [k,x]of Object.entries(v)){if(pending.has(k)&&nonempty(x))return true;if(containers.has(k)&&visit(x,depth+1))return true;}return false;}
 return visit(value);
}
function withSavedEditor(adapter,cfg){
 const original={current:adapter.current.bind(adapter),start:adapter.start?.bind(adapter),stop:adapter.stop?.bind(adapter),backtest:adapter.backtest?.bind(adapter),closeMarket:adapter.closeMarket?.bind(adapter)};
 let initial=cfg.get();const previous=cfg.existingValues?.();
 if(!initial?._saved&&previous)initial={...initial,...previous};
 cfg.set(draftDefaults(initial));
 let previouslyRunning=false;const running=()=>!!cfg.running(),same=()=>{const old=cfg.existingPolicy?.();return !!old&&policySignature(old)===policySignature(cfg.get());};
 const busy=()=>running()||!!original.current().testRunning;
 const oldOpen=()=>{try{if(cfg.open?.())return true;if(cfg.runtime){const checkpoint=cfg.runtime.load();return checkpoint?hasUnfinishedCheckpoint(checkpoint):!!cfg.existing?.();}return (adapter.history?.()||[]).some(r=>/^(open|pending|active|açık|bekliyor)$/i.test(r.status||''));}catch{return true;}};
 function checked(){if(busy())throw Error('Önce botu ve testi durdurun.');const raw=P().normalize(cfg.get());if(!raw.scope)throw Error('LİSTE/PARİTE SEÇİNİZ');if(!raw.frame)throw Error('ZAMAN DİLİMİNİ SEÇİNİZ');if(!raw.strategy)throw Error('STRATEJİ SEÇİNİZ');if(raw.leverage===null)throw Error('Kaldıraç seçiniz.');if(!raw.allocation)throw Error('BAKİYE PAYINI SEÇİNİZ');if(raw.amount===null)throw Error('MİKTARI GİRİNİZ');if(!(raw.cash>0))throw Error('KASA BAKİYESİNİ GİRİNİZ');if(raw.available===null)throw Error('KULLANILABİLİR BAKİYEYİ GİRİNİZ');const p=cfg.validate();if(P().estimate(p,adapter.riskContext?.()||{}).insufficient)throw Error('Miktar kullanılabilir bakiyeyi aşıyor.');return p;}
 function saved(){if(!cfg.get()._saved)throw Error('ÖNCE AYARLARI DÜZENLEYEREK KAYDETE BASINIZ');return checked();}
 function prepareNew(){if(!cfg.existing?.()||same())return;if(!cfg.archive)throw Error('Eski oturum korunuyor. Yeni ayarlar henüz etkinleşmedi.');if(oldOpen())throw Error('Yeni ayarlar kaydedildi. Açık/bekleyen işlemler korunuyor; önce eski işlemleri tamamlayın.');if(cfg.runtime&&!cfg.runtime.canArchive())throw Error('Eski oturum güvenli biçimde arşivlenemiyor.');const a=cfg.archive();if(!a||a.disabled)throw Error('Eski oturumu arşivlemek için önce botu durdurun.');a.click();if(cfg.existing?.())throw Error('Eski oturum arşivlenemedi; işlem kayıtları korunuyor.');}
 function requireSave(){const d=cfg.get();if(!d._saved)return;const next={...d,_saved:false};cfg.set(next);try{cfg.storage.setItem(cfg.key,JSON.stringify(next));}catch{}}
 adapter.current=()=>{const s=original.current(),isRunning=running(),locked=isRunning||!!s.testRunning;if(isRunning&&!previouslyRunning&&cfg.get()._saved)requireSave();if(previouslyRunning&&!isRunning)requireSave();previouslyRunning=isRunning;const d=cfg.get();return {...s,values:locked?s.values:d,locked,canSave:!locked,needsSave:!locked&&!d._saved,canStart:!locked&&!!d._saved&&!!s.canStart,canBacktest:!locked&&!!d._saved&&!!s.canBacktest,canStop:s.canStop,canResumeOld:!locked&&!!cfg.existingPolicy?.()&&!same()&&oldOpen(),description:s.description+(!locked?(d._saved?' · Ayarlar kaydedildi.':' · Kaydet ile ayarları onaylayın.'):'')};};
 adapter.set=(k,v)=>{if(busy())throw Error('Botu durdurup ayarları düzenleyin.');const next={...cfg.get(),[k]:v,_saved:false};if(k==='allocation'&&!v)next.amount=null;if(k==='allocation'&&v==='percent'&&Number(next.amount)>100)next.amount=null;cfg.set(next);};
 adapter.save=()=>{const p=checked(),next={...p,_saved:true};cfg.storage.setItem(cfg.key,JSON.stringify(next));cfg.set(next);};
 adapter.readProfile=()=>{
   if(cfg.runtime&&!cfg.runtime.isCurrent())return;
   return JSON.parse(cfg.storage.getItem(cfg.key)||'null');
 };
 adapter.restoreProfile=({values})=>{
   if(busy()||cfg.runtime&&!cfg.runtime.isCurrent())return false;
   // Changing the form does not alter the running/stopped session, persist a
   // replacement policy or give it the user's KAYDET approval.
   if(policySignature(values)!==policySignature(cfg.get()))cfg.set({...values,_saved:false});
 };
 adapter.start=()=>{saved();prepareNew();return original.start();};
 adapter.stop=()=>{const result=original.stop();requireSave();return result;};
 if(original.closeMarket)adapter.closeMarket=async()=>{requireSave();try{return await original.closeMarket();}finally{requireSave();}};
 adapter.resumeOld=()=>{if(busy()||!cfg.existingPolicy?.())throw Error('Eski oturum ayarları getirilemiyor.');cfg.set({...cfg.existingPolicy(),_saved:false});};
 adapter.backtest=(...args)=>{saved();if(cfg.existing?.()&&!same())throw Error('Yeni ayarlarla ileri test için önce eski oturumu güvenle tamamlayın veya arşivleyin.');return original.backtest(...args);};
 return adapter;
}

function mountResearch(key,{runtime,host,session,busy,testResult,closeMarket}){
 if(!labels[key]||!P()||!V()||!S()||!root.__pcUnifiedSettingsEnabled)return null;
 const body=$(key+'Body');if(!body||body.querySelector('[data-unified-bot]'))return null;body.dataset.pcUnifiedPreview='1';
 const storageKey='pc-unified-card-v3:'+key;
 let draft;
 try{draft=JSON.parse(runtime.dataStorage.getItem(storageKey)||'null');}catch{}
 if(!draft)draft={scope:$(key+'List')?.value||null,frame:'all',strategy:'all',cash:Number($(key+'Cash')?.value)||1000};
 const native={start:$(key+'Forward'),stop:$(key+'Stop'),run:$(key+'Run'),from:$(key+'From'),to:$(key+'To'),newSession:$(key+'New'),status:$(key+'Status')};
 // Preserve native advanced controls and legacy sessions under explicit disclosure.
 // Native ids and handlers are never cloned or renamed.
 const old=document.createElement('div');old.className='pc-unified-native-advanced';old.hidden=true;old.setAttribute('aria-hidden','true');
 for(const n of [...body.childNodes])old.append(n);body.append(old);
 let view=null;
 const snap=()=>session()?.settings||null;
 const raw=()=>!session()?.active&&!runtime.wasActive()?draft:snap()?.config?.cardPolicy||(!snap()?draft:{scope:$(key+'List')?.value||null,frame:toFrame(snap()?.[timeKey[key]])||null,strategy:snap()?.strategy||'all',cash:snap()?.config?.initial??null});
 function save(){runtime.dataStorage.setItem(storageKey,JSON.stringify(draft));}
 function readPolicy(){if(snap())return snap()?.config?.cardPolicy??null;if(!draft._saved)throw Error('Önce ayarları kaydedin.');return validateDraft();}
 function validateDraft(){
  const v=P().normalize(draft);
  if(!v.scope||v.frame===null||!v.strategy)throw Error('Liste/parite, zaman ve strateji seçiniz.');
  if(v.cash===null||v.cash<100)throw Error('Bu sanal motor için en az 100 USDT kasa gerekli.');
  if(v.allocation!==null&&v.amount===null)throw Error('Bakiye payı için miktar gerekli.');
  if(v.allocation==='percent'&&v.available===null)throw Error('Yüzdesel miktar için kullanılabilir bakiye gerekli.');
  if([v.tp1Stop,v.tp2Stop,v.tp3Stop].some(x=>x!==null))throw Error('Bu tek hedefli motor seçili TP sonrası stop kuralını henüz uygulayamıyor.');
  return v;
 }
 const set=(k,value)=>{if(snap()||busy())throw Error('Kayıtlı oturum sabit; önce güvenli yeni sanal oturum.');if(/^tp[123]Stop$/.test(k))throw Error('Bu motor tek hedefli; seçili yapı/TP stop kuralı desteklenmiyor.');const next={...draft,[k]:value};if(k==='allocation'&&!value)next.amount=null;if(k==='allocation'&&value==='percent'&&Number(next.amount)>100)next.amount=null;P().normalize(next);draft=next;save();};
 function click(n){if(!n||n.disabled)throw Error('Bu işlem mevcut oturumda kullanılamıyor.');n.click();}
 const adapter={
  key,summaryContext(){return summaryScope(host,raw()?.scope,!!session()?.active,snap()?.symbols);},current(){const s=session(),b=busy(),t=testResult(),event=root.PusulaBotEventText?.last(key),msg=native.status?.textContent||'Bot durumu bekleniyor.',
    err=/Hata|başarısız|eksik|geçersiz|veri bekleniyor|bekliyor|engellendi|sınır/i.test(msg);
   let description=(event&&!err?event.title+' · '+event.body:msg);
   if(raw()?.aiScore!=null&&t?.result?.blocked?.['AI puanı eksik veya sınır altında'])description+=' · AI veri/sınır: '+t.result.blocked['AI puanı eksik veya sınır altında']+' aday';
   if(s&&!s.settings?.config?.cardPolicy)description+=' · Önceki kayıtlı oturum; yeni ayar için arşivleyin.';
   return {values:raw(),capabilities:Object.fromEntries(['scope','frame','strategy','aiScore','leverage','allocation','amount','cash','available','maxOpen','maxFrame','maxPair','target','stopPct'].map(x=>[x,true])),scopes:S().cardOptions(host()),strategies:[...($(key+'Strategy')?.options||[])].map(o=>[o.value,o.textContent]),description,locked:!!s||b,canStart:runtime.isCurrent()&&!!native.start&&!native.start.disabled,canStop:!!native.stop&&!native.stop.disabled&&(!!s?.active||runtime.wasActive()),canBacktest:!b&&!s?.active&&!!native.run&&!native.run.disabled,canDownloadTest:!!t&&!!t.result?.ledger,testRunning:b&&!s?.active,canAlarm:true};
  },
  riskContext:()=>({leverage:1,maxOpen:({apex:1,darula:1,bakome:2})[key]??3,frameCount:raw()?.frame==='all'?8:1,pairCount:(()=>{try{return S().resolve(host(),raw()?.scope,{radar:$('scan-bar-list')?.value||''}).length;}catch{return null;}})()}),
  set,
  start(){if(!snap())readPolicy();click(native.start);},
  stop:()=>click(native.stop),closeMarket,
  backtest({from,to}){if(!snap())readPolicy();native.from.value=from;native.to.value=to;click(native.run);},
  stopTest:()=>click(native.stop),
  downloadTest(){const rows=testRows(key,testResult());download(key+'-backtest',V().historyHeaders,V().historyTable(rows));},
  history:()=>journalRows(key),
  exportHistory:(headers,rows)=>download(key+'-islem-gecmisi',headers,rows),
  rules:()=>[...(body.querySelector('[data-pc-rule-tools] ul')?.querySelectorAll('li')||[])].map(x=>x.textContent),
  info(){return [native.status?.textContent||'','Sanal bot; gerçek emir yok. Bu modelin özgün günlük ve eşzamanlı işlem üst sınırları korunur. LTF/HTF hedefi komşu alt/üst zamanın kapanmış, 3+3 mumla teyitli son pivotunun ters yönde kırılmasıdır. Tek hedefli motorda TP1/TP2/TP3 sonrası stop yok.','Botun özgün strateji filtreleri korunur.'].filter(Boolean);},
  alarm(){const btn=[...body.querySelectorAll('[data-pc-rule-tools] button')].find(b=>b.textContent.trim()==='Alarm');if(!btn)throw Error('Alarm kontrolü hazır değil.');click(btn);}
 };
 withSavedEditor(adapter,{get:()=>draft,set:v=>{draft=v;},storage:runtime.dataStorage,key:storageKey,running:()=>!!session()?.active||runtime.wasActive(),existing:()=>!!snap(),existingPolicy:()=>snap()?.config?.cardPolicy,existingValues:()=>snap()?.config?.cardPolicy??null,runtime,archive:()=>native.newSession,validate:validateDraft});
 view=V().mount(body,adapter);
 const watcher=new MutationObserver(()=>{if(view)queueMicrotask(view.refresh);});for(const el of [native.status,native.start,native.stop,native.run,native.newSession,$(key+'List')])if(el)watcher.observe(el,{attributes:true,childList:true,characterData:true,subtree:true,attributeFilter:['disabled']});
 body.addEventListener('change',e=>{if(!e.target.closest('[data-unified-bot]'))view.refresh();});
 root.addEventListener('pusula-paper-account-ready',()=>{if(runtime.isCurrent())view.refresh();});
 return {readPolicy,refresh:view.refresh};
}
function mountAlfa({runtime,host,session,active,busy,testRunning,testResult,backtest,stopTest,legacyActive,closeMarket,hasOpen,cloudMode,cloudStatus,cloudAction}){
 const key='alfa',body=$('alfaPa2Root');if(!body||!root.__pcUnifiedSettingsEnabled||!P()||!V()||body.querySelector('[data-unified-bot]'))return null;
 body.dataset.pcUnifiedPreview='1';const store='pc-unified-card-v3:alfa';let draft;try{draft=JSON.parse(runtime.dataStorage.getItem(store)||'null');}catch{}
 if(!draft)draft={scope:$('alfaPa2List')?.value||'current',frame:'all',strategy:'all',cash:Number($('alfaPa2Cash')?.value)||1000};
 const old=document.createElement('div');old.className='pc-unified-native-advanced';old.hidden=true;old.setAttribute('aria-hidden','true');for(const n of [...body.childNodes])old.append(n);body.append(old);
 const raw=()=>!active()&&!runtime.wasActive()?draft:session()?.wallet?.cardPolicy??(!session()?draft:{scope:session().scope,frame:toFrame(session().frame),strategy:session().variant,cash:session().wallet.initial});
 const readPolicy=()=>session()?session().wallet.cardPolicy??null:(draft._saved?validateDraft():(()=>{throw Error('Önce ayarları kaydedin.');})());const validateDraft=()=>{const v=P().normalize(draft);if(!v.scope||!v.frame||!v.strategy)throw Error('Liste/parite, zaman ve strateji seçiniz.');if(v.cash===null||v.cash<100)throw Error('Alfa için en az 100 USDT kasa gerekli.');if(v.allocation!==null&&v.amount===null||v.allocation==='percent'&&v.available===null)throw Error('Teminat ayarı eksik.');if(v.tp2Stop!==null||v.tp3Stop!==null)throw Error('Alfa TP2 ile kapanır; sonraki stop uygulanamaz.');return v;};
 function set(k,value){if(session()||busy()||testRunning())throw Error('Kayıtlı oturum sabit; önce güvenli yeni sanal oturum.');const next={...draft,[k]:value};if(k==='allocation'&&!value)next.amount=null;if(k==='allocation'&&value==='percent'&&Number(next.amount)>100)next.amount=null;P().normalize(next);draft=next;runtime.dataStorage.setItem(store,JSON.stringify(next));}
 const button=id=>{const b=$(id);if(!b||b.disabled)throw Error('Bu işlem mevcut oturumda kullanılamıyor.');b.click();};
 const journal=()=> (root.__pcRadarSummaryRows?.()||[]).filter(r=>r.botTag==='ALFA BOT').sort((a,b)=>(b.t||b.entryAt||0)-(a.t||a.entryAt||0));
 const adapter={key,summaryContext(){return summaryScope(host,raw()?.scope,active(),session()?.symbols);},current(){const locked=!!session()||active()||busy()||testRunning(),msg=$('alfaPa2Status')?.textContent||'Alfa Bot hazır.',e=root.PusulaBotEventText?.last('alfa'),legacy=legacyActive();
  return {values:raw(),capabilities:Object.fromEntries(['scope','frame','strategy','aiScore','leverage','allocation','amount','cash','available','maxOpen','maxFrame','maxPair','target','stopPct','tp1Stop'].map(x=>[x,true])),scopes:cloudMode?.()?[]:[['radar_auto','Radar seçili liste'],...S().cardOptions(host()).filter(([id])=>id!=='radar')],strategies:[...($('alfaPa2Variant')?.options||[])].map(o=>[o.value,o.textContent]),description:e&&!/hata|eksik|bekliyor|durdur/i.test(msg)?e.title+' · '+e.body:msg,locked,canStart:runtime.isCurrent()&&!legacy&&!active()&&!busy()&&!testRunning(),canStop:active()||runtime.wasActive(),canBacktest:!active()&&!busy()&&!testRunning()&&!legacy&&(!session()||S().isStandard(session().frame)),canDownloadTest:!!testResult(),testRunning:testRunning(),canAlarm:true};},
  riskContext:()=>({leverage:2,maxOpen:Number($('alfaPa2Max')?.value)||5,frameCount:raw()?.frame==='all'?8:1}),set,start(){if(!session())readPolicy();button('alfaPa2Start');},stop:()=>button('alfaPa2Stop'),closeMarket,backtest({from,to}){if(!session())readPolicy();backtest(from,to);},stopTest,
  downloadTest(){const t=testResult(),rows=(t?.ledger||[]).map(p=>({botTag:'ALFA BOT',sym:p.sym,tf:p.tf,side:p.direction,entryAt:p.entryTs,t:p.exitTs,entry:p.entry,exit:p.exitPrice,qty:p.qty,value:p.qty*p.entry,pnl:p.realizedPnl,fees:p.fees,funding:p.funding,stop:p.sl,fills:p.fills,reason:p.closeReason+' · Mum zamanlı',status:'closed'}));download('alfa-v2-backtest-mum-zamanli',V().historyHeaders,V().historyTable(rows));},history:journal,exportHistory:(h,r)=>download('alfa-islem-gecmisi',h,r),
  rules:()=>[...(body.querySelector('[data-pc-rule-tools] ul')?.querySelectorAll('li')||[])].map(x=>x.textContent),info:()=>['Alfa PA V2 sanal işlemler; gerçek emir yok. TP1 kısmi; TP2 kalan pozisyonu kapatır. TP2 hedefi TP1’den önce ise kısmi TP1 yok.','TP1 sonrası seçilen stop yalnız riski azaltır. LTF/HTF kapanmış 3+3 pivot yapısı. Geçmiş test gerçek Binance mumlarıyla; mum içi sıralama muhafazakâr, gerçek kotasyon değil.'],alarm(){const b=[...body.querySelectorAll('[data-pc-rule-tools] button')].find(b=>b.textContent.trim()==='Alarm');if(b)b.click();else throw Error('Alarm kontrolü hazır değil.');}
 };
 withSavedEditor(adapter,{get:()=>draft,set:v=>{draft=v;},storage:runtime.dataStorage,key:store,running:()=>active()||runtime.wasActive(),existing:()=>!!session(),existingPolicy:()=>session()?.wallet?.cardPolicy,existingValues:()=>session()?.wallet?.cardPolicy??null,runtime,archive:()=>$('alfaPa2New'),open:hasOpen,validate:validateDraft});
 const oldCloudMethods=Object.fromEntries(['current','summaryContext','history','set','save','start','stop','closeMarket','backtest','resumeOld'].map(k=>[k,adapter[k]?.bind(adapter)]));
 const cloudLine=document.createElement('div');cloudLine.hidden=true;cloudLine.dataset.alfaCloudStatus='1';cloudLine.style.cssText='font-size:11px;font-weight:600;padding:4px 8px;line-height:1.35';body.closest('[data-radar-bot],.radar-bot')?.querySelector('.radar-bot-head')?.append(cloudLine);if(!cloudLine.isConnected)body.prepend(cloudLine);
 let loadedCloudId=null;
 function cloudSnapshot(){const x=cloudStatus?.();const use=!!cloudMode?.();cloudLine.hidden=!use;if(use&&x&&cloudLine.textContent!==x.description)cloudLine.textContent=x.description;
   if(use&&x?.session&&loadedCloudId!==x.session.startedAt){loadedCloudId=x.session.startedAt;draft=draftDefaults({...x.session.policy,_saved:false});}
   if(!use||!x?.session)loadedCloudId=null;return use?x:null;}
 const cloudPolicy=()=>P().normalize(draft);
 const K=root.PusulaAlfaKrakenPairs;
 const direct=scope=>/^(kraken|pair):/.test(scope);
 const historical=scope=>scope?.startsWith('test:');
 function cloudScopes(scope,r){
   const h=host(),opts=[['__pair_search','Kraken Spot · Parite seç'],['radar_auto','Radar seçili liste'],...S().options(h).filter(([id])=>id!=='radar')];
   const chart=r?.policy?.scope==='current'?r.config?.symbols?.[0]:K.symbol(h?.curSym);
   const current=opts.find(([id])=>id==='current');
   if(chart)current[1]=(r?.policy?.scope==='current'?'Kayıtlı: ':'Grafik: ')+K.label(chart)+' · Kraken Spot';
   if(direct(scope)||historical(scope)){
     const sym=K.symbol(scope.split(':')[1]);
     if(sym)opts.push([scope,historical(scope)?sym+'.P · Binance test':K.label(sym)+' · Kraken Spot']);
   }
   if(scope&&!opts.some(([k])=>k===scope))opts.push([scope,'Kayıtlı liste']);
   return opts;
 }
 adapter.current=()=>{
   const x=cloudSnapshot(),local=oldCloudMethods.current();
   if(!x){
     if(draft.scope?.startsWith('kraken:')&&!local.locked)return {...local,canStart:false,canBacktest:false,description:'Kraken Spot ayarı yalnız Bulut Botu içindir. Yerel kullanım için yeniden parite seçin.'};
     return historical(draft.scope)?{...local,canStart:false}:local;
   }
   if(!K)return {...local,scopes:[],locked:true,canSave:false,canStart:false,canBacktest:false,canStop:!!x.active,description:'Kraken parite seçimi yüklenemedi. Sayfayı yenileyin.'};
   const r=x.session,locked=x.active||(x.busy&&x.action!=='status')||testRunning(),needsSave=!locked&&!draft._saved;
   const values=x.active?r?.policy??draft:draft,scope=values.scope,testing=historical(scope);
   const onlySpot=direct(scope)||scope==='current';
   const pair=direct(scope)||testing?K.symbol(scope.split(':')[1]):scope==='current'?(r?.policy?.scope==='current'?r.config?.symbols?.[0]:K.symbol(host()?.curSym)):null;
   const market=(pair?K.label(pair)+' · ':'')+(testing?'Binance USD-M · Geçmiş test':onlySpot?'Kraken Spot · Sanal':'Bulut: Kraken Spot · Test: Binance USD-M');
   return {...local,values,scopes:cloudScopes(scope,r),krakenPairs:K,market,locked,canSave:!locked,needsSave,
     canStart:!testing&&x.loaded&&!locked&&!!draft._saved&&r?.state!=='blocked',canStop:!!x.active&&(!x.busy||x.action==='status'),
     canBacktest:!onlySpot&&!locked&&!!draft._saved,canResumeOld:!locked&&!!r&&policySignature(r.policy)!==policySignature(draft),
     description:x.description+(needsSave?' · Kaydet ile ayarları onaylayın.':!locked&&draft._saved?' · Ayarlar kaydedildi.':''),testRunning:testRunning()};
 };
 adapter.backtest=(...args)=>{
   const x=cloudSnapshot();
   if(K?.explicitSpot(host(),draft.scope,$('scan-bar-list')?.value||'')||x&&(direct(draft.scope)||draft.scope==='current'))throw Error('Kraken Spot seçili. Geçmiş test için Binance USD-M seçin.');
   return oldCloudMethods.backtest(...args);
 };
 adapter.summaryContext=()=>{const x=cloudSnapshot();if(!x)return oldCloudMethods.summaryContext();return {active:x.active,symbols:x.session?.config?.symbols??null,rows:x.loaded?x.history:null};};
 adapter.history=()=>{const x=cloudSnapshot();const legacy=oldCloudMethods.history();if(!x)return legacy;return [...root.PusulaBotJournalDisplay.cloudHistory(x),...legacy.map(r=>({...r,reason:'Eski Binance · '+(r.reason||'')}))];};
 adapter.set=(k,v)=>{if(!cloudSnapshot())return oldCloudMethods.set(k,v);if(adapter.current().locked)throw Error('Önce bulut botunu durdurun.');const next={...draft,[k]:v,_saved:false};if(k==='allocation'&&!v)next.amount=null;if(k==='allocation'&&v==='percent'&&Number(next.amount)>100)next.amount=null;P().normalize(next);draft=next;};
 // Native iOS select controls can commit a value only on dismissal/blur.
 // Capture the currently visible editor values before refresh; validate and
 // persist the complete draft atomically rather than saving an outdated model.
 adapter.captureSaveFields=()=>!!cloudSnapshot();
 adapter.save=fields=>{const x=cloudSnapshot();if(!x)return oldCloudMethods.save();if(adapter.current().locked)throw Error('Önce botu durdurun.');
   const candidate={...draft,...fields,_saved:false};
   if(candidate.scope?.startsWith('__'))throw Error('Önce bir parite seçin.');
   // Freeze a new chart selection when saving. Older sessions keep their original scope.
   if(candidate.scope==='current'&&x.session?.policy?.scope!=='current')candidate.scope='kraken:'+K.symbols(host(),'current')[0];
   const p=P().normalize(candidate);
   if(!p.scope||!p.frame||!p.strategy)throw Error('Liste/parite, zaman ve strateji seçiniz.');
   if(p.cash===null||p.cash<100)throw Error('Alfa için en az 100 USDT kasa gerekli.');
   if(p.leverage===null)throw Error('Kaldıraç seçiniz (1x veya 2x).');if(p.leverage>2)throw Error('Kraken sanal Alfa için kaldıraç en fazla 2x.');
   if(!p.allocation)throw Error('Bakiye payını seçiniz.');if(p.amount===null)throw Error('Miktarı giriniz.');if(p.available===null||p.available<=0)throw Error('Kullanılabilir bakiyeyi giriniz.');
   if(p.tp2Stop!==null||p.tp3Stop!==null)throw Error('Alfa TP2 ile kapanır; sonraki stop uygulanamaz.');
   if(P().estimate(p,adapter.riskContext()).insufficient)throw Error('Miktar kullanılabilir bakiyeyi aşıyor.');
   if(p.aiScore!==null)throw Error('Kraken Spot için Binance piyasa AI puanı doğrulanmadı; AI Puanı alanını Seçiniz bırakın.');
   const saved={...p,_saved:true};runtime.dataStorage.setItem(store,JSON.stringify(saved));draft=saved;};
 adapter.start=async()=>{const x=cloudSnapshot();
   if(historical(draft.scope))throw Error('Binance geçmiş test seçimiyle bot başlatılamaz.');
   if(!x&&draft.scope?.startsWith('kraken:'))throw Error('Kraken Spot için Bulut Botu oturumu gerekli.');
   if(!x)return oldCloudMethods.start();
   if(!draft._saved)throw Error('ÖNCE AYARLARI DÜZENLEYEREK KAYDETE BASINIZ');if(!x.loaded||x.active||(x.busy&&x.action!=='status'))throw Error('Bulut oturumu hazır değil.');const p=cloudPolicy();
   if(x.session&&policySignature(x.session.policy)!==policySignature(p)){
     K.symbols(host(),p.scope,$('scan-bar-list')?.value||'');
     if(x.history.some(r=>r.status==='open')||x.session.pending?.length)throw Error('Açık/bekleyen Kraken işlemleri korunur. Önce marketten kapatın.');
     if(!root.confirm('Ayarlar değişti. Durdurulmuş Alfa oturumu arşivlensin ve yeni Kraken Spot sanal oturumu başlatılsın mı?'))return;
     await cloudAction('archive');
   }
   await cloudAction('start',p);
 };
 adapter.stop=async()=>{if(!cloudSnapshot())return oldCloudMethods.stop();await cloudAction('stop');draft={...draft,_saved:false};runtime.dataStorage.setItem(store,JSON.stringify(draft));};
 adapter.closeMarket=async()=>{if(!cloudSnapshot())return oldCloudMethods.closeMarket();await cloudAction('close');draft={...draft,_saved:false};runtime.dataStorage.setItem(store,JSON.stringify(draft));};
 adapter.resumeOld=()=>{const x=cloudSnapshot();if(x?.session){draft={...x.session.policy,_saved:false};return;}if(!x)return oldCloudMethods.resumeOld();throw Error('Önceki bulut ayarları yok.');};
 adapter.canArchiveCloud=()=>{const x=cloudSnapshot();if(!x)return null;return !!x.session&&!x.active&&!x.busy&&!x.history.some(r=>r.status==='open')&&!x.session.pending?.length;};
 adapter.archiveCloud=async()=>{if(!cloudSnapshot()?.session)throw Error('Arşivlenecek bulut oturumu yok.');await cloudAction('archive');loadedCloudId=null;draft={...draft,_saved:false};};
 const view=V().mount(body,adapter),observer=new MutationObserver(()=>queueMicrotask(view.refresh));for(const el of [$('alfaPa2Status'),$('alfaPa2Start'),$('alfaPa2Stop'),$('alfaPa2List')])if(el)observer.observe(el,{subtree:true,attributes:true,childList:true,characterData:true,attributeFilter:['disabled']});
 root.addEventListener('pusula-alfa-paper-state',()=>{view.refresh();root.PusulaPremiumBotSummary?.refreshAll();});return {readPolicy,refresh:view.refresh};
}
// Shared configuration adapter for native Senior (the original validated
// research report remains separate from its actual selectable date test).
function mountSenior({runtime,host,session,active,busy,testRunning,testResult,backtest,stopTest,closeMarket}){
 const key='senior',body=$('seniorBody');if(!body||!root.__pcUnifiedSettingsEnabled||!P()||!V()||body.querySelector('[data-unified-bot]'))return null;
 body.dataset.pcUnifiedPreview='1';const store='pc-unified-card-v3:'+key;let draft;try{draft=JSON.parse(runtime.dataStorage.getItem(store)||'null');}catch{}
 if(!draft)draft={scope:$('seniorList')?.value||'validated',frame:'all',strategy:'all',cash:Number($('seniorCash')?.value)||1000};
 const old=document.createElement('div');old.className='pc-unified-native-advanced';old.hidden=true;old.setAttribute('aria-hidden','true');for(const n of [...body.childNodes])old.append(n);body.append(old);
 const raw=()=>!active()&&!runtime.wasActive()?draft:session()?.cardPolicy??(!session()?draft:{scope:session().scope,frame:toFrame(session().mode),strategy:session().model,cash:session().initial});
 const readPolicy=()=>session()?session().cardPolicy??null:(draft._saved?validateDraft():(()=>{throw Error('Önce ayarları kaydedin.');})());const validateDraft=()=>{const v=P().normalize(draft);if(!v.scope||!v.frame||!v.strategy)throw Error('Liste/parite, zaman ve strateji seçiniz.');if(v.cash===null||v.cash<100||v.cash>1000000)throw Error('ICT Senior için 100–1.000.000 USDT kasa gerekli.');if(v.allocation!==null&&v.amount===null||v.allocation==='percent'&&v.available===null)throw Error('Teminat ayarı eksik.');if(v.tp1Stop!==null||v.tp2Stop!==null||v.tp3Stop!==null)throw Error('Seçilen Senior sürümü tek hedefli; kısmi TP yok.');return v;};
 function set(k,value){if(session()||busy()||testRunning())throw Error('Kayıtlı oturum sabit; önce güvenli yeni sanal oturum.');const next={...draft,[k]:value};if(k==='allocation'&&!value)next.amount=null;if(k==='allocation'&&value==='percent'&&Number(next.amount)>100)next.amount=null;P().normalize(next);draft=next;runtime.dataStorage.setItem(store,JSON.stringify(next));}
 const button=id=>{const b=$(id);if(!b||b.disabled)throw Error('Bu işlem mevcut oturumda kullanılamıyor.');b.click();};
 const journal=()=> (root.__pcRadarSummaryRows?.()||[]).filter(r=>r.botTag==='ICT SENIOR BOT').sort((a,b)=>(b.t||b.entryAt||0)-(a.t||a.entryAt||0));
 const adapter={key,summaryContext(){return summaryScope(host,raw()?.scope,active(),session()?.symbols,root.PusulaSeniorManifest?.symbols||[]);},current(){const locked=!!session()||active()||busy()||testRunning(),msg=$('seniorStatus')?.textContent||'ICT Senior hazır.',e=root.PusulaBotEventText?.last(key);
 return {values:raw(),capabilities:Object.fromEntries(['scope','frame','strategy','aiScore','leverage','allocation','amount','cash','available','maxOpen','maxFrame','maxPair','target','stopPct'].map(x=>[x,true])),scopes:S().cardOptions(host(),{validated:true}),strategies:[...($('seniorModel')?.options||[])].map(o=>[o.value,o.textContent]),description:e&&!/hata|eksik|bekliyor|durdur/i.test(msg)?e.title+' · '+e.body:msg,locked,canStart:runtime.isCurrent()&&!active()&&!busy()&&!testRunning(),canStop:active()||runtime.wasActive(),canBacktest:!active()&&!busy()&&!testRunning()&&(!session()||S().isStandard(session().mode)),canDownloadTest:!!testResult(),testRunning:testRunning(),canAlarm:true};},
 riskContext:()=>({leverage:1,maxOpen:Math.min(3,Number($('seniorMaxPositions')?.value)||3),frameCount:raw()?.frame==='all'?8:1}),set,start(){if(!session())readPolicy();button('seniorStart');},stop:()=>button('seniorStop'),closeMarket,backtest({from,to}){if(!session())readPolicy();backtest(from,to);},stopTest,
 downloadTest(){const t=testResult(),rows=(t?.ledger||[]).map(p=>({botTag:'ICT SENIOR BOT',sym:p.symbol,tf:p.setupTf||p.tf,side:p.side===1?'LONG':'SHORT',entryAt:p.entryAt,t:p.exitAt,entry:p.entry,exit:p.exitPrice,qty:p.initialQty||p.qty,value:(p.initialQty||p.qty)*p.entry,pnl:p.net,fees:p.fees??p.entryFee+p.qty*p.exitPrice*.0005,funding:p.funding,stop:p.stop,fills:p.partialDone?[{price:p.partialPrice,at:p.partialAt}]:[],reason:p.reason+' · Mum zamanlı',status:'closed'}));download('ict-senior-backtest-mum-zamanli',V().historyHeaders,V().historyTable(rows));},history:journal,exportHistory:(h,r)=>download('ict-senior-islem-gecmisi',h,r),
 rules:()=>[...(body.querySelector('[data-pc-rule-tools] ul')?.querySelectorAll('li')||[])].map(x=>x.textContent),info:()=>['ICT Senior sanal işlemler; gerçek emir yok. Tek hedefli sürüm, kısmi TP1/2/3 yok. Asıl modelin işlem riski %1, toplam risk %3, en çok üç eşzamanlı ve 1x toplam nominal korunur. Gerçek Binance mumlarıyla geçmiş test yapılır, mum içi sıralama varsayımsaldır.','Özgün araştırma parametreleri korunur.'],alarm(){const b=[...body.querySelectorAll('[data-pc-rule-tools] button')].find(b=>b.textContent.trim()==='Alarm');if(b)b.click();else throw Error('Alarm kontrolü hazır değil.');}
 };
 withSavedEditor(adapter,{get:()=>draft,set:v=>{draft=v;},storage:runtime.dataStorage,key:store,running:()=>active()||runtime.wasActive(),existing:()=>!!session(),existingPolicy:()=>session()?.cardPolicy,existingValues:()=>session()?.cardPolicy??null,runtime,archive:()=>$('seniorNew'),validate:validateDraft});
 const view=V().mount(body,adapter),observer=new MutationObserver(()=>queueMicrotask(view.refresh));for(const el of [$('seniorStatus'),$('seniorStart'),$('seniorStop'),$('seniorList')])if(el)observer.observe(el,{subtree:true,attributes:true,childList:true,characterData:true,attributeFilter:['disabled']});
 return {readPolicy,refresh:view.refresh};
}
function mountHybrid({runtime,host,session,symbols,active,busy,testRunning,testResult,closeMarket}){
 const key='hybrid',body=$('hybridBody');if(!body||!root.__pcUnifiedSettingsEnabled||!P()||!V()||body.querySelector('[data-unified-bot]'))return null;
 body.dataset.pcUnifiedPreview='1';const store='pc-unified-card-v3:'+key;let draft;try{draft=JSON.parse(runtime.dataStorage.getItem(store)||'null');}catch{}
 if(!draft)draft={scope:$('hybridList')?.value||'current',frame:'all',strategy:'all',cash:Number($('hybridCash')?.value)||1000,leverage:1};else if(draft.leverage==null||draft.leverage==='')draft={...draft,leverage:1,_saved:false};
 const old=document.createElement('div');old.className='pc-unified-native-advanced';old.hidden=true;old.setAttribute('aria-hidden','true');for(const n of [...body.childNodes])old.append(n);body.append(old);
 const raw=()=>!active()&&!runtime.wasActive()?draft:session()?.risk?.cardPolicy??(!session()?draft:{scope:$('hybridList')?.value,frame:toFrame(session().alphaFrame),strategy:session().ict.model,cash:session().risk.initial});
 const staged=()=>session()?!!session().ict?.smc?.ynStage:!!$('hybridYnStage')?.checked;
 const readPolicy=()=>session()?session().risk.cardPolicy??null:(draft._saved?validateDraft():(()=>{throw Error('Önce ayarları kaydedin.');})());const validateDraft=()=>{const v=P().normalize(draft);if(!v.scope||!v.frame||!v.strategy)throw Error('Liste/parite, zaman ve strateji seçiniz.');if(v.cash===null||v.cash<100||v.cash>1000000)throw Error('Hibrit için 100–1.000.000 USDT kasa gerekli.');if(v.allocation!==null&&v.amount===null||v.allocation==='percent'&&v.available===null)throw Error('Teminat ayarı eksik.');if(v.tp3Stop!==null||v.tp2Stop!==null&&!staged())throw Error('TP2 sonrası stop için gerçek ICT kademeli çıkış açık olmalı.');return v;};
 function set(k,value){if(session()||busy())throw Error('Kayıtlı oturum sabit; önce güvenli yeni sanal oturum.');const next={...draft,[k]:value};if(k==='allocation'&&!value)next.amount=null;if(k==='allocation'&&value==='percent'&&Number(next.amount)>100)next.amount=null;P().normalize(next);draft=next;runtime.dataStorage.setItem(store,JSON.stringify(next));}
 const button=id=>{const b=$(id);if(!b||b.disabled)throw Error('Bu işlem mevcut oturumda kullanılamıyor.');b.click();};
 const journal=()=> (root.__pcRadarSummaryRows?.()||[]).filter(r=>r.botTag==='ALFA + ICT HİBRİT BOT').sort((a,b)=>(b.t||b.entryAt||0)-(a.t||a.entryAt||0));
 const adapter={key,summaryContext(){return summaryScope(host,raw()?.scope,active(),symbols?.());},current(){const locked=!!session()||active()||busy(),msg=$('hybridStatus')?.textContent||'Hibrit hazır.',e=root.PusulaBotEventText?.last(key);
 return {values:raw(),capabilities:Object.fromEntries(['scope','frame','strategy','aiScore','leverage','allocation','amount','cash','available','maxOpen','maxFrame','maxPair','target','stopPct','tp1Stop',...(staged()?['tp2Stop']:[])].map(x=>[x,true])),scopes:S().cardOptions(host()),strategies:[...($('hybridICTModel')?.options||[])].map(o=>[o.value,o.textContent]),description:e&&!/hata|eksik|bekliyor|durdur/i.test(msg)?e.title+' · '+e.body:msg,locked,canStart:runtime.isCurrent()&&!active()&&!busy(),canStop:active()||runtime.wasActive(),canBacktest:!active()&&!busy()&&!runtime.wasActive(),canDownloadTest:!!testResult(),testRunning:testRunning(),canAlarm:true};},
 riskContext:()=>({leverage:1,maxOpen:3,frameCount:raw()?.frame==='all'?8:1}),set,start(){if(!session())readPolicy();button('hybridForward');},stop:()=>button('hybridStop'),closeMarket,backtest({from,to}){if(!session())readPolicy();$('hybridFrom').value=from;$('hybridTo').value=to;button('hybridRun');},stopTest:()=>button('hybridStop'),
 downloadTest(){const t=testResult()?.results?.hybrid,rows=(t?.ledger||[]).map(p=>({botTag:'ALFA + ICT HİBRİT BOT',sym:p.symbol,tf:p.setupTf||p.tf||p.hours,side:p.side===1?'LONG':'SHORT',entryAt:p.entryAt,t:p.exitAt,entry:p.entry,exit:p.fills?.at(-1)?.price,qty:p.qty,value:p.qty*p.entry,pnl:p.realized,fees:p.fees,funding:p.funding,stop:p.revProtectStop??p.stop,fills:p.fills,reason:p.exitReason+' · Mum zamanlı',status:'closed'}));download('hibrit-backtest-mum-zamanli',V().historyHeaders,V().historyTable(rows));},history:journal,exportHistory:(h,r)=>download('hibrit-islem-gecmisi',h,r),
 rules:()=>[...(body.querySelector('[data-pc-rule-tools] ul')?.querySelectorAll('li')||[])].map(x=>x.textContent),info:()=>['Alfa + ICT bağımsız kurulumlar, ortak sanal kasa. Gerçek emir yok. Alfa TP1 kısmi / TP2 son hedef; ICT kademeli çıkış açıkken iki gerçek kısmi TP oluşabilir. Sadece gerçekleşen kısmi hedefin stopu uygulanır. Gerçek mum geçmiş testi; mum içi sıralama varsayımsal.'],alarm(){const b=[...body.querySelectorAll('[data-pc-rule-tools] button')].find(b=>b.textContent.trim()==='Alarm');if(b)b.click();else throw Error('Alarm kontrolü hazır değil.');}
 };
 withSavedEditor(adapter,{get:()=>draft,set:v=>{draft=v;},storage:runtime.dataStorage,key:store,running:()=>active()||runtime.wasActive(),existing:()=>!!session(),existingPolicy:()=>session()?.risk?.cardPolicy,existingValues:()=>session()?.risk?.cardPolicy??null,runtime,archive:()=>$('hybridNew'),validate:validateDraft});
 const view=V().mount(body,adapter),observer=new MutationObserver(()=>queueMicrotask(view.refresh));for(const el of [$('hybridStatus'),$('hybridForward'),$('hybridRun'),$('hybridStop'),$('hybridList')])if(el)observer.observe(el,{subtree:true,attributes:true,childList:true,characterData:true,attributeFilter:['disabled']});$('hybridYnStage')?.addEventListener('change',view.refresh);
 return {readPolicy,refresh:view.refresh};
}
function mountICT({runtime,host,session,symbols,active,phase,busy,testRunning,testResult,stopTest,closeMarket}){
 const key='ict',body=$('scIctBotPanel');if(!body||!root.__pcUnifiedSettingsEnabled||!P()||!V()||body.querySelector('[data-unified-bot]'))return null;
 body.dataset.pcUnifiedPreview='1';const store='pc-unified-card-v3:'+key;let draft;try{draft=JSON.parse(runtime.dataStorage.getItem(store)||'null');}catch{}
 if(!draft)draft={scope:$('ictList')?.value||'current',frame:'all',strategy:'all',cash:Number($('ictBalance')?.value)||1000};
 const old=document.createElement('div');old.className='pc-unified-native-advanced';old.hidden=true;old.setAttribute('aria-hidden','true');for(const n of [...body.childNodes])old.append(n);body.append(old);
 const raw=()=>!active()&&!runtime.wasActive()?draft:session()?.cardPolicy??(!session()?draft:{scope:$('ictList')?.value,frame:toFrame(session().tf),strategy:session().model,cash:session().balance});
 const staged=()=>session()?!!session().smc?.ynStage:!!$('ictYnStage')?.checked,partial=()=>staged()||(session()?session().cardNativeMode==='fixed'&&session().partial>0:$('ictMode')?.value==='fixed'&&Number($('ictPartial')?.value)>0);
 const readPolicy=()=>session()?session().cardPolicy??null:(draft._saved?validateDraft():(()=>{throw Error('Önce ayarları kaydedin.');})());const validateDraft=()=>{const v=P().normalize(draft);if(!v.scope||!v.frame||!v.strategy)throw Error('Liste/parite, zaman ve strateji seçiniz.');if(v.cash===null||v.cash<100||v.cash>1000000)throw Error('ICT için 100–1.000.000 USDT kasa gerekli.');if(v.allocation!==null&&v.amount===null||v.allocation==='percent'&&v.available===null)throw Error('Teminat ayarı eksik.');if(v.tp3Stop!==null||v.tp2Stop!==null&&!staged()||v.tp1Stop!==null&&!partial())throw Error('Seçilen stop için gerçek yerel kısmi TP ayarı gerekli.');return v;};
 function set(k,value){if(session()||busy())throw Error('Kayıtlı oturum sabit; önce güvenli yeni sanal oturum.');const next={...draft,[k]:value};if(k==='allocation'&&!value)next.amount=null;if(k==='allocation'&&value==='percent'&&Number(next.amount)>100)next.amount=null;P().normalize(next);draft=next;runtime.dataStorage.setItem(store,JSON.stringify(next));}
 const button=id=>{const b=$(id);if(!b||b.disabled)throw Error('Bu işlem mevcut oturumda kullanılamıyor.');b.click();};
 const journal=()=> (root.__pcRadarSummaryRows?.()||[]).filter(r=>r.botTag==='ICT BOT').sort((a,b)=>(b.t||b.entryAt||0)-(a.t||a.entryAt||0));
 const adapter={key,summaryContext(){return summaryScope(host,raw()?.scope,active(),symbols?.());},current(){const locked=!!session()||active()||busy(),msg=$('ictStatus')?.textContent||'ICT hazır.',e=root.PusulaBotEventText?.last(key);return {values:raw(),phase:phase?.(),capabilities:Object.fromEntries(['scope','frame','strategy','aiScore','leverage','allocation','amount','cash','available','maxOpen','maxFrame','maxPair','target','stopPct',...(partial()?['tp1Stop']:[]),...(staged()?['tp2Stop']:[])].map(x=>[x,true])),scopes:S().cardOptions(host()),strategies:[...($('ictModel')?.options||[])].map(o=>[o.value,o.textContent]),description:e&&!/hata|eksik|bekliyor|durdur/i.test(msg)?e.title+' · '+e.body:msg,locked,canStart:runtime.isCurrent()&&!active()&&!busy(),canStop:active()||runtime.wasActive(),canBacktest:!active()&&!busy()&&!runtime.wasActive(),canDownloadTest:!!testResult(),testRunning:testRunning(),canAlarm:true};},
 riskContext:()=>({leverage:1,maxOpen:3,frameCount:raw()?.frame==='all'?8:1}),set,start(){if(!session())readPolicy();button('ictStart');},stop:()=>button('ictStop'),closeMarket,backtest({from,to}){if(!session())readPolicy();$('ictFrom').value=from;$('ictTo').value=to;button('ictBacktest');},stopTest,
 downloadTest(){const t=testResult()?.portfolio,rows=(t?.closed||[]).map(p=>({botTag:'ICT BOT',sym:p.sym,tf:p.setupTf||p.hours,side:p.side===1?'LONG':'SHORT',entryAt:p.entryTime,t:p.exit,entry:p.entry,exit:p.exitPrice,qty:p.qty,value:p.qty*p.entry,pnl:p.net,fees:p.commission,funding:p.fund,stop:p.revProtectStop??p.stop,fills:p.fills,reason:p.reason+' · Mum zamanlı',status:'closed'}));download('ict-backtest-mum-zamanli',V().historyHeaders,V().historyTable(rows));},history:journal,exportHistory:(h,r)=>download('ict-islem-gecmisi',h,r),
 rules:()=>[...(body.querySelector('[data-pc-rule-tools] ul')?.querySelectorAll('li')||[])].map(x=>x.textContent),info:()=>['ICT gerçek kapanmış USD-M yapılarıyla sanal işlem; gerçek emir yok. Yeni ortak kartta tek sanal kasa ve azami 3 işlem/1x toplam nominal korunur. Eski bağımsız oturumlar değişmez. AI seçilirse gerçek FVG/OB kalite veya Perfect OB puanı ile gerçek Piyasa Nabzı birlikte gerekir; ikisinden biri yoksa işlem açılmaz. Gerçek kısmi TP yalnız yerel kısmi/kademeli çıkış ile uygulanır.'],alarm:()=>button('ictChartAlarm')
 };
 withSavedEditor(adapter,{get:()=>draft,set:v=>{draft=v;},storage:runtime.dataStorage,key:store,running:()=>active()||runtime.wasActive(),existing:()=>!!session(),existingPolicy:()=>session()?.cardPolicy,existingValues:()=>session()?.cardPolicy??null,runtime,archive:()=>$('ictNewSession'),validate:validateDraft});
 const view=V().mount(body,adapter),observer=new MutationObserver(()=>queueMicrotask(view.refresh));for(const el of [$('ictStatus'),$('ictStart'),$('ictBacktest'),$('ictStop'),$('ictList')])if(el)observer.observe(el,{subtree:true,attributes:true,childList:true,characterData:true,attributeFilter:['disabled']});for(const id of ['ictYnStage','ictPartial','ictMode'])$(id)?.addEventListener('change',view.refresh);
 return {readPolicy,refresh:view.refresh};
}
function mountNative(kind){
 const bridge=root.__pcNativeBotCardBridge,key=kind,body=$(kind==='avwap'?'scAvwap3xPerfPanel':'scCzfMtfPerfPanel');if(!bridge||!body||!root.__pcUnifiedSettingsEnabled||!P()||!V()||body.querySelector('[data-unified-bot]'))return null;
 const row=body.closest('[data-radar-bot]');body.dataset.pcUnifiedPreview='1';row?.setAttribute('data-pc-native-unified','1');const store='pc-unified-card-v3:'+key;
 const cloudLine=kind==='avwap'?document.createElement('div'):null;if(cloudLine){cloudLine.hidden=true;cloudLine.dataset.avwapCloudStatus='1';cloudLine.style.cssText='font-size:11px;font-weight:600;padding:4px 8px;line-height:1.35';row?.querySelector('.radar-bot-head')?.append(cloudLine);}
 let lastCloudId=null;function cloudSummary(s){if(cloudLine){if(s.cloud&&s.cloudId!=null&&s.cloudId!==lastCloudId){lastCloudId=s.cloudId;draft=draftDefaults({...s.session,_saved:false});}if(!s.cloud||s.cloudId==null)lastCloudId=null;cloudLine.hidden=!s.cloud;if(s.cloud&&cloudLine.textContent!==s.description)cloudLine.textContent=s.description;}return s;}
 let draft=null;function load(){try{draft=JSON.parse(bridge.storage.getItem(store)||'null');}catch{draft=null;}draft=draftDefaults(draft||{scope:'current',frame:'all',strategy:'all',cash:1000});}load();
 const old=document.createElement('div');old.className='pc-unified-native-advanced';old.hidden=true;old.setAttribute('aria-hidden','true');for(const n of [...body.childNodes])old.append(n);
 // The shared view retires other visible branches without changing native selector ancestry.
 body.append(old);let view=null,controller=null,worker=null,result=null,testRunning=false,testMsg='',seq=0;
 const raw=()=>{const x=bridge.session(kind);return x.session||x.legacyValues||draft;};
 const validate=()=>{const p=P().normalize(draft);if(!p.scope||!p.frame||!p.strategy)throw Error('Liste/parite, zaman ve strateji seçiniz.');if(p.cash===null||p.cash<=0)throw Error('Kasa bakiyesi gerekli.');if(p.allocation!==null&&p.amount===null||p.allocation==='percent'&&p.available===null)throw Error('Teminat ayarı eksik.');if(p.tp2Stop!==null||p.tp3Stop!==null||p.tp1Stop!==null&&!bridge.partial(kind,p))throw Error('Seçilen stop için gerçek kısmi kâr kuralı gerekli.');return p;};
 const set=(k,v)=>{if(bridge.session(kind).active||testRunning)throw Error('Çalışan oturumun ayarları korunur; önce güvenli şekilde durdurun.');const next={...draft,[k]:v};if(k==='allocation'&&!v)next.amount=null;if(k==='allocation'&&v==='percent'&&Number(next.amount)>100)next.amount=null;P().normalize(next);draft=next;bridge.storage.setItem(store,JSON.stringify(next));};
 const stopTest=()=>{seq++;controller?.abort();controller=null;worker?.terminate();worker=null;testRunning=false;testMsg='Geçmiş test durduruldu; sanal kayıtlar korunuyor.';view?.refresh();};
 function backtest({from,to}){
   const raw=validate(),p=kind==='avwap'?{...raw,scope:root.PusulaAlfaKrakenPairs.testScope(bridge.host(),raw.scope,$('scan-bar-list')?.value||'',bridge.session(kind).cloud)}:raw;
   const token=++seq;controller=new AbortController();const signal=controller.signal;testRunning=true;testMsg='Geçmiş USD-M verisi hazırlanıyor.';view?.refresh();void (async()=>{try{const input=await bridge.prepare(kind,p,from,to,signal,msg=>{if(token===seq){testMsg=msg;view?.refresh();}});if(token!==seq||signal.aborted)return;worker=new Worker(new URL('native-card-worker.js?v=rev5',location.href));worker.onmessage=e=>{if(token!==seq)return;testRunning=false;controller=null;worker?.terminate();worker=null;if(e.data.ok){result=e.data.result;testMsg='Mum bazlı geçmiş test · '+result.closed+' kapanan · Net '+result.net.toFixed(2)+' USDT · Varsayımsal sonuç.';}else testMsg='Geçmiş test: '+e.data.error;view?.refresh();};worker.onerror=e=>{if(token===seq){stopTest();testMsg='Geçmiş test: '+(e.message||'Motor hatası');view?.refresh();}};worker.postMessage({kind,input});}catch(e){if(token===seq){stopTest();testMsg='Geçmiş test: '+e.message;view?.refresh();}}})();}
 const journal=()=>bridge.history(kind).map(r=>({...r,initialQty:r.cardInitialQty??r.initialQty,fees:r.fees??null,funding:r.funding??null,stop:r.revProtectStop??r.stop,qty:r.cardInitialQty??r.qty,fills:r.fills??r.revFills??[r.avwap3xPartialFill,r.czfLiqPartialFill].filter(Boolean)}));
 const adapter={key,summaryContext(){const s=cloudSummary(bridge.session(kind));const context=summaryScope(bridge.host,raw()?.scope,s.active,s.summaryPairs);return s.cloud?{...context,rows:s.rows}:context;},current(){const s=bridge.session(kind),e=root.PusulaBotEventText?.last(key),partial=bridge.partial(kind,raw());return {values:raw(),capabilities:Object.fromEntries(['scope','frame','strategy','aiScore','leverage','allocation','amount','cash','available','maxOpen','maxFrame','maxPair','target','stopPct',...(partial?['tp1Stop']:[])].map(x=>[x,true])),scopes:S().cardOptions(bridge.host()),strategies:kind==='avwap'?[['protected','Korumalı TP1 / TP2'],['pure','Saf #3 AVWAP'],['net_1','%1 net'],['net_2','%2 net'],['net_5','%5 net'],['tp1_1_pure','TP1 %1 + #3']]:[['signal','MTF-CZF · AL/SAT'],['line','MTF-CZF · AVWAP'],['makine','MAK-CZF'],['liq','LIQ-CZF'],['rev25','RBB · %25 ara kâr'],['rev50','RBB · %50 ara kâr + ekleme'],['rev75','RBB · %75 ara kâr']],description:testMsg|| (e&&!/hata|eksik|bekliyor|durdur/i.test(s.description)?e.title+' · '+e.body:s.description)+(s.legacy?' · Önceki oturum korunuyor.':''),locked:s.active||testRunning,canStart:s.canStart&&!testRunning,canStop:s.active,canBacktest:!s.active&&!testRunning,canDownloadTest:!!result,testRunning,canAlarm:true};},
 riskContext:()=>{const s=bridge.session(kind);return {leverage:s.leverage,maxOpen:s.maxOpen,frameCount:raw()?.frame==='all'?8:1};},set,start(){const p=validate();testMsg='';return bridge.start(kind,p);},stop(){testMsg='';return bridge.stop(kind);},closeMarket(){testMsg='';return bridge.closeMarket(kind);},backtest,stopTest,downloadTest(){const rs=(result?.ledger||[]).map(p=>({botTag:kind==='avwap'?'AVWAP-3XG':'CZF MTF',sym:p.symbol,tf:p.frame,side:p.side===1?'LONG':'SHORT',entryAt:p.entryAt,t:p.exitAt,entry:p.entry,exit:p.exitPrice,qty:p.initialQty,value:p.initialQty*p.entry,pnl:p.net,fees:p.fees,funding:p.funding,stop:p.revProtectStop??p.stop,fills:p.fills,reason:p.reason+' · Mum zamanlı',status:'closed'}));download(key+'-backtest-mum-zamanli',V().historyHeaders,V().historyTable(rs));},history:journal,exportHistory:(h,r)=>download(key+'-islem-gecmisi',h,r),
 rules:()=>kind==='avwap'?['Üç Highest aynı yön ve karşıt 3/3 yoksa SHORT; üç Lowest için LONG.','#3 karşıt AVWAP çıkış ve doğrulanmış gerçek alış/satış kotasyonu.','Parite başına tek açık AVWAP işlemi; ayarlardaki sınırlar üst sınırdır.']:/^rev(?:25|50|75)$/.test(raw()?.strategy||'')?['Ana RBB: 12 mum içinde ters yönde bölge dışında kapanış; fitil yeterli değil; yeni uç oluşursa son ters mumdan takip yenilenir. 28 mumda son yapı tepe/dip kapanışıyla flip.','90 mum içinde teyitli HH/LL fitil seviyesinin ötesinde kapanış; kırılan mum gövdesine geri kapanış ters işlem.','Trend çizgisi önceki iki kapanmış mumun LONG için en düşüğü, SHORT için en yükseğidir. Ters yönde kapanışta yalnız kârlı seçilen %'+raw().strategy.slice(3)+' pozisyon kapanır (TP1). TP1 öncesi teyitli HH/LL, sonrasında etiket mumunun dip/tepesi koruyucu stop olur. Stopta kalan kapanır ve ters yön etiketi oluşur; bot risk sınırları geçerlidir.',...(raw().strategy==='rev50'?['Ara kârdan sonra aynı yönlü yeni etiket kalan miktar kadar ekler; kasa ve önceki koruyucu stop korunur, yeni trend kırılımında yeniden %50 kapanır.']:[]),'Kalan miktar ters etiket veya etkin koruyucu stopla kapanır. Gerçek emir yok.']:['MTF-CZF: uygun AL/SAT veya AVWAP doğuşu ve üst zaman teyidi.','Seçilen gerçek MAK-CZF / LIQ-CZF göstergesi ve kapanmış mumlarla değerlendirilir.','Parite başına tek açık işlem; açık işlemler durdurulunca güvenli izleme devam eder.'],
 info:()=>/^rev(?:25|50|75)$/.test(raw()?.strategy||'')?['RBB seçili zamanlarda bağımsız kapanmış RBB ve flip sinyalleri kullanır. İzleme çizgisi kaybolması tek başına satış değildir. %'+raw().strategy.slice(3)+' ara kâr yalnız gerçek, maliyet sonrası pozitif USD-M fiyatıyla işlenir; kalan miktar ters etiket veya stopla kapanır. Geçmiş test kapanıştan sonraki erişilebilir mum fiyatı ve maliyetleri kullanır; gerçek emir yok.']:[kind==='avwap'?'Tümü, seçili özgün AVWAP çıkış biçimiyle tüm 3/3 girişleri tarar. Kraken Bulut Botu 1–6 seçili USDT paritesi ve 1x; fiyat stopları sunucuda yaklaşık dakika aralığıyla kontrol edilir. Binance AI/Yapısal stop eşiği doğrulanmadığında başlatılmaz. Korumalı veya TP1 + #3 modunda gerçek yarım kâr vardır.':'Tümü, seçili özgün CZF göstergesinin gerçek giriş kurallarını kullanır; MTF için AL/SAT ve AVWAP doğuşu. LIQ-CZF yerel kısmi kâr seçili ise TP1 stopu etkinleşir. RR için gerçek başlangıç stopu gerekir.','RBB seçimi: her zaman diliminde bağımsız RBB/flip, izleme çizgisine bağlı %25/%50/%75 ara kâr ve son teyitli HH/LL seviyesinde koruyucu stop.', 'Gerçek emir yok. Geçmiş testte gerçek Binance mumları ve fonlama kullanılır; canlı alış/satış kotasyonu farklı olabilir. Kasa ve zaman sınırları mevcut motorun bir pariteye tek pozisyon kuralını gevşetmez.'],alarm(){
  // The legacy CZF panel is retired inside unified Radar. Its chart bell still
  // mirrors the original CZF fields and forwards Save to their own controller.
  if(kind==='czf'&&document.documentElement.hasAttribute('data-mobile-ring')&&matchMedia('(max-width:767px)').matches){
   const bell=$('chartBotOrb-czf')?.querySelector('.ict-drawer button[aria-label$=" alarmı"]');
   if(!bell)throw Error('CZF alarmı henüz hazır değil.');
   bell.click();return;
  }
  return bridge.alarm(kind);
 }};
 withSavedEditor(adapter,{get:()=>draft,set:v=>{draft=v;},storage:bridge.storage,key:store,running:()=>bridge.session(kind).active,existing:()=>false,existingValues:()=>bridge.session(kind).session||bridge.session(kind).legacyValues,validate});
 if(kind==='avwap'){
   const current=adapter.current;
   adapter.current=()=>root.PusulaAlfaKrakenPairs.cloudCard(current(),!!bridge.session(kind).cloud,bridge.host(),$('scan-bar-list')?.value||'');
 }
 view=V().mount(body,adapter);const observer=new MutationObserver(()=>queueMicrotask(view.refresh));for(const el of [kind==='avwap'?$('scAvwap3xgScanStatus'):$('czfMtfRadarRow')?.querySelector('[data-czf-multi-status]'),kind==='avwap'?$('scAvwap3xgStatus'):$('czfMtfRadarRow')?.querySelector('.radar-bot-state')])if(el)observer.observe(el,{subtree:true,childList:true,characterData:true});
 const timer=setInterval(()=>{if(!body.isConnected){clearInterval(timer);stopTest();return;}if(!body.hidden)view.refresh();},1500);if(kind==='avwap')root.addEventListener('pusula-avwap-paper-state',()=>{view.refresh();root.PusulaPremiumBotSummary?.refreshAll();});root.addEventListener('pusula-paper-account-ready',()=>{stopTest();result=null;testMsg='';load();view.rebindProfile?.();view.refresh();});return view;
}
root.PusulaBotSettingsAdapters={mountResearch,mountAlfa,mountSenior,mountHybrid,mountICT,mountNative};
function bootNative(){if(!root.__pcUnifiedSettingsEnabled)return;let tries=0;const task=()=>{for(const key of ['avwap','czf'])mountNative(key);if(++tries<60&&(!document.querySelector('[data-unified-bot=avwap]')||!document.querySelector('[data-unified-bot=czf]')))setTimeout(task,250);};task();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(bootNative,50),{once:true});else setTimeout(bootNative,50);
})(globalThis);

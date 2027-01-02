/* Chart-only adapters. Original Radar forms, alarm handlers and bot engines remain authoritative. */
(()=>{
'use strict';
const q=(s,r=document)=>r.querySelector(s),all=(s,r=document)=>[...r.querySelectorAll(s)];
const prefsKey='pusula_chart_other_bots_v1',results=new Map(),controls=new Map();
let prefs={};try{prefs=JSON.parse(localStorage.getItem(prefsKey)||'{}')||{}}catch{}
// GERAR has independently scoped paper records; keep only its chart/alarm
// preferences under the same verified account identity, never the shared key.
let rangePrefOwner=null;
const rangeOwner=()=>String(window.__pcPaperContext?.()?.owner??'guest');
const rangePrefsKey=o=>prefsKey+':range:'+encodeURIComponent(o);
const save=()=>{try{
 const shared={...prefs};delete shared.range;
 localStorage.setItem(prefsKey,JSON.stringify(shared));
 if(rangePrefOwner!==null&&rangePrefOwner===rangeOwner()&&prefs.range)localStorage.setItem(rangePrefsKey(rangePrefOwner),JSON.stringify(prefs.range));
 return true;
}catch{return false;}};
const redraw=()=>window.__pcIctHost?.()?.sched?.();
const btn=(title,html)=>{const b=document.createElement('button');b.type='button';b.title=title;b.setAttribute('aria-label',title);b.innerHTML=html;return b};
const eyeIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="ict-eye-slash" d="m3 3 18 18"/></svg>';
const bellIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 20a2 2 0 0 0 4 0"/></svg>';
const research=[['hybrid','Alfa + ICT Hibrit Bot','HBR'],['sniper','Sniper SMC Bot','SNP'],['star','STAR-EA Bot','STAR'],['bakome','BAKOME Gold Scalper','BAK'],['darula','Darula ICT-EA Bot','DAR'],['apex','APEX Kill Zone Bot','APEX'],['senior','ICT Senior Bot','ICT-S'],['fractal','Fractal Ultra Pro Bot','FRCT'],['rev','RBB Bot','RBB'],['obvx','OBV-X Bot','OBVX'],['range','GERAR-CZF Bot','GERAR']];
const researchKeys=new Set(research.map(x=>x[0]));
const labels=[['alfa','Alfa Bot','ALFA'],['avwap','AVWAP-3XG','3XG'],['czf','CZF MTF','CZF'],...research];
const source=(key)=>researchKeys.has(key)?q('#'+key+'BotCard'):key==='alfa'?q('#scAlfaBotPanel'):q('[data-radar-bot="'+(key==='avwap'?'AVWAP-3X':'CZF MTF')+'"]');
// A research bot's Radar card and chart bell edit the same forward-only alarm preferences.
function renderResearchAlarm(key,parent){
 if(!researchKeys.has(key)||!parent)throw Error('Bot alarmı hazır değil.');
 const setup=prefs[key]||(prefs[key]={attached:false,visible:true});
 const cfg=setup.alarmPrefs||(setup.alarmPrefs={enabled:!!setup.alarm,entry:true,tp:true,exit:true,sound:true,armedAt:Date.now()});
 const box=document.createElement('div');box.className='pc-research-alarm';box.dataset.researchAlarm=key;
 const fields=[['enabled','Bot alarmı açık'],['entry','İşlem açıldığında / eklendiğinde'],['tp','TP gerçekleştiğinde'],['exit','İşlem kapandığında'],['sound','Sesli bildirim']];
 const status=document.createElement('p');status.setAttribute('role','status');status.dataset.alarmSave='';status.textContent='Tercihler otomatik kaydedilir.';
 for(const [k,label] of fields){
  if(key==='obvx'&&k==='tp')continue;
  const l=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=!!cfg[k];check.dataset.alarmOption=k;l.append(check,document.createTextNode(' '+(key==='obvx'&&k==='entry'?'İşlem açıldığında':label)));
  check.onchange=()=>{const before={...cfg};cfg[k]=check.checked;if(k==='enabled'&&check.checked)cfg.armedAt=Date.now();const ok=save();
   if(!ok)Object.assign(cfg,before);
   for(const container of all('[data-research-alarm]'))if(container.dataset.researchAlarm===key){
    for(const c of all('[data-alarm-option]',container))c.checked=!!cfg[c.dataset.alarmOption];
    const note=q('[data-alarm-save]',container);if(note)note.textContent=ok?'Alarm tercihleri kaydedildi.':'Alarm tercihleri kaydedilemedi; önceki ayarlar korundu.';
   }
   if(ok&&k==='enabled'&&cfg.enabled)window.__pcIctHost?.()?.requestBotPermission?.();
  };box.append(l);
 }
 const n=document.createElement('p');n.textContent='Yalnız gerçek ileri sanal giriş/ekleme/TP/çıkışlar. Tarihsel test ve grafik önizlemesi alarm üretmez. Telefon bildirimi için cihaz eşleştirme ve çalışan bot/veri bağlantısı gerekir.';
 if(key==='obvx')n.textContent='Yalnız çalışan sanal botun giriş ve çıkışları bildirilir. Tarihsel test alarm üretmez. Açık ekran ve veri bağlantısı gerekir.';
 box.append(status,n);parent.append(box);
}
window.__pcRenderResearchAlarm=renderResearchAlarm;
function closeCards(except){all('.ict-chart-card:not([hidden])').forEach(c=>{if(c!==except)c.dispatchEvent(new Event('ict-close'))})}
function originalFields(key,alarm=false){
 const root=source(key);if(!root)return [];
 if(researchKeys.has(key))return alarm?[]:all('input,select',q('#'+key+'Body')||root).filter(e=>e.type!=='hidden'&&e.type!=='file');
 if(key==='alfa')return alarm?all('#scAlfaCfgAlarmOn,#scAlfaCfgSound',root):root.dataset.alfaMain==='v2'?all('#alfaPa2Root select,#alfaPa2Settings input',root):all(':is(.alfa-old-body.alfa-scope-bar,.alfa-old-body .alfa-scope-bar) select,:is(.alfa-old-body.alfa-scope-bar,.alfa-old-body .alfa-scope-bar) input,#scAlfaSettingsBox input,#scAlfaSettingsBox select',root);
 if(alarm)return key==='czf'?all('#czfMtfAlerts input',root):[];
 return all('.radar-bot-config input,.radar-bot-config select,.radar-bot-body input,.radar-bot-body select,#czfMtfRules input,#czfMtfRules select',root).filter(e=>e.type!=='hidden'&&e.type!=='file');
}
function mirror(form,field,key,i){
 const label=document.createElement('label'),original=field.closest('label');
 const name=field.getAttribute('aria-label')||(original?[...original.childNodes].filter(n=>n.nodeType===3||n.nodeName==='SPAN').map(n=>n.textContent).join(' ').trim():'')||field.title||field.name||field.id||'Ayar';
 const content=document.createElement('span');content.textContent=name;
 const clone=field.cloneNode(true);clone.removeAttribute('id');clone.removeAttribute('form');clone.removeAttribute('aria-controls');clone.dataset.originalId=field.id;clone.name='chart-'+key+'-'+(field.type==='radio'?field.name:i);window.PusulaBotTime.set(clone,window.PusulaBotTime.get(field));if(field.type==='checkbox'||field.type==='radio')clone.checked=field.checked;
 // Forward through the real control, including its radio group and change handlers.
 const apply=()=>{if(field.disabled)return;if(field.type==='checkbox'||field.type==='radio'){field.checked=clone.checked;}else window.PusulaBotTime.set(field,window.PusulaBotTime.get(clone));field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));for(const c of form.querySelectorAll('[data-original-id]')){const orig=document.getElementById(c.dataset.originalId);if(!orig)continue;if(c.type==='checkbox'||c.type==='radio')c.checked=orig.checked;else window.PusulaBotTime.set(c,window.PusulaBotTime.get(orig));}};
 clone.addEventListener('change',apply);
 if(field.type==='number'||field.type==='text'||field.type==='date')clone.addEventListener('input',()=>{if(clone.value!==''&&clone.checkValidity()){field.value=clone.value;field.dispatchEvent(new Event('input',{bubbles:true}));}});
 clone.disabled=field.disabled;const o=new MutationObserver(()=>{clone.disabled=field.disabled});o.observe(field,{attributes:true,attributeFilter:['disabled']});label.addEventListener('bot-release',()=>o.disconnect(),{once:true});label.append(content,clone);form.append(label);if(window.PusulaBotTime.is(field))window.PusulaBotTime.set(clone,window.PusulaBotTime.get(field));
}
function proxyAction(parent,original,name){
 if(!original)return;const b=btn(name||original.textContent.trim(),name||original.textContent.trim());b.disabled=original.disabled;
 b.onclick=()=>{if(original.disabled)return;original.click();b.disabled=original.disabled;redraw()};parent.append(b);
 const obs=new MutationObserver(()=>{b.disabled=original.disabled});obs.observe(original,{attributes:true,attributeFilter:['disabled']});parent.addEventListener('bot-release',()=>obs.disconnect(),{once:true});
}
function mount(key,label,short){
 const root=source(key),row=q('#ictChartBots'),cw=q('#cw');if(!root||!row||!cw||controls.has(key))return;
 const isResearch=researchKeys.has(key);
 const host=isResearch?q('#'+key+'Body .alfa-scope-bar',root):key==='alfa'?q('.alfa-actions',root):(q('.legacy-bot-detail-tools',root)||q('.radar-bot-titleline',root));
 const show=btn(label+' grafikte göster','Grafikte göster');show.className='sc-ai-perf-btn bot-chart-show';show.dataset.chartBot=key;if(!host)return;if(isResearch){const actions=q('#'+key+(key==='senior'?'Start':'Forward'))?.parentElement;if(actions){const body=q('#'+key+'Body');body.prepend(actions);actions.prepend(show);}else host.prepend(show);}else host.append(show);
 let setup;
 if(key==='range'){
  rangePrefOwner=rangeOwner();
  try{setup=JSON.parse(localStorage.getItem(rangePrefsKey(rangePrefOwner))||'null');}catch{}
  if(!setup||typeof setup!=='object')setup={attached:false,visible:true};
 }else setup=prefs[key]||{attached:false,visible:true};
 prefs[key]=setup;
 const orb=document.createElement('div');orb.className='ict-orb';orb.id='chartBotOrb-'+key;orb.dataset.chartBot=key;
 const ball=btn(label,short);ball.className='ict-ball';ball.setAttribute('aria-expanded','false');const drawer=document.createElement('div');drawer.className='ict-drawer';
 const gear=btn(label+' ayarları','⚙'),alarm=btn(label+' alarmı',bellIcon),eye=btn(label+' grafikte göster',eyeIcon),remove=btn(label+' grafik katmanını kaldır','×');drawer.append(gear,alarm,eye,remove);orb.append(ball,drawer);row.append(orb);
 for(const ev of ['pointerdown','touchstart','dblclick'])orb.addEventListener(ev,e=>e.stopPropagation(),{passive:true});
 const card=document.createElement('section');card.id='chartBotCard-'+key;card.className='ict-chart-card';card.hidden=true;cw.append(card);
 for(const ev of ['pointerdown','touchstart','dblclick','wheel'])card.addEventListener(ev,e=>e.stopPropagation(),{passive:true});
 const close=()=>{card.querySelector('.bot-chart-actions')?.dispatchEvent(new Event('bot-release'));card.querySelectorAll('.bot-chart-fields label').forEach(l=>l.dispatchEvent(new Event('bot-release')));card.hidden=true;card.replaceChildren()};card.addEventListener('ict-close',close);
 const alfaEye=q('#scAlfaOverlayBtn');
 const setAlfaVisible=(v)=>{if(key==='alfa'&&alfaEye&&alfaEye.classList.contains('on')!==v)alfaEye.click()};
 const profile=window.PusulaBotProfileSettings;
 const saveLayer=()=>profile?.saveLayer(key,setup.attached,setup.visible);
 const sync=(persist=true)=>{orb.hidden=!setup.attached;orb.dataset.visible=String(setup.visible);eye.setAttribute('aria-pressed',String(setup.visible));eye.querySelector('.ict-eye-slash').style.display=setup.visible?'none':'';show.textContent=setup.attached&&setup.visible?'Grafikte göster ✓':'Grafikte göster';show.classList.toggle('on',setup.attached&&setup.visible);const status=key==='alfa'?(q('#alfaPa2Badge')?.textContent==='Açık'?'Açık':q('#scAlfaStatePill')?.textContent):(isResearch?q('#'+key+'Badge'):q('.radar-bot-state',root))?.textContent;orb.dataset.running=String(/çalışıyor|aktif|test et|açık/i.test(status||'')&&!/durdur|kapalı/i.test(status||''));const badge=isResearch?q('#'+key+'Badge'):null;if(badge)badge.dataset.phase=orb.dataset.running==='true'?'active':'idle';if(persist)save()};
 const restoreLayer=()=>{
   const p=profile?.layer(key);
   if(!p||!orb.isConnected||key==='range'&&rangePrefOwner!==rangeOwner())return;
   setup.attached=p.attached;setup.visible=p.visible;sync(false);redraw();
 };
 show.onclick=()=>{if(key==='obvx')window.__pcSelectObvxFrame?.();setup.attached=setup.visible=true;setAlfaVisible(true);sync();saveLayer();row.dispatchEvent(new CustomEvent('pc-bot-show',{detail:orb}));redraw();if(key==='alfa')window.__pcAlfaChartHint?.()};
 ball.onclick=()=>ball.setAttribute('aria-expanded',String(orb.classList.toggle('open')));
 eye.onclick=()=>{setup.visible=!setup.visible;setAlfaVisible(setup.visible);sync();saveLayer();redraw();if(key==='alfa'&&setup.visible)window.__pcAlfaChartHint?.()};
 remove.onclick=()=>{setup.attached=false;setup.visible=false;setAlfaVisible(false);orb.classList.remove('open');ball.setAttribute('aria-expanded','false');close();sync();saveLayer();redraw()};
 function open(alarmMode){
  closeCards(card);close();const h=document.createElement('header'),title=document.createElement('strong'),x=btn('Kapat','×');title.textContent=label+(alarmMode?' · Alarm':' · Ayarlar');h.append(title,x);x.onclick=close;card.append(h);
  if(isResearch&&alarmMode&&['rev','obvx','range'].includes(key)){renderResearchAlarm(key,card);card.hidden=false;return;}
  if(isResearch&&alarmMode){
    const fields=[['enabled','Bot alarmı açık'],['entry','İşlem açıldığında'],['tp','TP gerçekleştiğinde'],['exit','İşlem kapandığında'],['sound','Sesli bildirim']];
    const cfg=setup.alarmPrefs||(setup.alarmPrefs={enabled:!!setup.alarm,entry:true,tp:true,exit:true,sound:true,armedAt:Date.now()});
    for(const [k,label]of fields){const l=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=!!cfg[k];l.append(check,document.createTextNode(' '+label));check.onchange=()=>{cfg[k]=check.checked;if(k==='enabled'&&check.checked){cfg.armedAt=Date.now();window.__pcIctHost?.()?.requestBotPermission?.();}save();};card.append(l);}
    const n=document.createElement('p');n.textContent='Yalnız gerçekleşen ileri sanal giriş/TP/çıkışlar. Bilgisayar ve telefon için arka plan bildirimi ve cihaz eşleştirmesi gerekir.';card.append(n);card.hidden=false;return;}

  if(isResearch&&!alarmMode){const sel=q('#'+key+'List');if(sel&&!sel.disabled){const v=sel.value,lists=window.__pcIctHost?.()?.favLists||[];if(window.PusulaBotScope)window.PusulaBotScope.fill(sel,window.__pcIctHost?.(),{validated:key==='senior'});else{sel.replaceChildren(new Option('Grafikteki parite','current'),...lists.map(x=>new Option(x.name||x.id,'fl:'+x.id)));if([...sel.options].some(o=>o.value===v))sel.value=v;}}}
  if(alarmMode&&key==='avwap'){
   if(document.documentElement.hasAttribute('data-mobile-ring')&&matchMedia('(max-width:767px)').matches&&window.__pcNativeBotCardBridge?.alarm){
     close();
     if(!q('#scanProWrap')?.getClientRects().length)q('#pcMobRadarBtn')?.click();
     window.__pcNativeBotCardBridge.alarm('avwap');
     return;
   }
   const original=q('.radar-bot-notify',root);if(original&&!original.disabled){close();original.click();return;}const n=document.createElement('small');n.textContent='AVWAP-3XG bildirimleri masaüstünde yönetilir.';card.append(n);card.hidden=false;return;}
  if(alarmMode&&key==='czf'&&q('#czfMtfAlerts')?.hidden)q('.radar-bot-notify',root)?.click();
  if(!alarmMode&&key==='alfa'&&(root.dataset.alfaMain==='v2'?q('#alfaPa2Settings')?.hidden:q('#scAlfaSettingsBox')?.hidden))q('#scAlfaSettingsBtn')?.click();
  const f=document.createElement('div');f.className='bot-chart-fields';for(const [i,field] of [...new Set(originalFields(key,alarmMode))].entries())mirror(f,field,key,i);card.append(f);
  const a=document.createElement('div');a.className='bot-chart-actions';card.append(a);
  if(alarmMode){proxyAction(a,key==='alfa'?q('#scAlfaSaveCfgBtn'):q('[data-czf-save-alerts]',root),'Kaydet');if(key==='alfa')proxyAction(a,q('#scAlfaTestAlarmBtn'),'Test Alarmı');}
  else if(isResearch){for(const [id,t] of [[key+(key==='senior'?'Start':'Forward'),'▶ Test Et · Başlat/Devam'],[key+'Stop','⏹ Durdur'],[key+'Run','Backtest'],[key+'New','Yeni sanal oturum']])proxyAction(a,q('#'+id),t);}
  else if(key==='alfa'){for(const [id,t] of [[root.dataset.alfaMain==='v2'?'alfaPa2SaveCfg':'scAlfaSaveCfgBtn','Kaydet'],['scAlfaStartBtn','Listeyi Başlat / Devam'],['scAlfaStopBtn','Durdur']])proxyAction(a,q('#'+id),t);}
  else{for(const [sel,t] of [['.radar-bot-save','Kaydet'],['.radar-bot-kur','Botu Kur'],['.radar-bot-stop','Botu Durdur']])proxyAction(a,q(sel,root),t);}
  if(!alarmMode){
   window.PusulaBotCards?.install(key,card,true);
   const section=document.createElement('section');section.className='sc-ai-perf-panel';section.dataset.setupList=key;card.append(section);renderWatchList(key,section);
  }
  if(!f.childElementCount){const n=document.createElement('small');n.textContent='Bu cihazda düzenlenebilir ayar yok.';card.append(n)}
  card.hidden=false;
 }
 gear.onclick=()=>{if(window.__pcUnifiedSettingsEnabled&&window.PusulaBotSettingsView?.openRadar(key)){close();return;}open(false);};alarm.onclick=()=>open(true);if(key==='rev')alarm.id='revChartAlarm';if(key==='obvx')alarm.id='obvxChartAlarm';
 const statusEl=key==='alfa'?q('#scAlfaStatePill'):(isResearch?q('#'+key+'Badge'):q('.radar-bot-state',root));const statusObserver=statusEl?new MutationObserver(sync):null;if(statusEl)statusObserver.observe(statusEl,{childList:true,characterData:true,subtree:true});
 if(key==='alfa')window.__pcShowAlfaPaperLayer=()=>{
   setup.attached=setup.visible=true;sync();row.dispatchEvent(new CustomEvent('pc-bot-show',{detail:orb}));redraw();
 };
 controls.set(key,{setup,sync,restoreLayer,...(key==='range'?{dispose:()=>{statusObserver?.disconnect();close();orb.remove();card.remove();show.remove();}}:{})});if(key==='alfa'&&setup.attached)setAlfaVisible(setup.visible);sync();restoreLayer();
}
window.addEventListener('pusula-bot-layer-settings',()=>{for(const c of controls.values())c.restoreLayer?.();});
function norm(s){return String(s||'').toUpperCase().replace(/^BINANCE:/,'').replace(/\.P$/,'')}
function stamp(v){return typeof v==='number'?v:Date.parse(v)}
function tfMs(v){if(v==='1d')return 86400000;if(v==='1w')return 604800000;if(Number.isFinite(v))return v*3600000;const m=String(v||'').trim().match(/^(\d+(?:\.\d+)?)\s*(dk|d|m|sa|s|h|G|H|w)/);if(!m)return null;return +m[1]*({dk:60000,d:60000,m:60000,sa:3600000,s:3600000,h:3600000,G:86400000,H:604800000,w:604800000}[m[2]]||0);}
// GERAR records own the execution frame, venue and contract; no fallback to
// the current chart, a signal/upper frame, or a same-named spot instrument.
function rangeRecordedSpan(p){
 const frameMs=v=>{const m=typeof v==='string'&&v.match(/^(2|4|6|8|12)(?:h|s)$/);return m?Number(m[1])*3600000:0;};
 const frames=[p.frame,p.tf].filter(v=>v!=null&&v!=='').map(frameMs);
 if(!frames.length||!frames[0]||frames.some(v=>v!==frames[0]))return 0;
 if(p.market!=null&&p.market!=='BINANCE_USDM'||p.testExchange!=null&&p.testExchange!=='bnf')return 0;
 if(p.market!=='BINANCE_USDM'&&p.testExchange!=='bnf')return 0;
 const names=[p.sym,p.symbol].filter(v=>v!=null&&v!=='').map(v=>norm(v));
 if(!names.length||!/^([A-Z0-9]{1,25})USDT$/.test(names[0])||names.some(v=>v!==names[0]))return 0;
 return frames[0];
}
// Each installed GERAR lane has its own independent cash and session.
// Only exact recorded reversal executions in that same lane may be merged.
function rangeExecutionIdentity(p){
 const parts=String(p.id??'').split('|');
 if(parts.length<6||parts[0]!=='BINANCE_USDM')return null;
 const [session,signal,direction]=parts.slice(-3),symbol=parts.at(-4),key=parts.slice(0,-2).join('|');
 if(!/^\d+$/.test(session)||!/^\d+$/.test(signal)||!['1','-1'].includes(direction)||!Number.isSafeInteger(Number(session))||
    Number(p.sessionStart)!==Number(session)||Number(p.signalAt)!==Number(signal)||Number(p.side)!==Number(direction)||symbol!==norm(p.sym||p.symbol))return null;
 return key;
}
function sameFrame(p,ms){const x=tfMs(p.signalTf??p.tf??p.hours??(p.mode==='swing'?4:null));if(p.observed||p.setupTf||p.signalTf)return !!ms&&(x===ms||tfMs(p.setupTf)===ms||tfMs(p.htf)===ms);return !x||!ms||x===ms||tfMs(p.htf)===ms;}

// Display only recorded entry capital; never substitute a configured or guessed amount.
const entryMoney=(p,price)=>{
 const positive=v=>v!=null&&v!==''&&Number.isFinite(Number(v))&&Number(v)>0;
 for(const v of [p.initialMargin,p.entryMargin,p.margin,p.avwapMargin,p.avwap3xMargin])if(positive(v))return {amount:Number(v),kind:'cash'};
 const originalQty=[p.initialQty,p.cardInitialQty,p.fills?.find(f=>String(f.kind).toUpperCase()==='ENTRY')?.qty,p.fills?.find(f=>String(f.kind).toUpperCase()==='ENTRY')?.q,p.partialAt!=null&&p.partialDone&&positive(p.qty)?Number(p.qty)*2:null].find(positive),q=p.qty,value=[p.initialNotional,p.notional,p.value].find(positive);
 const gross=positive(originalQty)&&positive(price)?Number(originalQty)*Number(price):positive(value)?Number(value):positive(q)&&positive(price)?Number(q)*Number(price):null;
 if(!positive(gross))return null;
 const lev=[p.leverage,p.x,p.avwapLeverage,p.avwap3xLeverage,p.cardPolicy?.leverage].find(positive);
 return {amount:lev?gross/Number(lev):gross,kind:lev?'cash':'position'};
};
function drawEntryAmount(ctx,env,x,low,money,direction,extra=0){
 if(!money||!Number.isFinite(low))return;
 const yy=low+(direction===1?24:8)+extra;
 if(yy<0||yy+11>env.mainH)return;
 const {amount,kind}=money,txt=dollar(amount)+(kind==='position'?' poz.':'');
 ctx.save();ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.textBaseline='top';
 const w=ctx.measureText?ctx.measureText(txt).width:txt.length*5.6;
 ctx.fillText(txt,Math.min(env.pw-w/2,Math.max(w/2,x)),yy);ctx.restore();
}
function dollar(value){const n=Math.trunc(Math.abs(value));return n.toLocaleString('tr-TR')+'$';}
function closedMarginByFill(p){
 const out=new Map(),cash=Number(p.initialMargin)>0;let qty=Number(p.initialQty),margin=Number(cash?p.initialMargin:p.value);
 if(!(qty>0&&margin>0)||!Array.isArray(p.fills))return out;
 const rows=[...p.fills.filter(f=>String(f.kind).toUpperCase()!=='ENTRY').map(f=>({f,add:false})),...(p.addFills||[]).map(f=>({f,add:true}))].sort((a,b)=>(a.f.at??a.f.t)-(b.f.at??b.f.t)||Number(a.add)-Number(b.add));
 for(const {f,add} of rows){const q=Number(f.qty??f.q);if(!(q>0))continue;if(add){const m=Number(cash?f.margin:f.amount);if(!(m>0))return out;qty+=q;margin+=m;continue;}if(q>qty+1e-7||qty<=0)return out;
 const released=margin*Math.min(1,q/qty);out.set(f,{amount:released,amountKind:cash?'cash':'position'});margin-=released;qty-=q;}
 return out;
}
function closeRecords(p,price,side){
 const valid=v=>v!=null&&v!==''&&Number.isFinite(Number(v)),pos=v=>valid(v)&&Number(v)>0,num=v=>valid(v)?Number(v):null,at=v=>v==null?NaN:typeof v==='number'?v:Date.parse(v);
 const total=[p.net,p.realizedPnl,p.realized,p.pnl].map(num).find(v=>v!==null);
 const marginByFill=closedMarginByFill(p),fs=Array.isArray(p.fills)?p.fills:[],en=fs.find(f=>String(f.kind).toUpperCase()==='ENTRY');
 const nativeQty=pos(p.avwap3xMargin)&&pos(p.avwap3xLeverage)&&pos(price)?p.avwap3xMargin*p.avwap3xLeverage/price:null;
 const original=[p.initialQty,p.cardInitialQty,en?.qty,en?.q,nativeQty].map(num).find(v=>v>0);
 let qty=original??num(p.qty),out=[],used=0;
 const finalTime=at(p.exitAt??p.exitTs??p.exitTime??(typeof p.exit==='number'&&p.entryTime!=null?p.exit:null)??(p.status==='closed'?p.t:null));
 const finalPrice=num(p.exitPrice??(String(p.status).toLowerCase()==='closed'?p.exit:null));
 const closed=Number.isFinite(finalTime)&&pos(finalPrice);
 const entryFee=num(en?.fee??p.entryFee??p.fee);
 const push=(t,px,units,pct,net,kind,amount)=>{
   if(!Number.isFinite(t)||!pos(px))return;
   if(!valid(pct)&&pos(units)&&pos(qty))pct=100*units/qty;
   out.push({t,price:Number(px),pct:valid(pct)&&pct>0&&pct<=100.001?Number(pct):null,net:valid(net)?Number(net):null,kind:String(kind||'S'),...(Number.isFinite(amount?.amount)&&amount.amount>0?amount:{}),...(p.preview?{preview:true}:{})});
   if(pos(units))used+=Number(units);
 };
 const actual=fs.filter(f=>String(f.kind).toUpperCase()!=='ENTRY'&&pos(f.price)&&Number.isFinite(at(f.at??f.t)));
 if(actual.length){
   if(!pos(qty)&&closed)qty=actual.reduce((n,f)=>n+(num(f.qty??f.q)||0),0);
   for(const f of actual){const units=num(f.qty??f.q),fee=num(f.fee),recorded=num(f.net);
     const net=recorded!==null?recorded:pos(units)&&fee!==null&&entryFee!==null&&pos(qty)&&pos(price)&&side?side*units*(Number(f.price)-price)-fee-entryFee*units/qty:null;
     push(at(f.at??f.t),f.price,units,null,net,f.kind,marginByFill.get(f));
   }
 }else{
   const native=p.czfLiqPartialFill??p.avwap3xPartialFill,partTime=at(native?.at??native?.exchangeAt??p.partialAt??p.partialExit??p.tp1Ts??p.tp1At),partPrice=num(native?.price??p.partialPrice);
   const partialNet=num(p.realizedPartialPnl??p.tp1Pnl);
   const stages=Array.isArray(p.stageFills)?p.stageFills:[];
   const pct=num(native?.pct??p.partialPct??(p.avwap3xPartialFill?50:null)??(p.partialDone&&p.partialAt!=null?50:null));
   if(!original&&pos(qty)&&pct>0&&pct<100&&(p.partialAt!=null||native))qty=qty/(1-pct/100);
   if(stages.length&&pos(qty)&&pos(price)&&entryFee!==null&&side){
     const rate=entryFee/(qty*price);
     for(const f of stages){const ratio=num(f.fraction),units=ratio===null?null:ratio*qty;
       if(pos(units)&&pos(f.price))push(at(f.t??f.at),f.price,units,ratio*100,side*units*(f.price-price)-units*f.price*rate-entryFee*ratio,'TP'+(f.stage??1));}
   }else if(Number.isFinite(partTime)&&pos(partPrice)){
     const ratio=pct!==null?pct/100:pos(qty)&&valid(p.remaining)?1-Number(p.remaining)/qty:null;
     const units=ratio!==null&&pos(qty)?qty*ratio:null;
     let net=partialNet;
     if(net===null&&pos(units)&&entryFee!==null&&pos(price)&&side){const rate=entryFee/(qty*price);net=side*units*(partPrice-price)-units*partPrice*rate-entryFee*units/qty;}
     if(net===null&&valid(p.partialGross)&&valid(p.partialFee))net=Number(p.partialGross)-Number(p.partialFee);
     push(partTime,partPrice,units,ratio===null?null:ratio*100,net,'TP1');
   }
 }
 // Legacy rows provide a complete realized total and exact final price/time.
 if(closed&&!out.some(f=>f.t===finalTime&&f.price===finalPrice&&(!/^TP[1-9]$/i.test(f.kind)||out.reduce((a,x)=>a+(x.pct||0),0)>=99.999))){
   const known=out.every(f=>valid(f.net)),pctKnown=out.every(f=>valid(f.pct));
   const rem=pctKnown?100-out.reduce((a,x)=>a+x.pct,0):null;
   if(rem===null||rem>1e-6)push(finalTime,finalPrice,pos(qty)?Math.max(0,qty-used):null,rem,total!==undefined&&known?total-out.reduce((a,x)=>a+x.net,0):null,p.closeReason??p.exitReason??p.reason??'S');
 }
 // Where the recorded final ledger is authoritative, reconcile funding and entry cost once.
 if(closed&&out.length&&total!==undefined&&out.slice(0,-1).every(f=>valid(f.net))&&out.reduce((a,x)=>a+(x.pct||0),0)>=99.999){out.at(-1).net=total-out.slice(0,-1).reduce((a,x)=>a+x.net,0);}
 return out;
}
const TRADE_PRICE_ORANGE='#ff7900';
const tradeSlot=(stack,i,dir,h)=>{const k=i+'|'+dir,old=stack.get(k)||0;stack.set(k,old+h);return old;};
function drawPriceTriangle(ctx,e,i,price){const yy=e.y(price),x=e.xOf(i);if(!Number.isFinite(yy)||!Number.isFinite(x)||yy<0||yy>e.mainH)return;const px=Math.min(e.pw-9,x+Math.max(3,e.bw*.38));ctx.save();ctx.fillStyle=TRADE_PRICE_ORANGE;ctx.beginPath();ctx.moveTo(px,yy);ctx.lineTo(px+8,yy-4);ctx.lineTo(px+8,yy+4);ctx.closePath();ctx.fill();ctx.restore();}
function closePnlText(r){
 const n=Math.abs(r.net);
 if(r.alfaPaper&&n>0&&n<1)return n<.01?'<0,01$':n.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+'$';
 return dollar(r.net);
}
function closeLines(r){return [Number.isFinite(r.amount)&&r.amount>0?'('+(r.preview?'≈':'')+dollar(r.amount)+(r.amountKind==='position'?' poz.)':' tem.)'):null,r.pct!=null?'(%'+r.pct.toLocaleString('tr-TR',{maximumFractionDigits:2})+')':null,r.net!=null?'('+(r.preview?'≈':'')+(r.net<0?'-':r.net>0?'+':'')+closePnlText(r)+')':null].filter(Boolean);}
const pnlColor=r=>r.net==null?'#64748b':r.net>0?'#16a34a':r.net<0?'#dc2626':'#64748b';
function drawTradeEntry(ctx,e,i,side,money,price,reversal=null,stack=new Map(),isAdd=false,localSide=false){
 const bar=e.bars[i];if(!bar)return;drawPriceTriangle(ctx,e,i,price);const x=e.xOf(i),dir=side===1?'belowbar':'abovebar',col=side===1?'#2563eb':'#ea580c';
 const lines=[{text:isAdd?(side===1?'L-EKLE':'S-EKLE'):localSide?(side===1?'AL':'SAT'):(side===1?'LONG':'SHORT'),color:col},...(money?[{text:'('+(money.preview?'≈':'')+dollar(money.amount)+(money.kind==='position'?' poz.':'')+')',color:col}]:[])];
 if(reversal){const detail=closeLines(reversal);if(detail.length){lines.push({text:'────',color:'#64748b'});for(const text of detail)lines.push({text,color:text.endsWith('$)')?pnlColor(reversal):'#64748b'});}}
 const height=lines.length*12+5,prior=tradeSlot(stack,i,dir,height);let anchor=side===1?e.y(bar.l)+9+prior:e.y(bar.h)-9-prior-height;
 if(anchor<0||anchor+height>e.mainH){const alternate=side===1?'abovebar':'belowbar',n=tradeSlot(stack,i,alternate,height);anchor=side===1?e.y(bar.h)-9-n-height:e.y(bar.l)+9+n;}
 if(!Number.isFinite(anchor)||height>e.mainH)return;anchor=Math.max(0,Math.min(e.mainH-height,anchor));
 ctx.save();ctx.font='bold 10px sans-serif';ctx.textBaseline='top';ctx.textAlign='center';for(let j=0;j<lines.length;j++){const line=lines[j];ctx.fillStyle=line.color;const w=ctx.measureText?ctx.measureText(line.text).width:line.text.length*6;ctx.fillText(line.text,Math.min(e.pw-w/2,Math.max(w/2,x)),anchor+j*12);}ctx.restore();
}
function drawCloseRecords(ctx,e,records,find,side,delta=0,stack=new Map(),skipText=new Set()){
 for(const r of records||[]){let t=r.t-delta;if(t<e.bars[0].t||t>=e.bars.at(-1).t+(e.curTf?.ms||3600000))continue;const i=find(t);if(i<e.i0||i>e.i1||!e.bars[i])continue;
   const x=e.xOf(i),high=e.y(e.bars[i].h),low=e.y(e.bars[i].l);if(![x,high,low].every(Number.isFinite))continue;drawPriceTriangle(ctx,e,i,r.price);if(skipText.has(r))continue;
   const color=pnlColor(r);ctx.save();ctx.font='bold 10px sans-serif';ctx.textBaseline='top';ctx.textAlign='center';
   const tp=String(r.kind).match(/TP[1-9]?/i),tag=tp?tp[0].toUpperCase():(/STOP|SL|BE_STOP/i.test(r.kind)?'SL':'S');
   const lines=[...closeLines(r),tag],block=lines.length*12+7,prior=tradeSlot(stack,i,'abovebar',block);let y=high-20-block-prior;if(y<0)y=low+24+tradeSlot(stack,i,'belowbar',block);
   if(block<=e.mainH){y=Math.max(0,Math.min(e.mainH-block,y));for(let j=0;j<lines.length;j++){ctx.fillStyle=lines[j].endsWith('$)')?color:j===lines.length-1?color:'#64748b';const w=ctx.measureText?ctx.measureText(lines[j]).width:lines[j].length*6;ctx.fillText(lines[j],Math.min(e.pw-w/2,Math.max(w/2,x)),y+j*12);}}ctx.restore();
 }
}
// Pair only real final close and opposite entry in the same bot/lane/candle; TP remains separate.
function reversalPairs(rows,find,entryAt,closeDelta=()=>0){const pairs=new Map(),used=new Set();for(const q of rows){const t=entryAt(q),i=find(t);if(!Number.isFinite(t)||i<0)continue;for(const p of rows){if(p===q||p.side!==-q.side||p.sym!==q.sym||p.bt!==q.bt||!!p.preview!==!!q.preview)continue;const r=p.closes?.at(-1);if(!r||used.has(r)||/^TP/i.test(r.kind)||find(r.t-closeDelta(p))!==i||r.t>t+1)continue;pairs.set(q,r);used.add(r);break;}}return{pairs,used};}

window.PusulaBotEntryLabel={money:entryMoney,draw:drawEntryAmount,closes:closeRecords,drawCloses:drawCloseRecords,drawEntry:drawTradeEntry,drawPrice:drawPriceTriangle,pair:reversalPairs};
const trade=(p,key,bt)=>({...(key==='range'?{rangeSpan:rangeRecordedSpan(p),rangeLane:rangeExecutionIdentity(p)}:{}),cashAtEntry:Number(p.cashAtEntry),signalAt:Number(p.signalAt),preview:p.preview===true,adds:key==='rev'&&Array.isArray(p.addFills)?p.addFills:[],sym:norm(p.sym||p.symbol||p.pair),t:stamp(p.entryAt??p.entryTs??p.entryTime??p.at)-(key==='rev'&&bt?1:0),entry:Number(p.entryPrice??p.entry??p.price),money:(()=>{const m=entryMoney(p,Number(p.entryPrice??p.entry??p.price));return m&&p.preview?{...m,preview:true}:m;})(),closes:closeRecords(p,Number(p.entryPrice??p.entry??p.price),p.side===1||String(p.side).toUpperCase()==='LONG'?1:-1),side:p.side===1||String(p.side).toUpperCase()==='LONG'?1:p.side===-1||String(p.side).toUpperCase()==='SHORT'?-1:0,exit:stamp(p.exitAt??p.exitTs??p.exitTime??p.t),stop:Number(p.stop??p.sl),target:Number(p.target??p.tp??p.tp2),tp1:Number(p.tp1),tf:(key==='czf'&&p.tf==='1d'?'1m':p.signalTf??p.tf??p.hours)??(p.mode==='swing'?4:null),key,bt});
const researchResults=new Map(),researchPending=new Map(),researchWatch=new Map(),seenForward=new Map(),scanSeen=new Map();let alfaV2Rows=[];
const V=window.PusulaSetupView,filled=new Map(),nativeStreams=new Map();
function watchFor(k){const streams=nativeStreams.get(k);if(!streams)return researchWatch.get(k)||{};
 const active=window.__pcNativeWatchActiveIds?.(k==='czf-multi'?'czf':k),ids=Array.isArray(active)?new Set(active.map(String)):null;
 const out={plans:[],observations:[]};for(const [id,x] of streams){if(ids&&!ids.has(id)){streams.delete(id);continue;}out.plans.push(...x.plans);out.observations.push(...x.observations);}return out;}

function running(k){if(k==='alfa-v2')return q('#alfaPa2Stop')?.disabled===false;if(researchKeys.has(k))return q('#'+k+'Stop')?.disabled===false;return true;}
function watched(key,symbol,ms){
 const k=key==='alfa'?'alfa-v2':key,w=watchFor(k),extra=k==='czf'?watchFor('czf-multi'):null;
 if(!running(k))return [];
 const plans=(w.plans||[]).filter(p=>!p.id||!filled.get(k)?.has(p.id));
 return V.select([['pending',researchPending.get(k)],['candidate',plans],['structure',w.observations],['reference',extra?.plans]],symbol,ms,Date.now(),k);
}
function summaryRoot(k){if(k==='ict'||k==='alfa-v2')return q('#scBotRows [data-research-bot="'+(k==='ict'?'ict':'alfa')+'"] .pc-bot-summary');return source(k)?.querySelector('.pc-bot-summary');}
function scanGroups(k){const w=watchFor(k),extra=k==='czf'?watchFor('czf-multi'):null,plans=(w.plans||[]).filter(p=>!p.id||!filled.get(k)?.has(p.id));return [['pending',researchPending.get(k)],['candidate',plans],['structure',w.observations],['reference',extra?.plans]];}
window.__pcBotObservedMarket=(key)=>{const k=key==='alfa'?'alfa-v2':key,now=Date.now(),latest=new Map();for(const [,rows] of scanGroups(k))for(const r of (Array.isArray(rows)?rows:[])){const s=r?.symbol??r?.sym,a=r?.marketScoreAt,v=r?.marketScore;if(typeof s!=='string'||!Number.isFinite(a)||a>now||now-a>14400000||!Number.isFinite(v)||v<0||v>100)continue;const prior=latest.get(s);if(!prior||a>prior.at)latest.set(s,{at:a,score:v});}const values=[...latest.values()];return values.length?{score:values.reduce((a,v)=>a+v.score,0)/values.length,at:Math.max(...values.map(v=>v.at)),count:values.length}:null;};
function updateScanSummary(k){const root=summaryRoot(k);if(!root||!V)return;let box=root.querySelector('[data-setup-summary]');if(!box){box=document.createElement('span');box.dataset.setupSummary='1';box.title='Bekleyen: motorun kayıtlı limit emirleri. Aday: teyitli fakat emir olarak ayrılmamış. İzlenen: yapılar ve sinyal referansları; emir değildir.';root.append(box);}
 const live=k==='ict'?!q('#ictStop')?.disabled:k==='avwap'||k==='czf'?(window.__pcNativeWatchActiveIds?.(k)||[]).length>0:running(k),known=scanSeen.has(k)&&live,c=known?V.counts(scanGroups(k),Date.now(),k):null;const msg='Bekleyen '+(c?c.pending:'—')+' · Aday '+(c?c.candidate:'—')+' · İzlenen '+(c?c.structure:'—');if(box.textContent!==msg)box.textContent=msg;
 const status=k==='ict'?q('#ictStatus'):researchKeys.has(k)?q('#'+k+'Status'):null,st=status?.textContent||'';if(known)box.title='Son gözlem '+new Date(scanSeen.get(k)).toLocaleTimeString('tr-TR')+' · gerçek limit emri, aday ve referans ayrı sayılır.'+(st?' · '+st:'');let phase=root.querySelector('[data-scan-phase]');if(status&&!phase){phase=document.createElement('span');phase.dataset.scanPhase='1';root.append(phase);}if(phase){const wait=/bekleniyor|hazırlanıyor|eşitleniyor|ilk .*mum|veri\/oturum|veri eksik|bağlam eksik/i.test(st)||/[1-9]\d* (?:veri hatası|eksik bağlam|eksik)/i.test(st),progress=st.match(/(?:^|[ ·])([0-9]+)\/([0-9]+)(?: parite)?/);const label=live?(wait?'Tarama: veri/mum bekliyor':progress&&+progress[1]<+progress[2]?'Tarama '+progress[1]+'/'+progress[2]:known?'Son gözlem '+new Date(scanSeen.get(k)).toLocaleTimeString('tr-TR'):'Tarama hazırlanıyor'):'Tarama kapalı';if(phase.textContent!==label)phase.textContent=label;phase.title=st;}}
window.__pcIctPendingSummary=(rows,shared)=>{const a=Array.isArray(rows)?rows:[];researchPending.set('ict',shared?[]:a);researchWatch.set('ict',{plans:shared?a:[]});scanSeen.set('ict',Date.now());updateScanSummary('ict');};
function updateAllScanSummaries(){for(const key of ['avwap','czf','alfa-v2','ict',...research.map(x=>x[0])])updateScanSummary(key);}
function renderWatchList(key,el,view){const h=view||window.__pcIctHost?.(),plans=watched(key,h?.curSym?.s,h?.curTf?.ms),title=document.createElement('strong');el.dataset.setupContext=norm(h?.curSym?.s)+'|'+h?.curTf?.ms;el.dataset.nextExpiry=String(Math.min(Infinity,...plans.map(p=>p.expiry??Infinity)));title.textContent='Kurulum takibi · '+(h?.curSym?.s||'—')+' · '+(h?.curTf?.ms?V.frame(h.curTf.ms):'—');el.replaceChildren(title);
 for(const p of plans){const row=document.createElement('p');row.textContent=V.lineText(p);el.append(row);}if(!plans.length)el.append(document.createTextNode(' · Bu parite ve zamanda etkin kurulum yok.'));}
function refresh(key){window.PusulaPremiumBotSummary?.refreshAll();updateScanSummary(key==='czf-multi'?'czf':key);const ui=key==='alfa-v2'?'alfa':key==='czf-multi'?'czf':key,el=q('#chartBotCard-'+ui+' [data-setup-list]');if(el)renderWatchList(ui,el);redraw();}
window.__pcAlfaV2ChartResult=rows=>{alfaV2Rows=Array.isArray(rows)?rows:[];redraw()};
window.__pcAlfaV2Pending=rows=>{researchPending.set('alfa-v2',Array.isArray(rows)?rows:[]);refresh('alfa-v2')};
window.__pcAlfaV2Watch=rows=>{scanSeen.set('alfa-v2',Date.now());researchWatch.set('alfa-v2',{plans:(rows||[]).map(x=>({...x,limit:x.entryReference??x.limit,target:x.tp2??x.target,score:x.confidence??x.score,expiry:x.expiry??x.entryAt+90000,checks:x.reasons??x.checks}))});refresh('alfa-v2');};
window.__pcResearchWatch=(key,watch)=>{scanSeen.set(key==='czf-multi'?'czf':key,Date.now());const data={plans:watch?.plans||[],observations:watch?.observations||[]};
 if(watch?.runId!=null&&['czf','czf-multi','avwap'].includes(key)){if(!nativeStreams.has(key))nativeStreams.set(key,new Map());const m=nativeStreams.get(key),id=String(watch.runId);m.delete(id);m.set(id,data);if(m.size>100)m.delete(m.keys().next().value);}
 else researchWatch.set(key,data);refresh(key);};
const alerted=new Set();window.__pcResearchAlarmEvents=(key,events)=>{
 if(key==='rev')events=events.map(e=>({...e,bot:'RBB'}));
 window.PusulaBotEventText?.record(key,events);const cfg=prefs[key]?.alarmPrefs;if(!cfg?.enabled)return;for(const x of events){if(!cfg[x.kind]||x.time<(cfg.armedAt||0)||Date.now()-x.time>3600000||alerted.has(x.id))continue;alerted.add(x.id);if(alerted.size>2500)alerted.delete(alerted.values().next().value);try{window.__pcRelayResearchBotEvent?.(x,cfg);}catch{}}};
window.__pcResearchBotResult=(key,result,backtest)=>{if(!researchKeys.has(key))return;
 const list=result?[...(result.ledger||[]),...(result.openPositions||[])].map(r=>trade(r,key,!!backtest)):[];researchResults.set(key,list);if(!backtest){scanSeen.set(key,Date.now());researchPending.set(key,result?.pendingOrders||[]);filled.set(key,new Set([...(result?.ledger||[]),...(result?.openPositions||[])].map(p=>p.id).filter(Boolean)));}refresh(key);
 if(!backtest&&result){const seen=seenForward.get(key),now=new Set(list.filter(p=>p.side&&Number.isFinite(p.t)).map(p=>p.sym+'|'+p.side+'|'+p.t));if(seen&&prefs[key]?.alarm&&!prefs[key]?.alarmPrefs){for(const p of list){const id=p.sym+'|'+p.side+'|'+p.t;if(!now.has(id)||seen.has(id)||Date.now()-p.t>3600000)continue;seen.add(id);try{const title=research.find(x=>x[0]===key)[1];const msg=title+' · '+p.sym+' '+(['rev','obvx','range'].includes(key)?(p.side===1?'AL':'SAT'):(p.side===1?'LONG':'SHORT'))+' (sanal)';const fresh=window.pcLogAlarmCenterEvent?.({sym:p.sym,tf:p.tf,price:p.entry??p.price,t:p.t,title,msg,group:'bot',eventId:'research-legacy:'+key+':'+id,notice:{at:Date.now(),sound:true,pop:false}});if(fresh!==false){window.__pcIctHost?.()?.toast?.(msg);window.__pcIctHost?.()?.soundBot?.();}}catch{}}}seenForward.set(key,now);}else if(!result)seenForward.delete(key);redraw();
};
window.__pcOtherBotBacktest=(key,rows,sym)=>{results.set(key,rows.map(r=>trade({...r,sym:r.sym||sym},key,true)));redraw()};
// Destroy only GERAR's old-account controls and observations, allowing the
// Radar MutationObserver to mount new ones for the new verified owner.
window.__pcDisposeRangeChart=()=>{
 const key='range';controls.get(key)?.dispose?.();controls.delete(key);
 results.delete(key);researchResults.delete(key);researchPending.delete(key);researchWatch.delete(key);seenForward.delete(key);scanSeen.delete(key);filled.delete(key);
 for(const id of alerted)if(String(id).startsWith('research:range:'))alerted.delete(id);
 rangePrefOwner=null;delete prefs.range;save();redraw();
};
// Shared, read-only chart projection. Candidate marks never create a ledger fill.
function revProjected(out,bars,span,now=Date.now()){
 if(!out||!bars?.length)return [];
 const pos=v=>Number.isFinite(v)&&v>0;
 const get=title=>out.plots?.find(p=>p.title===title)?.v||[];
 const sides=get('REV ekleme yönü'),anchors=get('REV ekleme başlangıcı'),lines=get('REV ekleme çizgisi'),trails=get('REV ekleme takip sınırı'),exits=get('REV gerçek çıkış'),stops=get('REV koruyucu stop');
 const entries=new Map(),tps=new Set();
 for(const a of out.alertConds||[]){const side=a.title==='Long'?1:a.title==='Short'?-1:0;if(side)for(const i of a.bars)entries.set(i,side);}
 for(const sh of out.shapes||[])if(sh.text==='TP1')tps.add(sh.i);
 const result=[];let side=0,partial=false,cycle=false,anchor=null,watch=null,stop=null;
 for(let i=0;i<bars.length;i++){
  const b=bars[i],price=b.c,confirmed=b.confirmed===true||b.confirmed!==false&&b.t+span<=now;
  if(!confirmed)break;
  const entry=entries.get(i)||0,exit=exits[i];
  if(side&&(exit===side||entry===-side||pos(stop)&&side*(price-stop)<0)){result.push({i,side,kind:pos(stop)&&side*(price-stop)<0?'stop':'exit'});side=0;partial=false;cycle=false;anchor=null;watch=null;stop=null;}
  if(!side&&entry){result.push({i,side:entry,kind:'entry'});side=entry;partial=false;cycle=false;anchor=null;watch=null;stop=null;continue;}
  if(!side)continue;
  if(pos(stops[i])&&side*(price-stops[i])>=0)stop=stops[i];
  const active=sides[i]===side,a=Number.isInteger(anchors[i])?anchors[i]:null,line=lines[i],trail=trails[i];
  if(!partial){
   if(!cycle&&tps.has(i)){result.push({i,side,kind:'tp'});partial=true;anchor=a;watch=null;}
   else if(cycle&&active){
    if(pos(watch)&&pos(trail)&&side*(price-trail)<0){result.push({i,side,kind:'tp'});partial=true;anchor=a;watch=null;}
    else if(pos(watch)&&pos(trail))watch=trail;
    else if(!pos(watch)&&pos(line)&&side*(price-line)>0)watch=line;
   }
  }else if(active&&a!==null&&a!==anchor&&pos(line)&&side*(price-line)>0&&!entry&&!exit){
   result.push({i,side,kind:'add'});partial=false;cycle=true;anchor=a;watch=line;
  }
 }
 return result;
}
const revProjectionCache=new WeakMap();
function revProjection(out,bars,span){
 const prior=revProjectionCache.get(out),last=bars.at(-1);
 if(prior?.bars===bars&&prior.last===last&&prior.span===span)return prior.marks;
 const marks=revProjected(out,bars,span);revProjectionCache.set(out,{bars,last,span,marks});return marks;
}
let revCloudMemo={at:0,rows:[]};
window.addEventListener('pusula-cloud-test-journal',()=>{revCloudMemo={at:0,rows:[]};});
window.addEventListener('pusula-paper-account-ready',()=>{revCloudMemo={at:0,rows:[]};});
function revRecorded(e){
 const span=Number(e.curTf?.ms),sym=norm(e.curSym?.s||'');
 if(!span||!sym||e.curSym?.src!=='bnf')return [];
 const local=(window.__pcRevChartActualRows?.()||[]).map(r=>trade(r,'rev',false));
 if(Date.now()-revCloudMemo.at>=1000){revCloudMemo={at:Date.now(),rows:(window.__pcRadarSummaryRows?.()||[]).filter(r=>window.PusulaBotJournalDisplay.isRbb(r.botTag??r.bot)&&r.testExchange==='bnf'&&['open','closed'].includes(r.status)).map(r=>trade(r,'rev',false))};}
 const cloud=revCloudMemo.rows;
 const rows=[...local,...(researchResults.get('rev')||[]),...cloud,...(results.get('rev')||[])];
 const seen=new Set();return rows.filter(p=>{if(p.sym!==sym||!sameFrame(p,span)||!p.side||!Number.isFinite(p.t))return false;
  const sig=JSON.stringify([p.bt,p.t,p.entry,p.side]);if(seen.has(sig))return false;seen.add(sig);return true;});
}
window.__pcRevRecorded=revRecorded;
window.__pcObvxChartVisible=()=>{const p=controls.get('obvx')?.setup;return !!(p?.attached&&p.visible);};
window.__pcRevChartVisible=()=>{const p=controls.get('rev')?.setup;return !!(p?.attached&&p.visible);};
window.__pcRevProjected=revProjected;
// REV only: both toggles use the identical, single canvas label layer.
function drawRevLabels(ctx,e,rows,find,stack,study,candidates=[]){
 const groups=[],divs=new Map(),consumed=new Set(),entriesByCandle=new Map(),entryCauses=study?.plots?.find(p=>p.title==='REV gerçek giriş nedeni')?.v||[];
 const pct=(n,d)=>Number.isFinite(n)&&Number.isFinite(d)&&d>0?100*n/d:null;
 const pctText=n=>Number.isFinite(n)?'(%'+n.toLocaleString('tr-TR',{maximumFractionDigits:2})+')':null;
 const line=(text,color)=>({text,color,badge:/^(?:AL|SAT|A-EK|S-EK|TP|SL|S|ÇIKIŞ|NU|GU)\??$/.test(text||''),arrow:/^(?:AL|SAT|A-EK|S-EK|TP|ÇIKIŞ)\??$/.test(text||'')}),neutral='#64748b';
 const dirColor=side=>side===1?'#2563eb':'#ea580c';
 const moneyText=n=>Number.isFinite(n)&&n>0?'('+dollar(n)+')':null;
 const append=(i,side,lines)=>{if(i<e.i0||i>e.i1||!e.bars[i])return;lines=lines.filter(v=>v.text);if(lines.length)groups.push({i,side,lines});};
 const inRange=t=>Number.isFinite(t)&&t>=e.bars[0].t&&t<e.bars.at(-1).t+(e.curTf?.ms||3600000);
 for(const sh of study?.shapes||[]){const m=/^REV (NU|GU) (LONG|SHORT)$/.exec(sh.title||'');if(!m||sh.display==='none')continue;const side=m[2]==='LONG'?1:-1,k=sh.i+'|'+side;const set=divs.get(k)||new Set();set.add(m[1]);divs.set(k,set);}
 const consume=(i,side,signal=null)=>{const key=i+'|'+side,got=new Set(divs.get(key)||[]);divs.delete(key);if(signal!==null){const cause=entryCauses[signal];if(cause===1)got.add('NU');if(cause===2)got.add('GU');}return [...got].filter(t=>{const id=key+'|'+t;if(consumed.has(id))return false;consumed.add(id);return true;}).map(t=>line(t,dirColor(side)));};
 const remember=(i,side)=>{const set=entriesByCandle.get(i)||new Set();set.add(side);entriesByCandle.set(i,set);};
 for(const p of rows)if(inRange(p.t))remember(find(p.t),p.side);
 for(const m of candidates)if(m.kind==='entry')remember(m.i,m.side);
 const exitSide=(i,side)=>entriesByCandle.get(i)?.has(-side)?side:-side;
 const netText=n=>{if(!Number.isFinite(n))return null;const v=Math.round(Math.abs(n)*100)/100;return '('+(v===0?'0$':(n<0?'-':'+')+(v<1?v.toLocaleString('tr-TR',{maximumFractionDigits:2})+'$':dollar(v)))+')';};
 const entry=(i,p,money,price,base,isAdd=false)=>{if(i<e.i0||i>e.i1||!e.bars[i])return;const side=p.side,col=dirColor(side);drawPriceTriangle(ctx,e,i,price);
  const signal=!isAdd&&inRange(p.signalAt-1)?find(p.signalAt-1):i;
  append(i,side,[line(isAdd?(side===1?'A-EK':'S-EK'):(side===1?'AL':'SAT'),col),...consume(i,side,isAdd?null:signal),line(moneyText(money?.amount),col),line(pctText(money?.kind==='cash'?pct(money.amount,base):null),neutral)]);
 };
 for(const p of rows){
  if(inRange(p.t))entry(find(p.t),p,p.money,p.entry,p.cashAtEntry);
  const delta=p.bt?1:0;
  for(const a of p.adds||[]){const t=a.at-delta;if(inRange(t)&&a.price>0)entry(find(t),p,{amount:a.margin??a.amount,kind:a.margin>0?'cash':'position'},a.price,Number(a.cashAtAdd),true);}
  for(const r of p.closes||[]){const t=r.t-delta;if(!inRange(t))continue;const i=find(t);if(i<e.i0||i>e.i1||!e.bars[i])continue;
   drawPriceTriangle(ctx,e,i,r.price);
   const tag=/^TP|TARGET/i.test(r.kind)?'TP':/STOP|^SL/i.test(r.kind)?'SL':'ÇIKIŞ',col=pnlColor(r);
   append(i,exitSide(i,p.side),[line(tag,col),line(moneyText(r.amount),neutral),line(pctText(r.pct),neutral),line(netText(r.net),col)]);
  }
 }
 for(const m of candidates){const side=m.side,tag=m.kind==='tp'?'TP?':m.kind==='entry'?(side===1?'AL?':'SAT?'):m.kind==='add'?(side===1?'A-EK?':'S-EK?'):m.kind==='stop'?'SL?':'ÇIKIŞ?';
  const open=['entry','add'].includes(m.kind);append(m.i,open?side:exitSide(m.i,side),[line(tag,dirColor(side)),...(open?consume(m.i,side,m.kind==='entry'?m.i:null):[])]);
 }
 for(const [key,set] of divs){const [i,side]=key.split('|').map(Number);append(i,side,[...set].map(t=>line(t,dirColor(side))));}
 // Fixed candle anchors: never seek empty space, flip the side, or clamp to
 // the viewport. Only same-candle groups stack outward after the first entry.
 const anchored=new Map();
 const priority=g=>/^(?:AL|SAT)\??$/.test(g.lines[0]?.text||'')?0:1;
 groups.sort((a,b)=>a.i-b.i||a.side-b.side||priority(a)-priority(b));
 ctx.save();ctx.textAlign='center';ctx.textBaseline='top';ctx.font='bold 10px sans-serif';
 if(ctx.rect&&ctx.clip){ctx.beginPath();ctx.rect(0,0,e.pw,e.mainH);ctx.clip();}
 for(const g of groups){
  const b=e.bars[g.i],cx=e.xOf(g.i),high=e.y(b.h),low=e.y(b.l);if(![cx,high,low].every(Number.isFinite)||!g.lines.length)continue;
  const textWidth=text=>ctx.measureText?ctx.measureText(text).width:text.length*6;
  const step=12,arrowH=6,rowH=l=>step+(l.arrow?arrowH:0),height=g.lines.reduce((h,l)=>h+rowH(l),0);
  const above=g.side!==1,dir=above?'abovebar':'belowbar',k=g.i+'|'+dir,prior=anchored.get(k)||0;
  const top=above?high-5-prior-height:low+5+prior;
  anchored.set(k,prior+height+5);stack.set(k,Math.max(stack.get(k)||0,prior+height+5));
  // Partial stacks clip naturally; an entirely offscreen stack is not drawn.
  if(top>=e.mainH||top+height<=0)continue;
  let py=top;
  const ordered=above?[...g.lines].reverse():g.lines;
  for(const l of ordered){
   const yy=py+(l.arrow&&!above?arrowH:0);
   ctx.fillStyle=l.color;
   if(l.badge){
    const w=textWidth(l.text)+6;
    ctx.fillRect?.(cx-w/2,yy,w,11);
    if(l.arrow){
     // Use the displayed side: on a reversal the exit faces the opposite way.
     const edge=above?yy+11:yy;
     ctx.beginPath();ctx.moveTo(cx-5,edge);ctx.lineTo(cx,edge-g.side*arrowH);ctx.lineTo(cx+5,edge);
     // Overlap the badge by one pixel to avoid a hairline at fractional zoom.
     if(/^(?:TP|ÇIKIŞ)\??$/.test(l.text)){ctx.lineTo(cx+5,edge+g.side);ctx.lineTo(cx-5,edge+g.side);}
     ctx.closePath();ctx.fill();
    }
    ctx.fillStyle='#fff';
   }
   ctx.fillText(l.text,cx,yy);py+=rowH(l);
  }
 }
 ctx.restore();
}
window.__pcDrawRevLabels=drawRevLabels;
// GERAR: keep actual reversal P/L next to its new entry, never invent a
// close from a signal or from another independently funded lane.
const gerarCashText=n=>Number.isFinite(n)&&n>0?n.toLocaleString('tr-TR',{maximumFractionDigits:2})+'$':null;
const gerarNetText=n=>{if(!Number.isFinite(n))return null;const rounded=Math.round(Math.abs(n)*100)/100;return rounded?(n>0?'+':'-')+gerarCashText(rounded):null;};
function drawGerarLabels(ctx,e,rows,locate,stack){
 const groups=[],closed=[],paired=new Set(),reversals=new Map();
 const reversalKey=(lane,side,at)=>JSON.stringify([lane,side,at]);
 const visible=t=>Number.isFinite(t)&&t>=e.bars[0].t&&t<e.bars.at(-1).t+e.curTf.ms;
 const candle=t=>{const i=visible(t)?locate(t):-1;return i>=e.i0&&i<=e.i1&&e.bars[i]?i:-1;};
 for(const p of rows)for(const r of p.closes||[])if(Number.isFinite(r.t)&&r.price>0){const x={p,r};closed.push(x);
  if(p.rangeLane&&p.t<r.t&&/^Ters sinyal$/i.test(r.kind)){const k=reversalKey(p.rangeLane,p.side,r.t),matching=reversals.get(k)||[];matching.push(x);reversals.set(k,matching);}
 }
 for(const p of rows){
  if(!Number.isFinite(p.t)||!(p.entry>0))continue;
  const i=candle(p.t);
  const possible=p.rangeLane?(reversals.get(reversalKey(p.rangeLane,-p.side,p.t))||[]).filter(x=>!paired.has(x.r)):[],pair=possible.length===1?possible[0]:null;
  if(pair)paired.add(pair.r);
  if(i<0)continue;
  groups.push({i,side:p.side,tag:p.side===1?'AL':'SAT',amount:gerarCashText(p.money?.amount),net:pair?gerarNetText(pair.r.net):null,netColor:pair?.r.net>0?'#087d45':'#c42735',price:p.entry,entry:true});
 }
 for(const {p,r} of closed){
  if(paired.has(r))continue;
  const i=candle(r.t);if(i<0)continue;
  // A separate market/removal/stop exit still has its own price and K/Z.
  groups.push({i,side:-1,tag:'ÇIKIŞ',amount:null,net:gerarNetText(r.net),netColor:r.net>0?'#087d45':'#c42735',price:r.price,entry:false});
 }
 groups.sort((a,b)=>a.i-b.i||a.side-b.side||Number(b.entry)-Number(a.entry));
 const anchored=new Map(),step=12,tagH=11,arrowH=6;
 ctx.save();ctx.textAlign='center';ctx.textBaseline='top';ctx.font='bold 10px sans-serif';
 if(ctx.rect&&ctx.clip){ctx.beginPath();ctx.rect(0,0,e.pw,e.mainH);ctx.clip();}
 const width=text=>ctx.measureText?ctx.measureText(text).width:text.length*6;
 for(const g of groups){
  const bar=e.bars[g.i],cx=e.xOf(g.i),wick=e.y(g.side===1?bar.l:bar.h),key=g.i+'|'+(g.side===1?'belowbar':'abovebar');
  if(!Number.isFinite(cx)||!Number.isFinite(wick))continue;
  const prior=anchored.get(key)||0,height=arrowH+tagH+(g.amount?tagH:0)+(g.net?step:0);
  let cursor=wick+g.side*(5+prior);
  anchored.set(key,prior+height+5);stack.set(key,Math.max(stack.get(key)||0,prior+height+5));
  const top=g.side===1?cursor:cursor-height;if(top>=e.mainH||top+height<=0)continue;
  drawPriceTriangle(ctx,e,g.i,g.price);
  const paintNet=()=>{if(!g.net)return;const yy=g.side===1?cursor:cursor-step;
   ctx.fillStyle='#f7faf9';const w=width(g.net)+6;ctx.fillRect?.(cx-w/2,yy,w,11);
   ctx.fillStyle=g.netColor;ctx.fillText(g.net,cx,yy);cursor+=g.side*step;};
  if(g.entry)paintNet();
  const fill=g.entry?(g.side===1?'#26a69a':'#ef5350'):g.net?g.netColor:'#64748b',ink=g.entry?(g.side===1?'#041c19':'#230605'):'#fff';
  const edge=cursor+g.side*arrowH,tagY=g.side===1?edge:edge-tagH,amountY=g.side===1?tagY+tagH:tagY-tagH;
  // One arrow for this fill. The two attached caption rows use the same
  // width; amount is adjacent and never separated by a gratuitous percent.
  const w=Math.max(width(g.tag),g.amount?width(g.amount):0)+6,h=tagH+(g.amount?tagH:0),y=g.side===1?tagY:g.amount?amountY:tagY;
  ctx.fillStyle=fill;ctx.fillRect?.(cx-w/2,y,w,h);
  ctx.beginPath();ctx.moveTo(cx-5,edge);ctx.lineTo(cx,cursor);ctx.lineTo(cx+5,edge);ctx.closePath();ctx.fill();
  ctx.fillStyle=ink;ctx.fillText(g.tag,cx,tagY);
  if(g.amount)ctx.fillText(g.amount,cx,amountY);
  cursor=edge+g.side*h;
  if(!g.entry)paintNet();
 }
 ctx.restore();
}
window.__pcPaintOtherBots=(ctx,e)=>{
 const {bars,xOf,y,i0,i1,pw,mainH,bw}=e;if(!bars?.length||!e.curSym)return;
 const kraken=e.curSym.src==='kraken';
 if(!kraken&&!['bn','bnf'].includes(e.curSym.src)){const rev=e.revShared||e.revIndicator;if(rev&&(e.revIndicator||window.__pcRevChartVisible())){const stack=e.tradeSlots||new Map(),span=Number(e.curTf?.ms)||86400000;drawRevLabels(ctx,e,[],()=>-1,stack,rev,revProjection(rev,bars,span));}return;}
 const sym=norm(e.curSym.s),span=Number(e.curTf?.ms)||(bars.length>1?bars.at(-1).t-bars.at(-2).t:3600000),find=t=>{let a=0,b=bars.length;while(a<b){const m=(a+b)>>1;if(bars[m].t<=t)a=m+1;else b=m}return a-1};
 const opened=!kraken&&q('.ict-chart-card:not([hidden]) [data-setup-list]');if(opened&&(opened.dataset.setupContext!==sym+'|'+span||Number(opened.dataset.nextExpiry)<=Date.now()))renderWatchList(opened.dataset.setupList,opened,e);
 const rows=kraken?[]:window.__pcChartBotTrades?.()||[],exitStack=e.tradeSlots||new Map();
 ctx.save();ctx.beginPath();ctx.rect(0,0,pw,mainH);ctx.clip();ctx.font='bold 10px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
 for(const [key,label]of [['avwap','3XG'],['czf','CZF'],['alfa-v2','ALFA'],...research.map(([k,l,short])=>[k,short])]){
  const alfa=key==='alfa-v2';
  if(kraken&&!alfa||key==='obvx'&&(window.__pcObvxPaint||e.curSym.src!=='bnf'))continue;
  const pref=controls.get(alfa?'alfa':key)?.setup,revIndicator=key==='rev'&&e.revIndicator;if(!(pref?.attached&&pref.visible)&&!revIndicator)continue;
  if(key==='range'){
   // Only actual GERAR paper fills on their own recorded 2/4/6/8/12h
   // Binance USD-M chart. No projected/optimization setups or lines.
   const ms=e.curTf?.ms;
   if(e.curSym.src!=='bnf'||!/[.]P$/i.test(e.curSym.s||'')||!Number.isFinite(ms)||ms<=0||!source('range')||source('range').hidden)continue;
   const scoped=(researchResults.get('range')||[]).filter(p=>p.rangeSpan===ms&&p.sym===sym&&p.side&&!p.bt&&!p.preview&&Number.isFinite(p.t)&&p.entry>0);
   const locate=t=>{const i=find(t);return i>=0&&t<bars[i].t+ms?i:-1;};
   drawGerarLabels(ctx,e,scoped,locate,exitStack);continue;
  }
  // Kraken and Binance USD-M can share the same base ticker, but never share a fill.
  const list=kraken?[]:[...rows.filter(r=>r.key===key).map(r=>trade(r,key,false)),...(results.get(key)||[]),...(researchResults.get(key)||[])];
  if(!kraken)V.draw(ctx,e,watched(key,sym,span),label+(e.curSym.src==='bn'?' USD-M':''),find);
  let scoped=key==='rev'?(e.revRecorded??revRecorded(e)):list.filter(p=>p.sym===sym&&sameFrame(p,span)&&p.side);
  if(alfa){
    const recorded=window.__pcAlfaChartRows?.(e.curSym,e.curTf,alfaV2Rows)||[];
    for(const row of recorded){
      const p=trade(row,key,false);
      for(const fill of p.closes)fill.alfaPaper=true;
      if(p.side)scoped.push(p);
    }
  }
  if(key==='rev'){
   const study=e.revShared||revIndicator;let candidates=[];
   const covered=window.__pcRevChartCoverage?.(e.curSym.s,span)||[];
   const recordedStart=scoped.length?Math.min(...scoped.map(p=>p.t)):Infinity;
   const canPreview=t=>t<recordedStart&&!covered.some(([a,b])=>t>=a&&t<b);
   const preview=canPreview(bars[i0]?.t)?window.__pcRevChartPreview?.(e):null;
   if(Array.isArray(preview)){
    // Do not project inside actual test/session coverage, or overlay a preview with its real trade.
    const rows=preview.map(r=>trade(r,'rev',true)).filter(p=>canPreview(p.t));
    for(const p of rows){p.adds=p.adds.filter(a=>canPreview(a.at-1));p.closes=p.closes.filter(r=>canPreview(r.t-1));}
    scoped=[...scoped,...rows];
   }else if(study)candidates=revProjection(study,e.bars,span).filter(m=>canPreview(bars[m.i]?.t));
   drawRevLabels(ctx,e,scoped,find,exitStack,study,candidates);continue;
  }
  const locate=alfa?t=>window.PusulaAlfaPaperChart.candleIndex(bars,t,span):find;
  const {pairs,used}=reversalPairs(scoped,locate,p=>p.t,p=>p.key==='rev'&&p.bt?1:0);
  for(const p of scoped){drawCloseRecords(ctx,e,p.closes,locate,p.side,p.key==='rev'&&p.bt?1:0,exitStack,used);for(const a of p.adds||[]){const t=a.at-(p.key==='rev'&&p.bt?1:0),i=find(t);if(Number.isFinite(t)&&i>=i0&&i<=i1&&bars[i]&&a.price>0&&(a.margin>0||a.amount>0))drawTradeEntry(ctx,e,i,p.side,{amount:a.margin>0?a.margin:a.amount,kind:a.margin>0?'cash':'position',preview:p.preview},a.price,null,exitStack,true);}if(!Number.isFinite(p.t)||!(p.entry>0)||p.t<bars[0].t||p.t>=bars.at(-1).t+span)continue;const i=locate(p.t);if(i<0||i<i0||i>i1)continue;const x=xOf(i),yy=y(p.entry),bar=bars[i],long=p.side===1,col=long?'#2563eb':'#ea580c',py=long?Math.min(mainH-10,y(bar.l)+10):Math.max(10,y(bar.h)-10);ctx.fillStyle=col;
   if(!Number.isFinite(p.exit)&&!p.bt&&Number.isFinite(p.stop)){
     ctx.setLineDash?.([3,3]);for(const [level,kind,color]of [[p.entry,'GİRİŞ',col],[p.stop,'SL','#ef4444'],[p.tp1,'TP1','#16a34a'],[p.target,'TP','#16a34a']]){if(!Number.isFinite(level)||level<=0)continue;const pos=y(level);if(pos<0||pos>mainH)continue;ctx.strokeStyle=color;ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(Math.max(x,0),pos);ctx.lineTo(pw,pos);ctx.stroke?.();ctx.fillText(label+' '+kind,Math.max(0,pw-95),pos-7);}ctx.setLineDash?.([]);ctx.fillStyle=col;
   }
   drawTradeEntry(ctx,e,i,p.side,p.money,p.entry,pairs.get(p)||null,exitStack,false,key==='obvx');
  }
 }
 ctx.restore();
};
window.__pcLegacyAlfaOverlayVisible=()=>{const x=controls.get('alfa')?.setup;return !!(x?.attached&&x.visible)};
document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b||b.disabled)return;let k=b.id==='ictStop'||b.id==='ictNewSession'?'ict':research.find(([key])=>b.id===key+'Stop'||b.id===key+'New')?.[0];if(['scAlfaStopBtn','alfaPa2Stop','alfaPa2New'].includes(b.id))k='alfa-v2';if(!k)return;researchWatch.delete(k);researchPending.delete(k);scanSeen.delete(k);refresh(k);},true);
function boot(){for(const args of labels)mount(...args);updateAllScanSummaries();setInterval(updateAllScanSummaries,15000);const rows=q('#scBotRows');if(rows)new MutationObserver(()=>{for(const args of research)mount(...args);updateAllScanSummaries()}).observe(rows,{childList:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();

// Explicit device-local action; opening Radar alone never starts a bot.
function mountBatch(){
 const choose=q('#scPaperStartList'),start=q('#scPaperStartBtn'),status=q('#scPaperStartStatus');if(!choose||!start||start.dataset.ready)return;
 start.dataset.ready='1';
 function fill(){const h=window.__pcIctHost?.(),v=choose.value;choose.replaceChildren(new Option('Liste seçin',''),...(h?.favLists||[]).map(l=>new Option(l.name||l.id,'fl:'+l.id)));if([...choose.options].some(o=>o.value===v))choose.value=v;}
 choose.addEventListener('pointerdown',fill);choose.addEventListener('focus',fill);fill();
 start.onclick=async()=>{const scope=choose.value,api=window.PusulaBotScope,h=window.__pcIctHost?.();try{if(!scope)throw Error('Önce favori listeyi seçin.');api.resolve(h,scope,{max:20});}catch(e){status.textContent=e.message;return;}start.disabled=true;
  let count=0;const targets=[['ict','Start'],...research.map(([k])=>[k,k==='senior'?'Start':'Forward'])];
  for(const [key,action] of targets){const b=q('#'+key+action),sel=q('#'+key+'List');if(!b||b.disabled||!sel)continue;
    if(!sel.disabled){api.fill(sel,h,{validated:key==='senior'});sel.value=scope;if(sel.value!==scope)continue;}
    const mode=q('#'+key+({star:'Hours',bakome:'Frame',darula:'Frame',apex:'Frame',fractal:'Frame',sniper:'Mode',senior:'Mode',hybrid:'AlphaFrame',ict:'Mode'}[key]||''));
    if(!sel.disabled&&mode&&!mode.disabled){if([...mode.options].some(x=>x.value==='all8'))mode.value='all8';else if([...mode.options].some(x=>x.value==='multi'))mode.value='multi';else if(key==='sniper')mode.value='both';else if(key==='senior')mode.value='all';}
    if(key==='ict'&&!sel.disabled){const m=q('#ictMode');if(m){m.value='auto';m.dispatchEvent(new Event('change',{bubbles:true}));}const f=q('#ictAutoHorizon');if(f)f.value='0';}
    if(key==='hybrid'&&!sel.disabled){q('#hybridAlphaFrame').value='multi';q('#hybridICTMode').value='auto';q('#hybridAutoHours').value='0';}
    b.click();count++;status.textContent=count+' bot için sanal başlatma istendi; durum kartlarında kontrol edin.';await new Promise(r=>setTimeout(r,2500));
  }
  const czf=q('#czfMtfRadarRow'),czfStart=q('.radar-bot-kur',czf||document),czfList=q('.radar-row-list',czf||document);
  if(czf&&czfStart&&!czfStart.disabled&&czfList&&[...czfList.options].some(o=>o.value===scope.slice(3))){czfList.value=scope.slice(3);czfList.dispatchEvent(new Event('change',{bubbles:true}));czfStart.click();count++;}
  start.disabled=false;status.textContent=count?'Başlatma tamamlandı. Gerçek emir yok; veri eksikse ilgili bot durur.':'Yeni başlatılacak araştırma botu yok.';
 };
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountBatch,{once:true});else mountBatch();
})();

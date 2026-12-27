/* Chart-only adapters. Original Radar forms, alarm handlers and bot engines remain authoritative. */
(()=>{
'use strict';
const q=(s,r=document)=>r.querySelector(s),all=(s,r=document)=>[...r.querySelectorAll(s)];
const prefsKey='pusula_chart_other_bots_v1',results=new Map(),controls=new Map();
let prefs={};try{prefs=JSON.parse(localStorage.getItem(prefsKey)||'{}')||{}}catch{}
const save=()=>{try{localStorage.setItem(prefsKey,JSON.stringify(prefs))}catch{}};
const redraw=()=>window.__pcIctHost?.()?.sched?.();
const btn=(title,html)=>{const b=document.createElement('button');b.type='button';b.title=title;b.setAttribute('aria-label',title);b.innerHTML=html;return b};
const eyeIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="ict-eye-slash" d="m3 3 18 18"/></svg>';
const bellIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 20a2 2 0 0 0 4 0"/></svg>';
const research=[['hybrid','Alfa + ICT Hibrit Bot','HBR'],['sniper','Sniper SMC Bot','SNP'],['star','STAR-EA Bot','STAR'],['bakome','BAKOME Gold Scalper','BAK'],['darula','Darula ICT-EA Bot','DAR'],['apex','APEX Kill Zone Bot','APEX'],['senior','ICT Senior Bot','ICT-S'],['fractal','Fractal Ultra Pro Bot','FRCT'],['rev','REV-CZF Bot','REV']];
const researchKeys=new Set(research.map(x=>x[0]));
const labels=[['alfa','Alfa Bot','ALFA'],['avwap','AVWAP-3XG','3XG'],['czf','CZF MTF','CZF'],...research];
const source=(key)=>researchKeys.has(key)?q('#'+key+'BotCard'):key==='alfa'?q('#scAlfaBotPanel'):q('[data-radar-bot="'+(key==='avwap'?'AVWAP-3X':'CZF MTF')+'"]');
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
 const setup=prefs[key]||{attached:false,visible:true};prefs[key]=setup;
 const orb=document.createElement('div');orb.className='ict-orb';orb.id='chartBotOrb-'+key;orb.dataset.chartBot=key;
 const ball=btn(label,short);ball.className='ict-ball';ball.setAttribute('aria-expanded','false');const drawer=document.createElement('div');drawer.className='ict-drawer';
 const gear=btn(label+' ayarları','⚙'),alarm=btn(label+' alarmı',bellIcon),eye=btn(label+' grafikte göster',eyeIcon),remove=btn(label+' grafik katmanını kaldır','×');drawer.append(gear,alarm,eye,remove);orb.append(ball,drawer);row.append(orb);
 for(const ev of ['pointerdown','touchstart','dblclick'])orb.addEventListener(ev,e=>e.stopPropagation(),{passive:true});
 const card=document.createElement('section');card.id='chartBotCard-'+key;card.className='ict-chart-card';card.hidden=true;cw.append(card);
 for(const ev of ['pointerdown','touchstart','dblclick','wheel'])card.addEventListener(ev,e=>e.stopPropagation(),{passive:true});
 const close=()=>{card.querySelector('.bot-chart-actions')?.dispatchEvent(new Event('bot-release'));card.querySelectorAll('.bot-chart-fields label').forEach(l=>l.dispatchEvent(new Event('bot-release')));card.hidden=true;card.replaceChildren()};card.addEventListener('ict-close',close);
 const alfaEye=q('#scAlfaOverlayBtn');
 const setAlfaVisible=(v)=>{if(key==='alfa'&&alfaEye&&alfaEye.classList.contains('on')!==v)alfaEye.click()};
 const sync=()=>{orb.hidden=!setup.attached;orb.dataset.visible=String(setup.visible);eye.setAttribute('aria-pressed',String(setup.visible));eye.querySelector('.ict-eye-slash').style.display=setup.visible?'none':'';show.textContent=setup.attached&&setup.visible?'Grafikte göster ✓':'Grafikte göster';show.classList.toggle('on',setup.attached&&setup.visible);const status=key==='alfa'?(q('#alfaPa2Badge')?.textContent==='Açık'?'Açık':q('#scAlfaStatePill')?.textContent):(isResearch?q('#'+key+'Badge'):q('.radar-bot-state',root))?.textContent;orb.dataset.running=String(/çalışıyor|aktif|test et|açık/i.test(status||'')&&!/durdur|kapalı/i.test(status||''));const badge=isResearch?q('#'+key+'Badge'):null;if(badge)badge.dataset.phase=orb.dataset.running==='true'?'active':'idle';save()};
 show.onclick=()=>{setup.attached=setup.visible=true;setAlfaVisible(true);sync();row.dispatchEvent(new CustomEvent('pc-bot-show',{detail:orb}));redraw()};
 ball.onclick=()=>ball.setAttribute('aria-expanded',String(orb.classList.toggle('open')));
 eye.onclick=()=>{setup.visible=!setup.visible;setAlfaVisible(setup.visible);sync();redraw()};
 remove.onclick=()=>{setup.attached=false;setup.visible=false;setAlfaVisible(false);orb.classList.remove('open');ball.setAttribute('aria-expanded','false');close();sync();redraw()};
 function open(alarmMode){
  closeCards(card);close();const h=document.createElement('header'),title=document.createElement('strong'),x=btn('Kapat','×');title.textContent=label+(alarmMode?' · Alarm':' · Ayarlar');h.append(title,x);x.onclick=close;card.append(h);
  if(isResearch&&alarmMode){
    const fields=[['enabled','Bot alarmı açık'],['entry','İşlem açıldığında'],['tp','TP gerçekleştiğinde'],['exit','İşlem kapandığında'],['sound','Sesli bildirim']];
    const cfg=setup.alarmPrefs||(setup.alarmPrefs={enabled:!!setup.alarm,entry:true,tp:true,exit:true,sound:true,armedAt:Date.now()});
    for(const [k,label]of fields){const l=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=!!cfg[k];l.append(check,document.createTextNode(' '+label));check.onchange=()=>{cfg[k]=check.checked;if(k==='enabled'&&check.checked){cfg.armedAt=Date.now();window.__pcIctHost?.()?.requestBotPermission?.();}save();};card.append(l);}
    const n=document.createElement('p');n.textContent='Yalnız gerçekleşen ileri sanal giriş/TP/çıkışlar. Bilgisayar ve telefon için arka plan bildirimi ve cihaz eşleştirmesi gerekir.';card.append(n);card.hidden=false;return;}

  if(isResearch&&!alarmMode){const sel=q('#'+key+'List');if(sel&&!sel.disabled){const v=sel.value,lists=window.__pcIctHost?.()?.favLists||[];if(window.PusulaBotScope)window.PusulaBotScope.fill(sel,window.__pcIctHost?.(),{validated:key==='senior'});else{sel.replaceChildren(new Option('Grafikteki parite','current'),...lists.map(x=>new Option(x.name||x.id,'fl:'+x.id)));if([...sel.options].some(o=>o.value===v))sel.value=v;}}}
  if(alarmMode&&key==='avwap'){const original=q('.radar-bot-notify',root);if(original&&!original.disabled){close();original.click();return;}const n=document.createElement('small');n.textContent='AVWAP-3XG bildirimleri masaüstünde yönetilir.';card.append(n);card.hidden=false;return;}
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
 gear.onclick=()=>{if(window.__pcUnifiedSettingsEnabled&&window.PusulaBotSettingsView?.openRadar(key)){close();return;}open(false);};alarm.onclick=()=>open(true);if(key==='rev')alarm.id='revChartAlarm';
 const statusEl=key==='alfa'?q('#scAlfaStatePill'):(isResearch?q('#'+key+'Badge'):q('.radar-bot-state',root));if(statusEl)new MutationObserver(sync).observe(statusEl,{childList:true,characterData:true,subtree:true});
 controls.set(key,{setup,sync});if(key==='alfa'&&setup.attached)setAlfaVisible(setup.visible);sync();
}
function norm(s){return String(s||'').toUpperCase().replace(/^BINANCE:/,'').replace(/\.P$/,'')}
function stamp(v){return typeof v==='number'?v:Date.parse(v)}
function tfMs(v){if(v==='1d')return 86400000;if(v==='1w')return 604800000;if(Number.isFinite(v))return v*3600000;const m=String(v||'').trim().match(/^(\d+(?:\.\d+)?)\s*(dk|d|m|sa|s|h|G|H|w)/);if(!m)return null;return +m[1]*({dk:60000,d:60000,m:60000,sa:3600000,s:3600000,h:3600000,G:86400000,H:604800000,w:604800000}[m[2]]||0);}
function sameFrame(p,ms){const x=tfMs(p.signalTf??p.tf??p.hours??(p.mode==='swing'?4:null));if(p.observed||p.setupTf||p.signalTf)return !!ms&&(x===ms||tfMs(p.setupTf)===ms||tfMs(p.htf)===ms);return !x||!ms||x===ms||tfMs(p.htf)===ms;}

// Display only recorded entry capital; never substitute a configured or guessed amount.
const entryMoney=(p,price)=>{
 const positive=v=>v!=null&&v!==''&&Number.isFinite(Number(v))&&Number(v)>0;
 for(const v of [p.initialMargin,p.entryMargin,p.margin,p.avwapMargin,p.avwap3xMargin])if(positive(v))return {amount:Number(v),kind:'cash'};
 const originalQty=[p.initialQty,p.cardInitialQty].find(positive),q=p.qty,value=[p.initialNotional,p.notional,p.value].find(positive);
 const gross=positive(originalQty)&&positive(price)?Number(originalQty)*Number(price):positive(value)?Number(value):positive(q)&&positive(price)?Number(q)*Number(price):null;
 if(!positive(gross))return null;
 const lev=[p.leverage,p.x,p.avwapLeverage,p.avwap3xLeverage,p.cardPolicy?.leverage].find(positive);
 return {amount:lev?gross/Number(lev):gross,kind:lev?'cash':'position'};
};
function drawEntryAmount(ctx,env,x,low,money,direction){
 if(!money||!Number.isFinite(low))return;
 const yy=low+(direction===1?24:8);
 if(yy<0||yy+11>env.mainH)return;
 const {amount,kind}=money,txt=amount.toLocaleString('tr-TR',{maximumFractionDigits:2})+' USDT'+(kind==='position'?' poz.':'');
 ctx.save();ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.textBaseline='top';
 const w=ctx.measureText?ctx.measureText(txt).width:txt.length*5.6;
 ctx.fillText(txt,Math.min(env.pw-w/2,Math.max(w/2,x)),yy);ctx.restore();
}
window.PusulaBotEntryLabel={money:entryMoney,draw:drawEntryAmount};
const trade=(p,key,bt)=>({sym:norm(p.sym||p.symbol||p.pair),t:stamp(p.entryAt??p.entryTs??p.entryTime??p.at)-(key==='rev'&&bt?1:0),entry:Number(p.entryPrice??p.entry??p.price),money:entryMoney(p,Number(p.entryPrice??p.entry??p.price)),side:p.side===1||String(p.side).toUpperCase()==='LONG'?1:p.side===-1||String(p.side).toUpperCase()==='SHORT'?-1:0,exit:stamp(p.exitAt??p.exitTs??p.exitTime??p.t),stop:Number(p.stop??p.sl),target:Number(p.target??p.tp??p.tp2),tp1:Number(p.tp1),tf:(key==='czf'&&p.tf==='1d'?'1m':p.signalTf??p.tf??p.hours)??(p.mode==='swing'?4:null),key,bt});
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
const alerted=new Set();window.__pcResearchAlarmEvents=(key,events)=>{window.PusulaBotEventText?.record(key,events);const cfg=prefs[key]?.alarmPrefs;if(!cfg?.enabled)return;for(const x of events){if(!cfg[x.kind]||x.time<(cfg.armedAt||0)||Date.now()-x.time>3600000||alerted.has(x.id))continue;alerted.add(x.id);if(alerted.size>2500)alerted.delete(alerted.values().next().value);try{window.__pcRelayResearchBotEvent?.(x,cfg);}catch{}}};
window.__pcResearchBotResult=(key,result,backtest)=>{if(!researchKeys.has(key))return;
 const list=result?[...(result.ledger||[]),...(result.openPositions||[])].map(r=>trade(r,key,!!backtest)):[];researchResults.set(key,list);if(!backtest){scanSeen.set(key,Date.now());researchPending.set(key,result?.pendingOrders||[]);filled.set(key,new Set([...(result?.ledger||[]),...(result?.openPositions||[])].map(p=>p.id).filter(Boolean)));}refresh(key);
 if(!backtest&&result){const seen=seenForward.get(key),now=new Set(list.filter(p=>p.side&&Number.isFinite(p.t)).map(p=>p.sym+'|'+p.side+'|'+p.t));if(seen&&prefs[key]?.alarm&&!prefs[key]?.alarmPrefs){for(const p of list){const id=p.sym+'|'+p.side+'|'+p.t;if(!now.has(id)||seen.has(id)||Date.now()-p.t>3600000)continue;seen.add(id);try{window.__pcIctHost?.()?.toast?.(research.find(x=>x[0]===key)[1]+' · '+p.sym+' '+(p.side===1?'LONG':'SHORT')+' (sanal)');window.__pcIctHost?.()?.soundBot?.();}catch{}}}seenForward.set(key,now);}else if(!result)seenForward.delete(key);redraw();
};
window.__pcOtherBotBacktest=(key,rows,sym)=>{results.set(key,rows.map(r=>trade({...r,sym:r.sym||sym},key,true)));redraw()};
window.__pcPaintOtherBots=(ctx,e)=>{
 const {bars,xOf,y,i0,i1,pw,mainH,bw}=e;if(!bars?.length||!e.curSym||!['bn','bnf'].includes(e.curSym.src))return;
 const sym=norm(e.curSym.s),span=Number(e.curTf?.ms)||(bars.length>1?bars.at(-1).t-bars.at(-2).t:3600000),find=t=>{let a=0,b=bars.length;while(a<b){const m=(a+b)>>1;if(bars[m].t<=t)a=m+1;else b=m}return a-1};
 const opened=q('.ict-chart-card:not([hidden]) [data-setup-list]');if(opened&&(opened.dataset.setupContext!==sym+'|'+span||Number(opened.dataset.nextExpiry)<=Date.now()))renderWatchList(opened.dataset.setupList,opened,e);
 const rows=window.__pcChartBotTrades?.()||[];
 ctx.save();ctx.beginPath();ctx.rect(0,0,pw,mainH);ctx.clip();ctx.font='bold 10px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
 for(const [key,label]of [['avwap','3XG'],['czf','CZF'],['alfa-v2','ALFA'],...research.map(([k,l,short])=>[k,short])]){
  const pref=controls.get(key==='alfa-v2'?'alfa':key)?.setup;if(!pref?.attached||!pref.visible)continue;
  const list=[...rows.filter(r=>r.key===key).map(r=>trade(r,key,false)),...(results.get(key)||[]),...(researchResults.get(key)||[]),...(key==='alfa-v2'?alfaV2Rows.map(p=>trade(p,key,false)):[])];
  const active=watched(key,sym,span);
  V.draw(ctx,e,active,label+(e.curSym.src==='bn'?' USD-M':''),find);
  for(const p of list){if(p.sym!==sym||!sameFrame(p,span)||!p.side||!Number.isFinite(p.t)||!(p.entry>0)||p.t<bars[0].t||p.t>=bars.at(-1).t+span)continue;const i=find(p.t);if(i<i0||i>i1)continue;const x=xOf(i),yy=y(p.entry),bar=bars[i],long=p.side===1,col=long?'#2563eb':'#ea580c',py=long?Math.min(mainH-10,y(bar.l)+10):Math.max(10,y(bar.h)-10);ctx.fillStyle=col;
   if(!Number.isFinite(p.exit)&&!p.bt&&Number.isFinite(p.stop)){
     ctx.setLineDash?.([3,3]);for(const [level,kind,color]of [[p.entry,'GİRİŞ',col],[p.stop,'SL','#ef4444'],[p.tp1,'TP1','#16a34a'],[p.target,'TP','#16a34a']]){if(!Number.isFinite(level)||level<=0)continue;const pos=y(level);if(pos<0||pos>mainH)continue;ctx.strokeStyle=color;ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(Math.max(x,0),pos);ctx.lineTo(pw,pos);ctx.stroke?.();ctx.fillText(label+' '+kind,Math.max(0,pw-95),pos-7);}ctx.setLineDash?.([]);ctx.fillStyle=col;
   }
   const tri=(a,b,c)=>{ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.closePath();ctx.fill()};
   tri([x,py],[x-5,py+(long?9:-9)],[x+5,py+(long?9:-9)]);
   const px=Math.min(pw-9,x+Math.max(3,bw*.38));if(yy>=0&&yy<=mainH){tri([px,yy],[px+8,yy-4],[px+8,yy+4]);ctx.fillText(label+' '+(p.bt?'BT':'PAPER')+' '+(e.curSym.src==='bn'?'USD-M ':'')+p.entry.toLocaleString('tr-TR',{maximumFractionDigits:8}),px+10,yy);}
   drawEntryAmount(ctx,e,x,y(bar.l),p.money,p.side);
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

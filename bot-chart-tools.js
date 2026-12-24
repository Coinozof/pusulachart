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
const labels=[['alfa','Alfa Bot','ALFA'],['avwap','AVWAP-3XG','3XG'],['czf','CZF MTF','CZF']];
const source=(key)=>key==='alfa'?q('#scAlfaBotPanel'):q('[data-radar-bot="'+(key==='avwap'?'AVWAP-3X':'CZF MTF')+'"]');
function closeCards(except){all('.ict-chart-card:not([hidden])').forEach(c=>{if(c!==except)c.dispatchEvent(new Event('ict-close'))})}
function originalFields(key,alarm=false){
 const root=source(key);if(!root)return [];
 if(key==='alfa')return alarm?all('#scAlfaCfgAlarmOn,#scAlfaCfgSound',root):all('.alfa-scope-bar select,.alfa-scope-bar input,#scAlfaSettingsBox input,#scAlfaSettingsBox select',root);
 if(alarm)return key==='czf'?all('#czfMtfAlerts input',root):[];
 return all('.radar-bot-config input,.radar-bot-config select,.radar-bot-body input,.radar-bot-body select,#czfMtfRules input,#czfMtfRules select',root).filter(e=>e.type!=='hidden'&&e.type!=='file');
}
function mirror(form,field,key,i){
 const label=document.createElement('label'),original=field.closest('label');
 const name=field.getAttribute('aria-label')||(original?[...original.childNodes].filter(n=>n.nodeType===3||n.nodeName==='SPAN').map(n=>n.textContent).join(' ').trim():'')||field.title||field.name||field.id||'Ayar';
 const content=document.createElement('span');content.textContent=name;
 const clone=field.cloneNode(true);clone.removeAttribute('id');clone.removeAttribute('form');clone.removeAttribute('aria-controls');clone.name='chart-'+key+'-'+(field.type==='radio'?field.name:i);clone.value=field.value;if(field.type==='checkbox'||field.type==='radio')clone.checked=field.checked;
 // Forward through the real control, including its radio group and change handlers.
 const apply=()=>{if(field.disabled)return;if(field.type==='checkbox'||field.type==='radio'){field.checked=clone.checked;}else field.value=clone.value;field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));};
 clone.addEventListener('change',apply);
 if(field.type==='number'||field.type==='text'||field.type==='date')clone.addEventListener('input',()=>{if(clone.value!==''&&clone.checkValidity()){field.value=clone.value;field.dispatchEvent(new Event('input',{bubbles:true}));}});
 clone.disabled=field.disabled;label.append(content,clone);form.append(label);
}
function proxyAction(parent,original,name){
 if(!original)return;const b=btn(name||original.textContent.trim(),name||original.textContent.trim());b.disabled=original.disabled;
 b.onclick=()=>{if(original.disabled)return;original.click();b.disabled=original.disabled;redraw()};parent.append(b);
 const obs=new MutationObserver(()=>{b.disabled=original.disabled});obs.observe(original,{attributes:true,attributeFilter:['disabled']});parent.addEventListener('bot-release',()=>obs.disconnect(),{once:true});
}
function mount(key,label,short){
 const root=source(key),row=q('#ictChartBots'),cw=q('#cw');if(!root||!row||!cw)return;
 const host=key==='alfa'?q('.alfa-actions',root):(q('.legacy-bot-detail-tools',root)||q('.radar-bot-titleline',root));
 const show=btn(label+' grafikte göster','Grafikte göster');show.className='sc-ai-perf-btn bot-chart-show';show.dataset.chartBot=key;host.append(show);
 const setup=prefs[key]||{attached:false,visible:true};prefs[key]=setup;
 const orb=document.createElement('div');orb.className='ict-orb';orb.id='chartBotOrb-'+key;orb.dataset.chartBot=key;
 const ball=btn(label,short);ball.className='ict-ball';ball.setAttribute('aria-expanded','false');const drawer=document.createElement('div');drawer.className='ict-drawer';
 const gear=btn(label+' ayarları','⚙'),alarm=btn(label+' alarmı',bellIcon),eye=btn(label+' grafikte göster',eyeIcon),remove=btn(label+' grafik katmanını kaldır','×');drawer.append(gear,alarm,eye,remove);orb.append(ball,drawer);row.append(orb);
 for(const ev of ['pointerdown','touchstart','dblclick'])orb.addEventListener(ev,e=>e.stopPropagation(),{passive:true});
 const card=document.createElement('section');card.id='chartBotCard-'+key;card.className='ict-chart-card';card.hidden=true;cw.append(card);
 for(const ev of ['pointerdown','touchstart','dblclick','wheel'])card.addEventListener(ev,e=>e.stopPropagation(),{passive:true});
 const close=()=>{card.querySelector('.bot-chart-actions')?.dispatchEvent(new Event('bot-release'));card.hidden=true;card.replaceChildren()};card.addEventListener('ict-close',close);
 const alfaEye=q('#scAlfaOverlayBtn');
 const setAlfaVisible=(v)=>{if(key==='alfa'&&alfaEye&&alfaEye.classList.contains('on')!==v)alfaEye.click()};
 const sync=()=>{orb.hidden=!setup.attached;orb.dataset.visible=String(setup.visible);eye.setAttribute('aria-pressed',String(setup.visible));eye.querySelector('.ict-eye-slash').style.display=setup.visible?'none':'';show.textContent=setup.attached&&setup.visible?'Grafikte göster ✓':'Grafikte göster';show.classList.toggle('on',setup.attached&&setup.visible);const status=key==='alfa'?q('#scAlfaStatePill')?.textContent:q('.radar-bot-state',root)?.textContent;orb.dataset.running=String(/çalışıyor|aktif|test et/i.test(status||'')&&!/durdur|kapalı/i.test(status||''));save()};
 show.onclick=()=>{setup.attached=setup.visible=true;setAlfaVisible(true);sync();redraw()};
 ball.onclick=()=>ball.setAttribute('aria-expanded',String(orb.classList.toggle('open')));
 eye.onclick=()=>{setup.visible=!setup.visible;setAlfaVisible(setup.visible);sync();redraw()};
 remove.onclick=()=>{setup.attached=false;setup.visible=false;setAlfaVisible(false);orb.classList.remove('open');ball.setAttribute('aria-expanded','false');close();sync();redraw()};
 function open(alarmMode){
  closeCards(card);close();const h=document.createElement('header'),title=document.createElement('strong'),x=btn('Kapat','×');title.textContent=label+(alarmMode?' · Alarm':' · Ayarlar');h.append(title,x);x.onclick=close;card.append(h);
  if(alarmMode&&key==='avwap'){const original=q('.radar-bot-notify',root);if(original&&!original.disabled){close();original.click();return;}const n=document.createElement('small');n.textContent='AVWAP-3XG bildirimleri masaüstünde yönetilir.';card.append(n);card.hidden=false;return;}
  if(alarmMode&&key==='czf'&&q('#czfMtfAlerts')?.hidden)q('.radar-bot-notify',root)?.click();
  if(!alarmMode&&key==='alfa'&&q('#scAlfaSettingsBox')?.hidden)q('#scAlfaSettingsBtn')?.click();
  const f=document.createElement('div');f.className='bot-chart-fields';for(const [i,field] of [...new Set(originalFields(key,alarmMode))].entries())mirror(f,field,key,i);card.append(f);
  const a=document.createElement('div');a.className='bot-chart-actions';card.append(a);
  if(alarmMode){proxyAction(a,key==='alfa'?q('#scAlfaSaveCfgBtn'):q('[data-czf-save-alerts]',root),'Kaydet');if(key==='alfa')proxyAction(a,q('#scAlfaTestAlarmBtn'),'Test Alarmı');}
  else if(key==='alfa'){for(const [id,t] of [['scAlfaSaveCfgBtn','Kaydet'],['scAlfaStartBtn','Test Et'],['scAlfaStopBtn','Durdur']])proxyAction(a,q('#'+id),t);}
  else{for(const [sel,t] of [['.radar-bot-save','Kaydet'],['.radar-bot-kur','Botu Kur'],['.radar-bot-stop','Botu Durdur']])proxyAction(a,q(sel,root),t);}
  if(!f.childElementCount){const n=document.createElement('small');n.textContent='Bu cihazda düzenlenebilir ayar yok.';card.append(n)}
  card.hidden=false;
 }
 gear.onclick=()=>open(false);alarm.onclick=()=>open(true);
 const statusEl=key==='alfa'?q('#scAlfaStatePill'):q('.radar-bot-state',root);if(statusEl)new MutationObserver(sync).observe(statusEl,{childList:true,characterData:true,subtree:true});
 controls.set(key,{setup,sync});if(key==='alfa'&&setup.attached)setAlfaVisible(setup.visible);sync();
}
function norm(s){return String(s||'').toUpperCase().replace(/^BINANCE:/,'').replace(/\.P$/,'')}
function stamp(v){return typeof v==='number'?v:Date.parse(v)}
const trade=(p,key,bt)=>({sym:norm(p.sym||p.symbol||p.pair),t:stamp(p.entryAt??p.entryTime??p.at),entry:Number(p.entryPrice??p.entry??p.price),side:p.side===1||String(p.side).toUpperCase()==='LONG'?1:p.side===-1||String(p.side).toUpperCase()==='SHORT'?-1:0,exit:stamp(p.exitAt??p.exitTime??p.t),stop:Number(p.stop??p.sl),target:Number(p.target??p.tp),key,bt});
window.__pcOtherBotBacktest=(key,rows,sym)=>{results.set(key,rows.map(r=>trade({...r,sym:r.sym||sym},key,true)));redraw()};
window.__pcPaintOtherBots=(ctx,e)=>{
 const {bars,xOf,y,i0,i1,pw,mainH,bw}=e;if(!bars?.length||!e.curSym||!['bn','bnf'].includes(e.curSym.src))return;
 const sym=norm(e.curSym.s),span=Number(e.curTf?.ms)||(bars.length>1?bars.at(-1).t-bars.at(-2).t:3600000),find=t=>{let a=0,b=bars.length;while(a<b){const m=(a+b)>>1;if(bars[m].t<=t)a=m+1;else b=m}return a-1};
 const rows=window.__pcChartBotTrades?.()||[];
 ctx.save();ctx.beginPath();ctx.rect(0,0,pw,mainH);ctx.clip();ctx.font='bold 10px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
 for(const [key,label]of [['avwap','3XG'],['czf','CZF']]){
  const pref=controls.get(key)?.setup;if(!pref?.attached||!pref.visible)continue;
  const list=[...rows.filter(r=>r.key===key).map(r=>trade(r,key,false)),...(results.get(key)||[])];
  for(const p of list){if(p.sym!==sym||!p.side||!Number.isFinite(p.t)||!(p.entry>0)||p.t<bars[0].t||p.t>=bars.at(-1).t+span)continue;const i=find(p.t);if(i<i0||i>i1)continue;const x=xOf(i),yy=y(p.entry),bar=bars[i],long=p.side===1,col=long?'#2563eb':'#ea580c',py=long?Math.min(mainH-10,y(bar.l)+10):Math.max(10,y(bar.h)-10);ctx.fillStyle=col;
   const tri=(a,b,c)=>{ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.closePath();ctx.fill()};
   tri([x,py],[x-5,py+(long?9:-9)],[x+5,py+(long?9:-9)]);
   const px=Math.min(pw-9,x+Math.max(3,bw*.38));if(yy>=0&&yy<=mainH){tri([px,yy],[px+8,yy-4],[px+8,yy+4]);ctx.fillText(label+' '+(p.bt?'BT':'PAPER')+' '+(e.curSym.src==='bn'?'USD-M ':'')+p.entry.toLocaleString('tr-TR',{maximumFractionDigits:8}),px+10,yy);}
  }
 }
 ctx.restore();
};
function boot(){for(const args of labels)mount(...args)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

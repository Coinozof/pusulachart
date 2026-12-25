/* A bot's standard time picker exposes only ten actual native options.
 * Archived values survive outside the option list: iOS Safari can expose hidden options.
 */
(function(root){'use strict';
const ids=new Set(['starHours','sniperMode','bakomeFrame','fractalFrame','darulaFrame','apexFrame','alfaPa2Frame','ictTf','hybridAlphaFrame','seniorMode','scAvwap3xgFrames','czfMultiWatchMode']);
const modern=new Set(['all','15m','30m','1h','2h','4h','6h','1d','1w']);
const is=el=>!!el&&ids.has(el.dataset?.originalId||el.id);
const get=el=>{const v=el?.value||(is(el)?el.dataset.pcLegacyTime:'')||'';if(is(el)&&v&&!modern.has(v)&&el.parentElement&&!el.nextElementSibling?.classList.contains('pc-legacy-bot-time'))note(el,v);return v;};
const legacyLabel=(el,v)=>{
 const id=el.dataset.originalId||el.id;
 if(v==='5m')return '5 dakika (kaldırıldı; yeni sinyal yok)';
 if(v==='all8')return '15 dk–1 gün (8 zaman)';
 if(v==='validated')return '12 saat';
 if(v==='single')return id==='scAvwap3xgFrames'?'30 dakika':'Kayıtlı grafik/üst zaman';
 if(v==='multi')return 'Önceki çoklu zaman';
 if(v==='both')return '15 dakika / 4 saat';
 if(v==='day')return '15 dakika';
 if(v==='swing')return '4 saat';
 if(v==='12h')return '12 saat';
 if(/^\d+(\.\d+)?$/.test(v)){const n=Number(v),minutes=['apexFrame','bakomeFrame'].includes(id)?n:n*60;return minutes<60?minutes+' dakika':minutes/60+' saat';}
 return v;
};
function note(el,v){
 const old=el.nextElementSibling;
 if(!v){delete el.dataset.pcLegacyTime;el.removeAttribute('aria-description');if(old?.classList.contains('pc-legacy-bot-time'))old.remove();return;}
 el.dataset.pcLegacyTime=v;
 const n=old?.classList.contains('pc-legacy-bot-time')?old:document.createElement('small');
 n.className='pc-legacy-bot-time';n.style.cssText='display:block;white-space:normal;overflow-wrap:anywhere;font-size:10px;line-height:1.15;color:var(--muted)';
 n.textContent='Kayıtlı eski zaman: '+legacyLabel(el,v);el.setAttribute('aria-description',n.textContent);n.title='Eski ayar korunur. Yeni zaman seçerseniz yalnız yeni seçenek uygulanır.';
 if(n!==old)el.after(n);
}
function set(el,value){
 if(!el)return;
 const v=String(value??'');
 if(!is(el)){el.value=v;return;}
 if(modern.has(v)&&[...el.options].some(o=>o.value===v)){el.value=v;note(el,'');}
 else if(v){el.selectedIndex=-1;note(el,v);}
 else{el.value='all';note(el,'');}
}
function resetLegacy(el){if(is(el)&&!modern.has(get(el)))set(el,'all');}
if(typeof document!=='undefined'){
 for(const type of ['input','change'])document.addEventListener(type,e=>{if(is(e.target)&&modern.has(e.target.value))note(e.target,'');},true);
 // Some responsive native panels move/rebuild their label; restore the explanatory note.
 const reconcile=()=>document.querySelectorAll('select[data-pc-legacy-time]').forEach(get);
 document.addEventListener('DOMContentLoaded',()=>requestAnimationFrame(reconcile),{once:true});
 document.addEventListener('click',e=>{if(e.target.closest?.('#scBotRows,#pcMobRadarBtn,[id^="chartBotCard-"]'))queueMicrotask(reconcile);},true);
}
function newChoice(el){const v=get(el);if(v==='5m'){set(el,'15m');return '15m';}return v;}
root.PusulaBotTime={is,get,set,resetLegacy,newChoice};
})(globalThis);

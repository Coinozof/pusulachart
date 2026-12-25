/* Per-tab paper state. No start on a new tab or a new account; reload resumes only an explicit prior session. */
(function(root,make){const api=make();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaPaperRuntime=api;})(globalThis,function(){'use strict';
function create(id,{storage=globalThis.sessionStorage,locks=globalThis.navigator?.locks}={}){const key='pc-paper-runtime-v1:'+id,intent=key+':active',cfg=key+':form';let release=null,pending=false;
 const read=k=>{try{return JSON.parse(storage.getItem(k)||'null')}catch{return null}};
 const off=()=>{try{storage.removeItem(intent)}catch{}};
 function save(value,active){try{if(!active)off();storage.setItem(key,JSON.stringify({version:1,value}));if(active)storage.setItem(intent,'1');return true;}catch{off();return false;}}
 function load(){const x=read(key);return x?.version===1?x.value:null;}
 function wasActive(){try{return storage.getItem(intent)==='1'&&!!load();}catch{return false;}}
 function clear(){off();try{storage.removeItem(key)}catch{}}
 function unlock(){pending=false;const done=release;release=null;done?.();}
 function start(fn,onBlocked=()=>{},auto=false){if(pending||release)return;pending=true;
  if(!locks?.request){pending=false;if(auto){onBlocked('Tarayıcı tek sekme kilidi desteklemiyor; elle Devam seç.');return;}fn();return;}
  void locks.request('pusula-paper-runtime:'+id,{ifAvailable:true},async lock=>{pending=false;if(!lock){onBlocked('Bu bot başka bir sekmede çalışıyor; mevcut oturum korunuyor.');return;}let done;const hold=new Promise(r=>done=r);release=done;let ok=false;try{ok=fn()!==false;}catch(e){onBlocked(e.message||'Oturum başlatılamadı.');}if(!ok)unlock();await hold;}).catch(e=>{pending=false;onBlocked(e.message||'Tek sekme kilidi kurulamadı.');});
 }
 function restoreForm(card){const val=read(cfg);if(!val)return;for(const el of card.querySelectorAll('input[id],select[id]')){if(!Object.hasOwn(val,el.id))continue;const v=val[el.id];if(el.type==='checkbox')el.checked=!!v;else if(globalThis.PusulaBotTime?.is(el))globalThis.PusulaBotTime.set(el,v);else if(el.tagName!=='SELECT'||[...el.options].some(o=>o.value===String(v)))el.value=String(v);}}
 function persistForm(card){try{storage.setItem(cfg,JSON.stringify(Object.fromEntries([...card.querySelectorAll('input[id],select[id]')].map(e=>[e.id,e.type==='checkbox'?e.checked:globalThis.PusulaBotTime?.is(e)?globalThis.PusulaBotTime.get(e):e.value]))));}catch{}}
 function bindForm(card){restoreForm(card);card.addEventListener('change',()=>persistForm(card));card.addEventListener('input',()=>persistForm(card));}
 return {save,load,wasActive,clear,off,unlock,start,bindForm,restoreForm,persistForm};}
return {create};});

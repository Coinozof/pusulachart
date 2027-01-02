/* Explicit local paper intent. Authenticated runs are scoped to this browser
 * profile + verified account; guest runs retain the previous per-tab contract.
 * A suspended document is never represented as an executing service.
 */
(function(root,make){const api=make();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaPaperRuntime=api;})(globalThis,function(){'use strict';
const context=()=>globalThis.__pcPaperContext?.()||{owner:null,pending:false,mobile:false};
const safeStorage=name=>{try{return globalThis[name]??null;}catch{return null;}};
function ready(fn){
 if(typeof document==='undefined'){fn();return;}
 let done=false;
 const run=()=>{if(done)return;const c=context();if(c.pending&&!c.owner){
  const rows=document.getElementById('scBotRows');if(rows&&!document.getElementById('pcPaperAuthWait')){const n=document.createElement('p');n.id='pcPaperAuthWait';n.className='sc-ai-perf-sub';n.textContent='Sanal botlar: profil doğrulanınca kayıtlı çalışma durumu yüklenecek.';rows.append(n);}return;
 }
 done=true;document.getElementById('pcPaperAuthWait')?.remove();window.removeEventListener('pusula-paper-account-ready',run);fn();};
 window.addEventListener('pusula-paper-account-ready',run);
 if(globalThis.__pcPaperStartup)Promise.resolve(globalThis.__pcPaperStartup).catch(()=>{}).then(run);else run();
}
// GERAR writes a stopped, device-only checkpoint, never an automatic start
// request. Keep its account/version/stamp envelope in plain JSON, including
// under quota pressure, so a previously opened tab still sees a new revision.
// Only the payload may be packed, never copied to another owner or store.
function rangeCheckpoint(store,key,owner){
 let raw,entry,issue='',invalid=false;
 const reject=reason=>{issue=reason;return false;};
 const codec=globalThis.PusulaAccountWorkspace?.checkpointCodec;
 const recordMap=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const valid=v=>v?.version===1&&recordMap(v.saved)&&recordMap(v.lanes)&&Array.isArray(v.archives);
 const decode=e=>{
  if(Object.hasOwn(e,'packedValue')){
   if(Object.hasOwn(e,'value')||!codec||!e.packedValue?.startsWith('PCW1:'))throw Error();
   return JSON.parse(codec.unpack(e.packedValue));
  }
  return e.value;
 };
 try{
  if(!store)throw Error();
  raw=store.getItem(key);
  if(raw!==null){
   const e=JSON.parse(raw);
   if(owner?e?.version!==2||e.owner!==owner||e.id!=='range'||!e.stamp:e?.version!==1)throw Error();
   entry=e;
   if(!valid(decode(e)))throw Error();
  }
 }catch{invalid=true;issue=raw==null?'unavailable':'invalid';}
 function current(){
  if(invalid)return false;
  try{return store.getItem(key)===raw||reject('changed');}
  catch{return reject('unavailable');}
 }
 function save(header,value){
  if(!current())return false;
  if(!valid(value))return reject('invalid');
  let next={...header,value},text;
  try{text=JSON.stringify(next);}catch{return reject('invalid');}
  try{
   try{store.setItem(key,text);}
   catch(error){
    if(error?.name!=='QuotaExceededError'||!codec)throw error;
    const source=JSON.stringify(value);
    next={...header,packedValue:codec.pack(source)};
    const packed=JSON.stringify(next);
    if(packed.length>=text.length||codec.unpack(next.packedValue)!==source)throw error;
    if(!current())return false;
    store.setItem(key,packed);
    text=packed;
   }
  }catch(error){return reject(error?.name==='QuotaExceededError'?'quota':'unavailable');}
  // Commit the in-memory stamp only after an exact read-back. Never roll
  // back over an unseen concurrent write or promote an unverified receipt.
  try{if(store.getItem(key)!==text)return reject('verify');}
  catch{return reject('verify');}
  raw=text;entry=next;issue='';return true;
 }
 return {current,save,entry:()=>entry,issue:()=>issue,
  load(){return current()&&entry?decode(JSON.parse(raw)):null;}};
}
function create(id,opts={}){
 const storage=Object.hasOwn(opts,'storage')?opts.storage:safeStorage('sessionStorage'),locks=Object.hasOwn(opts,'locks')?opts.locks:globalThis.navigator?.locks;
 const scoped=!Object.hasOwn(opts,'storage'),identity=scoped?context():{owner:null,pending:false,mobile:false},owner=identity.owner||null;
 const key='pc-paper-runtime-v1:'+id,intent=key+':active',cfg=key+':form',prefix=owner?'pc-paper-device-v2:'+owner+':':'';
 const recordKey=prefix+'runtime:'+id,formKey=prefix+'form:'+id;
 let durable=null;try{durable=owner?globalThis.localStorage:null;}catch{}
 let release=null,pending=false,epoch=0,preserving=false,stamp=null,foreign=false,attached=false,locked=false,manualBusy=false;
 const read=(store,k)=>{try{return JSON.parse(store?.getItem(k)||'null');}catch{return null;}};
 const checkpoint=id==='range'?rangeCheckpoint(owner?durable:storage,owner?recordKey:key,owner):null;
 const record=()=>{if(checkpoint)return checkpoint.entry();const r=read(durable,recordKey);return r?.version===2&&r.owner===owner&&r.id===id?r:null;};
 if(owner)stamp=record()?.stamp??null;
 let workspaceRequired=!!record()?.workspaceRequired;
 const isCurrent=()=>{if(!scoped)return true;const c=context();return owner?c.owner===owner&&(!workspaceRequired||c.workspace===true):!c.owner&&!c.pending;};
 const allowed=()=>isCurrent()&&(!scoped||(!globalThis.document?.hidden||!identity.mobile)&&globalThis.navigator?.onLine!==false);
 const localKey=k=>prefix+'data:'+k;
 const dataStorage=owner?{getItem:k=>isCurrent()?durable?.getItem(localKey(k))??null:null,setItem:(k,v)=>{if(!isCurrent()&&!preserving)throw Error('Profil değişti');durable.setItem(localKey(k),v);},removeItem:k=>{if(!isCurrent())throw Error('Profil değişti');durable.removeItem(localKey(k));}}:safeStorage('localStorage');
 const sameRevision=()=>checkpoint?checkpoint.current():!owner||(record()?.stamp??null)===stamp;
 const off=()=>{
  if(checkpoint)return canStop(); // GERAR never sets run intent.
  if(preserving)return true;
  if(owner){try{const r=record();if(!r)return true;if(foreign||!sameRevision()||(!isCurrent()&&!locked))return false;return storeRecord(r.value,false);}catch{return false;}}
  try{storage.removeItem(intent);return true;}catch{return false;}
 };
 function storeRecord(value,active){
  if(!durable||(!isCurrent()&&!preserving)||(!locked&&(foreign||!sameRevision())))return false;
  try{const next=globalThis.crypto?.randomUUID?.()||String(Date.now())+':'+Math.random();const required=workspaceRequired||context().workspace===true;durable.setItem(recordKey,JSON.stringify({version:2,owner,id,stamp:next,active:!!active,workspaceRequired:required,value}));workspaceRequired=required;stamp=next;return true;}catch{return false;}
 }
 function save(value,active){
  if(checkpoint){
   if(!isCurrent()||active||foreign)return false;
   const required=workspaceRequired||context().workspace===true;
   const next=globalThis.crypto?.randomUUID?.()||String(Date.now())+':'+Math.random();
   const header=owner?{version:2,owner,id,stamp:next,active:false,workspaceRequired:required}:{version:1};
   if(!checkpoint.save(header,value))return false;
   if(owner){stamp=next;workspaceRequired=required;}
   return true;
  }
  const shouldRun=preserving?true:!!active;
  if(owner)return storeRecord(value,shouldRun);
  try{if(!shouldRun)off();storage.setItem(key,JSON.stringify({version:1,value}));if(shouldRun)storage.setItem(intent,'1');return true;}catch{if(!preserving)off();return false;}
 }
 function load(){if(checkpoint)return isCurrent()?checkpoint.load():null;if(owner){if(!isCurrent())return null;const x=record();if((x?.stamp??null)!==stamp&&!locked)return null;stamp=x?.stamp??null;return x?.value??null;}const x=read(storage,key);return x?.version===1?x.value:null;}
 function wasActive(){if(checkpoint)return false;try{return owner?!!record()?.active:storage.getItem(intent)==='1'&&read(storage,key)?.version===1;}catch{return false;}}
 function canStop(){return isCurrent()&&!foreign&&sameRevision();}
 function canArchive(){return !checkpoint&&canStop()&&!wasActive()&&!pending&&!locked&&!manualBusy;}
 function clear(){if(checkpoint)return false;if(owner){if(!canArchive())return false;try{durable.removeItem(recordKey);stamp=null;return true;}catch{return false;}}off();try{storage.removeItem(key);return true;}catch{return false;}}
 function unlock(){if(pending)epoch++;pending=false;locked=false;const done=release;release=null;done?.();}
 function markWaiting(message,onBlocked,auto){
  onBlocked(message);
  if(auto&&scoped&&typeof document!=='undefined'){const tag=id==='alfa-v2'?'alfaPa2':id==='rev-czf'?'rev':id,badge=document.getElementById(tag+'Badge'),stop=document.getElementById(tag+'Stop'),fresh=document.getElementById(tag+'New');if(badge&&badge.textContent!=='Açık')badge.textContent='Bekliyor';if(stop&&wasActive())stop.disabled=!canStop();if(fresh&&wasActive())fresh.disabled=true;if(id==='alfa-v2'||id==='ict')globalThis.pcRadarSummary?.setPhase(id==='alfa-v2'?'alfa':'ict','waiting');}
 }
 function start(fn,onBlocked=()=>{},auto=false){
  if(pending||release||locked||manualBusy)return;
  if(auto&&!wasActive())return;
  if(!allowed()){markWaiting('Profil, bağlantı ve açık ekran bekleniyor. Kayıtlı oturum korunuyor.',onBlocked,auto);return;}
  if(owner&&!durable){markWaiting('Cihaz depolaması kullanılamıyor; oturum başlatılmadı.',onBlocked,auto);return;}
  if(!sameRevision()){markWaiting('Bu oturum başka bir sekmede güncellendi. Sayfayı yeniden açın.',onBlocked,auto);return;}
  pending=true;const ticket=++epoch;
  if(!locks?.request){pending=false;if(auto||owner){markWaiting('Güvenli tek sekme kilidi kullanılamıyor; kayıtlı çalışma korunuyor.',onBlocked,auto);return;}locked=true;try{if(fn()===false)unlock();}catch(e){unlock();onBlocked(e.message||'Oturum başlatılamadı.');}return;}
  void locks.request('pusula-paper-runtime:'+id,{ifAvailable:true},async lock=>{
   if(ticket!==epoch)return;pending=false;
   if(!lock){foreign=true;markWaiting('Bu bot başka bir sekmede çalışıyor; mevcut oturum korunuyor.',onBlocked,auto);return;}
   foreign=false;
   if(!allowed()||!sameRevision()||(auto&&!wasActive())){markWaiting('Oturum veya bağlantı değişti. Yeniden açınca kayıt kontrol edilecek.',onBlocked,auto);return;}
   let done;const hold=new Promise(r=>done=r);release=done;locked=true;let ok=false;
   try{ok=fn({auto})!==false;}catch(e){markWaiting(e.message||'Oturum başlatılamadı.',onBlocked,auto);}
   if(!ok){unlock();if(auto&&wasActive()&&scoped&&typeof document!=='undefined'){const tag=id==='alfa-v2'?'alfaPa2':id==='rev-czf'?'rev':id,badge=document.getElementById(tag+'Badge'),stop=document.getElementById(tag+'Stop');if(badge&&badge.textContent!=='Açık')badge.textContent='Bekliyor';if(stop)stop.disabled=!canStop();if(id==='alfa-v2'||id==='ict')globalThis.pcRadarSummary?.setPhase(id==='alfa-v2'?'alfa':'ict','waiting');}}
   await hold;
  }).catch(e=>{if(ticket!==epoch)return;pending=false;markWaiting(e.message||'Tek sekme kilidi kurulamadı.',onBlocked,auto);});
 }
 // Hold the original engine-specific Web Lock during an explicit, stopped
 // paper position close. No other tab can start or archive the session.
 async function withStoppedLock(fn){
  if(typeof fn!=='function'||manualBusy||pending||locked||release||!canStop()||wasActive()||!allowed())throw Error('Bot durdurulmalı ve doğrulanmış oturum açık olmalı.');
  if(owner&&!locks?.request)throw Error('Güvenli tek sekme kilidi yok; işlemler korunuyor.');
  manualBusy=true;
  const assert=()=>{if(!allowed()||!sameRevision()||wasActive())throw Error('Oturum veya bağlantı değişti; işlemler korunuyor.');};
  try{
   if(!locks?.request){assert();return await fn(assert);}
   return await locks.request('pusula-paper-runtime:'+id,{ifAvailable:true},async lock=>{
    if(!lock)throw Error('Bu bot başka bir sekmede çalışıyor; işlemler korunuyor.');
    assert();
    return await fn(assert);
   });
  }finally{manualBusy=false;}
 }
 // A stopped card must not replace another tab's execution checkpoint.
 // The same Web Lock is held throughout an active run. This local write
 // does not require network access to the exchange or account service.
 async function saveRangeProfiles(fn){
  if(!checkpoint||!isCurrent())throw Error('Kayıt yapılamadı: profil değişti.');
  if(!owner||locked)return fn();
  if(!locks?.request)throw Error('Kayıt yapılamadı: güvenli sekme kilidi yok.');
  return locks.request('pusula-paper-runtime:'+id,{ifAvailable:true},lock=>{
   if(!lock)throw Error('Kayıt yapılamadı: GERAR başka bir sekmede çalışıyor.');
   if(!isCurrent())throw Error('Kayıt yapılamadı: profil değişti.');
   foreign=false;
   return fn();
  });
 }
 function form(){return owner?read(durable,formKey):read(storage,cfg);}
 function restoreForm(card){const val=form();if(!val)return;for(const el of card.querySelectorAll('input[id],select[id]')){if(!Object.hasOwn(val,el.id))continue;const v=val[el.id];if(el.type==='checkbox')el.checked=!!v;else if(globalThis.PusulaBotTime?.is(el))globalThis.PusulaBotTime.set(el,v);else if(el.tagName!=='SELECT'||[...el.options].some(o=>o.value===String(v)))el.value=String(v);}}
 function persistForm(card){try{if(!isCurrent())return;const raw=JSON.stringify(Object.fromEntries([...card.querySelectorAll('input[id],select[id]')].map(e=>[e.id,e.type==='checkbox'?e.checked:globalThis.PusulaBotTime?.is(e)?globalThis.PusulaBotTime.get(e):e.value])));if(owner)durable.setItem(formKey,raw);else storage.setItem(cfg,raw);}catch{}}
 function bindForm(card){restoreForm(card);card.addEventListener('change',()=>persistForm(card));card.addEventListener('input',()=>persistForm(card));}
 function attach({begin,pause,blocked=()=>{}}){
  if(attached||typeof window==='undefined')return;attached=true;
  // On suspension, abort work and checkpoint it as enabled, not stopped.
  // Explicit stop is still the only action which clears the enabled intent.
  const suspend=()=>{if(pending){epoch++;pending=false;}if(!locked)return;
   preserving=wasActive();try{pause?.();}finally{preserving=false;unlock();}if(wasActive())markWaiting('Tarama bekliyor; ekrana/bağlantıya dönünce kayıtlı oturum denetlenecek.',blocked,true);};
  const resume=()=>{if(!locked&&!pending&&wasActive()&&(owner?context().owner===owner:isCurrent()))start(begin,blocked,true);};
  window.addEventListener('pagehide',suspend);
  window.addEventListener('pageshow',resume);
  window.addEventListener('offline',suspend);
  window.addEventListener('online',resume);
  const onAccount=()=>{if(!isCurrent())suspend();resume();};
  const onVisibility=()=>{if(document.hidden&&identity.mobile)suspend();else if(!document.hidden)resume();};
  window.addEventListener('pusula-paper-account-ready',onAccount);
  document.addEventListener('visibilitychange',onVisibility);
  resume();
  return ()=>{suspend();attached=false;window.removeEventListener('pagehide',suspend);window.removeEventListener('pageshow',resume);window.removeEventListener('offline',suspend);window.removeEventListener('online',resume);window.removeEventListener('pusula-paper-account-ready',onAccount);document.removeEventListener('visibilitychange',onVisibility);};
 }
 return {save,load,wasActive,clear,off,unlock,start,attach,canStop,canArchive,withStoppedLock,isCurrent,form,bindForm,restoreForm,persistForm,dataStorage,
  ...(checkpoint?{saveRangeProfiles,checkpointIssue:()=>!isCurrent()?'profile':foreign?'changed':checkpoint.issue()}:{})};
}
return {create,ready};
});

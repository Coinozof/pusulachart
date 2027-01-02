/* Separate the signed-in workspace from the existing browser profile. */
'use strict';
window.PusulaAccountWorkspace = (() => {
  const chartKey='pusula_terminal_v5', layoutsKey='pusula.cloud-layouts.v1';
  const workspaceBytes=4*1024*1024;
  const mib=bytes=>(bytes/(1024*1024)).toLocaleString('tr-TR',{maximumFractionDigits:2});
  const prefix='pusula.chart-preset.v1.', cacheKey='pusula_account_workspace_v1';
  const sessionKey='pusula_account_session_v1', importNoticeKey='pusula_account_test_import_note_v1';
  const keys=new Set([
    chartKey, layoutsKey, 'pusula.chart-autosave.v1', 'pusulachart_custom_colors',
    'pusulachart-replay-v1','pusulachart_strat_prefs_v1','pusulachart_scan_col_tfs_v1',
    'pusulachart_radar_alarms_v3','pusulachart_scan_col_widths_v2'
  ]);
  const synced=key=>keys.has(key) || (key.length<=250 && key.startsWith(prefix));
  const native=()=>window.localStorage;
  const tab=()=>window.sessionStorage;
  const object=v=>v!==null && typeof v==='object' && !Array.isArray(v);
  const eq=(a,b)=>a===b || JSON.stringify(a)===JSON.stringify(b);
  const equalMaps=(a,b)=>Object.keys(a).length===Object.keys(b).length && Object.keys(a).every(key=>a[key]===b[key]);
  const clean=(data)=>{
    const result=Object.create(null);
    const withoutHooks=(key,value)=>['__proto__','constructor','prototype','hookUrl','webhookUrl'].includes(key) ? undefined : value;
    for (const [key,raw] of Object.entries(data||{})) {
      if (!synced(key) || typeof raw!=='string') continue;
      try {
        const value=JSON.parse(raw,withoutHooks);
        if (key===chartKey) {
          if (!object(value)) continue;
          delete value.profile;
          if (Array.isArray(value.alarms)) value.alarms=value.alarms.filter(rule=>!rule?.sharedGroup);
        } else if (key===layoutsKey) {
          if (!object(value)) continue;
          result[key]=JSON.stringify({layouts:(value.layouts||[]).map(item=>{
            const {worker,...snapshot}=item.snapshot||{};
            return {id:item.id,name:item.name,sym:item.sym,tf:item.tf,starred:item.starred,updatedAt:item.updatedAt,snapshot};
          }),activeLayoutId:value.activeLayoutId,autoSync:value.autoSync,shareLayout:false});
          continue;
        } else if ((!object(value) && !Array.isArray(value)) && !(value===null && key.startsWith(prefix))) continue;
        result[key]=JSON.stringify(value);
      } catch { /* Leave invalid local data untouched; never publish it. */ }
    }
    return result;
  };
  // The tab cache can exceed mobile Safari's quota even when the server accepts
  // the workspace. A reversible UTF-8 dictionary format avoids duplicating
  // textual JSON. Old raw JSON remains readable, and no other key is removed.
  const packedPrefix='PCW1:', maxDecodedBytes=16*1024*1024, dictionaryLimit=32768;
  function packTab(raw) {
    const bytes=new TextEncoder().encode(raw),dict=new Map(),chunks=[];
    if(!bytes.length)return packedPrefix;
    let next=256,code=bytes[0],buffer=[];
    const emit=n=>{buffer.push(n);if(buffer.length===4096){chunks.push(String.fromCharCode(...buffer));buffer=[];}};
    for(let i=1;i<bytes.length;i++){
      const byte=bytes[i],key=code*256+byte,found=dict.get(key);
      if(found!==undefined){code=found;continue;}
      emit(code);if(next<dictionaryLimit)dict.set(key,next++);code=byte;
    }
    emit(code);if(buffer.length)chunks.push(String.fromCharCode(...buffer));
    return packedPrefix+chunks.join('');
  }
  function unpackTab(raw) {
    if(typeof raw!=='string'||!raw.startsWith(packedPrefix))return raw;
    const compressed=raw.slice(packedPrefix.length);if(!compressed)return '';
    const prefix=new Uint16Array(dictionaryLimit),tail=new Uint8Array(dictionaryLimit),stack=new Uint8Array(dictionaryLimit);
    let next=256,last=compressed.charCodeAt(0),size=0;const output=new Uint8Array(maxDecodedBytes);
    if(last>=256)throw Error('Geçersiz sekme kaydı.');
    output[size++]=last;
    for(let i=1;i<compressed.length;i++){
      const code=compressed.charCodeAt(i);if(code>next||code>=dictionaryLimit)throw Error('Geçersiz sekme kaydı.');
      let n=code===next?last:code,len=0;
      while(n>=256){if(n>=next||len>=stack.length)throw Error('Geçersiz sekme kaydı.');stack[len++]=tail[n];n=prefix[n];}
      const first=n;stack[len++]=first;
      if(size+len+(code===next?1:0)>maxDecodedBytes)throw Error('Sekme kaydı çok büyük.');
      for(let k=len-1;k>=0;k--)output[size++]=stack[k];
      if(code===next)output[size++]=first;
      if(next<dictionaryLimit){prefix[next]=last;tail[next]=first;next++;}
      last=code;
    }
    return new TextDecoder('utf-8',{fatal:true}).decode(output.subarray(0,size));
  }
  // Existing JSON stays unchanged until an actual quota error. Compress only
  // the value being committed. setItem is atomic: the old value survives both
  // failed writes. Never clear another chart, account, report or paper record.
  const canPackLocal=key=>key===chartKey || key==='pusulachart_guest_layouts_v1' ||
    key.startsWith('pusula_layouts_v1_') || key.startsWith('pusula.account.pending-settings.v1.');
  function readLocal(key) {
    const raw=native().getItem(key);
    return canPackLocal(key)?unpackTab(raw):raw;
  }
  function writeLocal(key,raw) {
    const store=native();
    if(!canPackLocal(key))return store.setItem(key,raw);
    let value=String(raw);
    try {store.setItem(key,value);}
    catch(error) {
      if(error?.name!=='QuotaExceededError')throw error;
      const packed=packTab(value);
      if(packed.length>=value.length||unpackTab(packed)!==value)throw error;
      store.setItem(key,packed);
      value=packed;
    }
    if(store.getItem(key)!==value)throw Error('Kayıt doğrulanamadı.');
  }

  let boot=null;
  try {
    const saved=JSON.parse(unpackTab(tab().getItem(cacheKey)));
    const session=JSON.parse(tab().getItem(sessionKey));
    if (saved && session && saved.handle===session.handle && /^[a-f0-9]{64}$/.test(session.token) &&
        /^[a-f0-9]{32}$/.test(saved.id) && Number.isSafeInteger(saved.revision) && saved.revision>0 && object(saved.data)) boot=saved;
    else tab().removeItem(cacheKey);
  } catch {}
  const data=boot ? clean(boot.data) : null;
  let base=boot ? (object(boot.base) ? clean(boot.base) : {...data}) : null;
  let revision=boot?.revision||0, at=boot?.at||null;
  let identity=null, legacy=null, timer=0, checker=0, busy=false, switching=false;
  let importingTest=false, queuedTestImport=null;
  let pending=null, history=null, status='', importNotice='', idle=()=>false, live=null, lastEdit=Date.now();
  // Reporting follows the last confirmed cloud revision on both devices, even
  // while another workspace field waits for conflict resolution or a safe reload.
  let journalRevision=null, journalReport=null, testRows=null, journalError='',journalOnly=false;
  let syncFailure='', retryAfter=0, journalRecoveryMode=null;
  let pilotResult=null,pilotComparison=null,pilotBusy=false,pilotError='',pilotLastFetch=0;
  const simSource=row=>row?.source==='ai_sim' || row?.source==='ai_sim_mobile';
  function acceptJournal(snapshot,rev,notify=true) {
    if (journalRevision!==null&&rev<=journalRevision) return;
    const chart=JSON.parse(snapshot?.[chartKey]||'{}',(key,value)=>
      ['__proto__','constructor','prototype'].includes(key)?undefined:value);
    const rows=Array.isArray(chart.journal)?chart.journal.filter(object):[];
    let timezone='Europe/Istanbul';
    if (typeof chart.set?.tz==='string') {
      try { new Intl.DateTimeFormat('tr-TR',{timeZone:chart.set.tz}); timezone=chart.set.tz; } catch {}
    }
    journalReport={rows,timezone};
    testRows=rows.filter(simSource);
    journalRevision=rev;
    if (notify) window.dispatchEvent(new Event('pusula-cloud-test-journal'));
  }
  if (boot) try {
    const savedNotice=JSON.parse(tab().getItem(importNoticeKey));
    if (savedNotice?.id===boot.id && typeof savedNotice.message==='string') importNotice=savedNotice.message;
  } catch {}
  for (const event of ['pointerdown','wheel','keydown','touchstart']) {
    window.addEventListener(event,()=>{ lastEdit=Date.now(); },{capture:true,passive:true});
  }
  const fixedEndpoint=['localhost','127.0.0.1'].includes(location.hostname)
    ? '/v1/account/workspace' : 'https://pusula-hesap.coinozof.workers.dev/v1/account/workspace';
  const followKey=id=>'pusula.account.cloud-follow.v1.'+id;
  function following(account=identity||boot){try{return Boolean(account&&native().getItem(followKey(account.id))==='1');}catch{return false;}}
  function setFollowing(){if(!identity)throw Error('Önce bulut hesabına giriş yapın.');native().setItem(followKey(identity.id),'1');}
  function keepConflictCopy(current,reference=base,next=data,rev=revision){
    // Only local pending changes, never overwrite an earlier recovery or the cloud.
    const changes=draftChanges(reference,next);
    if(!Object.keys(changes).length)return;
    const key='pusula.account.cloud-recovery.v1.'+current.id+'.'+rev;
    const record=JSON.stringify({id:current.id,handle:current.handle,revision:rev,changes});
    if(native().getItem(key)===record)return;
    const unique=native().getItem(key)?key+'.'+(crypto.randomUUID?.()||Date.now()+'-'+Math.random()):key;
    native().setItem(unique,record);
  }
  const active=()=>Boolean(boot);
  const dirty=()=>active() && !equalMaps(data,base);
  // The device runtime is scoped to the verified login even before a cloud workspace exists.
  const paperOwner=()=>identity&&!switching?identity.id:null;
  function liveSaveText(){
    if(!active())return 'Açık · bu cihaza kaydedilir';
    if(!paperOwner())return 'Profil doğrulanıyor…';
    if(pending==='conflict')return following()?'Açık · güvenli eşitleme bekliyor; kayıtlar korunuyor':'Açık · değişiklikler bu cihazda korunuyor; bulut çatışması var';
    if(navigator.onLine===false)return 'Açık · cihazda kaydedildi, bağlantı bekleniyor';
    if(pending==='changes')return 'Açık · cihazda kaydedildi, bulutta yeni değişiklik var';
    if(syncFailure)return 'Açık · cihazda kaydedildi, bulut eşitlemesi bekliyor';
    if(dirty())return 'Açık · cihazda kaydedildi, buluta eşitleniyor';
    return 'Açık · bulut profili güncel';
  }
  function renderLiveSave(){for(const node of document.querySelectorAll('[data-profile-live-save]'))node.textContent=liveSaveText();}

  const draftKey=id=>'pusula.account.pending-settings.v1.'+id;
  const excludedDraftFields=new Set(['journal','alarmHistory','sigLogs','avwap3xgRun']);
  const entry=(before,after)=>({before,after});
  function draftChanges(before,next) {
    const changes=Object.create(null);
    for(const key of new Set([...Object.keys(before||{}),...Object.keys(next||{})])) {
      if(!synced(key) || before?.[key]===next?.[key]) continue;
      if(key===chartKey && before?.[key] && next?.[key]) {
        const old=JSON.parse(before[key]), now=JSON.parse(next[key]), fields=Object.create(null);
        for(const f of new Set([...Object.keys(old),...Object.keys(now)])) {
          if(!excludedDraftFields.has(f) && !eq(old[f],now[f])) fields[f]=entry(old[f],now[f]);
        }
        // Keep only independent paper execution changes in the private pending draft.
        // Never cache an entire stale journal or a pure unrealized mark as a replacement.
        const priorRows=new Map(journalOf(old).filter(isTestRow).map(row=>[row.id,row]));
        const paperRows=[];
        for(const row of journalOf(now).filter(isTestRow)){
          const before=priorRows.get(row.id);
          if(!before || (before.status==='open' && !eq(withoutLiveMark(before),withoutLiveMark(row))))paperRows.push(entry(before,row));
        }
        if(Object.keys(fields).length||paperRows.length) changes[key]={fields,...(paperRows.length?{paperRows}:{})};
      } else changes[key]=entry(before?.[key],next?.[key]);
    }
    return changes;
  }
  function readDraft(account) {
    try {
      const raw=JSON.parse(readLocal(draftKey(account.id)));
      if(raw?.id===account.id && raw.handle===account.handle && Number.isSafeInteger(raw.revision) && raw.revision>0 && object(raw.changes)) return raw;
    }catch{}
    return null;
  }
  function writeDraft(next=data,reference=base,rev=revision) {
    if(!active() || switching || !boot?.id) return;
    const owner=identity||boot;
    const changes=draftChanges(reference,next);
    if(Object.keys(changes).length) writeLocal(draftKey(owner.id),JSON.stringify({id:owner.id,handle:owner.handle,revision:rev,changes}));
    else native().removeItem(draftKey(owner.id));
  }
  // Restore only after the matching account has authenticated. Rebase the
  // changed fields onto the latest workspace, leaving unrelated records alone.
  function restoreDraft(remote,record) {
    const before={...remote},ours={...remote};
    const put=(target,key,value)=>{if(value===undefined)delete target[key];else target[key]=value;};
    for(const [key,change] of Object.entries(record?.changes||{})) {
      if(!synced(key)||!object(change))continue;
      if(key===chartKey && object(change.fields)) {
        const original=JSON.parse(remote[key]||'{}'),local={...original},prior={...original};
        for(const [field,values] of Object.entries(change.fields)) {
          if(excludedDraftFields.has(field)||['__proto__','constructor','prototype'].includes(field)||!object(values))continue;
          put(prior,field,values.before);put(local,field,values.after);
        }
        if(Array.isArray(change.paperRows)){
          const rows=journalOf(original).slice(),positions=new Map(rows.map((row,index)=>[row?.id,index]));
          for(const edit of change.paperRows){
            const row=edit?.after,old=edit?.before;
            if(!isTestRow(row)||(old&&(!isTestRow(old)||old.id!==row.id||old.status!=='open')))continue;
            const index=positions.get(row.id),current=rows[index];
            if(index===undefined){
              // An existing position deleted remotely must not reappear.
              if(!old){positions.set(row.id,rows.length);rows.push(row);}
            }else if(current?.status==='open'&&(
                (old&&eq(current,old))||
                (!old&&isSameTestClosure(old,row,current))||
                closureOverLiveMark(old,row,current)||
                (old&&row.status==='open'&&eq(withoutLiveMark(old),withoutLiveMark(current)))))rows[index]=row;
            // A concurrent closure or conflicting execution always wins over the stale local draft.
          }
          local.journal=rows;
        }
        before[key]=JSON.stringify(prior);ours[key]=JSON.stringify(local);
      } else {put(before,key,change.before);put(ours,key,change.after);}
    }
    const cleanBefore=clean(before),cleanOurs=clean(ours),merged=mergeMaps(cleanBefore,cleanOurs,remote);
    return {before:cleanBefore,ours:cleanOurs,merged};
  }
  // Browser-only connections must not take over an account workspace, or vice versa.
  const separate=key=>boot && (key.startsWith('pusula.push.') || key==='pusula.workspace-sync.v1')
    ? 'pusula.device.'+boot.id+'.'+key : key;
  const storage={
    getItem(key) { return active() && synced(key) ? (data[key]??null) : readLocal(separate(key)); },
    setItem(key,value) {
      if (!active() || !synced(key)) return writeLocal(separate(key),value);
      if (switching || (identity && (identity.id!==boot.id || identity.handle!==boot.handle)))
        throw Object.assign(Error('Profil geçişi sürüyor.'),{workspaceIdentity:true});
      const safe=clean({[key]:String(value)})[key];
      if (safe===undefined)throw Object.assign(Error('Geçersiz kayıt.'),{workspaceInvalid:true});
      if (data[key]===safe) return;
      // A successful settings save must already survive a closed browser.
      const candidate={...data,[key]:safe};
      const important=Object.keys(draftChanges(data,candidate)).length>0;
      if(important)writeDraft(candidate);
      data[key]=safe;
      // Durable account draft is already on this device before returning. A best-effort
      // tab snapshot also covers reloads where the network cannot finish its request.
      if(important){try{saveTab();}catch{}}
      queue(important?250:2000);
      if(important)try{renderLiveSave();}catch{console.warn('Profil kayıt durumu gösterilemedi.');}
    },
    removeItem(key) {
      if (!active() || !synced(key)) return native().removeItem(separate(key));
      if (!switching && Object.hasOwn(data,key)) {
        const candidate={...data};delete candidate[key];
        writeDraft(candidate);delete data[key];try{saveTab();}catch{}renderLiveSave();queue(250);
      }
    },
    key(i) { return active()?Object.keys(data)[i]??null:native().key(i); },
    get length() { return active()?Object.keys(data).length:native().length; }
  };
  function saveTab(next={data,revision,at,...(dirty()?{base}:{})}) {
    const raw=JSON.stringify({id:identity?.id||boot.id,handle:identity?.handle||boot.handle,...next});
    try {
      // Once packed, keep the smaller representation on subsequent checkpoint writes.
      const prior=tab().getItem(cacheKey);
      tab().setItem(cacheKey,prior?.startsWith(packedPrefix)?packTab(raw):raw);
    } catch (error) {
      if(error?.name!=='QuotaExceededError')throw error;
      try{
        const packed=packTab(raw);
        if(packed.length>=raw.length||unpackTab(packed)!==raw)throw error;
        tab().setItem(cacheKey,packed);
      }catch{
        throw Object.assign(Error('Bu tarayıcıda sekme depolama alanı yetersiz. Yerel veriler silinmedi.'),{workspaceMessage:true,workspaceQuota:true});
      }
    }
  }
  function verifySeedFits(seed) {
    const previous=tab().getItem(cacheKey);
    // A rev-0 entry cannot activate the account workspace on page load.
    // Test the actual browser quota before creating a new cloud revision.
    saveTab({data:seed,revision:0,at:9999999999999});
    if (previous===null) tab().removeItem(cacheKey);
    else tab().setItem(cacheKey,previous);
  }
  let queuedAt=0;
  function queue(delay) {
    if (!active() || switching) return;
    const due=Date.now()+delay;
    if(timer&&queuedAt<=due)return;
    if(timer)clearTimeout(timer);
    queuedAt=due;
    timer=setTimeout(()=>{
      timer=0;queuedAt=0;
      try { saveTab(); } catch { status='Bu sekmede yeterli depolama alanı yok. Eşitlemeden kapatmayın.'; render(); }
      if (!document.hidden || hasPendingBotJournal()) sync();
    },delay);
  }
  function persistOnSuspend(){
    if(!active()||switching)return;
    if(timer){clearTimeout(timer);timer=0;queuedAt=0;}
    try{saveTab();}catch{}
    // Browsers may suspend the network immediately; the local per-account draft
    // remains the recovery source. A submitted request still uses revision checks.
    if(identity&&dirty()&&!busy&&navigator.onLine!==false)void sync();
  }
  function deviceSeed() {
    const values=Object.create(null), local=native();
    for (let i=0;i<local.length;i++) {
      const key=local.key(i);
      if (key && synced(key)) values[key]=readLocal(key);
    }
    const candidate=legacy || readLocal('pusula_layouts_v1_'+identity.id) ||
      readLocal('pusulachart_guest_layouts_v1');
    if (candidate) values[layoutsKey]=candidate;
    return clean(values);
  }
  const journalOf=chart=>Array.isArray(chart.journal)?chart.journal:[];
  const scopedTestRows=snapshot=>{try{return journalOf(JSON.parse(snapshot?.[chartKey]||'{}')).filter(isTestRow);}catch{return [];}};
  const hasPendingBotJournal=()=>active()&&!eq(scopedTestRows(base),scopedTestRows(data));
  const isTestRow=row=>object(row) && simSource(row) && typeof row.id==='string' &&
    row.id && typeof row.sym==='string' && row.sym && ['open','closed'].includes(row.status);
  // An open row can already exist in the cloud after a partial save without
  // being in this tab's workspace base. Accept its terminal state only for the
  // same position and sizing; never replace a remote closure or resurrect a deletion.
  const isSameTestClosure=(original,row,remote)=>isTestRow(remote) && remote.status==='open' &&
    (!original || original.status==='open') && row.status==='closed' &&
    Number.isFinite(row.entryAt) && row.entryAt>0 && Number.isFinite(row.t) &&
    row.t>=row.entryAt && Number.isFinite(row.pnl) &&
    (row.researchPaper===true&&remote.researchPaper===true?['source','mobileOwner','sym','side','entryAt','tf','botTag','entry','initialQty','value']:['source','mobileOwner','sym','side','entryAt','tf','botTag','entry','qty','value','realizedPartialPnl']).every(key=>eq(row[key],remote[key]));
  // A price refresh of a still-open position must not win against its closing fill.
  // Other changes to the open row (e.g. a partial fill or a stop edit) still require a merge.
  const withoutLiveMark=row=>Object.fromEntries(Object.entries(row).filter(([key])=>key!=='mark' && key!=='pnl'));
  function closureOverLiveMark(original,closing,open) {
    return isTestRow(original) && isTestRow(closing) && isSameTestClosure(original,closing,open) &&
      eq(withoutLiveMark(original),withoutLiveMark(open));
  }
  // Start with the server's snapshot. Only independently attributable Test Et rows
  // may be added or advanced; an unresolved edit in any other field stays put.
  function testOnlyPatch(remote,importLocal,researchOnly=false) {
    const chart=JSON.parse(remote[chartKey]||'{}');
    const rows=journalOf(chart).slice();
    const positions=new Map(rows.map((row,index)=>[row?.id,index]));
    const before=new Map(journalOf(JSON.parse(base?.[chartKey]||'{}')).filter(isTestRow).map(row=>[row.id,row]));
    let count=0;
    const add=row=>{
      if (positions.has(row.id)) return;
      positions.set(row.id,rows.length);
      rows.push(row);
      count++;
    };
    for (const row of journalOf(JSON.parse(data?.[chartKey]||'{}')).filter(isTestRow)) {
      if(researchOnly&&!window.PusulaBotJournalDisplay?.ownedMobile(row,native().getItem('pusula.research-paper.device.v1'),native().getItem('pusula.avwap3xg.mobile-owner.v1')))continue;
      const original=before.get(row.id);
      const index=positions.get(row.id);
      if (index===undefined && !original) add(row);
      else if (!importLocal && index!==undefined &&
          ((original && eq(rows[index],original) && !eq(row,original)) || (!original && isSameTestClosure(original,row,rows[index])) ||
            closureOverLiveMark(original,row,rows[index]))) {
        rows[index]=row;
        count++;
      }
    }
    if (importLocal) {
      const raw=clean({[chartKey]:readLocal(chartKey)})[chartKey];
      if (raw) for (const row of journalOf(JSON.parse(raw)).filter(isTestRow)) {
        const index=positions.get(row.id);
        if(index===undefined)add(row);
        else if(isSameTestClosure(null,row,rows[index])){rows[index]=row;count++;}
      }
    }
    return count?{count,data:{...remote,[chartKey]:JSON.stringify({...chart,journal:rows})}}:null;
  }
  async function request(action,values={}) {
    const current=identity;
    const body=JSON.stringify({action,handle:current.handle,...values});
    const bytes=new TextEncoder().encode(body).byteLength;
    if (bytes>workspaceBytes) throw Object.assign(
      Error('Çalışma alanı '+mib(bytes)+' MiB; aktarım sınırı '+mib(workspaceBytes)+' MiB. Yerel veriler silinmedi.'),
      {workspaceMessage:true});
    if (action==='workspaceSave' && values.revision===0 && !active()) verifySeedFits(values.data);
    let response,timeoutTimer,controller;
    const timeout=action==='workspaceSave'?45000:30000;
    try {
      let signal;
      if(typeof AbortSignal!=='undefined'&&typeof AbortSignal.timeout==='function')signal=AbortSignal.timeout(timeout);
      else if(typeof AbortController!=='undefined'){controller=new AbortController();timeoutTimer=setTimeout(()=>controller.abort(),timeout);signal=controller.signal}
      response=await fetch(fixedEndpoint,{
        method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+current.token},
        credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal,body
      });
      if(response.ok){const result=await response.json();if(identity!==current)throw Error('Oturum değişti.');return result;}
    }catch(error){
      if(identity!==current)throw error;
      const timed=['AbortError','TimeoutError'].includes(error?.name);
      const stage=action==='workspaceSave'?'Buluta yazma':action==='workspaceJournalGet'?'Bot kayıtlarını okuma':'Buluttan okuma';
      throw Object.assign(Error(stage+(timed?' zaman aşımına uğradı.':' bağlantısı kesildi.')+' Yerel kayıtlar korunuyor.'),{workspaceMessage:true,networkFailure:true});
    }finally{if(timeoutTimer)clearTimeout(timeoutTimer)}
    if (identity!==current) throw Error();
    if (response.status===401) {
      const body=await response.json().catch(()=>null);
      if (identity===current && body?.error==='expired') {
        current.expired(); throw Error('Oturum sona erdi.');
      }
      throw Error('Oturum doğrulanamadı.');
    }
    if (!response.ok) {
      const error=({404:'Bu sürüm henüz yayımlanmamış veya artık bulunamıyor.',409:'Başka bir cihaz yeni sürüm kaydetti. Tekrar eşitleyin.',
        413:'Çalışma alanı sunucu sınırını aşıyor. Veriler silinmedi.',400:'Çalışma alanı sunucu tarafından kabul edilmedi.'})[response.status];
      if (action.startsWith('workspacePilot')) {
        const body=await response.json().catch(()=>({}));
        const pilotError={pilot_unavailable:'Bu hesap bulut denemesine dahil değil.',
          pilot_no_rows:'Eşitlenen çalışma alanında uygun açık AVWAP-3XG vadeli test işlemi bulunamadı.',
          pilot_window:'Önceki denemenin 48 saatlik süresi henüz dolmadı.'}[body.error];
        if (pilotError) throw Object.assign(Error(pilotError),{status:response.status});
      }
      throw Object.assign(Error(error||'Çalışma alanı sunucusuna ulaşılamadı.'),{status:response.status});
    }
    return response.json();
  }
  async function readCloudJournal(current){
    const answer=await request('workspaceJournalGet',journalRevision===null?{}:{revision:journalRevision});
    if(identity!==current||!Number.isSafeInteger(answer.revision)||answer.revision<0)return false;
    if(Array.isArray(answer.journal))acceptJournal({[chartKey]:JSON.stringify({journal:answer.journal,set:{tz:answer.timezone}})},answer.revision);
    return Boolean(journalReport);
  }
  function enter(next,rev,time,reference) {
    switching=true;
    try {
      saveTab({data:next,revision:rev,at:time,...(reference?{base:reference}:{})});
      const url=new URL(location.href);
      url.searchParams.delete('hesap');
      location.replace(url.href);
    } catch (error) {
      switching=false;
      throw error;
    }
  }
  // Collections with stable IDs can merge concurrent edits to different records.
  // Reordering the same records differently, or deleting while editing one record, remains a conflict.
  const collections=new Set(['favLists','alarms','alarmHistory','alarmTemplates','journal','pine','layouts','radar']);
  function mergeList(original,ours,theirs,path,preferCloud=false) {
    if(path==='alarmHistory'){
      const key=r=>r?.eventId||JSON.stringify([r?.id,r?.t,r?.sym,r?.title||r?.name,r?.price,r?.msg||r?.message]);
      const base=new Set(original.map(key)), L=new Map(ours.map(r=>[key(r),r])), R=new Map(theirs.map(r=>[key(r),r]));
      const value=[];
      for(const id of new Set([...L.keys(),...R.keys()])){
        const l=L.get(id),r=R.get(id);
        if(base.has(id)&&(!l||!r))continue;
        const row=l&&r?{...(l.t<=r.t?r:l),...(l.t<=r.t?l:r),...(l.notice||r.notice?{notice:l.notice||r.notice}:{}),...(l.received||r.received?{received:true}:{})}:l||r;
        if(row)value.push(row);
      }
      return {value:value.sort((a,b)=>(b.t||0)-(a.t||0)).slice(0,80)};
    }
    const byId=items=>{
      const map=new Map();
      for (const row of items) {
        if (!object(row) || typeof row.id!=='string' || !row.id || map.has(row.id)) return null;
        map.set(row.id,row);
      }
      return map;
    };
    const [before,local,remote]=[original,ours,theirs].map(byId);
    if (!before || !local || !remote) return preferCloud?{value:theirs}:{conflict:true};
    const common=[...before.keys()].filter(k=>local.has(k) && remote.has(k));
    const keep=new Set(common);
    const l=[...local.keys()].filter(k=>keep.has(k)),r=[...remote.keys()].filter(k=>keep.has(k));
    const localOrder=!eq(common,l),remoteOrder=!eq(common,r);
    if (localOrder && remoteOrder && !eq(l,r)&&!preferCloud) return {conflict:true};
    const localFirst=localOrder&&(!remoteOrder||eq(l,r));
    const first=localFirst?local:remote,second=localFirst?remote:local;
    const value=[];
    for (const id of new Set([...first.keys(),...second.keys()])) {
      const b=before.get(id),l=local.get(id),r=remote.get(id);
      const runtimeKeys=new Set(['status','fireCount','lastTriggeredAt','lastBarFired']);
      const sameRule=(x,y)=>x&&y&&eq(Object.fromEntries(Object.entries(x).filter(([k])=>!runtimeKeys.has(k))),Object.fromEntries(Object.entries(y).filter(([k])=>!runtimeKeys.has(k))));
      const bothFired=path==='alarms'&&sameRule(b,l)&&sameRule(b,r)&&b.status==='active'&&[l.status,r.status].every(s=>s==='active'||s==='done')&&Number(l.fireCount||0)>Number(b.fireCount||0)&&Number(r.fireCount||0)>Number(b.fireCount||0);
      const item=bothFired ? {value:{...l,status:l.status==='done'||r.status==='done'?'done':'active',fireCount:Math.max(l.fireCount||0,r.fireCount||0),lastTriggeredAt:Math.max(l.lastTriggeredAt||0,r.lastTriggeredAt||0),lastBarFired:Math.max(l.lastBarFired||0,r.lastBarFired||0)}} : path==='journal' && closureOverLiveMark(b,l,r) ? {value:l}
        : path==='journal' && closureOverLiveMark(b,r,l) ? {value:r} : path==='journal'&&preferCloud&&!eq(l,r)&&!eq(l,b)&&!eq(r,b)?{value:r}:merge(b,l,r,'',preferCloud);
      if (item.conflict) return item;
      if (item.value!==undefined) value.push(item.value);
    }
    return {value};
  }
  function merge(original,ours,theirs,path='',preferCloud=false) {
    if (eq(ours,theirs) || eq(ours,original)) return {value:theirs};
    if (eq(theirs,original)) return {value:ours};
    if (collections.has(path) && [original,ours,theirs].every(Array.isArray)) return mergeList(original,ours,theirs,path,preferCloud);
    if (!object(original) || !object(ours) || !object(theirs)) return preferCloud?{value:theirs}:{conflict:true};
    const value=Object.create(null);
    for (const key of new Set([...Object.keys(original),...Object.keys(ours),...Object.keys(theirs)])) {
      const next=merge(original[key],ours[key],theirs[key],key,preferCloud);
      if (next.conflict) return next;
      if (next.value!==undefined) value[key]=next.value;
    }
    return {value};
  }
  function mergeMaps(reference,localData,remote,preferCloud=false) {
    const result=Object.create(null);
    for (const key of new Set([...Object.keys(reference),...Object.keys(localData),...Object.keys(remote)])) {
      const before=reference[key], local=localData[key], next=remote[key];
      if (local===next || local===before) { if (next!==undefined) result[key]=next; }
      else if (next===before) { if(local!==undefined) result[key]=local; }
      else if (([chartKey,layoutsKey,'pusulachart_radar_alarms_v3'].includes(key)||preferCloud) && before && local && next) {
        const merged=merge(JSON.parse(before),JSON.parse(local),JSON.parse(next),key==='pusulachart_radar_alarms_v3'?'radar':'',preferCloud);
        if (merged.conflict) return null;
        result[key]=JSON.stringify(merged.value);
      } else if(preferCloud){if(next!==undefined)result[key]=next;}else return null;
    }
    return result;
  }
  function combine(remote){return mergeMaps(base,data,remote);}
  async function publishPendingTestRows(remote,head,current) {
    const patch=testOnlyPatch(remote,false,phone());
    if (!patch) return;
    const saved=await request('workspaceSave',{revision:head.revision,data:patch.data});
    if (identity===current){journalError='';acceptJournal(patch.data,saved.revision);}
  }
  function runQueuedTestImport() {
    const owner=queuedTestImport; queuedTestImport=null;
    if (owner && owner===identity && !switching) void sync('import-test');
  }
  async function removeJournalRows(selected) {
    if (!identity || !active() || switching) throw Error('Bulut çalışma alanı hazır değil.');
    if (busy) throw Error('Eşitleme sürüyor. Biraz sonra tekrar deneyin.');
    const current=identity;
    busy=true;render();
    try {
      // Only remove rows that exactly match the confirmed screen, on the latest workspace revision.
      const remaining=new Map();
      for (const row of selected || []) {
        if (!object(row)) throw Error('Onaylanan kayıtlar geçersiz.');
        const key=JSON.stringify(row);
        remaining.set(key,(remaining.get(key)||0)+1);
      }
      if (!remaining.size) return 0;
      const head=await request('workspaceGet');
      const next=clean(head.data);
      const chart=JSON.parse(next[chartKey]||'{}');
      let count=0;
      chart.journal=(Array.isArray(chart.journal)?chart.journal:[]).filter(row=>{
        const key=JSON.stringify(row), left=remaining.get(key)||0;
        if (!left) return true;
        if (left===1) remaining.delete(key);
        else remaining.set(key,left-1);
        ++count;
        return false;
      });
      if (remaining.size) throw Error('Kayıtlar başka bir cihazda değişti. Paneli yenileyip yeniden onaylayın.');
      next[chartKey]=JSON.stringify(chart);
      const saved=await request('workspaceSave',{revision:head.revision,data:next});
      if (identity!==current) throw Error('Oturum değişti. Silme sonucunu tekrar eşitleyerek kontrol edin.');
      journalError='';acceptJournal(next,saved.revision);
      return count;
    } finally {
      busy=false;render();runQueuedTestImport();
      if (identity===current) setTimeout(()=>sync(),0);
    }
  }

  async function sync(mode='auto',version) {
    if (!identity || switching || (mode==='auto'&&Date.now()<retryAfter&&!journalOnly)) return;
    if (busy) {
      // A confirmed import must not disappear if an automatic read is in flight.
      // Do not enqueue another import during the import itself, or after sign-out.
      if (mode==='import-test' && !importingTest && !phone()) {
        queuedTestImport=identity;importNotice='Test Et aktarımı mevcut eşitlemeden sonra başlayacak…';render();
      }
      return;
    }
    busy=true;importingTest=mode==='import-test';
    if (importingTest) importNotice='Test Et kayıtları denetleniyor…';
    if (mode!=='auto' && mode!=='import-test' && mode!=='history') status='İşlem sürüyor…';
    // Automatic polling owns the same workspace lock as manual actions.
    // Reflect it before awaiting the network, not only on completion.
    render();
    const current=identity;
    try {
      if(mode==='auto'&&journalOnly){
        // A transient full-workspace failure is not a permanent journal-only
        // choice. Keep the independently readable journal, then retry the
        // same authenticated open/follow request after the backoff.
        await readCloudJournal(current).catch(()=>false);
        if(Date.now()<retryAfter||(!journalRecoveryMode&&!following(current)))return;
        mode=following(current)?'follow':journalRecoveryMode;
      }
      if (mode==='history') {
        const log=document.getElementById('accountWorkspaceHistoryError');
        if (log) log.textContent='';
        history=(await request('workspaceHistory')).versions;
        render();
        return;
      }
      const head=await request('workspaceGet',active()?{revision}:{});
      if (identity!==current) return;
      syncFailure='';retryAfter=0;
      revision=active()?revision:head.revision;
      if (mode==='import-test' && !active()) {
        if(phone())return;
        if(!head.revision){importNotice='Bulutta mevcut çalışma alanı yok; kayıtlar korunuyor.';return;}
        const remote=clean(head.data),patch=testOnlyPatch(remote,true);
        const saved=patch?await request('workspaceSave',{revision:head.revision,data:patch.data}):head;
        if(identity!==current)return;
        acceptJournal(patch?.data||remote,saved.revision);
        journalOnly=true;journalRecoveryMode=null;
        importNotice=patch?patch.count+' Test Et kaydı buluta aktarıldı. Yerel kayıtlar korundu.':'Eklenecek yeni yerel Test Et kaydı bulunamadı.';
        status='Bulut işlem günlüğü doğrulandı. Grafik çalışma alanı ayrı; yerel kayıtlar korundu.';
        return;
      }
      if (!active()) {
        if (head.revision) {
          const confirmed=clean(head.data);acceptJournal(confirmed,head.revision);
          if(mode==='auto'&&journalOnly)return;
          if (mode==='seed') status='Bulutta bir çalışma alanı var. İlk kopya önceki sürümün üzerine yazılmaz.';
          else if (mode==='open'||mode==='follow') {
            const remote=confirmed,draft=readDraft(current);
            if(!draft) enter(remote,head.revision,head.at);
            else {
              const restored=restoreDraft(remote,draft);
              if(restored.merged) enter(restored.merged,head.revision,head.at,remote);
              else enter(restored.ours,draft.revision,head.at,restored.before);
            }
          }
          else status='Bulut çalışma alanınız hazır. Bu cihazda açabilirsiniz.';
        } else if (mode==='seed'||mode==='follow') {
          const seed=deviceSeed();
          const saved=await request('workspaceSave',{revision:0,data:seed});
          enter(seed,saved.revision,saved.at);
        } else status='Önce ana bilgisayarınızdan çalışma alanını buluta kopyalayın.';
        return;
      }
      const remote=head.revision===revision ? base : clean(head.data);
      acceptJournal(remote,head.revision);
      const changed=head.revision!==revision;
      if(changed)try{live?.onRemote?.(remote);}catch(_){};
      if (mode==='import-test') {
        if (phone()) return;
        const patch=testOnlyPatch(remote,true);
        if (patch) await request('workspaceSave',{revision:head.revision,data:patch.data});
        if (identity!==current) return;
        importNotice=patch?patch.count+' Test Et kaydı buluta eklendi. Önceki kayıtlar korundu.'
          :'Eklenecek yeni yerel Test Et kaydı bulunamadı.';
        try { tab().setItem(importNoticeKey,JSON.stringify({id:current.id,message:importNotice})); } catch {}
        if (patch) setTimeout(()=>sync(),0);
        return;
      }
      let merged=changed?combine(remote):{...data};
      if(changed&&!merged&&following(current)&&['auto','apply','follow'].includes(mode)){
        keepConflictCopy(current);merged=mergeMaps(base,data,remote,true);
      }
      if (mode==='restore') {
        await request('workspaceRestore',{revision:head.revision,version});
        const answer=await request('workspaceGet');
        enter(clean(answer.data),answer.revision,answer.at);
        return;
      }
      const canHotApply=Boolean(changed && merged && live && live.plan(merged,data));
      if (changed && mode!=='apply' && mode!=='follow' && mode!=='use-cloud' && mode!=='use-device' &&
          !(mode==='auto' && merged && !document.hidden && (canHotApply || Date.now()-lastEdit>=15000 && idle()))) {
        pending=merged?'changes':'conflict';
        status=merged?'Diğer cihazda yeni değişiklikler var. Grafiği yenileyerek uygulayın.'
          :'Aynı kayıt iki cihazda değişti. Bir sürüm seçene kadar ikisi de korunuyor.';
        if (mode==='auto' && (!document.hidden || hasPendingBotJournal())) await publishPendingTestRows(remote,head,current);
        return;
      }
      if (mode==='use-cloud' && changed) {
        // Choosing the cloud profile must not discard pending paper execution.
        const patch=testOnlyPatch(remote,false,phone());
        const confirmed=patch?await request('workspaceSave',{revision:head.revision,data:patch.data}):head;
        if(identity!==current)return;
        if(dirty())keepConflictCopy(current);
        native().removeItem(draftKey(current.id));enter(patch?.data||remote,confirmed.revision,confirmed.at);return;
      }
      const next=mode==='use-device' ? {...data} : merged;
      if (!next) {
        pending='conflict';
        status='Aynı kayıt iki cihazda değişti. Bir sürüm seçin.';
        if (mode==='apply') await publishPendingTestRows(remote,head,current);
        return;
      }
      // Persist exactly what was sent. Edits made while saving remain dirty.
      const sendSnapshot={...data};
      let saved;
      try { saved=equalMaps(next,remote)?head:await request('workspaceSave',{revision:head.revision,data:next}); }
      catch(error) {
        // Journal rows must not silently wait behind an unrelated rejected profile
        // update. Retry the independent, non-destructive journal-only patch using
        // the same confirmed revision. A conflict never overwrites remote rows.
        if(mode==='auto' && identity===current && hasPendingBotJournal() && (error.workspaceMessage || error.status===400 || error.status===413)){
          const patch=testOnlyPatch(remote,false,phone());
          if(patch){
            const confirmed=await request('workspaceSave',{revision:head.revision,data:patch.data});
            if(identity===current){journalError='';acceptJournal(patch.data,confirmed.revision);status='Bot işlem kayıtları buluta ulaştı. Diğer profil değişiklikleri bu cihazda korunuyor.';}
            return;
          }
        }
        throw error;
      }
      if (identity!==current) return;
      journalError='';acceptJournal(next,saved.revision);
      if (changed && !equalMaps(next,data) && mode!=='use-device') {
        // Do not reload over a new edit made while awaiting the server.
        const during=following(current)?mergeMaps(sendSnapshot,data,next):combine(next);
        if (!during || !equalMaps(during,next)) {
          pending=during?'changes':'conflict';
          status='Eşitleme sırasında bu cihazda yeni bir düzenleme yapıldı. Tekrar eşitleyin.';
          return;
        }
        const patch=live?.plan(next,data);
        if (!patch) { native().removeItem(draftKey(current.id));enter(next,saved.revision,saved.at); return; }
        // Update storage before rendering, so handlers using the facade read the same revision.
        for (const key of Object.keys(data)) if (!Object.hasOwn(next,key)) delete data[key];
        Object.assign(data,next);
        try { live.apply(patch); } catch { native().removeItem(draftKey(current.id));enter(next,saved.revision,saved.at); return; }
      }
      base=next;
      revision=saved.revision;
      at=saved.at;
      pending=null;
      try{writeDraft();saveTab();}catch(error){
        if(!dirty()){status='Buluttaki kayıt doğrulandı. Bu cihazın depolama alanı dolu; bulut kayıtları korunuyor.';return;}
        throw error;
      }
      status=dirty()?'Yeni değişiklikler eşitleniyor…':'Cihazlar arasında eşitlendi.';
      if (dirty()) queue(1000);
    } catch (error) {
      if (identity===current && mode==='import-test') importNotice=error.status || error.workspaceMessage
        ? error.message : 'Kopyalama doğrulanamadı; yerel kayıtlar silinmedi.';
      else if (identity===current && mode==='history') {
        history=null;
        const log=document.getElementById('accountWorkspaceHistoryError');
        if (log) log.textContent='Sürüm geçmişi alınamadı. Tekrar deneyin.';
      } else if (identity===current) {
        if(error.workspaceQuota&&!active()&&journalReport){journalOnly=true;journalRecoveryMode=mode==='follow'?'follow':'open';retryAfter=Date.now()+15000;status='Bulut işlemleri okunuyor. Grafik çalışma alanı için sekme depolama alanı yetersiz; yerel veriler korundu.';window.dispatchEvent(new Event('pusula-cloud-test-journal'));}
        else {
          syncFailure=error.message||'Eşitleme hatası';retryAfter=Date.now()+15000;
          status=error.status || error.workspaceMessage?error.message:error?.name==='QuotaExceededError'?'Cihazın yerel depolaması dolu; kayıtlar korunuyor.':'Eşitleme yapılamadı. Bu sekmedeki değişiklikler korunuyor; yeniden deneyin.';
          // Independent read, no write or replay of uncertain mutations. The authenticated
          // lightweight endpoint can succeed even when a full snapshot is too large.
          if(active()||mode==='open'||mode==='follow'||journalOnly){
            try{if(await readCloudJournal(current)){status='Buluttaki bot kayıtları okunuyor. Grafik ayarlarının eşitlemesi bekliyor; yerel veriler korundu.';if(!active()){journalOnly=true;journalRecoveryMode=mode==='follow'?'follow':'open';}}}
            catch{}
          }
        }
        if(hasPendingBotJournal()){journalError=status;window.dispatchEvent(new Event('pusula-cloud-test-journal'));}
      }
    } finally { busy=false;importingTest=false;render();runQueuedTestImport(); }
  }
  function setIdentity(account,session,expired) {
    if (boot && (boot.id!==account.id || boot.handle!==account.handle)) {
      close();
      return;
    }
    if (identity?.id===account.id && identity?.token===session.token) return;
    // Pending responses are scoped to the identity object (including token).
    // Reset confirmation clocks on a token change as well as account switches.
    resetAlfaCloud();resetAvwapCloud();spotState=null;spotError='';spotNetworkError=false;spotBusy=false;spotLoaded=false;spotLast=0;spotConfirmedAt=0;
    if(identity&&identity.id!==account.id){spotSaved=null;journalRevision=null;journalReport=null;testRows=null;journalError='';journalOnly=false;journalRecoveryMode=null;syncFailure='';retryAfter=0;}
    identity={id:account.id,handle:account.handle,exitPilot:account.exitPilot===true,token:session.token,expired};
    // Cached data is revealed only after the matching account has authenticated.
    if(active()){
      const draft=readDraft(identity);
      if(draft){
        const restored=restoreDraft(base,draft);
        const recovered=restored.merged;
        if(recovered){
          // Merge with any unsent runtime state still in this tab. A rejected
          // merge must not replace the draft or silently erase other edits.
          const combined=mergeMaps(base,data,recovered);
          if(combined && !equalMaps(combined,data)){
            const original={...data};
            const patch=live?.plan(combined,original);
            if(patch){for(const key of Object.keys(data))if(!Object.hasOwn(combined,key))delete data[key];Object.assign(data,combined);live.apply(patch);saveTab();}
            else {enter(combined,revision,at,base);return;}
          }
        }
      }
    }
    if (active() && journalReport) window.dispatchEvent(new Event('pusula-cloud-test-journal'));
    if(paperOwner())window.dispatchEvent(new Event('pusula-paper-account-ready'));
    botResult=null; botWarning=''; botAt=null;
    renderBotState(); updateBotStatus();
    sync(active()?'auto':following()?'follow':'open');
    clearInterval(checker);
    checker=setInterval(()=>{
      if (identity && (active()||journalOnly||following()) && (!document.hidden || hasPendingBotJournal()) && navigator.onLine) sync(active()||journalOnly?'auto':'follow');
      if (identity&&!document.hidden&&(document.getElementById('revBotCard')?.getClientRects().length||document.getElementById('j-test-device-controls')?.getClientRects().length||document.getElementById('j-dashboard-controls')?.getClientRects().length||spotPanels().some(p=>p.open&&p.getClientRects().length))&&Date.now()-spotLast>=15000)spotControl('status');
      if(identity&&alfaCloudEnabled()&&!document.hidden&&Date.now()-alfaCloudLast>=15000)alfaCloudControl('status');
      if(identity&&(!['localhost','127.0.0.1'].includes(location.hostname)||/(?:^|[?&])avwapCloudV1=preview(?:&|$)/.test(location.search||''))&&!document.hidden&&Date.now()-avwapCloudLast>=15000)avwapCloudControl('status');
      if (currentPilotVisible() && !pilotComparison && pilotResult?.state==='running' && Date.now()-pilotLastFetch>=30000)
        pilotControl();
    },8000);
  }
  function close() {
    identity=null;resetAlfaCloud();resetAvwapCloud();spotState=null;spotSaved=null;spotError='';spotNetworkError=false;spotBusy=false;spotLoaded=false;spotLast=0;spotConfirmedAt=0;queuedTestImport=null;window.dispatchEvent(new Event('pusula-paper-account-ready'));
    pending=null;
    history=null;
    status=''; importNotice='';syncFailure='';retryAfter=0; journalRevision=null; journalReport=null; testRows=null; journalError='';journalOnly=false;journalRecoveryMode=null;
    pilotResult=null; pilotComparison=null; pilotError='';
    try { tab().removeItem(importNoticeKey); } catch {}
    botResult=null; botAt=null; botWarning='';
    window.dispatchEvent(new Event('pusula-cloud-radar-reset'));
    try { tab().removeItem(botOptKey); } catch {}
    renderBotState();
    clearInterval(checker);
    clearTimeout(timer);
    switching=true;
    try { tab().removeItem(cacheKey); } catch {}
    if (active()) {
      const url=new URL(location.href);
      url.searchParams.set('hesap','giris');
      location.replace(url.href);
    } else switching=false;
  }
  // The pilot is a fixed list of sample positions; it is not the active bot.
  const pilotMarkup=()=>'<details class="prof-card" id="accountExitPilot"><summary>AVWAP-3XG · Bulut takip denemesi</summary>'+
    '<p class="account-note">En fazla 8 eşitlenmiş açık USDⓈ-M Test Et işleminin stop ve son hedef seviyelerini 48 saate kadar yaklaşık 15 saniyede bir kontrol eder. Seviyeler başlangıçta sabitlenir. TP1, ters sinyal ve gerçekleşme simülasyonu yoktur; emir vermez ve günlüğe yazmaz.</p>'+
    '<p class="account-note" id="accountPilotStatus" role="status"></p><div class="prof-actions">'+
    '<button class="btn line" type="button" data-cloud-pilot="start">Denemeyi başlat</button>'+
    '<button class="btn line" type="button" data-cloud-pilot="stop" hidden>Denemeyi durdur</button>'+
    '<button class="btn line" type="button" data-cloud-pilot="compare" hidden>İşlem günlüğüyle karşılaştır</button>'+
    '<button class="btn line" type="button" data-cloud-pilot="status">Yenile</button></div><ul id="accountPilotRows"></ul></details>';
  function renderPilot() {
    const panel=document.getElementById('accountExitPilot');
    if (!panel?.open) return;
    const p=pilotResult, running=p?.state==='running';
    const stamp=at=>at?new Date(at).toLocaleString('tr-TR'):'—';
    const text=panel.querySelector('#accountPilotStatus');
    const start=panel.querySelector('[data-cloud-pilot="start"]');
    start.hidden=Boolean(running || p && p.until>Date.now());
    start.disabled=pilotBusy || !identity || !active();
    const stop=panel.querySelector('[data-cloud-pilot="stop"]'), compare=panel.querySelector('[data-cloud-pilot="compare"]');
    stop.hidden=!running;
    compare.hidden=!p;
    for (const btn of [stop,compare,panel.querySelector('[data-cloud-pilot="status"]')]) btn.disabled=pilotBusy || !identity;
    const mode={running:'Deneme çalışıyor',stopped:'Deneme durduruldu',complete:'Deneme süresi doldu',observed:'Tüm eşikler gözlendi; deneme tamamlandı'};
    const needsPrice=running && Date.now()-(p.lastValidAt||p.startedAt)>45000;
    text.textContent=pilotError || (pilotBusy ? 'Deneme bilgisi alınıyor…' : !p
      ? (active()?'Henüz bir bulut denemesi başlatılmadı.':'Önce bulut çalışma alanını açın.')
      : [mode[p.state],p.rows.length+' açık işlem örneği','Bulut sürümü '+p.revision+' · '+stamp(p.snapshotAt),
         'Son geçerli fiyat: '+stamp(p.lastValidAt),needsPrice?'Takip doğrulanamıyor'+(p.lastStatus?' (kaynak HTTP '+p.lastStatus+')':''):'',
         'Örnekleme: '+p.polls, pilotComparison?'Karşılaştırılan günlük: '+stamp(pilotComparison.at):''].filter(Boolean).join(' · '));
    const list=panel.querySelector('#accountPilotRows');
    list.replaceChildren();
    for (const row of p?.rows||[]) {
      const line=document.createElement('li'), first=row.first;
      const flag=first?.quality==='initial'?'ilk geçerli fiyatta eşik aşılmıştı':first?.quality==='gap'?'veri boşluğundan sonra gözlendi':'örnekleme sırasında görüldü';
      const desktop=row.desktop;
      const record=desktop?.state==='closed'?'Günlük: '+(desktop.reason==='stop'?'Stop':desktop.reason==='target'?'Hedef':'Strateji / diğer')+
        ' · '+stamp(desktop.at)+(desktop.price?' @ '+desktop.price:''):desktop?.state==='open'?'Günlük: açık':desktop?'Günlük: kayıt yok':'';
      line.textContent=[row.sym+' '+row.side,'Stop '+row.stop+(row.target?' / Son hedef '+row.target:''),
        first?(first.outcome==='stop'?'Stop eşiği':'Hedef eşiği')+' @ '+first.observed+' · '+stamp(first.at)+' · '+flag
          :'Eşik gözlenmedi','Geçerli / eksik örnek: '+row.samples+' / '+row.misses,record].filter(Boolean).join(' · ');
      list.append(line);
    }
  }
  async function pilotControl(mode='status') {
    if (!identity || pilotBusy) return;
    if (mode==='start' && !active()) return;
    const action={status:'workspacePilotStatus',start:'workspacePilotStart',compare:'workspacePilotCompare',stop:'workspacePilotStop'}[mode];
    if (!action) return;
    const current=identity;
    pilotBusy=true; pilotError=''; pilotLastFetch=Date.now(); renderPilot();
    try {
      const data=await request(action);
      if (identity===current) { pilotResult=data.pilot; pilotComparison=data.comparison||null; }
    } catch (error) {
      if (identity===current) pilotError=error.status?error.message:'Bulut denemesine ulaşılamadı. Tekrar deneyin.';
    } finally { pilotBusy=false; renderPilot(); }
  }
  document.addEventListener('toggle',event=>{
    if (event.target.id==='accountExitPilot' && event.target.open) pilotControl();
  },true);
  const currentPilotVisible=()=>identity?.exitPilot && !document.hidden &&
    document.getElementById('accountExitPilot')?.open;
  // Isolated first cloud spot paper pilot. Existing browser bots and journals stay separate.
  let spotState=null,spotSaved=null,spotBusy=false,spotError='',spotNetworkError=false,spotLast=0,spotLoaded=false,spotConfirmedAt=0;
  const spotMarkup=(radar=false)=>`<details class="prof-card" data-spot-panel id="${radar?'radarSpotPaper':'accountSpotPaper'}"><summary>${radar?'Ayarlar':'RBB · Bulut Botu'}</summary>
    <p class="account-note">Tek hesap, tek sunucu oturumu; telefon ve bilgisayardan aynı bot yönetilir. Cihazlar kapalıyken de sunucuda çalışır. Kraken BTC/USDT, 1× sanal LONG/SHORT; Binance fiyatından ayrı bir oturum. Gerçek emir, vadeli fiyat ve fonlama yok. Önceki Test Et kayıtları değiştirilmez.</p>
    <label>Kraken spot parite <input data-spot-field="symbol" value="BTCUSDT" maxlength="20" readonly></label>
    <label>Kasa (USDT) <input data-spot-field="cash" type="number" min="10" max="100000" value="1000"></label>
    <label>Kullanılabilir bakiye <input data-spot-field="available" type="number" min="0" value="1000"></label>
    <label>İşlem büyüklüğü <select data-spot-field="allocation"><option value="fixed">Sabit USDT</option><option value="percent">Yüzde</option></select><input data-spot-field="amount" type="number" min="0.01" value="1000"></label>
    <label>TP1 <select data-spot-field="strategy"><option value="rev75">%75</option><option value="rev50">%50</option><option value="rev25">%25</option></select></label>
    <div class="prof-actions"><button type="button" class="btn line" data-cloud-spot="save">Kaydet</button><button type="button" class="btn line" data-cloud-spot="start" disabled>${radar?'Botu Başlat':'Başlat'}</button><button type="button" class="btn line" data-cloud-spot="stop" hidden>${radar?'Botu Durdur':'Durdur'}</button><button type="button" class="btn line" data-cloud-spot="status">Yenile</button></div>
    <p class="account-note" role="status" data-spot-status id="${radar?'radarSpotStatus':'accountSpotStatus'}"></p><details data-spot-history><summary>Geçmiş İşlemler (<span data-spot-total>0</span>)</summary><ul data-spot-rows id="${radar?'radarSpotRows':'accountSpotRows'}"></ul></details></details>`;
  const spotPanels=()=>[...document.querySelectorAll('[data-spot-panel]')];
  function renderSpot(){
    for(const panel of spotPanels()){if(!panel.open)continue;
      const p=spotState,fields=[...panel.querySelectorAll('[data-spot-field]')];
    if(p){for(const el of fields){const v=el.dataset.spotField==='symbol'?p.symbol:p.policy?.[el.dataset.spotField];if(v!=null)el.value=String(v);el.disabled=true;}}
    else for(const el of fields)el.disabled=spotBusy;
    panel.querySelector('[data-cloud-spot="save"]').disabled=spotBusy||p?.state==='running'||p?.state==='blocked';
    panel.querySelector('[data-cloud-spot="start"]').disabled=spotBusy||!spotSaved||p?.state==='running'||p?.state==='blocked';
    panel.querySelector('[data-cloud-spot="stop"]').hidden=p?.state!=='running';
    panel.querySelector('[data-cloud-spot="stop"]').disabled=spotBusy;
    panel.querySelector('[data-cloud-spot="status"]').disabled=spotBusy;
    const stamp=t=>t?new Date(t).toLocaleString('tr-TR'):'—';
    panel.querySelector('[data-spot-status]').textContent=spotError||(p?[
      p.state==='running'?'Sunucuda açık':p.state==='blocked'?'Veri erişimi engellendi':'Sunucuda durduruldu',p.symbol+' · Kraken Spot sanal',
      'Son gerçek işlem: '+(p.lastQuote?Number(p.lastQuote.price).toFixed(2)+' USDT · '+stamp(p.lastQuote.exchangeAt):'Yeni fiyat bekleniyor'),
      'Son kontrol: '+stamp(p.lastCheckedAt),'Son kapanmış mum: '+stamp(p.lastClosedAt),'Kontrol sayısı: '+p.polls,
      'Kasa: '+Number(p.cash).toFixed(2)+' USDT','Toplam: '+Number(p.equity).toFixed(2)+' USDT',p.error||''
    ].filter(Boolean).join(' · '):spotBusy?'Sunucu kontrol ediliyor…':spotSaved?'Ayarlar kaydedildi. Başlat etkin.':'Önce ayarları kaydedin.');
    const rows=panel.querySelector('[data-spot-rows]');panel.querySelector('[data-spot-total]').textContent=String(p?.history?.length||0);rows.replaceChildren();
    if(panel.querySelector('[data-spot-history]').open)for(const r of [...(p?.history||[])].reverse()){const li=document.createElement('li');li.textContent=[r.side,r.status==='closed'?'Kapalı':'Açık',stamp(r.entryAt),r.exitAt?stamp(r.exitAt):'','K/Z '+Number(r.pnl||0).toFixed(2)+' USDT'].join(' · ');rows.append(li)}
    }
    window.dispatchEvent(new Event('pusula-spot-paper-state'));
  }
  async function spotControl(action='status',panel=null,config=null){
    if(!identity||spotBusy)return false;
    panel=panel||spotPanels().find(p=>p.open);
    if(action==='save'){
      if(config){
        // Standard RBB card validates the original risk policy; send only the
        // explicit server-supported configuration without creating another bot.
        spotSaved=config;spotError='Ayarlar kaydedildi. Başlat etkin.';renderSpot();return true;
      }
      if(!panel?.open)return false;
      const value=k=>panel.querySelector('[data-spot-field="'+k+'"]').value;
      const symbol=value('symbol').trim().toUpperCase(),cash=Number(value('cash')),available=Number(value('available')),amount=Number(value('amount')),allocation=value('allocation'),strategy=value('strategy');
      if(symbol!=='BTCUSDT'||!(cash>=10&&cash<=100000&&available>=0&&available<=cash&&amount>0&&(allocation==='fixed'?amount<=available:amount<=100))){
        spotSaved=null;spotError='Spot parite, kasa ve işlem tutarını kontrol edin.';renderSpot();return;
      }
      spotSaved={symbol,policy:{cash,available,allocation,amount,strategy,leverage:1}};spotError='Ayarlar kaydedildi. Başlat etkin.';renderSpot();return;
    }
    if(!['start','stop','status','close'].includes(action)||action==='start'&&!spotSaved)return;
    const current=identity;spotBusy=true;spotError='';spotNetworkError=false;spotLast=Date.now();renderSpot();
    try{
      const url=['localhost','127.0.0.1'].includes(location.hostname)?'/v1/spot-paper':'https://pusula-spot-paper.coinozof.workers.dev/v1/spot-paper';
      const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+current.token},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000),
        body:JSON.stringify({action,handle:current.handle,market:'KRAKEN_SPOT_PAPER',...(action==='start'?spotSaved:{})})});
      const data=await res.json();if(identity!==current)return;if(!res.ok)throw Error(data.error||'Bulut pilotuna ulaşılamadı.');
      spotState=data.session;spotLoaded=true;spotConfirmedAt=Object.hasOwn(data,'session')?Date.now():0;if(action!=='status')spotSaved=null;return true;
    }catch(e){if(identity===current){spotConfirmedAt=0;spotNetworkError=true;spotError=e.message||'Bulut pilotuna ulaşılamadı.';if(action==='start')spotSaved=null}return false;}
    finally{if(identity===current){spotBusy=false;renderSpot()}}
  }
  let alfaCloudState=null,alfaCloudArchives=[],alfaCloudBusy=false,alfaCloudAction=null,alfaCloudWait=null,alfaCloudError='',alfaCloudLoaded=false,alfaCloudLast=0,alfaCloudConfirmedAt=0;
  function alfaCloudEnabled(){return !['localhost','127.0.0.1'].includes(location.hostname)||/(?:^|[?&])alfaCloudV1=preview(?:&|$)/.test(location.search||'');}
  function resetAlfaCloud(){alfaCloudState=null;alfaCloudArchives=[];alfaCloudBusy=false;alfaCloudAction=null;alfaCloudWait=null;alfaCloudError='';alfaCloudLoaded=false;alfaCloudLast=0;alfaCloudConfirmedAt=0;}
  function alfaCloudRead(){return identity&&alfaCloudEnabled()?{session:alfaCloudState,archives:alfaCloudArchives,busy:alfaCloudBusy,action:alfaCloudAction,loaded:alfaCloudLoaded,error:alfaCloudError,checkedAt:alfaCloudLast,confirmedAt:alfaCloudConfirmedAt}:null;}
  async function alfaCloudControl(action='status',config){
    if(!identity||!alfaCloudEnabled()||!['start','status','stop','close','archive'].includes(action))return false;
    const current=identity;
    // A periodic read cannot lock the editor or swallow an explicit command.
    if(alfaCloudBusy){
      if(action==='status'||alfaCloudAction!=='status'||!alfaCloudWait)return false;
      await alfaCloudWait;
      if(identity!==current||alfaCloudBusy)return false;
    }
    alfaCloudBusy=true;alfaCloudAction=action;let done;alfaCloudWait=new Promise(resolve=>{done=resolve;});
    alfaCloudError='';alfaCloudLast=Date.now();window.dispatchEvent(new Event('pusula-alfa-paper-state'));
    try{const url=['localhost','127.0.0.1'].includes(location.hostname)?'/v1/alfa-paper':'https://pusula-spot-paper.coinozof.workers.dev/v1/alfa-paper';
      const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+current.token},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000),body:JSON.stringify({action,handle:current.handle,market:'KRAKEN_SPOT_PAPER',...(action==='start'?{config}:{})})});
      const data=await res.json();if(identity!==current)return false;if(Object.hasOwn(data,'session')){alfaCloudState=data.session;alfaCloudArchives=Array.isArray(data.archives)?data.archives:[];alfaCloudLoaded=true;}if(!res.ok)throw Error(data.error||'Alfa Bulut Botu bağlantısı yok.');alfaCloudConfirmedAt=Object.hasOwn(data,'session')?Date.now():0;return true;
    }catch(e){if(identity===current){alfaCloudConfirmedAt=0;alfaCloudError=e.message||'Alfa bulut bağlantısı yok.';}return false;}
    finally{if(identity===current){alfaCloudBusy=false;alfaCloudAction=null;alfaCloudWait=null;window.dispatchEvent(new Event('pusula-alfa-paper-state'));}done();}
  }
  let avwapCloudState=null,avwapCloudArchives=[],avwapCloudBusy=false,avwapCloudError='',avwapCloudLoaded=false,avwapCloudLast=0,avwapCloudConfirmedAt=0;
  function resetAvwapCloud(){avwapCloudState=null;avwapCloudArchives=[];avwapCloudBusy=false;avwapCloudError='';avwapCloudLoaded=false;avwapCloudLast=0;avwapCloudConfirmedAt=0;}
  function avwapCloudRead(){return identity?{session:avwapCloudState,archives:avwapCloudArchives,busy:avwapCloudBusy,loaded:avwapCloudLoaded,error:avwapCloudError,checkedAt:avwapCloudLast,confirmedAt:avwapCloudConfirmedAt}:null;}
  async function avwapCloudControl(action='status',config){
    if(!identity||avwapCloudBusy||!['start','status','stop','close'].includes(action))return false;
    const current=identity;avwapCloudBusy=true;avwapCloudError='';avwapCloudLast=Date.now();window.dispatchEvent(new Event('pusula-avwap-paper-state'));
    try{const url=['localhost','127.0.0.1'].includes(location.hostname)?'/v1/avwap-paper':'https://pusula-spot-paper.coinozof.workers.dev/v1/avwap-paper';
      const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+current.token},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(action==='start'?90000:30000),body:JSON.stringify({action,handle:current.handle,market:'KRAKEN_SPOT_PAPER',...(action==='start'?{config}:{})})});
      const data=await res.json();if(identity!==current)return false;if(!res.ok){if(Object.hasOwn(data,'session')){avwapCloudState=data.session;avwapCloudArchives=Array.isArray(data.archives)?data.archives:[];avwapCloudLoaded=true;}throw Error(data.error||'AVWAP bulut oturumuna ulaşılamadı.');}avwapCloudState=data.session;avwapCloudArchives=Array.isArray(data.archives)?data.archives:[];avwapCloudLoaded=true;avwapCloudConfirmedAt=Object.hasOwn(data,'session')?Date.now():0;return true;
    }catch(e){if(identity===current){avwapCloudConfirmedAt=0;avwapCloudError=e.message||'AVWAP bulut bağlantısı yok.';}return false;}
    finally{if(identity===current){avwapCloudBusy=false;window.dispatchEvent(new Event('pusula-avwap-paper-state'));}}
  }
  document.addEventListener('toggle',e=>{if(e.target.matches?.('[data-spot-history]')){renderSpot();return;}if(e.target.matches?.('[data-spot-panel]')&&e.target.open){renderSpot();spotControl('status',e.target)}},true);
  document.addEventListener('input',e=>{if(e.target.closest?.('[data-spot-panel]')&&e.target.matches('[data-spot-field]')){spotSaved=null;spotError='';renderSpot()}});
  function markup() {
    return `<div class="prof-card" id="accountWorkspaceCard">
      <strong>Bulut çalışma alanı</strong>
      <p class="account-note">Grafik, çizim, yerleşim, izleme listesi, gösterge ve kişisel alarm ayarlarınızı aynı hesapla açın. Eski yerel veriler silinmez.</p>
      <p role="status" class="account-note" id="accountWorkspaceStatus"></p>
      <p class="account-note" role="status">Anlık profil kaydı: <span data-profile-live-save></span></p>
      <div class="prof-actions">
        <button class="btn line" type="button" data-cloud-sync="follow">${following()?'Buluta bağlı · otomatik':'Bulutla eşitle (bir kez)'}</button>
        ${active()?'<button class="btn line" type="button" data-cloud-sync="apply">Şimdi eşitle</button><button class="btn line" type="button" data-cloud-sync="history">Sürüm geçmişi</button>'
        :'<button class="btn line" type="button" data-cloud-sync="open">Buluttaki alanı aç</button><button class="btn line" type="button" data-cloud-sync="seed">Bu cihazdan ilk kopyayı oluştur</button>'}
        <button class="btn line" type="button" data-cloud-sync="use-cloud" hidden>Buluttaki sürümü kullan</button>
        <button class="btn line" type="button" data-cloud-sync="use-device" hidden>Bu cihazdaki sürümü gönder</button>
      </div>
      ${identity && !phone()?'<div class="prof-actions"><button class="btn line" type="button" data-cloud-sync="import-test">Yerel Test Et kayıtlarını buluta ekle</button></div><p role="status" class="account-note" id="accountTestImportStatus"></p>':''}
      <div class="prof-actions" id="accountWorkspaceHistory"></div>
      <p role="status" class="account-note" id="accountWorkspaceHistoryError"></p>
    </div>`+(identity?.exitPilot?pilotMarkup():'')+(identity?spotMarkup():'');
  }
  function render() {
    renderLiveSave();
    const card=document.getElementById('accountWorkspaceCard');
    if (!card) return;
    card.querySelector('#accountWorkspaceStatus').textContent=status||'Bağlantı denetleniyor…';
    for (const el of card.querySelectorAll('[data-cloud-sync]')) el.disabled=busy||switching;
    const link=card.querySelector('[data-cloud-sync="follow"]');
    if(link){link.textContent=following()?(active()?'Buluta bağlı · otomatik':'Bulut bağlantısı bekleniyor'):'Bulutla eşitle (bir kez)';link.disabled=busy||switching||following()&&active();}
    for(const mode of ['apply','open','seed']){const btn=card.querySelector('[data-cloud-sync="'+mode+'"]');if(btn)btn.hidden=following();}
    for (const mode of ['use-cloud','use-device']) card.querySelector('[data-cloud-sync="'+mode+'"]').hidden=pending!=='conflict';
    const notice=card.querySelector('#accountTestImportStatus');
    if (notice) notice.textContent=importNotice;
    const log=card.querySelector('#accountWorkspaceHistory');
    log.replaceChildren();
    for (const row of (Array.isArray(history)?history:[])) {
      if (!Number.isSafeInteger(row.revision)) continue;
      const button=document.createElement('button');
      button.type='button'; button.className='btn line'; button.disabled=busy||switching;
      button.dataset.cloudSync='restore'; button.dataset.version=String(row.revision);
      button.textContent='Sürüm '+row.revision+' · '+new Date(row.at).toLocaleString('tr-TR');
      log.append(button);
    }
  }
  function control(button) {
    const {cloudSync:mode,version}=button.dataset;
    if(mode==='follow'){
      try{setFollowing();}catch(error){status=error.message||'Bağlantı tercihi kaydedilemedi.';render();return;}
      void sync('follow');render();return;
    }
    const warning={
      'import-test':'Bu tarayıcıda eskiden kalan Test Et kayıtları açık bulut hesabına eklenecek. Bulutta kapanmış işlemler değiştirilmez; aynı pozisyonun doğrulanmış kapanışı eklenebilir. Yerel kopya silinmez. Devam edilsin mi?',
      seed:'Bu tarayıcıdaki çalışma alanı kopyalanacak. Eski kayıtlar silinmeyecek. Devam edilsin mi?',
      'use-cloud':'Bu sekmedeki eşitlenmemiş değişiklikler bırakılıp buluttaki sürüm mü açılsın?',
      'use-device':'Bu sekmedeki sürüm buluta gönderilsin mi? Önceki bulut sürümü geçmişte kalır.',
      restore:'Bu sürüm buluta geri yüklensin mi? Eşitlenmemiş sekme değişiklikleri bırakılır.'
    }[mode];
    if (!warning || confirm(warning)) sync(mode, Number(version));
  }
  // This is a status feed only. It does not start a bot on this or another device.
  const phone=()=>/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
  // The saved base is a confirmed cloud snapshot, unlike locally pending edits.
  if (boot) acceptJournal(base,revision,false);
  const botOptKey='pusula_bot_status_opt_v1';
  let collectBots=null, collectHealth=null, radarVisible=()=>false, botBusy=false, botAgain=false, botAt=null, botWarning='', botResult=null;
  const botPublishing=()=>{
    try { return Boolean(identity && !phone() && tab().getItem(botOptKey)===identity.id); }
    catch { return false; }
  };
  const botMarkup=()=>phone() ? `<details class="prof-card" id="accountBotPanel">
    <summary>Masaüstü botları</summary>
    <p class="account-note" data-bot-info role="status"></p><ul data-bot-list></ul>
  </details>` : `<div class="prof-card" id="accountBotSharing">
    <strong>Botları telefonda izle</strong>
    <p class="account-note">Bu sekmede çalışan radar botlarının son durumunu kendi PusulaChart hesabınıza gönderir. Telefon botları yeniden başlatmaz.</p>
    <p class="account-note" role="status" id="accountBotSharingState"></p>
    <button class="btn line" type="button" data-cloud-bot="toggle"></button>
  </div>`;
  function renderBotState() {
    if (phone()) { renderBotPanel(); return; }
    const box=document.getElementById('accountBotSharing');
    if (!box) return;
    const on=botPublishing();
    const btn=box.querySelector('[data-cloud-bot]');
    btn.textContent=on?'Bot durumunu paylaşmayı durdur':'Bot durumunu telefonda göster';
    btn.disabled=botBusy;
    box.querySelector('#accountBotSharingState').textContent=botWarning ||
      (on?(botAt?'Son gönderim: '+new Date(botAt).toLocaleTimeString('tr-TR'):'İlk gönderim bekleniyor.'):'Bu sekmeden paylaşım kapalı.');
  }
  const botText=(v,n)=>String(v??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n);
  const botStamp=at=>new Date(at).toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'});
  function renderBotPanel() {
    const panel=document.getElementById('accountBotPanel');
    if (!panel?.open) return;
    const info=panel.querySelector('[data-bot-info]');
    const list=panel.querySelector('[data-bot-list]');
    list.replaceChildren();
    info.textContent=!identity ? 'Masaüstü botlarını görmek için Ayarlar → Profil bölümünde aynı bulut hesabıyla giriş yapın.'
      : botWarning || (!botResult ? 'Bot durumu sorgulanıyor…'
        : !botResult.at ? 'Henüz masaüstünden bot durumu gelmedi. Bilgisayarda Profil → Bot durumunu telefonda göster seçeneğini açın.'
          : (botResult.fresh?'Son masaüstü bildirimi: ':'Bağlantı güncel değil. Son masaüstü bildirimi: ')+botStamp(botResult.at)+
            (!botResult.bots.length ? ' · Raporlanan bot yok.' : ''));
    if (!identity || !botResult || !Array.isArray(botResult.bots)) return;
    for (const bot of botResult.bots) {
      const card=document.createElement('li'), title=document.createElement('strong'), details=document.createElement('span');
      title.textContent=bot.name;
      const label=bot.status==='active' ? (botResult.fresh && !botWarning ? 'Masaüstünde etkin' : 'Son kayıtta etkin')
        : bot.status==='expired'?'Süresi dolmuş':'Duraklatılmış';
      details.textContent=[bot.type,label,bot.lastCheckAt?'Son tarama: '+botStamp(bot.lastCheckAt):'Henüz tarama kaydı yok',
        bot.matches+' eşleşme',...(bot.symbols?.length?[bot.symbols.join(', ')]:[])].join(' · ');
      card.append(title,details); list.append(card);
    }
  }
  async function updateBotStatus(force=false) {
    if (!identity) return;
    if (botBusy) { if (force) botAgain=true; return; }
    const current=identity;
    const read=phone();
    const panel=document.getElementById('accountBotPanel');
    if (read ? (document.hidden || (!radarVisible() && (!panel?.open || !panel.getClientRects().length))) : (!botPublishing() || !collectBots)) return;
    botBusy=true;
    renderBotState();
    try {
      if (read) {
        const result=await request('workspaceBotStatus');
        if (identity===current) botResult=result;
      } else {
        const bots=collectBots().filter(bot=>bot && (bot.bot||bot.aiEnabled)).slice(0,60).map(bot=>({
          id:botText(bot.id,64),name:botText(bot.name||bot.botLabel||bot.bot||'Bot',80),
          type:botText(bot.botLabel||bot.bot||'AI',60),
          status:bot.expired?'expired':bot.active?'active':'paused',
          lastCheckAt:Number.isSafeInteger(bot.lastCheckAt)?bot.lastCheckAt:null,
          matches:Math.min(10000,Math.max(0,Math.trunc(Number(bot.triggeredCount)||0))),
          symbols:(Array.isArray(bot.hits)?bot.hits:[]).slice(0,6).map(hit=>botText(hit?.sym,40)).filter(Boolean)
        })).filter(bot=>bot.id);
        const health=collectHealth?.();
        botAt=(await request('workspaceBotReport',{bots,...(health?{health}:{})})).at;
      }
      if (identity===current) botWarning='';
    } catch (error) {
      if (identity===current) botWarning=error.status===409 && !read?'Başka bir masaüstü oturumu bot durumunu gönderiyor.'
        :'Bot durumu güncellenemedi. Son kayıt varsa aşağıda gösteriliyor.';
    } finally {
      botBusy=false; renderBotState();
      if (read && identity===current) window.dispatchEvent(new Event('pusula-price-watch'));
      if (botAgain) { botAgain=false; updateBotStatus(true); }
    }
  }
  async function toggleBots() {
    if (!identity || phone() || botBusy) return;
    if (botPublishing()) {
      tab().removeItem(botOptKey);
      botBusy=true;
      try { await request('workspaceBotStop'); botWarning=''; }
      catch { botWarning='Gönderim durdu; telefonda son kayıt kısa süre daha görünebilir.'; }
      finally { botBusy=false; }
      botAt=null;
      renderBotState();
    } else {
      tab().setItem(botOptKey,identity.id);
      await updateBotStatus(true);
    }
  }
  function installBots(getBots,getHealth,isRadarOpen) {
    collectBots=getBots; collectHealth=getHealth; radarVisible=isRadarOpen||(()=>false);
    document.addEventListener('toggle',event=>{
      if (event.target.id==='accountBotPanel' && event.target.open) updateBotStatus(true);
    },true);
    document.addEventListener('visibilitychange',()=>{
      if (!document.hidden) updateBotStatus();
    });
    setInterval(()=>updateBotStatus(),15000);
  }
  const archive=Object.freeze({
    scope:()=>boot?.id||'',
    ready:()=>Boolean(active() && identity),
    async list(){
      if (!this.ready()) return [];
      return (await request('workspaceArchiveList')).reports;
    },
    async put(record,summary){
      if (!this.ready()) throw Error('Önce bulut çalışma alanını açın.');
      if (typeof CompressionStream!=='function') throw Error('Bu tarayıcı sıkıştırılmış arşiv gönderemiyor.');
      const raw=new Blob([JSON.stringify(record)]);
      if (raw.size>8*1024*1024) throw Error('Rapor 8 MiB sınırını aşıyor. Yerel kopya korundu.');
      const compressed=new Uint8Array(await new Response(raw.stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
      if (compressed.length>384*1024) throw Error('Sıkıştırılmış rapor 384 KiB sınırını aşıyor. Yerel kopya korundu.');
      let bytes='';
      for(let i=0;i<compressed.length;i+=8192) bytes+=String.fromCharCode(...compressed.subarray(i,i+8192));
      try { return await request('workspaceArchivePut',{id:record.runId,summary,gzip:btoa(bytes)}); }
      catch (error) {
        if(error.status===409) throw Error('Bulut arşivi 60 rapor sınırında. Yerel kopya korundu.');
        throw error;
      }
    },
    async get(id){
      if (!this.ready()) return null;
      const reply=await request('workspaceArchiveGet',{id});
      const bytes=Uint8Array.from(atob(reply.gzip),character=>character.charCodeAt(0));
      const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
      const parts=[]; let length=0;
      for(;;){
        const {done,value}=await reader.read();
        if(done) break;
        length+=value.byteLength;
        if(length>8*1024*1024){ await reader.cancel(); throw Error('Bu bulut raporu güvenli okuma boyutunu aşıyor.'); }
        parts.push(value);
      }
      const result=JSON.parse(await new Blob(parts).text(),(key,value)=>
        ['__proto__','constructor','prototype'].includes(key)?undefined:value);
      if(result?.runId!==id || result.package?.runId!==id || !Array.isArray(result.trades)) throw Error('Bulut raporu geçersiz.');
      return result;
    }
  });
  window.addEventListener('beforeunload',event=>{
    if (dirty() && !switching) { event.preventDefault(); event.returnValue=true; }
  });
  window.addEventListener('pagehide',persistOnSuspend);
  window.addEventListener('online',()=>{ renderLiveSave();if (active()||journalOnly) sync(); });
  window.addEventListener('offline',renderLiveSave);
  document.addEventListener('visibilitychange',()=>{
    if ((active()||journalOnly) && !document.hidden) sync();
    if(document.hidden)persistOnSuspend();
  });
  // This device-local store is intentionally outside the workspace and backups.
  // It remembers a revocable session, never a password, on trusted browser profiles.
  // Keep the original mobile DB and logout marker to carry existing sessions forward.
  const rememberedKey='session', signedOutKey='pusula.mobile.signed-out.v1';
  function rememberBlocked(value) {
    try {
      const flag=native().getItem(signedOutKey);
      return flag==='1' || Boolean(value?.token && flag==='v2:'+value.token.slice(0,16));
    } catch { return false; }
  }
  function markSignedOut(value) {
    try {
      if (value?.token) native().setItem(signedOutKey,'v2:'+value.token.slice(0,16));
      else native().removeItem(signedOutKey);
    } catch {}
  }
  const validRemembered=value=>Boolean(value &&
    /^[a-z][a-z0-9_]{3,29}$/.test(value.handle) && /^[a-f0-9]{64}$/.test(value.token) &&
    Number.isSafeInteger(value.expires) && value.expires>Date.now());
  const canRememberSession=()=>Boolean(window.indexedDB && window.isSecureContext);
  function deviceSessionStore(action,value,replace=false) {
    if (!canRememberSession()) return Promise.resolve(undefined);
    return new Promise(resolve=>{
      let db,tx,done=false,result;
      const finish=output=>{
        if (done) return;
        done=true;
        clearTimeout(timer);
        db?.close();
        resolve(output);
      };
      const timer=setTimeout(()=>{
        try { tx?.abort(); } catch {}
        finish(undefined);
      },4000);
      try {
        const opening=indexedDB.open('pusula_mobile_account_v1',1);
        opening.onupgradeneeded=()=>{
          const connection=opening.result;
          if (!connection.objectStoreNames.contains('device')) connection.createObjectStore('device');
        };
        opening.onerror=()=>finish(undefined);
        opening.onblocked=()=>finish(undefined);
        opening.onsuccess=()=>{
          db=opening.result;
          if (done) { db.close(); return; }
          try {
            tx=db.transaction('device','readwrite');
            tx.oncomplete=()=>finish(result);
            tx.onerror=tx.onabort=()=>finish(undefined);
            const bucket=tx.objectStore('device');
            const lookup=bucket.get(rememberedKey);
            lookup.onsuccess=()=>{
              const existing=lookup.result;
              if (action==='read') {
                result=validRemembered(existing) && !rememberBlocked(existing)?existing:null;
                if (existing && !result) bucket.delete(rememberedKey);
              } else if (action==='write') {
                // An older open tab cannot replace a newer remembered login.
                if (!replace && (rememberBlocked(value) || (validRemembered(existing) && existing.token!==value.token))) return;
                bucket.put(value,rememberedKey);
                result=true;
              } else if (action==='forget') {
                if (!existing || existing.token===value?.token) bucket.delete(rememberedKey);
                result=true;
              }
            };
          } catch { finish(undefined); }
        };
      } catch { finish(undefined); }
    });
  }
  const deviceSession={
    enabled:canRememberSession,
    blocked:rememberBlocked,
    async read() {
      const first=await deviceSessionStore('read');
      return first===undefined ? deviceSessionStore('read') : first;
    },
    async remember(value,replace=false) {
      if (!validRemembered(value)) return false;
      const ok=await deviceSessionStore('write',value,replace);
      if (ok && replace) markSignedOut(null);
      return ok===true;
    },
    forget(value) {
      if (!canRememberSession()) return Promise.resolve();
      if (value?.token) markSignedOut(value);
      return deviceSessionStore('forget',value);
    }
  };
  const mobileSession={...deviceSession,enabled:phone};
  async function flushSettings(){
    if(!active()||!identity||switching)return !active();
    if(timer){clearTimeout(timer);timer=0;}
    await sync();
    return !dirty()&&!switching;
  }
  return {storage,layoutsKey,active,dirty,flushSettings,markup,paperOwner,liveSaveText,renderLiveSave,signedWorkspace:()=>Boolean(active() && identity && !switching),render,control,pilotControl,spotControl,setIdentity,close,deviceSession,mobileSession,canApplyAutomatically(check){ idle=check; },setLiveAdapter(adapter){live=adapter;},
    // Pure codec: no workspace, account or storage access for paper records.
    checkpointCodec:Object.freeze({pack:packTab,unpack:unpackTab}),
    readJournalReport:()=>identity?journalReport:null,
    removeJournalRows,
    avwapRuntime:values=>identity && active()?request('workspaceAvwapRuntime',values):Promise.resolve(null),
    revRuntime:values=>identity&&!switching?request('workspaceRevRuntime',values):Promise.resolve(null),
    alfaCloudRead,alfaCloudControl,avwapCloudRead,avwapCloudControl,spotMarkup,renderSpot,readSpotState:()=>identity?{session:spotState,busy:spotBusy,loaded:spotLoaded,error:spotNetworkError?spotError:'',checkedAt:spotLast,confirmedAt:spotConfirmedAt}:null,
    archive,botMarkup,renderBotState,toggleBots,installBots,
    refreshBotStatus:()=>{ if (phone()) updateBotStatus(true); },
    readPriceWatch:()=>identity && phone() ? {at:botResult?.at||null,fresh:Boolean(botResult?.fresh && !botWarning),health:botResult?.health||null} : null,
    readTestJournal:()=>identity?testRows:null,
    readBaseTestJournal:()=>identity&&active()?scopedTestRows(base):null,
    journalSyncStatus:()=>identity&&journalOnly?'Buluttaki bot işlemleri okunuyor; grafik çalışma alanı bu cihazda henüz açılmadı.':!identity||!active()?'Bulut işlem günlüğü bağlı değil; bu cihazın yerel kayıtları diğer cihazlarda görünmez.':navigator.onLine===false?'Bağlantı kesildi; son eşitlenen kayıtlar gösteriliyor.':journalError&&hasPendingBotJournal()?'İşlem eşitlemesi bekliyor: '+journalError:testRows===null?'Bulut işlem kayıtları bekleniyor.':hasPendingBotJournal()?'Bu cihazın işlem kayıtları buluta eşitleniyor.':'',viewer:()=>active() && phone(),
    legacy(holder) {
      if (!holder) return;
      legacy=JSON.stringify({layouts:holder.layouts,activeLayoutId:holder.activeLayoutId,autoSync:holder.autoSync});
    }};
})();

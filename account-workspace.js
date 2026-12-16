/* Separate the signed-in workspace from the existing browser profile. */
'use strict';
window.PusulaAccountWorkspace = (() => {
  const chartKey='pusula_terminal_v5', layoutsKey='pusula.cloud-layouts.v1';
  const prefix='pusula.chart-preset.v1.', cacheKey='pusula_account_workspace_v1';
  const sessionKey='pusula_account_session_v1';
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
    for (const [key,raw] of Object.entries(data||{})) {
      if (!synced(key) || typeof raw!=='string') continue;
      try {
        const value=JSON.parse(raw,(k,v)=>['__proto__','constructor','prototype'].includes(k)?undefined:v);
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
  let boot=null;
  try {
    const saved=JSON.parse(tab().getItem(cacheKey));
    const session=JSON.parse(tab().getItem(sessionKey));
    if (saved && session && saved.handle===session.handle && /^[a-f0-9]{64}$/.test(session.token) &&
        /^[a-f0-9]{32}$/.test(saved.id) && Number.isSafeInteger(saved.revision) && saved.revision>0 && object(saved.data)) boot=saved;
    else tab().removeItem(cacheKey);
  } catch {}
  const data=boot ? clean(boot.data) : null;
  let base=boot ? (object(boot.base) ? clean(boot.base) : {...data}) : null;
  let revision=boot?.revision||0, at=boot?.at||null;
  let identity=null, legacy=null, timer=0, checker=0, busy=false, switching=false;
  let pending=null, history=null, status='', idle=()=>false, lastEdit=Date.now();
  for (const event of ['pointerdown','wheel','keydown','touchstart']) {
    window.addEventListener(event,()=>{ lastEdit=Date.now(); },{capture:true,passive:true});
  }
  const fixedEndpoint=['localhost','127.0.0.1'].includes(location.hostname)
    ? '/v1/account/workspace' : 'https://pusula-hesap.coinozof.workers.dev/v1/account/workspace';
  const active=()=>Boolean(boot);
  const dirty=()=>active() && !equalMaps(data,base);
  // Browser-only connections must not take over an account workspace, or vice versa.
  const separate=key=>boot && (key.startsWith('pusula.push.') || key==='pusula.workspace-sync.v1')
    ? 'pusula.device.'+boot.id+'.'+key : key;
  const storage={
    getItem(key) { return active() && synced(key) ? (data[key]??null) : native().getItem(separate(key)); },
    setItem(key,value) {
      if (!active() || !synced(key)) return native().setItem(separate(key),value);
      if (switching) return;
      const safe=clean({[key]:String(value)})[key];
      if (safe===undefined || data[key]===safe) return;
      data[key]=safe;
      queue(2000);
    },
    removeItem(key) {
      if (!active() || !synced(key)) return native().removeItem(separate(key));
      if (!switching && Object.hasOwn(data,key)) { delete data[key]; queue(2000); }
    },
    key(i) { return active()?Object.keys(data)[i]??null:native().key(i); },
    get length() { return active()?Object.keys(data).length:native().length; }
  };
  function saveTab(next={data,revision,at,...(dirty()?{base}:{})}) {
    tab().setItem(cacheKey,JSON.stringify({id:identity?.id||boot.id,handle:identity?.handle||boot.handle,...next}));
  }
  function queue(delay) {
    if (!active() || switching || timer) return;
    timer=setTimeout(()=>{
      timer=0;
      try { saveTab(); } catch { status='Bu sekmede yeterli depolama alanı yok. Eşitlemeden kapatmayın.'; render(); }
      if (!document.hidden) sync();
    },delay);
  }
  function deviceSeed() {
    const values=Object.create(null), local=native();
    for (let i=0;i<local.length;i++) {
      const key=local.key(i);
      if (key && synced(key)) values[key]=local.getItem(key);
    }
    const candidate=legacy || local.getItem('pusula_layouts_v1_'+identity.id) ||
      local.getItem('pusulachart_guest_layouts_v1');
    if (candidate) values[layoutsKey]=candidate;
    return clean(values);
  }
  async function request(action,values={}) {
    const current=identity;
    const body=JSON.stringify({action,handle:current.handle,...values});
    if (new TextEncoder().encode(body).byteLength>768*1024) throw Error('Çalışma alanı 768 KiB sınırını aşıyor. Veriler silinmedi.');
    const response=await fetch(fixedEndpoint,{
      method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+current.token},
      credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
      signal:AbortSignal.timeout(12000),body
    });
    if (identity!==current) throw Error();
    if (response.status===401) { current.expired(); throw Error('Oturum sona erdi.'); }
    if (!response.ok) {
      const error=({404:'Bu sürüm henüz yayımlanmamış veya artık bulunamıyor.',409:'Başka bir cihaz yeni sürüm kaydetti. Tekrar eşitleyin.',
        413:'Çalışma alanı sunucu sınırını aşıyor. Veriler silinmedi.',400:'Çalışma alanı sunucu tarafından kabul edilmedi.'})[response.status];
      throw Object.assign(Error(error||'Çalışma alanı sunucusuna ulaşılamadı.'),{status:response.status});
    }
    return response.json();
  }
  function enter(next,rev,time) {
    switching=true;
    try {
      saveTab({data:next,revision:rev,at:time});
      const url=new URL(location.href);
      url.searchParams.delete('hesap');
      location.replace(url.href);
    } catch (error) {
      switching=false;
      throw error;
    }
  }
  function merge(original,ours,theirs) {
    if (eq(ours,theirs) || eq(ours,original)) return {value:theirs};
    if (eq(theirs,original)) return {value:ours};
    if (!object(original) || !object(ours) || !object(theirs)) return {conflict:true};
    const value=Object.create(null);
    for (const key of new Set([...Object.keys(original),...Object.keys(ours),...Object.keys(theirs)])) {
      const next=merge(original[key],ours[key],theirs[key]);
      if (next.conflict) return next;
      if (next.value!==undefined) value[key]=next.value;
    }
    return {value};
  }
  function combine(remote) {
    const result=Object.create(null);
    for (const key of new Set([...Object.keys(base),...Object.keys(data),...Object.keys(remote)])) {
      const before=base[key], local=data[key], next=remote[key];
      if (local===next || local===before) { if (next!==undefined) result[key]=next; }
      else if (next===before) { if(local!==undefined) result[key]=local; }
      else if (key===chartKey && before && local && next) {
        const merged=merge(JSON.parse(before),JSON.parse(local),JSON.parse(next));
        if (merged.conflict) return null;
        result[key]=JSON.stringify(merged.value);
      } else return null;
    }
    return result;
  }
  async function sync(mode='auto',version) {
    if (!identity || busy || switching) return;
    busy=true;
    const current=identity;
    try {
      if (mode==='history') {
        history=(await request('workspaceHistory')).versions;
        render();
        return;
      }
      const head=await request('workspaceGet',active()?{revision}:{});
      if (identity!==current) return;
      revision=active()?revision:head.revision;
      if (!active()) {
        if (head.revision) {
          if (mode==='seed') status='Bulutta bir çalışma alanı var. İlk kopya önceki sürümün üzerine yazılmaz.';
          else if (mode==='open') enter(clean(head.data),head.revision,head.at);
          else status='Bulut çalışma alanınız hazır. Bu cihazda açabilirsiniz.';
        } else if (mode==='seed') {
          const seed=deviceSeed();
          const saved=await request('workspaceSave',{revision:0,data:seed});
          enter(seed,saved.revision,saved.at);
        } else status='Önce ana bilgisayarınızdan çalışma alanını buluta kopyalayın.';
        return;
      }
      const remote=head.revision===revision ? base : clean(head.data);
      const changed=head.revision!==revision;
      const merged=changed?combine(remote):{...data};
      if (mode==='restore') {
        await request('workspaceRestore',{revision:head.revision,version});
        const answer=await request('workspaceGet');
        enter(clean(answer.data),answer.revision,answer.at);
        return;
      }
      if (changed && mode!=='apply' && mode!=='use-cloud' && mode!=='use-device' &&
          !(mode==='auto' && merged && !document.hidden && Date.now()-lastEdit>=15000 && idle())) {
        pending=merged?'changes':'conflict';
        status=merged?'Diğer cihazda yeni değişiklikler var. Grafiği yenileyerek uygulayın.'
          :'Aynı kayıt iki cihazda değişti. Bir sürüm seçene kadar ikisi de korunuyor.';
        return;
      }
      if (mode==='use-cloud' && changed) { enter(remote,head.revision,head.at); return; }
      const next=mode==='use-device' ? {...data} : merged;
      if (!next) {
        pending='conflict';
        status='Aynı kayıt iki cihazda değişti. Bir sürüm seçin.';
        return;
      }
      // Persist exactly what was sent. Edits made while saving remain dirty.
      const saved=equalMaps(next,remote)?head:await request('workspaceSave',{revision:head.revision,data:next});
      if (identity!==current) return;
      if (changed && !equalMaps(next,data) && mode!=='use-device') {
        // Do not reload over a new edit made while awaiting the server.
        const during=combine(next);
        if (!during || !equalMaps(during,next)) {
          pending=during?'changes':'conflict';
          status='Eşitleme sırasında bu cihazda yeni bir düzenleme yapıldı. Tekrar eşitleyin.';
          return;
        }
        enter(next,saved.revision,saved.at);
        return;
      }
      base=next;
      revision=saved.revision;
      at=saved.at;
      pending=null;
      saveTab();
      status=dirty()?'Yeni değişiklikler eşitleniyor…':'Cihazlar arasında eşitlendi.';
      if (dirty()) queue(1000);
    } catch (error) {
      if (identity===current) status=error.status || error.message?.startsWith('Çalışma alanı 768')
        ? error.message : 'Eşitleme yapılamadı. Bu sekmedeki değişiklikler korunuyor; yeniden deneyin.';
    } finally { busy=false; render(); }
  }
  function setIdentity(account,session,expired) {
    if (boot && (boot.id!==account.id || boot.handle!==account.handle)) {
      close();
      return;
    }
    if (identity?.id===account.id && identity?.token===session.token) return;
    identity={id:account.id,handle:account.handle,token:session.token,expired};
    sync(active()?'auto':'open');
    clearInterval(checker);
    checker=setInterval(()=>{ if (active() && !document.hidden) sync(); },30000);
  }
  function close() {
    identity=null;
    pending=null;
    history=null;
    status='';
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
  function markup() {
    return `<div class="prof-card" id="accountWorkspaceCard">
      <strong>Bulut çalışma alanı</strong>
      <p class="account-note">Grafik, çizim, yerleşim, izleme listesi, gösterge ve kişisel alarm ayarlarınızı aynı hesapla açın. Eski yerel veriler silinmez.</p>
      <p role="status" class="account-note" id="accountWorkspaceStatus"></p>
      <div class="prof-actions">
        ${active()?'<button class="btn line" type="button" data-cloud-sync="apply">Şimdi eşitle</button><button class="btn line" type="button" data-cloud-sync="history">Sürüm geçmişi</button>'
        :'<button class="btn line" type="button" data-cloud-sync="open">Buluttaki alanı aç</button><button class="btn line" type="button" data-cloud-sync="seed">Bu cihazdan ilk kopyayı oluştur</button>'}
        <button class="btn line" type="button" data-cloud-sync="use-cloud" hidden>Buluttaki sürümü kullan</button>
        <button class="btn line" type="button" data-cloud-sync="use-device" hidden>Bu cihazdaki sürümü gönder</button>
      </div>
      <div class="prof-actions" id="accountWorkspaceHistory"></div>
    </div>`;
  }
  function render() {
    const card=document.getElementById('accountWorkspaceCard');
    if (!card) return;
    card.querySelector('#accountWorkspaceStatus').textContent=status||'Bağlantı denetleniyor…';
    for (const el of card.querySelectorAll('[data-cloud-sync]')) el.disabled=busy||switching;
    for (const mode of ['use-cloud','use-device']) card.querySelector('[data-cloud-sync="'+mode+'"]').hidden=pending!=='conflict';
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
    const warning={
      seed:'Bu tarayıcıdaki çalışma alanı kopyalanacak. Eski kayıtlar silinmeyecek. Devam edilsin mi?',
      'use-cloud':'Bu sekmedeki eşitlenmemiş değişiklikler bırakılıp buluttaki sürüm mü açılsın?',
      'use-device':'Bu sekmedeki sürüm buluta gönderilsin mi? Önceki bulut sürümü geçmişte kalır.',
      restore:'Bu sürüm buluta geri yüklensin mi? Eşitlenmemiş sekme değişiklikleri bırakılır.'
    }[mode];
    if (!warning || confirm(warning)) sync(mode, Number(version));
  }
  window.addEventListener('beforeunload',event=>{
    if (dirty() && !switching) { event.preventDefault(); event.returnValue=true; }
  });
  window.addEventListener('pagehide',()=>{ if (active() && !switching) try { saveTab(); } catch {} });
  window.addEventListener('online',()=>{ if (active()) sync(); });
  document.addEventListener('visibilitychange',()=>{
    if (active() && !document.hidden) sync();
    if (active() && document.hidden && !switching) try { saveTab(); } catch {}
  });
  return {storage,layoutsKey,active,dirty,markup,render,control,setIdentity,close,canApplyAutomatically(check){ idle=check; },
    legacy(holder) {
      if (!holder) return;
      legacy=JSON.stringify({layouts:holder.layouts,activeLayoutId:holder.activeLayoutId,autoSync:holder.autoSync});
    }};
})();

import {previewRev,frameForMs} from './rev-chart-preview.mjs?v=20261229-2';
import {loadBacktest,saveBacktest} from './rev-czf-backtest-store.mjs?v=1';
import {revCzfEvents} from './cloudflare/rev-czf-generated.mjs?v=202612280050-revbot';
import {create,apply,mark,history,closeMarket,tp1Ratio} from './rev-czf-bot-engine.mjs?v=20261229-labels';
import {historicalFunding as readHistoricalFunding} from './rev-czf-funding.mjs?v=1';
const root=globalThis,$=id=>document.getElementById(id),host=()=>root.__pcIctHost?.(),S=()=>root.PusulaBotScope,P=()=>root.PusulaBotSettingsPolicy,V=()=>root.PusulaBotSettingsView;
const paperDraft=(x={})=>{const cash=x.cash==null||x.cash===''?1000:x.cash;return {...x,cash,available:x.available==null||x.available===''?Math.min(1000,Number(cash)):x.available};};
const KEY='rev',D=86400000,H=3600000,frames=['15m','30m','1h','2h','4h','6h','12h','1d'];
const width=tf=>tf==='1d'?D:tf.endsWith('h')?parseInt(tf)*H:parseInt(tf)*60000;
const selected=p=>p.frame==='all'?frames:[p.frame],fmtTf=tf=>tf==='1d'?'D':String(width(tf)/60000);
const key=(s,t)=>s+'|'+t, boundary=(tf,t=Date.now())=>Math.floor(t/width(tf))*width(tf);
async function tape(symbol,tf,from,to,signal,onProgress){
 const step=width(tf),out=[];let cursor=from;
 while(cursor<to){const before=cursor;if(signal?.aborted)throw Error('İptal');const a=await host().request('/klines',{symbol,interval:tf,startTime:cursor,endTime:to-1,limit:1000},signal);if(!Array.isArray(a)||!a.length)throw Error(symbol+' eksik mum verisi.');
  for(const r of a){const t=+r[0];if(t<cursor||t>=to)continue;if(t!==cursor||+r[6]!==t+step-1)throw Error(symbol+' eksik veya kapanmamış mum.');out.push({openTime:t,closeTime:t+step,open:+r[1],high:+r[2],low:+r[3],close:+r[4],volume:+r[5]});cursor=t+step;}
  if(cursor<=before||cursor!==from+out.length*step||cursor<to&&a.length<1000)throw Error(symbol+' eksik mum verisi.');onProgress?.((cursor-from)/(to-from));
 }return out;
}
function download(name,headers,rows){if(typeof root.__pcBuildXlsxBlob!=='function')throw Error('Excel dışa aktarma modülü hazır değil.');const url=URL.createObjectURL(root.__pcBuildXlsxBlob('İşlemler',headers,rows));const a=document.createElement('a');a.href=url;a.download=name+'.xlsx';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function mount(){
 if(!root.__pcUnifiedSettingsEnabled||$('revBotCard')||!$('scBotRows')||!S()||!P()||!V())return;
 const card=document.createElement('section');card.id='revBotCard';card.className='radar-bot research-bot-card pc-summary-card';card.innerHTML='<div class="radar-bot-head"><div class="radar-bot-titleline"><span class="radar-bot-emblem" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 18l6-6 5 5 7-11M15 6h6v6M3 6h6v6"/></svg></span><strong class="radar-bot-name">RBB-CZF Bot</strong><span id="revBadge" class="pc-summary-state">Kapalı</span><button type="button" id="revSettings" class="research-bot-settings" aria-expanded="false">Ayarlar</button></div><div class="pc-bot-summary"><span>Açık <b id="revOpen">0</b></span><span>Kapalı <b id="revClosed">0</b></span><span>LONG <b id="revLong">0</b></span><span>SHORT <b id="revShort">0</b></span><span>Net K/Z <b id="revNet">0</b></span></div></div><div class="radar-bot-body"><div id="revBody" class="sc-ai-perf-panel" hidden><div class="alfa-scope-bar" hidden></div><p id="revStatus" role="status">Hazır. Gerçek emir yok.</p><button id="revStop" type="button" hidden disabled>Durdur</button><button id="revNew" type="button" hidden disabled>Oturumu arşivle</button></div></div>';
 const deviceBar=document.createElement('div');deviceBar.id='revDeviceStatus';deviceBar.className='sc-ai-perf-sub';deviceBar.setAttribute('role','status');
 deviceBar.style.cssText='display:grid;gap:3px;margin:6px 0 0;font-size:11px;overflow-wrap:anywhere;color:var(--bot-card-head-ink,var(--fg))';
 for(const [kind,label] of [['desktop','Bilgisayar'],['mobile','Mobil']]){const row=document.createElement('div');row.dataset.revDevice=kind;row.textContent=label+': Durum bekleniyor';deviceBar.append(row);}
 card.querySelector('.radar-bot-head').append(deviceBar);
 $('scBotRows').insertBefore(card,$('scBotRows').querySelector('#scAiBridgeBtn')||null);
 const mountedOwner=root.__pcPaperContext?.()?.owner||null;
 // The actual Kraken engine is a single account-scoped server session, not
 // the per-browser Binance simulator. Never mirror it by starting a local bot.
 const cloudApi=root.PusulaAccountWorkspace;
 let cloudCard=null;
 const renderCloudRadar=()=>{
  if(!cloudCard?.isConnected)return;
  const data=cloudApi?.readSpotState?.(),p=data?.session;
  const label=data?.error?'Bağlantı bekleniyor':p?.state==='running'?(p.error?'Bulut açık · veri bekliyor':'Açık · Bulut'):p?.state==='blocked'?'Veri bekleniyor':p?.state==='paused'?'Durduruldu':data?.busy?'Bulut okunuyor':'Kapalı';
  cloudCard.querySelector('[data-cloud-badge]').textContent=label;
  const rows=p?.history||[],open=rows.filter(r=>r.status==='open'),closed=rows.filter(r=>r.status==='closed');
  for(const [key,val] of Object.entries({open:p?open.length:'—',closed:p?closed.length:'—',long:p?open.filter(r=>r.side==='LONG').length:'—',short:p?open.filter(r=>r.side==='SHORT').length:'—',net:p?(Number(p.equity)-Number(p.policy?.cash)).toFixed(2)+' USDT':'—'}))cloudCard.querySelector('[data-cloud-count="'+key+'"]').textContent=val;
 };
 if(mountedOwner&&cloudApi?.spotMarkup){
  cloudCard=document.createElement('section');cloudCard.id='revCloudBotCard';cloudCard.className='radar-bot research-bot-card pc-summary-card';
  cloudCard.innerHTML='<div class="radar-bot-head"><div class="radar-bot-titleline"><strong class="radar-bot-name">RBB-CZF · Bulut Botu</strong><span class="pc-summary-state" data-cloud-badge>Bulut okunuyor</span><button type="button" id="cloudRadarSettings" class="research-bot-settings" aria-expanded="false">Ayarlar</button></div><div class="pc-bot-summary"><span>Açık <b data-cloud-count="open">—</b></span><span>Kapalı <b data-cloud-count="closed">—</b></span><span>LONG <b data-cloud-count="long">—</b></span><span>SHORT <b data-cloud-count="short">—</b></span><span>Net K/Z <b data-cloud-count="net">—</b></span></div></div>'+cloudApi.spotMarkup(true);
  card.before(cloudCard);
  const cloudPanel=cloudCard.querySelector('[data-spot-panel]'),cloudSettings=cloudCard.querySelector('#cloudRadarSettings');
  cloudPanel.querySelector(':scope > summary').hidden=true;
  cloudSettings.addEventListener('click',()=>{
   const opened=!cloudPanel.open;cloudPanel.open=opened;
   cloudCard.classList.toggle('side-bot-open',opened);
   cloudSettings.setAttribute('aria-expanded',String(opened));
   if(opened){cloudApi.renderSpot?.();void cloudApi.spotControl('status',cloudPanel);}
  });
  cloudCard.addEventListener('click',e=>{const btn=e.target.closest('[data-cloud-spot]');if(btn&&!btn.disabled)void cloudApi.spotControl(btn.dataset.cloudSpot,btn.closest('[data-spot-panel]'));});
  root.addEventListener('pusula-spot-paper-state',renderCloudRadar);
  // Legacy paper accounts/positions remain available; they are not cloud fills.
  card.querySelector('.radar-bot-name').textContent='RBB-CZF · Eski yerel Binance kayıtları';
  cloudApi.renderSpot?.();void cloudApi.spotControl('status',cloudCard.querySelector('[data-spot-panel]'));
 }
 const runtime=root.PusulaPaperRuntime.create('rev-czf'),storage=runtime.dataStorage,store='pc-unified-card-v3:rev';
 let old=runtime.load(),state=old?.state??null,archives=old?.archives??[],symbols=old?.symbols??[],anchors=old?.anchors??{},draft=paperDraft({scope:'current',frame:'1d',strategy:'rev75',cash:1000,available:1000});try{draft=paperDraft(JSON.parse(storage.getItem(store)||'null')||draft);}catch{}
 let running=false,busy=false,testRunning=false,controller=null,timer=null,serial=0,view=null,result=loadBacktest(storage),message=result?result.message+' · Kayıtlı geçmiş test ('+result.from+' – '+result.to+' · sürüm '+result.strategyVersion+').':'Hazır. Gerçek emir yok.',saved=false;const cache=new Map(),prices={};
 let chartSavedPolicy=draft._saved===true?{...draft}:state?.policy??null;
 let deviceStates={},deviceLoaded=false,deviceBusy=false,deviceAgain=false,deviceWarning='',lastDeviceReport='',lastDeviceReportAt=0;
 const cloud=()=>root.PusulaAccountWorkspace;
 const ownKind=()=>root.__pcPaperContext?.()?.mobile?'mobile':'desktop';
 const localDeviceReport=()=>{
  if(!state||!runtime.isCurrent()||!runtime.canStop()||!Number.isSafeInteger(state.sessionStart))return null;
  const p=state.policy,ps=Object.values(state.positions||{});
  return {phase:running?'running':runtime.wasActive()?'waiting':'stopped',sessionStart:state.sessionStart,
   symbols:symbols.slice(0,20),frame:p.frame,strategy:p.strategy,leverage:p.leverage,allocation:p.allocation,amount:p.amount,open:ps.length,closed:state.ledger.length,
   long:ps.filter(x=>x.side===1).length,short:ps.filter(x=>x.side===-1).length,
   net:(state.cash-p.cash)+mark({...state},prices).unrealized,cash:state.cash,initialCash:p.cash};
 };
 const remoteDevice=()=>{const kind=ownKind()==='mobile'?'desktop':'mobile',d=deviceStates[kind];return d&&d.phase!=='stopped'&&Date.now()-d.at>=45000?{...d,phase:'stale',fresh:false}:d;};
 function renderDeviceStatus(){
  if(!card.isConnected)return;
  const other=remoteDevice();
  $('revBadge').textContent=running||other?.phase==='running'?'Açık':other?.phase==='waiting'||other?.phase==='stale'||(!deviceLoaded&&root.__pcPaperContext?.()?.owner)?'Bekliyor':'Kapalı';
  for(const [kind,label] of [['desktop','Bilgisayar'],['mobile','Mobil']]){
   const row=deviceBar.querySelector('[data-rev-device="'+kind+'"]');
   const own=kind===ownKind(),d=own?localDeviceReport()||deviceStates[kind]:remoteDevice();
   if(!d){row.textContent=label+': '+(own?'Kapalı':deviceWarning||(!root.__pcPaperContext?.()?.owner?'Aynı bulut hesabı gerekli':'Henüz oturum bildirimi yok'));continue;}
   const phase=d.phase==='running'?'Çalışıyor':d.phase==='waiting'?'Bekliyor':d.phase==='stopped'?'Durdu':'Son kayıt · güncel değil';
   const money=n=>Number(n).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
   row.textContent=label+(own?' (bu cihaz)':'')+': '+phase+' · '+d.symbols.join(', ')+' · '+d.frame+' · TP %'+Math.round(tp1Ratio(d.strategy)*100)+(d.leverage?' · '+d.leverage+'×':'')+(d.amount?' · '+(d.allocation==='percent'?'%'+d.amount:d.amount+' USDT'):'')+' · Açık '+d.open+' (L '+d.long+'/S '+d.short+') · Kapalı '+d.closed+' · Net '+money(d.net)+' USDT';
   row.title='Başlangıç kasa '+money(d.initialCash)+' USDT · Son kasa '+money(d.cash)+' USDT'+(!own&&d.at?' · Son bildirim '+new Date(d.at).toLocaleString('tr-TR'):'');
  }
  root.PusulaPremiumBotSummary?.refreshAll();
 }
 async function syncDeviceStatus(force=false){
  if(!card.isConnected)return;
  const c=cloud();if(!c?.revRuntime||!root.__pcPaperContext?.()?.owner||!runtime.isCurrent()){deviceStates={};deviceLoaded=false;renderDeviceStatus();return;}
  if(deviceBusy){if(force)deviceAgain=true;return;}
  const owner=root.__pcPaperContext().owner,report=localDeviceReport(),sig=report?JSON.stringify(report):'';
  const publish=report&&(sig!==lastDeviceReport||Date.now()-lastDeviceReportAt>=15000);
  if(document.hidden&&!publish&&!force)return;
  deviceBusy=true;
  try{const reply=await c.revRuntime(publish?{kind:ownKind(),report}:{});if(root.__pcPaperContext?.()?.owner!==owner||!runtime.isCurrent())return;
   if(!reply?.states)throw Error('Bulut durumu doğrulanamadı');
   deviceStates=reply.states;deviceLoaded=true;
   if(publish){lastDeviceReport=sig;lastDeviceReportAt=Date.now();}
   deviceWarning='';
  }catch(e){if(root.__pcPaperContext?.()?.owner===owner){
   deviceWarning='Bulut durum bilgisi bekleniyor';
   // A rejected report must not prevent us reading the other device.
   if(publish)try{const reply=await c.revRuntime({});if(reply?.states&&root.__pcPaperContext?.()?.owner===owner&&runtime.isCurrent()){deviceStates=reply.states;deviceLoaded=true;}}catch{}
  }}
  finally{deviceBusy=false;if(root.__pcPaperContext?.()?.owner===owner)renderDeviceStatus();if(deviceAgain){deviceAgain=false;void syncDeviceStatus(true);}}
 }
 root.__pcRevBotChartPolicy=()=>{const p=runtime.isCurrent()?(running?state?.policy:chartSavedPolicy):null;return {tp1:Math.round(100*tp1Ratio(['rev25','rev50','rev75'].includes(p?.strategy)?p.strategy:'rev75')),saved:!!p};};
 // Actual records remain authoritative; this hook provides read-only historical data.
 root.__pcRevChartActualRows=()=>runtime.isCurrent()?localRows():[];
 root.__pcRevChartCoverage=(symbol,ms)=>{
  const plain=String(symbol||'').replace(/\.P$/,''),tf=frameForMs(ms),out=[];
  if(!runtime.isCurrent()||!tf)return out;
  const hit=result&&(result.symbols?.includes(plain)&&result.frames?.includes(tf)||result.rows?.some(r=>r.symbol===plain&&r.frame===tf));
  if(hit){const a=Date.parse(result.from+'T00:00:00Z'),b=Date.parse(result.to+'T00:00:00Z')+D;if(Number.isFinite(a)&&b>a)out.push([a,Math.min(b,result.completedAt)]);}
  if(state&&symbols.includes(plain)&&selected(state.policy).includes(tf)&&Number.isFinite(state.sessionStart))out.push([state.sessionStart,Math.max(state.sessionStart,state.boundaries?.[key(plain,tf)]??state.sessionStart)]);
  return out;
 };
 const previewCache=new Map();
 root.__pcRevChartPreview=(e)=>{
  const p=runtime.isCurrent()?(running?state?.policy:chartSavedPolicy):null,ms=Number(e.curTf?.ms),symbol=e.curSym?.s;
  if(!p||e.curSym?.src!=='bnf'||!frameForMs(ms)||!e.bars?.length)return null;
  const a=e.bars[0],last=e.bars.findLast(b=>b.confirmed!==false&&(b.closeTime??b.t+ms)<=Date.now());
  if(!last)return null;
  const id=JSON.stringify([symbol,ms,a.t,last.t,last.o,last.h,last.l,last.c,last.v,e.bars.length,P().normalize(p)]);
  if(previewCache.has(id))return previewCache.get(id).rows;
  const item={rows:null};previewCache.set(id,item);while(previewCache.size>3)previewCache.delete(previewCache.keys().next().value);
  const closed=e.bars.slice(0,e.bars.indexOf(last)+1);
  setTimeout(async()=>{try{item.rows=await previewRev({bars:closed,ms,symbol,policy:P().normalize(p)});}catch{item.rows=[];}if(runtime.isCurrent())host()?.sched?.();},0);
  return null;
 };
 const signature=p=>JSON.stringify(P().normalize(p)),persist=()=>runtime.save({state,archives,symbols,anchors},running);
 function setMessage(text){message=text;if(!card.isConnected)return;$('revStatus').textContent=text;view?.refresh();}
 function requireSave(){saved=false;try{storage.setItem(store,JSON.stringify({...draft,_saved:false}));}catch{}}
 function validated(){const p=P().normalize(draft);if(!p.scope)throw Error('Liste/parite seçiniz.');if(!p.frame)throw Error('Zaman dilimini seçiniz.');if(!['rev25','rev50','rev75'].includes(p.strategy))throw Error('Strateji seçiniz.');if(!p.leverage)throw Error('Kaldıraç seçiniz.');if(!p.allocation)throw Error('BAKİYE PAYINI SEÇİNİZ');if(!p.amount)throw Error('MİKTARI GİRİNİZ');if(!p.cash)throw Error('KASA BAKİYESİNİ GİRİNİZ');if(p.available==null)throw Error('KULLANILABİLİR BAKİYEYİ GİRİNİZ');create(p);if(P().estimate(p).insufficient)throw Error('İşlem tutarı kullanılabilir bakiyeyi aşıyor.');return p;}
 const localRows=()=>[...archives,...(state?history(state):[])];
 const rows=()=>{const synced=(root.__pcRadarSummaryRows?.()||[]).filter(r=>r.botTag==='REV-CZF');let me='';try{me=localStorage.getItem('pusula.research-paper.device.v1')||'';}catch{}
  const ownRows=synced.filter(r=>me&&String(r.id||'').startsWith('research:rev:'+me+':'));
  const seen=new Set(ownRows.map(r=>String(r.id).split(':card3:').at(-1)));
  return [...synced,...localRows().filter(r=>!seen.has(encodeURIComponent(String(r.id))))].sort((a,b)=>(b.exitAt??b.t??b.entryAt)-(a.exitAt??a.t??a.entryAt));};
 function refresh(){if(!card.isConnected)return;const ps=Object.values(state?.positions||{});$('revBadge').textContent=running?'Açık':'Kapalı';$('revOpen').textContent=ps.length;$('revClosed').textContent=rows().filter(p=>p.status==='closed').length;$('revLong').textContent=ps.filter(p=>p.side===1).length;$('revShort').textContent=ps.filter(p=>p.side===-1).length;$('revNet').textContent=(state?(state.cash-state.policy.cash)+mark(state,prices).unrealized:0).toFixed(2)+' USDT';$('revStop').disabled=!running&&!busy;$('revNew').disabled=running||busy||!state||ps.length>0;
  const mapped=state?{ledger:state.ledger.map(p=>({...p,tf:p.frame,cardPolicy:true})),openPositions:ps.map(p=>({...p,tf:p.frame,cardPolicy:true,mark:prices[key(p.symbol,p.frame)]??p.entry}))}:null;
  root.__pcResearchBotResult?.(KEY,mapped,false);
  if(mapped&&runtime.isCurrent()&&Number.isSafeInteger(state.sessionStart))root.__pcSyncResearchJournal?.(KEY,mapped,state.sessionStart);
  view?.refresh();renderDeviceStatus();void syncDeviceStatus(true);}
 function stop(){serial++;controller?.abort();controller=null;clearInterval(timer);timer=null;running=false;busy=false;requireSave();if(!persist())setMessage('Oturum durduruldu; kayıt doğrulanamadı.');else setMessage('Durduruldu. Yeni işlemler açılmayacak; kayıtlar korundu.');runtime.unlock();refresh();}
 async function getLatest(symbol,tf,end,signal){const k=key(symbol,tf),old=cache.get(k),start=anchors[k];if(!Number.isSafeInteger(start)||end<=start)throw Error('RBB-CZF başlangıç verisi eksik.');const from=old?.at(-1)?.closeTime??start;const a=[...(old||[]),...(from<end?await tape(symbol,tf,from,end,signal):[])];cache.set(k,a);return revCzfEvents(a,fmtTf(tf),symbol+'.P').at(-1);}
 async function tick(){if(!running||busy||!state)return;const token=++serial;busy=true;controller=new AbortController();const signal=controller.signal;try{
  const tasks=symbols.flatMap(symbol=>selected(state.policy).map(tf=>({symbol,tf,end:boundary(tf)}))).filter(x=>x.end>(state.boundaries[key(x.symbol,x.tf)]??0));
  if(!tasks.length)return;let done=0;for(const x of tasks){if(token!==serial||signal.aborted)return;const k=key(x.symbol,x.tf),prev=state.boundaries[k],event=await getLatest(x.symbol,x.tf,x.end,signal);if(event.at!==x.end)throw Error('Güncel kapanış doğrulanamadı.');
   const p=state.positions[k],needs=!!p||!!event.entry,market=needs?await root.PusulaPaperMarketCloseData.fetchData(host(),[x.symbol],prev,signal):{now:Date.now(),quotes:{},funding:{}};
   if(token!==serial||!runtime.isCurrent()||signal.aborted)return;
   // No replay entries during downtime; only the latest closed candle may be considered.
   const timely=market.now-x.end<=Math.min(width(x.tf),90000)&&x.end-prev===width(x.tf);
   const before=state,n=apply(state,{symbol:x.symbol,frame:x.tf,event,quote:market.quotes[x.symbol],funding:market.funding[x.symbol]||[],now:market.now,allowEntry:timely,reconnect:!timely});prices[k]=event.price;state=n;if(!persist()){state=before;throw Error('Oturum kaydedilemedi.');}
   setMessage('Gerçek USD-M kapanışları: '+(++done)+'/'+tasks.length);refresh();
  }
 }catch(e){if(token===serial){setMessage('Veri bekleniyor: '+e.message);refresh();}}finally{if(token===serial){busy=false;controller=null;view?.refresh();}}}
 function begin({auto=false}={}){try{if(auto&&!state)return false;const p=auto?state.policy:validated();if(!auto&&!saved)throw Error('ÖNCE AYARLARI DÜZENLEYEREK KAYDETE BASINIZ');
  if(state&&signature(state.policy)!==signature(p)){if(Object.keys(state.positions).length)throw Error('Açık RBB-CZF işlemleri korunuyor; önce marketten kapatın.');archives.push(...history(state));state=null;}
  if(!state){symbols=S().resolve(host(),p.scope,{radar:$('scan-bar-list')?.value||'',max:20});state=create(p);state.sessionStart=Date.now();anchors={};for(const symbol of symbols)for(const tf of selected(p)){const end=boundary(tf);state.boundaries[key(symbol,tf)]=end;anchors[key(symbol,tf)]=end-500*width(tf);}}
  running=true;requireSave();if(!persist()){running=false;throw Error('Oturum kaydedilemedi.');}timer=setInterval(tick,15000);setMessage('İlk yeni kapanmış mum bekleniyor. Geçmişe giriş yok.');refresh();void tick();return true;
 }catch(e){setMessage(e.message);return false;}}
 async function marketClose(){if(testRunning)throw Error('Önce geçmiş testi durdurun.');if(!runtime.canStop())throw Error('Bot başka sekmede çalışıyor olabilir.');stop();if(!state||!Object.keys(state.positions).length)return;await new Promise(resolve=>setTimeout(resolve,0));
  await runtime.withStoppedLock(async verify=>{const previous=state,ps=Object.values(state.positions),since=Math.min(...ps.map(p=>state.boundaries[key(p.symbol,p.frame)]??p.entryAt));const data=await root.PusulaPaperMarketCloseData.fetchData(host(),ps.map(p=>p.symbol),since,null);verify();const n=closeMarket(state,data);state=n;if(!persist()){state=previous;throw Error('Kapanış kaydedilemedi.');}setMessage('Açık RBB-CZF işlemleri market fiyatından kapatıldı; bot durdu.');});refresh();}
 async function backtest({from,to}){const p=validated(),syms=S().resolve(host(),p.scope,{radar:$('scan-bar-list')?.value||'',max:20}),a=Date.parse(from+'T00:00:00Z'),z=Math.min(Date.parse(to+'T00:00:00Z')+D,Date.now());if(!(z>a)||syms.length*selected(p).reduce((n,tf)=>n+(z-a)/width(tf)+500,0)>60000)throw Error('Geçerli ve en fazla 60.000 mumluk geçmiş aralık seçin.');
 testRunning=true;controller=new AbortController();const signal=controller.signal;const frames=selected(p),total=syms.length*(1+frames.length);let done=0,proxyCount=0;
 const progress=(symbol,tf,phase,part=0)=>setMessage('Test başlatıldı · '+symbol+' · '+tf+' · '+phase+' · %'+Math.min(99,Math.floor(80*(done+part)/total)));
 setMessage('Test başlatıldı · %0 · '+syms.length+' parite / '+frames.length+' zaman dilimi.');
 try{const events=[],fund={};for(const symbol of syms){if(signal.aborted)throw Error('İptal');progress(symbol,'fonlama','Veri okunuyor');const rates=await readHistoricalFunding((route,q,sig)=>host().request(route,q,sig),symbol,a,z,signal,(part,phase)=>progress(symbol,'fonlama',phase,part));fund[symbol]=rates.rows;proxyCount+=rates.proxyCount;done++;
  for(const tf of frames){if(signal.aborted)throw Error('İptal');const first=boundary(tf,a),end=boundary(tf,z);progress(symbol,tf,'Mumlar okunuyor');const t=await tape(symbol,tf,first-500*width(tf),end,signal,q=>progress(symbol,tf,'Mumlar okunuyor',q));
   progress(symbol,tf,'Sinyaller hesaplanıyor',1);events.push(...revCzfEvents(t,fmtTf(tf),symbol+'.P').filter(e=>e.at>a).map(event=>({symbol,frame:tf,event})));done++;}}
 let s=create(p),px={};events.sort((x,y)=>x.event.at-y.event.at||x.symbol.localeCompare(y.symbol)||x.frame.localeCompare(y.frame));
 const n=events.length;for(let i=0;i<n;i++){if(signal.aborted)throw Error('İptal');const x=events[i];if(i%Math.max(1,Math.floor(n/100))===0){setMessage('Test başlatıldı · '+x.symbol+' · '+x.frame+' · İşlemler hesaplanıyor · %'+(80+Math.min(19,Math.floor(20*i/n))));await new Promise(r=>setTimeout(r,0));if(signal.aborted)throw Error('İptal');}s=apply(s,{...x,funding:fund[x.symbol],historical:true});px[key(x.symbol,x.frame)]=x.event.price;mark(s,px);}
 const m=mark(s,px),summary='Geçmiş test tamamlandı · %100 · '+s.ledger.length+' kapanan · Başlangıç '+p.cash.toFixed(2)+' USDT · Kasa '+s.cash.toFixed(2)+' USDT · Açık K/Z '+m.unrealized.toFixed(2)+' USDT · Toplam '+m.equity.toFixed(2)+' USDT · Net '+(m.equity-p.cash).toFixed(2)+' USDT (%'+((m.equity/p.cash-1)*100).toFixed(2)+') · Varsayımsal, maliyetler dahil.'+(proxyCount?' · '+proxyCount+' fonlama mark fiyatı gerçek mark mumu açılışından yaklaşık tamamlandı.':'');
 result={version:1,completedAt:Date.now(),strategyVersion:'202612280050',from,to,symbols:syms,frames,rows:history(s),message:summary};
 const retained=saveBacktest(storage,result);root.__pcOtherBotBacktest?.(KEY,result.rows);setMessage(summary+(retained?'':' · Bu cihazda geçmiş test kalıcı kaydedilemedi; önceki kayıt korundu.'));
 }catch(e){setMessage(signal.aborted?'Geçmiş test durduruldu.':'Geçmiş test tamamlanamadı: '+e.message);if(!signal.aborted)throw e;}finally{testRunning=false;controller=null;view?.refresh();}}

 const capabilities=Object.fromEntries(['scope','frame','strategy','leverage','allocation','amount','cash','available','maxOpen','maxFrame','maxPair','target','stopPct','tp1Stop'].map(x=>[x,true]));
 const adapter={key:KEY,supportsTestCancel:true,summaryContext:()=>{const d=remoteDevice(),active=running||d?.phase==='running'?true:(!deviceLoaded&&root.__pcPaperContext?.()?.owner||d?.phase==='waiting'||d?.phase==='stale')?null:false;const local=running?symbols:(()=>{try{return S().resolve(host(),draft.scope,{radar:$('scan-bar-list')?.value||'',max:20});}catch{return [];}})();return {active,symbols:[...new Set([...local,...(d?.phase==='running'?d.symbols:[])])]};},
 current:()=>({values:running?state.policy:draft,capabilities,scopes:S().cardOptions(host()),strategies:[['rev25','TP1 %25 Kâr Al'],['rev50','TP1 %50 Kâr Al'],['rev75','TP1 %75 Kâr Al']],strategyAll:false,description:message,locked:running||testRunning,canSave:!running&&!testRunning,needsSave:!running&&!saved,canStart:!running&&!busy&&!testRunning&&saved,canStop:running||busy,canBacktest:!running&&!busy&&!testRunning&&saved,canDownloadTest:!!result&&!testRunning,testRunning,canAlarm:true}),
 riskContext:()=>({leverage:1,maxOpen:3,frameCount:selected(draft).length}),set(k,v){if(running||testRunning)throw Error('Önce botu durdurun.');draft={...draft,[k]:v};if(k==='allocation'&&!v)draft.amount=null;requireSave();},
 save(){const p=validated();storage.setItem(store,JSON.stringify({...p,_saved:true}));draft={...p};chartSavedPolicy={...p};saved=true;setMessage('Ayarlar kaydedildi. Başlat etkin.');host()?.sched?.();},start(){if(!saved)throw Error('ÖNCE AYARLARI DÜZENLEYEREK KAYDETE BASINIZ');runtime.start(begin,setMessage);},stop,closeMarket:marketClose,backtest,stopTest:()=>controller?.abort(),downloadTest:()=>download('RBB-CZF-backtest',V().historyHeaders,V().historyTable(result.rows)),history:rows,exportHistory:(h,r)=>download('RBB-CZF-islem-gecmisi',h,r),
 rules:()=>[
'LONG GİRİŞ 1 · RBB: Teyitli pivot dip (varsayılan 5 sol / 5 sağ) kırılır; düşüşten hemen önceki son yeşil mumun fitilden fitile bölgesinin üstü 21 mum içinde kapanışla aşılır. RBB için ek iki mum fiyat teyidi yok.',
'LONG GİRİŞ 2 · NU: Fiyat yeni daha düşük dip yaparken ARSI 14 / TMA 3 önceki teyitli dipten daha yüksek kalır; yeni dip yapamayan ilk kapanmış mumda aday oluşur. LL üstünde doğrudan sinyal; LL altında veya eşitinde aynı mum ya da sonraki üç mumda önceki iki mumun en yüksek seviyesinin üzerinde kapanış gerekir. Aday dibi ihlal edilirse iptal.',
'LONG GİRİŞ 3 · GU: Fiyat daha yüksek dip, ARSI daha düşük dip oluşturur; üç sağ/sol pivot ve en fazla altı mum içinde ARSI yukarı dönüşü gerekir. Sonra NU ile aynı LL ve fiyat teyidi uygulanır. Diğer öncelikli sinyaller yoksa çalışır.',
'LONG GİRİŞ 4 · Yapısal koruma: SHORT yönünde ilk 28 mumda kayıtlı ters dönüş sınırının üzerinde kapanış; 90 mum içinde son teyitli HH üzerine kapanışla geçiş; önceki LL kırılımının gövde sınırına dönüş veya koruyucu stop yön değişimi. Ana RBB önceliklidir.',
'SHORT GİRİŞ 1 · RBB: Teyitli pivot tepe kırılır; yükselişten hemen önceki son kırmızı mumun fitilden fitile bölgesinin altı 21 mum içinde kapanışla aşılır. RBB için ek iki mum fiyat teyidi yok.',
'SHORT GİRİŞ 2 · NU: Fiyat yeni daha yüksek tepe yaparken ARSI 14 / TMA 3 önceki teyitli tepeden daha düşük kalır; yeni tepe yapamayan ilk kapanmış mumda aday oluşur. HH altında doğrudan sinyal; HH üstünde veya eşitinde aynı mum ya da sonraki üç mumda önceki iki mumun en düşük seviyesinin altında kapanış gerekir. Aday tepesi ihlal edilirse iptal.',
'SHORT GİRİŞ 3 · GU: Fiyat daha düşük tepe, ARSI daha yüksek tepe oluşturur; üç sağ/sol pivot ve en fazla altı mum içinde ARSI aşağı dönüşü gerekir. Sonra NU ile aynı HH ve fiyat teyidi uygulanır. Diğer öncelikli sinyaller yoksa çalışır.',
'SHORT GİRİŞ 4 · Yapısal koruma: LONG yönünde ilk 28 mumda kayıtlı ters dönüş sınırının altında kapanış; 90 mum içinde son teyitli LL altına kapanışla geçiş; önceki HH kırılımının gövde sınırına dönüş veya koruyucu stop yön değişimi. Ana RBB önceliklidir.',
'GERÇEK GİRİŞ · İlk sinyal doğrudan. HH üzerinde SHORT adayı veya LL altında LONG adayı geldiğinde mevcut pozisyon korunur; sinyal mumunun fitil sınırı sonraki toplam 6 mum boyunca izlenir. SHORT için sinyal mumunun dibinin altında, LONG için tepesinin üstünde kapanış gelirse mevcut ters pozisyon o mumda kapanır ve yeni pozisyon aynı kapanışta açılır. Kırılım gelmezse aday iptal; kırmızı/yeşil mum tek başına yeterli değildir. HH altında SHORT ve LL üstünde LONG için NU/RBB ve diğer kurallarda ilk uygun renkli kapanış kuralı sürer. Teyit edilmiş GU sinyalinde ek bir mum beklenmez; mevcut altı mumluk dış bölge teyidi ve NU/GU üç mum fiyat teyidi korunur. HH/LL yoksa veya eşitse yalnız sonraki mumun renk teyidi. Koruyucu stop ve TP kuralları ayrı çalışır. NU/GU giriş nedeni etiketidir.',
'RBB bölge filtresi: Son kırmızı mumun üst fitili önceki teyitli HH üzerindeyse SHORT RBB oluşmaz; son yeşil mumun alt fitili önceki teyitli LL altındaysa LONG RBB oluşmaz.',
'TP1 · '+Math.round(100*tp1Ratio((running?state?.policy:draft)?.strategy))+'%: LONG önceki iki mumun en düşük izleme sınırının altında, SHORT en yüksek izleme sınırının üstünde kapanır ve maliyet sonrası kâr varsa gerçekleşir. Kalan pozisyon koruyucu yapı veya gerçek çıkışla kapanır. TP sonrasında aynı yönlü yeni takip çizgisi oluşur ve ters sinyal yoksa, yeterli kasa ile son TP’de kapatılan aynı coin adedi eklenir. Yeni takip sınırı ters yönde kapanışla kırılırsa yalnız eklenen adet kapatılır (kâr veya zarar); LONG ve SHORT simetriktir.',
'KASA · Ayrı sanal kasa; seçili parite, zaman, kaldıraç, miktar ve işlem limitleri uygulanır. MACD yalnız destekleyici; tek başına giriş değildir. Gerçek emir yok.'],info:()=>['USD-M gerçek kapanmış mumlar ve ileri işlemde güncel alış/satış fiyatı. Geçmiş test ile canlı sanal işlemler ayrı.'],renderAlarm:parent=>{if(typeof root.__pcRenderResearchAlarm!=='function')throw Error('RBB-CZF alarmı hazır değil; tekrar açın.');root.__pcRenderResearchAlarm(KEY,parent);},alarm:()=>{const a=$('revChartAlarm');if(!a)throw Error('RBB-CZF alarmı hazır değil.');a.click();}};
 $('revSettings').onclick=()=>{$('revBody').hidden=!$('revBody').hidden;card.classList.toggle('side-bot-open',!$('revBody').hidden);$('revSettings').setAttribute('aria-expanded',String(!$('revBody').hidden));view?.refresh();};$('revStop').onclick=stop;$('revNew').onclick=()=>{if(!runtime.canArchive()||!state||Object.keys(state.positions).length)return;archives.push(...history(state));state=null;symbols=[];anchors={};cache.clear();requireSave();persist();refresh();};
 $('revBody').dataset.pcUnifiedPreview='1';view=V().mount($('revBody'),adapter);
 const detach=runtime.attach({begin,pause:stop,blocked:text=>{setMessage(text);void syncDeviceStatus(true);}});refresh();
 const deviceTimer=setInterval(()=>{if(card.isConnected)void syncDeviceStatus();},15000);
 const onJournal=()=>{if(card.isConnected){view?.refresh();renderDeviceStatus();}};
 const onVisibility=()=>{if(!document.hidden&&card.isConnected)void syncDeviceStatus(true);};
 root.addEventListener('pusula-cloud-test-journal',onJournal);document.addEventListener('visibilitychange',onVisibility);
 if(result)root.__pcOtherBotBacktest?.(KEY,result.rows);
 const onAccount=()=>{
  if(runtime.isCurrent())return;
  deviceStates={};deviceLoaded=false;deviceWarning='';card.hidden=true;result=null;chartSavedPolicy=null;root.__pcOtherBotBacktest?.(KEY,[]);root.__pcResearchBotResult?.(KEY,null,false);
  // A verified identity can arrive with no full chart workspace navigation
  // (journal-only recovery). Replace only this account-scoped view, never copy
  // the previous local engine or its records into a different account.
  const next=root.__pcPaperContext?.()?.owner||null;
  if(next===mountedOwner)return;
  serial++;controller?.abort();clearInterval(timer);detach?.();clearInterval(deviceTimer);
  root.removeEventListener('pusula-cloud-test-journal',onJournal);document.removeEventListener('visibilitychange',onVisibility);root.removeEventListener('pusula-paper-account-ready',onAccount);
  root.removeEventListener('pusula-spot-paper-state',renderCloudRadar);cloudCard?.remove();
  card.remove();queueMicrotask(()=>root.PusulaPaperRuntime.ready(mount));
 };
 root.addEventListener('pusula-paper-account-ready',onAccount);
}
root.PusulaPaperRuntime?.ready(mount);

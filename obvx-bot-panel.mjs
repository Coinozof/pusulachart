import {paint,chartSignals} from './obvx-chart.mjs?v=1';
globalThis.__pcObvxPaint=paint;
globalThis.__pcObvxSignals=chartSignals;
// Single, user-started, device-local simulation. Opening Radar, loading a
// report, selecting a chart or signing in must not start a strategy.
import {STEP,WARMUP} from './obvx-signals.mjs?v=1';
import {create,apply,history,closeMarket} from './obvx-bot-engine.mjs?v=1';
import {FRAME,MARKET,defaults,selectedSymbols,boundary,key,backtest,forwardSignal,requireCoverage} from './obvx-runner.mjs?v=1';

const root=globalThis, $=id=>document.getElementById(id), host=()=>root.__pcIctHost?.();
const KEY='obvx', FORM='pc-unified-card-v3:obvx', REPORT='pc-obvx-backtest-v1';
const settings=root.PusulaBotSettingsView,policy=root.PusulaBotSettingsPolicy;
const capabilities=Object.fromEntries(['scope','allocation','amount','cash','available','maxOpen','maxFrame'].map(x=>[x,true]));
const selected=scope=>selectedSymbols(host(),scope,$('scan-bar-list')?.value||'');
const read=(store,k)=>{try{return JSON.parse(store.getItem(k)||'null');}catch{return null;}};
const fixedProfile={frame:FRAME,strategy:'tzlema',leverage:1,market:MARKET,target:'reverse',maxPair:1};
const rules=[
  'OBV-X · 2 saat. Hacim ve fiyat aralığı penceresi 42, hacim EMA 18, OBV RSI 28. En az 744 ardışık kapanış gerekir.',
  'AL: TZLEMA 50, TZLEMA 100’ü yukarı keser. SAT: aşağı keser. Karar yalnız kapanan mumda verilir.',
  'Aynı yönde ekleme yok. Ters sinyalde tamamı kapanır ve ters yön açılır. Kısmi kâr, stop, DEMA veya ek trend filtresi yok.',
  'Her paritenin kasası ayrıdır. Varsayılan 100 USDT, %100 bileşik, 1×. Bütçeye giriş komisyonu dahildir. Pozisyon sınırları ortak, eşzamanlı sinyaller alfabetik sıradadır.'
];
const info=[
  'Yalnız sanal işlem. Binance USD-M USDT (.P), en fazla 6 parite. Kraken veya spot fiyatı kullanılmaz.',
  'Test aralığı UTC günleridir. Sonraki 2 saatlik mumun açılışında işlem, her yönde %0,10 komisyon ve gerçek fonlama. Kayma varsayımı sıfır; dönem sonunda açık işlemlerin net değerinde tahmini çıkış ücreti düşülür.',
  'İleri deneme bu tarayıcıda çalışır. Kapanıştan sonraki ilk taze alış/satış kotasyonu kullanılır. 90 saniyeyi aşan veya kaçırılan sinyale geriye dönük girilmez. Açık pozisyon korunur; kaçırılan ters sinyalde taze fiyatla yalnız çıkılır.',
  'Kaydet ve Botu Başlat gerekir. Kapatma veya durdurma pozisyon silmez. İşlem geçmişi ileri denemeye, Test İndir yalnız son tamamlanan tarihsel teste aittir.'
];

function download(name,rows,result=null,detail=settings.historyWorkbook(rows,KEY)) {
  if(typeof root.__pcBuildXlsxBlob!=='function')throw Error('Excel modülü hazır değil.');
  const headers=[...detail.headers,'Profil','İlk komisyon','Çıkış komisyonu','Tahmini çıkış ücreti',
    'Fonlama hareketleri (UTC: oran / mark / tutar)','Başlangıç (UTC)','Bitiş hariç (UTC)','Test toplamı (USDT)'];
  const table=detail.rows.map((r,i)=>{
    const p=rows[i],funds=p.fundingEvents?.map(f=>new Date(f.at).toISOString()+': '+f.rate+' / '+f.markPrice+' / '+f.amount).join(' | ');
    return [...r,'OBV-X 2h · TZLEMA 50/100 · 42/18/28',p.entryFee,p.exitFee,p.estimatedExitFee,funds,
      result?.from,result&&new Date(result.end).toISOString(),result?.equity].map(x=>x??null);
  });
  const blob=root.__pcBuildXlsxBlob('İşlemler',headers,table);
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='OBV-X-'+name+'.xlsx';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function mount(){
  if(!root.__pcUnifiedSettingsEnabled||$('obvxBotCard')||!$('scBotRows')||!settings||!policy)return;
  const card=document.createElement('section');
  card.id='obvxBotCard';card.className='radar-bot research-bot-card pc-summary-card';
  card.innerHTML=`
    <div class="radar-bot-head"><div class="radar-bot-titleline">
      <span class="radar-bot-emblem" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 20v-4m5 4V9m6 11v-6m5 6V5M2 8l6-4 7 6 7-8"/></svg></span>
      <strong class="radar-bot-name">OBV-X Bot</strong>
      <span id="obvxBadge" class="pc-summary-state">Kapalı</span>
      <button type="button" id="obvxSettings" class="research-bot-settings" aria-expanded="false" aria-controls="obvxBody">Ayarlar</button>
    </div><div class="pc-bot-summary"></div></div>
    <div class="radar-bot-body"><div id="obvxBody" class="sc-ai-perf-panel" hidden>
      <div class="alfa-scope-bar" hidden></div><p id="obvxStatus" role="status"></p>
      <button id="obvxStop" type="button" hidden disabled>Durdur</button>
      <button id="obvxNew" type="button" hidden disabled>Oturumu arşivle</button>
    </div></div>`;
  $('scBotRows').insertBefore(card,$('scBotRows').querySelector('#scAiBridgeBtn')||null);
  const runtime=root.PusulaPaperRuntime.create(KEY),storage=runtime.dataStorage,old=runtime.load();
  let state=old?.state??null,archives=old?.archives??[],draft={...defaults,...read(storage,FORM),...fixedProfile};
  const stored=read(storage,REPORT),cache=new Map();
  let result=stored?.version===1&&Number.isSafeInteger(stored.end)&&Array.isArray(stored.rows)&&stored.rows.every(r=>r?.botTag==='OBV-X'&&r.backtest)?stored:null;
  let message=state?'Kayıtlı sanal oturum duruyor. Yeniden başlatmak için ayarları kaydedin.':
    result?'Kayıtlı test · '+result.summary:'Kapanmış 2 saatlik mumlar · Sanal işlem. Önce ayarları kaydedin.';
  let view,running=false,starting=false,closing=false,saved=null,timer,scan,test,quotes={},waiting=false;
  const active=()=>running||starting||closing||!!test;
  const current=()=>runtime.isCurrent()&&!card.hidden;
  const status=text=>{message=text;$('obvxStatus').textContent=text;view?.refresh();};
  const marks=()=>Object.fromEntries(Object.entries(quotes)
    .filter(([,q])=>Date.now()-q.at>=0&&Date.now()-q.at<=60000).map(([k,q])=>[k,q.price]));
  const suspended=()=>navigator.onLine===false||document.hidden&&root.__pcPaperContext?.()?.mobile;
  const checkpoint=(s=state,a=archives)=>runtime.save({state:s,archives:a},false);
  const checked=()=>{
    if(!saved)throw Error('ÖNCE AYARLARI DÜZENLEYEREK KAYDETE BASINIZ');
    if(!current()||!runtime.canStop())throw Error('Profil veya oturum değişti. Sayfayı yenileyin.');
    if(JSON.stringify(selected(draft.scope))!==JSON.stringify(saved.symbols))
      throw Error('Seçili pariteler değişti. Kontrol edip yeniden kaydedin.');
    return saved;
  };

  function rows(){
    if(!current())return [];
    const synced=(root.__pcRadarSummaryRows?.()||[]).filter(r=>r.botTag==='OBV-X'&&r.researchPaper);
    const own=[...archives,...(state?history(state,marks()):[])];
    let device;try{device=localStorage.getItem('pusula.research-paper.device.v1');}catch{}
    const remote=new Map(synced.filter(r=>device&&r.id.startsWith('research:obvx:'+device+':'))
      .map(r=>[r.id.split(':card3:').at(-1),r]));
    const result=new Map(synced.map(r=>[r.id,r]));
    for(const p of own){
      const matching=remote.get(encodeURIComponent(p.id));
      if(matching?.status==='closed'&&p.status==='open')continue;
      const id=matching?.id??p.id;
      result.set(id,{...p,id,source:matching?.source??'ai_sim',researchPaper:true,tf:'2h',testExchange:'bnf'});
    }
    return [...result.values()].sort((a,b)=>(b.exitAt??b.t??b.entryAt)-(a.exitAt??a.t??a.entryAt));
  }
  // No session is started by the indicator. Use only this account's own
  // history and the last matching test. The chart never writes a trade.
  let savedChart;
  root.__pcObvxChartTape=symbol=>{
    if(!current())return null;
    const now=Date.now();
    if(savedChart?.symbol===symbol&&savedChart.state===state&&savedChart.result===result&&savedChart.running===running&&now-savedChart.time<1000)return savedChart.data;
    const ranges=[],matched=result?.symbols?.includes(symbol);
    if(matched)ranges.push({symbol,start:Date.parse(result.from+'T00:00:00Z'),end:result.end,source:'test'});
    if(state?.symbols?.includes(symbol)&&Number.isFinite(state.sessionStart)){
      const start=boundary(state.sessionStart);
      const end=running||state.positions[key(symbol)]?Infinity:(state.boundaries[key(symbol)]??start)+STEP;
      ranges.push({symbol,start,end,source:'paper'});
    }
    const data={paper:rows(),test:matched?result.rows:[],ranges};
    savedChart={symbol,state,running,result,time:now,data};
    return data;
  };
  function refresh(sync=false){
    $('obvxBadge').textContent=running?'Açık':'Kapalı';
    $('obvxStatus').textContent=message;
    $('obvxStop').disabled=!running&&!starting;
    $('obvxNew').disabled=active()||!state||Object.keys(state.positions).length>0;
    if(!current())return;
    const list=state?history(state,marks()):[];
    const positions=list.map(p=>({...p,cardPolicy:true,side:p.side==='LONG'?1:-1,tf:p.frame}));
    const mapped=state?{ledger:positions.filter(p=>p.status==='closed'),openPositions:positions.filter(p=>p.status==='open')}:null;
    if(sync&&mapped)root.__pcSyncResearchJournal?.(KEY,mapped,state.sessionStart);
    root.__pcResearchBotResult?.(KEY,mapped,false);
    view?.refresh();view?.renderHistory();
  }

  function stop(){
    clearInterval(timer);scan?.abort();scan=null;starting=running=waiting=false;saved=null;
    runtime.unlock();status('Durduruldu. Açık işlemler ve geçmiş korundu. Başlatmak için yeniden kaydedin.');refresh();
  }
  async function tick(){
    if(!running||scan||!current()||suspended())return;
    const job=scan=new AbortController(),signal=job.signal,end=boundary(Date.now());
    const valid=()=>!signal.aborted&&running&&current()&&scan===job&&!suspended();
    try{
      const due=state.symbols.filter(s=>state.boundaries[key(s)]<end);
      if(!due.length&&Object.keys(state.positions).every(k=>quotes[k]&&Date.now()-quotes[k].at<30000))return;
      let changed=false;
      const observations=[];
      for(const symbol of due){
        const k=key(symbol),previous=state.boundaries[k],position=state.positions[k];
        const event=await forwardSignal({host:host(),symbol,anchor:state.anchor,end,previous,position,cache,signal});
        if(!valid())return;
        const market=position||event.entry?await root.PusulaPaperMarketCloseData.fetchData(host(),[symbol],position?.entryAt??previous,signal):
          {now:Date.now(),funding:{},quotes:{}};
        if(!valid())return;
        const funding=market.funding[symbol]||[],quote=market.quotes[symbol];
        if(position)requireCoverage(symbol,funding,position.entryAt,market.now);
        const next=apply(state,{symbol,frame:FRAME,event,quote,funding,now:market.now,allowEntry:!event.exitOnly});
        if(!checkpoint(next))throw Error('Sanal işlem kaydedilemedi. Önceki oturum korundu.');
        state=next;changed=true;
        if(next.positions[k]){
          quotes[k]={price:next.positions[k].side===1?quote.bid:quote.ask,at:quote.exchangeAt};
        }else delete quotes[k];
        observations.push(symbol+' '+(event.exitOnly?'gecikmiş çıkış':event.entry===1?'AL':event.entry===-1?'SAT':'kesişim yok'));
        refresh(true);
      }
      if(!changed&&Object.keys(state.positions).length){
        const data=await root.PusulaPaperMarketCloseData.fetchQuotes(host(),Object.values(state.positions).map(p=>p.symbol),signal);
        if(!valid())return;
        for(const p of Object.values(state.positions)){
          const q=data.quotes[p.symbol];
          quotes[key(p.symbol)]={price:p.side===1?q.bid:q.ask,at:q.exchangeAt};
        }
        refresh(true);
      }
      waiting=false;
      status((observations.length?observations.join(' · ')+' · ':'')+'Sıradaki 2 saatlik kapanış bekleniyor.');
    }catch(e){if(valid()){waiting=true;status('Veri bekleniyor: '+e.message);refresh();}}
    finally{if(scan===job)scan=null;}
  }
  function begin(){
    starting=false;
    try{
      const {p,symbols}=checked(),at=Date.now(),edge=boundary(at);
      const same=state&&JSON.stringify(state.policy)===JSON.stringify(p)&&JSON.stringify(state.symbols)===JSON.stringify(symbols);
      if(!same&&state&&Object.keys(state.positions).length)
        throw Error('Açık işlemler korunuyor. Önce önceki parite ve ayarlarla devam edin veya marketten kapatın.');
      const next=same?{...state,boundaries:{...state.boundaries}}:
        {...create(p,symbols),sessionStart:at,anchor:edge-WARMUP*STEP};
      const prior=!same&&state?[...archives,...history(state)]:archives;
      for(const s of symbols)if(!next.positions[key(s)])next.boundaries[key(s)]=edge;
      if(!checkpoint(next,prior))throw Error('Oturum kaydedilemedi. Bot başlamadı.');
      if(!same){cache.clear();quotes={};}
      state=next;archives=prior;running=true;saved=null;
      timer=setInterval(tick,15000);status('İlk yeni kapanmış mum bekleniyor. Geçmişe giriş yok.');refresh();void tick();
      return true;
    }catch(e){status(e.message);refresh();return false;}
  }
  async function marketClose(){
    if(test||closing||!current()||!runtime.canStop())throw Error('Önce testi durdurun ve etkin sekmeyi kontrol edin.');
    stop();closing=true;
    try{
      const ps=Object.values(state?.positions||{});
      if(!ps.length){status('Kapatılacak açık sanal işlem yok.');return;}
      const since=Math.min(...ps.map(p=>p.entryAt));
      await runtime.withStoppedLock(async verify=>{
        const data=await root.PusulaPaperMarketCloseData.fetchData(host(),ps.map(p=>p.symbol),since,null);
        verify();
        for(const p of ps)requireCoverage(p.symbol,data.funding[p.symbol].filter(r=>r.fundingTime>p.entryAt),p.entryAt,data.now);
        const next=closeMarket(state,data);
        if(!checkpoint(next))throw Error('Kapanış kaydedilemedi. Açık işlemler korundu.');
        state=next;quotes={};status('İşlemler güncel market fiyatından kapatıldı. Bot durduruldu.');refresh(true);
      });
    }finally{closing=false;refresh();}
  }
  async function runTest(dates){
    const {p,symbols}=checked(),job=test=new AbortController();
    try{
      const out=await backtest({host:host(),policy:p,symbols,...dates,signal:job.signal,
        onProgress:(sym,n,phase)=>{
          const text='Test başlatıldı · '+sym+' · 2h · %'+n+' · '+phase;
          if(message===text)return;
          if(!message.startsWith('Test başlatıldı'))status(text);
          else{message=text;view.progress(text);}
        }});
      if(job.signal.aborted||!current())return;
      result=out;
      let savedReport=true;
      try{storage.setItem(REPORT,JSON.stringify(out));}catch{savedReport=false;}
      root.__pcOtherBotBacktest?.(KEY,out.rows);
      status(out.summary+(savedReport?'':' · Cihazda boş yer yok; Excel’i şimdi indirin.'));
    }catch(e){
      const msg=job.signal.aborted?'Geçmiş test durduruldu.':'Geçmiş test tamamlanamadı: '+e.message;
      status(msg);if(!job.signal.aborted)throw Error(msg);
    }finally{test=null;refresh();}
  }
  const adapter={
    key:KEY,supportsTestCancel:true,
    summaryContext(){
      let symbols=null;try{symbols=active()&&state?state.symbols:selected(draft.scope);}catch{}
      return {active:running,symbols};
    },
    current(){
      const v=running?state.policy:draft,scopes=root.PusulaBotScope.options(host());
      if(v.scope?.startsWith('pair:'))scopes.push([v.scope,v.scope.slice(5)+'.P']);
      return {values:v,capabilities,scopes,frames:[[FRAME,'2 saat']],strategies:[['tzlema','TZLEMA 50/100']],strategyAll:false,
        market:'OBV-X · TZLEMA 50/100 · 2 saat · Binance USD-M · Sanal',description:message,expandedStatus:!test,
        phase:waiting?'waiting':running?'active':'idle',locked:active(),canSave:!active(),needsSave:!active()&&!saved,
        canStart:!active()&&!!saved,canStop:running||starting,canBacktest:!active()&&!!saved,canDownloadTest:!!result&&!test,
        testRunning:!!test,canAlarm:true};
    },
    riskContext:()=>({leverage:1,frameCount:1}),
    readProfile:()=>current()?read(storage,FORM):null,
    restoreProfile({values}){
      if(active()||!current())return false;
      const candidate={...values,...fixedProfile};
      if(JSON.stringify(policy.normalize(draft))!==JSON.stringify(policy.normalize(candidate))){
        draft=candidate;saved=null;status('Profil ayarları yüklendi. Başlatmadan önce kaydedin.');
      }
    },
    set(k,v){
      if(active()||!capabilities[k])throw Error('Bu alan etkin oturumda değiştirilemez.');
      draft={...draft,[k]:v};if(k==='allocation'&&!v)draft.amount=null;saved=null;
    },
    save(){
      if(active()||!current())throw Error('Önce etkin oturumu durdurun.');
      const p={...policy.normalize(draft),market:MARKET},symbols=selected(p.scope);
      create(p,symbols);
      storage.setItem(FORM,JSON.stringify(p));draft=p;saved={p,symbols};
      status('Ayarlar kaydedildi. '+symbols.length+' parite · Toplam başlangıç '+(p.cash*symbols.length)+' USDT.');
    },
    start(){checked();starting=true;runtime.start(begin,msg=>{starting=false;status(msg);refresh();});},
    stop,closeMarket:marketClose,backtest:runTest,stopTest:()=>test?.abort(),
    downloadTest:()=>download('2s-TZLEMA-test',result.rows,result),history:rows,
    exportHistory:(headers,table,raw)=>download('islem-gecmisi',raw,null,{headers,rows:table}),
    rules:()=>rules,info:()=>info,renderAlarm:el=>root.__pcRenderResearchAlarm(KEY,el)
  };
  $('obvxSettings').onclick=()=>{
    const body=$('obvxBody');body.hidden=!body.hidden;
    card.classList.toggle('side-bot-open',!body.hidden);$('obvxSettings').setAttribute('aria-expanded',String(!body.hidden));
    if(body.hidden)body.querySelector('.pc-unified-actions [aria-expanded="true"]')?.click();
    view?.refresh();
  };
  $('obvxStop').onclick=stop;
  $('obvxNew').onclick=()=>{
    if(!runtime.canArchive()||active()||!state||Object.keys(state.positions).length)return;
    const all=[...archives,...history(state)];
    if(!checkpoint(null,all)){status('Arşiv kaydedilemedi. Kayıtlar korundu.');return;}
    archives=all;state=null;saved=null;quotes={};cache.clear();status('Sanal oturum arşivlendi. Geçmiş korundu.');refresh();
  };
  $('obvxBody').dataset.pcUnifiedPreview='1';
  view=settings.mount($('obvxBody'),adapter);refresh();
  if(result)root.__pcOtherBotBacktest?.(KEY,result.rows);
  root.addEventListener('pagehide',()=>{test?.abort();if(running||starting)stop();});
  function networkChange(){
    if(!running)return;
    if(suspended()){scan?.abort();scan=null;waiting=true;quotes={};status('Veri akışı duraklatıldı.');refresh();}
    else void tick();
  }
  root.addEventListener('online',networkChange);
  root.addEventListener('offline',networkChange);
  document.addEventListener('visibilitychange',networkChange);
  root.addEventListener('pusula-paper-account-ready',()=>{
    if(runtime.isCurrent())return;
    card.hidden=true;test?.abort();stop();result=null;
    root.__pcOtherBotBacktest?.(KEY,[]);root.__pcResearchBotResult?.(KEY,null,false);
  });
}
root.PusulaPaperRuntime?.ready(mount);

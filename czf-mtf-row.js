(function(){
'use strict';
const api=window.PusulaCzfMtf;
if(!api)return;
function mount(host,load,getRules,market){
 if(!host||host.querySelector('[data-czf-panel]'))return;
 const card=document.createElement('div');
 card.className='radar-backtest-panel';
 card.dataset.czfPanel='';
 const calendar='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></svg>';
 card.innerHTML=
 '<form class="czf-mtf-form radar-backtest-form"><button type="button" class="sc-ai-perf-btn czf-mobile-fold" data-czf-fold aria-expanded="false" aria-controls="czfMtfMobileDates">Tarihler</button><div class="czf-compact-dates" id="czfMtfMobileDates"><span class="czf-date-range-label" id="czfMtfDateLabel">Tarih Aralığı</span><div class="czf-date-range" role="group" aria-labelledby="czfMtfDateLabel"><span class="sel czf-date-chip">'+calendar+'<span data-czf-date-short aria-hidden="true"></span><span data-czf-date-full aria-hidden="true"></span><input aria-label="Başlangıç tarihi (UTC)" name="start" type="date" required></span><span aria-hidden="true">–</span><span class="sel czf-date-chip">'+calendar+'<span data-czf-date-short aria-hidden="true"></span><span data-czf-date-full aria-hidden="true"></span><input aria-label="Bitiş tarihi (UTC, dahil)" name="end" type="date" required></span></div></div>'+
 '<label>Kaldıraç <output data-czf-leverage>1×</output><input name="leverage" type="range" min="0" max="10" step="1" value="1"></label>'+
 '<label><span class="czf-desktop-time-label">İşlem Başına USDT</span><span class="czf-mobile-time-label" aria-hidden="true">Tutar ($)</span> <input aria-label="İşlem başına USDT" name="margin" class="sel" type="number" value="100" min="1" max="1000000" step="0.01" required></label>'+
 '<label><span class="czf-desktop-time-label">İşlem Büyüklüğü</span><span class="czf-mobile-time-label" aria-hidden="true">Büyüklük</span> <output class="sel" data-czf-size><span class="czf-size-symbol" aria-hidden="true">$</span><span data-czf-size-number>100</span></output></label>'+
 '<button type="button" class="sc-ai-perf-btn radar-bot-compact czf-mtf-icon" data-czf-bot-detail title="Bot Detayı" aria-label="Bot Detayı" aria-expanded="false" aria-controls="czfMtfBotDetail"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 12h4l3-6 4 12 3-6h4"/></svg></button>'+
 '</form><div class="czf-auto-actions"><button type="button" class="sc-ai-perf-btn radar-bot-compact" data-czf-auto aria-expanded="false" aria-controls="czfRuleMatrixResults">Oto Test</button></div><button type="button" class="sc-ai-perf-btn" data-czf-cancel hidden>İptal</button>'+
 '<div data-czf-status role="status" aria-live="polite"></div>'+
 '<div class="czf-mtf-summary" aria-label="Backtest sonuçları" hidden><dl data-czf-metrics></dl>'+
 '<button type="button" class="sc-ai-perf-btn radar-bot-compact" data-czf-detail-toggle title="Backtest Detayı" aria-label="Backtest Detayı" aria-expanded="false" aria-controls="czfMtfBacktestDetail"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button></div>'+
 '<div data-pc-czf-analytics class="pc-analytics-chart" role="img" aria-label="CZF MTF geçmiş test kâr zararı" hidden></div><div id="czfMtfBacktestDetail" hidden><button class="sc-ai-perf-btn" type="button" data-radar-csv hidden>Backtest işlemlerini indir (CSV)</button>'+
 '<div class="czf-mtf-detail-scroll"><table class="czf-mtf-report-table" aria-label="Geçmiş işlemler"><thead><tr><th scope="col">Parite</th><th scope="col">Yön</th><th scope="col">Giriş zamanı</th><th scope="col">Giriş fiyatı</th><th scope="col">Çıkış zamanı</th><th scope="col">Çıkış fiyatı</th><th scope="col">Giriş kuralı</th><th scope="col">Çıkış nedeni</th><th scope="col">Net (USDT)</th></tr></thead><tbody data-czf-trades></tbody></table></div></div>';
 const toggle=host.querySelector('.radar-bot-backtest'),head=host.querySelector('.radar-bot-head');
 if(!toggle||!head)return;
 const frame=()=>{const selection=getRules?.(),t=api.timeframe(selection);return api.frameLabel(t.chart)+(selection?.upperOff||selection?.makine&&!selection?.chosenUpper?'':' / '+api.frameLabel(t.upper));};
 const form=card.querySelector('form'),status=card.querySelector('[data-czf-status]'),cancel=card.querySelector('[data-czf-cancel]'),details=card.querySelector('#czfMtfBacktestDetail'),list=card.querySelector('[data-czf-trades]');
 const fmt=n=>n.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
 const sizing=()=>{
  const leverage=Number(form.elements.leverage.value),margin=Number(form.elements.margin.value);
  return {leverage,margin,size:Math.round(leverage*margin*100)/100};
 };
 const reflect=()=>{
  const {leverage,size}=sizing();
  card.querySelector('[data-czf-leverage]').textContent=leverage+'×';
  const exposure=card.querySelector('[data-czf-size]');
  exposure.querySelector('[data-czf-size-number]').textContent=size.toLocaleString('tr-TR',{maximumFractionDigits:2});
  exposure.title=fmt(size)+' USDT';exposure.setAttribute('aria-label','İşlem büyüklüğü: '+fmt(size)+' USDT');
  for(const input of [form.elements.start,form.elements.end]){
   const chip=input.closest('.czf-date-chip'),d=input.value?input.value.split('-').reverse().join('.'):'—';
   chip.querySelector('[data-czf-date-short]').textContent=d.slice(0,5);
   chip.querySelector('[data-czf-date-full]').textContent=d;
   chip.title=d+' UTC';
  }
 };
 form.addEventListener('input',reflect);
 form.addEventListener('change',reflect);
 const summary=card.querySelector('.czf-mtf-summary'),metrics=card.querySelector('[data-czf-metrics]'),detailButton=card.querySelector('[data-czf-detail-toggle]');
 const setDetail=visible=>{details.hidden=!visible;detailButton.setAttribute('aria-expanded',String(visible));};
 detailButton.addEventListener('click',()=>setDetail(details.hidden));
 const usdt=n=>fmt(n)+' USDT', when=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')+' UTC';
 const sub=g=>g.n+' işlem / '+usdt(g.net);
 function metric(label,value){
  const cell=document.createElement('div'),term=document.createElement('dt'),data=document.createElement('dd');
  term.textContent=label;data.textContent=value;cell.append(term,data);metrics.append(cell);
 }
 function renderResult(pair,chosenFrame,out,line,coverage){
  metric('Test edilen',pair+' · '+chosenFrame);
  if(coverage)metric('Verisi doğrulanan',coverage.valid+' / '+coverage.total);
  metric('Net Sonuç',usdt(out.net));
  metric('İşlem Sayısı',String(out.n));
  metric('Kazanma Oranı',out.n?'%'+fmt(100*out.wins/out.n):'—');
  metric('Kâr / Zarar Oranı',out.profitFactor===Infinity?'∞':out.profitFactor===null?'—':fmt(out.profitFactor));
  metric('En Büyük Düşüş',usdt(out.drawdown));
  if(coverage)metric('En Fazla Açık İşlem',String(out.maxOpen));
  metric('En Kötü İşlem',out.worst===null?'—':usdt(out.worst));
  metric('En Uzun Kayıp Serisi',String(out.longestLoss));
  metric('Long',sub(out.long));metric('Short',sub(out.short));
  metric('AL / SAT',sub(out.byRule.signal));metric('#'+line+' AVWAP',sub(out.byRule.line));
  if(out.openCount)metric('Açık Pozisyon',out.openCount+' / '+usdt(out.unrealized));
  if(out.open)metric('Açık Pozisyon',(out.open.side===1?'Long':'Short')+' / '+usdt(out.unrealized));
  for(const t of [...out.trades].reverse()){
   const row=document.createElement('tr');
   for(const value of [t.sym||pair,t.side===1?'Long':'Short',when(t.at),fmt(t.price),when(t.exitAt),fmt(t.exit),(t.rule==='signal'?'AL/SAT':'#'+t.line+' AVWAP')+(Number.isFinite(t.qualityScore)?' · %'+fmt(t.qualityScore):''),t.reason,fmt(t.net)]){
    const td=document.createElement('td');td.textContent=value;row.append(td);
   }
   list.append(row);
  }
  if(!out.n){
   const row=document.createElement('tr'),cell=document.createElement('td');
   cell.colSpan=9;cell.textContent='Bu tarih aralığında kapanan işlem yok.';row.append(cell);list.append(row);
  }
  summary.hidden=false;
  const chart=card.querySelector('[data-pc-czf-analytics]');
  if(chart&&out.trades.length){chart.hidden=false;window.PusulaAnalytics?.mount(chart,{kind:'performance',rows:out.trades,unit:'USDT',timezone:'UTC'});}
 }
 const autoButton=card.querySelector('[data-czf-auto]');
 let lastAutoKey=null;
 const selectedKey=(config=host._czfMatrix?.selections({fallback:true}),rules=getRules?.())=>{
  if(!config?.plan)return null;
  const studies=config.studies.filter(x=>[config.plan.study,config.plan.upperStudy].includes(x.key));
  return JSON.stringify([config.plan,studies,rules?.pair,rules?.list,api.scanSettings(rules),api.qualityThreshold(rules),api.stopSettings(rules),form.elements.start.value,form.elements.end.value,sizing().size]);
 };
 const exportReport=window.PusulaRadarTradeExport?.reportButton(card);
 const date=t=>new Date(t).toISOString().slice(0,10);
 const day=24*api.H, today=Math.floor(Date.now()/day)*day;
 form.elements.start.value='2026-01-01';form.elements.end.value=date(today-day);form.elements.end.max=date(today-day);form.elements.start.max=date(today-day);
 reflect();
 toggle.addEventListener('click',()=>form.requestSubmit());
 const matrixView=window.PusulaCzfRuleBuilder?.mountResults(card,()=>{if(form.reportValidity())run(true)},autoButton);
 let controller=null;
 cancel.addEventListener('click',()=>controller?.abort());
 form.addEventListener('submit',e=>{e.preventDefault();run(false);});
 autoButton.addEventListener('click',()=>{
  const key=selectedKey();
  if(key&&key===lastAutoKey&&matrixView?.has()){matrixView.toggle();return;}
  if(form.reportValidity())run(true);
 });
 async function run(auto){
  if(controller)return;
  matrixView?.reset();
  lastAutoKey=null;
  status.title='';
  list.replaceChildren();metrics.replaceChildren();summary.hidden=true;setDetail(false);exportReport?.reset();
  const chart=card.querySelector('[data-pc-czf-analytics]');if(chart){window.PusulaAnalytics?.destroy(chart);chart.hidden=true;}
  const selection=getRules?.(),rules={...api.settings(selection),...api.timeframe(selection),...api.scanSettings(selection),...api.stopSettings(selection),upperOff:selection?.upperOff,...(selection?.makine?{makine:true,mode:'signal',chosenUpper:selection?.chosenUpper}:{}),...(selection?.liq?{liq:true,liqInputs:selection.liqInputs,liqExitMode:selection.liqExitMode,liqUpperMode:selection.liqUpperMode,mode:selection.mode==='none'?'none':'signal',line:0,chosenUpper:selection.chosenUpper}:{})},chosenFrame=frame();
  const pair=selection?.list?'':selection?.pair?.replace(/\.P$/,'')||'';
  const from=Date.parse(form.elements.start.value+'T00:00:00Z'),to=Date.parse(form.elements.end.value+'T00:00:00Z')+day;
  const {size,margin,leverage}=sizing();
  if(!selection?.list&&host.querySelector('.radar-czf-pair')?.value.trim()&&!pair){status.textContent='Aramadan bir parite seç veya arama alanını boşalt.';return;}
  if(!host.querySelector('.radar-czf-position-limit')?.reportValidity())return;
  if(leverage===0){status.textContent='0× işlem büyüklüğünü sıfırlar. Backtest için 1×–10× seç.';return;}
  if(!Number.isFinite(from)||!Number.isFinite(to)||from>=to||to>today||to-from>370*day||!(margin>=1&&margin<=1000000)||!(leverage>=1&&leverage<=10)){status.textContent='Geçerli tutar ve en fazla 370 günlük tamamlanmış bir tarih aralığı seç.';return;}
  controller=new AbortController();const signal=controller.signal;toggle.disabled=true;autoButton.disabled=true;cancel.hidden=false;
  try{
   const builder=host._czfMatrix?.selections({fallback:auto});
   if(selection?.liq){const issues=window.PusulaCzfRuleMatrix.liqRuleWarnings(selection.liqInputs,Math.round(rules.chart*60));if(issues.length&&!builder?.plan)throw Error(issues.join(' '));}
   if(builder?.error)throw Error(builder.error);
   if(auto&&!(matrixView&&builder?.plan))throw Error('Oto Test için Kurallar kartında grafik göstergesi, zamanı, giriş ve çıkış seç.');
   if(builder?.plan&&matrixView){
    const key=auto?selectedKey(builder,selection):null;
    const result=await window.PusulaCzfRuleBuilder.execute({config:builder,load,universe:market.ruleUniverse||market.universe,pair,list:selection?.list,
      from,to,size,limit:rules.positionLimit,signal,onProgress:q=>{status.textContent=q},pine:window.PusulaPine,rules,loadAux:market.aux});
    signal.throwIfAborted();
    const scope=selection?.list?(host.querySelector('.radar-row-list')?.selectedOptions?.[0]?.textContent||'Seçili liste'):pair||'Binance USDⓈ-M';
    const names={volume:'Hacim',volatility:'Oynaklık',oi:'OI puanı',cvd:'CVD',funding:'Fonlama'};
    const filters=Object.entries(rules.filters).filter(([,n])=>n).map(([k,n])=>names[k]+(k==='oi'?' +%'+n:' ≥'+n+'×'));
    if(rules.quality)filters.push('Kalite ≥%'+rules.quality);
    if(api.activeFilters(rules).length)filters.push(rules.scanLimit?'Filtre limiti '+rules.scanLimit:'Filtre limiti kapalı');
    const stops=[];if(rules.adaptiveStop)stops.push('Yapısal stop + %12 acil tavan');
    if(rules.startStop)stops.push('Başlangıç stopu %'+rules.startStop);
    if(rules.partialPct){
     const remaining=api.effectiveRemainderStop(rules);
     stops.push('+%2 kârda %'+rules.partialPct+' kapat · '+(rules.remainderStop?'kalan stop %'+remaining:remaining?'ek stop kapalı; başlangıç stopu %'+remaining+' kalır':'kalan stop kapalı'));
    }
    if(rules.avwapStop!=='off')stops.push((rules.avwapStop.startsWith('upper')?'Üst zaman':'Grafik zaman')+' #1 AVWAP stopu +%'+(rules.avwapStop.endsWith('10')?10:5));
    const info=result.coverage+'/'+result.total+' parite · '+result.rows.length+' kural · '+(filters.length?'Açık: '+filters.join(', '):'Ek filtre kapalı')+' · İşlem sınırı '+rules.positionLimit+' · '+(stops.length?stops.join(', '):'Ek stop/kâr kuralı kapalı')+' · Gerçek emir yok.';
    lastAutoKey=key;
    matrixView.show(result,scope+' · '+info,auto);
    status.textContent=result.skips.length?result.skips.length+' parite atlandı; gerekçeleri listede.':'Kurallar testi tamamlandı.';
    status.title=result.skips.join('\n');return;
   }
   if(rules.quality&&rules.quality>api.maxQuality(rules))throw Error('Seçili kalite eşiğine açık desteklerle ulaşılamıyor; Kaliteyi Seçiniz yap veya destekleri seç.');
   if(rules.adaptiveStop&&(!selection?.liq||rules.chart!==2))throw Error('Yapısal stop için LIQ-CZF ve 2 saatlik grafik seç.');
   if(selection?.indicatorOff||selection?.chartOff)throw Error('Backtest için bot göstergesi ve grafik zamanı seç.');
   if(selection?.upperOff&&rules.avwapStop.startsWith('upper'))throw Error('Üst AVWAP kâr stopu için bir üst zaman seç.');
   if(selection?.historyOnly)throw Error('Bu göstergeyi Oto Test veya Kurallar seçimiyle test et. Klasik Backtest motoru bu kaynağı kullanmaz.');
   if((selection?.makine||selection?.liq)&&rules.avwapStop!=='off')throw Error('Bu göstergede #1 AVWAP yok. Klasik Backtest için AVWAP kâr stopunu kapat.');
   if(Number.isFinite(selection?.chosenUpper)&&selection.chosenUpper<=rules.chart)throw Error('Klasik Backtest için üst zaman grafik zamanından büyük olmalı. Seçimlerin değişmedi.');
   if(rules.avwapStop.startsWith('upper')&&Math.round(rules.upper*api.H)%Math.round(rules.chart*api.H)!==0)
    throw Error('Üst AVWAP stopu için grafik zamanı üst zamanı tam bölmeli.');
   if(rules.cap&&!pair)throw Error('Bu tarihler için doğrulanmış piyasa değeri sıralaması bağlı değil. Piyasa Değeri filtresini boş bırakarak test yapabilirsin.');
   const picks=api.activeFilters(rules), cleanPair=p=>p.replace(/\.P$/,'');
   const symbols=pair?[pair+'.P']:await market.universe({list:selection?.list},signal);
   if(!symbols.length)throw Error('Seçimde geçerli Binance USDⓈ-M vadeli parite yok.');
   const item=window.PINE_CATALOG?.find(x=>x.id===(selection?.liq?'p_czf_liq':selection?.makine?'s_czf_makine_sta':'p_czf_vwap_mtf'));
   if(!item?.code||!window.PusulaPine)throw Error('CZF MTF gösterge kodu yüklenemedi.');
   let done=0,next=0;const reports=[],prepared=[],missing=[];
   const source=api.candleSpec(rules);

   const getSymbol=async symbol=>{
    const sym=cleanPair(symbol),all=[];let cursor=from-api.warmup(rules);
    while(cursor<to){
     const pageTo=Math.min(cursor+1000*source.step,to);
     signal.throwIfAborted();
     const page=await load(sym,cursor,pageTo,signal,source);
     if(!Array.isArray(page)||page.length!==(pageTo-cursor)/source.step)throw Error('Eksik Binance mum verisi.');
     all.push(...page);cursor=pageTo;
    }
    const aux=picks.length?await market.aux(sym,from,to,rules,signal):{};
    if((rules.oiScorePercent||rules.liqInputs?.['OI Uyumsuzluğu Puanı'])&&!aux.oi&&typeof market.aux==='function'){
     const opt=await market.aux(sym,from,to,rules,signal,true).catch(()=>null);
     if(opt?.oi)aux.oi=opt.oi;
    }
    const opts={from,to,size,pair:sym,signal,rules,aux,code:item.code,pine:window.PusulaPine};
    if(pair&&!picks.length){reports.push({pair:sym,out:await api.backtest12(all,opts)});return;}
    const data=await api.prepareBacktest(all,opts);
    prepared.push({pair:sym,opts,bars:api.usesStops(rules)?data.bars.filter(b=>b.t>=from):data.bars.filter(b=>b.t>=from&&b.t%Math.round(rules.chart*api.H)===0).map(b=>({t:b.t,o:b.o})),history:data.history.filter(b=>b.t>=from-rules.chart*api.H),scores:data.scores});
   };
   const worker=async()=>{
    while(next<symbols.length){
     signal.throwIfAborted();
     const symbol=symbols[next++];
     try{await getSymbol(symbol);}
     catch(error){if(signal.aborted||symbols.length===1||error?.status===429||error?.status===418)throw error;missing.push(cleanPair(symbol));}
     finally{status.textContent='Backtest · '+(++done)+' / '+symbols.length+' parite · '+missing.length+' paritede veri eksik';}
    }
   };
   const workers=await Promise.allSettled(Array.from({length:Math.min(3,symbols.length)},worker));
   const failure=workers.find(x=>x.status==='rejected');
   if(failure)throw failure.reason;
   const valid=reports.length+prepared.length;
   if(!valid)throw Error('Seçili tarih için doğrulanmış veri bulunamadı; sonuç üretilmedi.');
   const single=Boolean(pair),scope=single?pair:selection?.list?'Favori liste':'Binance USDⓈ-M';
   const out=reports.length?reports[0].out:api.replayUniverse(prepared,rules,{from,to,size});
   status.textContent=missing.length?missing.length+' parite eksik Binance geçmişi nedeniyle hariç tutuldu.':'';
   status.title=missing.join(', ');
   renderResult(scope,chosenFrame,out,rules.line,single?null:{valid,total:symbols.length});
   window.__pcOtherBotBacktest?.('czf',out.trades,single?pair:null);
   exportReport?.show(out.trades,{bot:host.dataset.radarBot,pair:scope,frame:chosenFrame,from:date(from),to:date(to-day)});
  }catch(err){status.textContent=signal.aborted?'Geçmiş test iptal edildi.':(err?.message||'Binance verisi alınamadı.');}
  finally{controller=null;toggle.disabled=false;autoButton.disabled=false;cancel.hidden=true;}
 }
 head.after(card);
 const limit=host.querySelector('.czf-limit-label');
 if(limit)form.append(limit);
 for(const fold of host.querySelectorAll('[data-czf-fold]')){
  const owner=fold.parentElement;
  const set=open=>{owner.dataset.foldOpen=String(open);fold.setAttribute('aria-expanded',String(open));};
  fold.addEventListener('click',()=>{
   const open=owner.dataset.foldOpen!=='true';
   for(const other of host.querySelectorAll('[data-czf-fold]'))if(other!==fold){
    other.parentElement.dataset.foldOpen='false';other.setAttribute('aria-expanded','false');
   }
   set(open);
  });
  owner.addEventListener('keydown',event=>{
   if(event.key==='Escape'&&owner.dataset.foldOpen==='true'){set(false);fold.focus();}
  });
 }
 const botDetail=host.querySelector('#czfMtfBotDetail'),botButton=card.querySelector('[data-czf-bot-detail]');
 if(botDetail){
  host.querySelector('.radar-bot-rules-btn')?.after(botButton);
  card.querySelector('form').after(botDetail);
  botButton.addEventListener('click',()=>{
   botDetail.hidden=!botDetail.hidden;
   botButton.setAttribute('aria-expanded',String(!botDetail.hidden));
  });
 }else botButton.hidden=true;
}
window.PusulaCzfMtfRow={mount};
})();


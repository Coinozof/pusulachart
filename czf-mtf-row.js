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
 '</form><div class="czf-auto-actions"><button type="button" class="sc-ai-perf-btn radar-bot-compact" data-czf-auto aria-expanded="false" aria-controls="czfAutoResults">Oto Test</button></div><button type="button" class="sc-ai-perf-btn" data-czf-cancel hidden>İptal</button>'+
 '<div data-czf-status role="status" aria-live="polite"></div>'+
 '<section id="czfAutoResults" data-czf-auto-results hidden aria-label="Oto Test sonuçları"><div class="czf-auto-heading"><strong>Oto Test sonuçları</strong> <button type="button" class="sc-ai-perf-btn radar-bot-compact" data-czf-auto-close>Kapat</button> <button type="button" class="sc-ai-perf-btn radar-bot-compact" data-czf-auto-rerun>Oto Testi Yeniden Çalıştır</button></div><p data-czf-auto-coverage></p><label>Sırala <select class="sel" data-czf-auto-sort><option value="net">Net sonuç</option><option value="drawdown">En düşük düşüş</option><option value="factor">Kâr / zarar oranı</option></select></label><p data-czf-auto-base></p>'+
 '<div class="czf-mtf-detail-scroll"><table class="czf-mtf-report-table"><thead><tr><th scope="col">Başlangıç stopu</th><th scope="col">+%2 kârda kapanan</th><th scope="col">Kalanın stopu</th><th scope="col">AVWAP stopu</th><th scope="col">Net (USDT)</th><th scope="col">Düşüş (USDT)</th><th scope="col">İşlem</th><th scope="col">Kazanma</th><th scope="col">Kâr / zarar</th><th scope="col">En kötü (USDT)</th><th scope="col">Açık K/Z (USDT)</th></tr></thead><tbody data-czf-auto-rows></tbody></table></div><p>Net sonuç yalnız kapanan işlemleri içerir. Düşüş, açık pozisyonlar da değerlenerek hesaplanır. Sonuçlar seçili döneme aittir; bot ayarı değişmez.</p></section>'+
 '<div class="czf-mtf-summary" aria-label="Backtest sonuçları" hidden><dl data-czf-metrics></dl>'+
 '<button type="button" class="sc-ai-perf-btn radar-bot-compact" data-czf-detail-toggle title="Backtest Detayı" aria-label="Backtest Detayı" aria-expanded="false" aria-controls="czfMtfBacktestDetail"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button></div>'+
 '<div id="czfMtfBacktestDetail" hidden><button class="sc-ai-perf-btn" type="button" data-radar-csv hidden>Backtest işlemlerini indir (CSV)</button>'+
 '<div class="czf-mtf-detail-scroll"><table class="czf-mtf-report-table" aria-label="Geçmiş işlemler"><thead><tr><th scope="col">Parite</th><th scope="col">Yön</th><th scope="col">Giriş zamanı</th><th scope="col">Giriş fiyatı</th><th scope="col">Çıkış zamanı</th><th scope="col">Çıkış fiyatı</th><th scope="col">Giriş kuralı</th><th scope="col">Çıkış nedeni</th><th scope="col">Net (USDT)</th></tr></thead><tbody data-czf-trades></tbody></table></div></div>';
 const toggle=host.querySelector('.radar-bot-backtest'),head=host.querySelector('.radar-bot-head');
 if(!toggle||!head)return;
 const frame=()=>{const t=api.timeframe(getRules?.());return api.frameLabel(t.chart)+' / '+api.frameLabel(t.upper);};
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
 }
 const autoButton=card.querySelector('[data-czf-auto]'),autoResult=card.querySelector('[data-czf-auto-results]');
 const autoSort=card.querySelector('[data-czf-auto-sort]'),autoRows=card.querySelector('[data-czf-auto-rows]');
 const autoClose=card.querySelector('[data-czf-auto-close]'),autoRerun=card.querySelector('[data-czf-auto-rerun]');
 const showAuto=open=>{autoResult.hidden=!open;autoButton.setAttribute('aria-expanded',String(open));};
 const closeAuto=()=>{showAuto(false);autoButton.focus();};
 autoClose.addEventListener('click',closeAuto);
 autoResult.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeAuto();}});
 let variants=[];
 const factorValue=r=>r.profitFactor??-1;
 function renderAutoRows(){
  const mode=autoSort.value;
  const order=(a,b)=>mode==='drawdown'?a.drawdown-b.drawdown:mode==='factor'?
   (factorValue(a)===factorValue(b)?0:factorValue(a)>factorValue(b)?-1:1):b.net-a.net;
  const rows=document.createDocumentFragment();
  const pct=x=>x?'%'+x:'Kapalı';
  const avwap={off:'Kapalı',chart5:'Grafik #1 (+%5)',chart10:'Grafik #1 (+%10)',upper5:'Üst #1 (+%5)',upper10:'Üst #1 (+%10)'};
  for(const r of [...variants].sort((a,b)=>Number(!a.n)-Number(!b.n)||
   order(a,b)||b.net-a.net||a.drawdown-b.drawdown||b.n-a.n)){
   const row=document.createElement('tr');
   const rest=r.partialPct?Math.min(r.startStop||Infinity,r.remainderStop):0;
   for(const v of [pct(r.startStop),pct(r.partialPct),rest?'Girişten %'+rest:'—',avwap[r.avwapStop],fmt(r.net),
    fmt(r.drawdown),r.n,r.n?'%'+fmt(100*r.wins/r.n):'—',r.profitFactor===Infinity?'∞':r.profitFactor===null?'—':fmt(r.profitFactor),r.worst===null?'—':fmt(r.worst),fmt(r.unrealized)]){
    const cell=document.createElement('td');cell.textContent=v;row.append(cell);
   }
   rows.append(row);
  }
  autoRows.replaceChildren(rows);
 }
 autoSort.addEventListener('change',renderAutoRows);
 const exportReport=window.PusulaRadarTradeExport?.reportButton(card);
 const date=t=>new Date(t).toISOString().slice(0,10);
 const day=24*api.H, today=Math.floor(Date.now()/day)*day;
 form.elements.start.value=date(today-90*day);form.elements.end.value=date(today-day);form.elements.end.max=date(today-day);form.elements.start.max=date(today-day);
 reflect();
 toggle.addEventListener('click',()=>form.requestSubmit());
 const matrixView=window.PusulaCzfRuleBuilder?.mountResults(card,()=>{if(form.reportValidity())run(true)},autoButton);
 let controller=null;
 cancel.addEventListener('click',()=>controller?.abort());
 form.addEventListener('submit',e=>{e.preventDefault();run(false);});
 autoButton.addEventListener('click',()=>{
  if(matrixView?.has()&&host._czfMatrix?.selections(true).plan){matrixView.toggle();return;}
  if(variants.length&&!host._czfMatrix?.selections(true).plan){showAuto(autoResult.hidden);return;}
  if(form.reportValidity())run(true);
 });
 autoRerun.addEventListener('click',()=>{if(form.reportValidity())run(true);});
 async function run(auto){
  if(controller)return;
  matrixView?.reset();
  if(auto){showAuto(false);variants=[];autoRows.replaceChildren();}
  status.title='';
  list.replaceChildren();metrics.replaceChildren();summary.hidden=true;setDetail(false);exportReport?.reset();
  const selection=getRules?.(),rules={...api.settings(selection),...api.timeframe(selection),...api.scanSettings(selection),...api.stopSettings(selection)},chosenFrame=frame();
  const pair=selection?.pair?.replace(/\.P$/,'')||'';
  const from=Date.parse(form.elements.start.value+'T00:00:00Z'),to=Date.parse(form.elements.end.value+'T00:00:00Z')+day;
  const {size,margin,leverage}=sizing();
  if(host.querySelector('.radar-czf-pair')?.value.trim()&&!pair){status.textContent='Aramadan bir parite seç veya arama alanını boşalt.';return;}
  if(!host.querySelector('.radar-czf-position-limit')?.reportValidity())return;
  if(leverage===0){status.textContent='0× işlem büyüklüğünü sıfırlar. Backtest için 1×–10× seç.';return;}
  if(!Number.isFinite(from)||!Number.isFinite(to)||from>=to||to>today||to-from>370*day||!(margin>=1&&margin<=1000000)||!(leverage>=1&&leverage<=10)){status.textContent='Geçerli tutar ve en fazla 370 günlük tamamlanmış bir tarih aralığı seç.';return;}
  controller=new AbortController();const signal=controller.signal;toggle.disabled=true;autoButton.disabled=true;cancel.hidden=false;
  try{
   const builder=host._czfMatrix?.selections(auto);
   if(builder?.plan&&matrixView){
    const result=await window.PusulaCzfRuleBuilder.execute({config:builder,auto,load,universe:market.universe,pair,list:selection?.list,
      from,to,size,limit:rules.positionLimit,signal,onProgress:q=>{status.textContent=q},pine:window.PusulaPine});
    signal.throwIfAborted();
    const scope=pair||'Binance USDⓈ-M';
    const info=result.coverage+'/'+result.total+' parite · '+result.rows.length+' kural · gerçek emir yok. Çıkış, seçilen gösterge fonksiyonuna göre; klasik stoplar bu ayrı modda uygulanmaz.';
    matrixView.show(result.rows,info,auto);
    if(!auto){
     const first=result.rows[0];
     renderResult(scope,first.label,first.out,null,{valid:result.coverage,total:result.total});
     exportReport?.show(first.out.trades,{bot:host.dataset.radarBot,pair:scope,frame:first.label,from:date(from),to:date(to-day)});
    }
    status.textContent=result.skips.length?result.skips.length+' parite işlenemedi.':'Kurallar testi tamamlandı.';
    status.title=result.skips.join('\n');return;
   }
   if(!auto&&rules.avwapStop.startsWith('upper')&&Math.round(rules.upper*api.H)%Math.round(rules.chart*api.H)!==0)
    throw Error('Üst AVWAP stopu için grafik zamanı üst zamanı tam bölmeli.');
   if(rules.cap&&!pair)throw Error('Bu tarihler için doğrulanmış piyasa değeri sıralaması bağlı değil. Piyasa Değeri filtresini boş bırakarak test yapabilirsin.');
   const picks=api.activeFilters(rules), cleanPair=p=>p.replace(/\.P$/,'');
   const symbols=pair?[pair+'.P']:await market.universe({list:selection?.list},signal);
   if(!symbols.length)throw Error('Seçimde geçerli Binance USDⓈ-M vadeli parite yok.');
   const item=window.PINE_CATALOG?.find(x=>x.id==='p_czf_vwap_mtf');
   if(!item?.code||!window.PusulaPine)throw Error('CZF MTF gösterge kodu yüklenemedi.');
   let done=0,next=0;const reports=[],prepared=[],missing=[];
   const source=api.candleSpec(rules);
   const withUpper=auto&&api.autoStopVariants(rules).some(v=>v.avwapStop==='upper5');
   const calcRules=auto?{...rules,avwapStop:withUpper?'upper5':'off'}:rules;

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
    if(rules.oiScorePercent&&!aux.oi&&typeof market.aux==='function'){
     const opt=await market.aux(sym,from,to,rules,signal,true).catch(()=>null);
     if(opt?.oi)aux.oi=opt.oi;
    }
    const opts={from,to,size,pair:sym,signal,rules:calcRules,aux,code:item.code,pine:window.PusulaPine};
    if(!auto&&pair&&!picks.length){reports.push({pair:sym,out:await api.backtest12(all,opts)});return;}
    const data=await api.prepareBacktest(all,opts);
    prepared.push({pair:sym,opts,bars:(auto||api.usesStops(rules))?data.bars.filter(b=>b.t>=from):data.bars.filter(b=>b.t>=from&&b.t%Math.round(rules.chart*api.H)===0).map(b=>({t:b.t,o:b.o})),history:data.history.filter(b=>b.t>=from-rules.chart*api.H),scores:data.scores});
   };
   const worker=async()=>{
    while(next<symbols.length){
     signal.throwIfAborted();
     const symbol=symbols[next++];
     try{await getSymbol(symbol);}
     catch(error){if(signal.aborted||symbols.length===1||error?.status===429||error?.status===418)throw error;missing.push(cleanPair(symbol));}
     finally{status.textContent=(auto?'Oto Test':'Backtest')+' · '+(++done)+' / '+symbols.length+' parite · '+missing.length+' paritede veri eksik';}
    }
   };
   const workers=await Promise.allSettled(Array.from({length:Math.min(3,symbols.length)},worker));
   const failure=workers.find(x=>x.status==='rejected');
   if(failure)throw failure.reason;
   const valid=reports.length+prepared.length;
   if(!valid)throw Error('Seçili tarih için doğrulanmış veri bulunamadı; sonuç üretilmedi.');
   const single=Boolean(pair),scope=single?pair:selection?.list?'Favori liste':'Binance USDⓈ-M';
   if(auto){
    variants=await api.autoReplay(prepared,rules,{from,to,size,single,
     signal,onProgress:(i,n)=>{status.textContent='Oto Test · '+i+' / '+n+' kombinasyon';}});
    const base=variants[0];
    autoResult.querySelector('[data-czf-auto-coverage]').textContent=scope+' · '+chosenFrame+' · '+date(from)+' – '+date(to-day)+' UTC · '+valid+'/'+symbols.length+' parite · '+variants.length+' kombinasyon.'+
     (withUpper?'':' Üst AVWAP stopu uyumsuz zaman dilimleri nedeniyle denenmedi.');
    autoResult.querySelector('[data-czf-auto-base]').textContent='Tüm çıkış seçenekleri kapalı: '+usdt(base.net)+' net · '+usdt(base.drawdown)+' düşüş · '+base.n+' işlem.';
    autoSort.value='net';renderAutoRows();showAuto(true);
    status.textContent=missing.length?'Eksik Binance geçmişi nedeniyle hariç: '+missing.sort().join(', '):'Oto Test tamamlandı.';
    return;
   }
   const out=reports.length?reports[0].out:api.replayUniverse(prepared,rules,{from,to,size});
   status.textContent=missing.length?missing.length+' parite eksik Binance geçmişi nedeniyle hariç tutuldu.':'';
   status.title=missing.join(', ');
   renderResult(scope,chosenFrame,out,rules.line,single?null:{valid,total:symbols.length});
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


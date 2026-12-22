(function(){
'use strict';
const matrix=window.PusulaCzfRuleMatrix;
if(!matrix)return;
const klineSteps=[[1440,'1d'],[720,'12h'],[480,'8h'],[360,'6h'],[240,'4h'],[120,'2h'],[60,'1h'],[30,'30m'],[15,'15m'],[5,'5m'],[3,'3m'],[1,'1m']];
function candlePages(minutes,from,to,warm=120,stopFrame=0){
 const groups=new Map();
 for(const t of minutes){
  const [n,interval]=klineSteps.find(([n])=>t%n===0&&(t!==stopFrame||n<=60)),step=n*60000,frame=t*60000;
  const begin=Math.floor(from/frame)*frame-warm*frame,end=Math.floor(to/step)*step;
  const group=groups.get(n)||{source:{step,interval},begin,end,frames:[]};
  group.begin=Math.min(group.begin,begin);group.frames.push(t);groups.set(n,group);
 }
 return [...groups.values()];
}
function format(n){return Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2})}
function mount(host,box,getStudies,getFavorites,status,getBotSelection){
 const section=document.createElement('div');
 section.className='czf-matrix-box';
 section.innerHTML='<div class="czf-matrix-controls"><label>Grafik göstergesi<select class="sel" data-cm="study"></select></label>'+
  '<label>Grafik zamanı<select class="sel" data-cm="chart"></select></label><label>Giriş fonksiyonu<select class="sel" data-cm="entry"></select></label>'+
  '<label>Çıkış fonksiyonu<select class="sel" data-cm="exit"></select></label></div>'+
  '<div class="czf-matrix-controls"><label>Üst gösterge<select class="sel" data-cm="upperStudy"></select></label>'+
  '<label>Üst zaman<select class="sel" data-cm="upper"></select></label><label>Üst fonksiyon<select class="sel" data-cm="condition"></select></label></div>'+
  '<small data-cm-hint></small>';
 const fields=Object.fromEntries([...section.querySelectorAll('select')].map(e=>[e.dataset.cm,e]));
 const hint=section.querySelector('[data-cm-hint]');
 const legacy=box.querySelector('[data-czf-classic-signals]')||box.querySelector('.radar-backtest-form');
 legacy.before(section);
 const label=n=>n>=60?format(n/60)+' sa':n+' dk';
 const off='__off', offRow=[off,'Seçiniz'];
 const options=(el,rows,wanted)=>{
  const current=wanted??el.value;
  el.replaceChildren(...rows.map(([value,name,disabled])=>{const o=new Option(name,String(value));o.disabled=Boolean(disabled);return o;}));
  if(current&& !rows.some(r=>String(r[0])===current))el.add(new Option(current+' · artık listede yok',current));
  if([...el.options].some(o=>o.value===current))el.value=current;
 };
 let studies=[],favorites=[],saved=null;
 const source=box.querySelector('#czfMtfRuleIndicator'),localKey='pc-czf-independent-rules-v2';
 try{
  const legacyKey=source?.value==='s_czf_makine_sta'?'pc-czf-makine-matrix-pref-v1':'pc-czf-matrix-pref-v1';
  const v=JSON.parse(window.localStorage.getItem(localKey)??window.localStorage.getItem(legacyKey)??'null');
  if(v&&typeof v==='object')saved=v;
 }catch(_){}
 function paint(restore=false){
  studies=getStudies();favorites=matrix.times(getFavorites());
  const old=restore?saved:null;
  const byKey=k=>studies.find(x=>x.key===k);
  const rows=studies.map(x=>[x.key,x.name+(matrix.kind(x.id)?'':' · uyumlu sinyal bulunamadı')]);
  options(fields.study,[['','Bot göstergesini kullan'],offRow,...rows,['__classic','Klasik Backtest']],old?.study);
  const state=fields.study.value;
  options(fields.chart,[['','Bot zamanını kullan'],offRow,...favorites.map(n=>[n,label(n)])],old?.chart);
  options(fields.entry,[['','Gösterge varsayılanı'],offRow,...matrix.optionCatalog(byKey(state)?.id,'entry')],old?.entry);
  options(fields.exit,[['','Gösterge varsayılanı'],offRow,...matrix.optionCatalog(byKey(state)?.id,'exit')],old?.exit);
  options(fields.upperStudy,[['','Bot üst göstergesini kullan'],offRow,...rows],old?.upperStudy??undefined);
  const top=fields.upperStudy.value;
  const upperTimes=favorites;
  options(fields.upper,[['','Bot zamanını kullan'],offRow,...upperTimes.map(n=>[n,label(n)])],old?.upperDraft??old?.upper);
  options(fields.condition,[['','Gösterge varsayılanı'],offRow,...matrix.optionCatalog(byKey(top)?.id,'upper')],old?.condition==='none'?off:old?.condition);
  const bot=getBotSelection?.();
  if(getBotSelection)legacy.hidden=!bot?.classicSource;
  hint.textContent=state==='__classic'?'Klasik Backtest seçili; diğer kutulardaki seçimler korunur. Oto Test için bir grafik göstergesi seç.':
   'Seçiniz yalnız o kuralı kapatır; varsayılanı geri getirmez. Grafik göstergesi ve zamanı olmadan test çalışmaz. Çıkış kapalıysa açık stop ve kâr kuralları yine uygulanır.';
 }
 function selections({fallback=false}={}){
  paint();
  const draft=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value]));
  const bot=getBotSelection?.(),byKey=k=>studies.find(x=>x.key===k)?.id;
  const active=draft.study!=='__classic'&&(Object.entries(draft).some(([key,value])=>Boolean(value)&&!(key==='upperStudy'&&value===off))||fallback||bot?.historyOnly);
  const study=draft.study===off?'':draft.study||bot?.study||'';
  const chart=draft.chart===off?0:Number(draft.chart||bot?.chart||0);
  const upper=draft.upper===off?0:Number(draft.upper||bot?.upper||0);
  const needUpperStop=box.querySelector('input[name="czfAvwapStop"]:checked')?.value.startsWith('upper');
  const upperStudy=draft.upperStudy===off||!upper||(draft.condition===off&&!needUpperStop)?'':draft.upperStudy||((byKey(study)==='p_czf_liq'&&bot?.upper)?study:'');
  const pick=(key,id,role)=>draft[key]||matrix.options(id,role)[0]?.[0]||'';
  const legacyEntry=!draft.study&&byKey(study)==='p_czf_liq'?(bot?.mode==='none'?'none':'signal'):!draft.study&&bot?.classicSource?(bot.mode==='none'?'none':bot.mode==='signal'?'signal':(bot.mode==='line'?'birth':'both')+bot.line):'';
  const entry=draft.entry===off?'none':draft.entry||legacyEntry||pick('entry',byKey(study),'entry');
  const error=active&&!study?'Grafik göstergesi kapalı. Oto Test için bir gösterge seç.':active&&!chart?'Grafik zamanı kapalı. Oto Test için bir zaman seç.':'';
  return {studies,favorites:matrix.times([...favorites,...(bot?[bot.chart,bot.upper]:[])]),draft,error,
   plan:active&&!error?{study,chart,entry,exit:draft.exit===off?'none':draft.exit||((byKey(study)==='p_czf_liq'&&bot?.exitMode)||pick('exit',byKey(study),'exit')),
   upperStudy,upper:upperStudy?upper:null,condition:upperStudy&&draft.condition!==off?(draft.condition||((byKey(upperStudy)==='p_czf_liq'&&bot?.upperMode)||pick('condition',byKey(upperStudy),'upper'))):'none'}:null};
 }
 function persist(reset=false){
  const x=selections();
  try{
   saved=reset?{}:x.draft;
   window.localStorage.setItem(localKey,JSON.stringify(saved));
   if(reset)for(const field of Object.values(fields))field.value='';
   paint(!reset);return !reset;
  }catch(_){status.textContent='Kural bu cihazda kaydedilemedi.';return true;}
 }
 Object.values(fields).forEach(x=>{x.addEventListener('change',()=>paint());x.addEventListener('focus',()=>paint());});
 paint(true);
 host._czfMatrix={paint,selections,persist};
}
function mountResults(card,onRerun,trigger){
 const p=document.createElement('section');p.id=trigger?.getAttribute('aria-controls')||'czfRuleMatrixResults';p.className='czf-mtf-builder-results';p.hidden=true;p.setAttribute('aria-label','Seçili kuralın test sonucu');
 p.innerHTML='<div class="czf-auto-heading"><strong>Kurallar · Test sonuçları</strong> <button type="button" class="sc-ai-perf-btn" data-m-close>Kapat</button> <button type="button" class="sc-ai-perf-btn" data-m-rerun>Oto Testi Yeniden Çalıştır</button> <button type="button" class="sc-ai-perf-btn" data-m-dl>İşlemleri indir (CSV)</button></div>'+
  '<p data-m-note></p><dl class="czf-rule-stats" data-m-stats></dl>'+
  '<div class="czf-mtf-detail-scroll"><table class="czf-mtf-report-table"><thead><tr><th>Kural</th><th>Net USDT</th><th>En büyük zarar</th><th>En yüksek kâr</th><th>İşlem</th><th>Açık K/Z</th></tr></thead><tbody data-m-summary></tbody></table></div>'+
  '<details open><summary>Parite kapsamı</summary><div class="czf-mtf-detail-scroll"><table class="czf-mtf-report-table" aria-label="Parite kapsamı"><thead><tr><th>Parite</th><th>Durum</th><th>Kapanan</th><th>Açık</th><th>Açıklama</th></tr></thead><tbody data-m-coverage></tbody></table></div></details>'+
  '<h4>İşlem dökümü · giriş zamanına göre</h4><div class="czf-mtf-detail-scroll"><table class="czf-mtf-report-table" aria-label="Test işlem dökümü"><thead><tr><th>Parite</th><th>Yön</th><th>Durum</th><th>Giriş (UTC)</th><th>Giriş fiyatı</th><th>Çıkış (UTC)</th><th>Çıkış fiyatı</th><th>Giriş sinyali</th><th>Çıkış nedeni</th><th>Net USDT</th><th>Açık K/Z USDT</th></tr></thead><tbody data-m-trades></tbody></table></div>'+
  '<button type="button" class="sc-ai-perf-btn" data-m-more>Sonraki 100 işlem</button>';
 card.append(p);
 const q=s=>p.querySelector(s),dollars=x=>format(x)+' USDT',stamp=t=>Number.isFinite(t)?new Date(t).toISOString():'';
 const heads=['Parite','Yön','Durum','Giriş (UTC)','Giriş fiyatı','Çıkış (UTC)','Çıkış fiyatı','Giriş sinyali','Çıkış nedeni','Net USDT','Açık K/Z USDT','Kural'];
 let all=[],take=100,rule='';
 const values=t=>[t.sym,t.side===1?'LONG':'SHORT',t.status,stamp(t.at),t.price,stamp(t.exitAt),t.exit,
   t.rule==='signal'?'Gösterge sinyali':'#'+t.line+' AVWAP',t.reason??(t.partial?'%2 kârda %'+t.partial.pct+' kapandı; kalanı açık':null),t.net,t.unrealized];
 function addRow(body,arr){
  const row=body.insertRow();for(const v of arr)row.insertCell().textContent=v==null?'—':String(v);
 }
 function metric(label,value){const wrapper=document.createElement('div'),term=document.createElement('dt'),v=document.createElement('dd');term.textContent=label;v.textContent=value;wrapper.append(term,v);q('[data-m-stats]').append(wrapper);}
 function paint(){
  const body=q('[data-m-trades]');body.replaceChildren();
  for(const t of all.slice(0,take)){const a=values(t);addRow(body,a.map((v,i)=>typeof v==='number'&&i!==4&&i!==6?format(v):v));}
  if(!all.length){const c=body.insertRow().insertCell();c.colSpan=11;c.textContent='Bu aralıkta açılan veya kapanan işlem yok.';}
  q('[data-m-more]').hidden=take>=all.length;
 }
 const state=open=>{p.hidden=!open;if(trigger){trigger.setAttribute('aria-controls',p.id);trigger.setAttribute('aria-expanded',String(open));}};
 q('[data-m-close]').onclick=()=>{state(false);trigger?.focus();};
 p.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();state(false);trigger?.focus();}});
 q('[data-m-rerun]').onclick=()=>onRerun?.();
 q('[data-m-more]').onclick=()=>{take+=100;paint();};
 q('[data-m-dl]').onclick=()=>{
  if(!all.length)return;
  const csv=matrix.csvReport(heads,all.map(t=>[...values(t),rule]));
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='czf-mtf-islemler.csv';a.hidden=true;document.body.append(a);
  try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
 };
 return {has:()=>Boolean(rule),toggle:()=>state(p.hidden),reset:()=>{all=[];rule='';state(false);},
  show:(result,note,auto)=>{
   const {label,out}=result.rows[0];rule=label;all=matrix.tradeReport(out);take=100;
   q('[data-m-rerun]').hidden=!auto;q('[data-m-dl]').disabled=!all.length;q('[data-m-note]').textContent=note;
   for(const key of ['summary','stats','coverage'])q('[data-m-'+key+']').replaceChildren();
   let worst=null,best=null;
   for(const t of out.trades){if(t.net<0&&(!worst||t.net<worst.net))worst=t;if(t.net>0&&(!best||t.net>best.net))best=t;}
   const resultLabel=t=>t?dollars(t.net)+' · '+t.sym:'—';
   addRow(q('[data-m-summary]'),[label,format(out.net),worst?format(worst.net):null,best?format(best.net):null,out.n,format(out.unrealized)]);
   metric('Kazanma oranı',out.n?'%'+format(100*out.wins/out.n):'—');metric('Toplam net kâr / zarar',result.coverage?dollars(out.net):'—');
   metric('En büyük zarar · tek işlem',resultLabel(worst));metric('En yüksek kâr · tek işlem',resultLabel(best));
   metric('Kapanan işlem',String(out.n));metric('Dönem sonunda açık',String(out.openCount));metric('Açık kâr / zarar',result.coverage?dollars(out.unrealized):'—');
   for(const c of result.roster)addRow(q('[data-m-coverage]'),[c.symbol,c.ok?'Test edildi':'Atlandı',c.closed,c.open,c.reason||'—']);
   state(true);paint();
  }};
}
async function execute({config,load,universe,pair,list,from,to,size,limit,signal,onProgress,pine,rules={},loadAux}){
 const {plan,favorites,studies}=config;
 const api=window.PusulaCzfMtf,scan=api?.scanSettings(rules),hard=api?.activeFilters(rules)||[],threshold=api?.qualityThreshold(rules)||0;
 if(threshold&&threshold>api.maxQuality(rules))throw Error('Seçili kalite eşiğine açık desteklerle ulaşılamıyor; kaliteyi Seçiniz yap veya destekleri seç.');
 if(scan?.cap)throw Error('Geçmiş piyasa değeri sıralaması doğrulanamıyor. Test için Piyasa Değeri filtresini kapat.');
 if(!matrix.valid(plan,studies,favorites))throw Error('Kurallar bölümünde gösterge, zaman veya fonksiyon uyumsuz. Seçimlerin değiştirilmedi; varsa üst zaman grafik zamanından büyük ve onun katı olmalı.');
 const byKey=new Map(studies.map(x=>[x.key,x])),agenda=new Map();
 const study=byKey.get(plan.study),upperStudy=plan.upper?byKey.get(plan.upperStudy):null;
 const stop=api?.stopSettings(rules),usesStop=api?.usesStops(rules)||false;
 if(stop?.adaptiveStop&&(study.id!=='p_czf_liq'||plan.chart!==120))throw Error('Yapısal stop yalnız LIQ-CZF ve 2 saatlik giriş için kullanılabilir.');
 const upperStop=stop?.avwapStop.startsWith('upper'),chartStop=stop?.avwapStop.startsWith('chart');
 if(chartStop&&!matrix.hasAvwap(study.id))throw Error('Grafik #1 AVWAP kâr stopu için grafik göstergesi AVWAP desteklemeli.');
 if(upperStop&&!matrix.hasAvwap(upperStudy?.id))throw Error('Üst #1 AVWAP kâr stopu için Kurallar’da AVWAP destekleyen üst gösterge ve üst zaman seç.');
 const mins=[...new Set([plan.chart,...(upperStudy?[plan.upper]:[])])];
 const liqSelected=[study,upperStudy].some(st=>matrix.kind(st?.id)==='liq');
 const liqWarm=liqSelected?Math.max(120,...[study,upperStudy].filter(st=>st?.id==='p_czf_liq').map(st=>{const v=matrix.liqInputs(st.inputs);return Math.ceil((v['Haftalık MTF Takip Çizgisi']?28*1440:v['Günlük MTF Çizgi ve Blok Dönüşü']?4*1440:0)/Math.min(...mins));})):120;
 const warm=liqSelected?liqWarm:[study,upperStudy].some(st=>matrix.kind(st?.id)==='makine')?300:120;
 const warnings=matrix.liqRuleWarnings(study?.id==='p_czf_liq'?study.inputs:{},plan.chart);
 if(warnings.length)throw Error(warnings.join(' '));
 const groups=candlePages(mins,from,to,warm,usesStop?plan.chart:0);
 agenda.set(plan.study+'|'+plan.chart,[study,plan.chart]);
 if(upperStudy)agenda.set(plan.upperStudy+'|'+plan.upper,[upperStudy,plan.upper]);
 const chosen=list||!pair?await universe({list},signal):[pair];
 const symbols=[...new Set(Array.isArray(chosen)?chosen:chosen?.symbols||[])];
 const roster=new Map();
 for(const pair of symbols){const symbol=pair.replace(/\.P$/,'');roster.set(symbol,{symbol,ok:false,reason:'Test edilmedi.'});}
 for(const c of chosen?.excluded||[])if(!roster.has(c.symbol))roster.set(c.symbol,{symbol:c.symbol,ok:false,reason:c.reason});
 if(!roster.size)throw Error('Seçimde parite yok.');
 const prepared=[];
 const pageCount=groups.reduce((n,g)=>n+Math.ceil((g.end-g.begin)/(1000*g.source.step)),0);
 for(let j=0;j<symbols.length;j++){
  signal.throwIfAborted();
  const s=symbols[j].replace(/\.P$/,'');onProgress('Veri · '+(j+1)+' / '+symbols.length+' · '+s);
  try{
   const cache=new Map(),rawByFrame=new Map(),series=new Map();
   let pageIndex=0;
   for(const g of groups){
    const data=[],{source}=g;
    for(let c=g.begin;c<g.end;){
     const end=Math.min(c+1000*source.step,g.end);signal.throwIfAborted();
     onProgress('Veri · '+(j+1)+' / '+symbols.length+' · '+s+' · '+source.interval+' · '+(++pageIndex)+' / '+pageCount+' sayfa');
     const page=await load(s,c,end,signal,source);data.push(...matrix.checked(page,c,end,source.step));c=end;
    }
    for(const t of g.frames){rawByFrame.set(t,data);cache.set(t,matrix.aggregate(data,t));}
   }
   let studyIndex=0;const liqNotes=[];
   for(const [key,[st,t]]of agenda){
    signal.throwIfAborted();onProgress('Gösterge · '+(j+1)+' / '+symbols.length+' · '+s+' · '+(++studyIndex)+' / '+agenda.size);
    let inputStudy=st;
    if(st.id==='p_czf_liq'){
     const inp=matrix.liqInputs(st.inputs);
     if(inp['Gerçekleşmiş Tasfiye Desteği'])liqNotes.push('Geçmiş gerçek tasfiye arşivi yok; destek puanı hesaplanmadı.');
     if(inp['OI Uyumsuzluğu Puanı']){
      let aux={};try{if(loadAux)aux=await loadAux(s,from,to,{...rules,matrixMinutes:t},signal,true);}catch(e){if(signal.aborted||e?.status===429||e?.status===418)throw e;}
      if(!aux?.oi?.length)liqNotes.push('OI geçmişi yok; destek puanı hesaplanmadı.');
      inputStudy={...st,aux};
     }
    }
    series.set(key,await matrix.study(rawByFrame.get(t),inputStudy,t,pine,s,cache));
   }
   let market,note=[...new Set(liqNotes)].join(' ');
   if(hard.length||scan?.oiScorePercent){
    const auxRules={...rules,matrixMinutes:plan.chart};let aux={};
    if(scan.filters.funding){
     if(!loadAux)throw Error('Fonlama geçmişi kaynağı bağlı değil.');
     aux=await loadAux(s,from,to,auxRules,signal);
    }
    if(scan.oiScorePercent){
     try{
      if(loadAux)Object.assign(aux,await loadAux(s,from,to,auxRules,signal,true));
     }catch(e){if(signal.aborted||e?.status===429||e?.status===418)throw e;}
    }
    market=api.ruleMarketFrames(cache.get(plan.chart),plan.chart,rules,aux,s);
    const window=[...market].filter(([t])=>t>=from&&t<to).map(([,x])=>x);
    if(hard.some(([k])=>!window.some(x=>Number.isFinite(x.qualityMetrics?.[k]))))
     throw Error('Açık filtrelerden en az biri için doğrulanmış geçmiş veri yok.');
    if(scan.oiScorePercent&&window.some(x=>!Number.isFinite(x.oiChange)))
     note+=(note?' ':'')+'OI geçmişi eksik olan mumlarda OI puanı eklenmedi.';
   }
   const rawStop=usesStop?rawByFrame.get(plan.chart):null;
   const stopStep=rawStop?.[0]?.[6]-rawStop?.[0]?.[0]+1;
   const stopBars=rawStop?api.normalize(stop?.adaptiveStop?rawStop:rawStop.filter(b=>b[0]>=from)):null;
   prepared.push({pair:s,series,bars:cache,market,stopBars,stopStep});roster.set(s,{symbol:s,ok:true,closed:0,open:0,reason:note});
  }catch(e){if(signal.aborted||e?.status===429||e?.status===418)throw e;roster.set(s,{symbol:s,ok:false,reason:e?.message||'Mum verisi alınamadı.'});}
 }
 signal.throwIfAborted();
 const nm=(id,k,v)=>v==='none'?'Kapalı':matrix.options(id,k).find(x=>x[0]===v)?.[1]||v;
 onProgress('Seçili kural test ediliyor');
 const label=study.name+' '+plan.chart+'dk · '+nm(study.id,'entry',plan.entry)+' → '+nm(study.id,'exit',plan.exit)+(upperStudy?' · Üst: '+upperStudy.name+' '+plan.upper+'dk '+nm(upperStudy.id,'upper',plan.condition):' · Üst yok');
 const policy=api?{gate:hard.length>0,rank:rows=>api.rankedAt(rows,scan.scanLimit),
   score:(bar,side)=>api.qualityScore(bar,rules,side),threshold}:null;
 const risk=usesStop?{stop,check:api.stopReplayBar,avwap:api.avwapExit,pnl:api.stagePnl,anchor:api.adaptiveAnchor}:null;
 const out=matrix.replay(prepared,plan,{from,to,size,positionLimit:limit,policy,risk});
 for(const t of out.trades)roster.get(t.sym).closed++;
 for(const t of out.openTrades)roster.get(t.sym).open++;
 const rows=[{label,out}];
 const result=[...roster.values()];
 return {rows,roster:result,coverage:prepared.length,total:result.length,skips:result.filter(x=>!x.ok).map(x=>x.symbol+': '+x.reason)};

}
window.PusulaCzfRuleBuilder={mount,mountResults,execute};
})();

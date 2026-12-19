(function(){
'use strict';
const matrix=window.PusulaCzfRuleMatrix;
if(!matrix)return;
const klineSteps=[[1440,'1d'],[720,'12h'],[480,'8h'],[360,'6h'],[240,'4h'],[120,'2h'],[60,'1h'],[30,'30m'],[15,'15m'],[5,'5m'],[3,'3m'],[1,'1m']];
function candlePages(minutes,from,to){
 const groups=new Map();
 for(const t of minutes){
  const [n,interval]=klineSteps.find(([n])=>t%n===0),step=n*60000,frame=t*60000;
  const begin=Math.floor(from/frame)*frame-120*frame,end=Math.floor(to/step)*step;
  const group=groups.get(n)||{source:{step,interval},begin,end,frames:[]};
  group.begin=Math.min(group.begin,begin);group.frames.push(t);groups.set(n,group);
 }
 return [...groups.values()];
}
function format(n){return Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2})}
function mount(host,box,getStudies,getFavorites,status){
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
 const legacy=box.querySelector('.radar-backtest-form');
 legacy.before(section);
 const label=n=>n>=60?format(n/60)+' sa':n+' dk';
 const options=(el,rows,wanted)=>{
  const current=wanted??el.value;
  el.replaceChildren(...rows.map(([value,name,disabled])=>{const o=new Option(name,String(value));o.disabled=Boolean(disabled);return o;}));
  if(rows.some(r=>String(r[0])===current&&!r[2]))el.value=current;
 };
 let studies=[],favorites=[],saved=null;
 const localKey='pc-czf-matrix-pref-v1';
 try{const v=JSON.parse(window.localStorage.getItem(localKey)||'null');if(v&&typeof v==='object')saved=v;}catch(_){}
 function paint(restore=false){
  studies=getStudies();favorites=matrix.times(getFavorites());
  const old=restore?saved:null;
  const byKey=k=>studies.find(x=>x.key===k);
  const rows=studies.map(x=>[x.key,x.name+(matrix.kind(x.id)?'':' · bu motora bağlı değil'),!matrix.kind(x.id)]);
  options(fields.study,[['','Seçiniz'],...rows,['__classic','Klasik CZF MTF']],old?.study);
  const state=fields.study.value,hasStudy=Boolean(byKey(state));
  options(fields.chart,[['','Seçiniz'],...favorites.map(n=>[n,label(n)])],old?.chart);
  options(fields.entry,matrix.options(byKey(state)?.id,'entry'),old?.entry);
  options(fields.exit,matrix.options(byKey(state)?.id,'exit'),old?.exit);
  options(fields.upperStudy,[['','Üst koşul yok'],...rows],old?.upperStudy);
  const top=fields.upperStudy.value;
  const upperTimes=favorites;
  options(fields.upper,[['','Seçiniz'],...upperTimes.map(n=>[n,label(n)])],old?.upperDraft??old?.upper);
  options(fields.condition,top?matrix.options(byKey(top)?.id,'upper'):[['none','Yok']],old?.condition);
  const classic=state==='__classic';
  legacy.hidden=!classic&&(hasStudy||Boolean(fields.chart.value||top||fields.upper.value));
  for(const k of ['chart','upperStudy','upper'])fields[k].disabled=classic||((k==='chart'||k==='upper')&&!favorites.length);
  fields.entry.disabled=fields.exit.disabled=!hasStudy;
  fields.condition.disabled=classic||!top;
  hint.textContent=classic?'Klasik seçim ve kayıtlar korunur.':!favorites.length?'Önce desteklenen bir zaman dilimini favorilere ekle.':
   'Gösterge ve zaman ayrı seçilir. Üst koşul için büyük ve uyumlu bir zaman seç. Oto Test uygun kombinasyonları tarar; açık Test Et işlemleri değişmez.';
 }
 function selections(auto=false){
  paint();
  const s=fields.study.value,active=s!=='__classic'&&Boolean(s||fields.chart.value||fields.upperStudy.value||fields.upper.value||
   (auto&&studies.some(x=>matrix.kind(x.id))));
  return {studies,favorites,plan:active?{study:s,chart:Number(fields.chart.value),entry:fields.entry.value,exit:fields.exit.value,
   upperStudy:fields.upperStudy.value,upper:fields.upperStudy.value?Number(fields.upper.value):null,condition:fields.condition.value}:null};
 }
 function persist(reset=false){
  const x=selections();if(x.plan&&!reset&&!matrix.valid(x.plan,x.studies,x.favorites)){status.textContent='Gösterge, grafik zamanı ve fonksiyonları seç; üst zaman grafik zamanından büyük ve onun katı olmalı.';return true;}
  try{
   saved=reset?null:!x.plan?(fields.study.value==='__classic'?{study:'__classic'}:null):{...Object.fromEntries(Object.entries(x.plan).map(([k,v])=>[k,String(v??'')])),upperDraft:fields.upper.value};
   if(!saved)window.localStorage.removeItem(localKey);else window.localStorage.setItem(localKey,JSON.stringify(saved));
   if(reset)for(const field of Object.values(fields))field.value='';
   paint(!reset);return Boolean(x.plan)&&!reset;
  }catch(_){status.textContent='Kural bu cihazda kaydedilemedi.';return Boolean(x.plan);}
 }
 Object.values(fields).forEach(x=>{x.addEventListener('change',()=>paint());x.addEventListener('focus',()=>paint());});
 paint(true);
 host._czfMatrix={paint,selections,persist};
}
function mountResults(card,onRerun,trigger){
 const p=document.createElement('section');p.id='czfRuleMatrixResults';p.className='czf-mtf-builder-results';p.hidden=true;p.setAttribute('aria-label','Kural kombinasyonları');
 p.innerHTML='<div class="czf-auto-heading"><strong>Kurallar · Test sonuçları</strong> <button type="button" class="sc-ai-perf-btn" data-m-close>Kapat</button> <button type="button" class="sc-ai-perf-btn" data-m-rerun>Oto Testi Yeniden Çalıştır</button> <button type="button" class="sc-ai-perf-btn" data-m-dl>CSV</button></div>'+
   '<p data-m-note></p><div class="czf-mtf-detail-scroll"><table class="czf-mtf-report-table"><thead><tr><th>Kural</th><th>Net USDT</th><th>Düşüş</th><th>İşlem</th><th>Açık K/Z</th></tr></thead><tbody></tbody></table></div>'+
   '<button type="button" class="sc-ai-perf-btn" data-m-more>Sonraki 100</button>';
 card.append(p);
 let rows=[],take=100;
 function paint(){
  const body=p.querySelector('tbody');body.replaceChildren();
  for(const r of rows.slice(0,take)){
   const tr=body.insertRow();
   for(const v of [r.label,format(r.out.net),format(r.out.drawdown),r.out.n,format(r.out.unrealized)])tr.insertCell().textContent=String(v);
  }
  p.querySelector('[data-m-more]').hidden=take>=rows.length;
 }
 const state=(open)=>{p.hidden=!open;if(trigger){trigger.setAttribute('aria-controls',p.id);trigger.setAttribute('aria-expanded',String(open));}};
 p.querySelector('[data-m-close]').onclick=()=>{state(false);trigger?.focus();};
 p.querySelector('[data-m-rerun]').onclick=()=>onRerun?.();
 p.querySelector('[data-m-more]').onclick=()=>{take+=100;paint();};
 p.querySelector('[data-m-dl]').onclick=()=>{
  if(!rows.length)return;
  const data=rows.map(r=>[r.label,r.out.net,r.out.drawdown,r.out.n,r.out.unrealized]);
  const text=[['Kural','Net USDT','Düşüş','İşlem','Açık K/Z'],...data].map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='czf-mtf-kurallar.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 return {has:()=>rows.length>0,hidden:()=>p.hidden,toggle:()=>state(p.hidden),
  reset:()=>{rows=[];p.hidden=true;if(trigger){trigger.setAttribute('aria-controls','czfAutoResults');trigger.setAttribute('aria-expanded','false');}},
  show:(r,note,auto)=>{rows=r;take=100;p.querySelector('[data-m-rerun]').hidden=!auto;p.querySelector('[data-m-note]').textContent=note;state(true);paint();}};
}
async function execute({config,auto,load,universe,pair,list,from,to,size,limit,signal,onProgress,pine}){
 const {plan,favorites,studies}=config;
 if(!auto&&!matrix.valid(plan,studies,favorites))throw Error('Gösterge, grafik zamanı ve fonksiyonları seç. Üst koşul varsa üst zaman grafik zamanından büyük ve onun katı olmalı.');
 const combinations=auto?[...matrix.plans(studies,favorites)]:[plan];
 if(!combinations.length)throw Error('Oto Test için grafiğe desteklenen bir gösterge aç ve bir zaman dilimini favorilere ekle.');
 const mins=[...new Set(combinations.flatMap(p=>[p.chart,...(p.upper?[p.upper]:[])]))];
 const groups=candlePages(mins,from,to),byKey=new Map(studies.map(x=>[x.key,x]));
 const agenda=new Map();for(const p of combinations){
  agenda.set(p.study+'|'+p.chart,[byKey.get(p.study),p.chart]);
  if(p.upper)agenda.set(p.upperStudy+'|'+p.upper,[byKey.get(p.upperStudy),p.upper]);
 }
 const symbols=pair?[pair]:await universe({list},signal);if(!symbols.length)throw Error('Binance vadeli parite yok.');
 const prepared=[],skips=[];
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
   let studyIndex=0;
   for(const [key,[st,t]]of agenda){
    signal.throwIfAborted();onProgress('Gösterge · '+(j+1)+' / '+symbols.length+' · '+s+' · '+(++studyIndex)+' / '+agenda.size);
    series.set(key,await matrix.study(rawByFrame.get(t),st,t,pine,s,cache));
   }
   prepared.push({pair:s,series,bars:cache});
  }catch(e){if(signal.aborted||symbols.length===1||e?.status===429||e?.status===418)throw e;skips.push(s+': '+e.message);}
 }
 if(!prepared.length)throw Error('Tam verisi ve çalışır çıktısı olan parite yok. '+skips.slice(0,2).join('; '));
 const rows=[];
 for(let j=0;j<combinations.length;j++){
  signal.throwIfAborted();
  const p=combinations[j],a=byKey.get(p.study),b=p.upperStudy?byKey.get(p.upperStudy):null;
  const nm=(id,k,v)=>matrix.options(id,k).find(x=>x[0]===v)?.[1]||v;
  const label=a.name+' '+p.chart+'dk · '+nm(a.id,'entry',p.entry)+' → '+nm(a.id,'exit',p.exit)+(b?' · Üst: '+b.name+' '+p.upper+'dk '+nm(b.id,'upper',p.condition):' · Üst yok');
  rows.push({label,out:matrix.replay(prepared,p,{from,to,size,positionLimit:limit})});
  if(j%12===0){onProgress('Oto Test · '+(j+1)+' / '+combinations.length);await new Promise(r=>setTimeout(r,0));}
 }
 return {rows:rows.sort((a,b)=>b.out.net-a.out.net||a.out.drawdown-b.out.drawdown),coverage:prepared.length,total:symbols.length,skips};
}
window.PusulaCzfRuleBuilder={mount,mountResults,execute};
})();

/* Read-only, independent project. No bot, trade, account or notification API. */
(function(root){
'use strict';
const labels={RISK_ON:'Risk iştahı destekleniyor',RISK_OFF:'Risk baskısı',KARISIK:'Karışık / bekle',VERI_YOK:'Veri yetersiz'};
const colors={RISK_ON:'#23845f',RISK_OFF:'#d06464',KARISIK:'#ad8c3a',VERI_YOK:'currentColor'};
const fmt=x=>Number.isFinite(x)?x.toLocaleString('tr-TR',{maximumFractionDigits:1}):'—';
const date=x=>typeof x==='string'?x.slice(0,10).split('-').reverse().join('.'):'—';
const sources={netliq:'https://fred.stlouisfed.org/series/WALCL',inflation:'https://fred.stlouisfed.org/series/CPIAUCSL',STABLE_USD:'https://defillama.com/stablecoins'};
function available(d,now=Date.now()){
 const t=Date.parse(d?.generatedAt);
 return d?.version===1&&d?.mode==='SHADOW_RESEARCH'&&Number.isFinite(t)&&t<=now+60000&&now-t<72*3600000&&Array.isArray(d.horizons)&&Array.isArray(d.validation)&&Array.isArray(d.history);
}
function classify(s){
 if(!Number.isFinite(s)||s< -100||s>100)return 'VERI_YOK';
 return s>=20?'RISK_ON':s<=-20?'RISK_OFF':'KARISIK';
}
function render(pane,d,now=Date.now()){
 const el=pane.querySelector('#pcMacroEarlyRows'),status=pane.querySelector('#pcMacroEarlyStatus');el.replaceChildren();
 const valid=available(d,now);
 const item=(parent,tag,txt,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=txt;parent.append(n);return n;};
 const row=(parent,name,value,note)=>{const a=item(parent,'div','','pc-pulse-row');item(a,'span',name);item(a,'strong',value);item(a,'small',note);return a;};
 if(!valid){status.textContent='Güncel ve doğrulanabilir makro veri yok. Eski/zamanı geçersiz kayıttan uyarı oluşturulmaz.';if(d?.generatedAt)item(el,'p','Son veri: '+date(d.generatedAt),'pc-market-analysis-note');return false;}
 status.textContent='Araştırma / gölge mod · veri '+date(d.generatedAt)+' UTC · bot işlemlerine müdahale yok.';
 for(const h of d.horizons){
  const regime=classify(h.score),section=item(el,'details','');section.open=h.horizon===30;
  const summary=item(section,'summary',h.horizon+' günlük görünüm · '+fmt(h.score)+' / 100 · '+labels[regime]);summary.style.color=colors[regime];
  const previous=d.history.filter(x=>x.date<h.date).at(-7)?.[String(h.horizon)];
  const change=Number.isFinite(h.score)&&Number.isFinite(previous)?h.score-previous:null;
  const prevRegime=classify(previous);
  row(section,'Kapsam',fmt(h.coverage)+'%','Sinyal eşiği ±20; puan, yükseliş olasılığı değildir.');
  if(regime!=='VERI_YOK')row(section,'Erken uyarı',prevRegime!==regime&&prevRegime!=='VERI_YOK'?'Rejim değişimi':labels[regime],Number.isFinite(change)?'Son 7 gün puan farkı: '+(change>0?'+':'')+fmt(change):'Karşılaştırma verisi yok.');
  for(const g of h.groups||[]){
   const gd=item(section,'details','');item(gd,'summary',g.name+' · '+fmt(g.score)+' · ağırlık %'+fmt(g.weight));
   for(const m of g.metrics||[]){
    const r=row(gd,m.name,Number.isFinite(m.value)?(m.value>0?'+':'')+fmt(m.value)+(m.unit==='pp'?' yp':'%'):'—',
     m.date?'Son gözlem: '+date(m.date)+' · '+m.days+' günlük değişim · puan '+fmt(m.score):'Eksik/eski veri; skorlanmadı.');
    const src=sources[m.id]||('https://fred.stlouisfed.org/series/'+encodeURIComponent(m.id));
    const link=item(r,'a','Kaynak');link.href=src;link.target='_blank';link.rel='noopener noreferrer';
   }
  }
 }
 const v=item(el,'details','');v.open=true;item(v,'summary','BTC geçmiş doğrulaması (keşifsel)');
 item(v,'p','2021–2022 ve 2023 sonrası ayrı; çakışmayan getiri pencereleri. Son revizyonlu veriye tahmini yayın gecikmeleri uygulanmıştır; gerçek zamanlı tarihsel veri kopyası değildir.','pc-market-analysis-note');
 for(const x of d.validation){
  row(v,x.start.slice(0,4)+'–'+x.end.slice(0,4)+' · '+x.horizon+' gün',
   fmt(x.hitRate)+'% yön uyumu',x.directional+' yönlü / '+x.n+' pencere · '+x.neutral+' karışık · aynı pencerelerde sürekli yükseliş varsayımı '+fmt(x.matchedAlwaysUp)+'% · Risk-on ort. '+fmt(x.avgOn)+'% / Risk-off ort. '+fmt(x.avgOff)+'%'+(x.directional<30?' · küçük örneklem':''));
 }
 item(el,'p','ETF net akımları, global kredi, Çin likiditesi ve haber sürprizleri için güvenilir zaman serisi bağlantısı henüz yok; puana eklenmez. Stablecoin arzı doğrudan net sermaye girişi değildir. Puan bir işlem önerisi değildir.','pc-market-analysis-note');
 return true;
}
function bind(pane,get=()=>fetch(new URL('macro-early-warning/snapshot.json',document.baseURI),{cache:'no-store',signal:AbortSignal.timeout(10000)})){
 if(!pane)return ()=>{};
 let pending=null,last=0;
 const button=pane.querySelector('#pcMacroEarlyRefresh'),status=pane.querySelector('#pcMacroEarlyStatus');
 function load(force=false){
  if(pending)return pending;
  if(!force&&last&&Date.now()-last<300000)return Promise.resolve();
  button.disabled=true;status.textContent='Makro araştırma özeti okunuyor…';
  pending=Promise.resolve().then(get).then(r=>{if(!r.ok)throw Error('Kaynak yok');return r.json();}).then(d=>{render(pane,d);last=Date.now();}).catch(()=>{render(pane,null);}).finally(()=>{button.disabled=false;pending=null;});
  return pending;
 }
 button.addEventListener('click',()=>load(true));return load;
}
const api={available,classify,render,bind};if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaMacroEarly=api;
})(globalThis);

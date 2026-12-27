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
function render(pane,d,now=Date.now(),extra={}){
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
 const fresh=(obj,days)=>{const t=Date.parse(obj?.generatedAt);return Number.isFinite(t)&&t<=now+60000&&now-t<days*86400000;};
 const info=item(el,'details','');info.open=true;item(info,'summary','Küresel kredi ve Çin likiditesi · BIS');
 if(fresh(extra.bis,35)&&extra.bis.mode==='BIS_CONTEXT_ONLY'){
  const g=extra.bis.sources?.gli,c=extra.bis.sources?.cb;
  const periodAge=p=>{const m=String(p||'').match(/^(\d{4})-(?:Q([1-4])|(\d{2}))$/);const n=new Date(now);return m?(n.getUTCFullYear()-Number(m[1]))*12+n.getUTCMonth()+1-(m[2]?Number(m[2])*3:Number(m[3])):Infinity;};
  if(g?.ready&&periodAge(g.period)>=0&&periodAge(g.period)<=6)row(info,'ABD dışı USD kredisi',fmt(g.creditTrillionUSD)+' trilyon USD',g.period+' · yıllık '+fmt(g.yoyPct)+'% · BIS GLI; kredi stoku, net kripto girişi değil.');
  else row(info,'ABD dışı USD kredisi','Veri yok / eski','BIS GLI');
  if(c?.ready&&periodAge(c.period)>=0&&periodAge(c.period)<=4)row(info,'Çin merkez bankası varlıkları',fmt(c.assetsTrillionCNY)+' trilyon CNY',c.period+' · yıllık '+fmt(c.yoyPct)+'% · BIS CBTA; yerel para, M2 değil.');
  else row(info,'Çin merkez bankası varlıkları','Veri yok / eski','BIS CBTA');
 }else row(info,'BIS verileri','Taze veri bekleniyor','Ayrı arka plan göstergesi, mevcut puana dahil edilmez.');
 const bisLink=item(info,'a','Kaynak: Bank for International Settlements');bisLink.href='https://data.bis.org/topics/GLI';bisLink.target='_blank';bisLink.rel='noopener noreferrer';
 item(info,'p','Çeyreklik kredi ve aylık bilanço verileri gecikmeli; günlük fiyat tahmini değildir. Kaynak: BIS.','pc-market-analysis-note');
 const flows=item(el,'details','');flows.open=true;item(flows,'summary','ABD uluslararası sermaye akımı · Treasury TIC');
 const tic=extra.tic,releaseT=Date.parse(tic?.releaseDate);
 if(fresh(tic,35)&&tic.mode==='TIC_FLOW_CONTEXT_ONLY'&&Number.isFinite(releaseT)&&releaseT<=now&&now-releaseT<75*86400000){
  const usd=x=>Number.isFinite(x)?(x>0?'+':'')+fmt(x)+' milyar USD':'Veri yok';
  row(flows,'Toplam net TIC akımı',usd(tic.netTicUSD_billion),tic.period+' · yayın '+date(tic.releaseDate));
  row(flows,'Yabancı özel kesim',usd(tic.privateUSD_billion),'Resmî yabancı kesim: '+usd(tic.officialUSD_billion));
  row(flows,'Düzeltilmiş uzun vadeli akım',usd(tic.adjustedLongTermUSD_billion),'Hisse takası gibi düzeltmeler dahil; aylık veri.');
  if(typeof tic.source==='string'&&tic.source.startsWith('https://home.treasury.gov/news/press-releases/')){const link=item(flows,'a','Resmî Hazine açıklaması');link.href=tic.source;link.target='_blank';link.rel='noopener noreferrer';}
 }else row(flows,'TIC','Güncel veri bekleniyor','Eski rapor kullanılmaz.');
 item(flows,'p','ABD sınır ötesi finansal akımlarıdır, küresel toplam veya kripto net akımı değildir. Gecikmeli; ana puana eklenmez.','pc-market-analysis-note');
 const pos=item(el,'details','');pos.open=true;item(pos,'summary','Kurumsal vadeli pozisyonlar · CFTC');
 const ct=extra.cftc,cr=ct?.current,reportDate=Date.parse(cr?.reportDate);
 if(fresh(ct,8)&&ct.mode==='CFTC_POSITIONING_ONLY'&&ct.contractCode==='133741'&&Number.isFinite(reportDate)&&reportDate<=now&&now-reportDate<15*86400000){
  row(pos,'Varlık yöneticileri net pozisyon',fmt(cr.assetManagerNetOI_pct)+'% OI',date(cr.reportDate)+' · '+fmt(cr.assetManagerNetContracts)+' kontrat · yaklaşık 4 hafta farkı '+fmt(cr.assetManager4wChangeOI_pp)+' yp');
  row(pos,'Kaldıraçlı fonlar net pozisyon',fmt(cr.leveragedMoneyNetOI_pct)+'% OI',fmt(cr.leveragedMoneyNetContracts)+' kontrat · yaklaşık 4 hafta farkı '+fmt(cr.leveragedMoney4wChangeOI_pp)+' yp');
  row(pos,'CME açık pozisyon',fmt(cr.openInterestContracts)+' kontrat','Standart BTC vadeli kontratı (5 BTC); mikro kontratlar hariç.');
 }else row(pos,'CFTC','Güncel rapor bekleniyor','Eski rapordan yön uyarısı verilmez.');
 const cot=item(pos,'a','Kaynak: CFTC TFF Futures Only');cot.href='https://publicreporting.cftc.gov/Commitments-of-Traders/TFF-Futures-Only/gpe5-46if/about_data';cot.target='_blank';cot.rel='noopener noreferrer';
 item(pos,'p','Net vadeli pozisyon sermaye akımı değildir; hedge, arbitraj ve kontrat vade geçişleri içerebilir. Rapor haftalık ve gecikmelidir; puana eklenmez.','pc-market-analysis-note');
 const nc=item(el,'details','');nc.open=true;item(nc,'summary','ABD enflasyon ön tahmini · Cleveland Fed');
 const ncast=extra.nowcast;
 const pct2=x=>Number.isFinite(x)?x.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+'%':'—';
 const validPart=part=>{const t=Date.parse(part?.updated);return Number.isFinite(t)&&t<=now&&now-t<8*86400000;};
 if(fresh(ncast,7)&&ncast.mode==='CLEVELAND_NOWCAST_CONTEXT_ONLY'){
  for(const p of ncast.periods||[]){
   const m=validPart(p.mom)?p.mom:null,y=validPart(p.yoy)?p.yoy:null;
   if(!m&&!y)continue;
   for(const k of ['CPI','Core CPI','PCE','Core PCE'])if(Number.isFinite(m?.values?.[k])||Number.isFinite(y?.values?.[k]))row(nc,p.period+' '+k,pct2(m?.values?.[k])+' aylık','Yıllık: '+pct2(y?.values?.[k])+' · model güncelleme '+date(m?.updated||y?.updated));
  }
 }else row(nc,'Cleveland Fed','Güncel ön tahmin bekleniyor','Eski tahmin kullanılmaz.');
 const ncl=item(nc,'a','Resmî Cleveland Fed modeli');ncl.href='https://www.clevelandfed.org/indicators-and-data/inflation-nowcasting';ncl.target='_blank';ncl.rel='noopener noreferrer';
 item(nc,'p','Bunlar modelin henüz açıklanmamış aylık enflasyon ön tahminleridir; gerçekleşen oran veya piyasa konsensüsü değildir. Ana puana eklenmez.','pc-market-analysis-note');
 const cal=item(el,'details','');cal.open=true;item(cal,'summary','Yaklaşan makro risk takvimi');
 if(fresh(extra.calendar,7)&&extra.calendar.mode==='SCHEDULE_ONLY'){
  const dates=(extra.calendar.events||[]).filter(e=>Date.parse(e.at)>now).slice(0,6);
  for(const e of dates){const r=row(cal,e.title,new Date(e.at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}),e.reference+' · TSİ · planlanan açıklama');const a=item(r,'a','BLS');a.href=e.source;a.target='_blank';a.rel='noopener noreferrer';}
  if(!dates.length)row(cal,'BLS','Gelecek kayıt yok','Takvim eksik olabilir; yeniden güncelle.');
 }else row(cal,'BLS','Takvim bekleniyor','Eski takvimden uyarı verilmez.');
 const fed=item(cal,'a','Fed FOMC resmî toplantı takvimi');fed.href='https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm';fed.target='_blank';fed.rel='noopener noreferrer';
 item(cal,'p','Takvim olay riski içindir. Doğrulanmış piyasa konsensüsü olmadan sürpriz veya yön sinyali hesaplanmaz.','pc-market-analysis-note');
 if(extra.vintage?.mode==='ALFRED_VINTAGE_MACRO_ONLY'){
  const pit=item(el,'details','');pit.open=true;item(pit,'summary','Gerçek tarihsel veri sürümü (ALFRED)');
  item(pit,'p','Her sinyalden önceki güne ait arşivlenmiş ekonomik veriler. Kripto likiditesi ve eski ICE kredi spreadi arşivleri hariç. Sabit model; sonuç, tahmin garantisi değildir.','pc-market-analysis-note');
  for(const p of extra.vintage.periods||[]){const a=p.pointInTimeMacro,b=p.revisedMacroComparison;if(!a||!b)continue;
   row(pit,p.start.slice(0,4)+'–'+p.end.slice(0,4)+' · '+p.horizon+' gün',fmt(a.hitRate)+'% tarihsel yön uyumu',
    a.directional+' yönlü / '+a.n+' pencere'+(p.anchorDays===30&&p.horizon===7?' · 30 günde bir örneklenen 7 günlük getiri; tüm haftalar değil':'')+' · aynı sinyallerde sürekli yükseliş '+fmt(a.matchedAlwaysUp)+'% · risk-on '+a.riskOn+' / risk-off '+a.riskOff+' · son revizyonlu model '+fmt(b.hitRate)+'%'+(a.directional<30?' · küçük örneklem':''));
  }
 }
 item(el,'p','ETF net akımları ve piyasa konsensüs sürprizleri için doğrulanmış otomatik zaman serisi henüz yok; puana eklenmez. Stablecoin arzı doğrudan net sermaye girişi değildir. Puan bir işlem önerisi değildir.','pc-market-analysis-note');
 return true;
}
const getFile=name=>fetch(new URL('macro-early-warning/'+name,document.baseURI),{cache:'no-store',signal:AbortSignal.timeout(10000)});
function bind(pane,get=()=>getFile('snapshot.json')){
 if(!pane)return ()=>{};
 let pending=null,last=0;
 const button=pane.querySelector('#pcMacroEarlyRefresh'),status=pane.querySelector('#pcMacroEarlyStatus');
 function load(force=false){
  if(pending)return pending;
  if(!force&&last&&Date.now()-last<300000)return Promise.resolve();
  button.disabled=true;status.textContent='Makro araştırma özeti okunuyor…';
  pending=Promise.resolve().then(get).then(r=>{if(!r.ok)throw Error('Kaynak yok');return r.json();}).then(async d=>{const files=[['bis','bis-context.json'],['calendar','release-calendar.json'],['vintage','vintage-study.json'],['cftc','cftc-context.json'],['tic','tic-context.json'],['nowcast','nowcast-context.json']];const extra=Object.fromEntries(await Promise.all(files.map(async ([key,name])=>{try{const r=await getFile(name);return [key,r.ok?await r.json():null];}catch{return [key,null];}})));render(pane,d,Date.now(),extra);last=Date.now();}).catch(()=>{render(pane,null);}).finally(()=>{button.disabled=false;pending=null;});
  return pending;
 }
 button.addEventListener('click',()=>load(true));return load;
}
const api={available,classify,render,bind};if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaMacroEarly=api;
})(globalThis);

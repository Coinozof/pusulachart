/* PusulaChart research workspaces: original frontend, read-only, no model/market calls from the browser. */
(() => {
'use strict';
const $=id=>document.getElementById(id), root=new URL('./',document.currentScript.src);
const mobile=matchMedia('(max-width:767px)');
const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=String(text);return x};
const fmt=(x,d=1)=>Number.isFinite(x)?x.toLocaleString('tr-TR',{maximumFractionDigits:d}):'—';
const date=x=>Number.isFinite(x)?new Date(x).toLocaleString('tr-TR'):'—';
const safeURL=u=>{try{const p=new URL(u);return p.protocol==='https:'?p.href:null}catch{return null}};
const link=(text,u)=>{const x=el('a','id-link',text),v=safeURL(u);if(v){x.href=v;x.target='_blank';x.rel='noopener noreferrer'}return x};
const icons={agents:'<path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M19 3v4m-2-2h4M5 16v5m-2-3h4"/>',world:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 7h14M5 17h14"/>'};
const info={agents:{name:'TradingAgents · AI Araştırma',brand:'PARİTE İSTİHBARATI',other:'world'},world:{name:'Dünya İstihbaratı',brand:'KÜRESEL PİYASA MONİTÖRÜ',other:'agents'}};
const newsEndpoint='https://pusula-alarm.coinozof.workers.dev/api/world-news';
const dataEndpoint='https://raw.githubusercontent.com/Coinozof/pusulachart/research/daily-intelligence-data/intelligence/snapshot.json';
const researchSlot=t=>Math.floor((t-30*60000)/86400000);
let newsLive=null,newsError='',newsBusy=false,newsPanel=null,lastNewsRead=0,newsSeen=new Set(),newsNew=0,newsFilter='all',newsPrefs=null,newsPrefNote='',newsPrefBusy=false;
let active=null,returnTo=null,snapshot=null,mapData=null,loadPromise=null,lastFetch=0,selected=null,page=0,metric='gdp',country='TUR';
const buttons={},dialogs={},bodies={};
function button(text,fn,cls){const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b}
function mount(){
 for(const key of Object.keys(info)){
  const btn=button('',()=>open(key));btn.id=key==='agents'?'pcTradingAgentsBtn':'pcWorldMonitorBtn';btn.className='ricon rrail-btn pc-intel-rail';btn.title=info[key].name;btn.setAttribute('aria-label',info[key].name);
  btn.setAttribute('aria-haspopup','dialog');btn.setAttribute('aria-controls','pcIntel-'+key);btn.setAttribute('aria-expanded','false');
  btn.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[key]+'</svg>';buttons[key]=btn;
  const d=el('dialog','pc-intel-dialog');d.id='pcIntel-'+key;d.setAttribute('aria-labelledby',d.id+'-title');
  const h=el('header','id-header'),titleBlock=el('div');titleBlock.append(el('p','id-brand',info[key].brand));const title=el('h2','',info[key].name);title.id=d.id+'-title';titleBlock.append(title);
  const acts=el('div','id-actions');acts.append(button(key==='agents'?'Dünya İstihbaratı':'AI Araştırmaya Geç',()=>open(info[key].other)),button('Veriyi yenile',()=>{refresh(true);if(key==='world')refreshNews(true)}),button('← Grafiğe Dön',()=>close(), 'id-return'));h.append(titleBlock,acts);
  const body=el('div','id-body');d.append(h,body);d.addEventListener('cancel',e=>{e.preventDefault();close()});document.body.append(d);dialogs[key]=d;bodies[key]=body;
 }
 move();mobile.addEventListener('change',move);
 navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type==='pusula-open-news')open('world')});
 if(new URL(location.href).searchParams.get('news')==='1')open('world');
}
function move(){const dest=mobile.matches?$('pcMobTopRight'):$('workspaceRail');if(!dest)return;for(const b of Object.values(buttons))if(b.parentElement!==dest)dest.append(b)}
function close(){if(!active)return;const k=active;active=null;dialogs[k].close();buttons[k].setAttribute('aria-expanded','false');if(returnTo?.isConnected)returnTo.focus({preventScroll:true});returnTo=null}
function open(k){if(active===k)return;if(active){dialogs[active].close();buttons[active].setAttribute('aria-expanded','false')}else returnTo=document.activeElement;active=k;dialogs[k].showModal();buttons[k].setAttribute('aria-expanded','true');if(snapshot)render(k);else bodies[k].replaceChildren(el('p','id-status','Kaynaklı araştırma verileri okunuyor…'));refresh(false);if(k==='world'){refreshNews();readNewsPrefs()}}
async function refresh(force){if(loadPromise)return loadPromise;if(snapshot&&!force&&researchSlot(Date.now())===researchSlot(lastFetch)&&(researchSlot(snapshot.generatedAt)===researchSlot(Date.now())||Date.now()-lastFetch<300000))return;loadPromise=(async()=>{try{const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
 const get=async(url)=>{const response=await fetch(url,{cache:force?'reload':'default',signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error('Kaynak dosyası alınamadı');return response.json()};
 const [s,m]=await Promise.all([local?get(new URL('snapshot.json',root)):get(dataEndpoint).catch(()=>get(new URL('snapshot.json',root))),mapData||get(new URL('world-map.json',root))]);if(s.version!==1||s.mode!=='RESEARCH_ONLY'||s.allowTradeOverride!==false||!Array.isArray(s.pairs)||!Array.isArray(m))throw Error('Geçersiz araştırma verisi');snapshot=s;mapData=m;lastFetch=Date.now();if(active)render(active)}catch(e){if(active){if(snapshot){render(active);bodies[active].prepend(el('p','id-status','Yenileme başarısız; önceki snapshot gösteriliyor.'))}else bodies[active].replaceChildren(el('p','id-status','Veri alınamadı. '+e.message))}}finally{loadPromise=null}})();return loadPromise}
const venue={spot:'Spot',usdm:'USD-M',coinm:'COIN-M'};
const day=86400000;
const stale=()=>!snapshot||Math.floor(snapshot.market.asOf/day)<Math.floor(Date.now()/day)||snapshot.market.asOf>Date.now();
const latestMacro=()=>{const m=snapshot?.world.macro;const t=Date.parse(m?.generatedAt);return Number.isFinite(t)&&t<=Date.now()&&Date.now()-t<=2*day?m:null};
function status(text){return el('p','id-status',text)}
function card(label,value){const c=el('div','id-card');c.append(el('span','',label),el('strong','',value));return c}
function cards(pairs){const c=el('div','id-metrics');for(const pair of pairs)c.append(card(...pair));return c}
function box(title){const b=el('section','id-box');b.append(el('h3','',title));return b}
function infoRow(b,label,value,note){const r=el('div','id-agent');r.append(el('strong','',label),el('span','',value));if(note)r.append(el('small','',note));b.append(r)}
function macroBox(b){const m=latestMacro();if(!m){b.append(el('p','id-note','Ortak makro gözlem yok veya güncel değil.'));return}for(const h of m.horizons||[]){const row=el('div','id-macro-row');row.append(el('span','',h.horizon+'g'));const bar=el('div','id-bar'),i=el('i');i.style.width=Math.max(0,Math.min(100,(h.score+100)/2))+'%';bar.append(i);row.append(bar,el('strong','',fmt(h.score)+' / '+h.regime));b.append(row)}b.append(el('p','id-note','Ortak makro snapshot: '+m.generatedAt+' · deneysel, geçmiş başarı garantisi yok.'))}
function render(k){if(k==='agents')renderAgents();else renderWorld()}
let search='',filter='all',sort='score';
function renderAgents(){
 const b=bodies.agents,cutoff=Math.floor(Date.now()/day)*day,run=snapshot.dailyRun||{},collection=snapshot.market.collection||{};
 const today=run.cutoff===cutoff,scored=snapshot.pairs.filter(r=>Number.isFinite(r.preScore)),fresh=scored.filter(r=>r.closedAt===cutoff),old=scored.filter(r=>r.closedAt!==cutoff);
 const final=snapshot.pairs.filter(r=>Number.isFinite(r.score)&&r.closedAt===cutoff).length;
 const errors=Object.entries(collection.errors||{}),complete=run.status==='COMPLETED'||(!run.status&&fresh.length>0&&collection.universe>0&&collection.remaining===0&&!errors.length);
 const latestFresh=Number.isFinite(run.freshPreScoreCount)?run.freshPreScoreCount:(collection.universe===0?0:fresh.length);
 const attempt=today?(latestFresh===0?'BAŞARISIZ · 0 yeni ön puan':complete?'TAMAMLANDI':'KISMİ · '+latestFresh+' yeni ön puan'):'Bugünkü tarama bekleniyor';
 const olderDates=[...new Set(old.map(r=>r.closedAt).filter(Number.isFinite))].sort((a,b)=>b-a);
 b.replaceChildren(status('BUGÜNKÜ TARAMA: '+attempt+(today&&Number.isFinite(run.finishedAt)?' · Son deneme: '+date(run.finishedAt):'')+' · Planlanan çalışma 03:30 TSİ; yalnız 03:00 kapanışındaki günlük mum. Ön puan kesin al/sat sinyali değildir.'),
 cards([['Parite kataloğu',fmt(snapshot.market.universeCount,0)],['Bugünkü ön puan',fmt(fresh.length,0)],['Bugünkü nihai puan',fmt(final,0)],['Eski ön puan',fmt(old.length,0)]]));
 if(old.length)b.append(status('Önceki araştırma: '+old.length+' eski ön puan'+(olderDates.length?' · Mum kapanışı: '+olderDates.map(date).join(', '):'')+' · Bugünkü sonuçlara dahil değil.'));
 if(today&&errors.length){const blocked=errors.filter(([k])=>Object.hasOwn(venue,k)||k==='collector');b.append(status('Kaynak erişimi veya veri eksikliği: '+(blocked.length?blocked.map(([k,v])=>(venue[k]||k)+': '+String(v).slice(0,160)).join(' · '):errors.length+' parite')+' · Yeni puan üretilemeyen kayıtlar güncel sayılmaz.'))}
 b.append(cards([['Derin analiz kuyruğu (kayıtlı)',fmt(snapshot.market.deepQueue.length,0)],['Ajan raporu (kayıtlı)',fmt(snapshot.agentProvider.reportCount||0,0)]]));
 const layout=el('div','id-layout'),tableBox=box('Günlük parite sıralaması'),detail=box('Uzman araştırma özeti'),f=el('div','id-filters');
 const input=el('input','id-search');input.type='search';input.placeholder='Parite ara (BTC, ETH…)';input.value=search;input.setAttribute('aria-label','Parite ara');
 const filterBy=el('select');filterBy.setAttribute('aria-label','Piyasa filtresi');for(const [v,t] of [['all','Tüm piyasalar'],['spot','Spot'],['usdm','USD-M'],['coinm','COIN-M'],['ready','Ön puanı olanlar']]){const o=el('option','',t);o.value=v;filterBy.append(o)}filterBy.value=filter;
 const sortBy=el('select');sortBy.setAttribute('aria-label','Sıralama');for(const [v,t] of [['score','Puan ↓'],['asc','Puan ↑'],['symbol','Parite A–Z']]){const o=el('option','',t);o.value=v;sortBy.append(o)}sortBy.value=sort;
 f.append(input,filterBy,sortBy);tableBox.append(f);const tw=el('div','id-table-wrap'),table=el('table','id-table'),head=el('thead'),hr=el('tr');for(const n of ['Parite','Piyasa','Ön puan','Kapsam','Durum'])hr.append(el('th','',n));head.append(hr);const tbody=el('tbody');table.append(head,tbody);tw.append(table);tableBox.append(tw);const nav=el('div','id-page');tableBox.append(nav);layout.append(tableBox,detail);b.append(layout);
 function showDetail(r){selected=r?.id||null;detail.replaceChildren(el('h3','',r?r.symbol+' · '+venue[r.venue]:'Parite seçin'));if(!r)return;infoRow(detail,'Ön puan',r.preScore===null?'Veri bekleniyor':fmt(r.preScore)+' / 100',r.closedAt!==cutoff?'Eski mum; bugünkü araştırma sonucu değil.':'50 nötr, ön puan doğrulanmış getiri olasılığı değildir.');infoRow(detail,'Veri kapsamı',fmt(r.dataCoverage,0)+'%',r.closedAt?'Mum kapanışı: '+date(r.closedAt):'Günlük kapanış alınmadı.');
  const a=r.agentResults||{};infoRow(detail,'Teknik / Kantitatif',a.technical?fmt((a.technical.direction+1)*50)+'/100':'—',a.technical?'Son 7 ve 30 gün momentum, trend ve taker hacmi.':'Kaynak bekleniyor.');
  infoRow(detail,'Makro strateji',a.macro?fmt((a.macro.direction+1)*50)+'/100':'—','Dünya İstihbaratı ile aynı kaynak; TradFi varlıklara otomatik aktarılmaz.');
  const report=snapshot.reports?.[r.assetResearchKey];infoRow(detail,'Temel / haber',report?'Rapor hazır':'Ajan bekleniyor',report?'TradingAgents raporu, kaynak kanıtı ile.':'TradingAgents sağlayıcısı yapılandırılmadı; uydurma analiz yok.');if(report){const d=el('details');d.append(el('summary','','TradingAgents raporunu oku'));const t=el('p','',report.answer);t.style.whiteSpace='pre-wrap';d.append(t,el('p','id-note','Rapor: '+date(report.at)));for(const source of report.sources||[]){const u=source.url||source.href;if(safeURL(u))d.append(link(source.title||source.name||u,u),el('br'));else d.append(el('p','id-note',String(source.title||source.name||source.id||'Kaynak')))}detail.append(d)}
  infoRow(detail,'Risk',a.risk?fmt(a.risk.quality*100,0)+'/100':'—',a.risk?'30g düşüş: '+fmt(a.risk.drawdown30*100)+'% · yıllıklandırılmış oynaklık: '+fmt(a.risk.annualizedVolatility*100)+'%':'Veri bekleniyor.');
  detail.append(el('h4','','Ortak küresel bağlam'));macroBox(detail);detail.append(button('Dünya İstihbaratını Aç',()=>open('world')),el('p','id-note','Gerçek emir yok; bot stratejileri bağımsız.'),link('TradingAgents kaynak kodu',snapshot.agentProvider.upstream));
 }
 function list(){let rows=snapshot.pairs.filter(r=>(filter==='all'||filter===r.venue||filter==='ready'&&r.preScore!==null)&&[r.symbol,r.base,r.quote,r.id].some(x=>String(x).toUpperCase().includes(search.toUpperCase())));rows.sort((a,b)=>sort==='symbol'?a.symbol.localeCompare(b.symbol)||a.id.localeCompare(b.id):a.preScore===null?b.preScore===null?a.id.localeCompare(b.id):1:b.preScore===null?-1:sort==='asc'?a.preScore-b.preScore:b.preScore-a.preScore);const max=Math.max(0,Math.ceil(rows.length/25)-1);page=Math.max(0,Math.min(max,page));tbody.replaceChildren();for(const r of rows.slice(page*25,page*25+25)){const tr=el('tr');tr.setAttribute('aria-selected',String(selected===r.id));const t=el('td');t.append(button(r.symbol,()=>{showDetail(r);for(const x of tbody.rows)x.setAttribute('aria-selected',String(x===tr))}));tr.append(t,el('td','',venue[r.venue]||r.venue),el('td','id-score '+(r.preScore===null?'id-missing':r.preScore>55?'id-positive':r.preScore<45?'id-negative':''),r.preScore===null?'—':fmt(r.preScore)),el('td','',fmt(r.dataCoverage,0)+'%'),el('td','id-missing',r.preScore===null?'Bekliyor':r.closedAt!==cutoff?'Eski veri':'Ön puan'));tbody.append(tr)}const prev=button('‹ Önceki',()=>{page--;list()}),next=button('Sonraki ›',()=>{page++;list()});prev.disabled=page===0;next.disabled=page>=max;nav.replaceChildren(prev,el('span','id-note',rows.length+' sonuç · '+(page+1)+'/'+(max+1)),next)}
 input.addEventListener('input',()=>{search=input.value;page=0;list()});filterBy.addEventListener('change',()=>{filter=filterBy.value;page=0;list()});sortBy.addEventListener('change',()=>{sort=sortBy.value;page=0;list()});showDetail(snapshot.pairs.find(r=>r.id===selected)||snapshot.pairs.find(r=>r.id==='BINANCE_SPOT:BTCUSDT')||null);list();
}
async function refreshNews(force=false){
 if(newsBusy||(!force&&newsLive&&researchSlot(Date.now())===researchSlot(lastNewsRead)&&(researchSlot(newsLive.checkedAt)===researchSlot(Date.now())||Date.now()-lastNewsRead<300000)))return;newsBusy=true;
 try{
  const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),url=local?new URL('/api/world-news',location.href):newsEndpoint;
  const r=await fetch(url,{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error('HTTP '+r.status);const p=await r.json();
  if(p.version!==1||!Array.isArray(p.articles)||!Array.isArray(p.sources)||!Array.isArray(p.regions)||!p.checkedAt)throw Error('Henüz güncel kaynak yok');
  const ids=new Set(p.articles.map(a=>a.id));if(newsLive)newsNew+=p.articles.filter(a=>!newsSeen.has(a.id)).length;
  newsSeen=ids;newsLive=p;lastNewsRead=Date.now();newsError='';
 }catch(e){newsError=e.message||'Kaynak erişilemedi'}
 finally{newsBusy=false;if(active==='world'&&newsPanel?.isConnected)renderNews()}
}
async function readNewsPrefs(){
 if(typeof pushApi!=='function'||typeof pushToken==='undefined'||!pushToken)return;
 try{newsPrefs=await pushApi('news-preferences',{read:true});newsPrefNote='';}catch{newsPrefNote='Bildirim tercihi okunamadı.'}
 if(active==='world'&&newsPanel?.isConnected)renderNews();
}
async function saveNewsPrefs(enabled,regions){
 if(newsPrefBusy)return;newsPrefBusy=true;newsPrefNote='Kaydediliyor…';
 try{
  if(typeof pushApi!=='function'||typeof connectAlarmDevice!=='function')throw Error('Cihaz bildirimi desteklenmiyor.');
  if(enabled&&(typeof pushToken==='undefined'||!pushToken||!pushChannels?.push))await connectAlarmDevice({enableNative:true});
  newsPrefs=await pushApi('news-preferences',{enabled,regions});newsPrefNote=enabled?'Bu cihazda günlük haber bildirimi açık.':'Bu cihazda haber bildirimi kapalı.';
 }catch(e){newsPrefNote=e.message||'Bildirim kaydedilemedi.'}
 finally{newsPrefBusy=false;if(active==='world'&&newsPanel?.isConnected)renderNews()}
}
const regionName={TUR:'Türkiye',USA:'ABD',EUR:'Euro Bölgesi',JPN:'Japonya',GBR:'Birleşik Krallık',GLOBAL:'Küresel'};
function renderNews(){
 const n=newsPanel;if(!n)return;const old=n.querySelector('details[data-news-prefs]'),opened=old?.open||false,checked=opened?[...old.querySelectorAll('input:checked')].map(e=>e.value):null;n.replaceChildren(el('h3','','Günlük kaynaklı haber akışı · 03:30 TSİ'));
 const fresh=newsLive&&researchSlot(newsLive.checkedAt)===researchSlot(Date.now())&&!newsError&&newsLive.sources.some(x=>x.status==='RECEIVED');
 n.append(status(fresh?'GÜNLÜK KAYNAK KONTROLÜ · '+date(newsLive.checkedAt)+' · Kaynaklar her gün 03:30 TSİ kontrol edilir.':newsLive?'ÖNCEKİ HABER VERİSİ · '+date(newsLive.checkedAt)+' · '+(newsError||'Kaynak kontrolü gecikti.'):'Son kayıtlı haberler · günlük akış '+(newsError?'erişilemedi':'yükleniyor')));
 if(newsNew){const badge=button(newsNew+' yeni haber',()=>{newsNew=0;renderNews()});n.append(badge)}
 const controls=el('div','id-filters'),select=el('select');select.setAttribute('aria-label','Haber bölgesi');
 for(const k of ['all',...new Set(newsLive?.regions||[])]){const o=el('option','',k==='all'?'Tüm bölgeler':regionName[k]||k);o.value=k;select.append(o)}
 select.value=newsFilter;select.onchange=()=>{newsFilter=select.value;renderNews()};controls.append(select,button('Haberleri yenile',()=>refreshNews(true)));n.append(controls);
 const prefs=el('details');prefs.dataset.newsPrefs='1';prefs.open=opened;prefs.append(el('summary','','Günlük haber bildirimi (bu cihaz)'));
 const list=el('div','id-filters'),selected=new Set(checked??newsPrefs?.regions??[]);
 const codes=newsLive?.regions||Object.keys(regionName);const checks=[];
 for(const code of codes){const lab=el('label'),cb=el('input');cb.type='checkbox';cb.value=code;cb.checked=selected.has(code);lab.append(cb,document.createTextNode(' '+(regionName[code]||code)));list.append(lab);checks.push(cb)}
 const enabled=!!newsPrefs?.enabled;
 prefs.append(el('p','id-note','Günlük kaynak taraması Türkiye saatiyle 03:30. Bölge seçilmezse tüm bağlı kaynaklar. Yalnız taramada yeni ve önemli olarak işaretlenen, son 15 dakikadaki resmî haberler bildirilir; anlık akış veya işlem sinyali değildir. iPhone için ana ekrana kurulu uygulama ve bildirim izni gerekir.'),list,button(enabled?'Bildirim tercihlerini kaydet':'Bildirimleri aç',()=>saveNewsPrefs(true,checks.filter(c=>c.checked).map(c=>c.value))),button('Bildirimleri kapat',()=>saveNewsPrefs(false,[])),el('p','id-note',newsPrefNote||(enabled?'Bildirim açık.':'Bildirim kapalı.')));n.append(prefs);
 const articles=(newsLive?.articles?.length?newsLive.articles:snapshot?.world.news||[]).filter(a=>newsFilter==='all'||a.region===newsFilter);
 const sentiment=window.PusulaNewsSentiment,now=Date.now(),fromDaily=!!newsLive?.articles?.length;
 const receipts=new Map((newsLive?.sources||[]).map(x=>[x.id,x]));
 const tones=articles.map(a=>{
  const receipt=receipts.get(a.sourceId);
  // Retained articles from a failed source are not part of today's score,
  // even if another feed in the same daily collection succeeded.
  const sourceCurrent=!!(fresh&&fromDaily&&receipt?.status==='RECEIVED'&&Number.isFinite(receipt.receivedAt)&&receipt.receivedAt<=now+60000&&researchSlot(receipt.receivedAt)===researchSlot(now));
  return sentiment?.evaluate(a,{now,sourceCurrent});
 });
 if(sentiment)n.append(sentiment.renderSummary(document,tones,'Günlük kaynak taraması · seçili bölge'));
 for(const [i,a] of articles.entries()){const line=el('div','id-news');line.append(link((a.important?'● Önemli · ':'')+a.title,a.url),el('small','',a.source+' · '+date(a.at)+(a.timeKind==='updated'?' · güncelleme zamanı':' · kaynak zamanı')+(a.kind==='media'?' · Medya iddiası, bağımsız teyit yok':' · Resmî kaynak')));if(sentiment&&tones[i])line.append(sentiment.renderTone(document,tones[i]));n.append(line)}
 if(!articles.length)n.append(el('p','id-note','Bu kaynakta haber bulunamadı.'));
 if(newsLive){const health=el('details');health.append(el('summary','','Günlük haber kaynaklarının durumu'));for(const x of newsLive.sources){const line=el('div','id-source-row');line.append(link(x.name,x.url),el('span',x.status==='RECEIVED'?'id-positive':'id-missing',x.status==='RECEIVED'?date(x.receivedAt):(x.error||'Bekliyor')));health.append(line)}n.append(health)}
}
function renderWorld(){
 const b=bodies.world,w=snapshot.world,seen=mapData.filter(c=>w.countries[c.code]?.[metric]).length;
 b.replaceChildren(status('KAYNAKLI GÖZLEM · '+date(snapshot.generatedAt)+' · Harita yıllık ekonomik veriyi gösterir; canlı ülke risk puanı değildir.'),
 cards([['Harita ülkesi',fmt(mapData.length,0)],['Gösterge kapsamı',fmt(seen,0)],['Resmî / medya haberleri',fmt(w.news.length,0)],['Kaynak erişimi',Object.values(w.health).filter(h=>h.status==='RECEIVED').length+'/'+Object.keys(w.health).length]]));
 const layout=el('div','id-layout'),m=box('Küresel ekonomik görünüm'),side=box('Ülke ve piyasa bağlamı'),controls=el('div','id-filters'),sel=el('select');sel.setAttribute('aria-label','Harita göstergesi');for(const [v,t] of [['gdp','Reel GSYH büyümesi (%)'],['inflation','TÜFE enflasyonu (%)']]){const o=el('option','',t);o.value=v;sel.append(o)}sel.value=metric;sel.onchange=()=>{metric=sel.value;renderWorld()};controls.append(sel);m.append(controls);
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 720 290');svg.setAttribute('class','id-worldmap');svg.setAttribute('aria-label','Natural Earth ülke sınırları haritası');
 const showCountry=c=>{country=c.code;side.replaceChildren(el('h3','',c.name+' · '+c.code));const row=w.countries[c.code]||{};for(const [key,label] of [['gdp','Reel GSYH büyümesi'],['inflation','TÜFE enflasyonu']]){const x=row[key];infoRow(side,label,x?fmt(x.value)+'%':'—',x?'Dünya Bankası · '+x.year:'Kaynakta veri yok');}side.append(el('p','id-note','Ülkenin siyasi riskini veya güncel olay durumunu bu değerlerden çıkarmıyoruz.'),el('h4','','Ortak piyasa makrosu'));macroBox(side);side.append(button('TradingAgents Araştırma Ekranı',()=>open('agents')))};
 for(const c of mapData){const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',c.d);const x=w.countries[c.code]?.[metric]?.value;const tone=!Number.isFinite(x)?'#697684':metric==='gdp'?x>=4?'#13795b':x>=0?'#36977d':'#d06f61':x>=10?'#de765e':x>=4?'#d39f55':'#489b8a';p.setAttribute('fill',tone);p.setAttribute('tabindex','0');p.setAttribute('role','button');p.setAttribute('aria-label',c.name+': '+(Number.isFinite(x)?fmt(x)+'%':'Veri yok'));const t=document.createElementNS(svg.namespaceURI,'title');t.textContent=c.name+' '+(Number.isFinite(x)?fmt(x)+'%':'Veri yok');p.append(t);p.addEventListener('click',()=>showCountry(c));p.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showCountry(c)}});svg.append(p)}
 m.append(svg,el('p','id-note',(metric==='gdp'?'Yeşil: pozitif büyüme · kırmızı: daralma':'Yeşil: <%4 · sarı: %4–10 · kırmızı: ≥%10')+' · Gri: veri yok. Natural Earth, de facto sınırlar; politik görüş değildir.'));
 const news=box('Günlük kaynaklı haber akışı · 03:30 TSİ');newsPanel=news;renderNews();
 const hs=box('Veri kaynakları ve kapsam');for(const [key,x] of Object.entries(w.health)){const r=el('div','id-source-row');r.append(link({gdp:'Dünya Bankası büyüme',inflation:'Dünya Bankası enflasyon',fed:'Federal Reserve',ecb:'Avrupa Merkez Bankası',boj:'Japonya Merkez Bankası',gdelt:'GDELT haber akışı'}[key]||key,x.url),el('span',x.status==='RECEIVED'?'id-positive':'id-missing',x.status==='RECEIVED'?date(x.receivedAt):'Erişilemedi'));hs.append(r)}hs.append(el('p','id-note','Nakliye, canlı ülke riskleri ve diğer jeopolitik kaynaklar henüz bağlı değil.'),link('World Monitor tasarım referansı','https://github.com/koala73/worldmonitor'));
 const left=el('div'),right=el('div');left.append(m,news);right.append(side,hs);left.style.display=right.style.display='grid';left.style.gap=right.style.gap='12px';layout.append(left,right);b.append(layout);showCountry(mapData.find(c=>c.code===country)||mapData[0]);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();

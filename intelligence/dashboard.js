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
const icons={agents:'<path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M19 3v4m-2-2h4M5 16v5m-2-3h4"/>'};
const info={agents:{name:'TradingAgents · AI Araştırma',brand:'PARİTE İSTİHBARATI'}};
const dataEndpoint='https://raw.githubusercontent.com/Coinozof/pusulachart/research/daily-intelligence-data/intelligence/snapshot.json';
const researchSlot=t=>Math.floor((t-30*60000)/86400000);
let active=null,returnTo=null,snapshot=null,loadPromise=null,lastFetch=0,selected=null,page=0;
const buttons={},dialogs={},bodies={};
function button(text,fn,cls){const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b}
function mount(){
 for(const key of Object.keys(info)){
  const btn=button('',()=>open(key));btn.id='pcTradingAgentsBtn';btn.className='ricon rrail-btn pc-intel-rail';btn.title=info[key].name;btn.setAttribute('aria-label',info[key].name);
  btn.setAttribute('aria-haspopup','dialog');btn.setAttribute('aria-controls','pcIntel-'+key);btn.setAttribute('aria-expanded','false');
  btn.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[key]+'</svg>';buttons[key]=btn;
  const d=el('dialog','pc-intel-dialog');d.id='pcIntel-'+key;d.setAttribute('aria-labelledby',d.id+'-title');
  const h=el('header','id-header'),titleBlock=el('div');titleBlock.append(el('p','id-brand',info[key].brand));const title=el('h2','',info[key].name);title.id=d.id+'-title';titleBlock.append(title);
  const acts=el('div','id-actions');acts.append(button('Veriyi yenile',()=>refresh(true)),button('← Grafiğe Dön',()=>close(), 'id-return'));h.append(titleBlock,acts);
  const body=el('div','id-body');d.append(h,body);d.addEventListener('cancel',e=>{e.preventDefault();close()});document.body.append(d);dialogs[key]=d;bodies[key]=body;
 }
 move();mobile.addEventListener('change',move);
}
function move(){const dest=mobile.matches?$('pcMobTopRight'):$('workspaceRail');if(!dest)return;for(const b of Object.values(buttons))if(b.parentElement!==dest)dest.append(b)}
function close(){if(!active)return;const k=active;active=null;dialogs[k].close();buttons[k].setAttribute('aria-expanded','false');if(returnTo?.isConnected)returnTo.focus({preventScroll:true});returnTo=null}
function open(k){if(active===k)return;if(active){dialogs[active].close();buttons[active].setAttribute('aria-expanded','false')}else returnTo=document.activeElement;active=k;dialogs[k].showModal();buttons[k].setAttribute('aria-expanded','true');if(snapshot)render(k);else bodies[k].replaceChildren(el('p','id-status','Kaynaklı araştırma verileri okunuyor…'));refresh(false)}
async function refresh(force){if(loadPromise)return loadPromise;if(snapshot&&!force&&researchSlot(Date.now())===researchSlot(lastFetch)&&(researchSlot(snapshot.generatedAt)===researchSlot(Date.now())||Date.now()-lastFetch<300000))return;loadPromise=(async()=>{try{const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
 const get=async(url)=>{const response=await fetch(url,{cache:force?'reload':'default',signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error('Kaynak dosyası alınamadı');return response.json()};
 const s=await(local?get(new URL('snapshot.json',root)):get(dataEndpoint).catch(()=>get(new URL('snapshot.json',root))));if(s.version!==1||s.mode!=='RESEARCH_ONLY'||s.allowTradeOverride!==false||!Array.isArray(s.pairs))throw Error('Geçersiz araştırma verisi');snapshot=s;lastFetch=Date.now();if(active)render(active)}catch(e){if(active){if(snapshot){render(active);bodies[active].prepend(el('p','id-status','Yenileme başarısız; önceki snapshot gösteriliyor.'))}else bodies[active].replaceChildren(el('p','id-status','Veri alınamadı. '+e.message))}}finally{loadPromise=null}})();return loadPromise}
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
function render(k){if(k==='agents')renderAgents()}
let search='',filter='all',sort='score';
function renderAgents(){
 const b=bodies.agents; b.replaceChildren(status((stale()?'ESKİ SNAPSHOT · ':'GÜNLÜK ARAŞTIRMA · ')+date(snapshot.market.asOf)+' · Günlük çalışma 03:30 TSİ; yalnız 03:00 kapanışındaki günlük mum. Ön puan, kesin al/sat sinyali değil. Ajan raporları kaynaklıysa ayrıca gösterilir.'),
 cards([['Parite kataloğu',fmt(snapshot.market.universeCount,0)],['Günlük ön puan',fmt(snapshot.market.preScoreCount,0)],['Derin analiz kuyruğu',fmt(snapshot.market.deepQueue.length,0)],['Ajan raporu',fmt(snapshot.agentProvider.reportCount||0,0)]]));
 const layout=el('div','id-layout'),tableBox=box('Günlük parite sıralaması'),detail=box('Uzman araştırma özeti'),f=el('div','id-filters');
 const input=el('input','id-search');input.type='search';input.placeholder='Parite ara (BTC, ETH…)';input.value=search;input.setAttribute('aria-label','Parite ara');
 const filterBy=el('select');filterBy.setAttribute('aria-label','Piyasa filtresi');for(const [v,t] of [['all','Tüm piyasalar'],['spot','Spot'],['usdm','USD-M'],['coinm','COIN-M'],['ready','Ön puanı olanlar']]){const o=el('option','',t);o.value=v;filterBy.append(o)}filterBy.value=filter;
 const sortBy=el('select');sortBy.setAttribute('aria-label','Sıralama');for(const [v,t] of [['score','Puan ↓'],['asc','Puan ↑'],['symbol','Parite A–Z']]){const o=el('option','',t);o.value=v;sortBy.append(o)}sortBy.value=sort;
 f.append(input,filterBy,sortBy);tableBox.append(f);const tw=el('div','id-table-wrap'),table=el('table','id-table'),head=el('thead'),hr=el('tr');for(const n of ['Parite','Piyasa','Ön puan','Kapsam','Durum'])hr.append(el('th','',n));head.append(hr);const tbody=el('tbody');table.append(head,tbody);tw.append(table);tableBox.append(tw);const nav=el('div','id-page');tableBox.append(nav);layout.append(tableBox,detail);b.append(layout);
 function showDetail(r){selected=r?.id||null;detail.replaceChildren(el('h3','',r?r.symbol+' · '+venue[r.venue]:'Parite seçin'));if(!r)return;infoRow(detail,'Ön puan',r.preScore===null?'Veri bekleniyor':fmt(r.preScore)+' / 100',stale()?'Eski snapshot; yeni günlük kapanış bekleniyor.':'50 nötr, ön puan doğrulanmış getiri olasılığı değildir.');infoRow(detail,'Veri kapsamı',fmt(r.dataCoverage,0)+'%',r.closedAt?'Mum kapanışı: '+date(r.closedAt):'Günlük kapanış alınmadı.');
  const a=r.agentResults||{};infoRow(detail,'Teknik / Kantitatif',a.technical?fmt((a.technical.direction+1)*50)+'/100':'—',a.technical?'Son 7 ve 30 gün momentum, trend ve taker hacmi.':'Kaynak bekleniyor.');
  infoRow(detail,'Makro strateji',a.macro?fmt((a.macro.direction+1)*50)+'/100':'—','Ortak makro kaynak; TradFi varlıklara otomatik aktarılmaz.');
  const report=snapshot.reports?.[r.assetResearchKey];infoRow(detail,'Temel / haber',report?'Rapor hazır':'Ajan bekleniyor',report?'TradingAgents raporu, kaynak kanıtı ile.':'TradingAgents sağlayıcısı yapılandırılmadı; uydurma analiz yok.');if(report){const d=el('details');d.append(el('summary','','TradingAgents raporunu oku'));const t=el('p','',report.answer);t.style.whiteSpace='pre-wrap';d.append(t,el('p','id-note','Rapor: '+date(report.at)));for(const source of report.sources||[]){const u=source.url||source.href;if(safeURL(u))d.append(link(source.title||source.name||u,u),el('br'));else d.append(el('p','id-note',String(source.title||source.name||source.id||'Kaynak')))}detail.append(d)}
  infoRow(detail,'Risk',a.risk?fmt(a.risk.quality*100,0)+'/100':'—',a.risk?'30g düşüş: '+fmt(a.risk.drawdown30*100)+'% · yıllıklandırılmış oynaklık: '+fmt(a.risk.annualizedVolatility*100)+'%':'Veri bekleniyor.');
  detail.append(el('h4','','Ortak küresel bağlam'));macroBox(detail);detail.append(el('p','id-note','Gerçek emir yok; bot stratejileri bağımsız.'),link('TradingAgents kaynak kodu',snapshot.agentProvider.upstream));
 }
 function list(){let rows=snapshot.pairs.filter(r=>(filter==='all'||filter===r.venue||filter==='ready'&&r.preScore!==null)&&[r.symbol,r.base,r.quote,r.id].some(x=>String(x).toUpperCase().includes(search.toUpperCase())));rows.sort((a,b)=>sort==='symbol'?a.symbol.localeCompare(b.symbol)||a.id.localeCompare(b.id):a.preScore===null?b.preScore===null?a.id.localeCompare(b.id):1:b.preScore===null?-1:sort==='asc'?a.preScore-b.preScore:b.preScore-a.preScore);const max=Math.max(0,Math.ceil(rows.length/25)-1);page=Math.max(0,Math.min(max,page));tbody.replaceChildren();for(const r of rows.slice(page*25,page*25+25)){const tr=el('tr');tr.setAttribute('aria-selected',String(selected===r.id));const t=el('td');t.append(button(r.symbol,()=>{showDetail(r);for(const x of tbody.rows)x.setAttribute('aria-selected',String(x===tr))}));tr.append(t,el('td','',venue[r.venue]||r.venue),el('td','id-score '+(r.preScore===null?'id-missing':r.preScore>55?'id-positive':r.preScore<45?'id-negative':''),r.preScore===null?'—':fmt(r.preScore)),el('td','',fmt(r.dataCoverage,0)+'%'),el('td','id-missing',r.preScore===null?'Bekliyor':stale()?'Eski veri':'Ön puan'));tbody.append(tr)}const prev=button('‹ Önceki',()=>{page--;list()}),next=button('Sonraki ›',()=>{page++;list()});prev.disabled=page===0;next.disabled=page>=max;nav.replaceChildren(prev,el('span','id-note',rows.length+' sonuç · '+(page+1)+'/'+(max+1)),next)}
 input.addEventListener('input',()=>{search=input.value;page=0;list()});filterBy.addEventListener('change',()=>{filter=filterBy.value;page=0;list()});sortBy.addEventListener('change',()=>{sort=sortBy.value;page=0;list()});showDetail(snapshot.pairs.find(r=>r.id===selected)||snapshot.pairs.find(r=>r.id==='BINANCE_SPOT:BTCUSDT')||null);list();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();

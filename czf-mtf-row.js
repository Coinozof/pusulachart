(function(){
'use strict';
const api=window.PusulaCzfMtf;
if(!api)return;
function mount(host,load,getRules){
 if(!host||host.querySelector('[data-czf-panel]'))return;
 const card=document.createElement('div');
 card.className='radar-backtest-panel';
 card.dataset.czfPanel='';
 card.innerHTML=
 '<form class="czf-mtf-form radar-backtest-form"><label>Başlangıç Tarihi (UTC) <input name="start" class="sel" type="date" required></label><label>Bitiş Tarihi (UTC, dahil) <input name="end" class="sel" type="date" required></label>'+
 '<label>Kaldıraç <output data-czf-leverage>1×</output><input name="leverage" type="range" min="0" max="10" step="1" value="1"></label>'+
 '<label>İşlem Başına USDT <input name="margin" class="sel" type="number" value="100" min="1" max="1000000" step="0.01" required></label>'+
 '<label>İşlem Büyüklüğü <output class="sel" data-czf-size>100,00 USDT</output></label>'+
 '</form><button type="button" class="sc-ai-perf-btn" data-czf-cancel hidden>İptal</button>'+
 '<small>Parite ve zaman üst satırdan alınır. Yalnız Binance USDⓈ-M geçmiş verisi. Kaldıraç yalnız işlem büyüklüğünü hesaplar; likidasyon ve fonlama modellenmez. Maliyet %0,10 / yön. Emir göndermez.</small>'+
 '<div data-czf-status role="status" aria-live="polite"></div><button class="sc-ai-perf-btn" type="button" data-radar-csv hidden>Backtest işlemlerini indir (CSV)</button><details class="radar-bot-results" hidden><summary>Geçmiş işlemler</summary><div class="radar-backtest-trades" data-czf-trades></div></details>';
 const toggle=host.querySelector('.radar-bot-backtest'),head=host.querySelector('.radar-bot-head');
 if(!toggle||!head)return;
 const frame=()=>{const t=api.timeframe(getRules?.());return api.frameLabel(t.chart)+' / '+api.frameLabel(t.upper);};
 const form=card.querySelector('form'),status=card.querySelector('[data-czf-status]'),cancel=card.querySelector('[data-czf-cancel]'),details=card.querySelector('details'),list=card.querySelector('[data-czf-trades]');
 const fmt=n=>n.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
 const sizing=()=>{
  const leverage=Number(form.elements.leverage.value),margin=Number(form.elements.margin.value);
  return {leverage,margin,size:Math.round(leverage*margin*100)/100};
 };
 const reflect=()=>{
  const {leverage,size}=sizing();
  card.querySelector('[data-czf-leverage]').textContent=leverage+'×';
  card.querySelector('[data-czf-size]').textContent=fmt(size)+' USDT';
 };
 form.addEventListener('input',reflect);
 reflect();
 const exportReport=window.PusulaRadarTradeExport?.reportButton(card);
 const date=t=>new Date(t).toISOString().slice(0,10);
 const day=24*api.H, today=Math.floor(Date.now()/day)*day;
 form.elements.start.value=date(today-90*day);form.elements.end.value=date(today-day);form.elements.end.max=date(today-day);form.elements.start.max=date(today-day);
 toggle.addEventListener('click',()=>form.requestSubmit());
 let controller=null;
 cancel.addEventListener('click',()=>controller?.abort());
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(controller)return;
  list.replaceChildren();details.hidden=true;exportReport?.reset();
  const selection=getRules?.(),rules={...api.settings(selection),...api.timeframe(selection)},chosenFrame=frame();
  const pair=selection?.pair?.replace(/\.P$/,'')||'';
  const from=Date.parse(form.elements.start.value+'T00:00:00Z'),to=Date.parse(form.elements.end.value+'T00:00:00Z')+day;
  const {size,margin,leverage}=sizing();
  if(!/^[A-Z0-9]{2,14}USDT$/.test(pair)){status.textContent='Backtest için üst satırdan bir Binance USDⓈ-M paritesi seç.';return;}
  if(leverage===0){status.textContent='0× işlem büyüklüğünü sıfırlar. Backtest için 1×–10× seç.';return;}
  if(!Number.isFinite(from)||!Number.isFinite(to)||from>=to||to>today||to-from>370*day||!(margin>=1&&margin<=1000000)||!(leverage>=1&&leverage<=10)){status.textContent='Geçerli tutar ve en fazla 370 günlük tamamlanmış bir tarih aralığı seç.';return;}
  controller=new AbortController();const signal=controller.signal;toggle.disabled=true;cancel.hidden=false;
  try{
   const all=[];let cursor=from-api.warmup(rules);
   while(cursor<to){
    const pageTo=Math.min(cursor+1000*api.H,to);
    status.textContent='Binance saatlik mumları alınıyor: '+date(cursor)+' UTC…';
    const page=await load(pair,cursor,pageTo,signal);
    if(signal.aborted)throw Error('İptal');
    if(!Array.isArray(page)||page.length!==(pageTo-cursor)/api.H)throw Error('Eksik saatlik Binance verisi; sonuç üretilmedi.');
    all.push(...page);cursor=pageTo;
   }
   const item=window.PINE_CATALOG?.find(x=>x.id==='p_czf_vwap_mtf');
   if(!item?.code||!window.PusulaPine)throw Error('CZF MTF gösterge kodu yüklenemedi.');
   status.textContent=chosenFrame+' CZF MTF kuralları değerlendiriliyor…';
   const out=await api.backtest12(all,{from,to,size,pair,signal,rules,code:item.code,pine:window.PusulaPine});
   status.textContent=pair+' · '+chosenFrame+' · '+fmt(margin)+' USDT × '+leverage+' = '+fmt(size)+' USDT · '+(rules.mode==='signal'?'Yalnız AL/SAT':rules.mode==='line'?'Yalnız #'+rules.line+' AVWAP':'AL/SAT veya #'+rules.line+' AVWAP')+' · '+out.n+' kapanış | Kazanma: '+(out.n?fmt(100*out.wins/out.n)+'%':'—')+' | Net: '+fmt(out.net)+' USDT | En büyük düşüş: '+fmt(out.drawdown)+' USDT | Long: '+out.long.n+' / '+fmt(out.long.net)+' | Short: '+out.short.n+' / '+fmt(out.short.net)+' | Sinyal: '+out.byRule.signal.n+' / '+fmt(out.byRule.signal.net)+' | #'+rules.line+' AVWAP: '+out.byRule.line.n+' / '+fmt(out.byRule.line.net)+(out.open?' | Açık: '+(out.open.side===1?'Long':'Short')+' ('+fmt(out.unrealized)+' USDT)':'');
   for(const t of [...out.trades].reverse()){const el=document.createElement('div');el.textContent=(t.side===1?'Long':'Short')+' · '+new Date(t.at).toISOString().slice(0,16).replace('T',' ')+' UTC · '+fmt(t.price)+' → '+fmt(t.exit)+' · '+fmt(t.net)+' USDT · '+(t.rule==='signal'?'AL/SAT':'#'+t.line+' AVWAP')+' → '+t.reason+(t.volumeRatio!==null?' · Hacim '+fmt(t.volumeRatio)+'×':'');list.append(el);}
   details.hidden=!out.n;
   exportReport?.show(out.trades,{bot:host.dataset.radarBot,pair,frame:chosenFrame,from:date(from),to:date(to-day)});
  }catch(err){status.textContent=signal.aborted?'Geçmiş test iptal edildi.':(err?.message||'Binance verisi alınamadı.');}
  finally{controller=null;toggle.disabled=false;cancel.hidden=true;}
 });
 head.after(card);
}
window.PusulaCzfMtfRow={mount};
})();


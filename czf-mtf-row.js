(function(){
'use strict';
const api=window.PusulaCzfMtf;
if(!api)return;
function mount(host,load){
 if(!host||host.querySelector('#czfMtfRadarRow'))return;
 const card=document.createElement('section');
 card.id='czfMtfRadarRow';card.className='radar-bot';
 card.innerHTML='<div class="czf-mtf-head"><div class="radar-bot-titleline"><strong class="radar-bot-name">CZF MTF</strong><span class="radar-bot-state">Geçmiş test · 4s / 8s</span></div><button type="button" class="sc-ai-perf-btn radar-bot-backtest" aria-expanded="false">Backtest</button></div><div data-czf-panel hidden>'+
 '<form class="czf-mtf-form"><label>Parite <input name="pair" class="sel" value="BTCUSDT" required maxlength="18" pattern="[A-Za-z0-9]{2,14}[Uu][Ss][Dd][Tt]" autocomplete="off"></label>'+
 '<label>Başlangıç (UTC) <input name="start" class="sel" type="date" required></label><label>Bitiş (UTC, dahil) <input name="end" class="sel" type="date" required></label>'+
 '<label>İşlem başına USDT <input name="size" class="sel" type="number" value="100" min="1" max="1000000" required></label>'+
 '<button type="submit" class="sc-ai-perf-btn">Geçmiş Testi Çalıştır</button><button type="button" class="sc-ai-perf-btn" data-czf-cancel hidden>İptal</button></form>'+
 '<small>Yalnızca Binance USDⓈ-M geçmiş verisi. Maliyet %0,10 / yön, fonlama hariç. Hacim bilgisi raporlanır; girişleri engellemez. Emir göndermez.</small>'+
 '<div data-czf-status role="status" aria-live="polite"></div><details class="radar-bot-results" hidden><summary>Geçmiş işlemler</summary><div data-czf-trades></div></details></div>';
 card.style.padding='10px';
 const toggle=card.querySelector('.radar-bot-backtest'),panel=card.querySelector('[data-czf-panel]');
 toggle.onclick=()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));};
 const form=card.querySelector('form'),status=card.querySelector('[data-czf-status]'),submit=form.querySelector('[type=submit]'),cancel=form.querySelector('[data-czf-cancel]'),details=card.querySelector('details'),list=card.querySelector('[data-czf-trades]');
 form.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,132px),1fr));gap:8px;margin:8px 0;align-items:end';
 for(const l of form.querySelectorAll('label')){l.style.cssText='display:grid;gap:4px;min-width:0';l.querySelector('input').style.cssText='width:100%;min-width:0;box-sizing:border-box';}
 const date=t=>new Date(t).toISOString().slice(0,10);
 const day=24*api.H, today=Math.floor(Date.now()/day)*day;
 form.elements.start.value=date(today-90*day);form.elements.end.value=date(today-day);form.elements.end.max=date(today-day);form.elements.start.max=date(today-day);
 let controller=null;
 cancel.addEventListener('click',()=>controller?.abort());
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(controller)return;
  list.replaceChildren();details.hidden=true;
  const pair=form.elements.pair.value.toUpperCase(), from=Date.parse(form.elements.start.value+'T00:00:00Z'),to=Date.parse(form.elements.end.value+'T00:00:00Z')+day, size=+form.elements.size.value;
  if(!/^[A-Z0-9]{2,14}USDT$/.test(pair)||!Number.isFinite(from)||!Number.isFinite(to)||from>=to||to>today||to-from>370*day||!(size>=1&&size<=1000000)){status.textContent='Geçerli parite, tutar ve en fazla 370 günlük tamamlanmış bir tarih aralığı seç.';return;}
  controller=new AbortController();const signal=controller.signal;submit.disabled=true;cancel.hidden=false;
  try{
   const all=[];let cursor=from-api.WARM;
   while(cursor<to){
    const pageTo=Math.min(cursor+1000*api.H,to);
    status.textContent='Binance saatlik mumları alınıyor: '+date(cursor)+' UTC…';
    const page=await load(pair,cursor,pageTo,signal);
    if(signal.aborted)throw Error('İptal');
    if(!Array.isArray(page)||page.length!==(pageTo-cursor)/api.H)throw Error('Eksik saatlik Binance verisi; sonuç üretilmedi.');
    all.push(...page);cursor=pageTo;
   }
   const out=api.backtest(all,{from,to,size});const fmt=n=>n.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
   status.textContent=pair+' · '+out.n+' kapanış | Kazanma: '+(out.n?fmt(100*out.wins/out.n)+'%':'—')+' | Net: '+fmt(out.net)+' USDT | En büyük düşüş: '+fmt(out.drawdown)+' USDT | Long: '+out.long.n+' / '+fmt(out.long.net)+' | Short: '+out.short.n+' / '+fmt(out.short.net)+(out.open?' | Açık: '+(out.open.side===1?'Long':'Short')+' ('+fmt(out.unrealized)+' USDT)':'');
   for(const t of [...out.trades].reverse()){const el=document.createElement('div');el.style.cssText='padding:6px 0;overflow-wrap:anywhere';el.textContent=(t.side===1?'Long':'Short')+' · '+new Date(t.at).toISOString().slice(0,16).replace('T',' ')+' UTC · '+fmt(t.price)+' → '+fmt(t.exit)+' · '+fmt(t.net)+' USDT'+(t.volumeRatio!==null?' · Hacim '+fmt(t.volumeRatio)+'×':'');list.append(el);}
   details.hidden=!out.n;
  }catch(err){status.textContent=signal.aborted?'Geçmiş test iptal edildi.':(err?.message||'Binance verisi alınamadı.');}
  finally{controller=null;submit.disabled=false;cancel.hidden=true;}
 });
 host.append(card);
}
window.PusulaCzfMtfRow={mount};
})();


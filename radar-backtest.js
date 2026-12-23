(function(root,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaRadarBacktest=api})(globalThis,function(){
'use strict';
const DAY=86400000;
const frames={'1m':60000,'3m':180000,'5m':300000,'15m':900000,'30m':1800000,'1h':3600000,'2h':7200000,'4h':14400000,'6h':21600000,'8h':28800000,'12h':43200000,'1d':DAY};
function bars(page,from,to,step){
 if(!Array.isArray(page)||page.length!==(to-from)/step)throw Error('Binance vadeli mumları eksik; sonuç üretilmedi.');
 return page.map((r,i)=>{
  if(!Array.isArray(r)||r.length<11||r.slice(0,11).some(x=>x===null||x===''))throw Error('Geçersiz Binance vadeli mum verisi.');
  const [t,o,h,l,c,v,closeTime,qv,,buyV]=r.map(Number);
  if(t!==from+i*step||closeTime!==t+step-1||![o,h,l,c,v,qv,buyV].every(Number.isFinite)||!(l>0&&l<=Math.min(o,c)&&h>=Math.max(o,c)&&v>=0&&qv>=0&&buyV>=0&&buyV<=v+1e-7))throw Error('Binance vadeli mumları eksik, tekrarlı veya geçersiz.');
  return {t,o,h,l,c,v,qv,buyV,closeTime};
 });
}
function oiAt(points,time){
 const sample=300000,t=Math.floor(time/sample)*sample;
 // Allow one prior published point, but never a future observation.
 const v=points.get(t)??points.get(t-sample);
 if(!(v>0&&Number.isFinite(v)))throw Error('Seçilen aralıkta gerçek Binance açık pozisyon (OI) verisi eksik.');
 return v;
}
function summarize(trades,from,to,size){
 const rows=trades.filter(t=>t.entryTime>=from&&t.exitTime<to&&!t.open).sort((a,b)=>a.exitTime-b.exitTime);
 if(rows.some(t=>!Number.isFinite(t.pnlPct)||!Number.isFinite(t.entry)||!Number.isFinite(t.exit)))throw Error('Strateji geçerli işlem sonuçları üretemedi.');
 let net=0,peak=0,drawdown=0,wins=0;
 const long={n:0,net:0},short={n:0,net:0};
 for(const t of rows){t.net=t.pnlPct*size/100;net+=t.net;peak=Math.max(peak,net);drawdown=Math.max(drawdown,peak-net);if(t.net>0)wins++;
 const s=t.side==='LONG'?long:short;s.n++;s.net+=t.net;}
 return {rows,net,drawdown,wins,long,short};
}
function mount(host,run){
 const details=document.createElement('div');details.className='radar-backtest-panel';details.hidden=true;
 details.innerHTML='<form class="radar-backtest-form"><label>Parite <input name="pair" class="sel" value="BTCUSDT" pattern="[A-Za-z0-9]{1,20}[Uu][Ss][Dd][Tt]" required maxlength="24"></label><label>Zaman <select name="frame" class="sel"></select></label><label>Başlangıç (UTC) <input name="start" class="sel" type="date" required></label><label>Bitiş (UTC, dahil) <input name="end" class="sel" type="date" required></label><label>İşlem başına USDT <input name="size" class="sel" type="number" value="100" min="1" max="1000000" step="any" required></label><button class="sc-ai-perf-btn" type="submit">Geçmiş Testi Çalıştır</button><button class="sc-ai-perf-btn" type="button" data-cancel hidden>İptal</button></form><small>Binance USDⓈ-M · Tek parite · Simülasyon; emir göndermez. Açık işlemler kapalı işlem kârına dahil değildir.</small><div role="status" aria-live="polite"></div><div data-pc-radar-analytics class="pc-analytics-chart" role="img" aria-label="Bot geçmiş test kâr zararı" hidden></div><button class="sc-ai-perf-btn" type="button" data-radar-csv hidden>Backtest işlemlerini indir (CSV)</button><details hidden><summary>Kapalı işlemler</summary><div class="radar-backtest-trades"></div></details>';
 const button=host.querySelector('.radar-bot-backtest'),form=details.querySelector('form'),status=details.querySelector('[role=status]'),trades=details.querySelector('details'),list=trades.lastElementChild;
 const exportReport=globalThis.PusulaRadarTradeExport?.reportButton(details);
 const today=Math.floor(Date.now()/DAY)*DAY,date=t=>new Date(t).toISOString().slice(0,10), fmt=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:2,minimumFractionDigits:2});
 const forced={'AVWAP-3X':'30m','FVG 4S':'4h','BOOTSTRAP 4S':'4h'}[host.dataset.radarBot];
 const nativeFrame=()=>({'1d':'1m','5d':'5m','15d':'15m','30d':'30m','1s':'1h','4s':'4h','1G':'1d'}[host.querySelector('.radar-row-tf').value]||host.querySelector('.radar-row-tf').value);
 for(const key of forced?[forced]:Object.keys(frames))form.elements.frame.add(new Option(key==='1d'?'1 gün':key.endsWith('m')?key.slice(0,-1)+' dk':key.slice(0,-1)+' sa',key));
 if(host.dataset.radarBot==='BOOTSTRAP 4S'){
  const label=form.elements.size.closest('label');
  label.firstChild.textContent='Başlangıç bakiyesi (USDT) ';
  form.elements.size.value='10000';
  form.elements.pair.value='ETHUSDT';
 }
 form.elements.frame.disabled=Boolean(forced);
 form.elements.start.value=date(today-30*DAY);form.elements.end.value=date(today-DAY);
 form.elements.start.max=form.elements.end.max=date(today-DAY);
 host.querySelector('.radar-bot-head').after(details);
 button.setAttribute('aria-expanded','false');
 let controller=null,initialized=false;
 button.addEventListener('click',()=>{
  if(!initialized&&!forced){form.elements.frame.value=frames[nativeFrame()]?nativeFrame():'1h';initialized=true;}
  details.hidden=!details.hidden;button.setAttribute('aria-expanded',String(!details.hidden));
 });
 const cancel=form.querySelector('[data-cancel]'),submit=form.querySelector('[type=submit]');
 cancel.onclick=()=>controller?.abort();
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(controller)return;
  list.replaceChildren();trades.hidden=true;exportReport?.reset();
  const chart=details.querySelector('[data-pc-radar-analytics]');
  if(chart){globalThis.PusulaAnalytics?.destroy(chart);chart.hidden=true;}
  const pair=form.elements.pair.value.trim().toUpperCase(),from=Date.parse(form.elements.start.value+'T00:00:00Z'),to=Date.parse(form.elements.end.value+'T00:00:00Z')+DAY,
   size=Number(form.elements.size.value),frame=form.elements.frame.value,step=frames[frame];
  if(!/^[A-Z0-9]{1,20}USDT$/.test(pair)||!(to>from&&to<=today&&to-from<=370*DAY&&size>=1&&size<=1000000&&step)){status.textContent='Geçerli parite, tutar ve en fazla 370 tamamlanmış gün seç.';return;}
  if(Math.ceil((to-from)/step)>15000){status.textContent='Bu zaman diliminde en fazla 15.000 mum test edilebilir. Tarih aralığını kısalt.';return;}
  controller=new AbortController();submit.disabled=true;cancel.hidden=false;
  try{
   const progress=text=>{status.textContent=text;};
   const out=await run(host.dataset.radarBot,{pair,from,to,size,frame,step,signal:controller.signal,progress});
   const n=out.rows.length;
   status.textContent=pair+' · '+out.frame+' · '+n+' kapalı | Kazanma: '+(n?fmt(100*out.wins/n)+'%':'—')+' | Net: '+fmt(out.net)+' USDT | Kapalı işlem düşüşü: '+fmt(out.drawdown)+' USDT | Long: '+out.long.n+' / '+fmt(out.long.net)+' | Short: '+out.short.n+' / '+fmt(out.short.net)+' · '+out.note;
   for(const t of [...out.rows].reverse()){
    const div=document.createElement('div');div.textContent=(t.side==='LONG'?'Long':'Short')+' · '+new Date(t.entryTime).toISOString().slice(0,16).replace('T',' ')+' UTC · '+String(t.entry)+' → '+String(t.exit)+' · '+fmt(t.net)+' USDT'+(t.reason?' · '+t.reason:'');list.append(div);
   }
   trades.hidden=!n;
   if(chart&&n){chart.hidden=false;globalThis.PusulaAnalytics?.mount(chart,{kind:'performance',rows:out.rows,unit:'USDT',timezone:'UTC'});}
   exportReport?.show(out.rows,{bot:host.dataset.radarBot,pair,frame,from:date(from),to:date(to-DAY)});
  }catch(e){status.textContent=controller.signal.aborted?'Backtest iptal edildi.':(e?.message||'Binance vadeli verisi alınamadı.');}
  finally{controller=null;submit.disabled=false;cancel.hidden=true;}
 });
}
return {DAY,frames,bars,oiAt,summarize,mount};
});

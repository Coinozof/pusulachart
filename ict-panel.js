(()=>{'use strict';
function createPanel(regime=false){
const prefix=id=>regime?id.replace(/^scIct/,'scIctRegime').replace(/^ict/,'ictRegime'):id;
let portfolio=null,liveData=new Map(),lastGoodEnd=0,attached=false,orb=null,card=null,alarmCard=null,alarmPrefs={enabled:false,long:true,short:true,tp:true,exit:true,sound:true,notification:true,armedAt:0},alarmLog=[],sent=new Set();
const $=id=>document.getElementById(prefix(id)), H=3600000,D=24*H,fmt=x=>Number.isFinite(x)?x.toLocaleString('tr-TR',{maximumFractionDigits:8}):'—', usd=x=>Number.isFinite(x)?x.toFixed(2):'—';
const host=()=>window.__pcIctHost?.(), engine=()=>window.PusulaICT, cfgKey=regime?'pusula_ict_regime_settings_v1':'pusula_ict_research_settings_v1';let snapshots=new Map(),errors=new Map(),busy=false,token=0,running=false,startLive=null,timer=null,lastScan=0,liveConfig=null,livePairs=null;
const allowed=[['1h',1,1],['2h',2,1],['4h',4,1],['6h',6,1],['30m',.5,.5],['15m',.25,.25],['5m',1/12,1/12]];const date=t=>new Date(t).toISOString().slice(0,10);const now=()=>Date.now();
function text(id,t){const e=$(id);if(e)e.textContent=t;}
function row(tbl,vals){const tr=document.createElement('tr');for(const v of vals){const td=document.createElement('td');td.textContent=String(v??'—');tr.append(td);}tbl.append(tr);return tr;}
function load(){try{return JSON.parse(localStorage.getItem(cfgKey)||'{}')}catch{return {}}}
function persist(){try{localStorage.setItem(cfgKey,JSON.stringify(Object.fromEntries(['ictTf','ictModel','ictEntry','ictTarget','ictBias','ictPivot','ictRR','ictNotional','ictPartial','ictBE','ictFee','ictSlip','ictList','ictFrom','ictTo','ictOverlay','ictSmcClusters','ictSmcStructure','ictSmcSessions','ictSmcQuality','ictHtfFractal','ictHtfDual','ictHtfCisd','ictHtfSmt','ictHtfRange',...(regime?['ictBalance','ictRisk','ictRegimeHorizon']:[])].map(id=>[id,$(id).type==='checkbox'?$(id).checked:$(id).value]))))}catch{}}
function norm(x){const s=String(typeof x==='string'?x:x?.s||x?.sym||x?.symbol||'').toUpperCase().replace(/^BINANCE:/,'').replace(/\.P$/,'');return /^[A-Z0-9]{2,25}USDT$/.test(s)?s:null;}
function lists(){const h=host(),ls=h?.favLists||[],sel=$('ictList');let wanted=sel.value||load().ictList||'current';const entries=[['current','Grafikteki parite'],['radar','Radar listesi'],...ls.map(l=>['fl:'+l.id,String(l.name||l.id)])];sel.replaceChildren();for(const [v,t]of entries){const o=document.createElement('option');o.value=v;o.textContent=t;sel.append(o);}if(entries.some(e=>e[0]===wanted))sel.value=wanted;}
function selected(){const h=host();let v=$('ictList').value;if(v==='radar'){const r=$('scan-bar-list')?.value;if(!r||r==='all')throw Error('Radar’da belirli bir liste seç.');const l=h.favLists.find(x=>String(x.id)===r||String(x.name)===r);if(!l)throw Error('Radar listesi bulunamadı.');v='fl:'+l.id;}let raw=v==='current'?[h.curSym?.s]:(h.favLists.find(x=>'fl:'+x.id===v)?.pairs||h.favLists.find(x=>'fl:'+x.id===v)?.syms||h.favLists.find(x=>'fl:'+x.id===v)?.items||[]);const pairs=[...new Set(raw.map(norm).filter(Boolean))];if(!pairs.length)throw Error('Seçili listede USDT paritesi yok.');if(pairs.length>50)throw Error('Tek taramada en fazla 50 USDT paritesi.');return pairs;}
function settings(live){const tf=regime?'2h':$('ictTf').value, mode=regime?'2022':$('ictModel').value,a=allowed.find(x=>x[0]===tf);if(!a)throw Error('Geçersiz zaman dilimi.');if(mode==='silver'&&a[1]>.25)throw Error('Silver Bullet için 5 dk veya 15 dk seç.');const baseMs=Math.round(a[2]*H),n=Math.round(a[1]/a[2]);const from=live?startLive:Date.parse($('ictFrom').value+'T00:00:00Z'),to=live?now():Date.parse($('ictTo').value+'T00:00:00Z')+D;if(!Number.isFinite(from)||!Number.isFinite(to)||(!live&&from>=to)||to>now()+D)throw Error('Geçerli tarih aralığı seç.');if(to-from>(regime?400:a[1]<=.25?30:366)*D)throw Error(a[1]<=.25?'5/15 dk için tek test en fazla 30 gün.':regime?'Tek rejim testi en fazla 400 gün.':'Tek test en fazla 366 gün.');const val=(id,lo,hi)=>{const x=Number($(id).value);if(!Number.isFinite(x)||$(id).value.trim()===''||x<lo||x>hi)throw Error('Geçersiz ayar: '+id);return x;};return {regimeHours:regime?Number($('ictRegimeHorizon').value):0,smc:{clusters:$('ictSmcClusters').checked,structure:$('ictSmcStructure').checked,sessions:$('ictSmcSessions').checked,quality:$('ictSmcQuality').checked,htfFractal:$('ictHtfFractal').checked,htfDual:$('ictHtfDual').checked,htfCisd:$('ictHtfCisd').checked,htfSmt:$('ictHtfSmt').checked,htfRange:$('ictHtfRange').checked},balance:regime?val('ictBalance',100,1000000):1000,risk:regime?val('ictRisk',.1,2)/100:.01,tf,interval:a[2]===1?'1h':tf,baseMs,barsPerSignal:n,model:mode,entry:$('ictEntry').value,target:$('ictTarget').value,gate:$('ictBias').checked,pivot:Math.round(val('ictPivot',1,12)),rrMin:val('ictRR',1,10),notional:val('ictNotional',10,100000),partial:val('ictPartial',0,90)/100,moveBE:$('ictBE').checked,fee:val('ictFee',0,1)/100,slip:val('ictSlip',0,1)/100,start:from,end:Math.min(to,now())};}
async function getData(sym,cfg,isLive,abort){const h=host();const warm=(regime?123:cfg.smc?.htfRange?65:30)*D,start=Math.floor((cfg.start-warm)/cfg.baseMs)*cfg.baseMs,end=Math.floor(cfg.end/cfg.baseMs)*cfg.baseMs;const cached=isLive?liveData.get(sym):null;let rows=cached?.start===start?cached.rows.slice():[],p=rows.length?rows.at(-1)[0]+cfg.baseMs:start;if(cached?.end===end&&cached.start===start)return cached;while(p<end){if(abort.aborted)throw Error('İptal');const page=await h.request('/klines',{symbol:sym,interval:cfg.interval,startTime:p,endTime:end-1,limit:1500},abort);if(!page.length)break;for(const k of page){const q=k.slice(0,6).map(Number);if(q[0]>=start&&q[0]+cfg.baseMs<=end&&q.every(Number.isFinite))rows.push(q);}const next=Number(page.at(-1)[0])+cfg.baseMs;if(next<=p)throw Error('Mum sayfalaması ilerlemiyor.');p=next;if(page.length<1500)break;}rows=[...new Map(rows.map(x=>[x[0],x])).values()].sort((a,b)=>a[0]-b[0]);if(!rows.length||rows[0][0]>start+cfg.baseMs||rows.at(-1)[0]<end-cfg.baseMs||rows.some((x,i)=>i&&x[0]-rows[i-1][0]!==cfg.baseMs))throw Error('USD-M mumları eksik; işlem hesaplanmadı.');let f=cached?.start===start?{...cached.f}:{},fm=cached?.start===start?{...cached.fm}:{},t=cached?.start===start?cached.end:start;while(t<end){if(abort.aborted)throw Error('İptal');const page=await h.request('/fundingRate',{symbol:sym,startTime:t,endTime:end-1,limit:1000},abort);if(!page.length)break;for(const x of page){const tt=Number(x.fundingTime),r=Number(x.fundingRate);if(Number.isFinite(tt)&&Number.isFinite(r)){const k=Math.floor((regime?Math.round(tt/60000)*60000:tt)/cfg.baseMs)*cfg.baseMs;if(regime){f[k]=(f[k]||0)+r;const mark=Number(x.markPrice),row=rows.find(z=>z[0]===k);if(mark>0||row)fm[k]=(fm[k]||0)+(mark>0?mark:row[1])*r;}else f[k]=r;}}const next=Number(page.at(-1).fundingTime)+1;if(next<=t)throw Error('Fonlama sayfalaması ilerlemiyor.');t=next;if(page.length<1000)break;}if(!Object.keys(f).length)throw Error('Fonlama geçmişi doğrulanamadı.');const out={rows,f,fm,start,end};if(isLive&&!abort.aborted)liveData.set(sym,out);return out;}
let controller=null;async function scan(live=false){if(busy)return;const runId=++token;controller=new AbortController();const signal=controller.signal;busy=true;lastScan=now();$('ictBacktest').disabled=true;try{lists();const cfg=live&&liveConfig?{...liveConfig,end:now()}:settings(live);const pairs=live&&livePairs?livePairs:selected();persist();const next=new Map(),fail=new Map(),data=new Map(),queue=pairs.slice(),peer=new Map();
 if(cfg.smc?.htfSmt){const refs=[...(pairs.some(s=>s!=='BTCUSDT')||regime?['BTCUSDT']:[]),...(pairs.includes('BTCUSDT')?['ETHUSDT']:[])];for(const sym of refs)peer.set(sym,await getData(sym,cfg,live,signal));if(token!==runId)return;}let done=0;text('ictStatus',`USD-M: ${pairs.length} parite · ${regime?(cfg.regimeHours?cfg.regimeHours+"h":"2/4/6h"):cfg.tf} · 0/${pairs.length}`);async function worker(){while(queue.length&&runId===token&&!signal.aborted){const sym=queue.shift();try{const d=peer.get(sym)||await getData(sym,cfg,live,signal);if(regime)data.set(sym,d);else{const {rows,f}=d,result=engine().run(rows,f,{...cfg,comparisonRows:cfg.smc?.htfSmt?peer.get(sym==='BTCUSDT'?'ETHUSDT':'BTCUSDT')?.rows:undefined});next.set(sym,{...result,sym,tf:cfg.tf,cfg,asOf:rows.at(-1)[0]+cfg.baseMs});}}catch(e){fail.set(sym,e.message||'Veri alınamadı');}done++;if(runId===token)text('ictStatus',`${done}/${pairs.length} · ${regime?data.size:next.size} başarılı · ${fail.size} eksik`);}}await Promise.all(Array.from({length:Math.min(4,pairs.length)},worker));if(token!==runId)return;
if(regime){if(fail.size)throw Error('Ortak kasa için tüm paritelerin verisi gerekli: '+[...fail.keys()].join(', '));const btc=data.get('BTCUSDT')||peer.get('BTCUSDT')||await getData('BTCUSDT',cfg,live,signal);if(token!==runId)return;const r=window.PusulaICTRegime.run(data,btc.rows,{...cfg,end:Math.floor(cfg.end/H)*H,smtEthRows:peer.get('ETHUSDT')?.rows});snapshots=r.snapshots;portfolio=r.portfolio;}else snapshots=next;
if(live&&running)fireAlarms(cfg);errors=fail;lastGoodEnd=fail.size?0:Math.floor(cfg.end/cfg.baseMs)*cfg.baseMs;render();text('ictStatus',`${live?'TEST ET':'BACKTEST'} · ${snapshots.size}/${pairs.length} parite · ${fail.size} veri hatası · ${new Date().toLocaleTimeString('tr-TR')}`);host()?.sched?.();}catch(e){text('ictStatus',e.message||String(e));}finally{if(token===runId){busy=false;$('ictBacktest').disabled=running;controller=null;}}}
function render(){const t=$('ictPairsBody'),l=$('ictTradesBody'),z=$('ictZonesBody'),m=$('ictMonthsBody');for(const a of [t,l,z,m])a.replaceChildren();let n=0,w=0,net=0,open=0,ledger=[],months=new Map();for(const[s,r]of snapshots){const scale=r.cfg.notional/100;let wins=r.ledger.filter(x=>x.net>0).length;n+=r.ledger.length;w+=wins;net+=r.net*scale;open+=!!r.open;let tr=row(t,[s,r.tf,r.bias===1?(regime?'FVG / BOĞA':'UP'):r.bias===-1?(regime?'OB / AYI':'DOWN'):(regime?'NAKİT':'NÖTR'),r.ledger.length,usd(r.net*scale),r.open?(r.open.side===1?'LONG':'SHORT'):r.pending?'BEKLİYOR':'—']);tr.firstChild.style.cursor='pointer';tr.firstChild.addEventListener('click',()=>host()?.pickSymbol?.(s+'.P'));for(const p of r.ledger){ledger.push({...p,s,scale});let month=date(p.exit).slice(0,7);months.set(month,(months.get(month)||0)+p.net*scale);}if(r.open)ledger.push({...r.open,s,scale,reason:'AÇIK'});for(const p of [...r.zones,...(r.events||[]).filter(p=>p.type==='FVG_ORDER').slice(-30).map(p=>({...p,kind:p.zoneKind+(p.hours?' '+p.hours+'s':''),lo:p.gapLow,hi:p.gapHigh,time:p.signal}))])row(z,[s,p.kind+(p.fill!=null?' · %'+Math.round(p.fill*100)+' dolu':'')+(p.volumeRatio!=null?' · Hacim '+p.volumeRatio.toFixed(2)+'x':''),p.side===1?'LONG':p.side===-1?'SHORT':'—',fmt(p.lo),fmt(p.hi),new Date(p.time).toLocaleString('tr-TR')]);for(const pending of r.pendings||(r.pending?[r.pending]:[]))row(z,[s,pending.zoneKind+' EMİR'+(pending.hours?' '+pending.hours+'s':''),pending.side===1?'LONG':'SHORT',fmt(pending.gapLow),fmt(pending.gapHigh),new Date(pending.signal).toLocaleString('tr-TR')]);}for(const [s,e]of errors)row(t,[s,'—','VERİ EKSİK','—','—',e]);for(const p of ledger.sort((a,b)=>b.entryTime-a.entryTime))row(l,[p.s,p.side===1?'LONG':'SHORT',p.model+(p.hours?' / '+p.hours+'s':'')+(p.structure?' · '+p.structure:'')+(p.quality!=null?' · Q'+p.quality+'/3':'')+(p.htfFractal?' · C'+p.htfFractal:'')+(p.cisdLevel!=null?' · CISD':'')+(p.smtAt!=null?' · SMT':''),new Date(p.signal).toLocaleString('tr-TR'),new Date(p.entryTime).toLocaleString('tr-TR'),fmt(p.limit),fmt(p.entry),fmt(p.initialStop??p.stop),fmt(p.tp1),p.partialDone?fmt(p.partialPrice):'—',fmt(p.target),p.exit?new Date(p.exit).toLocaleString('tr-TR'):'—',fmt(p.exitPrice),usd(p.commission*p.scale),usd(p.fund*p.scale),usd(p.net*p.scale),p.reason]);if(regime&&portfolio){let prev=portfolio.initial;for(const [k,v] of portfolio.months){row(m,[k,usd(v-prev)]);prev=v;}text('ictSummary',`ORTAK KASA · ${n} kapanan · ${w} kâr · ${open} açık · Net ${usd(portfolio.net)} USDT (açık dahil) · Bakiye ${usd(portfolio.marked)} · Maks. düşüş %${(100*portfolio.dd).toFixed(2)} · ${portfolio.skip} elenen giriş`);}else{for(const [k,v]of [...months].sort())row(m,[k,usd(v)]);text('ictSummary',`${n} kapanan · ${w} kâr · ${n?(100*w/n).toFixed(1):0}% · Net ${usd(net)} USDT · ${open} açık (net kapalı işlemler)`);}text('ictBadge',running?'Test Et':`${snapshots.size} parite`);syncOrb();}
function stop(){running=false;liveConfig=null;livePairs=null;token++;controller?.abort();controller=null;busy=false;clearInterval(timer);timer=null;$('ictBacktest').disabled=false;$('ictStart').disabled=false;$('ictStop').disabled=true;text('ictStatus','Durduruldu; son sonuç ekranda korunuyor.');text('ictBadge','Kapalı');syncOrb();}
function boot(){if(!$('scIctBotBtn'))return;const panel=$('scIctBotPanel'),extra=document.createElement('div');extra.className='alfa-scope-bar';extra.style.flexWrap='wrap';
 const title=document.createElement('strong');title.textContent='SMC ek onayları (deneysel)';extra.append(title);
 for(const [id,label,tip] of [['ictSmcClusters','Likidite kümeleri','Onaylı çoklu dip/tepe kümeleri'],['ictSmcStructure','BOS / CHoCH','Sweep sonrası aynı yönlü teyitli yapı kırılımı'],['ictSmcSessions','Seans likiditesi','Tamamlanan Asya, Londra ve New York seans seviyeleri'],['ictSmcQuality','FVG / OB kalitesi','ATR, displacement ve göreli hacim puanı; gerçek emir akışı değildir']]){
  const l=document.createElement('label'),x=document.createElement('input');x.type='checkbox';x.id=prefix(id);l.title=tip;l.append(x,document.createTextNode(' '+label));extra.append(l);
 }
 const htfTitle=document.createElement('strong');htfTitle.textContent='HTF ek onayları (deneysel)';htfTitle.style.flexBasis='100%';extra.append(htfTitle);
 for(const [id,label,tip] of [['ictHtfFractal','C2–C4 fraktal','Kapalı HTF likidite süpürmesi, sonraki iki HTF mumunda geçerlilik'],['ictHtfDual','Çift HTF yönü','Kapanmış iki üst zaman mumunun yön uyumu'],['ictHtfCisd','CISD','Sweep sonrası karşıt mum dizisinin açılış seviyesinin kapanışla aşılması'],['ictHtfSmt','SMT ayrışması','Altcoin/BTC, BTC/ETH; aynı zamanlı kapanmış mumlar'],['ictHtfRange','HTF denge / ay seviyeleri','Long alt yarı, short üst yarı; son tamamlanmış ayın likiditesi']]){
  const l=document.createElement('label'),x=document.createElement('input');x.type='checkbox';x.id=prefix(id);l.title=tip;l.append(x,document.createTextNode(' '+label));extra.append(l);
 }
 if(regime){const l=document.createElement('label'),select=document.createElement('select');select.id=prefix('ictRegimeHorizon');for(const [v,t] of [['0','2/4/6 saat (birleşik)'],['2','2 saat'],['4','4 saat'],['6','6 saat']])select.add(new Option(t,v));l.append(document.createTextNode('Rejim zaman dilimi '),select);extra.append(l);}
 const tf=$('ictTf');if(!regime&&![...tf.options].some(o=>o.value==='6h'))tf.add(new Option('6 saat','6h'));
 const first=panel.querySelector(':scope > .alfa-scope-bar');if(first)first.after(extra);else panel.prepend(extra);
 const saved=load();$('ictFrom').value=date(now()-90*D);$('ictTo').value=date(now()-D);lists();for(const [id,v]of Object.entries(saved)){const e=$(id);if(!e)continue;if(e.type==='checkbox')e.checked=!!v;else if(e.type!=='select-one'||[...e.options].some(o=>o.value===String(v)))e.value=v;}$('scIctBotBtn').onclick=()=>{const p=$('scIctBotPanel');p.hidden=!p.hidden;$('scIctBotBtn').classList.toggle('on',!p.hidden);if(!p.hidden)lists();};$('ictBacktest').onclick=()=>scan(false);$('ictStart').onclick=()=>{if(busy)return;startLive=now();try{liveConfig=settings(true);livePairs=selected();}catch(e){text('ictStatus',e.message);return;}liveData.clear();lastGoodEnd=0;sent.clear();running=true;syncOrb();$('ictStart').disabled=true;$('ictStop').disabled=false;scan(true);timer=setInterval(()=>{if(running&&!busy&&now()-lastScan>=60000&&Math.floor(now()/liveConfig.baseMs)*liveConfig.baseMs>lastGoodEnd)scan(true)},5000);};$('ictStop').onclick=stop;$('ictCancel').onclick=stop;$('ictCSV').onclick=()=>{const rows=[...snapshots.values()].flatMap(r=>r.ledger.map(p=>({...p,sym:r.sym,notional:regime?p.qty*p.entry:r.cfg.notional,gross:p.gross*r.cfg.notional/100,commission:p.commission*r.cfg.notional/100,fund:p.fund*r.cfg.notional/100,net:p.net*r.cfg.notional/100})));const keys=['sym','model','side','signal','entryTime','limit','entry','initialStop','stop','tp1','partialPrice','partialExit','target','exit','exitPrice','gross','commission','fund','net','reason','notional','hours','qty','structure','structureScore','quality','relativeVolume','obVolumeRatio','sweepSources','htf1','htf2','htfFractal','htfOpen','htfMid','cisdLevel','smtAt'];const csv=[keys.join(','),...rows.map(p=>keys.map(k=>JSON.stringify(k==='sweepSources'?(p[k]||[]).map(z=>z.kind+':'+z.count).join('|'):p[k]??'')).join(','))].join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=regime?'ict-rejim-islemler.csv':'ict-islemler.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};$('scIctBotPanel').addEventListener('change',persist);setupChart();}
function fireAlarms(cfg){
 if(!alarmPrefs.enabled)return;
 const cutoff=Math.max(startLive||0,alarmPrefs.armedAt||0),name=regime?'ICT Rejim Bot':'ICT Bot';
 const events=[];
 for(const [sym,r] of snapshots)for(const p of [...r.ledger,...(r.open?[r.open]:[])]){
  events.push({sym,t:p.entryTime,side:p.side,price:p.entry,kind:p.side===1?'long':'short',label:'GİRİŞ'});
  if(p.partialDone&&p.partialExit!=null)events.push({sym,t:p.partialExit,side:p.side,price:p.partialPrice,kind:'tp',label:'TP1'});
  if(p.exit!=null)events.push({sym,t:p.exit,side:p.side,price:p.exitPrice,kind:'exit',label:p.reason||'ÇIKIŞ'});
 }
 events.sort((a,b)=>a.t-b.t);
 for(const x of events){
  if(!alarmPrefs[x.kind]||x.t+cfg.baseMs<=cutoff)continue;
  const k=[x.sym,x.t,x.kind,x.side].join(':');if(sent.has(k))continue;sent.add(k);
  const title=name+' · '+x.label,body=x.sym+' '+(x.side===1?'LONG':'SHORT')+' @ '+fmt(x.price);
  alarmLog.unshift(new Date().toLocaleTimeString('tr-TR')+' '+title+' '+body);alarmLog=alarmLog.slice(0,30);
  if(alarmPrefs.sound)host()?.soundBot?.();if(alarmPrefs.notification)host()?.notifyBot?.(title,body,{id:cfgKey+':'+k,sym:x.sym+'.P',notify:{sound:alarmPrefs.sound}});
 }
 if(alarmCard){alarmCard.querySelector('.ict-alarm-log').textContent=alarmLog.join('\n')||'Henüz bildirim yok.';}
}
function syncOrb(){
 if(!orb)return;
 const visible=$('ictOverlay').checked;
 orb.hidden=!attached;orb.dataset.visible=String(visible);orb.dataset.running=String(running);
 const eye=$('ictEye');eye.setAttribute('aria-pressed',String(visible));eye.title=visible?'Grafikte gizle':'Grafikte göster';eye.setAttribute('aria-label',eye.title);eye.querySelector('.ict-eye-slash').style.display=visible?'none':'';
 $('ictShowChart').classList.toggle('on',attached&&visible);
 $('ictShowChart').textContent=attached&&visible?'Grafikte göster ✓':'Grafikte göster';
 try{localStorage.setItem(cfgKey+'_chart',JSON.stringify({attached,alarmPrefs}));}catch{}
}
function setupChart(){
 try{const v=JSON.parse(localStorage.getItem(cfgKey+'_chart')||'{}');attached=!!v.attached;alarmPrefs={...alarmPrefs,...v.alarmPrefs};}catch{}
 const panel=$('scIctBotPanel'),overlay=$('ictOverlay'),label=regime?'ICT Rejim Bot':'ICT Bot',row=document.getElementById('ictChartBots'),cw=document.getElementById('cw');
 cw.append(row); // Own top row stays usable while chart data is loading and the indicator legend is hidden.
 row.style.cssText='position:absolute;left:10px;top:1px;z-index:12;';
 if(!document.getElementById('ict-chart-dock-offset')){const style=document.createElement('style');style.id='ict-chart-dock-offset';style.textContent='#cw:has(#ictChartBots .ict-orb:not([hidden])) > .legend{top:37px!important}';document.head.append(style);}
 const button=(title,html)=>{const b=document.createElement('button');b.type='button';b.title=title;b.setAttribute('aria-label',title);b.innerHTML=html;return b;};
 orb=document.createElement('div');orb.id=prefix('ictOrb');orb.className='ict-orb';orb.hidden=true;
 const ball=button(label,regime?'ICT-R':'ICT');ball.className='ict-ball';ball.setAttribute('aria-expanded','false');
 const drawer=document.createElement('div');drawer.className='ict-drawer';
 const settingsBtn=button(label+' ayarları','⚙');settingsBtn.id=prefix('ictChartSettings');
 const alarmBtn=button(label+' alarmı','♧');alarmBtn.id=prefix('ictChartAlarm');alarmBtn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 20a2 2 0 0 0 4 0"/></svg>';
 const eye=button(label+' grafikte göster','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="ict-eye-slash" d="m3 3 18 18"/></svg>');eye.id=prefix('ictEye');
 const remove=button(label+' grafik katmanını kaldır','×');remove.id=prefix('ictChartRemove');
 drawer.append(settingsBtn,alarmBtn,eye,remove);orb.append(ball,drawer);row.append(orb);
 const groups=[...panel.querySelectorAll(':scope > .alfa-scope-bar')],anchors=groups.map(el=>{const c=document.createComment('ICT settings anchor');el.before(c);return c;});
 function makeCard(title,id){
  const el=document.createElement('section');el.className='ict-chart-card';el.id=prefix(id);el.hidden=true;const header=document.createElement('header'),strong=document.createElement('strong'),close=button('Kapat','×');strong.textContent=title;header.append(strong,close);el.append(header);cw.append(el);
  for(const event of ['pointerdown','dblclick','wheel','touchstart'])el.addEventListener(event,e=>e.stopPropagation(),{passive:true});
  return {el,close};
 }
 const sc=makeCard(label+' · Ayarlar','ictSettingsCard');card=sc.el;const note=document.createElement('small');note.textContent='USD-M işlem fiyatları gösterilir (Spot grafikte USD-M etiketiyle). Çalışan Test Et ayarları sabittir; yeni ayarlar sonraki başlatmada kullanılır.';card.append(note);
 const status=document.createElement('small');status.className='ict-chart-status';card.append(status);
 const ac=makeCard(label+' · Alarm','ictAlarmCard');alarmCard=ac.el;const options=document.createElement('div');options.className='ict-alarm-options';
 for(const [key,title]of [['enabled','Alarm etkin'],['long','LONG giriş'],['short','SHORT giriş'],['tp','TP1'],['exit','Çıkış / stop / hedef'],['sound','Sesli alarm'],['notification','Cihaz bildirimi']]){
  const l=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.id=prefix('ictAlarm_'+key);input.checked=!!alarmPrefs[key];l.append(input,document.createTextNode(title));options.append(l);
 }
 const save=button('Alarmı kaydet','Alarmı kaydet');const warning=document.createElement('small');warning.textContent='Yalnız Test Et çalışırken, bu cihazda yeni olaylar için tetiklenir. Backtest ve kapalı uygulamada bildirim yok.';const log=document.createElement('div');log.className='ict-alarm-log';log.textContent='Henüz bildirim yok.';alarmCard.append(options,warning,save,log);
 save.onclick=async()=>{const was=alarmPrefs.enabled;for(const [k] of Object.entries(alarmPrefs)){const input=$( 'ictAlarm_'+k);if(input)alarmPrefs[k]=input.checked;}if(alarmPrefs.enabled&&!was)alarmPrefs.armedAt=now();syncOrb();if(alarmPrefs.enabled&&(alarmPrefs.notification||alarmPrefs.sound)){try{await host()?.requestBotPermission?.();}catch{}}warning.textContent=alarmPrefs.enabled?'Alarm kaydedildi. Test Et sırasında bu cihazda çalışır.':'Alarm kapatıldı.';};
 const closeSettings=()=>{for(let i=0;i<groups.length;i++)anchors[i].after(groups[i]);card.hidden=true;persist();};
 sc.close.onclick=closeSettings;ac.close.onclick=()=>alarmCard.hidden=true;card.addEventListener('ict-close',closeSettings);alarmCard.addEventListener('ict-close',()=>alarmCard.hidden=true);const closeOther=()=>document.querySelectorAll('.ict-chart-card:not([hidden])').forEach(el=>{if(el!==card&&el!==alarmCard)el.dispatchEvent(new Event('ict-close'));});
 settingsBtn.onclick=()=>{closeOther();alarmCard.hidden=true;for(const el of groups)card.append(el);status.textContent=$('ictStatus').textContent+(snapshots.size?'':' · Henüz grafik işlemi yok; Backtest veya Test Et çalıştır.');card.hidden=false;lists();};
 const observer=new MutationObserver(()=>{status.textContent=$('ictStatus').textContent;});observer.observe($('ictStatus'),{childList:true,subtree:true,characterData:true});
 card.addEventListener('change',persist);
 alarmBtn.onclick=()=>{closeOther();closeSettings();alarmCard.hidden=false;};
 ball.onclick=()=>{const open=orb.classList.toggle('open');ball.setAttribute('aria-expanded',String(open));};
 eye.onclick=()=>{overlay.checked=!overlay.checked;persist();syncOrb();host()?.sched?.();};
 remove.onclick=()=>{attached=false;orb.classList.remove('open');ball.setAttribute('aria-expanded','false');closeSettings();alarmCard.hidden=true;syncOrb();host()?.sched?.();};
 $('ictShowChart').onclick=()=>{attached=true;overlay.checked=true;persist();syncOrb();host()?.sched?.();};
 for(const event of ['pointerdown','dblclick','touchstart'])orb.addEventListener(event,e=>e.stopPropagation(),{passive:true});
 overlay.onchange=()=>{persist();syncOrb();host()?.sched?.();};
 syncOrb();
}
return {boot,paint:(ctx,e)=>{if(!attached||!$('ictOverlay')?.checked)return;const r=snapshots.get(norm(e.curSym?.s));const src=e.curSym?.src;const isUsdM=src==='bnf'||String(e.curSym?.s).endsWith('.P');const isSpot=src==='bn';if(!r||(!isUsdM&&!isSpot))return;paint(ctx,e,r,regime,isSpot&&!isUsdM);}};
}
function paint(ctx,e,r,regime,spotReference=false){
 const {bars,xOf,y,i0,i1,pw,mainH,bw}=e;if(!bars?.length)return;
 // timestamp containment, NOT the next bar; also works when chart TF differs.
 const idx=t=>{let a=0,b=bars.length;while(a<b){const m=(a+b)>>1;if(bars[m].t<=t)a=m+1;else b=m;}return a-1;};
 const chartMs=Number(e.curTf?.ms)|| (bars.length>1?bars.at(-1).t-bars.at(-2).t:3600000);
 const valid=t=>Number.isFinite(t)&&t>=bars[0].t&&t<bars.at(-1).t+chartMs;
 const color=side=>side===1?'#2563eb':'#ea580c',name=(regime?'ICT REJİM':'ICT')+(spotReference?' USD-M':'');
 const tri=(a,b,c)=>{ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.closePath();ctx.fill();};
 ctx.save();ctx.beginPath();ctx.rect(0,0,pw,mainH);ctx.clip();ctx.font='10px sans-serif';ctx.textBaseline='top';
 const orders=(r.events||[]).filter(z=>z.type==='FVG_ORDER').map(z=>({...z,kind:z.zoneKind,lo:z.gapLow,hi:z.gapHigh,time:z.signal,end:z.expiry}));
 const steps=(r.events||[]).filter(z=>['SSL_SWEEP','BSL_SWEEP','MSS','BOS','CHOCH','CISD','SMT'].includes(z.type));
 for(const z of steps){if(!valid(z.t))continue;const i=idx(z.t);if(i<i0||i>i1)continue;const px=xOf(i),level=z.level??z.price;if(!Number.isFinite(level))continue;ctx.fillStyle=color(z.side??(z.type==='SSL_SWEEP'?1:-1));ctx.fillText(name+' '+(['MSS','BOS','CHOCH','CISD','SMT'].includes(z.type)?z.type:'SWEEP'),px+3,y(level)-11);}
 const zones=[...(r.zones||[]).map(z=>({...z,end:z.invalidated??z.time+90*(z.hours?z.hours*3600000:r.cfg.baseMs*r.cfg.barsPerSignal)})),...orders];
 for(const z of zones){
  const i=idx(z.time),j=idx(z.end);if(i>i1||j<i0||z.time>=bars.at(-1).t+chartMs)continue;
  const x=xOf(Math.max(i0,i))-bw*.5,end=xOf(Math.min(i1,j))+bw*.5,a=y(z.hi),b=y(z.lo);
  if(![x,end,a,b].every(Number.isFinite))continue;
  ctx.fillStyle=z.side===1?(regime?'rgba(14,165,233,.12)':'rgba(37,99,235,.15)'):z.side===-1?(regime?'rgba(245,158,11,.12)':'rgba(234,88,12,.15)'):'rgba(128,128,128,.12)';
  ctx.fillRect(x,Math.min(a,b),Math.max(2,end-x),Math.max(1,Math.abs(a-b)));ctx.fillStyle=color(z.side);ctx.fillText(name+' '+z.kind+(z.hours?' '+z.hours+'s':''),x+3,Math.min(a,b)+2+(regime?11:0));
  if(z.signal!=null){ctx.setLineDash([3,3]);for(const [level,label] of [[z.sweep,'SWEEP'],[z.mss,'MSS']]){if(!Number.isFinite(level))continue;ctx.strokeStyle=color(z.side);ctx.beginPath();ctx.moveTo(x,y(level));ctx.lineTo(Math.min(end,x+42),y(level));ctx.stroke();ctx.fillText(label,x+3,y(level)-11);}ctx.setLineDash([]);}

 }
 for(const p of [...r.ledger,...(r.open?[r.open]:[])]){
  if(!valid(p.entryTime))continue;const i=idx(p.entryTime);if(i<i0||i>i1)continue;
  const x=xOf(i),yy=y(p.entry),candle=bars[i],high=y(candle.h),low=y(candle.l);if(![x,yy,high,low].every(Number.isFinite))continue;
  const pad=regime?18:5,sz=5,up=p.side===1;ctx.fillStyle=color(p.side);
  // Direction: LONG below candle pointing up; SHORT above pointing down.
  const cy=up?Math.min(mainH-10,low+pad):Math.max(10,high-pad);
  if(up)tri([x,cy],[x-sz,cy+9],[x+sz,cy+9]);else tri([x,cy],[x-sz,cy-9],[x+sz,cy-9]);
  // Exact fill level: triangle points left toward the entry candle; not the signal/limit price.
  const px=Math.min(pw-9,x+Math.max(3,bw*.38)+(regime?10:0));if(yy>=0&&yy<=mainH)tri([px,yy],[px+8,yy-4],[px+8,yy+4]);
  ctx.fillText(name+(up?' L':' S')+' '+Number(p.entry).toLocaleString('tr-TR',{maximumFractionDigits:8}),px+10,yy-6+(regime?12:0));
  const end=Math.min(i1,p.exit!=null?idx(p.exit):i+24);
  for(const [v,c]of [[p.entry,color(p.side)],[p.initialStop??p.stop,'#e45454'],[p.target,'#21bb7a']]){if(!Number.isFinite(v))continue;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(x,y(v));ctx.lineTo(xOf(Math.max(i,end)),y(v));ctx.stroke();}
 }
 ctx.restore();
}
const plain=createPanel(),regime=createPanel(true);
window.__pcPaintIctBot=(ctx,e)=>{plain.paint(ctx,e);regime.paint(ctx,e);};
const boot=()=>{plain.boot();regime.boot();};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

/* Shared expandable four-column bot settings view; requires an explicit engine
 * adapter. Does not create/simulate orders or alter an existing session itself. */
(function(root){'use strict';
const P=root.PusulaBotSettingsPolicy;if(!P||!root.document)return;
const E=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
const fmt=x=>Number.isFinite(x)?x.toLocaleString('tr-TR',{maximumFractionDigits:3}):'—';
const time=x=>Number.isFinite(x)&&x>0?new Date(x).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
const makeOpt=(a,first='Seçiniz')=>[['',first],...a.map(v=>Array.isArray(v)?v:[v,v])];
const tfLabels={'all':'Tümü','15m':'15 dk','30m':'30 dk','1h':'1 saat','2h':'2 saat','4h':'4 saat','6h':'6 saat','12h':'12 saat','1d':'1 gün'};
const stopLabels={entry:'Giriş Fiyatı','entry+1':'Giriş +%1',tp1:'TP1',tp2:'TP2',ltf:'LTF Kırılım',htf:'HTF Kırılım'};
const targetOpts=makeOpt(P.TARGETS.map(k=>[k,k.startsWith('r:')?k.slice(2)+'R':k.startsWith('pct:')?'%'+k.slice(4):({reverse:'Ters İşlem',ltf:'LTF Kırılım',htf:'HTF Kırılım'})[k]]));
const labels={scope:'Liste/Parite',frame:'Zaman',strategy:'Strateji',aiScore:'AI Puanı',leverage:'Kaldıraç',allocation:'Bakiye Payı',amount:'Miktar',size:'Büyüklük',maxOpen:'A.A.A İşl.Say.',maxFrame:'B.Z.D.A.İ.Say.',maxPair:'P.A.T İşl.Say.',target:'Hedef RR/%',cash:'Kasa Bakiye',available:'Kull. Bakiye',tradeRisk:'İşlem Riski',walletRisk:'Kasa Riski',stopPct:'Stop %',tp1Stop:'TP1 S.Stop',tp2Stop:'TP2 S.Stop',tp3Stop:'TP3 S.Stop',from:'Başlangıç T.',to:'Bitiş Tarihi',excel:'Test İndir',test:'Test/Durdur'};
const help={aiScore:'Bot güven puanı ve piyasa yön puanının %50/%50 birleşimi. Seçiniz: filtre yok.',size:'Teminat miktarı × kaldıraç; USD-M nominal büyüklük.',maxOpen:'Aynı anda açılabilecek işlem sayısı',maxFrame:'Bir zaman diliminde açılabilecek işlem sayısı',maxPair:'Paritede açılabilecek toplam işlem sayısı',target:'RR: ilk risk mesafesinin katı. %: giriş fiyatına göre değişim.',tradeRisk:'Seçilen sabit stopa göre tek işlemin öngörülen riski (%).',walletRisk:'Açılabilecek işlemlerin stop riskinin toplam kasa bakiyesine oranı. Komisyon ve boşluk riski ayrıca gerçekleşebilir.',tp1Stop:'TP1 sonrası stop',tp2Stop:'TP2 sonrası stop',tp3Stop:'TP3 sonrası stop'};
const fieldRows=[['scope','frame','strategy','aiScore'],['leverage','allocation','amount','size'],['maxOpen','maxFrame','maxPair','target'],['cash','available','tradeRisk','walletRisk'],['stopPct','tp1Stop','tp2Stop','tp3Stop']];
const choice={frame:P.FRAMES.map(k=>[k,tfLabels[k]]),aiScore:makeOpt(P.SCORE),leverage:makeOpt(P.LEVERAGE.map(x=>[x,x+'x'])),allocation:makeOpt([['fixed','Sabit'],['percent','Yüzde']]),maxOpen:makeOpt(P.MAX_OPEN),maxFrame:makeOpt(P.MAX_FRAME),maxPair:makeOpt(P.MAX_PAIR),target:targetOpts,stopPct:makeOpt(P.STOP.map(x=>[x,'%'+x])),...Object.fromEntries(P.TP_STOPS.map((x,i)=>['tp'+(i+1)+'Stop',makeOpt(x.map(k=>[k,stopLabels[k]]))]))};
const computed=new Set(['size','tradeRisk','walletRisk']);
const inputFields=new Set(['amount','cash','available','from','to']);
const css=`
.pc-unified-settings{display:block;width:100%;min-width:0;max-width:100%;box-sizing:border-box;padding:6px 0;color:var(--txt,var(--text,#283a32));font:inherit;overflow:visible}
.pc-unified-settings *{box-sizing:border-box;min-width:0}
.pc-unified-grid,.pc-unified-actions,.pc-unified-history-summary{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;align-items:start;width:100%;max-width:100%;min-width:0}
.pc-unified-grid{margin:7px 0}.pc-unified-field{position:relative;display:flex!important;flex-direction:column;gap:3px;align-items:stretch;max-width:100%;min-width:0;overflow:visible;margin:0!important}
.pc-unified-label{display:flex;align-items:end;font-size:clamp(8.5px,1.35vw,12px);font-weight:650;line-height:1.05;height:22px;white-space:nowrap;letter-spacing:-.025em;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.pc-unified-field select,.pc-unified-field input,.pc-unified-output,.pc-unified-field button{display:block!important;max-width:100%!important;width:100%!important;min-width:0!important;height:31px!important;min-height:31px!important;padding:2px 4px!important;margin:0!important;box-sizing:border-box;font:600 clamp(9px,1.4vw,12px)/1 var(--font,system-ui)!important;border:1px solid var(--line,#b7c4bc)!important;border-radius:7px!important;color:inherit;white-space:nowrap;background:var(--input-bg,var(--panel,#f3f6f4));text-overflow:ellipsis}
.pc-unified-field select{padding-right:13px!important;appearance:none;background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(135deg,currentColor 50%,transparent 50%);background-position:calc(100% - 8px) 50%,calc(100% - 4px) 50%;background-size:4px 4px;background-repeat:no-repeat}
.pc-unified-field input[type=date]{font-size:clamp(8px,1.2vw,11px)!important;padding:1px!important}
.pc-unified-field input[type=date]::-webkit-date-and-time-value{min-width:0;text-align:start}
.pc-unified-field input[type=number]::-webkit-inner-spin-button,.pc-unified-field input[type=number]::-webkit-outer-spin-button{appearance:none;margin:0}
.pc-unified-field input[type=number]{appearance:textfield}
.pc-unified-output{display:flex!important;align-items:center;justify-content:center;font-variant-numeric:tabular-nums;background:color-mix(in srgb,var(--panel,#f3f6f4) 65%,var(--line,#b7c4bc))}
.pc-unified-status{width:100%;max-width:100%;height:38px;display:flex;align-items:center;overflow:hidden;border:1px solid var(--line,#b7c4bc);border-radius:7px;padding:4px 7px;margin-bottom:5px}
.pc-unified-status span{font-size:11px;line-height:14px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
.pc-unified-test{border:1px solid var(--line,#b7c4bc);border-radius:8px;padding:4px;margin:7px 0}.pc-unified-test .pc-unified-grid{margin:0}
.pc-unified-actions button{height:32px;min-width:0;max-width:100%;font-size:clamp(8px,1.4vw,11px);padding:2px;border-radius:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pc-unified-actions .pc-start,.pc-unified-actions .pc-stop{grid-column:span 2;font-size:12px;font-weight:700}
.pc-unified-actions .pc-start{color:#fff;background:var(--pc-ui-accent,#24664e)}.pc-unified-actions .pc-stop{color:var(--pc-ui-down-text,#b03e3b)}
.pc-unified-extra{margin-top:5px;overflow-wrap:anywhere;font-size:11px;line-height:1.4}.pc-unified-extra[hidden]{display:none!important}
.pc-unified-history-row{border-block-end:1px solid var(--line,#b7c4bc);padding:4px 0}.pc-unified-history-row summary{cursor:pointer;list-style:none}
.pc-unified-history-summary span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px}.pc-unified-history-detail{margin:4px 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px;font-size:10px;overflow-wrap:anywhere}
.pc-unified-history-detail p{margin:0}.pc-unified-tip{position:absolute;bottom:100%;left:0;z-index:12;background:var(--panel,#f3f6f4);border:1px solid var(--line,#b7c4bc);padding:3px 5px;border-radius:4px;box-shadow:0 2px 5px #0002;white-space:nowrap;max-width:min(240px,75vw);display:none;font-size:10px;line-height:1.2;overflow:hidden;text-overflow:ellipsis}
.pc-unified-field:nth-child(3) .pc-unified-tip,.pc-unified-field:nth-child(4) .pc-unified-tip{right:0;left:auto}.pc-unified-field:hover .pc-unified-tip,.pc-unified-field:focus-within .pc-unified-tip{display:block}
.pc-unified-extra ul{list-style:none;padding:0;margin:4px 0}.pc-unified-extra li::before{content:"★ ";color:var(--pc-ui-accent,#24765b)}
.pc-unified-field [disabled],.pc-unified-settings button[disabled]{opacity:.65;cursor:not-allowed}
`;
function installStyle(){if(document.getElementById('pcUnifiedSettingsStyles'))return;const s=E('style');s.id='pcUnifiedSettingsStyles';s.textContent=css;document.head.append(s);}
function normalizeJournalRow(r){return {bot:r.botTag??r.bot??'',symbol:r.sym??r.symbol??'',frame:r.tf??r.frame??'',side:r.side??'',entryTime:r.entryAt??r.entryTime??null,exitTime:r.bootstrapExitAt??r.t??r.exitAt??null,entry:r.entry??null,exit:r.exit??r.exitPrice??null,qty:r.initialQty??r.qty??null,nominal:r.value??null,pnl:r.pnl??r.net??null,fees:r.fees??null,funding:r.bootstrapFunding??r.funding??null,stop:r.stop??r.stopPrice??null,tp:(r.fills??r.realizedFills)?.filter(x=>/^TP/i.test(x.kind||'')).map(x=>x.kind+' '+fmt(x.price)).join(' · ')||r.tpDetails||null,reason:r.reasonDetail??r.reason??'',status:r.status??''};}
const historyHeaders=['Bot','Parite','Zaman','Yön','Giriş (TSİ)','Çıkış (TSİ)','Giriş fiyatı','Çıkış fiyatı','Miktar','Nominal USDT','Net K/Z','Komisyon','Fonlama','Stop','TP gerçekleşmeleri','Neden','Durum'];
function historyTable(rows){return rows.map(normalizeJournalRow).map(r=>[r.bot,r.symbol,r.frame,r.side,time(r.entryTime),time(r.exitTime),r.entry,r.exit,r.qty,r.nominal,r.pnl,r.fees,r.funding,r.stop,r.tp,r.reason,r.status]);}
function mount(host,adapter){
 if(!host||!adapter?.key||typeof adapter.current!=='function')throw Error('Bot adaptörü eksik.');
 installStyle();const root=E('section','pc-unified-settings');root.dataset.unifiedBot=adapter.key;
 const controls=new Map(),out=E('div','pc-unified-status'),status=E('span');out.setAttribute('role','status');out.append(status);root.append(out);
 const buttons={},extra=E('div','pc-unified-extra');extra.hidden=true;let section='',busy=false,lastError='',testDates={from:'',to:''},refreshing=false;
 const field=(key,grid)=>{
  const l=E('label','pc-unified-field'),label=E('span','pc-unified-label',labels[key]);l.append(label);let el;
  if(help[key]){l.title=help[key];const tip=E('span','pc-unified-tip',help[key]);tip.setAttribute('aria-hidden','true');l.append(tip);}
  if(computed.has(key))el=E('output','pc-unified-output','—');
  else if(key==='excel'||key==='test'){el=E('button','sc-ai-perf-btn',key==='excel'?'Excel':'Test');el.type='button';buttons[key]=el;}
  else if(inputFields.has(key)){el=E('input');el.type=key==='from'||key==='to'?'date':'number';if(el.type==='number'){el.min=key==='available'||key==='cash'?'0':'0.01';el.step='any';el.inputMode='decimal';}else el.title='Seçiniz veya takvimden tarih';}
  else{el=E('select');}
  el.setAttribute('aria-label',labels[key]);el.dataset.field=key;controls.set(key,el);l.append(el);grid.append(l);
  if(!computed.has(key)&&key!=='excel'&&key!=='test'){el.addEventListener('change',async()=>{
   if(refreshing)return;
   try{lastError='';if(key==='from'||key==='to'){testDates[key]=el.value;adapter.setDate?.(key,el.value);}else await adapter.set?.(key,el.value);refresh();}catch(e){lastError=e.message;refresh();}
  });if(el.type==='number')el.addEventListener('input',()=>{if(refreshing)return;try{const raw=Object.fromEntries([...controls].filter(([k])=>!computed.has(k)&&!['from','to','excel','test'].includes(k)).map(([k,v])=>[k,v.value]));estimate(raw);}catch{}});}
 };
 for(const row of fieldRows){const grid=E('div','pc-unified-grid');row.forEach(k=>field(k,grid));root.append(grid);}
 const testBox=E('div','pc-unified-test'),testGrid=E('div','pc-unified-grid');['from','to','excel','test'].forEach(k=>field(k,testGrid));testBox.append(testGrid);root.append(testBox);
 const action=E('div','pc-unified-actions');for(const [k,t,c] of [['start','BOTU BAŞLAT','pc-start'],['stop','BOTU DURDUR','pc-stop'],['rules','KURALLAR',''],['info','BİLGİ',''],['history','GEÇMİŞ İŞL.',''],['alarm','ALARM','']]){const b=E('button','sc-ai-perf-btn '+c,t);b.type='button';action.append(b);buttons[k]=b;}
 root.append(action,extra);host.prepend(root);
 const state=()=>adapter.current()||{};
 const options=(el,opts,value)=>{const list=opts||[];const sig=JSON.stringify(list);if(el.dataset.options!==sig){el.replaceChildren(...list.map(([v,t])=>new Option(t,String(v))));el.dataset.options=sig;}if(list.some(([v])=>String(v)===String(value??'')))el.value=String(value??'');else el.selectedIndex=-1;};
 function estimate(raw){const e=P.estimate(raw,adapter.riskContext?.()||{});controls.get('size').textContent=e.size===null?'—':fmt(e.size)+' $';controls.get('tradeRisk').textContent=e.tradeRiskPct===null?'—':'%'+fmt(e.tradeRiskPct);controls.get('walletRisk').textContent=e.walletRiskPct===null?'—':'%'+fmt(e.walletRiskPct);}
 function refresh(){
  refreshing=true;
  try{const s=state(),v=s.values||{},cap=s.capabilities||{};for(const [k,el]of controls){if(computed.has(k)||k==='excel'||k==='test')continue;
    if(k==='from'||k==='to'){if(document.activeElement!==el)el.value=testDates[k];el.disabled=!s.canBacktest||s.testRunning;continue;}
    const supported=cap[k]===true;el.disabled=!supported||!!s.locked;el.title=!supported?'Bu alan bu motorun gerçek yürütme yoluna henüz bağlı değil.':help[k]||'';
    if(el.tagName==='SELECT'){const opts=k==='scope'?makeOpt(s.scopes||[],'Parite Seç'):k==='strategy'?[['all','Tümü'],...(s.strategies||[]).filter(([v])=>v!=='all')]:choice[k];if(document.activeElement!==el||el.disabled)options(el,opts,v[k]);}
    else if(document.activeElement!==el||el.disabled)el.value=v[k]??'';
   }
   const amt=controls.get('amount');amt.max=v.allocation==='percent'?'100':'';amt.min=v.allocation==='percent'?'1':'0.01';amt.placeholder=v.allocation==='percent'?'%':'USDT';
   try{estimate(v);}catch(e){computed.forEach(k=>controls.get(k).textContent='—');if(!lastError)lastError=e.message;}
   const message=lastError||s.description||'Bot durumu bekleniyor.';status.textContent=message;out.title=message;
   buttons.start.disabled=busy||!s.canStart;buttons.stop.disabled=busy||!s.canStop;buttons.alarm.disabled=!s.canAlarm;buttons.excel.disabled=!s.canDownloadTest;buttons.test.disabled=busy||(!s.testRunning&&!s.canBacktest);buttons.test.textContent=s.testRunning?'Durdur':'Test';
   for(const key of ['rules','info','history'])buttons[key].setAttribute('aria-expanded',String(section===key));
  }finally{refreshing=false;}
 }
 async function invoke(fn){if(busy||typeof fn!=='function')return;busy=true;lastError='';refresh();try{await fn();}catch(e){lastError=e.message;}finally{busy=false;refresh();}}
 buttons.start.onclick=()=>invoke(()=>{const s=state();if(!s.locked&&(!s.values?.scope||!s.values?.frame||!s.values?.strategy))throw Error('Liste/parite, zaman ve strateji seçiniz.');return adapter.start();});
 buttons.stop.onclick=()=>invoke(()=>adapter.stop());
 buttons.test.onclick=()=>invoke(()=>{if(state().testRunning)return adapter.stopTest();if(!testDates.from||!testDates.to)throw Error('Başlangıç ve bitiş tarihini seçiniz.');if(testDates.from>testDates.to)throw Error('Başlangıç tarihi bitişten sonra olamaz.');return adapter.backtest({...testDates});});
 buttons.excel.onclick=()=>invoke(()=>adapter.downloadTest());
 buttons.alarm.onclick=()=>{section='';extra.hidden=true;refresh();invoke(()=>adapter.alarm());};
 function showSection(k){section=section===k?'':k;extra.replaceChildren();extra.hidden=!section;if(!section){refresh();return;}
  if(section==='rules'){const ul=E('ul');for(const r of adapter.rules?.()||[])ul.append(E('li','',r));extra.append(ul);if(!ul.children.length)extra.append(E('p','','Kurallar yüklenemedi.'));}
  if(section==='info'){for(const t of adapter.info?.()||[])extra.append(E('p','',t));}
  if(section==='history'){const rows=adapter.history?.()||[],header=E('div','pc-unified-history-summary');for(const s of ['Bot','Parite','Zaman','Net K/Z'])header.append(E('span','',s));extra.append(header);for(const raw of rows){const r=normalizeJournalRow(raw),d=E('details','pc-unified-history-row'),sum=E('summary','pc-unified-history-summary');for(const s of [r.bot,r.symbol,r.frame,r.pnl===null?'—':fmt(r.pnl)+' $']){const v=E('span','',s);v.title=s;sum.append(v);}const body=E('div','pc-unified-history-detail');for(const [name,value]of [['Yön',r.side],['Durum',r.status],['Giriş saati',time(r.entryTime)],['Çıkış saati',time(r.exitTime)],['Giriş fiyatı',fmt(r.entry)],['Çıkış fiyatı',fmt(r.exit)],['Miktar',fmt(r.qty)],['Stop',fmt(r.stop)],['TP',r.tp||'—'],['Komisyon',fmt(r.fees)],['Fonlama',fmt(r.funding)],['Neden',r.reason||'—']])body.append(E('p','',name+': '+value));d.append(sum,body);extra.append(d);}
   if(!rows.length)extra.append(E('p','','Henüz kayıt yok.'));const b=E('button','sc-ai-perf-btn','Excel İndir');b.type='button';b.disabled=!rows.length||!adapter.exportHistory;b.onclick=()=>adapter.exportHistory(historyHeaders,historyTable(rows));extra.append(b);
  }
  refresh();
 }
 for(const k of ['rules','info','history'])buttons[k].onclick=()=>showSection(k);
 refresh();return {root,refresh,close(){root.remove();},controls};
}
root.PusulaBotSettingsView=Object.freeze({mount,normalizeJournalRow,historyTable,historyHeaders});
})(globalThis);

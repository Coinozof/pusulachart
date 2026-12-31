/* Shared expandable four-column bot settings view; requires an explicit engine
 * adapter. Does not create/simulate orders or alter an existing session itself. */
(function(root){'use strict';
const P=root.PusulaBotSettingsPolicy;if(!P||!root.document)return;
const displayLabel=text=>root.PusulaBotJournalDisplay?.rbbLabel?.(text)??text;
const E=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
// Exchange results are discoverable on every picker. These informational rows
// must never be converted to a same-named pair on the executing venue.
function exchangeMark(id){
 const mark=E('span','pc-bot-source-icon');
 mark.setAttribute('aria-hidden','true');
 mark.innerHTML=root.pcVenueIcon?.(id)||'';
 mark.querySelector('title')?.remove();
 return mark;
}
function relatedMarkets(menu,query,{active,known,reason}){
 const search=root.PCVenueSearch;
 if(!search||search.normalize(query).length<3)return;
 const section=E('div','pc-bot-market-info');
 menu.append(section);
 const current=()=>section.parentNode===menu&&active();
 let limit=50;
 const draw=(markets,pending,failed)=>{
   if(!current())return;
   const rows=markets.filter(m=>!known(m));
   section.replaceChildren();
   if(rows.length)section.append(E('div','pc-bot-market-note',reason));
   for(const market of rows.slice(0,limit)){
     const row=E('div','pc-bot-exchange-row');
     row.dataset.botMarket=market.s;
     row.setAttribute('aria-disabled','true');
     row.setAttribute('role','option');
     row.title=reason;
     row.append(E('b','mono',search.label(market)),E('span','',search.name(search.venue(market))+' '+(search.kind(market)==='futures'?'Vadeli':'Spot')),exchangeMark(search.venue(market)));
     section.append(row);
   }
   if(rows.length>limit){
     const more=E('button','sc-ai-perf-btn','Diğer eşleşmeler ('+(rows.length-limit)+')');
     more.type='button';
     more.onclick=()=>{limit+=50;draw(markets,pending,failed);};
     section.append(more);
   }
   if(pending||failed.length)section.append(E('div','pc-bot-market-note',pending?'Borsalar aranıyor…':'Bazı borsalara ulaşılamadı.'));
 };
 setTimeout(()=>{
   if(current())search.search(query,{onProgress:draw}).catch(()=>{
     if(current())section.textContent='Diğer borsalar yüklenemedi.';
   });
 },180);
}
const fmt=x=>Number.isFinite(x)?x.toLocaleString('tr-TR',{maximumFractionDigits:3}):'—';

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
.pc-unified-settings{display:block;width:100%;min-width:0;max-width:100%;box-sizing:border-box;padding:2px 0;color:var(--txt,var(--text,#283a32));font:inherit;overflow:visible}
.pc-unified-settings *{box-sizing:border-box;min-width:0}
@media(max-width:430px){#revBotCard .pc-unified-field :is(select,input,button){overflow:hidden!important;max-inline-size:100%!important;min-inline-size:0!important;}#revBotCard .pc-unified-field input[type=date]::-webkit-datetime-edit{min-width:0;padding:0;}#revBotCard .pc-unified-tip{max-width:min(145px,45vw);}}
.pc-unified-grid,.pc-unified-actions,.pc-unified-history-summary{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;align-items:start;width:100%;max-width:100%;min-width:0}
 .pc-unified-grid{margin:3px 0}.pc-unified-field{position:relative;display:flex!important;flex-direction:column;gap:2px;align-items:stretch;max-width:100%;min-width:0;overflow:visible;margin:0!important}
.pc-unified-label{display:flex;align-items:end;font-size:clamp(8.5px,1.35vw,12px);font-weight:650;line-height:1.05;height:18px;white-space:nowrap;letter-spacing:-.025em;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.pc-unified-field select,.pc-unified-field input,.pc-unified-output,.pc-unified-field button{display:block!important;max-width:100%!important;width:100%!important;min-width:0!important;height:31px!important;min-height:31px!important;padding:2px 4px!important;margin:0!important;box-sizing:border-box;font:600 clamp(9px,1.4vw,12px)/1 var(--font,system-ui)!important;border:1px solid var(--line,#b7c4bc)!important;border-radius:7px!important;color:inherit;white-space:nowrap;background:var(--input-bg,var(--panel,#f3f6f4));text-overflow:ellipsis}
.pc-unified-field select{padding-right:13px!important;appearance:none;background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(135deg,currentColor 50%,transparent 50%);background-position:calc(100% - 8px) 50%,calc(100% - 4px) 50%;background-size:4px 4px;background-repeat:no-repeat}
.pc-unified-field input[type=date]{font-size:clamp(8px,1.2vw,11px)!important;padding:1px!important}
.pc-unified-field input[type=date]::-webkit-date-and-time-value{min-width:0;text-align:start}
.pc-unified-field input[type=number]::-webkit-inner-spin-button,.pc-unified-field input[type=number]::-webkit-outer-spin-button{appearance:none;margin:0}
.pc-unified-field input[type=number]{appearance:textfield}
.pc-unified-output{display:flex!important;align-items:center;justify-content:center;font-variant-numeric:tabular-nums;background:color-mix(in srgb,var(--panel,#f3f6f4) 65%,var(--line,#b7c4bc))}
.pc-unified-status{width:100%;max-width:100%;height:38px;display:flex;align-items:center;overflow:hidden;border:1px solid var(--line,#b7c4bc);border-radius:7px;padding:3px 6px;margin-bottom:3px}
 .pc-unified-sync-note{display:block;font-size:10px;color:var(--muted,#607369);margin:0 0 2px;line-height:1.2}.pc-unified-sync-note[hidden]{display:none!important}
.pc-unified-status span{font-size:11px;line-height:14px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
.pc-unified-test{border:1px solid var(--line,#b7c4bc);border-radius:8px;padding:2px;margin:3px 0}.pc-unified-test .pc-unified-grid{margin:0}
.pc-unified-actions button{height:32px;min-width:0;max-width:100%;font-size:clamp(8px,1.4vw,11px);padding:2px;border-radius:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pc-unified-actions .pc-primary-actions{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr) minmax(0,3fr);gap:4px}.pc-primary-actions button{font-weight:700;font-size:clamp(9px,1.4vw,11px)}
 .pc-primary-actions .pc-save,html #scanProWrap #scBotRows .pc-unified-settings .pc-primary-actions .pc-save{color:#F0FDFA!important;background:#115E59!important;border-color:#0B3D3B!important} .pc-primary-actions .pc-start,html #scanProWrap #scBotRows .pc-unified-settings .pc-primary-actions .pc-start{color:#0B3D3B!important;background:#5EEAD4!important;border-color:#14B8A6!important} .pc-primary-actions .pc-stop,html #scanProWrap #scBotRows .pc-unified-settings .pc-primary-actions .pc-stop{color:#7F1D1D!important;background:#FCA5A5!important;border-color:#F87171!important}
.pc-resume-old{grid-column:1/-1}.pc-resume-old[hidden]{display:none!important}.pc-unified-extra{margin-top:5px;overflow-wrap:anywhere;font-size:11px;line-height:1.4}.pc-unified-extra[hidden]{display:none!important}
.pc-unified-history-row{border-block-end:1px solid var(--line,#b7c4bc);padding:4px 0}.pc-unified-history-row summary{cursor:pointer;list-style:none}
.pc-unified-net-pnl[data-pnl-tone=profit]{color:#16A34A!important;font-weight:700}.pc-unified-net-pnl[data-pnl-tone=loss]{color:#F87171!important;font-weight:700}
.pc-unified-history-summary{grid-template-columns:minmax(0,1.12fr) minmax(0,1.35fr) minmax(0,.93fr) repeat(2,minmax(0,.98fr)) minmax(0,1.11fr);gap:4px 2px;align-items:center;padding:4px 5px;box-sizing:border-box}
#scanProWrap .radar-bot .pc-unified-history-row[open]>summary:not(:focus-visible){box-shadow:inset 0 0 0 1px var(--line,#b7c4bc)!important;color:inherit}
.pc-unified-history-summary>span,.pc-unified-history-summary>.j-sym-link{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:9px;min-width:0}
.pc-unified-history-summary>.pc-history-stamp{line-height:1.2;font-variant-numeric:tabular-nums;overflow:visible;text-overflow:clip;white-space:nowrap}
.pc-unified-history-summary>:is(.pc-history-symbol,.pc-history-bot){text-overflow:clip;white-space:normal;overflow-wrap:anywhere}
.pc-unified-history-summary>span:nth-child(6){text-align:right;font-variant-numeric:tabular-nums}
.pc-history-parts{grid-column:1/-1;display:flex;flex-wrap:wrap;justify-content:space-between;gap:1px 4px;font-size:9px;font-variant-numeric:tabular-nums}
.pc-history-parts>span{max-width:100%;overflow-wrap:anywhere}
.pc-unified-history-summary>span.pc-unified-net-pnl{white-space:normal;overflow-wrap:anywhere}
.pc-unified-history-detail .pc-history-value{display:inline-block;max-width:100%;font-variant-numeric:tabular-nums}
.pc-unified-history-detail .pc-history-fill{grid-column:1/-1;padding-block:5px;border-top:1px solid var(--line,#b7c4bc)}
html #scanProWrap #scBotRows .pc-unified-only .pc-unified-extra .pc-unified-history-summary>.j-sym-link{font-size:9px!important;min-width:0!important;padding:0!important;letter-spacing:normal!important}
.pc-unified-history-detail{margin:4px 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px;font-size:10px;overflow-wrap:anywhere}
.pc-unified-history-detail p{margin:0}.pc-unified-tip{position:absolute;bottom:100%;left:0;z-index:12;background:var(--panel,#f3f6f4);border:1px solid var(--line,#b7c4bc);padding:3px 5px;border-radius:4px;box-shadow:0 2px 5px #0002;white-space:nowrap;max-width:min(240px,75vw);display:none;font-size:10px;line-height:1.2;overflow:hidden;text-overflow:ellipsis}
.pc-unified-field:nth-child(3) .pc-unified-tip,.pc-unified-field:nth-child(4) .pc-unified-tip{right:0;left:auto}.pc-unified-field:hover .pc-unified-tip,.pc-unified-field:focus-within .pc-unified-tip{display:block}
.pc-unified-extra .pc-research-alarm{display:grid;gap:5px;padding:5px 2px}.pc-unified-extra .pc-research-alarm label{display:flex;align-items:center;gap:6px;min-height:24px;white-space:normal}.pc-unified-extra .pc-research-alarm label input[type=checkbox]{width:16px;height:16px;flex:0 0 16px;accent-color:#089c5b}.pc-unified-extra .pc-research-alarm p{margin:2px 0}
.pc-unified-extra ul{list-style:none;padding:0;margin:4px 0}.pc-unified-extra li::before{content:"★ ";color:var(--pc-ui-accent,#24765b)}
html #scanProWrap #scBotRows .pc-unified-only .radar-bot-titleline .research-bot-settings,html #scanProWrap #scBotRows .pc-unified-only .pc-card-summary-tool{width:30px!important;height:30px!important;min-height:30px!important;min-width:30px!important;max-width:30px!important;padding:4px!important;display:inline-grid!important;place-items:center;flex:0 0 30px!important;border-radius:8px!important}
html #scanProWrap #scBotRows .pc-unified-only .radar-bot-titleline .research-bot-settings span{display:none!important}
html #scanProWrap #scBotRows .pc-unified-only .pc-card-summary-tool svg,html #scanProWrap #scBotRows .pc-unified-only .research-bot-settings svg{width:16px!important;height:16px!important;pointer-events:none}
html #scanProWrap #scBotRows .pc-unified-only .pc-card-summary-tool[aria-pressed=true]{color:var(--pc-ui-accent,#24664e)!important;border-color:var(--pc-ui-accent,#24664e)!important}
/* Independent bot colors from the premium palette, not the global chart theme. */
html #scanProWrap #scBotRows .pc-unified-only[data-bot-palette]>.radar-bot-head{background:var(--bot-card-head)!important;color:var(--bot-card-head-ink)!important;border-radius:inherit}
html #scanProWrap #scBotRows .pc-unified-only[data-bot-palette] .radar-bot-name,html #scanProWrap #scBotRows .pc-unified-only[data-bot-palette] .pc-bot-summary{color:var(--bot-card-head-ink)!important}
html #scanProWrap #scBotRows .pc-unified-only[data-bot-palette] .pc-bot-summary b:not([data-tone]),html #scanProWrap #scBotRows .pc-unified-only[data-bot-palette] .pc-bot-summary b[data-tone=neutral]{color:var(--bot-card-head-ink)!important}
html #scanProWrap #scBotRows .pc-unified-only[data-bot-palette] .pc-bot-summary :is(.pc-summary-long b,[data-tone=up]){color:#07553c!important}
html #scanProWrap #scBotRows .pc-unified-only[data-bot-palette] .pc-bot-summary :is(.pc-summary-short b,[data-tone=down]){color:#8b1830!important}
html #scanProWrap #scBotRows .pc-unified-settings .pc-unified-grid[data-bot-tone],html #scanProWrap #scBotRows .pc-unified-settings .pc-unified-test[data-bot-tone]{background:var(--bot-row-color)!important;color:var(--bot-row-ink)!important;border-radius:7px;padding:2px 4px;margin:2px 0;box-sizing:border-box}
html #scanProWrap #scBotRows .pc-unified-settings .pc-unified-grid[data-bot-tone] .pc-unified-label,html #scanProWrap #scBotRows .pc-unified-settings .pc-unified-test[data-bot-tone] .pc-unified-label{color:var(--bot-row-ink)!important}
html #scanProWrap #scBotRows .pc-unified-settings .pc-unified-grid[data-bot-tone] :is(input,select,output),html #scanProWrap #scBotRows .pc-unified-settings .pc-unified-test[data-bot-tone] :is(input,button){background-color:color-mix(in srgb,#ffffff 90%,var(--bot-row-color))!important;color:#20262c!important;border-color:color-mix(in srgb,var(--bot-row-color) 45%,#ffffff)!important}
html #scanProWrap #scBotRows .pc-unified-settings .pc-unified-grid[data-bot-tone] .pc-unified-tip{background:#fff!important;color:#20262c!important}
html #scanProWrap #scBotRows .pc-unified-settings .pc-unified-test[data-bot-tone]{background:#E5E7EB!important;color:#111827!important}html #scanProWrap #scBotRows .pc-unified-settings .pc-unified-test[data-bot-tone] .pc-unified-label{color:#111827!important}html #scanProWrap #scBotRows .pc-unified-settings .pc-unified-test[data-bot-tone] button[data-field=excel]{background:#115E59!important;color:#F0FDFA!important;border-color:#0B3D3B!important}
.pc-unified-status[data-save-warning=true]{min-height:38px;height:auto;background:#FEE2E2!important;border-color:#DC2626!important}.pc-unified-status[data-save-warning=true] span{font-size:14px!important;font-weight:800!important;color:#DC2626!important;line-height:1.2;display:block;white-space:normal;overflow:visible}.pc-primary-actions button[data-await-save=true]{opacity:.65;cursor:pointer}

.pc-bot-market{display:block;text-align:center;font-size:11px;font-weight:650;line-height:1.35;padding:3px 4px;color:var(--mx-ink,var(--fg))}
.pc-bot-market[hidden]{display:none!important}
.pc-bot-market-note{padding:6px 4px;font-size:11px;white-space:normal;line-height:1.3}
.pc-bot-exchange-row{display:flex;align-items:center;font-size:11px;line-height:1.3;gap:5px;padding:6px 4px;opacity:.74;cursor:not-allowed;border-bottom:1px solid var(--line);overflow-wrap:anywhere;white-space:normal}
.pc-bot-exchange-row b{min-width:0;flex:1}
.pc-bot-source-icon{margin-left:auto;display:inline-flex;flex:none;align-items:center}
.pc-bot-pair-picker[data-kraken] .pc-bot-pair-results{color:var(--mx-ink,var(--fg));padding-top:4px}
.pc-bot-pair-picker[data-kraken] .symbol-result{display:flex;justify-content:space-between;align-items:center;gap:5px;min-height:38px;padding:5px 8px;box-sizing:border-box;border:0;border-bottom:1px solid var(--line);background:transparent;color:inherit;font-size:12px}
.pc-bot-pair-picker[data-kraken] .symbol-result:is(:focus-visible,:hover){background:var(--sel);outline-offset:-2px}
.pc-bot-pair-picker{margin:4px 0;border:1px solid var(--line,#b7c4bc);border-radius:9px;background:var(--panel,#f3f6f4);padding:6px;box-sizing:border-box}
.pc-bot-pair-picker[hidden],.pc-bot-pair-results.hidden{display:none!important}
.pc-bot-pair-head{display:flex;gap:6px;align-items:center}.pc-bot-pair-head input{min-width:0;flex:1;height:34px;padding:6px 10px;border:1px solid var(--line);border-radius:8px;background:var(--input-bg,var(--panel));color:inherit}.pc-bot-pair-head button{flex:0 0 auto;height:34px;padding:4px 10px}
.pc-bot-pair-results{max-height:220px;overflow:auto;overscroll-behavior:contain}.pc-bot-pair-results .symbol-result{width:100%;min-height:32px;text-align:left}.pc-bot-pair-results .symbol-result[disabled]{opacity:.5;cursor:not-allowed}
html #scanProWrap #scBotRows .pc-unified-only :is(.radar-bot-titleline button,.pc-unified-actions button,.pc-unified-test button,.pc-unified-extra button,.pc-bot-pair-head button){display:inline-flex!important;align-items:center!important;justify-content:center!important;text-align:center!important;line-height:1.15!important;letter-spacing:-.015em;white-space:nowrap;border-radius:9px!important;box-shadow:inset 0 1px 1px #ffffffad,inset 0 -1px 2px #142b3026,0 2px 4px #142b3026!important;background-image:linear-gradient(155deg,#ffffff30,transparent 44%,#142b300b)!important;transition:transform .12s ease,box-shadow .12s ease}
html #scanProWrap #scBotRows .pc-unified-only :is(.radar-bot-titleline button,.pc-unified-actions button,.pc-unified-test button,.pc-unified-extra button):active:not(:disabled){transform:scale(.96)}
html #scanProWrap #scBotRows .pc-unified-only :is(.pc-unified-field select,.pc-unified-field input,.pc-unified-output){text-align:center!important;box-shadow:inset 0 1px 1px #ffffffa6,0 1px 3px #142b301b}
html #scanProWrap #scBotRows .pc-unified-only button[hidden]{display:none!important}
.pc-unified-field [disabled],.pc-unified-settings button[disabled]{opacity:.65;cursor:default}
html #scanProWrap #scBotRows .pc-unified-retired,html #scanProWrap #scBotRows .pc-unified-native-advanced{display:none!important;visibility:hidden!important;margin:0!important;padding:0!important;border:0!important;height:0!important;min-height:0!important;max-height:0!important;overflow:hidden!important}
html #scanProWrap #scBotRows .pc-unified-only :is(.pc-unified-native-advanced,.pc-unified-retired){display:none!important}
`;
function installStyle(){if(document.getElementById('pcUnifiedSettingsStyles'))return;const s=E('style');s.id='pcUnifiedSettingsStyles';s.textContent=css;document.head.append(s);}
const historyClock=new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const time=x=>Number.isFinite(x)&&x>0?historyClock.format(x):'—';
function historyStamp(x){
 const v=E('span','pc-history-stamp','—');
 if(!Number.isFinite(x)||x<=0)return v;
 const p=Object.fromEntries(historyClock.formatToParts(x).map(part=>[part.type,part.value]));
 v.replaceChildren(p.day+'-'+p.month,E('br'),p.hour+':'+p.minute);
 v.title=time(x)+' TSİ';
 return v;
}
function historyLabel(tag,cls,text,limit,label=text){
 const full=String(text),chars=Array.from(label);
 const el=E(tag,cls,chars.length>limit?chars.slice(0,limit).join('')+'..':label);
 el.title=full;
 return el;
}
function normalizeJournalRow(r){return {bot:displayLabel(r.botTag??r.bot??''),symbol:r.sym??r.symbol??'',frame:r.tf??r.frame??'',side:r.side??'',entryTime:r.entryAt??r.entryTime??null,exitTime:r.status==='open'?null:r.bootstrapExitAt??r.t??r.exitAt??null,entry:r.entry??null,exit:r.exit??r.exitPrice??null,qty:r.initialQty??r.qty??null,nominal:r.value??null,cashAtEntry:Number.isFinite(r.cashAtEntry)?r.cashAtEntry:null,cashAfter:Number.isFinite(r.cashAfter)?r.cashAfter:null,pnl:r.status==='open'&&r.historyUnrealized===null?null:r.pnl??r.net??null,fees:r.fees??null,funding:r.bootstrapFunding??r.funding??null,stop:r.stop??r.stopPrice??null,tp:[...(r.fills??r.realizedFills??[]).filter(x=>/^TP/i.test(x.kind||'')).map(x=>({at:x.at??x.t,text:x.kind+' '+fmt(x.price)})),...(r.addFills??[]).map(x=>({at:x.at,text:(r.side==='LONG'?'L-EKLE':'S-EKLE')+' '+fmt(x.amount)+' $ @ '+fmt(x.price)}))].sort((a,b)=>a.at-b.at).map(x=>x.text).join(' · ')||r.tpDetails||null,reason:displayLabel(r.reasonDetail??r.reason??''),status:r.status??''};}
const historyHeaders=['Bot','Parite','Zaman','Yön','Giriş (TSİ)','Çıkış (TSİ)','Giriş fiyatı','Çıkış fiyatı','Miktar','Giriş Nominal USDT','Net K/Z','Komisyon','Fonlama','Stop','TP gerçekleşmeleri','Neden','Durum','Girişte Kasa USDT','Kapanış Sonrası Kasa USDT'];
function historyTable(rows){return rows.map(normalizeJournalRow).map(r=>[r.bot,r.symbol,r.frame,r.side,time(r.entryTime),time(r.exitTime),r.entry,r.exit,r.qty,r.nominal,r.pnl,r.fees,r.funding,r.stop,r.tp,r.reason,r.status,r.cashAtEntry,r.cashAfter]);}
// Real fills, never chart signals. TP net is a subtotal of realized P/L,
// already included in the source's Net K/Z. Re-entries can reset "partial".
const rbbColumns=['Kaynak','Gerçekleşen net K/Z','Açık K/Z','TP net (gerçekleşene dahil)','Kalan miktar','TP ayrıntıları (TSİ)'];
const precise=x=>Number.isFinite(x)?x.toLocaleString('tr-TR',{maximumFractionDigits:12}):'—';
const moneyFormat=new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
function money(x,signed=true){
 if(!Number.isFinite(x))return '—';
 const value=x!==0&&Math.abs(x)<.005?precise(x):moneyFormat.format(x);
 return (signed&&x>0?'+':'')+value+' $';
}
function rbbHistory(raw){
 const cloud=raw.cloudPaper&&raw.market==='KRAKEN_SPOT_PAPER',open=raw.status==='open';
 const source=cloud?'Kraken Spot':raw.botTag==='RBB · Eski Binance'?'Eski Binance':raw.market||'';
 const fills=(raw.fills??raw.realizedFills??[]).filter(f=>/^TP[0-9]*$/i.test(f.kind));
 const tp=fills.length&&fills.every(f=>Number.isFinite(f.net))?fills.reduce((v,f)=>v+f.net,0):null;
 const share=fills.length===1&&raw.initialQty>0&&fills[0].qty>0?' %'+fmt(100*fills[0].qty/raw.initialQty):'';
 const remaining=open&&cloud?raw.historyUnrealized:null;
 const realized=raw.net??(!open?raw.pnl:Number.isFinite(remaining)&&Number.isFinite(raw.pnl)?raw.pnl-remaining:null);
 const qty=open?raw.qty:null;
 const events=fills.map(f=>[time(f.at??f.t),f.kind,'Fiyat '+precise(f.price),'Miktar '+precise(f.qty),'Komisyon '+precise(f.fee),'Net '+precise(f.net)].join(' · '));
 const parts=[];
 if(source)parts.push(source);
 if(fills.length)parts.push('TP'+share+' net '+money(tp));
 else if(open&&cloud)parts.push('TP kaydı yok');
 if(open&&cloud)parts.push('Açık '+money(remaining));
 const detail=[['Kaynak',source||'—'],['Gerçekleşen net K/Z',money(realized)]];
 if(open)detail.push(['Kalan miktar',precise(qty)],['Açık K/Z',money(remaining)]);
 if(fills.length)detail.push(['TP net (gerçekleşene dahil)',money(tp)]);
 return {parts,detail,events,columns:[source,realized,remaining,tp,qty,events.join(' | ')]};
}
function appendHistoryRow(d,adapter,raw,r){
 const sum=E('summary','pc-unified-history-summary');
 // RBB's source suffix is metadata, and is shown separately below the row.
 const rbb=adapter.key==='rev',label=rbb&&/^RBB · (Bulut|Eski Binance)$/.test(r.bot)?'RBB':r.bot;
 sum.append(historyLabel('span','pc-history-bot',r.bot,5,label));
 if(adapter.key==='alfa'&&window.PusulaAlfaPaperChart?.forward(raw)){
  const b=historyLabel('button','j-sym-link',r.symbol,6);b.type='button';
  b.setAttribute('aria-label',r.symbol+' · Sanal işlemi grafikte aç');
  b.onclick=ev=>{ev.preventDefault();ev.stopPropagation();void window.__pcOpenAlfaPaperChart(raw);};
  sum.append(b);
 }else sum.append(historyLabel('span','pc-history-symbol',r.symbol,6));
 const tf=E('span','',r.frame);tf.title=r.frame;
 sum.append(tf,historyStamp(r.entryTime),historyStamp(r.exitTime));
 const pnl=E('span','pc-unified-net-pnl',rbb?money(r.pnl,false):r.pnl===null?'—':fmt(r.pnl)+' $');
 pnl.title=pnl.textContent;
 const net=r.pnl===null||r.pnl===''?NaN:Number(r.pnl);
 pnl.dataset.pnlTone=Number.isFinite(net)?net>0?'profit':net<0?'loss':'neutral':'neutral';
 sum.append(pnl);
 const body=E('div','pc-unified-history-detail');
 const info=rbb?rbbHistory(raw):null;
 if(info?.parts.length){
  const parts=E('small','pc-history-parts');
  for(const item of info.parts)parts.append(E('span','',item));
  sum.append(parts);
 }
 for(const [name,value]of [['Bot',r.bot],['Parite',r.symbol],['Yön',r.side],['Durum',r.status==='open'?'Açık':r.status==='closed'?'Kapalı':r.status],
  ['Giriş saati',time(r.entryTime)],['Çıkış saati',time(r.exitTime)],['Giriş fiyatı',fmt(r.entry)],['Çıkış fiyatı',fmt(r.exit)],
  ['Miktar',precise(r.qty)],['Giriş nominali',fmt(r.nominal)],['Girişte kasa',fmt(r.cashAtEntry)],['Kapanış sonrası kasa',fmt(r.cashAfter)],
  ['Stop',fmt(r.stop)],['TP',r.tp||'—'],['Komisyon',fmt(r.fees)],['Fonlama',fmt(r.funding)],['Neden',r.reason||'—'],...(info?.detail||[])]){
  const field=E('p','',name+': ');
  field.append(E('span','pc-history-value',value));
  body.append(field);
 }
 for(const event of info?.events||[])body.append(E('p','pc-history-fill',event));
 d.append(sum,body);
}
// Preserve native internal state and handlers, not retired user-facing controls.
// The only visible branches are the original summary and the common card.
function compactLayout(view){
 const card=view.closest('.radar-bot');if(!card)return;
 card.classList.add('pc-unified-only');
 const retire=n=>{if(!n||n===view||n.contains(view)||n.classList.contains('pc-unified-retired'))return;n.classList.add('pc-unified-retired');n.setAttribute('aria-hidden','true');};
 for(let path=view;path&&path!==card;path=path.parentElement){const parent=path.parentElement;if(!parent)break;for(const n of parent.children)if(n!==path&&!n.matches('.radar-bot-head'))retire(n);}
 const head=card.querySelector(':scope > .radar-bot-head');if(head){for(const n of head.children)if(!n.matches('.radar-bot-titleline,.pc-bot-summary,#revDeviceStatus,[data-alfa-cloud-status],[data-avwap-cloud-status]'))retire(n);const line=head.querySelector('.radar-bot-titleline');if(line)for(const n of line.children)if(!n.matches('.radar-bot-emblem,.radar-bot-name,.pc-summary-state,.research-bot-settings,.pc-card-summary-tool'))retire(n);}
}
const svgIcon=paths=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>';
const gearIcon=svgIcon('<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/><circle cx="12" cy="12" r="8"/>');
const eyeIcon=svgIcon('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>');
const eyeOffIcon=svgIcon('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/><path d="m3 3 18 18"/>');
const trashIcon=svgIcon('<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>');
function summaryTools(view,adapter){
 const card=view.closest('.radar-bot'),line=card?.querySelector('.radar-bot-titleline'),gear=line?.querySelector('.research-bot-settings');if(!line||!gear)return ()=>{};
 gear.innerHTML=gearIcon;gear.title='Ayarlar';gear.setAttribute('aria-label',gear.getAttribute('aria-label')||'Ayarlar');
 const make=(label,icon)=>{const b=E('button','sc-ai-perf-btn pc-card-summary-tool');b.type='button';b.title=label;b.setAttribute('aria-label',label);b.innerHTML=icon;return b;};
 const eye=make('Grafikte göster',eyeOffIcon),trash=make('Botu sil / oturumu kaldır',trashIcon);eye.dataset.summaryAction='eye';trash.dataset.summaryAction='delete';gear.after(eye,trash);const premiumRefresh=window.PusulaPremiumBotSummary?.mount(card,adapter,gear,eye,trash)||(()=>{});
 const key=adapter.key,orb=()=>document.getElementById(key==='ict'?'ictOrb':'chartBotOrb-'+key),show=()=>key==='ict'?document.getElementById('ictShowChart'):card.querySelector('.bot-chart-show[data-chart-bot="'+key+'"]');
 const archive=()=>document.getElementById(key==='alfa'?'alfaPa2New':key==='ict'?'ictNewSession':key+'New');
 const native=()=>card.querySelector('.radar-bot-clear');
 const sync=()=>{const o=orb(),on=!!o&&!o.hidden&&o.dataset.visible==='true';eye.setAttribute('aria-pressed',String(on));eye.title=on?'Grafikte gizle':'Grafikte göster';eye.setAttribute('aria-label',eye.title);if(eye.dataset.on!==String(on)){eye.dataset.on=String(on);eye.innerHTML=on?eyeIcon:eyeOffIcon;}eye.disabled=!show();const n=native()||archive();const ac=adapter.canArchiveCloud?.();trash.disabled=ac==null?(!n||n.disabled):!ac;if(window.PusulaPremiumBotSummary?.refreshAll)window.PusulaPremiumBotSummary.refreshAll();else premiumRefresh();};
 eye.onclick=()=>{const o=orb(),on=!!o&&!o.hidden&&o.dataset.visible==='true';if(on){(key==='ict'?document.getElementById('ictEye'):o.querySelector('.ict-drawer button:nth-child(3)'))?.click();}else show()?.click();sync();};
 trash.onclick=async()=>{const ac=adapter.canArchiveCloud?.();if(ac!=null){if(!ac||!window.confirm('Durdurulan Alfa Bulut oturumu arşivlenecek. Geçmiş silinmeyecek. Devam?'))return;try{await adapter.archiveCloud();}catch(e){window.alert(e.message);}sync();return;}const n=native();if(n&&!n.disabled){n.click();sync();return;}const a=archive();if(!a||a.disabled)return;if(!window.confirm('Durdurulan sanal bot oturumu arşivlenecek, işlem geçmişi silinmeyecek. Devam edilsin mi?'))return;a.click();sync();};
 let scheduled=false;const watch=new MutationObserver(()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;sync();});});const attach=()=>{const o=orb(),n=native()||archive();if(o)watch.observe(o,{attributes:true,attributeFilter:['hidden','data-visible']});if(n)watch.observe(n,{attributes:true,attributeFilter:['disabled']});sync();};attach();setTimeout(attach,1500);setTimeout(attach,4000);return sync;
}
const paletteFor={avwap:'midnight-blue',czf:'rosewood',alfa:'sage-sand',ict:'mocha-earth',senior:'lavender-mist',hybrid:'slate-gray',sniper:'deep-teal',star:'amber-gold',bakome:'emerald-picker',darula:'onyx-black',apex:'crimson-red',fractal:'cyan-picker',rev:'teal-mint-luxury'};
function cardPaletteColor(key){const p=window.PusulaBotPalettes?.find(x=>x.id===paletteFor[key]);return p?.colors?.length===6?p.colors[4]:null;}
function ink(hex){const c=hex.replace('#','').match(/.{2}/g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));const l=.2126*c[0]+.7152*c[1]+.0722*c[2];return l>.179?'#14191d':'#ffffff';}
function paintPalette(view,key){const card=view.closest('.radar-bot'),p=window.PusulaBotPalettes?.find(x=>x.id===paletteFor[key]);if(!card||!p||p.colors.length!==6)return;card.dataset.botPalette=p.id;const tones=[...p.colors].reverse();card.style.setProperty('--bot-card-head',tones[1]);card.style.setProperty('--bot-card-head-ink',ink(tones[1]));const rows=[...view.querySelectorAll(':scope > .pc-unified-grid'),view.querySelector(':scope > .pc-unified-test')];rows.forEach((r,i)=>{if(!r)return;const hex=tones[i];r.dataset.botTone=hex;r.style.setProperty('--bot-row-color',hex);r.style.setProperty('--bot-row-ink',ink(hex));});}
function sourceCopy(view){const card=view.closest('.radar-bot');if(!card)return [];return [...new Set([...card.querySelectorAll('p.sc-ai-perf-sub,details>p,.legacy-bot-explanation p,.legacy-bot-explanation small')].filter(n=>!view.contains(n)&&!n.id&&!n.matches('[role]')&&!n.closest('[data-pc-rule-tools]')).map(n=>n.textContent.trim()).filter(Boolean))];}
function mobileRadar(){
 return document.documentElement.hasAttribute('data-mobile-ring')&&matchMedia('(max-width:767px)').matches;
}
// Align in the scanner only: scrollIntoView can also pan the chart viewport.
function alignRadarCard(card){
 if(!mobileRadar())return;
 requestAnimationFrame(()=>{
  const scroller=card.closest('#scanProWrap');
  if(!scroller?.getClientRects().length||!card.querySelector('[data-unified-bot]')?.getClientRects().length)return;
  scroller.scrollTop+=card.getBoundingClientRect().top-scroller.getBoundingClientRect().top-5;
 });
}
function mount(host,adapter){
 if(!host||!adapter?.key||typeof adapter.current!=='function')throw Error('Bot adaptörü eksik.');
 installStyle();const root=E('section','pc-unified-settings');root.dataset.unifiedBot=adapter.key;
 const controls=new Map(),out=E('div','pc-unified-status'),status=E('span');out.setAttribute('role','status');out.append(status);root.append(out);const syncNote=E('small','pc-unified-sync-note');syncNote.hidden=true;syncNote.setAttribute('role','status');root.append(syncNote);
 const marketNote=E('small','pc-bot-market');marketNote.hidden=true;root.append(marketNote);
 const buttons={},extra=E('div','pc-unified-extra');let pairOpen=false,pairSearch=null,experiment=null,experimentDraft=null,experimentController=null,experimentResult=null,experimentMessage='';const pairPanel=E('div','pc-bot-pair-picker');pairPanel.hidden=true;const pairHeader=E('div','pc-bot-pair-head'),pairInput=E('input'),pairCancel=E('button','','İptal'),pairList=E('div','pc-bot-pair-results hidden');pairInput.type='search';pairInput.placeholder='En az 3 harf yazın';pairInput.setAttribute('aria-label','Parite ara');pairInput.dataset.botPairSearch=adapter.key;pairCancel.type='button';pairList.id='pc-bot-pair-results-'+adapter.key;pairHeader.append(pairInput,pairCancel);pairPanel.append(pairHeader,pairList);extra.hidden=true;let section='',busy=false,lastError='',testDates={from:'',to:''},refreshing=false;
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
   if(key==='scope'&&el.value==='__pair_search'&&state().krakenPairs){openKraken();return;}
   if(key==='scope'&&(el.value==='__pair_search'||el.value==='__binance_test')){openPair();return;}
   if(key==='scope'&&pairOpen)closePair(false);
   if(experiment){if(key==='scope'){experiment=null;experimentDraft=null;experimentResult=null;experimentMessage='';}else{if(key==='from'||key==='to')testDates[key]=el.value;else{experimentDraft={...experimentDraft,[key]:el.value};if(key==='allocation'&&!el.value)experimentDraft.amount=null;}experimentResult=null;experimentMessage='';refresh();return;}}
   try{lastError='';if(key==='from'||key==='to'){testDates[key]=el.value;adapter.setDate?.(key,el.value);}else await adapter.set?.(key,el.value);refresh();}catch(e){lastError=e.message;refresh();}
  });if(el.type==='number')el.addEventListener('input',()=>{if(refreshing)return;try{const raw=Object.fromEntries([...controls].filter(([k])=>!computed.has(k)&&!['from','to','excel','test'].includes(k)).map(([k,v])=>[k,v.value]));estimate(raw);}catch{}});}
 };
 for(const row of fieldRows){const grid=E('div','pc-unified-grid');row.forEach(k=>field(k,grid));root.append(grid);if(row===fieldRows[0])root.append(pairPanel);}
 const testBox=E('div','pc-unified-test'),testGrid=E('div','pc-unified-grid');['from','to','excel','test'].forEach(k=>field(k,testGrid));testBox.append(testGrid);root.append(testBox);
 const action=E('div','pc-unified-actions'),primary=E('div','pc-primary-actions');action.append(primary);for(const [k,t,c] of [['save','KAYDET','pc-save'],['start','BOTU BAŞLAT','pc-start'],['stop','BOTU DURDUR','pc-stop'],['rules','KURALLAR',''],['info','BİLGİ',''],['history','GEÇMİŞ İŞL.',''],['alarm','ALARM','']]){const b=E('button','sc-ai-perf-btn '+c,t);b.type='button';(['save','start','stop'].includes(k)?primary:action).append(b);buttons[k]=b;}const resume=E('button','sc-ai-perf-btn pc-resume-old','Önceki ayarları getir');resume.type='button';resume.hidden=true;action.append(resume);
 root.append(action,extra);host.prepend(root);const refreshSummary=summaryTools(root,adapter);paintPalette(root,adapter.key);compactLayout(root);const outer=root.closest('.radar-bot');if(outer){
  outer.querySelector('.research-bot-settings')?.addEventListener('click',()=>alignRadarCard(outer));
  // The compact layout only inspects direct children along the card path,
  // header and title row. Price/ledger text changes deeper in the card
  // do not affect which controls must be hidden.
  let scheduled=false;
  const observer=new MutationObserver(records=>{
    if(scheduled||!records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1)))return;
    scheduled=true;requestAnimationFrame(()=>{scheduled=false;compactLayout(root);});
  });
  for(let node=root.parentElement;node;node=node.parentElement){observer.observe(node,{childList:true});if(node===outer)break;}
  const head=outer.querySelector(':scope > .radar-bot-head'),line=head?.querySelector('.radar-bot-titleline');
  if(head)observer.observe(head,{childList:true});if(line)observer.observe(line,{childList:true});
 }
 const state=()=>adapter.current()||{};
 // Chart and Radar share one forward-alert editor. Keep experiment and desktop routes intact.
 const researchAlarm=['hybrid','sniper','star','bakome','darula','apex','senior','fractal'].includes(adapter.key);
 const inlineAlarm=()=>typeof adapter.renderAlarm==='function'||(!experiment&&researchAlarm&&mobileRadar()&&typeof window.__pcRenderResearchAlarm==='function');
 const experimentSupported=()=>adapter.key==='rev'&&/^rev(?:25|50|75)$/.test(experimentDraft?.strategy||'');
 const expNote=()=>experimentSupported()?'Deneysel OHLC · gerçek mum kapanışı, sanal LONG/SHORT · fonlama, komisyon, kayma ve kur dönüşümü yok. Canlı ayarlar değişmez.':'Bu bot/strateji alt zaman dilimi veya başka piyasa verisi gerektiriyor. Yalnız tarihsel mumla güvenilir test henüz desteklenmiyor.';
 const expSummary=r=>r.market+' · '+r.bars+' mum · '+new Date(r.first).toISOString().slice(0,10)+' – '+new Date(r.last).toISOString().slice(0,10)+' · '+r.closed+' kapanan · Kasa '+fmt(r.cash)+' · Açık K/Z '+fmt(r.unrealized)+' · Toplam '+fmt(r.equity)+' · Net '+fmt(r.net)+' · Maks. düşüş %'+fmt(r.drawdown*100)+' · maliyetsiz, varsayımsal'+(r.volumeFree?' · Hacim verisi yok: hacim teyidi devre dışı (deneysel fiyat modu).':' · Kaynak hacmi kullanıldı.');
 async function runExperiment(){
  if(experimentController){experimentController.abort();return;}
  if(state().locked)throw Error('Önce etkin bot oturumunu güvenle durdurun.');
  if(!experimentSupported())throw Error(expNote());
  if(!testDates.from||!testDates.to||testDates.from>testDates.to)throw Error('Geçerli tarih aralığını seçiniz.');
  const mod=await import('./experimental-ohlc.mjs?v=20261230-rbb');
  const raw=experimentDraft,policy={...P.normalize({...raw,frame:'1d'}),scope:null};
  const ctrl=new AbortController();experimentController=ctrl;experimentResult=null;
  try{experimentResult=await mod.run({key:adapter.key,market:experiment,frame:raw.frame,from:testDates.from,to:testDates.to,policy,read:window.__pcReadExperimentalBars,signal:ctrl.signal,progress:msg=>{experimentMessage=msg;refresh();}});experimentMessage=expSummary(experimentResult);}
  catch(e){experimentMessage=ctrl.signal.aborted?'Deneysel test durduruldu.':e.message;}
  finally{experimentController=null;refresh();}
 }
 function downloadExperiment(){
  if(!experimentResult)throw Error('Deneysel test sonucu yok.');
  const blob=window.__pcBuildXlsxBlob('Deneysel OHLC',historyHeaders,historyTable(experimentResult.rows));
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Deneysel-'+adapter.key+'-'+experimentResult.market+'.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 let krakenRequest=null,pairTest=false;
 function closePair(redraw=true){
   pairOpen=false;krakenRequest=null;pairSearch?.clear();pairInput.value='';pairPanel.hidden=true;
   pairList.replaceChildren();pairList.classList.add('hidden');pairPanel.removeAttribute('data-kraken');
   pairInput.placeholder='En az 3 harf yazın';
   if(redraw){controls.get('scope').blur();refresh();}
 }
 async function openKraken(){
   const s=state(),K=s.krakenPairs;
   if(s.locked||!K)return;
   closePair(false);
   const request=krakenRequest={};
   pairOpen=true;pairPanel.hidden=false;lastError='';pairPanel.dataset.kraken='1';
   pairInput.placeholder='Parite ara · BTC, ETH…';
   pairList.classList.remove('hidden');
   const current=()=>krakenRequest===request&&!state().locked&&!!state().krakenPairs;
   let list=[],message='Kraken Spot pariteleri yükleniyor…';
   request.render=()=>{
     if(!current())return;
     const query=pairInput.value.toUpperCase().replace(/[\s/]/g,'').replace(/^XBT/,'BTC');
     const results=list.filter(sym=>K.supports(adapter.key,sym)&&sym.includes(query));
     pairList.replaceChildren(...results.map(sym=>{
       const b=E('button','symbol-result');b.type='button';b.dataset.krakenSymbol=sym;
       b.append(E('b','mono',K.label(sym)),E('span','','Kraken Spot'),exchangeMark('kraken'));
       b.onclick=async()=>{
         if(!current()||!pairList.contains(b))return;
         try{await adapter.set('scope','kraken:'+sym);experiment=null;experimentDraft=null;experimentResult=null;experimentMessage='';closePair();}
         catch(e){lastError=e.message;refresh();}
       };
       return b;
     }));
     if(!results.length)pairList.textContent=message||'Bu bot için eşleşen Kraken paritesi yok.';
     relatedMarkets(pairList,query,{
       active:current,
       known:m=>m.src==='kraken'&&results.includes(K.symbol(m)),
       reason:adapter.key==='rev'?'RBB Bulut yalnız Kraken Spot BTC/USDT ile çalışır.':'Bulut Botu yalnız doğrulanmış Kraken Spot USDT pariteleriyle çalışır.'
     });
   };
   refresh();pairInput.focus();request.render();
   try{list=await K.load();message='';}
   catch{message='Kraken listesi alınamadı. İptal edip yeniden deneyin.';}
   request.render();
 }
 pairInput.addEventListener('keydown',e=>{
   if(!krakenRequest)return;
   e.stopImmediatePropagation();
   if(e.key==='Escape'){e.preventDefault();closePair();}
   if(e.key==='ArrowDown'||e.key==='Enter'){e.preventDefault();pairList.querySelector('button')?.focus();}
 },true);
 function openPair(){
   if(state().locked)return;
   closePair(false);
   if(!window.__pcAttachBotSymbolSearch){lastError='Parite arama motoru hazır değil.';refresh();return;}
   pairTest=!!state().krakenPairs;pairOpen=true;pairPanel.hidden=false;pairInput.value='';lastError='';
   pairSearch??=window.__pcAttachBotSymbolSearch(pairInput,pairList,async m=>{
     if(!pairOpen||state().locked||pairTest!==!!state().krakenPairs)return;
     try{if(m.historical){
       experiment={s:m.s,id:m.id,src:m.src};experimentResult=null;experimentMessage='';
       const draft=state().values||{};experimentDraft={...draft,scope:'history:'+m.s,frame:'1d',cash:draft.cash??1000,available:draft.available??draft.cash??1000,leverage:draft.leverage??1,allocation:draft.allocation??'percent',amount:draft.amount??100,strategy:draft.strategy??(adapter.key==='rev'?'rev75':null)};
     }else{if(m.src!=='bnf'||!m.s.endsWith('.P'))return;experiment=null;experimentDraft=null;experimentResult=null;experimentMessage='';await adapter.set?.('scope',(pairTest?'test:':'pair:')+m.s.slice(0,-2));}closePair();}catch(e){lastError=e.message;refresh();}
   },()=>pairOpen&&!krakenRequest&&!state().locked&&!!pairPanel.getClientRects().length);
   pairSearch.clear();refresh();pairInput.focus();
 }
 pairInput.addEventListener('input',()=>krakenRequest?krakenRequest.render?.():pairSearch?.render(pairInput.value));
 pairCancel.onclick=()=>closePair();

 const options=(el,opts,value)=>{const list=opts||[];const sig=JSON.stringify(list);if(el.dataset.options!==sig){el.replaceChildren(...list.map(([v,t])=>new Option(t,String(v))));el.dataset.options=sig;}if(list.some(([v])=>String(v)===String(value??'')))el.value=String(value??'');else el.selectedIndex=-1;};
 function estimate(raw){const e=P.estimate(raw,adapter.riskContext?.()||{});controls.get('size').textContent=e.size===null?'—':fmt(e.size)+' $';controls.get('tradeRisk').textContent=e.tradeRiskPct===null?'—':'%'+fmt(e.tradeRiskPct);controls.get('walletRisk').textContent=e.walletRiskPct===null?'—':'%'+fmt(e.walletRiskPct);}
 function refresh(){
  refreshSummary();refreshing=true;
  try{const s=state(),v=experiment?experimentDraft:s.values||{},cap=s.capabilities||{};
   marketNote.hidden=!s.market;marketNote.textContent=krakenRequest?'Kraken Spot · USDT pariteleri':s.market&&pairOpen?'Binance USD-M · Geçmiş test':s.market||'';
   if(pairOpen&&(krakenRequest?!s.krakenPairs:pairTest!==!!s.krakenPairs))closePair(false);
   for(const [k,el]of controls){if(computed.has(k)||k==='excel'||k==='test')continue;
    if(k==='from'||k==='to'){if(document.activeElement!==el)el.value=testDates[k];el.disabled=experiment?!!experimentController:!s.canBacktest||s.testRunning;continue;}
    const supported=cap[k]===true;el.disabled=!supported||!!s.locked||!!experimentController;el.title=!supported?'Bu stratejide bu alan uygulanmaz.':s.locked?'Etkin veya kayıtlı oturum ayarları korunuyor. Botu durdurup düzenleyin.':help[k]||'';
    if(el.tagName==='SELECT'){const opts=k==='scope'?makeOpt([...(s.scopes||[]).filter(([id])=>!String(id).startsWith('pair:')||id===v.scope),...(experiment?[[v.scope,experiment.s+' · Tarihsel']]:[]),s.krakenPairs?['__binance_test','Binance · Geçmiş test']:['__pair_search','Parite Seç']],'Liste seçiniz'):k==='strategy'?(s.strategyAll===false?(s.strategies||[]):[['all','Tümü'],...(s.strategies||[]).filter(([v])=>v!=='all')]):k==='frame'&&experiment?[['1d','1 gün'],...(experiment.src==='yf'?[['1w','1 hafta'],['1mo','1 ay']]:[])]:choice[k];if(document.activeElement!==el||el.disabled)options(el,opts,k==='scope'&&pairOpen?(s.krakenPairs&&!krakenRequest?'__binance_test':'__pair_search'):v[k]);}
    else if(document.activeElement!==el||el.disabled)el.value=v[k]??'';
   }
   const amt=controls.get('amount');amt.max=v.allocation==='percent'?'100':'';amt.min=v.allocation==='percent'?'1':'0.01';amt.placeholder=v.allocation==='percent'?'%':'USDT';
   try{estimate(experiment?{...v,frame:'1d'}:v);}catch(e){computed.forEach(k=>controls.get(k).textContent='—');if(!lastError)lastError=e.message;}
   const syncMsg=s.syncMessage??window.__pcBotJournalSyncStatus?.()??'';syncNote.hidden=!syncMsg;syncNote.textContent=syncMsg;const message=lastError||(experiment?(experimentMessage||expNote()):s.description)||'Bot durumu bekleniyor.';const lockNote=s.locked?(s.canStop?(s.phase==='waiting'?'Bekliyor: kayıtlı çalışma isteği açık, yeni giriş yapılmıyor. · ':'Çalışıyor: ayar değiştirmek için BOTU DURDUR. · '):'Kayıtlı oturum korunuyor: yeni ayarlar için özet panelinden oturumu arşivle. · ') : '';status.textContent=out.title=displayLabel(lockNote+message);out.style.height=experiment?'auto':'';status.style.display=experiment?'block':'';status.style.webkitLineClamp=experiment?'unset':'';out.dataset.saveWarning=String(lastError==='ÖNCE AYARLARI DÜZENLEYEREK KAYDETE BASINIZ');
   if(pairOpen&&s.locked)closePair(false);buttons.save.disabled=busy||pairOpen||s.canSave===false||s.locked;buttons.save.hidden=typeof adapter.save!=='function';if(buttons.save.hidden)primary.style.gridTemplateColumns='repeat(2,minmax(0,1fr))';resume.hidden=!s.canResumeOld;resume.disabled=busy;buttons.start.disabled=busy||pairOpen||(!s.canStart&&!s.needsSave);buttons.start.setAttribute('aria-disabled',String(busy||!s.canStart));buttons.start.dataset.awaitSave=String(!!s.needsSave);buttons.stop.disabled=busy||!s.canStop;buttons.alarm.disabled=!s.canAlarm;buttons.excel.disabled=!s.canDownloadTest;buttons.test.disabled=pairOpen||(busy&&!(adapter.supportsTestCancel&&s.testRunning))||(!s.testRunning&&!s.canBacktest);buttons.test.textContent=s.testRunning?'Durdur':'Test';
   if(experiment){buttons.save.disabled=true;buttons.start.disabled=true;buttons.start.setAttribute('aria-disabled','true');buttons.alarm.disabled=!s.canAlarm||typeof adapter.renderAlarm!=='function';buttons.excel.disabled=!experimentResult||!!experimentController;buttons.test.disabled=pairOpen||(!experimentController&&(!experimentSupported()||busy||s.locked));buttons.test.textContent=experimentController?'Durdur':'Test';}
   for(const key of ['rules','info','history',...(inlineAlarm()?['alarm']:[])])buttons[key].setAttribute('aria-expanded',String(section===key));
  }finally{refreshing=false;}
 }
 async function invoke(fn){if(busy||typeof fn!=='function')return;busy=true;lastError='';refresh();try{await fn();}catch(e){lastError=e.message;}finally{busy=false;refresh();}}
 buttons.save.onclick=()=>{if(experiment)return;const fields=adapter.captureSaveFields?.()?Object.fromEntries([...controls].filter(([k,v])=>!computed.has(k)&&!['from','to','excel','test'].includes(k)&&!v.disabled).map(([k,v])=>[k,v.value])):undefined;return invoke(()=>adapter.save(fields));};resume.onclick=()=>invoke(()=>adapter.resumeOld());
 buttons.start.onclick=()=>{if(experiment)return;if(pairOpen){lastError='Önce parite seçiniz.';refresh();return;}if(state().needsSave){lastError='ÖNCE AYARLARI DÜZENLEYEREK KAYDETE BASINIZ';refresh();return;}return invoke(()=>{const s=state();if(!s.locked&&(!s.values?.scope||!s.values?.frame||!s.values?.strategy))throw Error('Liste/parite, zaman ve strateji seçiniz.');return adapter.start();});};
 buttons.stop.onclick=()=>invoke(()=>adapter.stop());
 buttons.test.onclick=()=>{if(experiment){if(experimentController){experimentController.abort();return;}return invoke(runExperiment);}if(pairOpen){lastError='Önce parite seçiniz.';refresh();return;}if(adapter.supportsTestCancel&&state().testRunning){adapter.stopTest();return;}return invoke(()=>{if(state().testRunning)return adapter.stopTest();if(!state().values?.scope)throw Error('Önce liste veya parite seçiniz.');if(!testDates.from||!testDates.to)throw Error('Başlangıç ve bitiş tarihini seçiniz.');if(testDates.from>testDates.to)throw Error('Başlangıç tarihi bitişten sonra olamaz.');return adapter.backtest({...testDates});});};
 buttons.excel.onclick=()=>invoke(()=>experiment?downloadExperiment():adapter.downloadTest());
 buttons.alarm.onclick=()=>{
  if(inlineAlarm())return showSection('alarm');
  if(experiment)return;
  section='';extra.hidden=true;refresh();
  invoke(()=>{
   // These editors live on the chart. A full-height Radar must not cover them.
   if(mobileRadar()&&['ict','alfa','czf'].includes(adapter.key)&&document.querySelector('#dock.scan-open')){
    const toggle=document.querySelector('#pcMobRadarBtn.on')||document.getElementById('dockToggle');
    toggle?.click();
   }
   return adapter.alarm();
  });
 };
 function renderHistory(){
  if(section!=='history')return;
  const rows=adapter.history?.()||[],header=E('div','pc-unified-history-summary');
  for(const label of ['Bot','Parite','Zaman','Giriş','Çıkış','Net K/Z'])header.append(E('span','',label));
  const focus=document.activeElement;
  const opened=new Set([...extra.querySelectorAll('details[open]')].map(d=>d.dataset.key));
  const previous=focus?.closest('.pc-unified-history-row')?.dataset.key;
  let restore=null;
  const fragment=document.createDocumentFragment();
  fragment.append(header);
  for(const raw of rows){
   const d=E('details','pc-unified-history-row');
   d.dataset.key=[raw.market||'',raw.id].join(':');
   if(raw.id&&opened.has(d.dataset.key))d.open=true;
   appendHistoryRow(d,adapter,raw,normalizeJournalRow(raw));
   if(raw.id&&previous===d.dataset.key)restore=d.querySelector('summary');
   fragment.append(d);
  }
  if(!rows.length)fragment.append(E('p','','Henüz kayıt yok.'));
  const b=E('button','sc-ai-perf-btn','Excel İndir');b.type='button';b.disabled=!rows.length||!adapter.exportHistory;
  b.onclick=()=>{
   const table=historyTable(rows);
   if(adapter.key!=='rev')return adapter.exportHistory(historyHeaders,table);
   adapter.exportHistory([...historyHeaders,...rbbColumns],table.map((r,i)=>[...r,...rbbHistory(rows[i]).columns]));
  };
  fragment.append(b);
  if(focus?.parentElement===extra&&focus.tagName==='BUTTON')restore=b;
  extra.replaceChildren(fragment);
  restore?.focus({preventScroll:true});
 }
 function showSection(k){section=section===k?'':k;extra.replaceChildren();extra.hidden=!section;if(!section){refresh();return;}
  if(section==='alarm'){try{if(adapter.renderAlarm)adapter.renderAlarm(extra);else window.__pcRenderResearchAlarm(adapter.key,extra);}catch(e){extra.append(E('p','',e.message));}}
  if(section==='rules'){const ul=E('ul');for(const r of [...new Set([...(adapter.rules?.()||[]),...(/^rev(?:25|50|75)$/.test(state().values?.strategy||'')?[]:(window.PusulaBotCards?.rules?.(adapter.key)||[]))])])ul.append(E('li','',r));extra.append(ul);if(!ul.children.length)extra.append(E('p','','Kurallar yüklenemedi.'));}
  if(section==='info'){for(const t of [...new Set([...(adapter.info?.()||[]),...(/^rev(?:25|50|75)$/.test(state().values?.strategy||'')?[]:sourceCopy(root))])])extra.append(E('p','',t));}
  if(section==='history')renderHistory();
  refresh();
  // Keep the section switcher and first line visible even on a half-height sheet.
  if(mobileRadar())requestAnimationFrame(()=>{
   if(section!==k||!extra.getClientRects().length)return;
   const scroller=root.closest('#scanProWrap');
   if(!scroller)return;
   const actions=buttons[k].getBoundingClientRect(),visible=scroller.getBoundingClientRect();
   if(visible.bottom-actions.bottom<Math.min(120,extra.offsetHeight+8)){
    scroller.scrollTop+=actions.top-visible.top-6;
   }
  });
 }
 for(const k of ['rules','info','history'])buttons[k].onclick=()=>showSection(k);
 refresh();return {root,refresh,renderHistory,close(){root.remove();},controls};
}
function openRadar(key){
 const v=document.querySelector('[data-unified-bot="'+key+'"]'),card=v?.closest('.radar-bot');
 const gear=card?.querySelector('.research-bot-settings');if(!gear)return false;
 const panel=document.getElementById('scanProWrap');
 if(!panel?.getClientRects().length){
  const mobile=document.getElementById('pcMobRadarBtn');
  if(mobile&&(mobileRadar()||mobile.getClientRects().length))mobile.click();
  else document.querySelector('#workspaceRail [data-dock=scan]')?.click();
 }
 if(gear.getAttribute('aria-expanded')!=='true')gear.click();
 else alignRadarCard(card);
 if(!mobileRadar())gear.scrollIntoView?.({block:'nearest'});
 return true;
}
root.PusulaBotSettingsView=Object.freeze({mount,openRadar,relatedMarkets,exchangeMark,cardPaletteColor,normalizeJournalRow,historyTable,historyHeaders});
})(globalThis);

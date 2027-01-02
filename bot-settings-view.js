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
/* WebKit counts intrinsic select text outside narrow OBV-X and GERAR grid cells.
   Constrain the native label, not the whole card or its layout. */
[data-unified-bot="obvx"] .pc-unified-field select{min-inline-size:0!important;max-inline-size:100%!important;overflow:hidden!important;text-overflow:ellipsis}
[data-unified-bot="obvx"] .pc-unified-field select:is([data-field=strategy],[data-field=target]):disabled{background-image:none!important;padding-inline:2px!important}
[data-unified-bot="range"] .pc-unified-field select[data-field=target]:disabled{min-inline-size:0!important;max-inline-size:100%!important;overflow:hidden!important;text-overflow:ellipsis;background-image:none!important;padding-inline:2px!important}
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
/* Two-row trading ledger: three merged columns, four split columns and the
   existing two-line NET K/Z. The table owns its horizontal scroll. */
.pc-unified-history-row{padding:0;margin:0;border-block-end:2px solid var(--pc-history-group-edge,var(--line,#b7c4bc))}
.pc-unified-history-row:last-of-type{border-block-end:var(--pc-history-rule)}
.pc-unified-history-row summary{cursor:pointer;list-style:none}
.pc-unified-history-row>summary.pc-unified-history-summary{border-block-end:0}
.pc-unified-history-row[open]>summary.pc-unified-history-summary{border-block-end:var(--pc-history-rule)}
.pc-history-pnl-line[data-pnl-tone=profit]{color:var(--pc-ui-up-text,#16a34a)!important;font-weight:700}.pc-history-pnl-line[data-pnl-tone=loss]{color:var(--pc-ui-down-text,#f87171)!important;font-weight:700}
.pc-history-scroll{max-width:100%;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:thin}
.pc-history-content{width:100%;--pc-history-edge:var(--pc-ui-line,var(--line,#b7c4bc));--pc-history-rule:1px solid var(--pc-history-edge);--pc-history-group-edge:color-mix(in srgb,var(--pc-ui-fg,var(--fg,#263b34)) 66%,var(--pc-history-edge))}
.pc-unified-history-summary{grid-template-columns:var(--pc-history-columns,minmax(62px,1.1fr) minmax(48px,1fr) minmax(31px,.65fr) minmax(23px,.45fr) minmax(69px,1fr) minmax(69px,1fr) minmax(69px,1fr) minmax(75px,1.1fr) minmax(94px,1.6fr));gap:0;align-items:stretch;padding:0;font-size:9px;line-height:1.2;box-sizing:border-box;border-inline-start:var(--pc-history-rule);border-block-end:var(--pc-history-rule);background:color-mix(in srgb,var(--panel2,var(--panel,#edf2f1)) 65%,var(--panel,#edf2f1))}
.pc-unified-history-summary:not(summary){background:#111e30!important;color:#fff!important;border-block-start:var(--pc-history-rule);font-weight:700}
.pc-unified-history-summary>:is(span,button){min-width:0;box-sizing:border-box;border-inline-end:var(--pc-history-rule);white-space:nowrap;font-size:inherit}
.pc-unified-history-summary:not(summary)>span{display:flex;align-items:center;padding:3px 4px;font-weight:700;color:inherit}
.pc-unified-history-summary:not(summary)>span:last-child{justify-content:flex-end}
#scanProWrap .radar-bot .pc-unified-history-row[open]>summary:not(:focus-visible){box-shadow:inset 0 0 0 1px var(--pc-history-edge)!important;color:inherit}
.pc-unified-history-summary>.pc-history-merged{display:flex;justify-content:center;align-items:center;text-align:center;padding:2px 3px;font-variant-numeric:tabular-nums}
.pc-history-split,.pc-unified-history-summary>.pc-unified-net-pnl{display:grid;grid-template-rows:repeat(2,minmax(0,1fr));align-items:stretch;align-self:stretch;font-variant-numeric:tabular-nums}
.pc-history-split>*,.pc-unified-history-summary>.pc-unified-net-pnl>*{display:flex;align-items:center;min-width:0;min-height:18px;box-sizing:border-box;padding:2px 4px;white-space:nowrap;line-height:1.2;font-size:inherit}
.pc-history-split> :nth-child(2),.pc-unified-history-summary>.pc-unified-net-pnl> :nth-child(2){border-block-start:var(--pc-history-rule)}
.pc-history-bot{font-weight:650}.pc-history-venue{font-size:.94em;color:inherit}
.pc-history-stamp,.pc-history-tp-stamp,.pc-history-price,.pc-history-tp-amount{justify-content:center}
.pc-unified-history-summary>.pc-unified-net-pnl{text-align:right;overflow:visible}
.pc-history-pnl-line{display:flex;align-items:baseline;justify-content:space-between;gap:2px;white-space:nowrap;overflow-wrap:normal;line-height:1.2;font-size:inherit}
.pc-unified-history-summary>.pc-unified-net-pnl>.pc-history-last-pnl{font-weight:500;font-size:.94em}
.pc-history-pnl-label,.pc-history-pnl-amount{flex:0 0 auto;white-space:nowrap}.pc-history-pnl-amount{text-align:right}
.pc-history-tp-amount[data-pnl-tone=profit]{color:var(--pc-ui-up-text,#16a34a);font-weight:700}.pc-history-tp-amount[data-pnl-tone=loss]{color:var(--pc-ui-down-text,#f87171);font-weight:700}
@media(max-width:360px){
 html[data-mobile-ring] #scanProWrap #scBotRows .pc-unified-settings .pc-unified-extra:not([hidden]):has(>.pc-history-scroll){padding-inline:3px!important}
}
.pc-unified-history-detail .pc-history-value{display:inline-block;max-width:100%;font-variant-numeric:tabular-nums}
.pc-unified-history-detail .pc-history-fill{grid-column:1/-1;padding-block:5px;border-top:1px solid var(--line,#b7c4bc)}
/* A parite remains an actual chart button, while looking like a merged
   spreadsheet cell rather than an oversized pill within the ledger. */
@layer liquid-controls {
 html #scanProWrap #scBotRows .pc-unified-only .pc-unified-extra .pc-unified-history-summary>.j-sym-link{font-size:inherit!important;min-width:0!important;min-height:0!important;height:auto!important;padding:2px 3px!important;letter-spacing:normal!important;white-space:nowrap!important;overflow-wrap:normal;line-height:1.2!important;background:transparent!important;background-image:none!important;box-shadow:none!important;border:0!important;border-inline-end:var(--pc-history-rule)!important;border-radius:0!important;color:inherit!important;text-decoration:underline}
}
@media(min-width:768px){
 /* Expand only the desktop Radar while its complete history grid is open. */
 #rightPanel:has(#sideWorkspace .radar-bot-body :not([hidden]) > [data-unified-bot] .pc-unified-extra:not([hidden]) > .pc-history-scroll){min-width:min(540px,48vw)!important}
 html #scanProWrap #scBotRows .pc-unified-only .pc-unified-extra .pc-unified-history-summary>.pc-unified-net-pnl{font-size:8.5px!important;letter-spacing:-.02em!important}
 .pc-unified-history-summary:not(summary)>span:last-child{font-size:8.5px;letter-spacing:-.025em}
}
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
function historyBriefTime(x){
 if(!Number.isFinite(x)||x<=0)return '—';
 const p=Object.fromEntries(historyClock.formatToParts(x).map(part=>[part.type,part.value]));
 return p.day+'.'+p.month+'-'+p.hour+':'+p.minute;
}
function historyStamp(x){
 const v=E('span','pc-history-stamp',historyBriefTime(x));
 if(Number.isFinite(x)&&x>0)v.title=time(x)+' TSİ';
 return v;
}
function historyLabel(tag,cls,text,label=text){
 const el=E(tag,cls,String(label||'—'));el.title=String(text||'—');return el;
}
function historySplit(cls,upper,lower){
 const v=E('span','pc-history-split '+cls);v.append(upper,lower);return v;
}
// Round only the displayed history prices. The ledger and XLSX
// retain the original prices. Classify by the unrounded value.
const historyPriceFormats=[0,1,2,3,4].map(digits=>new Intl.NumberFormat('tr-TR',{
 minimumFractionDigits:digits,maximumFractionDigits:digits,useGrouping:true
}));
function historyPriceText(x){
 if(!Number.isFinite(x)||x<=0)return '—';
 if(x<0.00005)return '<0,0001';
 const digits=x<1?4:x<10?3:x<100?2:x<1000?1:0;
 return historyPriceFormats[digits].format(x);
}
function historyPrice(x,raw){
 const price=historyPriceText(x);
 if(price==='—')return E('span','pc-history-price',price);
 const quote=String(raw.quote||'USDT').toUpperCase();
 const v=E('span','pc-history-price',price+' '+(['USD','USDT','USDC'].includes(quote)?'$':quote));
 v.title=price+' '+quote;return v;
}
function historyFrame(raw,r){
 const f=String(raw.frame??r.frame??'');
 if(/^\d+s$/i.test(f))return f.slice(0,-1)+'h';
 if(/^\d+d$/.test(f)&&f!=='1d'&&(!raw.frame||/^(?:15|30)d$/.test(f)))return f.slice(0,-1)+'m';
 if(/^\d+G$/.test(f))return f.slice(0,-1)+'d';
 if(/^\d+H$/.test(f))return f.slice(0,-1)+'w';
 return f||'—';
}
function historyDirection(side){return side===1||/^(?:LONG|L)$/i.test(String(side))?'L':side===-1||/^(?:SHORT|S)$/i.test(String(side))?'S':'—';}
// TP/add text is also used in XLSX. Only the visible detail opts into
// compact prices; order sizes and export text keep their own precision.
function historyTPText(r,price=fmt,side=r.side){
 return [...(r.fills??r.realizedFills??[]).filter(x=>/^TP/i.test(x.kind||'')).map(x=>({at:x.at??x.t,text:x.kind+' '+price(x.price)})),
  ...(r.addFills??[]).map(x=>({at:x.at,text:(side==='LONG'||side==='AL'?'L-EKLE':'S-EKLE')+' '+fmt(x.amount)+' $ @ '+price(x.price)}))].sort((a,b)=>a.at-b.at).map(x=>x.text).join(' · ')||r.tpDetails||null;
}
// Build display cells separately from the original row used for fill and P/L math.
function historyDisplay(r,adapterKey){
 const api=globalThis.PusulaBotJournalDisplay;
 const rbb=adapterKey==='rev'||adapterKey==='obvx'||adapterKey==='range'||r.botTag==='OBV-X'||r.botTag==='GERAR-CZF'||api?.isRbb(r.botTag??r.bot);
 return {side:rbb?api.rbbSide(r.side):r.side,show:rbb?api.rbbText:text=>text};
}
function normalizeJournalRow(r,adapterKey){
 const {side,show}=historyDisplay(r,adapterKey);
 return {bot:displayLabel(r.botTag??r.bot??''),symbol:r.sym??r.symbol??'',frame:r.tf??r.frame??'',side:side??'',entryTime:r.entryAt??r.entryTime??null,exitTime:r.status==='open'?null:r.bootstrapExitAt??r.t??r.exitAt??null,entry:r.entry??null,exit:r.exit??r.exitPrice??null,qty:r.initialQty??r.qty??null,nominal:r.value??null,cashAtEntry:Number.isFinite(r.cashAtEntry)?r.cashAtEntry:null,cashAfter:root.PusulaBotJournalDisplay.closeCash(r),pnl:r.status==='open'&&r.historyUnrealized===null?null:r.pnl??r.net??null,fees:r.fees??null,funding:r.bootstrapFunding??r.funding??null,stop:r.stop??r.stopPrice??null,tp:show(historyTPText(r,fmt,side)),reason:show(displayLabel(r.reasonDetail??r.reason??'')),status:r.status??''};}
const historyHeaders=['Bot','Parite','Zaman','Yön','Giriş (TSİ)','Çıkış (TSİ)','Giriş fiyatı','Çıkış fiyatı','Miktar','Giriş Nominal USDT','Net K/Z','Komisyon','Fonlama','Stop','TP gerçekleşmeleri','Neden','Durum','Girişte Kasa USDT','Kapanış Sonrası Bakiye'];
function historyTable(rows,adapterKey){return rows.map(r=>normalizeJournalRow(r,adapterKey)).map(r=>[r.bot,r.symbol,r.frame,r.side,time(r.entryTime),time(r.exitTime),r.entry,r.exit,r.qty,r.nominal,r.pnl,r.fees,r.funding,r.stop,r.tp,r.reason,r.status,r.cashAtEntry,r.cashAfter]);}
// Real fills, never chart signals. TP net is a subtotal of realized P/L,
// already included in the source's Net K/Z. Re-entries can reset "partial".
const historyDetailColumns=['Kaynak','Gerçekleşen net K/Z','Açık K/Z','TP net (gerçekleşene dahil)','Kalan miktar','TP ayrıntıları (TSİ)',
 'Piyasa','Para birimi','Kayıt türü','Fiyat kayması','Gerçekleşmeler (TSİ)','Ekleme ayrıntıları (TSİ)',
 'Hedef fiyatı','İzlenen son fiyat','İşlem risk tutarı','Başlangıç miktarı','İlk stop fiyatı','TP1 hedefi','TP2 hedefi','TP3 hedefi',
 'Başlangıç teminatı','Kalan teminat','Kaldıraç','Ağırlıklı kalan giriş fiyatı','Kalan giriş komisyonu','Sinyal zamanı (TSİ)',
 'TP gerçekleşme adedi','TP son gerçekleşme (TSİ)','TP toplam kapanan maliyet','TP toplam K/Z (%)'];
const precise=x=>Number.isFinite(x)?x.toLocaleString('tr-TR',{maximumFractionDigits:12}):'—';
const moneyFormat=new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
function money(x,signed=true){
 if(!Number.isFinite(x))return '—';
 const value=x!==0&&Math.abs(x)<.005?precise(x):moneyFormat.format(x);
 return (signed&&x>0?'+':'')+value+' $';
}
// Only explicitly recorded TP fills count. Missing net on any fill means
// the subtotal is unknown; a pending target or a stale flag is not a fill.
function historyTP(raw){
 const fills=(raw.fills??raw.realizedFills??[]).filter(f=>/^TP[0-9]*$/i.test(f.kind));
 const values=fills.map(f=>historyFillNet(raw,f));
 const tp=fills.length&&values.every(Number.isFinite)?values.reduce((v,n)=>v+n,0):null;
 return {fills,tp};
}
function historyTPMetrics(raw){
 const {fills,tp}=historyTP(raw);
 const times=fills.map(f=>f.at??f.t),dated=times.length&&times.every(t=>Number.isFinite(t)&&t>0);
 const recent=dated?Math.max(...times):null;
 const bases=fills.map(f=>historyBasis(raw,f).lastCost);
 const basis=bases.length&&bases.every(positiveCost)?bases.reduce((a,b)=>a+b,0):null;
 const pct=Number.isFinite(tp)&&positiveCost(basis)?100*tp/basis:null;
 return {fills,tp,recent,basis,pct};
}
function makeHistoryTP(info){
 const {fills,tp,recent,pct}=info;
 const stamp=E('span','pc-history-tp-stamp',fills.length>1?fills.length+' TP · son '+historyBriefTime(recent):historyBriefTime(recent));
 const amount=E('small','pc-history-tp-amount',compactNetValue(tp,pct));
 amount.dataset.pnlTone=pnlTone(tp);
 const v=historySplit('pc-history-tp',stamp,amount);
 v.dataset.pnlTone=pnlTone(tp);
 v.title=fills.length?fills.length+' gerçekleşen TP · üstte '+(fills.length>1?'son TP saati':'TP saati')+' (TSİ), altta toplam TP net ve kapanan payların maliyetine göre yüzde: '+money(tp)+' · '+fills.map(f=>time(f.at??f.t)).join(' | '):'TP gerçekleşmesi kayıtlı değil';
 stamp.title=v.title;amount.title=v.title;
 return v;
}
// A closing fill's recorded net belongs to the reduced quantity, not the
// entire position. Ignore entries, additions, funding and unclassified
// chart events. A closed row missing its final fill must not show an older
// partial TP as the last sale.
const closingKind=/^(?:TP[1-9][0-9]*|TP|TP2_TARGET|TP1_THEN_(?:STOP|BE)|ICT_TP[0-9]*|STOP(?:_GAP|_LOSS)?|BE_STOP|GAP_(?:STOP|TARGET)|TARGET(?:_GAP)?|REV_EXIT|REVERSE|AVWAP_3_REVERSE|LTF_BREAK|HTF_BREAK|REV_PROTECT|NATIVE_EXIT|TP1_REV_WATCH|MANUAL_MARKET|TIME|EXIT|CLOSE)$/i;
// Stop is an actual final exit classification, not the configured stop
// price, a moved-to-break-even level, or a currently open TP.
const stopKind=/^(?:STOP(?:_GAP|_LOSS)?|SL|BE|BE_STOP|GAP_STOP|REV_PROTECT|TP1_THEN_(?:STOP|BE)|STOP_LOSS_EXIT|ZARAR_KES)$/i;
const directSignalKind=/^(?:SHORT|LONG|REV_EXIT|REVERSE|AVWAP_3_REVERSE|DIRECTION_CHANGE|SIGNAL|SIGNAL_EXIT|LTF_BREAK|HTF_BREAK)$/i;
const tpKind=/^(?:TP[0-9]*|TP2_TARGET|ICT_TP[0-9]*|TP1_THEN_(?:STOP|BE))$/i;
const kindCode=v=>String(v??'').trim().replace(/[\s-]+/g,'_').toUpperCase();
const finalAt=raw=>raw.exitAt??raw.exitTs??raw.exitTime??raw.t;
function isHistoryClose(raw,f){
 if(closingKind.test(f.kind||'')||stopKind.test(kindCode(f.kind)))return true;
 const side=kindCode(raw.side),kind=kindCode(f.kind);
 // LONG/SHORT is only an exit if it is the opposite side at the recorded
 // final close of an already closed trade.
 return raw.status==='closed'&&Number.isFinite(finalAt(raw))&&(f.at??f.t)===finalAt(raw)&&((side==='LONG'&&kind==='SHORT')||(side==='SHORT'&&kind==='LONG')||(raw.side===1&&kind==='SHORT')||(raw.side===-1&&kind==='LONG'));
}
function historyExitType(raw,fill){
 if(raw.status!=='closed')return '';
 const recorded=fill?kindCode(fill.kind):'';
 if(recorded&&recorded!=='EXIT'&&recorded!=='CLOSE')return recorded;
 // Older imported closed rows may have a generic/absent detailed fill,
 // but an explicit final recorded reason can identify the kind of exit.
 for(const v of [raw.closeReason,raw.reasonDetail,raw.reason]){
  const k=kindCode(v);
  if(stopKind.test(k)||directSignalKind.test(k))return k;
 }
 return recorded;
}
function noPartialEvidence(raw,fill){
 const fs=raw.fills??raw.realizedFills??[],closes=fs.filter(f=>isHistoryClose(raw,f));
 if(fs.some(f=>tpKind.test(kindCode(f.kind)))||raw.stageFills?.length||(raw.addFills?.length||0)>0||
  fs.some(f=>/^(ADD|ADD_REV|L-EKLE|S-EKLE)$/i.test(f.kind||''))||closes.length>1||closes.length===1&&!fill)return false;
 if(fill){
  const q=fill.qty??fill.q,entry=fs.find(f=>kindCode(f.kind)==='ENTRY'),initial=raw.initialQty??raw.cardInitialQty??entry?.qty??entry?.q;
  // One recorded close of the entire original quantity is stronger than
  // stale partial flags left by a strategy or restored profile.
  if(positiveCost(q)&&positiveCost(initial))return Math.abs(q-initial)<=Math.max(1e-8,initial*1e-8);
 }
 return !(raw.partial===true||raw.partialDone===true||raw.tp1Hit===true||raw.tp1Taken===true||raw.tp1Done===true||
  raw.czfLiqPartialTaken===true||raw.avwap3xPartialTaken===true||raw.partialAt!=null||raw.tp1At!=null||
  raw.tp1Ts!=null||raw.tpAt!=null||positiveCost(raw.lastTpQty)||Number.isFinite(raw.tp1Pnl)&&raw.tp1Pnl!==0||
  raw.engineVersion==='ALFA_PA2'&&Number.isFinite(raw.realizedPartialPnl)&&raw.realizedPartialPnl!==0);
}
const pnlTone=v=>Number.isFinite(v)?v>0?'profit':v<0?'loss':'neutral':'neutral';
function lastCloseFill(raw,r){
 const closes=(raw.fills??raw.realizedFills??[]).filter(f=>isHistoryClose(raw,f));
 if(!closes.length||closes.some(f=>!Number.isFinite(f.at??f.t)||(f.at??f.t)<=0))return null;
 const last=closes.reduce((a,b)=>(b.at??b.t)>=(a.at??a.t)?b:a);
 if(raw.status==='closed'&&Number.isFinite(finalAt(raw)??r.exitTime)&&(last.at??last.t)!==(finalAt(raw)??r.exitTime))return null;
 return last;
}
const positiveCost=v=>Number.isFinite(v)&&v>0;
// ALFA PA v2 charges the original entry fee at entry, and records each
// actual exit with quantity, executable price and its exit fee. Per-exit net
// is gross minus exit fee minus the closed quantity's share of entry fee.
// Only use this exact calculation for positively identified Alfa v2 records.
function alfaHistoryLedger(raw){
 const alfa=/^ALFA BOT$/i.test(String(raw.botTag??raw.bot??'')),spot=raw.cloudPaper&&raw.market==='KRAKEN_SPOT_PAPER';
 if(!alfa||!(spot||raw.engineVersion==='ALFA_PA2'))return null;
 const fs=raw.fills??raw.realizedFills??[],entryFills=fs.filter(f=>f.kind==='ENTRY'),side=raw.side==='LONG'?1:raw.side==='SHORT'?-1:raw.side===1||raw.side===-1?raw.side:0;
 if(entryFills.length!==1||!side||(raw.addFills?.length||0)>0)return null;
 const e=entryFills[0],q=e.qty??e.q,at=e.at??e.t;
 const tol=(a,b)=>Math.abs(a-b)<=Math.max(1e-8,Math.abs(b)*1e-9);
 const fee=v=>Number.isFinite(v)&&v>=0;
 if(!positiveCost(q)||!positiveCost(e.price)||!fee(e.fee)||!Number.isFinite(at)||at<=0||!positiveCost(raw.entry)||!tol(e.price,raw.entry)||Number.isFinite(raw.qty)&&!tol(q,raw.qty)||Number.isFinite(raw.entryAt)&&at!==raw.entryAt)return null;
 const closes=fs.filter(f=>f!==e);
 if(closes.some(f=>!closingKind.test(f.kind||'')||!positiveCost(f.qty??f.q)||!positiveCost(f.price)||!fee(f.fee)||!Number.isFinite(f.at??f.t)||(f.at??f.t)<at))return null;
 const sold=closes.reduce((sum,f)=>sum+(f.qty??f.q),0),remaining=Math.max(0,q-sold),closed=raw.status==='closed';
 if(Number.isFinite(raw.fees)&&!tol(raw.fees,closes.reduce((sum,f)=>sum+f.fee,e.fee)))return null;
 if(sold>q+1e-8||closed&&!tol(sold,q)||!closed&&remaining<=0||Number.isFinite(raw.remainingQty)&&!tol(raw.remainingQty,remaining))return null;
 const latest=lastCloseFill(raw,normalizeJournalRow(raw));
 if(closed&&(!latest||!Number.isFinite(latest.at??latest.t)))return null;
 const nets=new Map(closes.map(f=>[f,side*(f.price-e.price)*(f.qty??f.q)-f.fee-e.fee*(f.qty??f.q)/q]));
 const funding=Number.isFinite(raw.funding)?raw.funding:spot?0:null;
 const realized=funding===null?null:closes.reduce((sum,f)=>sum+side*(f.price-e.price)*(f.qty??f.q)-f.fee,-e.fee+funding);
 const unreal=closed?null:positiveCost(raw.mark)?side*remaining*(raw.mark-e.price):null;
 // Existing engine total stays authoritative. If the full execution data
 // conflicts with that ledger, do not invent an exact per-fill breakdown.
 if(Number.isFinite(raw.pnl)&&Number.isFinite(realized)&&(closed||unreal!==null)&&Math.abs(raw.pnl-realized-(unreal??0))>.00501)return null;
 return {initialQty:q,remaining,realized,unreal,nets};
}
function historyFillNet(raw,f){
 if(!f)return null;
 if(Number.isFinite(f.net))return f.net;
 return alfaHistoryLedger(raw)?.nets.get(f)??null;
}
function historyBasis(raw,last){
 const fs=raw.fills??raw.realizedFills??[],entryFills=fs.filter(f=>String(f.kind).toUpperCase()==='ENTRY');
 // Prefer original recorded quantity, never the current remaining quantity or
 // return on margin. Entry execution records are a safe alternative when present.
 const initial=raw.initialQty??raw.cardInitialQty,entry=raw.entry;
 let cost=positiveCost(initial)&&positiveCost(entry)?initial*entry:null;
 let qty=positiveCost(initial)?initial:null,basis=positiveCost(entry)?entry:null;
 const units=f=>f.qty??f.q,valid=f=>positiveCost(units(f))&&positiveCost(f.price);
 const firstReduction=Math.min(...fs.filter(f=>isHistoryClose(raw,f)).map(f=>f.at??f.t??NaN));
 if(cost===null&&entryFills.length&&entryFills.every(f=>valid(f)&&Number.isFinite(f.at??f.t)&&(f.at??f.t)>0&&(f.at??f.t)<=firstReduction)){
  qty=entryFills.reduce((v,f)=>v+units(f),0);cost=entryFills.reduce((v,f)=>v+units(f)*f.price,0);basis=cost/qty;
 }
 const canonicalAdds=raw.addFills??[],fillAdds=fs.filter(f=>/^(ADD|ADD_REV|L-EKLE|S-EKLE)$/i.test(f.kind||''));
 // Some records mirror the same ADD in both arrays. Prefer the dedicated
 // ledger, and only include unmatched ADD fills from the ordinary array.
 const sig=f=>JSON.stringify([f.at??f.t,units(f),f.price]),mirror=new Map();
 for(const f of canonicalAdds)mirror.set(sig(f),(mirror.get(sig(f))||0)+1);
 const additional=fillAdds.filter(f=>{const k=sig(f),n=mirror.get(k)||0;if(n)mirror.set(k,n-1);return !n;});
 const adds=[...canonicalAdds,...additional];
 const full=cost!==null&&adds.every(valid)&&!(Number.isFinite(raw.reentryCycle)&&raw.reentryCycle>adds.length)?cost+adds.reduce((v,f)=>v+units(f)*f.price,0):null;
 let lastCost=null;
 if(last&&cost!==null&&positiveCost(qty)&&positiveCost(basis)&&full!==null){
  const events=[...fs.filter(f=>isHistoryClose(raw,f)).map(f=>({f,add:false})),...adds.map(f=>({f,add:true}))];
  const at=e=>e.f.at??e.f.t;
  if(events.every(e=>Number.isFinite(at(e))&&at(e)>0)){
   events.sort((a,b)=>at(a)-at(b));
   // An ADD and reduction with the same unknown ordering cannot be priced
   // reliably. Earlier TP denominators never use the later weighted basis.
   for(const e of events){
    if(events.some(x=>x.add!==e.add&&at(x)===at(e))||!positiveCost(units(e.f)))break;
    const q=units(e.f);
    if(e.add){basis=(basis*qty+e.f.price*q)/(qty+q);qty+=q;}
    else{if(q>qty+1e-8)break;if(e.f===last){lastCost=basis*q;break;}qty=Math.max(0,qty-q);}
   }
  }
 }
 return {full:positiveCost(full)?full:null,lastCost:positiveCost(lastCost)?lastCost:null};
}
function historyNet(raw,r,rbb){
 let total=Number.isFinite(r.pnl)?r.pnl:null;
 if(raw.status==='open'){
  if(rbb){
   if(raw.cloudPaper&&raw.market==='KRAKEN_SPOT_PAPER'){
    // The RBB server marks only the remaining quantity against weighted
    // basisEntry/basisFee. The display adapter's pnl already includes that
    // mark; if both authoritative parts exist, use them exactly once.
    total=!Number.isFinite(raw.historyUnrealized)?null:Number.isFinite(raw.net)?raw.net+raw.historyUnrealized:total;
   }else if(!raw.researchPaper)total=null; // raw local ledger pnl is realized only; no mark.
  }else if(!Number.isFinite(raw.pnl))total=null; // never substitute only realized net for open total.
 }
 const fill=lastCloseFill(raw,r),actualLast=historyFillNet(raw,fill),basis=historyBasis(raw,fill);
 total=Number.isFinite(total)?total:null;
 const reason=historyExitType(raw,fill),stopped=stopKind.test(reason);
 const direct=Boolean(reason&&(stopped||directSignalKind.test(reason))&&noPartialEvidence(raw,fill));
 // With no partial TP and a confirmed direct exit the complete position's
 // net (including funding/costs) belongs on both lines.
 const last=direct?total:actualLast,lastCost=direct?basis.full:basis.lastCost;
 const ratio=(value,cost)=>Number.isFinite(value)&&positiveCost(cost)?100*value/cost:null;
 return {last,total,lastPct:ratio(last,lastCost),totalPct:ratio(total,basis.full),lastCost,fullCost:basis.full,lastLabel:stopped?'Stop:':'Son:',directStop:stopped&&direct};
}
const compactNetFormat=new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2});
function compactNetValue(net,pct){
 if(!Number.isFinite(net))return '—';
 const value=net!==0&&Math.abs(net)<.005?precise(net):compactNetFormat.format(net);
 return (Number.isFinite(pct)?compactNetFormat.format(pct)+'%':'—')+' - '+value+' $';
}
function makeHistoryNet(info){
 const v=E('span','pc-unified-net-pnl');
 const last=E('small','pc-history-pnl-line pc-history-last-pnl'),total=E('strong','pc-history-pnl-line pc-history-total-pnl');
 for(const [line,label,val,pct] of [[last,info.lastLabel,info.last,info.lastPct],[total,'Topl:',info.total,info.totalPct]]){
  line.append(E('span','pc-history-pnl-label',label),E('span','pc-history-pnl-amount',compactNetValue(val,pct)));
 }
 last.dataset.pnlTone=info.directStop?'loss':pnlTone(info.last);
 total.dataset.pnlTone=v.dataset.pnlTone=pnlTone(info.total);
 last.title=info.lastLabel+' Gerçekleşen kapanış net K/Z · Kapatılan payın ağırlıklı maliyetine göre: '+compactNetValue(info.last,info.lastPct);
 total.title='Toplam net K/Z · Tüm girişlerin ve eklemelerin toplam maliyetine göre: '+compactNetValue(info.total,info.totalPct);
 v.append(last,total);
 return v;
}
function historySource(raw){
 // An explicit execution market takes precedence over a legacy source id.
 if(raw.market==='KRAKEN_SPOT_PAPER')return 'Kraken Spot';
 if(raw.market==='BINANCE_USDM')return 'Binance USD-M';
 if(raw.market==='BINANCE_SPOT_PAPER')return 'Binance Spot';
 if(raw.testExchange==='kraken')return 'Kraken Spot';
 if(raw.testExchange==='bnf')return 'Binance USD-M';
 if(raw.testExchange==='bins')return 'Binance Spot';
 if(raw.botTag==='RBB · Eski Binance'&&!raw.market)return 'Eski Binance';
 // These original engine records have an implicit Binance USD-M venue
 // when no other market is serialized. Never use the currently open chart.
 if(!raw.market&&!raw.testExchange&&(raw.engineVersion==='ALFA_PA2'&&!raw.cloudPaper||
   /^(?:rev|don):/.test(String(raw.id||''))&&positiveCost(raw.initialQty)&&Array.isArray(raw.fills)))return 'Binance USD-M';
 return raw.market||raw.testExchange||'';
}
function historyVenue(raw){
 // Never infer a venue from a chart symbol's text or a configured target.
 // These are the execution record's explicit market / source fields.
 const market=String(raw.market||'').toUpperCase(),ex=String(raw.testExchange||raw.venue||raw.exchange||'').toLowerCase();
 if(market==='KRAKEN_SPOT_PAPER')return 'KRAKEN';
 if(/^BINANCE_(?:USDM|SPOT_PAPER|COINM)$/.test(market))return 'BİNANCE';
 if(ex==='kraken')return 'KRAKEN';
 if(/^(?:bnf|bins|bn|binance|binance_usdm|binance_spot|binance_coinm)$/.test(ex)||/^(?:Binance|Eski Binance)/.test(historySource(raw)))return 'BİNANCE';
 const known={bybit:'BYBIT',okx:'OKX',gate:'GATE',bitget:'BITGET',mexc:'MEXC',kucoin:'KUCOIN',bingx:'BINGX',whitebit:'WHITEBIT',coinbase:'COINBASE',bitfinex:'BITFINEX',bitstamp:'BITSTAMP',gemini:'GEMINI',poloniex:'POLONIEX',hyperliquid:'HYPERLIQUID',aster:'ASTER',dydx:'DYDX'};
 return known[ex]||'—';
}
function historyEvent(raw,f,priceFormat,rbb=false){
 const value=historyFillNet(raw,f),stamp=f.at??f.t;
 const exact=v=>Number.isFinite(v)?v.toLocaleString('tr-TR',{useGrouping:false,maximumFractionDigits:20}):'—';
 const price=priceFormat??exact;
 const field=(name,v)=>Number.isFinite(v)?[name+' '+exact(v)]:[];
 return [time(stamp),(rbb?globalThis.PusulaBotJournalDisplay.rbbText(f.kind):f.kind)||'—','Fiyat '+price(f.price),'Miktar '+exact(f.qty??f.q),'Komisyon '+exact(f.fee),'Net '+exact(value),
  ...field('İşlem değeri',f.amount),...field('Teminat',f.margin),...field('Eklemede kasa',f.cashAtAdd),...field('İşlem sonrası kasa',f.cashAfter),
  ...(Number.isFinite(f.ref)?['Referans '+price(f.ref)]:[]),...(Number.isFinite(f.exchangeAt)?['Borsa zamanı (TSİ) '+time(f.exchangeAt)]:[]),...(Number.isFinite(f.receivedAt)?['Alınma zamanı (TSİ) '+time(f.receivedAt)]:[])].join(' · ');
}
function historyDetails(raw,r,rbb,tpInfo=historyTPMetrics(raw)){
 const open=raw.status==='open',cloud=raw.cloudPaper&&raw.market==='KRAKEN_SPOT_PAPER',alfa=alfaHistoryLedger(raw);
 const source=historySource(raw),{fills,tp,recent,basis,pct}=tpInfo;
 let realized=null,remaining=null,qty=null;
 if(rbb){
  remaining=open&&cloud?raw.historyUnrealized:open&&raw.researchPaper&&Number.isFinite(raw.pnl)&&Number.isFinite(raw.realizedPartialPnl)?raw.pnl-raw.realizedPartialPnl:null;
  realized=raw.net??(!open?raw.pnl:Number.isFinite(raw.realizedPartialPnl)?raw.realizedPartialPnl:Number.isFinite(remaining)&&Number.isFinite(raw.pnl)?raw.pnl-remaining:null);
  qty=open?raw.qty:null;
 }else{
  realized=alfa?.realized??(!open&&Number.isFinite(r.pnl)?r.pnl:Number.isFinite(raw.realizedPnl)?raw.realizedPnl:raw.researchPaper&&Number.isFinite(raw.realizedPartialPnl)?raw.realizedPartialPnl:cloud&&Number.isFinite(raw.net)?raw.net:null);
  remaining=open?(alfa?.unreal??(Number.isFinite(realized)&&Number.isFinite(raw.pnl)?raw.pnl-realized:null)):null;
  qty=open?(alfa?.remaining??raw.remainingQty??raw.remQty??null):null;
 }
 const fs=raw.fills??raw.realizedFills??[],add=raw.addFills??[],sig=f=>JSON.stringify([f.at??f.t,f.qty??f.q,f.price]);
 const seen=new Set(fs.filter(f=>/^(ADD|ADD_REV|L-EKLE|S-EKLE)$/i.test(f.kind||'')).map(sig));
 const executions=[...fs,...add.filter(f=>!seen.has(sig(f)))].sort((a,b)=>(a.at??a.t??0)-(b.at??b.t??0));
 const event=(f,priceFormat)=>historyEvent(raw,f,priceFormat,rbb);
 const events=fills.map(f=>event(f)),adds=executions.filter(f=>/^(ADD|ADD_REV|L-EKLE|S-EKLE)$/i.test(f.kind||'')||add.includes(f));
 const detail=[['Kaynak',source||'—'],['Gerçekleşen net K/Z',money(realized)]];
 if(open)detail.push(['Kalan miktar',precise(qty)],['Açık K/Z',money(remaining)]);
 if(fills.length)detail.push(['TP net (gerçekleşene dahil)',money(tp)],['TP gerçekleşme adedi',String(fills.length)],['TP son gerçekleşme (TSİ)',time(recent)],['TP toplam kapanan maliyet',money(basis,false)],['TP toplam K/Z (%)',Number.isFinite(pct)?compactNetFormat.format(pct)+'%':'—']);
 const initial=raw.initialQty??raw.cardInitialQty??alfa?.initialQty??null,extraFields=[
  [raw.target??raw.tpTarget??null,historyPriceText],[raw.mark??raw.lastPrice??null,historyPriceText],
  [raw.riskCash??raw.tradeRiskCash??null],[initial],
  [raw.initStop??raw.initialStop??null,historyPriceText],[raw.tp1??null,historyPriceText],
  [raw.tp2??null,historyPriceText],[raw.tp3??null,historyPriceText],
  [raw.initialMargin??null],[raw.marginRemaining??null],[raw.leverage??null],
  [raw.basisEntry??null,historyPriceText],[raw.basisFee??null]];
 extraFields.forEach(([value,format=precise],i)=>{
  if(Number.isFinite(value))detail.push([historyDetailColumns[12+i],format(value)]);
 });
 const extraValues=extraFields.map(([value])=>value);
 if(Number.isFinite(raw.signalAt??raw.signalTs))detail.push(['Sinyal zamanı',time(raw.signalAt??raw.signalTs)]);
 return {detail,events:executions.map(f=>event(f,historyPriceText)),columns:[source,realized,remaining,tp,qty,events.join(' | '),raw.market??null,raw.quote??null,raw.source??null,raw.slippage??null,executions.map(f=>event(f)).join(' | '),adds.map(f=>event(f)).join(' | '),...extraValues,time(raw.signalAt??raw.signalTs),fills.length,time(recent),basis,pct]};
}
function historyWorkbook(rows,adapterKey){
   const rbb=adapterKey==='rev',table=historyTable(rows,adapterKey),cols=['Son kapanış net K/Z','Toplam net K/Z (açık dahil)','Son kapanış K/Z (%)','Toplam K/Z (%)'];
   const costs=['Son kapanış maliyeti','Toplam giriş maliyeti','Son kapanış etiketi'];
   const detailRows=table.map((row,i)=>{
    const raw=rows[i],r=normalizeJournalRow(raw),net=historyNet(raw,r,rbb);
    return [...row,...historyDetails(raw,r,rbb).columns,net.lastCost,net.fullCost,net.lastLabel,net.last,net.total,net.lastPct,net.totalPct];
   });
   return {headers:[...historyHeaders,...historyDetailColumns,...costs,...cols],rows:detailRows};
}
function appendHistoryRow(d,adapter,raw,r){
 const sum=E('summary','pc-unified-history-summary');
 const exitPrice=raw.status==='closed'?(raw.exitPrice??(r.exit!==r.exitTime?r.exit:null)):null;
 // Venue stays in the bot cell's lower row, not a separate record line.
 const tpInfo=historyTPMetrics(raw),rbb=adapter.key==='rev',label=rbb&&/^RBB(?:-CZF)?(?: Bot)?(?: · (?:Bulut|Eski Binance))?$/i.test(r.bot)?'RBB-CZF':r.bot;
 const venue=historyLabel('span','pc-history-venue',historySource(raw)||'İşlem kaynağı kayıtlı değil',historyVenue(raw));
 sum.append(historySplit('pc-history-bot-cell',historyLabel('span','pc-history-bot',r.bot,label),venue));
 if(adapter.key==='alfa'&&window.PusulaAlfaPaperChart?.forward(raw)){
  const b=historyLabel('button','j-sym-link pc-history-symbol pc-history-merged',r.symbol);b.type='button';
  b.setAttribute('aria-label',r.symbol+' · Sanal işlemi grafikte aç');
  b.onclick=ev=>{ev.preventDefault();ev.stopPropagation();void window.__pcOpenAlfaPaperChart(raw);};
  sum.append(b);
 }else sum.append(historyLabel('span','pc-history-symbol pc-history-merged',r.symbol));
 sum.append(historyLabel('span','pc-history-merged pc-history-frame',r.frame,historyFrame(raw,r)),
  historyLabel('span','pc-history-merged pc-history-direction',r.side,rbb||adapter.key==='obvx'||adapter.key==='range'?r.side:historyDirection(r.side)),
  historySplit('pc-history-entry',historyStamp(r.entryTime),historyPrice(r.entry,raw)),makeHistoryTP(tpInfo),
  historySplit('pc-history-exit',historyStamp(r.exitTime),historyPrice(exitPrice,raw)));
 const totals=historyNet(raw,r,rbb);
 const display=root.PusulaBotJournalDisplay;
 const cash=E('span','pc-history-cash pc-history-merged',display.closeCashText(raw));
 cash.title=display.closeCashTitle(raw);
 sum.append(cash,makeHistoryNet(totals));
 const body=E('div','pc-unified-history-detail');
 const info=historyDetails(raw,r,rbb,tpInfo);
 for(const [name,value]of [['Bot',r.bot],['Parite',r.symbol],['Yön',r.side],['Durum',r.status==='open'?'Açık':r.status==='closed'?'Kapalı':r.status],
  ['Giriş saati',time(r.entryTime)],['Çıkış saati',time(r.exitTime)],['Giriş fiyatı',historyPriceText(r.entry)],['Çıkış fiyatı',historyPriceText(exitPrice)],
  ['Miktar',precise(r.qty)],['Giriş nominali',fmt(r.nominal)],['Girişte kasa',fmt(r.cashAtEntry)],['Kapanış sonrası kasa',display.closeCashText(raw)],
  ['Stop',historyPriceText(r.stop)],['TP',historyDisplay(raw,adapter.key).show(historyTPText(raw,historyPriceText,r.side))||'—'],['Komisyon',fmt(r.fees)],['Fonlama',fmt(r.funding)],['Neden',r.reason||'—'],['Son kapanış etiketi',totals.lastLabel],['Son kapanış net K/Z',compactNetValue(totals.last,totals.lastPct)],['Toplam net K/Z (açık dahil)',compactNetValue(totals.total,totals.totalPct)],...(info?.detail||[])]){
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
const paletteFor={range:'royal-violet-luxury',obvx:'nordic-blue-luxury',avwap:'midnight-blue',czf:'rosewood',alfa:'sage-sand',ict:'mocha-earth',senior:'lavender-mist',hybrid:'slate-gray',sniper:'deep-teal',star:'amber-gold',bakome:'emerald-picker',darula:'onyx-black',apex:'crimson-red',fractal:'cyan-picker',rev:'teal-mint-luxury'};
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
 const buttons={},extra=E('div','pc-unified-extra');let pairOpen=false,pairSearch=null,experiment=null,experimentDraft=null,experimentController=null,experimentResult=null,experimentMessage='';const pairPanel=E('div','pc-bot-pair-picker');pairPanel.hidden=true;const pairHeader=E('div','pc-bot-pair-head'),pairInput=E('input'),pairCancel=E('button','','İptal'),pairList=E('div','pc-bot-pair-results hidden');pairInput.type='search';pairInput.placeholder='En az 3 harf yazın';pairInput.setAttribute('aria-label','Parite ara');pairInput.dataset.botPairSearch=adapter.key;pairCancel.type='button';pairList.id='pc-bot-pair-results-'+adapter.key;pairHeader.append(pairInput,pairCancel);pairPanel.append(pairHeader,pairList);extra.hidden=true;let section='',busy=false,lastError='',testDates=adapter.key==='range'&&adapter.dates?adapter.dates():{from:'',to:''},refreshing=false;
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
   try{lastError='';if(key==='from'||key==='to'){testDates[key]=el.value;adapter.setDate?.(key,el.value);profile?.dates(testDates);}else await adapter.set?.(key,el.value);refresh();}catch(e){lastError=e.message;refresh();}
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
 const expNote=()=>experimentSupported()?'Deneysel OHLC · gerçek mum kapanışı, sanal AL/SAT · fonlama, komisyon, kayma ve kur dönüşümü yok. Canlı ayarlar değişmez.':'Bu bot/strateji alt zaman dilimi veya başka piyasa verisi gerektiriyor. Yalnız tarihsel mumla güvenilir test henüz desteklenmiyor.';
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
  const blob=window.__pcBuildXlsxBlob('Deneysel OHLC',historyHeaders,historyTable(experimentResult.rows,adapter.key));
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
 function estimate(raw){const e=P.estimate(adapter.key==='range'&&raw.frame==='8h'?{...raw,frame:'all'}:raw,adapter.riskContext?.()||{});controls.get('size').textContent=e.size===null?'—':fmt(e.size)+' $';controls.get('tradeRisk').textContent=e.tradeRiskPct===null?'—':'%'+fmt(e.tradeRiskPct);controls.get('walletRisk').textContent=e.walletRiskPct===null?'—':'%'+fmt(e.walletRiskPct);}
 function refresh(){
  refreshSummary();refreshing=true;
  try{const s=state(),v=experiment?experimentDraft:s.values||{},cap=s.capabilities||{};
   marketNote.hidden=!s.market;marketNote.textContent=krakenRequest?'Kraken Spot · USDT pariteleri':s.market&&pairOpen&&s.krakenPairs?'Binance USD-M · Geçmiş test':s.market||'';
   if(pairOpen&&(krakenRequest?!s.krakenPairs:pairTest!==!!s.krakenPairs))closePair(false);
   for(const [k,el]of controls){if(computed.has(k)||k==='excel'||k==='test')continue;
    if(k==='from'||k==='to'){if(document.activeElement!==el)el.value=testDates[k];el.disabled=experiment?!!experimentController:!s.canBacktest||s.testRunning||s.lockTestDates===true;continue;}
    const supported=cap[k]===true;el.disabled=!supported||!!(s.locked&&!(adapter.key==='range'&&k==='strategy'))||!!experimentController;el.title=!supported?'Bu stratejide bu alan uygulanmaz.':s.locked?'Etkin veya kayıtlı oturum ayarları korunuyor. Botu durdurup düzenleyin.':help[k]||'';
    if(el.tagName==='SELECT'){const opts=k==='frame'&&s.frames&&!experiment?s.frames:k==='scope'?makeOpt([...(s.scopes||[]).filter(([id])=>!String(id).startsWith('pair:')||id===v.scope),...(experiment?[[v.scope,experiment.s+' · Tarihsel']]:[]),s.krakenPairs?['__binance_test','Binance · Geçmiş test']:['__pair_search','Parite Seç']],adapter.key==='range'?'Seçiniz':'Liste seçiniz'):k==='strategy'?(s.strategyAll===false?(s.strategies||[]):[['all','Tümü'],...(s.strategies||[]).filter(([v])=>v!=='all')]):k==='frame'&&experiment?[['1d','1 gün'],...(experiment.src==='yf'?[['1w','1 hafta'],['1mo','1 ay']]:[])]:choice[k];if(document.activeElement!==el||el.disabled)options(el,opts,k==='scope'&&pairOpen?(s.krakenPairs&&!krakenRequest?'__binance_test':'__pair_search'):v[k]);}
    else if(document.activeElement!==el||el.disabled)el.value=v[k]??'';
    if(adapter.key==='obvx'&&['frame','strategy','leverage','target','maxPair'].includes(k)&&el.selectedOptions?.length){
      el.title=labels[k]+': '+el.selectedOptions[0].text+' · Sabit OBV-X ayarı';
    }
   }
   const amt=controls.get('amount');amt.max=v.allocation==='percent'?'100':'';amt.min=v.allocation==='percent'?'1':'0.01';amt.placeholder=v.allocation==='percent'?'%':'USDT';
   try{estimate(experiment?{...v,frame:'1d'}:v);}catch(e){computed.forEach(k=>controls.get(k).textContent='—');if(!lastError)lastError=e.message;}
   const syncMsg=s.syncMessage??window.__pcBotJournalSyncStatus?.()??'';syncNote.hidden=!syncMsg;syncNote.textContent=syncMsg;const message=lastError||(experiment?(experimentMessage||expNote()):s.description)||'Bot durumu bekleniyor.';const lockNote=s.testRunning?'':s.locked?(s.canStop?(s.phase==='waiting'?'Bekliyor: kayıtlı çalışma isteği açık, yeni giriş yapılmıyor. · ':adapter.key==='range'?'Yeni pariteler ayrı test edilir. Diğerleri çalışmaya devam eder. · ':'Çalışıyor: ayar değiştirmek için BOTU DURDUR. · '):'Kayıtlı oturum korunuyor: yeni ayarlar için özet panelinden oturumu arşivle. · ') : '';status.textContent=out.title=adapter.key==='rev'?globalThis.PusulaBotJournalDisplay.rbbText(lockNote+message):displayLabel(lockNote+message);const expand=experiment||s.expandedStatus;out.style.height=expand?'auto':'';status.style.display=expand?'block':'';status.style.webkitLineClamp=expand?'unset':'';const gerarWarning=adapter.key==='range'&&(['ÖNCE GEÇMİŞİ TEST ET','Önce Kaydet’e bas.'].includes(lastError)||!lastError&&s.highlightStatus===true);out.dataset.saveWarning=String(lastError==='ÖNCE AYARLARI DÜZENLEYEREK KAYDETE BASINIZ'||gerarWarning);if(adapter.key==='range'){if(gerarWarning){out.setAttribute('role','alert');out.setAttribute('aria-live','assertive');}else{out.setAttribute('role','status');out.removeAttribute('aria-live');}}
   if(pairOpen&&s.locked)closePair(false);buttons.save.disabled=busy||pairOpen||s.canSave===false||s.locked&&!s.canSaveWhileActive;buttons.save.hidden=typeof adapter.save!=='function';if(buttons.save.hidden)primary.style.gridTemplateColumns='repeat(2,minmax(0,1fr))';resume.hidden=!s.canResumeOld;resume.disabled=busy;buttons.start.disabled=busy||pairOpen||(!s.canStart&&!s.needsSave);buttons.start.setAttribute('aria-disabled',String(busy||!s.canStart));buttons.start.dataset.awaitSave=String(!!s.needsSave);buttons.stop.disabled=busy||!s.canStop;buttons.alarm.disabled=!s.canAlarm;buttons.excel.disabled=!s.canDownloadTest;buttons.test.disabled=pairOpen||(busy&&!(adapter.supportsTestCancel&&s.testRunning))||(!s.testRunning&&!s.canBacktest);buttons.test.textContent=s.testRunning?'Durdur':adapter.key==='range'?'Test Et':'Test';
   if(experiment){buttons.save.disabled=true;buttons.start.disabled=true;buttons.start.setAttribute('aria-disabled','true');buttons.alarm.disabled=!s.canAlarm||typeof adapter.renderAlarm!=='function';buttons.excel.disabled=!experimentResult||!!experimentController;buttons.test.disabled=pairOpen||(!experimentController&&(!experimentSupported()||busy||s.locked));buttons.test.textContent=experimentController?'Durdur':'Test';}
   for(const key of ['rules','info','history',...(inlineAlarm()?['alarm']:[])])buttons[key].setAttribute('aria-expanded',String(section===key));
  }finally{refreshing=false;}
 }
 function keepRangeNoticeVisible(show){
  // The terminal is a fixed viewport, not a document to be scrolled. Native
  // scrollIntoView also moves overflow:hidden ancestors and may move the
  // entire terminal under the browser address bar. Move only the Radar's
  // real, vertically scrollable containers; do not pan the chart or header.
  if(document.getElementById('app')&&document.scrollingElement?.scrollTop)document.scrollingElement.scrollTop=0;
  if(!show||!out.isConnected)return;
  for(let pane=out.parentElement;pane&&pane!==document.body&&pane!==document.documentElement&&pane.id!=='app';pane=pane.parentElement){
   if(!/^(auto|scroll)$/.test(getComputedStyle(pane).overflowY)||pane.scrollHeight<=pane.clientHeight+1)continue;
   const r=out.getBoundingClientRect(),p=pane.getBoundingClientRect(),top=p.top+pane.clientTop,bottom=top+pane.clientHeight;
   if(r.top<top||r.bottom>bottom)pane.scrollTop+=r.height>=pane.clientHeight?r.top-top:(r.top+r.bottom-top-bottom)/2;
  }
 }
 async function invoke(fn){if(busy||typeof fn!=='function')return;busy=true;lastError='';refresh();try{await fn();}catch(e){lastError=e.message;}finally{busy=false;refresh();if(adapter.key==='range')requestAnimationFrame(()=>keepRangeNoticeVisible(['ÖNCE GEÇMİŞİ TEST ET','Önce Kaydet’e bas.'].includes(lastError)||!lastError&&state().highlightStatus===true));}}
 buttons.save.onclick=()=>{if(experiment)return;const fields=adapter.captureSaveFields?.()?Object.fromEntries([...controls].filter(([k,v])=>!computed.has(k)&&!['from','to','excel','test'].includes(k)&&!v.disabled).map(([k,v])=>[k,v.value])):undefined;return invoke(async()=>{await adapter.save(fields);profile?.saved();});};resume.onclick=()=>invoke(()=>adapter.resumeOld());
 buttons.start.onclick=()=>{if(experiment)return;if(pairOpen){lastError='Önce parite seçiniz.';refresh();return;}if(state().needsSave){lastError='ÖNCE AYARLARI DÜZENLEYEREK KAYDETE BASINIZ';refresh();return;}return invoke(()=>{const s=state();if(adapter.key!=='range'&&!s.locked&&(!s.values?.scope||!s.values?.frame||!s.values?.strategy))throw Error('Liste/parite, zaman ve strateji seçiniz.');return adapter.start();});};
 buttons.stop.onclick=()=>invoke(()=>adapter.stop());
 buttons.test.onclick=()=>{if(experiment){if(experimentController){experimentController.abort();return;}return invoke(runExperiment);}if(pairOpen){lastError='Önce parite seçiniz.';refresh();return;}if(adapter.supportsTestCancel&&state().testRunning){adapter.stopTest();return;}return invoke(()=>{if(state().testRunning)return adapter.stopTest();if(!state().values?.scope)throw Error(adapter.key==='range'?'Liste veya parite seç.':'Önce liste veya parite seçiniz.');if(!testDates.from||!testDates.to)throw Error('Başlangıç ve bitiş tarihini seçiniz.');if(testDates.from>testDates.to)throw Error('Başlangıç tarihi bitişten sonra olamaz.');return adapter.backtest({...testDates});});};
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
  for(const label of ['Bot','Parite','Zaman','Yön','Giriş','TP','Çıkış','Kasa Bakiyesi','NET K/Z'])header.append(E('span','',label));
  header.children[7].title=window.PusulaBotJournalDisplay.closeCashTip;
  const focus=document.activeElement;
  const opened=new Set([...extra.querySelectorAll('details[open]')].map(d=>d.dataset.key));
  const previous=focus?.closest('.pc-unified-history-row')?.dataset.key;
  let restore=null;
  const fragment=document.createDocumentFragment();
  const scroll=E('div','pc-history-scroll'),content=E('div','pc-history-content');
  const previousScroll=extra.querySelector('.pc-history-scroll')?.scrollLeft||0;
  content.append(header);scroll.append(content);fragment.append(scroll);
  for(const raw of rows){
   const d=E('details','pc-unified-history-row');
   d.dataset.key=[raw.market||'',raw.id].join(':');
   if(raw.id&&opened.has(d.dataset.key))d.open=true;
   appendHistoryRow(d,adapter,raw,normalizeJournalRow(raw,adapter.key));
   if(raw.id&&previous===d.dataset.key)restore=d.querySelector('summary');
   content.append(d);
  }
  if(!rows.length)content.append(E('p','','Henüz kayıt yok.'));
  const b=E('button','sc-ai-perf-btn','Excel İndir');b.type='button';b.disabled=!rows.length||!adapter.exportHistory;
  b.onclick=()=>{
   const detail=historyWorkbook(rows,adapter.key);
   adapter.exportHistory(detail.headers,detail.rows,rows);
  };
  fragment.append(b);
  if(focus?.parentElement===extra&&focus.tagName==='BUTTON')restore=b;
  extra.replaceChildren(fragment);
  // Measure only this table's columns. Full bot, pair, timestamps, prices
  // and K/Z remain intact even when a narrow screen needs its own scroll.
  const rangeWidth=el=>{const r=document.createRange();r.selectNodeContents(el);return r.getBoundingClientRect().width;};
  const weights=[1.1,1,.65,.45,1,1,1,1.1,1.6];
  function measureWidths(){
   const widths=[46,45,29,23,59,59,59,75,86];
   for(const row of content.querySelectorAll('.pc-unified-history-summary')){
    [...row.children].forEach((cell,i)=>{
     if(i>=widths.length)return;
     let textWidth=rangeWidth(cell);
     if(cell.classList.contains('pc-unified-net-pnl')){
      textWidth=Math.max(...[...cell.children].map(line=>[...line.children].reduce((sum,child)=>sum+rangeWidth(child),0)+2));
     }else if(cell.classList.contains('pc-history-split')){
      textWidth=Math.max(...[...cell.children].map(rangeWidth));
     }
     widths[i]=Math.max(widths[i],Math.ceil(textWidth)+9);
    });
   }
   return widths;
  }
  let widths=measureWidths();
  // Preserve normal names/tickers such as RBB-CZF and BTCUSDT.P. When
  // unusually long labels alone make a compact card too wide, abbreviate
  // only the display label; titles, detail rows, exports and click targets
  // still hold the original value.
  if(scroll.clientWidth>0&&widths.reduce((a,b)=>a+b,0)+1>scroll.clientWidth){
   for(const [selector,threshold,keep] of [['.pc-history-bot',8,5],['.pc-history-symbol',9,6]]){
    for(const el of content.querySelectorAll(selector)){
     const chars=Array.from(el.textContent);
     if(chars.length>threshold)el.textContent=chars.slice(0,keep).join('').trimEnd()+'..';
    }
   }
   widths=measureWidths();
  }
  content.style.setProperty('--pc-history-columns',widths.map((w,i)=>'minmax('+w+'px,'+weights[i]+'fr)').join(' '));
  content.style.minWidth=(widths.reduce((a,b)=>a+b,0)+1)+'px';
  scroll.scrollLeft=previousScroll;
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
 const profile=window.PusulaBotProfileSettings?.register(adapter.key,{
   bound:()=>root.isConnected,
   retain:adapter.retainProfile,
   read:previous=>adapter.key==='range'?adapter.readProfile(previous):{values:adapter.readProfile?.(),...testDates},
   restore(item){
     if(busy||experiment||pairOpen||root.contains(document.activeElement)&&document.activeElement.matches('input,select'))return;
     const s=state();
     if(s.locked||s.canStop||s.testRunning||s.phase==='waiting'||!adapter.restoreProfile)return;
     if(adapter.key!=='range'){
       if(item.values.strategy!=='all'&&!s.strategies?.some(([id])=>id===item.values.strategy))return;
       if(s.strategyAll===false&&item.values.strategy==='all')return;
     }
     // Only hydrate an idle editor. The existing Save and Start controls retain
     // their own validations; never dispatch a click or change at the engine.
     if(adapter.restoreProfile(item)===false)return;
     testDates={from:item.from,to:item.to};lastError='';refresh();
   }
 });
 refresh();return {root,refresh,renderHistory,pruneProfile(){profile?.prune();},rebindProfile(){testDates={from:'',to:''};profile?.rebind();},clearError(){lastError='';},progress(text){status.textContent=out.title=text;},close(){root.remove();},controls};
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
root.PusulaBotSettingsView=Object.freeze({mount,openRadar,relatedMarkets,exchangeMark,cardPaletteColor,normalizeJournalRow,historyTable,historyHeaders,historyWorkbook});
})(globalThis);

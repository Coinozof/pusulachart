/* Shared presentation only: no market requests, writes, order calls, or session mutations. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaPremiumBotSummary=api;})(globalThis,function(root){'use strict';
const monthFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit'});
const finite=x=>typeof x==='number'&&Number.isFinite(x),month=t=>monthFormat.format(t);
const sum=rs=>rs.every(r=>finite(r.pnl??r.net))?rs.reduce((a,r)=>a+(r.pnl??r.net),0):null;
function metrics(rows,at=Date.now()){if(!Array.isArray(rows))return {known:false,l:null,s:null,lp:null,sp:null,closed:null,wr:null,monthly:null};const seen=new Set(),r=rows.filter(v=>{if(!v||!['open','closed'].includes(v.status)||/\[Backtest\]/i.test(v.note||''))return false;const k=v.id;if(k!=null&&seen.has(k))return false;if(k!=null)seen.add(k);return true;});
 const c=r.filter(v=>v.status==='closed'),o=r.filter(v=>v.status==='open'),side=v=>String(v.side).toUpperCase(),l=o.filter(v=>side(v)==='LONG'||side(v)==='1'),s=o.filter(v=>side(v)==='SHORT'||side(v)==='-1');
 const closed=sum(c),date=month(at),stamp=v=>v.bootstrapExitAt??v.exitAt??v.t??v.exitTime,dated=c.every(v=>finite(stamp(v))&&stamp(v)>0);
 return {known:true,l:l.length,s:s.length,lp:sum(l),sp:sum(s),closed,wr:c.length&&closed!==null?100*c.filter(v=>(v.pnl??v.net)>0).length/c.length:null,monthly:dated?sum(c.filter(v=>month(stamp(v))===date)):null};}
const money=x=>finite(x)?(x>0?'+':'')+x.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' $':'—';
const compactMoney=x=>finite(x)?(x>0?'+':'')+x.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2}):'—';
const n=x=>finite(x)?String(x):'—',rate=x=>finite(x)?x.toLocaleString('tr-TR',{maximumFractionDigits:1})+'%':'—';
const registry=new Map(),wheelSnapshots=new Map();let pending=false,tooltip=null,pop=null,popOwner=null;
const svg=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
const spark=svg('<path d="M12 3l1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3zM19 14l.8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14z"/>');
const radar=svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/><path class="pc-radar-sweep" d="M12 12V3a9 9 0 0 1 8 5Z" fill="currentColor" fill-opacity=".32" stroke="none"/><path class="pc-radar-ray" d="M12 12l7-6"/>');
const E=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
function setText(e,v){if(e.textContent!==String(v))e.textContent=String(v);}
function setTone(e,v){const tone=finite(v)?v>0?'up':v<0?'down':'neutral':'neutral';if(e.dataset.tone!==tone)e.dataset.tone=tone;}
function position(el,anchor){const r=anchor.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight;el.style.left=Math.max(6,Math.min(innerWidth-w-6,r.left+(r.width-w)/2))+'px';el.style.top=(r.top-h-7>=4?r.top-h-7:Math.min(innerHeight-h-6,r.bottom+7))+'px';}
function hideTip(){if(tooltip)tooltip.hidden=true;}
function tip(btn){if(!tooltip){tooltip=E('div','pc-premium-tooltip');tooltip.id='pcPremiumTooltip';tooltip.setAttribute('role','tooltip');tooltip.hidden=true;document.body.append(tooltip);}
 const show=()=>{setText(tooltip,btn.dataset.tip||btn.title||btn.getAttribute('aria-label')||'');tooltip.hidden=false;position(tooltip,btn);};
 btn.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')show();});btn.addEventListener('pointerleave',hideTip);btn.addEventListener('focus',show);btn.addEventListener('blur',hideTip);btn.addEventListener('click',hideTip);
}
function closePop(){if(pop)pop.hidden=true;popOwner?.setAttribute('aria-expanded','false');popOwner=null;}
function openPop(btn,title,body){hideTip();if(popOwner===btn){closePop();return;}closePop();if(!pop){pop=E('div','pc-premium-popover');pop.setAttribute('role','dialog');pop.id='pcPremiumBotPopover';pop.hidden=true;document.body.append(pop);}pop.replaceChildren(E('strong','',title),body);pop.setAttribute('aria-label',title);pop.hidden=false;popOwner=btn;btn.setAttribute('aria-expanded','true');position(pop,btn);}
function list(symbols){const a=E('div','pc-premium-pair-list');if(!Array.isArray(symbols)||!symbols.length)a.append(E('p','','İzlenen parite bilgisi yok.'));else for(const s of symbols)a.append(E('span','',s));return a;}

const css=`
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card{--pc-premium-icon:30px;--pc-premium-gap:4px;container-type:inline-size;border-radius:17px!important;box-shadow:0 4px 12px #25332e18!important;overflow:visible}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card>.radar-bot-head{display:block!important;position:relative;isolation:isolate;min-width:0;box-sizing:border-box;padding:8px!important;border-radius:16px!important;border:1px solid #ffffff9c!important;background:linear-gradient(140deg,color-mix(in srgb,var(--bot-card-head,#a5d9db) 69%,#fff) 0%,var(--bot-card-head,#a5d9db) 46%,color-mix(in srgb,var(--bot-card-head,#a5d9db) 90%,#274b50) 100%)!important;box-shadow:inset 0 1px 2px #ffffffe0,inset 0 -1px 2px #1f2f331e,0 4px 12px #273c3b1a!important}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card>.radar-bot-head:before{content:"";position:absolute;inset:1px;border-radius:15px;pointer-events:none;z-index:-1;background:radial-gradient(ellipse at 20% -25%,#ffffffe0 0%,#ffffff2e 40%,transparent 70%);opacity:.62}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card .radar-bot-titleline{display:grid!important;grid-template-columns:var(--pc-premium-icon) minmax(0,1fr) repeat(6,var(--pc-premium-icon))!important;gap:var(--pc-premium-gap)!important;align-items:center;min-width:0;min-height:var(--pc-premium-icon);width:100%}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card.pc-has-market-close .radar-bot-titleline{grid-template-columns:var(--pc-premium-icon) minmax(0,1fr) repeat(7,var(--pc-premium-icon))!important}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card .radar-bot-titleline .pc-summary-state{display:none!important}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card .radar-bot-name{font:700 12px/1.1 var(--font,system-ui)!important;white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.025em;color:var(--bot-card-head-ink,#1e302d)!important;margin:0!important;padding:0!important;min-width:0}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card .radar-bot-titleline :is(.radar-bot-emblem,.research-bot-settings,.pc-card-summary-tool){width:var(--pc-premium-icon)!important;height:var(--pc-premium-icon)!important;min-width:var(--pc-premium-icon)!important;min-height:var(--pc-premium-icon)!important;max-width:var(--pc-premium-icon)!important;max-height:var(--pc-premium-icon)!important;display:grid!important;place-items:center;position:relative;box-sizing:border-box;flex:none;margin:0!important;padding:3px!important;border-radius:9px!important;border:1px solid #ffffffbd!important;background:linear-gradient(145deg,#ffffffeb,#f0faf7a6 42%,#bbd0d19e 100%)!important;color:#254440!important;box-shadow:inset 0 1px 1px #fff,inset 0 -1px 2px #28484421,0 2px 4px #213d3527!important;backdrop-filter:blur(9px) saturate(1.2);touch-action:manipulation}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card .radar-bot-titleline :is(.radar-bot-emblem,.research-bot-settings,.pc-card-summary-tool) svg{width:16px!important;height:16px!important;pointer-events:none;flex:none}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card .radar-bot-titleline :is(button):hover{filter:brightness(1.05);box-shadow:inset 0 1px 2px #fff,0 3px 7px #213d3542!important}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card .radar-bot-titleline :is(button):focus-visible{outline:2px solid #286d60!important;outline-offset:1px}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card .radar-bot-titleline :is(button):disabled{opacity:.5!important;cursor:not-allowed}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card .radar-bot-titleline :is(button)[aria-pressed=true],html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card .research-bot-settings[aria-expanded=true]{outline:1px solid #287f65;box-shadow:inset 0 0 0 1px #287f65!important}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card [data-summary-action=pairs]{font:800 11px/1 system-ui!important;font-variant-numeric:tabular-nums!important;letter-spacing:-.04em;border-color:#ffffffd0!important}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card [data-summary-action=radar][data-phase=active]{color:#087a45!important;box-shadow:inset 0 1px 1px #fff,0 0 7px #1cad6c55!important}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card [data-summary-action=radar][data-phase=idle]{color:#c92c37!important}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card [data-summary-action=radar][data-phase=unknown]{color:#687773!important}
.pc-premium-tool[data-summary-action=radar][data-phase=active] :is(.pc-radar-ray,.pc-radar-sweep){transform-origin:12px 12px;animation:pcPremiumSweep 1.8s linear infinite}
@keyframes pcPremiumSweep{to{transform:rotate(1turn)}}@media(prefers-reduced-motion:reduce){.pc-premium-tool[data-summary-action=radar][data-phase=active] :is(.pc-radar-ray,.pc-radar-sweep){animation:none}}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card[data-bot-palette] .pc-bot-summary{display:block!important;width:100%;margin:7px 0 0!important;min-width:0!important;overflow:hidden}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card .pc-bot-summary>:not(.pc-premium-metrics){display:none!important}
.pc-premium-metrics{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;min-width:0;width:100%;font-variant-numeric:tabular-nums}
.pc-premium-metric{min-width:0;min-height:38px;padding:5px 3px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:3px;overflow:hidden;text-align:center;border:1px solid #ffffffd8;border-radius:10px;background:linear-gradient(145deg,#ffffffe0,#f7ffffa8 58%,#c6d7d8a1)!important;color:#183a3b!important;box-shadow:inset 0 1px 1px #fff,inset 0 -1px 2px #384a4d20,0 2px 4px #37535421}
.pc-premium-metric .pc-premium-label{display:block!important;font:700 9px/1.04 var(--font,system-ui)!important;letter-spacing:-.035em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;color:#365152!important}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card[data-bot-palette] .pc-premium-metrics :is(.pc-premium-val,.pc-premium-pl){font:750 11px/1.05 var(--font,system-ui)!important;color:#183a3b!important;max-width:100%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card[data-bot-palette] .pc-premium-metrics [data-tone=up]{color:#086941!important}html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card[data-bot-palette] .pc-premium-metrics [data-tone=down]{color:#a42b3a!important}
.pc-premium-metric:is(.pc-premium-long,.pc-premium-short){display:grid;grid-template-columns:auto minmax(0,auto);align-content:center;justify-content:center;gap:3px 2px}
.pc-premium-metric:is(.pc-premium-long,.pc-premium-short) .pc-premium-pl{grid-column:1/-1;max-width:100%}
.pc-premium-long .pc-premium-label,.pc-premium-long .pc-premium-val{color:#086941!important}.pc-premium-short .pc-premium-label,.pc-premium-short .pc-premium-val{color:#a42b3a!important}
.pc-premium-metric:is(.pc-premium-long,.pc-premium-short) .pc-premium-label:after{content:":"}
@media(max-width:767px){html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card{--pc-premium-icon:26px;--pc-premium-gap:3px}html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card>.radar-bot-head{padding:6px!important}html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card .radar-bot-name{font-size:10.5px!important}html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card .radar-bot-titleline :is(.radar-bot-emblem,.research-bot-settings,.pc-card-summary-tool) svg{width:14px!important;height:14px!important}.pc-premium-metrics{gap:3px}.pc-premium-metric{padding:4px 2px;min-height:36px;border-radius:8px}.pc-premium-metric .pc-premium-label{font-size:8px!important}html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card[data-bot-palette] .pc-premium-metrics :is(.pc-premium-val,.pc-premium-pl){font-size:9px!important}}
@media(max-width:345px){html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card{--pc-premium-icon:23px;--pc-premium-gap:2px}html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card>.radar-bot-head{padding:5px!important}.pc-premium-metrics{gap:2px}.pc-premium-metric .pc-premium-label{font-size:7px!important}html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card[data-bot-palette] .pc-premium-metrics :is(.pc-premium-val,.pc-premium-pl){font-size:8px!important}}
@container(max-width:325px){html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card.pc-has-market-close>.radar-bot-head{--pc-premium-icon:20px;--pc-premium-gap:2px}}@container(max-width:325px){html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card>.radar-bot-head{--pc-premium-icon:21px;--pc-premium-gap:2px;padding:5px!important}html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card .radar-bot-name{font-size:10px!important;white-space:normal!important;display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.02!important}html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card .radar-bot-titleline :is(.radar-bot-emblem,.research-bot-settings,.pc-card-summary-tool){padding:2px!important;border-radius:7px!important}html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card .radar-bot-titleline :is(.radar-bot-emblem,.research-bot-settings,.pc-card-summary-tool) svg{width:13px!important;height:13px!important}.pc-premium-metrics{gap:2px}.pc-premium-metric{padding:4px 1px;min-height:32px;border-radius:7px}.pc-premium-metric .pc-premium-label{font-size:7px!important}html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card[data-bot-palette] .pc-premium-metrics :is(.pc-premium-val,.pc-premium-pl){font-size:8px!important}html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card[data-bot-palette] .pc-premium-metrics .pc-premium-pl{font-size:7px!important;letter-spacing:-.035em}}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card[data-bot-palette] .pc-premium-metrics .pc-premium-long :is(.pc-premium-val,.pc-premium-label){color:#086941!important}
html #scanProWrap #scBotRows .pc-unified-only.pc-premium-card[data-bot-palette] .pc-premium-metrics .pc-premium-short :is(.pc-premium-val,.pc-premium-label){color:#a42b3a!important}
.pc-premium-tooltip,.pc-premium-popover{position:fixed;z-index:2147483000;max-width:calc(100vw - 14px);box-sizing:border-box;background:linear-gradient(150deg,#f6fffbea,#dbe9e6f2);color:#193b37;border:1px solid #fff;border-radius:10px;box-shadow:0 6px 24px #152b3350,inset 0 1px 1px #fff;backdrop-filter:blur(14px) saturate(1.15);font:650 11px/1.35 system-ui;padding:7px 10px}
.pc-premium-tooltip{pointer-events:none;white-space:nowrap}.pc-premium-popover{width:min(280px,calc(100vw - 14px));padding:12px}.pc-premium-popover strong{display:block;margin:0 0 8px;font-size:13px}.pc-premium-pair-list{display:flex;gap:4px;flex-wrap:wrap;max-height:200px;overflow:auto}.pc-premium-pair-list span{padding:4px 6px;background:#ffffffa6;border-radius:6px;border:1px solid #ffffffdc;font:650 10px/1.1 system-ui}.pc-premium-pop-content p{margin:6px 0}.pc-premium-popover[hidden],.pc-premium-tooltip[hidden]{display:none!important}
`;
function installStyle(){if(document.getElementById('pcPremiumSummaryStyles'))return;const st=E('style');st.id='pcPremiumSummaryStyles';st.textContent=css;document.head.append(st);}
function mount(card,adapter,gear,eye,trash){if(!card||!gear||registry.has(card))return ()=>{};installStyle();const line=gear.parentElement,bar=card.querySelector('.pc-bot-summary');if(!bar)return ()=>{};card.classList.add('pc-premium-card');
 const make=(key,label,html)=>{const b=E('button','sc-ai-perf-btn pc-card-summary-tool pc-premium-tool');b.type='button';b.dataset.summaryAction=key;b.dataset.tip=label;b.setAttribute('aria-label',label);b.setAttribute('aria-expanded','false');if(html)b.innerHTML=html;tip(b);return b;};
 const pairs=make('pairs','İzlenen pariteler'),ai=make('ai','AI piyasa puanı',spark),rad=make('radar','Bot çalışma durumu',radar);gear.before(pairs,ai);gear.after(rad);
 if(typeof adapter.closeMarket==='function'){card.classList.add('pc-has-market-close');
  const close=make('market-close','AÇIK İŞLEMLERİ MARKET FİYATINDAN KAPAT',svg('<path d="M7 7l10 10M17 7L7 17"/><circle cx="12" cy="12" r="9"/>'));pairs.before(close);close.title='Açık işlemleri market fiyatından kapat';
  close.onclick=async()=>{if(close.disabled||!window.confirm('Yalnız '+(line.querySelector('.radar-bot-name')?.textContent||'bu bot')+' açık sanal işlemleri gerçek güncel market fiyatından kapatılacak ve bot durdurulacak. Devam edilsin mi?'))return;close.disabled=true;try{await adapter.closeMarket();}catch(e){window.alert(e.message||'Market kapatma tamamlanamadı.');}finally{close.disabled=false;root.PusulaPremiumBotSummary?.refreshAll();}};
 }
for(const b of [gear,eye,trash].filter(Boolean))tip(b);const name=line.querySelector('.radar-bot-name');if(name)name.title=name.textContent.trim();
 const grid=E('div','pc-premium-metrics'),defs=[['long',['rev','obvx','range'].includes(adapter.key)?'AÇIK AL':'AÇIK L','K/Z'],['short',['rev','obvx','range'].includes(adapter.key)?'AÇIK SAT':'AÇIK S','K/Z'],['closed','KAPALI K/Z',''],['wr','KAPALI WR',''],['monthly','AYLIK K/Z','']];const nodes={};
 for(const [k,title,sub] of defs){const tile=E('div','pc-premium-metric pc-premium-'+k),label=E('span','pc-premium-label',title),value=E('b','pc-premium-val','—');tile.append(label,value);if(sub){const pl=E('span','pc-premium-pl','K/Z: —');tile.append(pl);nodes[k]={tile,label,value,pl};}else nodes[k]={tile,label,value};grid.append(tile);}
 bar.prepend(grid);nodes.monthly.tile.title='Türkiye saatine göre bu ay kapanmış işlemlerin net K/Z toplamı. Açık işlemler hariç.';nodes.wr.tile.title='Kârla kapanan işlem sayısı / kapanan işlem sayısı. Tüm kayıtlar.';
 let ctx={},observed=null;
 const mountedOwner=root.__pcPaperContext?.()?.owner??null;
 const refresh=()=>{if(!card.isConnected){registry.delete(card);wheelSnapshots.delete(card);return;}try{
 const state=adapter.current()||{};ctx=adapter.summaryContext?.()||{active:!!state.canStop,symbols:null};
 const selected=Array.isArray(ctx.symbols)?[...new Set(ctx.symbols.map(v=>String(v).toUpperCase().replace(/\.P$/,'')).filter(v=>/^[A-Z0-9]+USDT$/.test(v)))]:null;ctx={...ctx,symbols:selected};setText(pairs,selected?selected.length:'—');pairs.dataset.tip=(ctx.active?'İzlenen pariteler':'Seçili pariteler')+(selected?' · '+selected.length:' · Veri yok');pairs.setAttribute('aria-label',pairs.dataset.tip);
 const phase=ctx.active===true?'active':ctx.active===false?'idle':'unknown';rad.dataset.phase=phase;rad.dataset.tip=phase==='active'?'Bot çalışıyor':phase==='idle'?'Bot kapalı':'Bot durumu bilinmiyor';rad.setAttribute('aria-label',rad.dataset.tip);
 observed=root.__pcBotObservedMarket?.(adapter.key)||null;const score=finite(observed?.score)?Math.round(observed.score):null;ai.dataset.score=score==null?'':String(score);ai.dataset.tip=score==null?'AI piyasa puanı · Veri bekleniyor':'AI piyasa puanı · '+score+'/100';ai.setAttribute('aria-label',ai.dataset.tip);
 const rows=Object.hasOwn(ctx,'rows')?ctx.rows:root.__pcRadarSummaryRows?.()===null?null:adapter.history?.();const v=metrics(rows);
 // Expose the same numeric, account-scoped card snapshot without reading DOM labels
 // or recomputing/fetching histories on the mobile wheel's paint path.
 const paper=root.__pcPaperContext?.();wheelSnapshots.set(card,{key:adapter.key,owner:paper?.owner??null,mountedOwner,cloud:Object.hasOwn(ctx,'rows'),active:ctx.active===true?true:ctx.active===false?false:null,rows:ctx.active===true?rows:null,phase:state.phase,at:Date.now()});
 setText(nodes.long.value,n(v.l));setText(nodes.short.value,n(v.s));setText(nodes.long.pl,'K/Z: '+compactMoney(v.lp));setTone(nodes.long.pl,v.lp);setText(nodes.short.pl,'K/Z: '+compactMoney(v.sp));setTone(nodes.short.pl,v.sp);nodes.long.pl.title='K/Z: '+money(v.lp);nodes.short.pl.title='K/Z: '+money(v.sp);setText(nodes.closed.value,compactMoney(v.closed));setTone(nodes.closed.value,v.closed);setText(nodes.wr.value,rate(v.wr));setText(nodes.monthly.value,money(v.monthly));setTone(nodes.monthly.value,v.monthly);for(const k of ['long','short','closed','wr','monthly'])nodes[k].value.title=nodes[k].value.textContent;
 }catch{wheelSnapshots.delete(card);rad.dataset.phase='unknown';}};
 pairs.onclick=()=>openPop(pairs,ctx.active?'İzlenen pariteler':'Seçili pariteler',list(ctx.symbols));ai.onclick=()=>{const a=E('div','pc-premium-pop-content');a.append(E('p','',finite(observed?.score)?'Son doğrulanmış piyasa uyum puanı: '+Math.round(observed.score)+'/100':'Doğrulanmış güncel piyasa puanı yok.'),E('p','','Aday bazlı piyasa puanı; ayarlardaki AI işlem eşiğiyle aynı şey değildir.'));if(finite(observed?.at))a.append(E('small','',new Date(observed.at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'})));openPop(ai,'AI piyasa puanı',a);};rad.onclick=()=>{const a=E('div','pc-premium-pop-content');a.append(E('p','',rad.dataset.tip),E('p','','Çalışma durumunu değiştirmek için Ayarlar içindeki Botu Başlat / Durdur düğmelerini kullan.'));openPop(rad,'Radar durumu',a);};
 registry.set(card,refresh);refresh();return refresh;
}
function refreshAll(){if(pending)return;pending=true;(root.requestAnimationFrame||setTimeout)(()=>{pending=false;const paint=()=>{for(const fn of registry.values())fn();};if(root.__pcWithRadarSummaryRows)root.__pcWithRadarSummaryRows(paint);else paint();});}
if(root.document){document.addEventListener('pointerdown',e=>{if(popOwner&&!pop?.contains(e.target)&&!popOwner.contains(e.target))closePop();});document.addEventListener('keydown',e=>{if(e.key==='Escape'){hideTip();closePop();}});root.addEventListener('resize',()=>{hideTip();closePop();});document.addEventListener('scroll',e=>{
 hideTip();
 if(!popOwner)return;
 // A phone sheet can finish aligning the card just after the user taps it.
 // Keep the menu anchored while visible; scrolling a long list is not dismissal.
 if(document.documentElement.hasAttribute('data-mobile-ring')&&matchMedia('(max-width:767px)').matches){
  if(pop?.contains(e.target))return;
  const pane=popOwner.closest('#scanProWrap');
  if(pane && e.target===pane){
   const button=popOwner.getBoundingClientRect(),bounds=pane.getBoundingClientRect();
   if(button.height>0 && button.top>=bounds.top && button.bottom<=bounds.bottom){
    position(pop,popOwner);return;
   }
  }
 }
 closePop();
},true);}
function readWheelSnapshots(){return [...wheelSnapshots].filter(([card])=>card.isConnected).map(([,snapshot])=>snapshot);}
return {metrics,mount,refreshAll,money,readWheelSnapshots};
});

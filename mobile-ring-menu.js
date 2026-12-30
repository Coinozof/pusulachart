/* Floating rotary chart navigation. No runtime/trading logic. */
(function(root){
'use strict';
const enabled=(mode,hostname)=>mode==='1'||(mode!=='0'&&!['localhost','127.0.0.1'].includes(hostname));
const NS='http://www.w3.org/2000/svg',IDLE=8000;
const sectors=[
 ['time','Zaman','<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>'],
 ['tools','Gösterge','<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="var(--ring-button)"/><circle cx="16" cy="12" r="2" fill="var(--ring-button)"/><circle cx="10" cy="18" r="2" fill="var(--ring-button)"/>'],
 ['draw','Çizim','<path d="m5 15 12-12 4 4L9 19H5Zm9-9 4 4"/>'],
 ['radar','Radar','<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 7-7"/><circle cx="12" cy="12" r="1"/>'],
 ['trade','İşlem','<path d="M7 20V4m-4 4 4-4 4 4M17 4v16m-4-4 4 4 4-4"/>'],
 ['flow','Akış','<path d="M4 4h12v15H4zM16 8h4v13H8M7 8h6M7 12h6M7 16h4"/>'],
 ['scale','Ölçek','<path d="M5 3v17h16M8 15l4-4 3 3 6-7M3 6h4M3 10h4"/>'],
 ['settings','Ayarlar','<circle cx="12" cy="12" r="4"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M19 5l-3 3M8 16l-3 3"/>']
];
// Time selection now lives in the original bottom chart bar.
const visibleSectors=sectors.filter(([id])=>id!=='time');
const pt=(r,d)=>[140+r*Math.cos(d*Math.PI/180),140+r*Math.sin(d*Math.PI/180)];
const delta=(a,b)=>((a-b+180)%360+360)%360-180;
function wedge(start,end,outer=121,inner=48){
 const corner=6,od=corner/outer*180/Math.PI,id=corner/inner*180/Math.PI;
 const a=pt(outer,start+od),b=pt(outer,end-od),
  eo=pt(outer,end),er=pt(outer-corner,end),ei=pt(inner+corner,end),
  ec=pt(inner,end),c=pt(inner,end-id),d=pt(inner,start+id),
  sc=pt(inner,start),si=pt(inner+corner,start),sr=pt(outer-corner,start),so=pt(outer,start);
 const q=(p1,p2)=>' Q'+p1.join(',')+' '+p2.join(',');
 const outerLarge=end-start-2*od>180?1:0,innerLarge=end-start-2*id>180?1:0;
 return 'M'+a.join(',')+' A'+outer+','+outer+' 0 '+outerLarge+' 1 '+b.join(',')+q(eo,er)+' L'+ei.join(',')+q(ec,c)
  +' A'+inner+','+inner+' 0 '+innerLarge+' 0 '+d.join(',')+q(sc,si)+' L'+sr.join(',')+q(so,a)+' Z';
}
// All catalogues use one diameter. Keep 13 compact slices; paginate longer lists.
function catalogPage(items,page){
 const pages=items.length>13?Math.ceil(items.length/12):1;
 const index=((page%pages)+pages)%pages;
 return {pages,index,items:pages===1?items:items.slice(index*12,index*12+12).concat({id:'more',label:'Diğer '+(index+1)+'/'+pages,more:true})};
}
// Keep dense drawing labels legible across Safari fonts; full names remain accessible.
const drawingShort={fibext:'Fib uzatma',fibtimezone:'Fib zaman',fibfan:'Fib fanı',fibtrendtime:'Fib trend zamanı',fibarcs:'Fib yayları',fibcircle:'Fib çemberi',gannsqfixed:'Sabit Gann',modschiff:'Mod. Schiff',insidepitchfork:'İç dirgen',regression:'Reg. trendi',crossline:'Kesişim',extended:'Uzun çizgi',cyclelines:'Döngü çizgisi',timecycles:'Zaman döngüsü',anchoredvwap:'Ankraj VWAP',frvp:'Sabit hacim',avp:'Çapalı hacim',datepricerange:'Tarih & fiyat',barspattern:'Çubuk deseni',ghostfeed:'Hayalet mum',arrowup:'Yukarı ok',arrowdown:'Aşağı ok',rotrect:'Eğik dörtgen',doublecurve:'Çift eğri',callout:'Açıklama',pricelabel:'Fiyat etiketi',elliottwxyxz:'Elliott üçlü',elliott3:'Elliott ABC',elliotttri:'Elliott üçgen',threedrives:'Üç basamak',deepcrab:'Derin yengeç',broadening:'Geniş üçgen',asctriangle:'Yükselen üçgen',desctriangle:'Alçalan üçgen',triangleptn:'Simetrik üçgen'};
function visibleLabel(item){return item.id.startsWith('draw-tool-')?(drawingShort[item.id.slice(10)]||item.label.replace(/\s*\([^)]*\)\s*$/,'')):item.label;}
function detentSlot(rotation,count){return Math.round(rotation/(360/Math.max(1,count)));}
// Quiet, local mechanical detent: no media downloads or background sounds.
function makeDetentSound(Audio){
 let ctx=null,buffer=null,last=-Infinity;
 function prepare(){if(!Audio)return;try{if(!ctx){ctx=new Audio();const n=Math.max(1,Math.floor(ctx.sampleRate*.017));buffer=ctx.createBuffer(1,n,ctx.sampleRate);const v=buffer.getChannelData(0);let prior=0;for(let i=0;i<n;i++){const n=Math.random()*2-1;v[i]=(n-prior)*.31*Math.exp(-i/(v.length*.16));prior=n;}}if(ctx.state!=='running'&&ctx.state!=='closed')ctx.resume()?.catch(()=>{});}catch(_){}}
 function tick(){try{if(ctx?.state!=='running'||!buffer)return;const t=ctx.currentTime;if(t-last<.045)return;last=t;const src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=buffer;gain.gain.value=.13;src.connect(gain);gain.connect(ctx.destination);src.onended=()=>{src.disconnect();gain.disconnect();};src.start();}catch(_){}}
 function close(){try{ctx?.close()?.catch(()=>{});}catch(_){}ctx=null;buffer=null;last=-Infinity;}
 return {prepare,tick,close};
}
function sectorIndex(angle,rotation,count){
 return Math.round((((angle+90-rotation)%360+360)%360)/(360/count))%count;
}
const actionIcons={
 indicator:sectors[1][2],metrics:'<path d="M4 20V4m0 16h16M8 16l4-7 4 3 4-6"/>',data:'<path d="M4 5h16v14H4zM4 10h16M9 5v14M15 5v14"/>',
 library:'<path d="M4 5h5v15H4zM10 5h5v15h-5zM16 5l4-1 3 15-4 1z"/>',test:'<path d="M5 19V5l15 7Z"/>',journal:'<path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/>',
 drawing:sectors[2][2],undo:'<path d="M8 5 3 10l5 5M3 10h10a6 6 0 0 1 0 12"/>',redo:'<path d="m16 5 5 5-5 5M21 10H11a6 6 0 0 0 0 12"/>',
 'radar-open':sectors[3][2],'trade-open':sectors[4][2],news:sectors[5][2],calendar:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 2v6m8-6v6M4 10h16"/>',
 social:'<circle cx="5" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8 10 7-4m-7 8 7 4"/>',
 pulse:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',agents:'<path d="m12 2 2 7 7 3-7 2-2 8-3-8-7-2 7-3z"/>',world:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
 watchlist:'<path d="M5 5h14M5 12h14M5 19h14"/>',normal:sectors[6][2],log:'<path d="M4 20V4m0 16h16M8 15Q14 6 20 5"/>','scale-settings':sectors[7][2],
 'settings-open':sectors[7][2],'chart-settings':sectors[7][2],alerts:'<path d="M5 17h14l-3-4V9a4 4 0 0 0-8 0v4zM10 20h4"/>',more:'<path d="M5 12h14m-5-5 5 5-5 5"/>','tf-edit':sectors[0][2]
};
function mount({launch,dialog,groups,onOpen,media=matchMedia('(max-width:767px)')}){
 if(!launch||!dialog)return null;
 const wheel=dialog.querySelector('.ring-wheel'),center=dialog.querySelector('.ring-center'),title=dialog.querySelector('.ring-title'),centerHint=center.querySelector('span');
 const bg=wheel.querySelector('svg'),defs=bg.querySelector('defs');
 // Paint the expensive glass shapes once per catalogue, then rotate one composited layer.
 const rotor=document.createElementNS(NS,'svg');rotor.classList.add('ring-rotor');rotor.setAttribute('viewBox','0 0 280 280');rotor.setAttribute('aria-hidden','true');rotor.append(defs);wheel.insertBefore(rotor,center);
 let materials=[];
 function tintSurface(path,tone,weight){
  const gradient=document.createElementNS(NS,'linearGradient'),id='pcRingTint'+materials.length;gradient.id=id;gradient.setAttribute('x2','1');gradient.setAttribute('y2','1');
  for(const [offset,base] of [[0,'--ring-highlight'],[.37,'--ring-button'],[1,'--ring-lowlight']]){const stop=document.createElementNS(NS,'stop');stop.setAttribute('offset',offset);stop.style.setProperty('stop-color','color-mix(in srgb,'+tone+' '+weight+'%,var('+base+'))');stop.style.setProperty('stop-opacity','var(--ring-sector-opacity)');gradient.append(stop);}
  defs.append(gradient);materials.push(gradient);path.style.setProperty('--ring-tinted-material','url(#'+id+')');
 }
 // Anchor to the real symbol bar height instead of assuming the browser's safe-area geometry.
 const symbolBar=document.getElementById('pcMobChartBar'),tfButton=document.getElementById('pcMobTfBtn'),symbolPill=symbolBar?.querySelector('.mob-sym-pill');
 const trimFields=['background-color','background-image','border-color','border-width','border-style','box-shadow'];
 const nativeTrim=Object.fromEntries(trimFields.map(k=>[k,[tfButton?.style.getPropertyValue(k)||'',tfButton?.style.getPropertyPriority(k)||'']]));
 // Keep the native time selector (favorite tap and long-press editor) intact.
 function placeTime(){if(!tfButton||!symbolPill)return;if(media.matches){if(tfButton.parentElement!==symbolBar||tfButton.nextElementSibling!==symbolPill)symbolBar.insertBefore(tfButton,symbolPill);if(launch.parentElement!==symbolBar||launch.nextElementSibling!==tfButton)symbolBar.insertBefore(launch,tfButton);}else {if(tfButton.parentElement!==symbolPill)symbolPill.append(tfButton);for(const [k,[v,priority]] of Object.entries(nativeTrim))v?tfButton.style.setProperty(k,v,priority):tfButton.style.removeProperty(k);}}
 const originalDraw=groups.draw,originalRadar=groups.radar;
 groups.draw=()=>{const items=originalDraw?.()||[],drawing=items.find(x=>x.id==='drawing'),favorite=drawing?.children?.().find(x=>x.id==='draw-group-fav');
   return [...(drawing?[drawing]:[]),...(favorite?[{...favorite,id:'drawing-favorites',label:'Favoriler',favorite:true,icon:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>'}]:[]),...items.filter(x=>x.id!=='drawing')];};
 const radarMain=()=>originalRadar?.().find(x=>x.id==='radar-open')?.run?.();
 function openBot(card,gear){radarMain();requestAnimationFrame(()=>{const key=card.querySelector('[data-unified-bot]')?.dataset.unifiedBot;
   if(key&&root.PusulaBotSettingsView?.openRadar?.(key))return;
   if(gear.getAttribute('aria-expanded')!=='true')gear.click();card.scrollIntoView?.({block:'nearest'});});}
 groups.radar=()=>[...document.querySelectorAll('#scBotRows .radar-bot')].flatMap((card,i)=>{
   const gear=card.querySelector('.research-bot-settings'),name=card.querySelector('.radar-bot-name')?.textContent?.trim();
   if(!gear||gear.disabled||!name||card.hidden)return [];
   const id=card.dataset.researchBot||card.dataset.radarBot||card.id||gear.id||String(i),emblem=card.querySelector('.radar-bot-emblem svg');
   const style=getComputedStyle(card),key=card.querySelector('[data-unified-bot]')?.dataset.unifiedBot||card.dataset.researchBot||({'AVWAP-3X':'avwap','CZF MTF':'czf'}[card.dataset.radarBot]);
   const tone=style.getPropertyValue('--bot-card-head').trim()||root.PusulaBotSettingsView?.cardPaletteColor?.(key)||getComputedStyle(card.querySelector('.radar-bot-head')||card).backgroundColor;
   return [{id:'radar-bot-'+id,label:name.replace(/ Bot$/,'').replace('AVWAP-3XG','AVWAP').replace('RBB-CZF','RBB-CZF').replace('Fractal Ultra Pro','Fractal').replace('APEX Kill Zone','APEX').replace('ICT Senior','Senior').replace('Alfa + ICT Hibrit','Alfa+ICT').replace('Sniper SMC','Sniper').replace('STAR Senaryo','STAR').replace('BAKOME Scalper','BAKOME').replace('Darula ICT-EA','Darula'),fullLabel:name,tone,icon:emblem?.innerHTML||actionIcons['radar-open'],run:()=>openBot(card,gear),active:card.dataset.pcSummaryPhase==='active'}];});
 const back=document.createElement('button');back.type='button';back.className='ring-radar-back';back.textContent='‹';back.setAttribute('aria-label','Ana kataloğa dön');back.hidden=true;dialog.append(back);
 // Mirror the actual rendered parity pill material, including custom themes.
 let trimFrame=0;
 function syncBarTrim(){
  cancelAnimationFrame(trimFrame);trimFrame=requestAnimationFrame(()=>{
   if(!media.matches||!symbolPill||!symbolBar)return;
   // Generic glass-dialog styling must never paint a rectangular halo around this wheel.
   if(dialog.style.getPropertyValue('box-shadow')!=='none'||dialog.style.getPropertyPriority('box-shadow')!=='important')dialog.style.setProperty('box-shadow','none','important');
   const c=getComputedStyle(symbolPill);
   // Some premium skins declare the selected time button background with !important;
   // use the actual pill's painted trim, rather than the theme's active accent.
   const painted={'background-color':c.backgroundColor,'background-image':c.backgroundImage,'border-color':c.borderTopColor,'border-width':c.borderTopWidth,'border-style':c.borderTopStyle,'box-shadow':c.boxShadow};
   for(const [key,value] of Object.entries(painted))if(tfButton.style.getPropertyValue(key)!==value||tfButton.style.getPropertyPriority(key)!=='important')tfButton.style.setProperty(key,value,'important');
   for(const [key,value] of Object.entries({'--ring-bar-bg':c.backgroundColor,'--ring-bar-image':c.backgroundImage,'--ring-bar-border':c.borderTopColor,'--ring-bar-border-width':c.borderTopWidth,'--ring-bar-shadow':c.boxShadow})){
     if(symbolBar.style.getPropertyValue(key)!==value)symbolBar.style.setProperty(key,value);
   }
  });
 }
 if(root.MutationObserver)new MutationObserver(syncBarTrim).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-tone','data-pc-neutral','data-pc-liquid','data-pc-finish','data-button-palette','style']});
 const anchor=()=>{placeTime();if(!media.matches||!symbolBar)return;syncBarTrim();
   // Later mobile layout hydration can move generic buttons. Keep the actual
   // launcher in its intended live containing block.
   if(launch.parentElement!==symbolBar||launch.nextElementSibling!==tfButton)symbolBar.insertBefore(launch,tfButton);
   const box=symbolBar.getBoundingClientRect();
   if(box.height>0)dialog.style.setProperty('--ring-bottom',Math.max(0,Math.ceil(innerHeight-box.top))+'px');};
 // The actual bar is the containing block: no dependence on root theme style mutations.
 placeTime();document.body.append(dialog);dialog.style.setProperty('box-shadow','none','important');
 if(root.MutationObserver&&symbolBar)new MutationObserver(()=>{if(media.matches&&(launch.parentElement!==symbolBar||launch.nextElementSibling!==tfButton||tfButton.nextElementSibling!==symbolPill))anchor();}).observe(symbolBar,{childList:true});
 const emblem=launch.querySelector('.ring-orb svg');
 if(emblem){emblem.setAttribute('viewBox','0 0 36 36');emblem.setAttribute('aria-hidden','true');emblem.innerHTML='<circle class="pc-compass-bezel" cx="18" cy="18" r="13.6"/><circle cx="18" cy="18" r="10.5" opacity=".35"/><path d="M18 2.5v4M18 29.5v4M2.5 18h4M29.5 18h4M7 7l2.2 2.2M26.8 26.8 29 29M29 7l-2.2 2.2M9.2 26.8 7 29" stroke-width="1.5"/><path class="pc-compass-needle" d="M23.7 7.5 20.6 20.6 15.4 15.4Z"/><path class="pc-compass-south" d="m12.3 28.5 3.1-13.1 5.2 5.2Z"/><circle cx="18" cy="18" r="2" fill="var(--ring-button)" stroke-width="1.2"/>';}
 launch.style.setProperty('background','transparent','important');launch.style.setProperty('box-shadow','none','important');launch.style.setProperty('border','0','important');
 // Generic finish skins use high-specificity important rules. The center and
 // sectors use their explicit theme tokens instead of being repainted as buttons.
 center.style.setProperty('color','var(--ring-panel-ink)','important');
 center.style.setProperty('background','var(--ring-center-material)','important');
 center.style.setProperty('border-radius','50%','important');
 center.style.setProperty('box-shadow','inset 0 2px 2px var(--ring-shine),inset 0 -3px 5px var(--ring-shadow),0 0 0 2px var(--ring-edge),0 3px 5px var(--ring-shadow)','important');
 if(root.ResizeObserver&&symbolBar)new ResizeObserver(anchor).observe(symbolBar);
 root.addEventListener('resize',anchor);root.visualViewport?.addEventListener('resize',anchor);
 requestAnimationFrame(anchor);
 let level=null,trail=[],entries=[],paths=[],lips=[],buttons=[],rotation=0,drag=null,page=0,anim=0,idleTimer=0,closeTimer=0,closing=false,epoch=0,pendingAction=null,blockClickUntil=0,paintFrame=0,highlight=-1;
 const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;const sound=makeDetentSound(root.AudioContext||root.webkitAudioContext);root.addEventListener('pagehide',sound.close);
 for(let i=0;i<60;i++){
  const a=pt(i%5===0?132:135,i*6),b=pt(138,i*6),line=document.createElementNS(NS,'line');
  for(const [k,v] of Object.entries({x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:i%5===0?'#b9d1db99':'#b9d1db44','stroke-width':i%5===0?'1.4':'.7'}))line.setAttribute(k,v);
  if(i===45)line.classList.add('ring-marker');bg.append(line);
 }
 function buildCatalog(next=null,nextPage=0,previousRotation=0){
  cancelAnimationFrame(anim);cancelAnimationFrame(paintFrame);paintFrame=0;highlight=-1;epoch++;rotation=previousRotation;level=next;page=nextPage;
  for(const x of [...paths,...lips,...buttons,...materials])x.remove();paths=[];lips=[];buttons=[];materials=[];
  dialog.classList.toggle('ring-submenu',!!level);
  if(level){
   const result=catalogPage(level.items?.()||[],page);page=result.index;entries=result.items;
  }else entries=visibleSectors.map(([id,label,icon])=>({id,label,icon}));
  const radarHub=level?.id==='radar';dialog.classList.toggle('ring-radar',radarHub);back.hidden=!radarHub;title.textContent=radarHub?'Botlar':level?level.label:'PUSULA';
  wheel.classList.toggle('ring-dense',entries.length>8);wheel.classList.toggle('ring-radial-labels',entries.length>8);
  centerHint.textContent=radarHub?'Ana panel':level?'‹ GERİ':'×';
  center.setAttribute('aria-label',radarHub?'Bot ana panelini aç':level?'Ana kataloğa dön':'Halka menüsünü kapat');
  for(const item of entries){
   const path=document.createElementNS(NS,'path');path.classList.add('ring-sector-path');path.classList.toggle('ring-favorite-path',!!item.favorite);
   if(item.favorite)tintSurface(path,'var(--ring-favorite-fill)',28);
   if(item.tone&&CSS.supports('color',item.tone)){path.classList.add('ring-bot-path');path.style.setProperty('--ring-bot-tint',item.tone);tintSurface(path,item.tone,45);}
   const lip=document.createElementNS(NS,'path');lip.classList.add('ring-sector-lip');rotor.append(lip,path);lips.push(lip);paths.push(path);
   const b=document.createElement('button');b.type='button';b.className='ring-sector';b.dataset[level?'ringAction':'ringGroup']=item.id;b.setAttribute('aria-label',item.fullLabel||item.label);b.classList.toggle('ring-favorite',!!item.favorite);b.setAttribute('aria-pressed',String(!!item.active));b.disabled=!!item.disabled;
   b.style.setProperty('color',item.favorite?'var(--ring-favorite-ink)':item.active?'var(--ring-active-ink)':'var(--ring-ink)','important');
   b.style.setProperty('background','none','important');b.style.setProperty('box-shadow','none','important');b.style.setProperty('border','0','important');
   const icon=item.icon||actionIcons[item.id]||(item.id.startsWith('tf-')?sectors[0][2]:sectors.find(s=>s[0]===level?.id)?.[2]||actionIcons.more);
   const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.innerHTML=icon;
   const label=document.createElement('span');label.textContent=visibleLabel(item);b.title=item.fullLabel||item.label;b.classList.toggle('ring-emoji',!!item.emoji);if(!item.emoji)b.append(svg);b.append(label);
   // Pointer taps are dispatched once on release; keyboard/programmatic activation remains native.
   b.addEventListener('click',e=>{if(e.detail===0&&!drag)activate(item.id);});
   wheel.append(b);buttons.push(b);
  }
  const step=360/Math.max(1,entries.length),inset=Math.min(2.5,step*.06);
  entries.forEach((item,i)=>{const angle=-90+i*step,shape=wedge(angle-step/2+inset,angle+step/2-inset,item.active?130:125);
   paths[i].classList.toggle('active',!!item.active);paths[i].classList.toggle('disabled',!!item.disabled);lips[i].setAttribute('d',shape);paths[i].setAttribute('d',shape);});
  render();
  // A restrained catalogue morph; the wheel remains anchored to the same left edge.
  if(!reduced()&&dialog.open){wheel.classList.remove('ring-catalog-enter');void wheel.offsetWidth;wheel.classList.add('ring-catalog-enter');}
 }
 function render(){
  const step=360/Math.max(1,entries.length);
  rotor.style.transform='rotate('+rotation+'deg)';
  // No path regeneration, no left/top writes or forced layout during motion.
  entries.forEach((item,i)=>{const angle=-90+i*step+rotation,rad=angle*Math.PI/180;
   const x=86*Math.cos(rad)/280,y=86*Math.sin(rad)/280;
   let labelAngle=delta(angle,0);if(labelAngle>90)labelAngle-=180;else if(labelAngle<-90)labelAngle+=180;
   buttons[i].style.setProperty('--ring-x',x.toFixed(6));buttons[i].style.setProperty('--ring-y',y.toFixed(6));
   if(entries.length>8){buttons[i].style.setProperty('--ring-label-angle',labelAngle+'deg');buttons[i].style.setProperty('--ring-label-unrotate',(-labelAngle)+'deg');}
  });
  const selected=drag?.moved&&entries.length?sectorIndex(-90,rotation,entries.length):-1;
  if(selected!==highlight){paths[highlight]?.classList.remove('ring-detent');paths[selected]?.classList.add('ring-detent');highlight=selected;}
 }
 function queueRender(){
  if(!paintFrame)paintFrame=requestAnimationFrame(()=>{paintFrame=0;render();});
 }
 function animateTo(target,duration=250){
  cancelAnimationFrame(anim);cancelAnimationFrame(paintFrame);paintFrame=0;const start=rotation,d=target-start,t0=performance.now(),token=++epoch;
  if(reduced()||Math.abs(d)<.01){rotation=target;render();return;}
  const frame=t=>{if(token!==epoch)return;const u=Math.min(1,(t-t0)/duration);rotation=start+d*(1-Math.pow(1-u,3));render();if(u<1)anim=requestAnimationFrame(frame);};
  anim=requestAnimationFrame(frame);
 }
 function activate(key){
  if(!dialog.open||closing)return;touch();
  const item=entries.find(x=>x.id===key);if(!item||item.disabled)return;
  if(!level){trail=[{level:null,page:0,rotation}];buildCatalog({id:key,label:item.label,items:groups[key]});center.focus({preventScroll:true});return;}
  if(item.children){trail.push({level,page,rotation});buildCatalog({id:item.id,label:item.label,items:item.children});center.focus({preventScroll:true});return;}
  if(item.more){buildCatalog(level,page+1);center.focus({preventScroll:true});return;}
  // Complete the action only after the island retracts, so other modal controls can open.
  close(false,item.run);
 }
 function touch(){
  launch.classList.remove('ring-idle');clearTimeout(idleTimer);
  idleTimer=setTimeout(()=>{if(drag){touch();return;}close();},IDLE);
 }
 function close(immediate=false,action=null){
  if(action&&!pendingAction)pendingAction=action;
  clearTimeout(idleTimer);clearTimeout(closeTimer);cancelAnimationFrame(anim);cancelAnimationFrame(paintFrame);paintFrame=0;epoch++;const held=drag;drag=null;if(held&&wheel.hasPointerCapture(held.id))wheel.releasePointerCapture(held.id);
  if(!dialog.open)return;
  const finish=()=>{const run=pendingAction;pendingAction=null;closing=false;dialog.classList.remove('ring-closing');if(dialog.open)dialog.close();launch.setAttribute('aria-expanded','false');launch.classList.add('ring-idle');trail=[];buildCatalog(null);if(typeof run==='function')run();};
  if(immediate||reduced()){finish();return;}
  closing=true;dialog.classList.add('ring-closing');closeTimer=setTimeout(finish,275);
 }
 function pointAngle(e,r=wheel.getBoundingClientRect()){return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI;}
 function pointKey(e,r=wheel.getBoundingClientRect()){
  const btn=e.target.closest('[data-ring-group],[data-ring-action]');if(btn)return btn.dataset.ringGroup||btn.dataset.ringAction;
  const distance=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  if(distance<r.width*.17||distance>r.width*.49||!entries.length)return null;
  return entries[sectorIndex(pointAngle(e,r),rotation,entries.length)]?.id;
 }
 wheel.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.target.closest('.ring-center')||closing||drag)return;
  touch();cancelAnimationFrame(anim);cancelAnimationFrame(paintFrame);paintFrame=0;epoch++;blockClickUntil=0;sound.prepare();
  // Capture on the wheel immediately, even if the gesture starts on a moving button.
  // The transfer of implicit touch capture from a child must not end the gesture.
  const r=wheel.getBoundingClientRect(),a=pointAngle(e,r);
  drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,rect:r,angle:a,moved:false,slot:detentSlot(rotation,entries.length),key:pointKey(e,r),startRotation:rotation,travel:0,lastTime:performance.now(),velocity:0};
  try{wheel.setPointerCapture(e.pointerId);}catch(_){}
 });
 wheel.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const a=pointAngle(e,drag.rect),d=delta(a,drag.angle),now=performance.now(),dt=now-drag.lastTime;
  drag.travel+=d;drag.angle=a;drag.lastTime=now;
  if(dt>0)drag.velocity=dt>100?d/dt:drag.velocity*.55+(d/dt)*.45;
  if(!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>4)drag.moved=true;
  if(!drag.moved)return;
  if(e.cancelable)e.preventDefault();
  rotation=drag.startRotation+drag.travel;
  const slot=detentSlot(rotation,entries.length);if(slot!==drag.slot){drag.slot=slot;sound.tick();}
  queueRender();
 });
 function release(e,cancelled=false){
  if(!drag||drag.id!==e.pointerId)return;
  const d=drag;drag=null;if(wheel.hasPointerCapture(e.pointerId))wheel.releasePointerCapture(e.pointerId);touch();
  blockClickUntil=performance.now()+300;
  if(d.moved||cancelled){
   const step=360/Math.max(1,entries.length);
   // A quick flick continues briefly in its own direction; a slow drag snaps locally.
   const flick=!cancelled&&!reduced()&&performance.now()-d.lastTime<90?Math.max(-120,Math.min(120,d.velocity*95)):0;
   animateTo(Math.round((rotation+flick)/step)*step,Math.abs(flick)>20?380:180);return;
  }
  if(d.key)activate(d.key);
 }
 wheel.addEventListener('pointerup',e=>release(e));wheel.addEventListener('pointercancel',e=>release(e,true));
 wheel.addEventListener('lostpointercapture',e=>{if(e.target===wheel&&drag)release(e,true);});
 launch.addEventListener('click',()=>{if(!media.matches)return;if(dialog.open){close();return;}sound.prepare();anchor();onOpen?.();trail=[];blockClickUntil=0;buildCatalog(null);closing=false;dialog.show();launch.setAttribute('aria-expanded','true');touch();center.focus({preventScroll:true});});
 function goBack(){if(closing)return;touch();const prev=trail.pop();buildCatalog(prev?.level||null,prev?.page||0,prev?.rotation||0);center.focus({preventScroll:true});}
 back.addEventListener('click',goBack);
 center.addEventListener('click',()=>{if(closing)return;if(level?.id==='radar'){close(false,radarMain);return;}if(level)goBack();else close();});
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 dialog.addEventListener('close',()=>{launch.setAttribute('aria-expanded','false');clearTimeout(idleTimer);launch.classList.add('ring-idle');});
 dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
 // Non-modal: the transparent surrounding page is never a modal hit area.
 // Leaving the square closes the ring without swallowing the chart gesture.
 document.addEventListener('pointerdown',e=>{blockClickUntil=0;if(dialog.open&&!dialog.contains(e.target)&&!launch.contains(e.target))close(true);},true);
 // A native compatibility click may be retargeted to the newly revealed menu
 // after our pointerup already activated it. Never invoke a second control.
 document.addEventListener('click',e=>{if(e.detail>0&&performance.now()<blockClickUntil){blockClickUntil=0;e.preventDefault();e.stopImmediatePropagation();}},true);
 document.addEventListener('keydown',e=>{if(dialog.open&&e.key==='Escape'){e.preventDefault();close();}},true);
 media.addEventListener('change',()=>{placeTime();if(!media.matches)close(true);else anchor();});
 buildCatalog(null);launch.classList.add('ring-idle');
 return {close};
}
root.PusulaMobileRing={enabled,mount,sectors:visibleSectors,wedge,catalogPage,sectorIndex,delta,detentSlot,makeDetentSound};
})(globalThis);

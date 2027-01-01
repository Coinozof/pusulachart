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
// Show all 15 Radar cards together. Other catalogues keep 13 compact slices.
function catalogPage(items,page,group){
 const pages=items.length>(group==='radar'?15:13)?Math.ceil(items.length/12):1;
 const index=((page%pages)+pages)%pages;
 return {pages,index,items:pages===1?items:items.slice(index*12,index*12+12).concat({id:'more',label:'Diğer '+(index+1)+'/'+pages,more:true})};
}
// Keep dense drawing labels legible across Safari fonts; full names remain accessible.
const drawingShort={forecast:'Tahmin',longpos:'Uzun poz.',shortpos:'Kısa poz.',fibretr:'Fib düzelt.',fivezero:'5-0',arrowshape:'Ok işareti',fibext:'Fib uzatma',fibtimezone:'Fib zaman',fibfan:'Fib fanı',fibtrendtime:'Fib trend zamanı',fibarcs:'Fib yayları',fibcircle:'Fib çemberi',gannsqfixed:'Sabit Gann',modschiff:'Mod. Schiff',insidepitchfork:'İç dirgen',regression:'Reg. trendi',crossline:'Kesişim',extended:'Uzun çizgi',cyclelines:'Döngü çizgisi',timecycles:'Zaman döngüsü',anchoredvwap:'Ankraj VWAP',frvp:'Sabit hacim',avp:'Çapalı hacim',datepricerange:'Tarih & fiyat',barspattern:'Çubuk deseni',ghostfeed:'Hayalet mum',arrowup:'Yukarı ok',arrowdown:'Aşağı ok',rotrect:'Eğik dörtgen',doublecurve:'Çift eğri',callout:'Açıklama',pricelabel:'Fiyat etiketi',elliottwxyxz:'Elliott üçlü',elliott3:'Elliott ABC',elliotttri:'Elliott üçgen',threedrives:'Üç basamak',deepcrab:'Derin yengeç',broadening:'Geniş üçgen',asctriangle:'Yükselen üçgen',desctriangle:'Alçalan üçgen',triangleptn:'Simetrik üçgen'};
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
const glyphs={
 line:'M5 17 17 5M3 17h4v4H3zm14-14h4v4h-4z',
 fib:'M4 4h16M4 8h16M4 14h16M4 20h16M4 20 20 4',
 tools:'M3 5h18M3 12h18M3 19h18M8 3v4M16 10v4M10 17v4',
 draw:'m4 16 13-13 4 4L8 20l-5 1zM14 6l4 4M5 16l3 3',
 radar:'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 8-8m-3 0h3v3',
 trade:'M7 20V4m-4 4 4-4 4 4M17 4v16m-4-4 4 4 4-4',
 flow:'M5 4h12v16H5zM17 8h4v12h-4M8 8h6M8 12h6M8 16h4',
 scale:'M5 3v17h16M8 15l4-5 3 2 6-7M3 6h4M3 11h4',
 settings:'M9 4 10 2h4l1 2 2 1 2-.2 2 3.6-1.4 2V14l1.4 2-2 3.3-2.5-.3-1.5 1-1 2h-4l-1-2-2-1-2 .3L3 16l1.4-2v-4L3 8l2-3.2L7 5zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 compass:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M17 6l-3 8-7 4 3-8zM10 10l4 4',
 order:'M6 3h12v18H6zM9 9h6M12 6v6m-3 4h6',
 normal:'M4 3v17h17M8 16 20 4M4 8h2M4 14h2',
 log:'M4 3v17h17M8 16Q17 16 20 4',
 back:'M20 12H4m7-7-7 7 7 7',
 star:'m12 2 3 6.5 7 .8-5.1 5 1.3 7L12 18l-6.2 3.3 1.3-7-5.1-5 7-.8z',
 magnet:'M4 4h5v9a3 3 0 0 0 6 0V4h5v9a8 8 0 1 1-16 0zM4 8h5m6 0h5',
 eye:'M2 12Q12 -3 22 12 12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 ruler:'m3 15 12-12 6 6-12 12zM6 12l3 3m0-6 2 2m1-5 3 3',
 journal:'M4 4h14v16H4zM7 8h8M7 12h8M7 16h5M18 7h3v10h-3',
 grid:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
 candle:'M6 2v20m-3-6h6V7H3zM17 2v20m-3-4h6V6h-6z',
 layer:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
 moon:'M21 14A9 9 0 1 1 10 3Q7 16 21 14z',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
 play:'M7 4v16l13-8z',
 text:'M4 7V4h16v3M12 4v16m-4 0h8',
 bot:'M5 7h14q2 0 2 2v8q0 2-2 2H5q-2 0-2-2V9q0-2 2-2M12 7V3m-1 0h2M8 11v2m8-2v2m-6 3h4',
 bell:'M5 17q2-3 2-9a5 5 0 0 1 10 0q0 6 2 9zM10 20q2 3 4 0',
 undo:'M10 5 3 12l7 7M3 12h11q7 0 7 7',
 redo:'M14 5l7 7-7 7m7-7H10q-7 0-7 7'
};

const glyph=name=>'<path d="'+glyphs[name]+'"/>';
const compactNames={drawing:'Araçlar','draw-group-fav':'Favoriler',visibility:'Gizle','trade-open':'Emir','trade-journal':'Günlük',journal:'Günlük',
 social:'Sosyal',pulse:'Piyasa',agents:'Araştırma',world:'Dünya',watchlist:'İzleme',normal:'Normal',log:'Log','scale-settings':'Ayarlar',
 'chart-settings':'Grafik',save:'Kaydet',split:'Yerleşim',ctype:'Grafik türü',replay:'Tekrar',layers:'Nesneler',pine:'Pine'};
const iconKeys={
 'draw-group-fav':'star','draw-group-lines':'line','draw-group-fib':'fib','draw-group-gann':'grid',
 'draw-group-elliott':'flow','draw-group-harmonic':'draw','draw-group-formation':'scale',
 'draw-group-forecast':'candle','draw-group-shapes':'layer','draw-group-text':'text','draw-group-cursor':'compass',
 'draw-group-emoji':'star','draw-group-actions':'trade',
 'trade-open':'order','trade-journal':'journal','scale-settings':'settings',measure:'ruler',visibility:'eye',indicator:'tools',library:'layer',themes:'moon','chart-settings':'candle',profile:'bot',save:'journal',split:'grid',ctype:'scale',replay:'play',layers:'layer',pine:'text',alerts:'bell'};
function iconFor(item){
 const key=iconKeys[item.id]||item.id.split('-')[0];
 return item.icon||(glyphs[key]?glyph(key):actionIcons[item.id]||glyph('grid'));
}
const rad=Math.PI/180,point=(a,r)=>[123+Math.cos(a*rad)*r,123+Math.sin(a*rad)*r],clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const FAN_SCALE=.75,FAN_IN=129,FAN_OUT=187;
const fanEdge=FAN_IN+(FAN_OUT-FAN_IN)*FAN_SCALE;
const el=(tag,attributes={})=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attributes))e.setAttribute(k,v);return e};
const draw=(r,a)=>point(a,r).map(v=>v.toFixed(2)).join(',');
function blade(a,b,small,big){
 const corner=Math.min(7,(b-a)*rad*small*.27,(big-small)*.28);
 const t=corner/small/rad,u=corner/big/rad;
 return 'M'+draw(big,a+u)+'A'+big+' '+big+' 0 '+(b-a-2*u>180?1:0)+' 1 '+draw(big,b-u)+'Q'+draw(big,b)+' '+draw(big-corner,b)+'L'+draw(small+corner,b)+'Q'+draw(small,b)+' '+draw(small,b-t)+'A'+small+' '+small+' 0 '+(b-a-2*t>180?1:0)+' 0 '+draw(small,a+t)+'Q'+draw(small,a)+' '+draw(small+corner,a)+'L'+draw(big-corner,a)+'Q'+draw(big,a)+' '+draw(big,a+u)+'Z'
}
function positionDot(el,a,r){const [x,y]=point(a,r);el.setAttribute('cx',x);el.setAttribute('cy',y)}
function fanLayout(direction,count){
 // The wheel never turns to fit its children. Bend only the fan towards free space.
 // Shrink each surface uniformly about its inner edge. Re-space centres to
 // maintain narrow, even gaps and fit up to seven children inside the safe arc.
 const span=Math.min(152/count,Math.min(34,112/Math.min(4,count))*FAN_SCALE*1.055),from=-45+delta(direction,-45);
 const middle=clamp(from,-123+span*count/2,33-span*count/2);
 const angles=Array.from({length:count},(_,i)=>middle+(i-(count-1)/2)*span);
 const near=angles.reduce((best,v,i)=>Math.abs(from-v)<Math.abs(from-angles[best])?i:best,0);
 const to=angles[near],sign=to>=from?1:0;
 const radius=a=>{const t=clamp((Math.max(Math.sin(a*rad),-Math.cos(a*rad))-.66)/.34,0,1);return 120-12*t*t*(3-2*t)};
 const pieces=Math.max(2,Math.ceil(Math.abs(to-from)/3));
 const route=Array.from({length:pieces+1},(_,i)=>{const a=from+(to-from)*i/pieces;return (i?'L':'M')+draw(radius(a),a)}).join('')+'L'+draw(126,to);
 return {angles,from,to,span,near,route,entry:radius(from),sign}
}

function lens(mid,step,focus,intensity,dense){
 // The same smooth warp for both sides of a blade; positive derivative even at the seam.
 const bend=a=>a+intensity*((dense?.612:.718)*Math.sin((a-focus)*rad)+.084*Math.sin(2*(a-focus)*rad))/rad;
 const start=bend(mid-step/2),end=bend(mid+step/2),strength=(1+Math.cos((mid-focus)*rad))*.5;
 return {angle:(start+end)/2,width:end-start,inner:55+intensity*(4.2-6*strength),outer:107.5+intensity*(14*strength-13.5)};
}
function mount({launch,dialog,groups,onOpen,media=matchMedia('(max-width:767px)')}){
 if(!launch||!dialog)return null;
 const wheel=dialog.querySelector('.ring-wheel'),center=dialog.querySelector('.ring-center'),title=dialog.querySelector('.ring-title'),centerHint=center.querySelector('span');
 const bg=wheel.querySelector('svg'),defs=bg.querySelector('defs');

 const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 const rotor=el('svg',{class:'ring-rotor',viewBox:'0 0 246 246','aria-hidden':'true'});
 const projection=el('svg',{class:'ring-projection',viewBox:'0 0 246 246','aria-hidden':'true'});
 defs.querySelector('#pcRingSectorGradient').remove();
 defs.insertAdjacentHTML('afterbegin',`<linearGradient id="pcRingSectorGradient" x1=".26" y1="0" x2=".58" y2="1"><stop stop-color="var(--ring-highlight)"/><stop offset=".18" stop-color="var(--ring-button)"/><stop offset=".69" stop-color="var(--ring-button)"/><stop offset=".94" stop-color="var(--ring-lowlight)"/><stop offset="1" stop-color="var(--ring-button)"/></linearGradient>
      <linearGradient id="pcRingRimlight" x1=".35" y1=".015" x2=".68" y2=".98"><stop stop-color="var(--ring-glint)"/><stop offset=".19" stop-color="var(--ring-highlight)"/><stop offset=".5" stop-color="var(--ring-button)"/><stop offset=".92" stop-color="var(--ring-ridge)"/><stop offset="1" stop-color="var(--ring-lowlight)"/></linearGradient>
      <linearGradient id="pcRingCrest" x1=".37" y1="0" x2=".56" y2="1"><stop stop-color="#fff" stop-opacity=".44"/><stop offset=".35" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="var(--ring-cast)" stop-opacity=".74"/></linearGradient>
      <linearGradient id="pcRingGraphite" x2=".84" y2="1"><stop stop-color="#414b5b"/><stop offset=".58" stop-color="#1d242e"/><stop offset="1" stop-color="#0c121a"/></linearGradient>
      <linearGradient id="pcRingEdge" gradientUnits="userSpaceOnUse" x1="20" y1="50" x2="228" y2="170"><stop stop-color="#ffc07f"/><stop offset=".25" stop-color="#fb883b"/><stop offset=".43" stop-color="#ffdfa4"/><stop offset=".54" stop-color="#dcf9ff"/><stop offset=".68" stop-color="#4fc6ff"/><stop offset="1" stop-color="#3164ef"/><animateTransform attributeName="gradientTransform" type="rotate" from="0 123 123" to="360 123 123" dur="4s" repeatCount="indefinite"/></linearGradient>
      <filter id="pcRingBlur" x="-36%" y="-36%" width="172%" height="172%"><feGaussianBlur stdDeviation="2.5"/></filter>`);
 if(reduced())defs.querySelector('animateTransform')?.remove();
 bg.setAttribute('viewBox','0 0 246 246');bg.replaceChildren(defs);
 const ticks=el('g'),tether=el('g',{class:'ring-tether'}),fan=el('g');
 const trails=['ring-trail-shine','ring-trail'].map(name=>el('path',{class:name,pathLength:1}));
 const anchorDot=el('circle',{r:2.3}),endDot=el('circle',{r:1.8});
 tether.append(...trails,anchorDot,endDot);projection.append(tether,fan);
 bg.append(ticks);
 for(let i=0;i<72;i++){
  const a=i*5,[x,y]=point(a,i%6?117:114),[X,Y]=point(a,121);
  ticks.append(el('line',{x1:x,y1:y,x2:X,y2:Y,stroke:i===54?'var(--ring-mark)':'var(--ring-rim)','stroke-linecap':'round','stroke-width':i===54?2.4:i%6?.72:1.3,opacity:i%6?.6:1}));
 }
 wheel.insertBefore(rotor,center);wheel.insertBefore(projection,center);
 const hubIcon=el('svg',{viewBox:'0 0 24 24','aria-hidden':'true',class:'ring-hub-icon'});center.prepend(hubIcon);
 // The button retains its native action and accessible name. Its description
 // changes with the current menu and never participates in gesture hit-testing.
 const btcHub=document.createElement('span');btcHub.id='pcRingBtcHub';btcHub.className='ring-market-hub ring-btc-hub';
 btcHub.innerHTML='<span class="ring-hub-kicker">BTC</span><strong class="ring-hub-value" data-hub-btc-value>—</strong><span class="ring-hub-note" data-hub-btc-note>Veri bekleniyor</span>';
 const pnlHub=document.createElement('span');pnlHub.id='pcRingPnlHub';pnlHub.className='ring-market-hub ring-pnl-hub';
 pnlHub.innerHTML='<span class="ring-hub-kicker">K/Z · USDT</span><span class="ring-pnl-row"><span>Kapalı</span><strong class="ring-hub-value" data-hub-closed>—</strong></span><span class="ring-pnl-row"><span>Açık</span><strong class="ring-hub-value" data-hub-open>—</strong></span><span class="ring-pnl-context" data-hub-pnl-context>03:00 · Bekleniyor</span><span class="ring-pnl-note" data-hub-pnl-note hidden></span>';
 btcHub.hidden=pnlHub.hidden=true;center.append(btcHub,pnlHub);
 const btcValue=btcHub.querySelector('[data-hub-btc-value]'),btcNote=btcHub.querySelector('[data-hub-btc-note]');
 const pnlClosed=pnlHub.querySelector('[data-hub-closed]'),pnlOpen=pnlHub.querySelector('[data-hub-open]'),pnlContext=pnlHub.querySelector('[data-hub-pnl-context]'),pnlNote=pnlHub.querySelector('[data-hub-pnl-note]');

 let materials=[];
 function tintSurface(path,tone,weight){
  const gradient=document.createElementNS(NS,'linearGradient'),id='pcRingTint'+materials.length;gradient.id=id;gradient.setAttribute('x2','1');gradient.setAttribute('y2','1');
  for(const [offset,base] of [[0,'--ring-highlight'],[.37,'--ring-button'],[1,'--ring-lowlight']]){const stop=document.createElementNS(NS,'stop');stop.setAttribute('offset',offset);stop.style.setProperty('stop-color','color-mix(in srgb,'+tone+' '+weight+'%,var('+base+'))');stop.style.setProperty('stop-opacity','var(--ring-sector-opacity)');gradient.append(stop);}
  defs.append(gradient);materials.push(gradient);path.style.setProperty('--ring-tinted-material','url(#'+id+')');
 }
 // Anchor to the real symbol bar height instead of assuming the browser's safe-area geometry.
 const symbolBar=document.getElementById('pcMobChartBar'),tfButton=document.getElementById('pcMobTfBtn'),symbolPill=symbolBar?.querySelector('.mob-sym-pill');
 const trimFields=['background-color','background-image','border-color','border-width','border-style','box-shadow','color'];
 const nativeTrim=Object.fromEntries(trimFields.map(k=>[k,[tfButton?.style.getPropertyValue(k)||'',tfButton?.style.getPropertyPriority(k)||'']]));
 // Keep the native time selector (favorite tap and long-press editor) intact.
 function placeTime(){if(!tfButton||!symbolPill)return;if(media.matches){if(tfButton.parentElement!==symbolBar||tfButton.nextElementSibling!==symbolPill)symbolBar.insertBefore(tfButton,symbolPill);if(launch.parentElement!==symbolBar||launch.nextElementSibling!==tfButton)symbolBar.insertBefore(launch,tfButton);}else {if(tfButton.parentElement!==symbolPill)symbolPill.append(tfButton);for(const [k,[v,priority]] of Object.entries(nativeTrim))v?tfButton.style.setProperty(k,v,priority):tfButton.style.removeProperty(k);}}
 const originalDraw=groups.draw,originalRadar=groups.radar;
 groups.draw=()=>{const items=originalDraw?.()||[],drawing=items.find(x=>x.id==='drawing'),favorite=drawing?.children?.().find(x=>x.id==='draw-group-fav');
   return [...(drawing?[drawing]:[]),...(favorite?[{...favorite,id:'drawing-favorites',label:'Favoriler',favorite:true,icon:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>'}]:[]),...items.filter(x=>x.id!=='drawing')];};
 const radarMain=()=>originalRadar?.().find(x=>x.id==='radar-open')?.run?.();
 function openBot(card,gear){radarMain();requestAnimationFrame(()=>{const key=card.querySelector('[data-unified-bot]')?.dataset.unifiedBot;
   const unified=key&&root.PusulaBotSettingsView?.openRadar?.(key);
   if(unified)return;
   if(gear.getAttribute('aria-expanded')!=='true')gear.click();
   // A visible gear alone doesn't guarantee the settings are visible in a half-height sheet.
   requestAnimationFrame(()=>{if(media.matches&&card.getClientRects().length)card.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'});});
  });}
 groups.radar=()=>[...document.querySelectorAll('#scBotRows .radar-bot')].flatMap((card,i)=>{
   const gear=card.querySelector('.research-bot-settings'),name=card.querySelector('.radar-bot-name')?.textContent?.trim();
   if(!gear||gear.disabled||!name||card.hidden)return [];
   const id=card.dataset.researchBot||card.dataset.radarBot||card.id||gear.id||String(i),emblem=card.querySelector('.radar-bot-emblem svg');
   const style=getComputedStyle(card),key=card.querySelector('[data-unified-bot]')?.dataset.unifiedBot||card.dataset.researchBot||({'AVWAP-3X':'avwap','CZF MTF':'czf'}[card.dataset.radarBot]);
   const tone=style.getPropertyValue('--bot-card-head').trim()||root.PusulaBotSettingsView?.cardPaletteColor?.(key)||getComputedStyle(card.querySelector('.radar-bot-head')||card).backgroundColor;
   return [{id:'radar-bot-'+id,label:name.replace(/ Bot$/,'').replace('AVWAP-3XG','AVWAP').replace(/^(?:REV|RBB)-CZF$/,'RBB').replace('Fractal Ultra Pro','Fractal').replace('APEX Kill Zone','APEX').replace('ICT Senior','Senior').replace('Alfa + ICT Hibrit','Alfa+ICT').replace('Sniper SMC','Sniper').replace('STAR Senaryo','STAR').replace('BAKOME Scalper','BAKOME').replace('Darula ICT-EA','Darula'),fullLabel:name,tone,icon:emblem?.innerHTML||actionIcons['radar-open'],run:()=>openBot(card,gear),active:card.dataset.pcSummaryPhase==='active'}];});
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
   const painted={color:'var(--mx-ink,var(--ring-panel-ink))','background-color':c.backgroundColor,'background-image':c.backgroundImage,'border-color':c.borderTopColor,'border-width':c.borderTopWidth,'border-style':c.borderTopStyle,'box-shadow':c.boxShadow};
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

 launch.querySelector('.ring-orb').innerHTML=`<span class="grip" aria-hidden="true"></span>
    <svg class="ring-rose" viewBox="0 0 246 246" aria-hidden="true">
     <defs>
       <linearGradient id="pcRingMiniEdge" gradientUnits="userSpaceOnUse" x1="20" y1="50" x2="228" y2="170"><stop stop-color="#ffc07f"/><stop offset=".25" stop-color="#fb883b"/><stop offset=".43" stop-color="#ffdfa4"/><stop offset=".54" stop-color="#dcf9ff"/><stop offset=".68" stop-color="#4fc6ff"/><stop offset="1" stop-color="#3164ef"/></linearGradient>
       <linearGradient id="pcRingCrown" x1=".11" x2=".91" y1="0" y2="1"><stop stop-color="#fff"/><stop offset=".26" stop-color="#a6bdd1"/><stop offset=".49" stop-color="#566576"/><stop offset=".72" stop-color="#edf3fa"/><stop offset="1" stop-color="#83919e"/></linearGradient>
       <linearGradient id="pcRingTooth" x1=".32" x2=".5" y1="0" y2="1"><stop stop-color="#f5fbff"/><stop offset=".6" stop-color="#b7c9d8"/><stop offset="1" stop-color="#7b90a4"/></linearGradient>
       <linearGradient id="pcRingLit" x1=".12" x2=".86" y1="0" y2=".96"><stop stop-color="#fff5d2"/><stop offset=".72" stop-color="#ffb05c"/><stop offset="1" stop-color="#ff7f35"/></linearGradient>
       <radialGradient id="pcRingCore" cx=".44" cy=".36" r=".62"><stop stop-color="#425164"/><stop offset="1" stop-color="#101723"/></radialGradient>
     </defs>
     <circle cx="123" cy="123" r="119" fill="url(#pcRingCrown)"/>
     <circle cx="123" cy="123" r="112" fill="#0c1520"/>
     <circle class="light-track" cx="123" cy="123" r="106" fill="none" stroke="url(#pcRingMiniEdge)" stroke-width="7"/>
     <g id="pcRingMiniblades"></g>
     <circle cx="123" cy="123" r="61" fill="url(#pcRingCore)" stroke="#697d93" stroke-width="3"/>
     <g id="pcRingNeedle" class="pc-compass-needle">
       <path d="M123 64 145 123 123 115 101 123Z" fill="url(#pcRingLit)"/>
       <path d="M123 182 145 123 123 132 101 123Z" fill="#62caff"/>
       <path d="M123 64 101 123 123 115ZM123 132 145 123 123 182Z" fill="#fff" opacity=".54"/>
       <circle cx="123" cy="123" r="12" fill="url(#pcRingCrown)" stroke="#101723" stroke-width="4"/>
     </g>
    </svg>
    <span class="grip" aria-hidden="true"></span>`;
 const mini=launch.querySelector('#pcRingMiniblades'),needle=launch.querySelector('#pcRingNeedle'),miniTiles=[];
 for(let i=0;i<7;i++){
  const mid=-90+i*360/7,cell=el('path',{d:blade(mid-22.8,mid+22.8,68,98)});
  miniTiles.push(cell);mini.append(cell);
 }
 launch.style.setProperty('background','transparent','important');launch.style.setProperty('box-shadow','none','important');launch.style.setProperty('border','0','important');
 center.style.setProperty('color','var(--ring-panel-ink)','important');
 center.style.setProperty('background','var(--ring-center-material)','important');
 center.style.setProperty('border-radius','50%','important');
 center.style.setProperty('box-shadow','var(--ring-hub-shadow)','important');
 if(root.ResizeObserver&&symbolBar)new ResizeObserver(anchor).observe(symbolBar);
 root.addEventListener('resize',anchor);root.visualViewport?.addEventListener('resize',anchor);
 requestAnimationFrame(anchor);
 let level=null,trail=[],entries=[],cells=[],outer=[],layout=null,rotation=0,drag=null,page=0,anim=0,idleTimer=0,closeTimer=0,closing=false,epoch=0,pendingAction=null,suppressClick=false,paintFrame=0;
 let focus=-90,target=-90,intensity=0,picked=-1,hover=-1,previous=0,pressDelay=0,hoverTimer=0;
 const sound=makeDetentSound(root.AudioContext||root.webkitAudioContext);root.addEventListener('pagehide',sound.close);
 const step=()=>360/Math.max(1,entries.length);
 const resting=()=>level?.id==='radar'?'Bot ana panelini aç':level?'Ana kataloğa dön':'Halka menüsünü kapat';
 let btcObserver=null,hubTimer=0;
 const btcFreshMs=120000;
 const exactPnl=new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2,signDisplay:'exceptZero'});
 const compactPnl=new Intl.NumberFormat('tr-TR',{notation:'compact',maximumFractionDigits:1,signDisplay:'exceptZero'});
 const hubEvents=['pusula-spot-paper-state','pusula-alfa-paper-state','pusula-avwap-paper-state','pusula-paper-account-ready'];
 const isOpenHub=mode=>dialog.open&&!closing&&dialog.dataset.hub===mode;
 const hubText=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
 const hubTone=(node,tone)=>{if(node.dataset.tone!==tone)node.dataset.tone=tone;};
 // Copy the existing desktop AI Modu headline and its timestamp. Do not
 // calculate another score, call the feed, or turn missing BTC data into zero.
 function updateBtcHub(){
  if(!isOpenHub('btc'))return;
  clearTimeout(hubTimer);hubTimer=0;
  const source=document.getElementById('pcRadarAiBtc'),headline=source?.textContent?.trim()||'';
  const at=Number(source?.dataset.quoteReceivedAt),now=Date.now(),age=now-at;
  const valid=/^BTC [+-−]?[0-9.,]+%$/.test(headline)&&Number.isFinite(at)&&at>0&&age>=0;
  const fresh=valid&&age<btcFreshMs;
  const mood=source?.title||'',summary=mood?mood.charAt(0).toLocaleUpperCase('tr-TR')+mood.slice(1):'Fiyat değişimi';
  const value=valid?headline.slice(4):'—',note=valid?(fresh?summary:'Son veri · '+mood):'Veri bekleniyor';
  hubText(btcValue,value);hubText(btcNote,note);
  hubTone(btcValue,fresh&&['up','down'].includes(source.dataset.tone)?source.dataset.tone:'');
  btcHub.dataset.status=fresh?'ready':valid?'stale':'missing';
  btcHub.title='AI Modu · BTC fiyat değişimi '+value+' · '+note+(valid?' · Son veri alımı: '+new Date(at).toLocaleString('tr-TR'):'');
  if(fresh)hubTimer=setTimeout(updateBtcHub,btcFreshMs-age+1);
 }
 function pnlField(node,value){
  const valid=typeof value==='number'&&Number.isFinite(value);
  const full=valid?exactPnl.format(value):'—';
  const shown=valid&&Math.abs(value)>=10000?compactPnl.format(value):full;
  hubText(node,shown);hubTone(node,valid&&Math.abs(value)>=.005?value>0?'up':'down':'');
  node.title=valid?full+' USDT':'Veri yok';
  node.setAttribute('aria-label',node.title);
  return full;
 }
 const sourceLabels={range:'GERAR-CZF',obvx:'OBV-X',rev:'RBB',avwap:'AVWAP',czf:'CZF',alfa:'Alfa',ict:'ICT',senior:'Senior',
  hybrid:'Alfa+ICT',sniper:'Sniper',star:'Star',bakome:'BAKOME',darula:'Darula',apex:'APEX',fractal:'Fractal'};
 function updatePnlHub(){
  if(!isOpenHub('pnl'))return;
  let data=null;try{const api=root.PusulaWheelPnl;data=api?.readHub?.()??api?.readDetailed?.()??api?.read?.();}catch(_){}
  const field=(name,node,label)=>{
   const partial=data?.[name]==null&&Number.isFinite(data?.partial?.[name]);
   hubText(node.previousElementSibling,label+(partial?' · Kısmi':''));
   const amount=pnlField(node,partial?data.partial[name]:data?.[name]);
   if(partial){node.title='Kısmi sonuç: '+amount+' USDT';node.setAttribute('aria-label',node.title);}
   return (partial?'kısmi ':'')+amount;
  };
  const closed=field('closed',pnlClosed,'Kapalı'),open=field('open',pnlOpen,'Açık');
  const count=Number.isInteger(data?.activeCount)&&data.activeCount>=0?data.activeCount:'—';
  const status=data?.status||(data?'ready':'loading');
  const notes={loading:'Bekleniyor',offline:'Çevrimdışı',unavailable:'Bağlantı yok',
    stale:'Eski veri',market:'Fiyat yok',incomplete:'Eksik veri'};
  const descriptions={loading:'Bot durumları doğrulanıyor.',offline:'Cihaz çevrimdışı; sonuç doğrulanmadı.',
    unavailable:'En az bir botun durumu doğrulanamadı.',stale:'En az bir botun bilgisi eski; gösterilen sonuç güncel olmayabilir.',
    market:'En az bir botun piyasa verisi yok; kapanan sonuç son doğrulanmış kayıtlara ait.',
    incomplete:'Eksik işlem bilgisi; doğrulanamayan değerler gösterilmiyor.'};
  const warning=notes[status]||'',known=count!=='—',sources=data?.issues||[];
  const names={loading:'bekliyor',waiting:'bekliyor',stale:'eski',market:'fiyat yok',unavailable:'bağlantı yok',incomplete:'eksik'};
  const details=sources.map(s=>(sourceLabels[s.key]||'Bot')+' '+names[s.reason]);
  // The last line is near the circular edge. Keep the full explanation
  // in the accessible description when a long bot name needs shortening.
  const lone=details.length===1?details[0].replace('bağlantı yok','yok'):'';
  const minimum=!known&&data?.confirmed>0;
  const context=known?count+' aktif':minimum?data.confirmed+'+ aktif':warning||'— aktif';
  const active=known?count+' aktif bot':minimum?'En az '+data.confirmed+' aktif bot':'Aktif bot sayısı doğrulanamadı';
  const caveat=(warning?' · '+descriptions[status]:'')+(details.length?' '+details.join(', '):'');
  const note=lone||(details.length>1&&minimum?details.length+' bot eksik':known?warning:'');
  hubText(pnlContext,'03:00 · '+context);
  pnlNote.hidden=!note;hubText(pnlNote,note);
  pnlHub.dataset.status=status;
  pnlContext.setAttribute('aria-label','03:00 Türkiye saati; '+active+caveat);
  pnlHub.title='03:00 TSİ sonrası kapanan K/Z '+closed+' USDT; açık K/Z '+open+' USDT; '+active+caveat;
 }
 // The account already has read-only status APIs with a 15-second cadence.
 // Use them while the wheel is visible for all three cloud bots, without
 // waiting for an unrelated panel or for the next background heartbeat.
 const hubReads=new Map();let hubOwner=null;
 function refreshCloudStatus(){
  const account=root.PusulaAccountWorkspace;
  if(document.hidden||navigator.onLine===false)return;
  let owner=null;try{owner=account?.paperOwner?.()||null;}catch(_){return;}
  const now=Date.now();
  if(owner!==hubOwner){hubOwner=owner;hubReads.clear();}
  if(!owner)return;
  for(const [read,control]of [['readSpotState','spotControl'],['alfaCloudRead','alfaCloudControl'],['avwapCloudRead','avwapCloudControl']]){
   try{
    const snapshot=account[read]?.();
    if(!snapshot||snapshot.busy||now-(hubReads.get(read)||0)<15000||now-(snapshot.checkedAt||0)<15000)continue;
    hubReads.set(read,now);
    account[control]?.('status')?.catch?.(()=>{});
   }catch(_){}
  }
 }
 function pollPnlHub(){
  if(!isOpenHub('pnl'))return;
  hubTimer=0;
  updatePnlHub();refreshCloudStatus();
  hubTimer=setTimeout(pollPnlHub,2000);
 }
 // Requests notify both on start and on completion. Coalesce a burst into
 // its final state, never discard the last successful response for two seconds.
 let pnlFrame=0;
 function onPnlEvent(event){
  if(event.type==='pusula-paper-account-ready'){updatePnlHub();return;}
  if(isOpenHub('pnl')&&!pnlFrame)pnlFrame=requestAnimationFrame(()=>{pnlFrame=0;updatePnlHub();});
 }
 function resumePnlHub(){
  if(!isOpenHub('pnl')||document.hidden)return;
  clearTimeout(hubTimer);pollPnlHub();
 }
 function stopMarketHub(){
  if(pnlFrame)cancelAnimationFrame(pnlFrame);pnlFrame=0;
  document.removeEventListener('visibilitychange',resumePnlHub);
  for(const evt of ['pageshow','online','offline'])root.removeEventListener(evt,resumePnlHub);
  clearTimeout(hubTimer);hubTimer=0;btcObserver?.disconnect();btcObserver=null;
  for(const evt of hubEvents)root.removeEventListener(evt,onPnlEvent);
 }
 function startMarketHub(){
  stopMarketHub();
  if(isOpenHub('btc')){
   const source=document.getElementById('pcRadarAiBtc');
   if(source&&root.MutationObserver){btcObserver=new MutationObserver(updateBtcHub);btcObserver.observe(source,{attributes:true,attributeFilter:['title','data-tone','data-quote-received-at'],childList:true,characterData:true,subtree:true});}
   updateBtcHub();
  }else if(isOpenHub('pnl')){
   for(const evt of hubEvents)root.addEventListener(evt,onPnlEvent);
   document.addEventListener('visibilitychange',resumePnlHub);
   for(const evt of ['pageshow','online','offline'])root.addEventListener(evt,resumePnlHub);
   pollPnlHub();
  }
 }
 function syncHubMode(){
  const mode=layout?'menu':!level?'btc':level.id==='radar'?'pnl':'menu';
  if(dialog.dataset.hub===mode)return;
  dialog.dataset.hub=mode;btcHub.hidden=mode!=='btc';pnlHub.hidden=mode!=='pnl';
  if(mode==='menu')center.removeAttribute('aria-describedby');
  else center.setAttribute('aria-describedby',mode==='btc'?btcHub.id:pnlHub.id);
  startMarketHub();
 }
 function message(item,hint){
  if(dialog.dataset.hub!=='menu')return;
  const name=item?compactNames[item.id]||visibleLabel(item):level?.id==='radar'?'Botlar':level?.label||'Pusula';
  const text=hint||(level?.id==='radar'?'Ana panel':level?'Geri':'Kapat');
  const symbol=item?iconFor(item):glyph(level?.id==='radar'?'radar':level?'back':'compass');
  if(title.textContent!==name){title.textContent=name;title.classList.toggle('ring-long',name.length>13);}
  if(centerHint.textContent!==text)centerHint.textContent=text;
  if(hubIcon.dataset.key!==symbol){hubIcon.innerHTML=symbol;hubIcon.dataset.key=symbol;}
 }
 function showCompass(){
  mini.style.transform='rotate('+rotation+'deg)';
  const bearing=picked>=0?focus+90:31+rotation;
  needle.style.transform='rotate('+bearing+'deg)';
  const marker=((Math.round((bearing-rotation)*7/360)%7)+7)%7;
  miniTiles.forEach((e,i)=>e.classList.toggle('lit',i===marker));
 }
 function cell(item,index,external=false){
  const g=el('g',{class:'ring-cell'}),surface=external?el('g'):g;
  if(external){
   const a=layout.angles[index],h=layout.span/2,[x,y]=point(a,FAN_IN);
   const hit=el('path',{class:'ring-fan-hit',d:blade(a-h,a+h,123,fanEdge+6),'data-ring-slot':index});
   surface.setAttribute('transform','translate('+x+' '+y+') scale('+FAN_SCALE+') translate('+(-x)+' '+(-y)+')');
   g.append(hit,surface);
  }
  const path=el('path',{class:'ring-sector-path'}),lip=el('path',{class:'ring-sector-lip'}),glow=el('path',{class:'ring-glow'}),crest=el('path',{class:'ring-crest'});
  if(item.favorite){path.classList.add('ring-favorite-path');tintSurface(path,'var(--ring-favorite-fill)',28);}
  if(item.tone&&CSS.supports('color',item.tone)){path.classList.add('ring-bot-path');path.style.setProperty('--ring-bot-tint',item.tone);tintSurface(path,item.tone,35);}
  path.classList.toggle('active',!!item.active);path.classList.toggle('disabled',!!item.disabled);
  surface.append(lip,glow,path,crest);(external?fan:rotor).append(g);
  const b=document.createElement('button');b.type='button';b.className='ring-sector';b.dataset[level||external?'ringAction':'ringGroup']=item.id;
  b.setAttribute('aria-label',item.fullLabel||item.label);b.classList.toggle('ring-favorite',!!item.favorite);b.setAttribute('aria-pressed',String(!!item.active));b.disabled=!!item.disabled;
  b.classList.toggle('ring-satellite',external);
  if(!external&&(!level||item.children))b.setAttribute('aria-expanded','false');
  if(external&&item.children)b.setAttribute('aria-haspopup','true');
  const tint=item.favorite?'var(--ring-favorite-ink)':item.active?'var(--ring-active-ink)':'var(--ring-ink)';
  b.style.setProperty('color','var(--ring-key-ink,'+tint+')','important');
  for(const prop of ['background','box-shadow','border'])b.style.setProperty(prop,'none','important');
  const svg=el('svg',{viewBox:'0 0 24 24','aria-hidden':'true'});svg.innerHTML=iconFor(item);
  const label=document.createElement('span');label.textContent=compactNames[item.id]||visibleLabel(item);b.title=item.fullLabel||item.label;
  b.classList.toggle('ring-emoji',!!item.emoji);if(!item.emoji)b.append(svg);b.append(label);
  b.addEventListener('click',e=>{if(e.detail===0&&!drag)external?activateOuter(item):activate(item.id);});
  b.addEventListener('focus',()=>{if(!dialog.open||!b.matches(':focus-visible')||drag)return;touch();if(external)hoverFan(index);else if(!layout)pointTo(index);});
  wheel.append(b);
  return {item,b,g,lip,path,glow,crest,external};
 }
 function place(c,mid,span,inner,radius,selected){
  const {b,g,lip,path,glow,crest,external}=c;
  const angle=mid+(external?0:rotation),width=external?span/(FAN_SCALE*1.055):span;
  // Rotation is composited; do not rebuild any paths during an ordinary spin.
  const shapeKey=[mid,width,inner,radius].map(n=>n.toFixed(3)).join('|');
  if(c.shape!==shapeKey){
   const gap=Math.min(1.55,width*.053),a=mid-width/2+gap,z=mid+width/2-gap;
   const shape=blade(a,z,inner,radius);
   lip.setAttribute('d',shape);path.setAttribute('d',shape);glow.setAttribute('d',shape);
   crest.setAttribute('d',blade(a+.83,z-.83,inner+1.55,radius-1.6));
   c.shape=shapeKey;
  }
  if(selected!==c.selected){
   c.selected=selected;g.classList.toggle('ring-lit',selected);b.classList.toggle('ring-lit',selected);
  }
  const dense=!external&&entries.length>8;
  const distance=external?FAN_IN+(radius-inner)*.53*FAN_SCALE:inner+(radius-inner)*.53;
  const factor=external?1:clamp(Math.pow(width/step(),.62),.64,1.18);
  const rotate=dense&&!selected;
  let tilt=delta(angle,0);if(tilt>90)tilt-=180;else if(tilt<-90)tilt+=180;
  c.angle=angle;c.half=span/2;
  b.style.setProperty('--ring-x',(distance*Math.cos(angle*rad)/246).toFixed(6));
  b.style.setProperty('--ring-y',(distance*Math.sin(angle*rad)/246).toFixed(6));
  b.style.setProperty('--ring-size',factor.toFixed(3));
  b.classList.toggle('ring-compact',!external&&!selected&&intensity>.04&&(dense?width<step()*.87:width<40));
  if(dense){b.style.setProperty('--ring-label-angle',(rotate?tilt:0)+'deg');b.style.setProperty('--ring-label-unrotate',(rotate?-tilt:0)+'deg');}
 }
 function render(){
  rotor.style.transform='rotate('+rotation+'deg)';
  const gap=step();
  cells.forEach((c,i)=>{
   const p=lens(-90+i*gap,gap,focus-rotation,intensity,cells.length>8);
   place(c,p.angle,p.width,p.inner,p.outer,picked===i&&intensity>.02);
  });
  if(layout)outer.forEach((c,i)=>place(c,layout.angles[i],layout.span,FAN_IN,FAN_OUT,hover===i));
  center.style.setProperty('--ring-focus',(focus+90)+'deg');center.style.setProperty('--ring-intensity',intensity.toFixed(3));
  ticks.style.opacity=String(1-.46*intensity);showCompass();
 }
 function queueRender(){
  if(paintFrame)return;
  paintFrame=requestAnimationFrame(t=>{
   paintFrame=0;const dt=clamp(t-previous||16,1,drag?40:400);previous=t;
   const rate=reduced()?1:1-Math.exp(-dt/(drag?27:53)),goal=picked<0?0:1;
   focus+=delta(target,focus)*rate;intensity+=(goal-intensity)*rate;
   if(Math.abs(delta(target,focus))>.1||Math.abs(goal-intensity)>.002)queueRender();
   else {focus=target;intensity=goal;}
   render();
  });
 }
 function pointTo(i,a=-90+rotation+i*step()){
  if(!cells[i])return;
  if(picked!==i){if(drag&&picked!==-1)sound.tick();picked=i;previous=performance.now();}
  target=a;if(!intensity)focus=target;
  const item=entries[i];
  message(item,layout?'Dış menü':item.disabled?'Pasif':level&&!item.children?'Seç':'Menü');queueRender();
 }
 function clearFocus(){if(picked>=0)previous=performance.now();picked=-1;message();queueRender();}
 function hoverFan(i){
  if(hover===i)return;
  hover=i;if(i>=0){if(drag)sound.tick();message(outer[i].item,outer[i].item.disabled?'Pasif':outer[i].item.children?'İç menü':'Seç');}
  else if(picked>=0)pointTo(picked);
  queueRender();
 }
 function hideFan(fold=false){
  if(!layout)return;
  if(fold&&!reduced()){
   const old=fan.cloneNode(true);old.classList.add('ring-retract');projection.insertBefore(old,fan);
   const turn=layout.from-layout.to;
   const a=old.animate([{opacity:1,transform:'none'},{opacity:0,transform:'rotate('+turn+'deg) scale(.65)'}],{duration:155,easing:'ease-in',fill:'forwards'});
   a.onfinish=a.oncancel=()=>old.remove();
  }
  cells[picked]?.b.setAttribute('aria-expanded','false');
  for(const c of outer)c.b.remove();
  for(const gradient of materials.splice(layout.materialStart))gradient.remove();
  outer=[];layout=null;hover=-1;tether.classList.remove('open');fan.replaceChildren();
  dialog.classList.remove('ring-fanned');center.setAttribute('aria-label',resting());syncHubMode();clearFocus();
 }
 function project(i,items){
  hideFan();cancelAnimationFrame(anim);
  layout=fanLayout(-90+rotation+i*step(),items.length);layout.materialStart=materials.length;
  dialog.classList.add('ring-fanned');syncHubMode();cells[i].b.setAttribute('aria-expanded','true');
  center.setAttribute('aria-label',entries[i].id==='draw'?'Ana kataloğa dön':'Dış menüyü kapat');pointTo(i);
  outer=items.map((it,j)=>cell(it,j,true));
  for(const line of trails){line.setAttribute('d',layout.route);if(!reduced())line.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:210,easing:'ease-out'});}
  positionDot(anchorDot,layout.from,layout.entry);positionDot(endDot,layout.to,126);tether.classList.add('open');
  render();
  if(!reduced())outer.forEach((c,j)=>{
   const turn=layout.from-layout.angles[j],offset=Math.abs(j-layout.near);
   // Keep touch targets fixed while the visual fan unfolds from the source blade.
   const motion={duration:330,delay:offset*31,fill:'backwards',easing:'cubic-bezier(.2,.75,.25,1)'};
   c.g.animate([
    {opacity:0,transform:'rotate('+turn+'deg) scale(.58)'},
    {opacity:.8,transform:'rotate('+(turn*.39)+'deg) scale(.82)',offset:.34},
    {opacity:1,transform:'rotate('+(-Math.sign(turn)*1.6)+'deg) scale(1.022)',offset:.74},
    {opacity:1,transform:'none'}
   ],motion);
   c.b.animate([{opacity:0},{opacity:0,offset:.35},{opacity:1}],motion);
  });
 }
 function buildCatalog(next=null,nextPage=0,previousRotation=0){
  hideFan();cancelAnimationFrame(anim);cancelAnimationFrame(paintFrame);paintFrame=0;
  epoch++;rotation=previousRotation;level=next;page=nextPage;picked=-1;intensity=0;
  for(const x of [...cells.map(c=>c.b),...materials])x.remove();
  rotor.replaceChildren();materials=[];
  dialog.classList.toggle('ring-submenu',!!level);
  if(level){
   const result=catalogPage(level.items?.()||[],page,level.id);page=result.index;entries=result.items;
  }else entries=visibleSectors.map(([id,label])=>({id,label,icon:glyph(id)}));
  const radarHub=level?.id==='radar';dialog.classList.toggle('ring-radar',radarHub);back.hidden=!radarHub;
  wheel.classList.toggle('ring-dense',entries.length>8);wheel.classList.toggle('ring-radial-labels',entries.length>8);
  center.setAttribute('aria-label',resting());syncHubMode();message();
  cells=entries.map((item,i)=>cell(item,i));render();
  if(!reduced()&&dialog.open){wheel.classList.remove('ring-catalog-enter');void wheel.offsetWidth;wheel.classList.add('ring-catalog-enter');}
 }
 function animateTo(target,duration=250){
  cancelAnimationFrame(anim);
  const start=rotation,d=target-start,t0=performance.now(),token=++epoch;
  if(reduced()||Math.abs(d)<.01){rotation=target;render();return;}
  const frame=t=>{if(token!==epoch)return;const u=clamp((t-t0)/duration,0,1);rotation=start+d*(1-Math.pow(1-u,3));if(u===1&&picked<0)intensity=0;if(!paintFrame||u===1)render();if(u<1)anim=requestAnimationFrame(frame);};
  anim=requestAnimationFrame(frame);
 }
 function fanItems(i){
  const item=entries[i];if(!item)return;
  // Only a top-level group can project. Drawing's outer controls open
  // their third-level tools on the inner dial, even for a small collection.
  if(level||item.id==='radar'||item.id==='settings')return;
  const list=groups[item.id]?.();
  if(list?.length&&list.length<=7)return list;
 }
 function activateOuter(item){
  if(!dialog.open||closing||!layout||!item||item.disabled)return;
  touch();
  if(!item.children){finish(item);return;}
  trail=[{level,page,rotation,projection:entries[picked].id}];
  buildCatalog({id:item.id,label:item.label,items:item.children});
  center.focus({preventScroll:true});
 }
 function finish(item){if(!closing&&dialog.open&&!item.disabled){sound.tick();close(false,item.run);}}
 function activate(key){
  if(!dialog.open||closing)return;touch();
  const i=entries.findIndex(x=>x.id===key),item=entries[i];if(!item||item.disabled)return;
  if(layout){const same=picked===i;hideFan(true);if(same)return;}
  const items=fanItems(i);
  if(items){project(i,items);return;}
  if(!level){trail=[{level:null,page:0,rotation}];buildCatalog({id:key,label:item.label,items:groups[key]});center.focus({preventScroll:true});return;}
  if(item.children){trail.push({level,page,rotation});buildCatalog({id:item.id,label:item.label,items:item.children});center.focus({preventScroll:true});return;}
  if(item.more){buildCatalog(level,page+1);center.focus({preventScroll:true});return;}
  finish(item);
 }
 function touch(){
  launch.classList.remove('ring-idle');clearTimeout(idleTimer);
  idleTimer=setTimeout(()=>{if(drag){touch();return;}close();},IDLE);
 }
 function close(immediate=false,action=null){
  if(action&&!pendingAction)pendingAction=action;
  stopMarketHub();clearTimeout(idleTimer);clearTimeout(closeTimer);clearTimeout(pressDelay);clearTimeout(hoverTimer);cancelAnimationFrame(anim);cancelAnimationFrame(paintFrame);paintFrame=0;epoch++;const held=drag;drag=null;if(held&&wheel.hasPointerCapture(held.id))wheel.releasePointerCapture(held.id);
  if(!dialog.open)return;
  const finish=()=>{const run=pendingAction;pendingAction=null;closing=false;dialog.classList.remove('ring-closing');if(dialog.open)dialog.close();launch.setAttribute('aria-expanded','false');launch.classList.add('ring-idle');trail=[];buildCatalog(null);if(typeof run==='function')run();};
  if(immediate||reduced()){finish();return;}
  closing=true;dialog.classList.add('ring-closing');closeTimer=setTimeout(finish,275);
 }
 function hit(e,r=drag?.rect||wheel.getBoundingClientRect()){
  const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  return {a:Math.atan2(y,x)/rad,r:Math.hypot(x,y)*246/r.width};
 }
 function fanHit(p){return outer.findIndex(c=>p.r>=121&&p.r<=fanEdge+7&&Math.abs(delta(p.a,c.angle))<=c.half);}
 function look(p){
  if(layout){hoverFan(fanHit(p));return;}
  if(p.r<44||p.r>126){clearFocus();return;}
  const i=sectorIndex(p.a,rotation,cells.length);
  const sticky=picked>=0&&Math.abs(delta(p.a,-90+rotation+picked*step()))<step()*.53;
  pointTo(sticky?picked:i,p.a);
 }
 function hubTap(){
  if(closing)return;touch();
  if(layout){hideFan(true);return;}
  if(level?.id==='radar'){close(false,radarMain);return;}
  if(level)goBack();else close();
 }
 // All physical touches here are handled by pointer capture. Suppress the legacy
 // mouse sequence *before* a fast/reduced-motion action can expose a native select.
 wheel.addEventListener('touchstart',e=>{if(e.cancelable)e.preventDefault();},{passive:false});
 wheel.addEventListener('pointerdown',e=>{
  if(e.button!==0||closing||drag)return;
  const rect=wheel.getBoundingClientRect(),p=hit(e,rect);
  const b=e.target.closest('.ring-sector'),slot=e.target.closest('[data-ring-slot]');
  const j=slot?Number(slot.dataset.ringSlot):b?.classList.contains('ring-satellite')?outer.findIndex(c=>c.b===b):fanHit(p);
  const zone=j>=0?'outer':p.r<50?'hub':'turn';
  if(j<0&&p.r>125)return;
  const i=j>=0?j:b?cells.findIndex(c=>c.b===b):cells.findIndex(c=>Math.abs(delta(p.a,c.angle))<=c.half);
  touch();clearTimeout(hoverTimer);cancelAnimationFrame(anim);epoch++;suppressClick=false;sound.prepare();
  if(zone==='turn'&&layout&&picked!==i)hideFan();
  drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,rect,angle:p.a,radius:p.r,moved:false,slot:detentSlot(rotation,entries.length),i,zone,startRotation:rotation,travel:0,lastTime:performance.now(),velocity:0};
  try{wheel.setPointerCapture(e.pointerId);}catch(_){}
  if(zone==='turn'){
   pointTo(i);pressDelay=setTimeout(()=>{if(drag&&!drag.moved)drag.explore=true;},175);
  }else if(zone==='outer')hoverFan(i);
 });
 wheel.addEventListener('pointermove',e=>{
  const p=hit(e);clearTimeout(hoverTimer);
  if(!drag){if(e.pointerType==='mouse'&&!closing)look(p);return;}
  if(drag.id!==e.pointerId)return;
  if(e.cancelable)e.preventDefault();
  if(!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>4){
   clearTimeout(pressDelay);
   // A long hold only changes mode on an inward motion. Even a delayed first
   // tangential move must spin, not turn into an accidental tool selection.
   if(drag.zone==='turn'&&drag.explore&&drag.radius-p.r>4&&Math.abs(delta(p.a,drag.angle))<9){drag.zone='hub';hideFan();}
   drag.moved=true;
  }
  if(!drag.moved)return;
  if(drag.zone==='hub'){
   if(layout&&p.r<106)hideFan();
   const items=!layout&&p.r>123&&picked>=0?fanItems(picked):null;
   if(items)project(picked,items);
   look(p);return;
  }
  if(drag.zone==='outer'){hoverFan(fanHit(p));return;}
  if(p.r>125&&!layout&&Math.abs(drag.travel)<16){
   const items=fanItems(drag.i);
   if(items){project(drag.i,items);drag.zone='outer';hoverFan(fanHit(p));return;}
  }
  if(layout)hideFan();
  if(p.r<24){drag.angle=p.a;drag.velocity=0;return;}
  const d=delta(p.a,drag.angle),now=performance.now(),dt=now-drag.lastTime;
  drag.travel+=d;drag.angle=p.a;drag.lastTime=now;
  if(dt>0)drag.velocity=dt>100?d/dt:drag.velocity*.55+(d/Math.max(5,dt))*.45;
  rotation=drag.startRotation+drag.travel;
  target=focus=-90+rotation+drag.i*step();
  const slot=detentSlot(rotation,entries.length);if(slot!==drag.slot){drag.slot=slot;sound.tick();}
  queueRender();
 },{passive:false});
 wheel.addEventListener('pointerleave',e=>{
  if(!drag&&!layout&&e.pointerType==='mouse')hoverTimer=setTimeout(()=>{if(!drag&&!layout)clearFocus();},130);
 });
 function release(e,cancelled=false){
  if(!drag||drag.id!==e.pointerId)return;
  const d=drag,p=hit(e);drag=null;clearTimeout(pressDelay);
  if(wheel.hasPointerCapture(e.pointerId))wheel.releasePointerCapture(e.pointerId);
  touch();suppressClick=true;
  if(cancelled){hideFan();clearFocus();return;}
  if(d.zone==='hub'&&!d.moved){hubTap();return;}
  if(d.zone==='outer'||(layout&&d.zone==='hub')){
   if(d.moved)hoverFan(fanHit(p));
   if(hover>=0)activateOuter(outer[hover].item);return;
  }
  if(d.zone==='turn'&&d.moved){
   const gap=step(),flick=!reduced()&&performance.now()-d.lastTime<90?clamp(d.velocity*95,-120,120):0;
   clearFocus();animateTo(Math.round((rotation+flick)/gap)*gap,Math.abs(flick)>20?380:180);return;
  }
  if(d.zone==='hub'&&p.r<46){clearFocus();return;}
  const item=entries[d.zone==='hub'?picked:d.i];
  if(item&&!item.disabled)activate(item.id);else clearFocus();
 }
 wheel.addEventListener('pointerup',e=>release(e));wheel.addEventListener('pointercancel',e=>release(e,true));
 wheel.addEventListener('lostpointercapture',e=>{if(e.target===wheel&&drag)release(e,true);});
 launch.addEventListener('click',()=>{if(!media.matches)return;if(dialog.open){close();return;}sound.prepare();anchor();onOpen?.();trail=[];suppressClick=false;buildCatalog(null);closing=false;dialog.show();startMarketHub();launch.setAttribute('aria-expanded','true');touch();center.focus({preventScroll:true});});
 function goBack(){
  if(closing)return;touch();
  const prev=trail.pop();buildCatalog(prev?.level||null,prev?.page||0,prev?.rotation||0);
  if(prev?.projection)activate(prev.projection);
  center.focus({preventScroll:true});
 }
 back.addEventListener('click',goBack);
 center.addEventListener('click',e=>{if(e.detail===0&&!drag)hubTap();});
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 dialog.addEventListener('close',()=>{stopMarketHub();launch.setAttribute('aria-expanded','false');clearTimeout(idleTimer);launch.classList.add('ring-idle');});
 dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
 // Non-modal: the transparent surrounding page is never a modal hit area.
 // Leaving the square closes the ring without swallowing the chart gesture.
 document.addEventListener('pointerdown',e=>{suppressClick=false;if(dialog.open&&!dialog.contains(e.target)&&!launch.contains(e.target))close(true);},true);
 // A native compatibility click may be retargeted to the newly revealed menu
 // after our pointerup already activated it. Capture before document-level dismissals,
 // even if a busy renderer delayed compatibility events. A fresh pointerdown resets it.
 root.addEventListener('click',e=>{if(e.detail>0&&suppressClick){suppressClick=false;e.preventDefault();e.stopImmediatePropagation();}},true);
 document.addEventListener('keydown',e=>{if(dialog.open&&e.key==='Escape'){e.preventDefault();if(layout)hideFan(true);else close();}},true);
 media.addEventListener('change',()=>{placeTime();if(!media.matches)close(true);else anchor();});
 buildCatalog(null);launch.classList.add('ring-idle');
 return {close};
}
root.PusulaMobileRing={enabled,mount,sectors:visibleSectors,wedge,catalogPage,sectorIndex,delta,detentSlot,makeDetentSound,lens,fanLayout};
})(globalThis);

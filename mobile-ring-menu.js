/* Floating rotary chart navigation. No runtime/trading logic. */
(function(root){
'use strict';
const NS='http://www.w3.org/2000/svg',STEP=45,SELECT_ANGLE=-61,IDLE=5000;
const sectors=[
 ['time','Zaman','<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>'],
 ['tools','Gösterge','<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="#34404b"/><circle cx="16" cy="12" r="2" fill="#34404b"/><circle cx="10" cy="18" r="2" fill="#34404b"/>'],
 ['draw','Çizim','<path d="m5 15 12-12 4 4L9 19H5Zm9-9 4 4"/>'],
 ['radar','Radar','<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 7-7"/><circle cx="12" cy="12" r="1"/>'],
 ['trade','İşlem','<path d="M7 20V4m-4 4 4-4 4 4M17 4v16m-4-4 4 4 4-4"/>'],
 ['flow','Akış','<path d="M4 4h12v15H4zM16 8h4v13H8M7 8h6M7 12h6M7 16h4"/>'],
 ['scale','Ölçek','<path d="M5 3v17h16M8 15l4-4 3 3 6-7M3 6h4M3 10h4"/>'],
 ['settings','Ayarlar','<circle cx="12" cy="12" r="4"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M19 5l-3 3M8 16l-3 3"/>']
];
const pt=(r,d)=>[140+r*Math.cos(d*Math.PI/180),140+r*Math.sin(d*Math.PI/180)];
const delta=(a,b)=>((a-b+180)%360+360)%360-180;
function wedge(start,end,outer=121,inner=48){
 const corner=6,od=corner/outer*180/Math.PI,id=corner/inner*180/Math.PI;
 const a=pt(outer,start+od),b=pt(outer,end-od),
  eo=pt(outer,end),er=pt(outer-corner,end),ei=pt(inner+corner,end),
  ec=pt(inner,end),c=pt(inner,end-id),d=pt(inner,start+id),
  sc=pt(inner,start),si=pt(inner+corner,start),sr=pt(outer-corner,start),so=pt(outer,start);
 const q=(p1,p2)=>' Q'+p1.join(',')+' '+p2.join(',');
 return 'M'+a.join(',')+' A'+outer+','+outer+' 0 0 1 '+b.join(',')+q(eo,er)+' L'+ei.join(',')+q(ec,c)
  +' A'+inner+','+inner+' 0 0 0 '+d.join(',')+q(sc,si)+' L'+sr.join(',')+q(so,a)+' Z';
}
// Outside arc climbs above and right of the bottom-left wheel; 4 actions plus a page link.
function fanPositions(count,radius=143){return Array.from({length:count},(_,i)=>{const a=count===1?SELECT_ANGLE:-118+i*112/(count-1);return [radius*Math.cos(a*Math.PI/180),radius*Math.sin(a*Math.PI/180)];});}
function mount({launch,dialog,groups,onOpen,media=matchMedia('(max-width:767px)')}){
 if(!launch||!dialog)return null;
 const wheel=dialog.querySelector('.ring-wheel'),fan=dialog.querySelector('.ring-fan'),center=dialog.querySelector('.ring-center'),title=dialog.querySelector('.ring-title');
 const bg=wheel.querySelector('svg'),paths=[],buttons=[];
 let active=null,rotation=0,drag=null,page=0,anim=0,idleTimer=0,closeTimer=0,closing=false,epoch=0;
 const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 for(let i=0;i<60;i++){
  const a=pt(i%5===0?132:135,i*6),b=pt(138,i*6),line=document.createElementNS(NS,'line');
  for(const [k,v] of Object.entries({x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:i%5===0?'#b9d1db99':'#b9d1db44','stroke-width':i%5===0?'1.4':'.7'}))line.setAttribute(k,v);
  bg.append(line);
 }
 sectors.forEach(([key,label,icon],i)=>{
  const path=document.createElementNS(NS,'path');path.classList.add('ring-sector-path');bg.append(path);paths.push(path);
  const b=document.createElement('button');b.type='button';b.className='ring-sector';b.dataset.ringGroup=key;b.setAttribute('aria-pressed','false');b.setAttribute('aria-label',label);
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icon+'</svg><span>'+label+'</span>';
  // Pointer gestures handled on the wheel. Keyboard activation remains native.
  b.addEventListener('click',e=>{if(e.detail===0 && !drag){select(key);}});wheel.append(b);buttons.push(b);
 });
 function render(){
  sectors.forEach(([id],i)=>{const on=id===active,a=-90+i*STEP+rotation;
   paths[i].classList.toggle('active',on);paths[i].setAttribute('d',wedge(a-21,a+21,on?132:121));
   buttons[i].setAttribute('aria-pressed',String(on));
   const [x,y]=pt(86,a);buttons[i].style.left=x/2.8+'%';buttons[i].style.top=y/2.8+'%';
  });
  title.textContent=active?sectors.find(x=>x[0]===active)[1]:'PUSULA';
 }
 function animateTo(target,done){
  cancelAnimationFrame(anim);const start=rotation,d=delta(target,start),t0=performance.now(),token=++epoch;
  if(reduced()){rotation=start+d;render();done?.();return;}
  const frame=t=>{if(token!==epoch)return;const u=Math.min(1,(t-t0)/250);rotation=start+d*(1-Math.pow(1-u,3));render();if(u<1)anim=requestAnimationFrame(frame);else done?.();};
  anim=requestAnimationFrame(frame);
 }
 function renderFan(){
  fan.replaceChildren();fan.hidden=!active;if(!active)return;
  const all=groups[active]?.()||[],pages=Math.max(1,Math.ceil(all.length/4));page=page%pages;
  const items=pages===1?all:all.slice(page*4,page*4+4).concat({id:'more',label:pages>1?'Diğer · '+(page+1)+'/'+pages:'Diğer',more:true});
  const cx=wheel.offsetLeft+wheel.offsetWidth/2,cy=wheel.offsetTop+wheel.offsetHeight/2;
  const positions=fanPositions(items.length);
  items.forEach((item,i)=>{
   const b=document.createElement('button');b.type='button';b.textContent=item.label;b.dataset.ringAction=item.id;b.disabled=!!item.disabled;b.classList.toggle('on',!!item.active);
   const [dx,dy]=positions[i];b.style.left=(cx+dx)+'px';b.style.top=(cy+dy)+'px';b.style.setProperty('--fan-index',i);
   b.style.setProperty('--fan-dx',(-dx*.46)+'px');b.style.setProperty('--fan-dy',(-dy*.46)+'px');
   b.addEventListener('click',()=>{if(!dialog.open||closing)return;touch();if(item.more){page++;renderFan();return;}close(true);item.run();});fan.append(b);
  });
 }
 function clearFan(){active=null;page=0;fan.hidden=true;fan.replaceChildren();render();}
 function select(key){
  if(!dialog.open||closing)return;touch();
  if(active===key){clearFan();return;}
  active=key;page=0;fan.hidden=true;
  const i=sectors.findIndex(s=>s[0]===key);
  animateTo(SELECT_ANGLE-(-90+i*STEP),()=>{if(active===key&&dialog.open&&!closing)renderFan();});
 }
 function touch(){
  launch.classList.remove('ring-idle');clearTimeout(idleTimer);
  idleTimer=setTimeout(()=>{if(drag){touch();return;}close();launch.classList.add('ring-idle');},IDLE);
 }
 function close(immediate=false){
  clearTimeout(idleTimer);clearTimeout(closeTimer);cancelAnimationFrame(anim);epoch++;drag=null;
  if(!dialog.open)return;
  const finish=()=>{closing=false;dialog.classList.remove('ring-closing');if(dialog.open)dialog.close();launch.setAttribute('aria-expanded','false');launch.classList.add('ring-idle');};
  if(immediate||reduced()){finish();return;}
  closing=true;clearFan();dialog.classList.add('ring-closing');closeTimer=setTimeout(finish,275);
 }
 function pointAngle(e){const r=wheel.getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI;}
 wheel.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.target.closest('.ring-center')||closing||drag)return;
  touch();cancelAnimationFrame(anim);epoch++;
  drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,angle:pointAngle(e),moved:false,key:e.target.closest('[data-ring-group]')?.dataset.ringGroup};
  wheel.setPointerCapture(e.pointerId);e.preventDefault();
 });
 wheel.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const a=pointAngle(e),d=delta(a,drag.angle);
  if(!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>7){drag.moved=true;clearFan();}
  if(drag.moved){rotation+=d;render();touch();}
  drag.angle=a;
 });
 function release(e,cancelled=false){
  if(!drag||drag.id!==e.pointerId)return;
  const d=drag;drag=null;if(wheel.hasPointerCapture(e.pointerId))wheel.releasePointerCapture(e.pointerId);touch();
  if(d.moved||cancelled){animateTo(Math.round(rotation/STEP)*STEP);return;}
  if(d.key)select(d.key);
 }
 wheel.addEventListener('pointerup',e=>release(e));wheel.addEventListener('pointercancel',e=>release(e,true));
 wheel.addEventListener('lostpointercapture',e=>{if(drag)release(e,true);});
 launch.addEventListener('click',()=>{if(!media.matches)return;if(dialog.open){close();return;}onOpen?.();rotation=0;clearFan();closing=false;dialog.showModal();launch.setAttribute('aria-expanded','true');touch();center.focus({preventScroll:true});});
 center.addEventListener('click',()=>close());dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 dialog.addEventListener('close',()=>{launch.setAttribute('aria-expanded','false');clearTimeout(idleTimer);launch.classList.add('ring-idle');});
 dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
 media.addEventListener('change',()=>{if(!media.matches)close(true);});
 addEventListener('resize',()=>{if(dialog.open&&active&&!closing)renderFan();});
 render();launch.classList.add('ring-idle');
 return {close};
}
root.PusulaMobileRing={mount,sectors,wedge,fanPositions,delta};
})(globalThis);

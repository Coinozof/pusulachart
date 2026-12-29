/* Independent navigation UI: existing PusulaChart actions are injected by the chart shell. */
(function(root){
'use strict';
const NS='http://www.w3.org/2000/svg';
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
function wedge(start,end,outer=121,inner=48){
 const a=pt(outer,start),b=pt(outer,end),c=pt(inner,end),d=pt(inner,start);
 return 'M'+a.join(',')+' A'+outer+','+outer+' 0 0 1 '+b.join(',')+' L'+c.join(',')+' A'+inner+','+inner+' 0 0 0 '+d.join(',')+' Z';
}
function mount({launch,dialog,groups,onOpen,media=matchMedia('(max-width:767px)')}){
 if(!launch||!dialog)return null;
 const wheel=dialog.querySelector('.ring-wheel'),fan=dialog.querySelector('.ring-fan'),center=dialog.querySelector('.ring-center'),title=dialog.querySelector('.ring-title');
 const bg=wheel.querySelector('svg'),paths=[],buttons=[];
 let active=null;
 for(let i=0;i<60;i++){
  const a=pt(i%5===0?132:135,i*6),b=pt(138,i*6);const line=document.createElementNS(NS,'line');
  line.setAttribute('x1',a[0]);line.setAttribute('y1',a[1]);line.setAttribute('x2',b[0]);line.setAttribute('y2',b[1]);line.setAttribute('stroke',i%5===0?'#aab9c488':'#aab9c43d');line.setAttribute('stroke-width',i%5===0?'1.4':'.7');bg.append(line);
 }
 sectors.forEach(([key,label,icon],i)=>{
  const angle=-90+i*45,path=document.createElementNS(NS,'path');path.setAttribute('d',wedge(angle-21,angle+21));path.classList.add('ring-sector-path');bg.append(path);paths.push(path);
  const b=document.createElement('button');b.type='button';b.className='ring-sector';b.dataset.ringGroup=key;b.setAttribute('aria-pressed','false');b.setAttribute('aria-label',label);
  const [x,y]=pt(84,angle);b.style.left=x/2.8+'%';b.style.top=y/2.8+'%';b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icon+'</svg><span>'+label+'</span>';
  b.addEventListener('click',()=>select(key));wheel.append(b);buttons.push(b);
 });
 function select(key){
  active=key===active?null:key;
  sectors.forEach(([id],i)=>{const on=id===active,angle=-90+45*i;paths[i].classList.toggle('active',on);paths[i].setAttribute('d',wedge(angle-21,angle+21,on?132:121));buttons[i].setAttribute('aria-pressed',String(on));});
  fan.replaceChildren();fan.hidden=!active;
  title.textContent=active?sectors.find(x=>x[0]===active)[1]:'PUSULA';
  if(!active)return;
  const items=groups[active]?.()||[];
  for(const item of items){
   const b=document.createElement('button');b.type='button';b.textContent=item.label;b.dataset.ringAction=item.id;b.disabled=!!item.disabled;b.classList.toggle('on',!!item.active);
   b.addEventListener('click',()=>{if(!dialog.open)return;close();item.run();});fan.append(b);
  }
 }
 function close(){if(dialog.open)dialog.close();launch.setAttribute('aria-expanded','false');}
 launch.addEventListener('click',()=>{if(!media.matches)return;if(dialog.open){close();return;}onOpen?.();if(active)select(active);dialog.showModal();launch.setAttribute('aria-expanded','true');center.focus({preventScroll:true});});
 center.addEventListener('click',close);dialog.addEventListener('close',()=>launch.setAttribute('aria-expanded','false'));
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});
 media.addEventListener('change',()=>{if(!media.matches)close();});
 return {close};
}
root.PusulaMobileRing={mount,sectors,wedge};
})(globalThis);

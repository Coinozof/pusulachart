/* Normalization for levels supplied by the actual paper engines, never a signal generator. */
(function(g,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else g.PusulaSetupView=api;})(globalThis,()=>{'use strict';
const H=3600000,M=60000,DAY=24*H;
function ms(tf){if(typeof tf==='number')return Number.isFinite(tf)&&tf>0?Math.round(tf*H):null;
 const v=String(tf??'').trim();if(/^\d+(?:\.\d+)?$/.test(v))return ms(+v);
 const a=/^(\d+(?:\.\d+)?)\s*(dk|sa|m|h|w|s|d|G|H)(?=$|\s|\/)/.exec(v);if(!a)return null;
 const scale={dk:M,sa:H,m:M,h:H,w:7*DAY,s:H,G:DAY,H:7*DAY,d:a[1]==='1'?DAY:M};
 return Math.round(+a[1]*scale[a[2]]);}
const norm=s=>String(s??'').toUpperCase().replace(/^BINANCE:/,'').replace(/\.P$/,'');
const price=x=>x!=null&&x!==''&&Number.isFinite(+x)&&+x>0?+x:null;
const num=x=>price(x)?.toLocaleString('tr-TR',{maximumSignificantDigits:10})??'—';
const frame=step=>step===7*DAY?'1 hafta':step===DAY?'1 gün':step>=H?step/H+'s':step/M+'dk';
function normalize(p,kind,key){
 const tf=ms(p.setupTf??p.signalTf??p.tf??p.hours??p.frame),symbol=norm(p.symbol??p.sym),at=kind==='candidate'||kind==='reference'?(p.observedAt??p.originalSignalAt??p.signalAt??p.decisionAt??p.signal??p.entryAt):(p.decisionAt??p.signalAt??p.signal??p.entryAt),exp=p.expiry??p.expiresAt;
 const limit=price(p.limit??p.entryReference),lo=price(p.zoneLo??p.gapLow),hi=price(p.zoneHi??p.gapHigh);
 if(!symbol||!tf||(!limit&&!(lo&&hi&&hi>lo)))return null;
 const side=p.side===1||p.side==='LONG'?1:p.side===-1||p.side==='SHORT'?-1:0;
 if(p.observed)kind='structure';else if((key==='alfa-v2'&&kind!=='pending')||key==='avwap'||key==='czf'||key==='czf-multi'||p.entryKind==='market_after_confirmation')kind='reference';
 if(kind==='pending'&&(!side||!limit||!Number.isFinite(exp)))return null;
 return {kind,tf,symbol,limit,lo,hi,side,at:Number.isFinite(at)?at:null,expiry:Number.isFinite(exp)?exp:null,stop:price(p.stop??p.sl),target:price(p.target??p.tp2??p.tp),tp1:price(p.tp1),sweep:price(p.sweep),bos:price(p.bosLevel??p.mss),cisd:price(p.cisdLevel),zoneAt:Number.isFinite(p.obAt)?p.obAt:null,id:p.id||null,
 model:String(p.scenario||p.model||p.zoneKind||(p.mode==='day'||p.mode==='swing'?p.mode:'')||'').slice(0,85)};
}
const rank={pending:4,candidate:3,reference:2,structure:1};
function select(groups,symbol,chartMs,now,key){const map=new Map(),s=symbol==null?null:norm(symbol);for(const [kind,plans]of groups)for(const a of plans||[]){const p=normalize(a,kind,key);if(!p||chartMs!=null&&p.tf!==chartMs||s!=null&&p.symbol!==s||p.expiry!==null&&now>=p.expiry||p.at!==null&&p.at>now)continue;
 const id=p.id?['id',p.symbol,p.id].join('|'):[p.symbol,p.tf,p.side,p.limit,p.model,p.at].join('|');if(!map.has(id)||rank[p.kind]>rank[map.get(id).kind])map.set(id,p);}return [...map.values()].sort((a,b)=>rank[b.kind]-rank[a.kind]||(b.at??0)-(a.at??0));}
function counts(groups,now,key){const a=select(groups,null,null,now,key);return {pending:a.filter(p=>p.kind==='pending').length,candidate:a.filter(p=>p.kind==='candidate').length,structure:a.filter(p=>p.kind==='structure'||p.kind==='reference').length};}
const kindName=p=>({pending:'Bekleyen limit',candidate:'Limit adayı',structure:'Yapı',reference:'Sinyal referansı'})[p.kind];
const heading=(p)=>[frame(p.tf),p.side===1?'LONG':p.side===-1?'SHORT':'Yönsüz',p.model].filter(Boolean).join(' · ');
function lineText(p){return heading(p)+' · '+kindName(p)+(p.limit?' '+num(p.limit):'')+(p.lo&&p.hi?' · Bölge '+num(p.lo)+'–'+num(p.hi):'')+(p.stop?' · SL '+num(p.stop):'')+(p.tp1?' · TP1 '+num(p.tp1):'')+(p.target?' · TP '+num(p.target):'');}
function draw(ctx,e,plans,label,find){const {pw,mainH,xOf,y,i0,i1,bw,bars}=e;
 const span=e.curTf?.ms||bars[1]?.t-bars[0].t;let edgeTop=0,edgeBottom=0;for(const p of plans){
   if(p.at&&bars[i1]&&p.at>=bars[i1].t+span||p.expiry&&bars[i0]&&p.expiry<=bars[i0].t)continue;
   // When the engine has no origin time, draw a labelled marker at the right, not an invented historical zone.
   const start=p.at?Math.max(0,xOf(Math.max(i0,find(p.at)))-bw*.5):Math.max(0,pw-22),end=p.expiry&&bars.at(-1)&&p.expiry<=bars.at(-1).t?Math.min(pw,xOf(Math.min(i1,find(p.expiry)))+bw*.5):pw;
   if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)continue;
   const c=p.side===1?'#2563eb':p.side===-1?'#e17632':'#79869a';ctx.save();ctx.strokeStyle=c;ctx.fillStyle=c;ctx.lineWidth=1;
   if(p.lo&&p.hi&&p.hi>p.lo){const a=y(p.lo),b=y(p.hi);if(Number.isFinite(a)&&Number.isFinite(b)){ctx.fillStyle=p.side===1?'rgba(37,99,235,.14)':p.side===-1?'rgba(234,88,12,.14)':'rgba(121,134,154,.14)';const zStart=p.zoneAt?Math.max(0,xOf(Math.max(i0,find(p.zoneAt)))-bw*.5):start;ctx.fillRect?.(zStart,Math.min(a,b),end-zStart,Math.max(1,Math.abs(a-b)));}}
   ctx.fillStyle=c;ctx.setLineDash?.([4,3]);for(const [value,tag]of [[p.limit,kindName(p)],[p.stop,'SL'],[p.tp1,'TP1'],[p.target,'TP'],[p.sweep,'Sweep'],[p.bos,'Yapı kırılımı'],[p.cisd,'CISD']]){if(!value)continue;const yy=y(value);if(!Number.isFinite(yy))continue;if(yy<0||yy>mainH){if(value===p.limit&&p.kind==='pending'){const above=yy<0,n=above?edgeTop++:edgeBottom++;if(n<3){const t=(above?'↑ ':'↓ ')+label+' '+kindName(p)+' '+num(value);ctx.fillText(t,Math.max(2,pw-(ctx.measureText?.(t).width||165)-2),above?11+12*n:mainH-9-12*n);}}continue;}
    ctx.beginPath();ctx.moveTo(start,yy);ctx.lineTo(end,yy);ctx.stroke?.();
    const t=label+' '+frame(p.tf)+' '+(p.side===1?'LONG ':p.side===-1?'SHORT ':'')+tag+' '+num(value);
    ctx.fillText(t,Math.max(2,end-2-(ctx.measureText?.(t).width||165)),Math.max(8,yy-7));if(value===p.limit&&p.model){const name=p.model.slice(0,38);ctx.fillText(name,Math.max(2,end-2-(ctx.measureText?.(name).width||145)),Math.min(mainH-5,yy+8));}}ctx.restore();}
}
return {ms,norm,normalize,select,counts,lineText,draw,frame,heading,num};});

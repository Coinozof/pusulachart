import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ctx=vm.createContext({});
vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],ctx);
const pine=ctx.PusulaPine,item=ctx.PINE_CATALOG.find(x=>x.id==='p_tp');
const H=3600000,FROM=Date.UTC(2025,0,1);
const tape=(n=330,kind='wave')=>Array.from({length:n},(_,i)=>{
 const c=kind==='flat'?100:kind==='trend'?100+i*.2+Math.sin(i/7)*4:100+Math.sin(i/9)*10+Math.cos(i/25)*5+i*.04+(i%73===0?6:0);
 const o=c+Math.sin(i/3)*.7,v=kind==='flat'?0:i%19===0?900:100+i%23;
 return {t:FROM+i*H,closeTime:FROM+(i+1)*H,confirmed:true,o,h:Math.max(c,o)+1+(i%4)*.1,l:Math.min(c,o)-1-(i%3)*.1,c,v};
});
const inputsFor=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[({
 min:'Channel Settings / Min Channel Length',max:'Channel Settings / Max Channel Length',
 dev:'Channel Settings / Deviation Multiplier',grad:'Channel Settings / Gradient Steps',src:'Channel Settings / Source',
 atr:'TP/SL / ATR Period',useATR:'TP/SL / SL = ATR x Multiplier (vs %)',slAtr:'TP/SL / SL ATR Mult',pct:'TP/SL / SL %',
 rr1:'TP/SL / TP1 RR',rr2:'TP/SL / TP2 RR',rr3:'TP/SL / TP3 RR',
 showSL:'TP/SL Display / SL',show1:'TP/SL Display / TP1',show2:'TP/SL Display / TP2',show3:'TP/SL Display / TP3',
 showTP:'TP/SL / Show TP/SL on Breakout',dash:'Dashboard / Show Dashboard',
 altUp:'Alerts / Breakout Up Alert',altDown:'Alerts / Breakout Down Alert',tint:'Volume Regime Tint / Enable Volume Tint',
 volShort:'Volume Regime Tint / Volume Short SMA',volLong:'Volume Regime Tint / Volume Long SMA',volHigh:'Volume Regime Tint / High Volume Threshold'
})[k],v]));
function originalReference(rows,over={}){
 const cfg={min:15,max:300,dev:1.5,grad:4,src:'close',atr:14,useATR:true,slAtr:1.5,pct:1,rr1:1,rr2:2,rr3:3,showSL:true,show1:true,show2:true,show3:true,showTP:true,dash:true,altUp:true,altDown:true,volShort:5,volLong:100,volHigh:1.8,tint:true,...over};
 const source=b=>({close:b.c,open:b.o,high:b.h,low:b.l,hl2:(b.h+b.l)/2,hlc3:(b.h+b.l+b.c)/3,ohlc4:(b.o+b.h+b.l+b.c)/4,volume:b.v})[cfg.src];
 const sma=(a,len)=>a.length<len?NaN:a.slice(-len).reduce((u,v)=>u+v,0)/len;
 const shapes={'Near Upper Band':[],'Near Lower Band':[],'Break Up':[],'Break Down':[]},channels=[];
 const alerts=[[],[]],tr=[],vol=[];let atr=NaN,start=0,frozen=null,active=null,lastTrade=null,tot=0,wins=0,dashboard=null,channel=null;
 const frozenBasis=(i)=>frozen.ic-frozen.s*(i-frozen.at);
 for(let i=0;i<rows.length;i++){
  const b=rows[i],prev=rows[i-1],confirmed=b.confirmed!==false;
  tr.push(Math.max(b.h-b.l,prev?Math.abs(b.h-prev.c):0,prev?Math.abs(b.l-prev.c):0));
  if(tr.length===cfg.atr)atr=sma(tr,cfg.atr);else if(tr.length>cfg.atr)atr=(atr*(cfg.atr-1)+tr.at(-1))/cfg.atr;
  vol.push(b.v);const vs=sma(vol,cfg.volShort),vl=sma(vol,cfg.volLong),ratio=vl>0?vs/vl:1,high=ratio>=cfg.volHigh;
  const length=i-start+1,can=length>=2,ext=length<cfg.max,enough=length>=cfg.min,n=Math.min(length,cfg.max);
  let slope=NaN,intercept=NaN,dev=NaN;
  if(can&&!frozen){
   const vals=Array.from({length:n},(_,k)=>source(rows[i-k]));
   const mx=(n-1)/2,my=vals.reduce((a,b)=>a+b,0)/n;
   slope=vals.reduce((a,y,k)=>a+(k-mx)*(y-my),0)/vals.reduce((a,y,k)=>a+(k-mx)**2,0);
   intercept=my-slope*mx;
   dev=Math.sqrt(vals.reduce((a,y,k)=>a+(y-intercept-slope*k)**2,0)/n);
  }
  if(enough&&!frozen&&length===cfg.min&&confirmed)frozen={s:slope,ic:intercept,dev,at:i};
  const bas=can?(frozen?frozenBasis(i):intercept):NaN,sd=frozen?frozen.dev:dev,upper=bas+sd*cfg.dev,lower=bas-sd*cfg.dev;
  const up=enough&&Number.isFinite(upper)&&b.c>upper&&confirmed&&(!frozen||i>frozen.at);
  const down=enough&&Number.isFinite(lower)&&b.c<lower&&confirmed&&(!frozen||i>frozen.at);
  const bull=frozen?frozen.s<=0:Number.isFinite(slope)&&slope<=0;
  if(can&&confirmed){
   const y1=frozen?frozen.ic+frozen.s*(frozen.at-start):intercept+slope*(n-1);
   if(!channel){channel={x1:start,x2:i,y1,y2:bas,upper:sd*cfg.dev,bull,wide:cfg.tint&&high};channels.push(channel)}
   else if(ext&&!up&&!down)Object.assign(channel,{x1:start,x2:i,y1,y2:bas,upper:sd*cfg.dev});
  }
  if(up||down){
   if(up&&cfg.altUp)alerts[0].push(i);if(down&&cfg.altDown)alerts[1].push(i);
   shapes[up?'Break Up':'Break Down'].push(i);start=i;frozen=null;channel=null;
   if(cfg.showTP){
    const dir=up?1:-1,e=b.c,risk=cfg.useATR?atr*cfg.slAtr:e*cfg.pct/100;
    const targets=[cfg.show1?e+dir*risk*cfg.rr1:NaN,cfg.show2?e+dir*risk*cfg.rr2:NaN,cfg.show3?e+dir*risk*cfg.rr3:NaN],enabled=targets.filter(Number.isFinite);
    active={dir,e,sl:e-dir*risk,targets,start:i,end:null,ext:enabled.length?(dir===1?Math.max(...enabled):Math.min(...enabled)):NaN,x:i};lastTrade=active;
   }
  }
  if(active){
   active.x=i;
   if(i>active.start){
    const hitSl=active.dir===1?b.l<=active.sl:b.h>=active.sl;
    const hitTp=Number.isFinite(active.ext)&&(active.dir===1?b.h>=active.ext:b.l<=active.ext);
    if(hitSl||hitTp){active.end=i;tot++;if(hitTp)wins++;active=null;}
   }
  }
  const width=Math.max(upper-lower,.0001);
  if(Number.isFinite(upper)&&Number.isFinite(lower)&&(upper-b.c)/width<.12&&!up)shapes['Near Upper Band'].push(i);
  if(Number.isFinite(upper)&&Number.isFinite(lower)&&(b.c-lower)/width<.12&&!down)shapes['Near Lower Band'].push(i);
  dashboard={length,frozen:!!frozen,bull,ratio,high,trade:active?.dir??0,tot,wins};
 }
 return {alerts,shapes,channels,lastTrade,dashboard};
}
const same=(a,b,t)=>assert.ok(Number.isNaN(b)?Number.isNaN(a):Math.abs(a-b)<Math.max(1e-8,Math.abs(b)*1e-9),t+': '+a+' vs '+b);
function run(rows,config={},opts={}){
 const out=pine.run(item.code,rows,{tf:'60',sym:'BINANCE:BTCUSDT.P',lastConfirmed:rows.at(-1)?.confirmed!==false,compatV6:true,inputs:inputsFor(config),mintick:0.001,...opts});
 assert.equal(out.err,null);assert.equal(out.builtinTP,true);
 return out;
}
test('registered TP is the original Pine indicator with all 26 inputs, author credit, four shapes and two alarm conditions',()=>{
 assert.equal(item.name,'TP');assert.equal(item.group,'trend');assert.equal(item.code.length,25362);
 assert.equal(createHash('sha256').update(item.code,'utf8').digest('hex'),'4e8d9fb93cc0511e23e6bf0ff147c5ed8c0e5502034d738d71cb88d91af86513');
 const canonical=item.code.replace(/\r\n/g,'\n').trimEnd();let hash=2166136261;for(let i=0;i<canonical.length;i++)hash=Math.imul(hash^canonical.charCodeAt(i),16777619);
 assert.equal(hash>>>0,3315230038);
 const out=run(tape());
 assert.equal(out.meta.kind,'indicator');assert.equal(out.meta.overlay,true);
 assert.ok(item.code.includes('SPB [JOAT]'));assert.equal(out.inputs.length,26);
 assert.deepEqual(Array.from(out.alertConds,a=>a.title),['SPB Break Up','SPB Break Down']);
 assert.deepEqual([...new Set(Array.from(out.shapes,s=>s.title))].sort(),['Break Down','Break Up','Near Lower Band','Near Upper Band']);
 assert.equal(out.tables[0].cells['0,0'].text,'SPB [JOAT]');
 const cell=out.tables[0].cells['0,0'];assert.ok(cell.tc&&cell.bg&&cell.size&&cell.al);
 assert.ok(!out.strat?.trades?.length);
});
for(const [kind,cfg] of [['wave',{}],['wave',{grad:1}],['trend',{grad:8,min:10,max:60,useATR:false,pct:.8,rr1:1.5,rr2:2,rr3:3}],['wave',{src:'hl2',grad:3,min:20,show1:false,show2:true,show3:false,altUp:false}],['flat',{min:5,grad:1}],['wave',{showTP:false,dash:false,altDown:false}]]){
 test('independent source-rule parity '+kind+' '+JSON.stringify(cfg),()=>{
  const rows=tape(320,kind),expected=originalReference(rows,cfg),out=run(rows,cfg);
  for(const [title,want] of Object.entries(expected.shapes))assert.deepEqual(Array.from(out.shapes.filter(s=>s.title===title),x=>x.i),want,title);
  for(let i=0;i<2;i++)assert.deepEqual(Array.from(out.alertConds[i].bars),expected.alerts[i]);
  const bases=out.lines.filter(l=>!l.d&&String(l.color)==='rgba(136,136,136,0.500)');
  // Pine's declared 500-line limit drops the oldest actual objects. A large
  // gradient count contributes 2*N+1 lines per channel; the active TP set
  // keeps its own current/target/extension lines.
  const grad=cfg.grad??4,strokeCount=2*grad+1,lt=expected.lastTrade;
  const targets=lt?lt.targets.filter(Number.isFinite).length:0;
  const latestLines=lt?1+(cfg.showSL===false?0:1)+targets+(targets?1:0):0;
  const skipped=Math.ceil(Math.max(0,expected.channels.length*strokeCount+latestLines-500)/strokeCount);
  const wantedChannels=expected.channels.slice(skipped);
  assert.equal(bases.length,wantedChannels.length);
  wantedChannels.forEach((w,i)=>{const a=bases[i];assert.equal(a.x1,w.x1);assert.equal(a.x2,w.x2);same(a.y1,w.y1,'channel start');same(a.y2,w.y2,'channel end');});
  const labels=out.labels.filter(x=>!x.d),trade=expected.lastTrade;
  if(trade){
   assert.ok(labels.every(l=>l.x===trade.x));
   for(const [prefix,val] of [[trade.dir===1?'BUY':'SELL',trade.e],['SL',cfg.showSL===false?NaN:trade.sl],...trade.targets.map((t,i)=>['TP'+(i+1),t])]){
    const l=labels.find(x=>String(x.text).startsWith(prefix+' '));
    if(Number.isFinite(val)){assert.ok(l,prefix);same(l.y,val,prefix);assert.ok(/\d+\.\d{3}$/.test(l.text));}
   }
   const ent=out.lines.find(l=>!l.d&&l.x1===trade.start&&l.width===2&&Math.abs(l.y1-trade.e)<1e-8);
   assert.ok(ent,'entry line');assert.equal(ent.extend,trade.end==null?'right':'none');if(trade.end!=null)assert.equal(ent.x2,trade.end);
  }else assert.equal(labels.length,0);
  const cells=out.tables[0]?.cells||{};
  if(cfg.dash===false)assert.equal(Object.keys(cells).length,0);
  else{
   assert.equal(Object.keys(cells).length,28);
   assert.equal(cells['1,1'].text,String(expected.dashboard.length));
   assert.equal(cells['3,1'].text,expected.dashboard.frozen?'YES':'NO');
   assert.equal(cells['1,4'].text,expected.dashboard.trade===1?'LONG':expected.dashboard.trade===-1?'SHORT':'FLAT');
   assert.equal(cells['1,6'].text,String(expected.dashboard.tot));
   assert.equal(cells['3,6'].text,(expected.dashboard.tot?expected.dashboard.wins/expected.dashboard.tot*100:0).toFixed(1)+'%');
  }
 });
}
test('unconfirmed last bar cannot create a breakout or fire its alert; closed bar can',()=>{
 const rows=tape(400),ref=originalReference(rows);
 const i=ref.shapes['Break Up'][0],closed=rows.slice(0,i+1),open=structuredClone(closed);open.at(-1).confirmed=false;
 const a=run(closed),b=run(open,{}, {lastConfirmed:true});
 assert.ok(a.alertConds[0].bars.includes(i));assert.ok(!b.alertConds[0].bars.includes(i));
 assert.ok(!b.shapes.some(s=>s.i===i&&s.title.startsWith('Break')));
});
test('one candle, short ATR warmup, opt-out and long tape keep valid object geometry and bounded displayed history',()=>{
 assert.equal(run(tape(1)).lines.length,0);
 const out=run(tape(2000),{grad:8,min:5,atr:300});
 assert.ok(out.lines.filter(l=>!l.d).length<=500);
 assert.ok(out.labels.filter(l=>!l.d).length<=200);
 assert.ok(out.alertConds.length===2);
 assert.equal(run(tape(80),{showSL:false,show1:false,show2:false,show3:false}).labels.filter(l=>!l.d).length,1);
});
test('actual TP canvas renderer extends risk/reward, fits the dashboard and avoids title/price scale/TP label collisions',()=>{
 const rows=tape(240),i=originalReference(rows).shapes['Break Up'][0];
 const visible=rows.slice(0,i+1),out=run(visible),width=190;
 const start=html.indexOf('function* paintPineSteps('),end=html.indexOf('</script>',start);
 assert.ok(start>0&&end>start);
 const drawCtx=vm.createContext({pineRevPresentationShapes:s=>s,pineRevBadgeSlots:()=>new Map(),pineCandleIndex:()=>0});
 vm.runInContext(html.slice(start,end),drawCtx);
 const paths=[],texts=[],scales=[],rects=[],strokes=[],stack=[];let path=[],tr=[1,1,0,0];
 const methods={
  beginPath(){path=[]},moveTo(x,y){path.push([x,y])},lineTo(x,y){path.push([x,y])},
  fill(){paths.push({color:this.fillStyle,points:[...path]})},
  stroke(){strokes.push([...path])},fillText(text,x,y){texts.push({text,x:x*tr[0]+tr[2],y:y*tr[1]+tr[3]})},measureText(text){return {width:String(text).length*7}},
  save(){stack.push([...tr])},restore(){tr=stack.pop()},
  translate(x,y){tr[2]+=x*tr[0];tr[3]+=y*tr[1]},
  fillRect(x,y,w,h){rects.push({left:x*tr[0]+tr[2],right:(x+w)*tr[0]+tr[2],top:y*tr[1]+tr[3],bottom:(y+h)*tr[1]+tr[3]})},
  scale(x,y){scales.push([x,y]);tr[0]*=x;tr[1]*=y}
 };
 const canvas=new Proxy(methods,{get(t,k){return k in t?t[k]:()=>{}},set(t,k,v){t[k]=v;return true}});
 const first=Math.max(0,i-50);
 for(const step of drawCtx.paintPineSteps(canvas,out,{bars:visible,xOf:k=>5+(k-first)*.3,y:p=>200-(p-100)*2,i0:first,i1:i,bw:3,pw:width,mode:'main',top:0,bottom:390})){}
 const rr=paths.filter(p=>['rgba(221,50,107,0.120)','rgba(0,188,212,0.120)'].includes(p.color));
 assert.equal(rr.length,2);assert.ok(rr.every(p=>p.points.some(([x])=>x===width)));
 assert.ok(texts.some(x=>x.text.startsWith('BUY ')));assert.ok(texts.some(x=>x.text.startsWith('TP3 ')));
 assert.ok(texts.some(x=>x.text==='SPB [JOAT]'));assert.ok(scales.some(([x,y])=>x===y&&x<1&&x>0));
 const dashboard=rects.reduce((a,r)=>({left:Math.min(a.left,r.left),right:Math.max(a.right,r.right),top:Math.min(a.top,r.top),bottom:Math.max(a.bottom,r.bottom)}),{left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity});
 assert.ok(dashboard.left>=52-1e-6&&dashboard.right<=width&&dashboard.top>=82&&dashboard.bottom<=390,dashboard);
 for(const l of out.labels.filter(l=>!l.d)){
  const x=5+(l.x-first)*.3,y=200-(l.y-100)*2,w=String(l.text).length*7+8;
  const left=Math.max(0,Math.min(Math.max(x+4,52),width-w-1));
  const text=texts.find(t=>t.text===l.text);
  assert.ok(text.x>=56&&Math.abs(text.y-y)<1e-8,{text,y});
  assert.ok(strokes.some(p=>p.length===2&&p[0][0]===x&&p[1][0]===left-4&&p.every(q=>q[1]===y)),{x,y,left});
  assert.ok(dashboard.right<=Math.min(left,x)||dashboard.left>=Math.max(left+w,x)||dashboard.bottom<=y-10||dashboard.top>=y+10,{dashboard,l});
 }
});

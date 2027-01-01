import fs from 'node:fs';import vm from 'node:vm';import test from 'node:test';import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const src=fs.readFileSync(new URL('../bot-chart-tools.js',import.meta.url),'utf8');
const ctx=vm.createContext({performance,setTimeout,window:{},Date});
vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],ctx);
const source=ctx.PINE_CATALOG.find(x=>x.id==='p_czf_liq_next').code;
vm.runInContext(src.slice(src.indexOf('function revProjected('),src.indexOf('const revProjectionCache')),ctx);
const bars=JSON.parse(fs.readFileSync(new URL('./rev-czf-btc-usdm-daily-2022-2026.json',import.meta.url))).map(([t,o,h,l,c,v])=>({t,o,h,l,c,v,confirmed:true}));
const out=ctx.PusulaPine.run(source,bars,{tf:'D',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs:{'REV · sonraki tek mum renk teyidi':true,'İzleme kırılımında ara kâr %':75}});
test('historical indicator-only projection shows add and trim candidates on the expected closed candles',()=>{
 assert.ok(!out.err,out.err);
 const marks=ctx.revProjected(out,bars,86400000);
 const period=marks.filter(m=>bars[m.i].t>=Date.UTC(2026,9,1)&&bars[m.i].t<Date.UTC(2026,11,10));
 const list=period.map(m=>[new Date(bars[m.i].t).toISOString().slice(0,10),m.side,m.kind]);
 console.log('October–December candidate marks',JSON.stringify(list));
 for(const date of ['2026-10-15','2026-10-24','2026-10-29','2026-11-05'])assert.ok(list.some(x=>x[0]===date&&x[1]===-1&&x[2]==='add'),date);
 for(const date of ['2026-10-21','2026-10-28','2026-11-04','2026-12-07'])assert.ok(list.some(x=>x[0]===date&&x[1]===-1&&x[2]==='tp'),date);
 assert.ok(!list.some(x=>x[0]==='2026-11-28'&&x[2]==='tp'));
 assert.ok(marks.every(x=>!('amount' in x)&&!('price' in x)));
 const last=bars.map((b,i)=>i===bars.length-1?{...b,confirmed:false}:b);assert.ok(ctx.revProjected(out,last,86400000).every(m=>m.i<last.length-1));
});
test('bot is authoritative: raw execution badges are suppressed even when no actual fill matches',()=>{
 assert.match(src,/if\(!\(pref\?\.attached&&pref\.visible\)&&!revIndicator\)continue/);
 assert.match(src,/canPreview=t=>t<recordedStart/);
 assert.match(src,/Array\.isArray\(preview\)/);
 assert.match(html,/out\.shapes\.filter\(sh=>!revBotExecutionShape\(sh\)&&!revBotDivergenceShape\(sh\)\)/);
 const chartCtx=vm.createContext({libraryDefaultById:new Map([['p_czf_liq_next',{code:source}]])});
 vm.runInContext(html.slice(html.indexOf('const REV_BOT_SIGNAL_INPUTS='),html.indexOf('function czfPineOptions(')),chartCtx);
 for(const title of ['REV giriş LONG','REV giriş SHORT','REV çıkış LONG','REV ara kâr SHORT','REV koruyucu stop LONG','REV ekleme SHORT','Long etiketi','Short etiketi'])assert.equal(chartCtx.revBotExecutionShape({title}),true,title);
 for(const title of ['REV NU LONG','REV GU SHORT','RBB HH','RBB LL'])assert.equal(chartCtx.revBotExecutionShape({title}),false,title);
 const original={id:'p_czf_liq_next',code:source},wrong={'RBB pivot sağ/sol mum':9,'REV · sonraki tek mum renk teyidi':false,'İzleme kırılımında ara kâr %':25,'RBB bölgelerini göster':false};
 const effective=chartCtx.revBotChartInputs(original,wrong);
 assert.equal(effective['RBB pivot sağ/sol mum'],5);assert.equal(effective['REV · sonraki tek mum renk teyidi'],true);assert.equal(effective['İzleme kırılımında ara kâr %'],75);assert.equal(effective['RBB bölgelerini göster'],false);
 assert.equal(wrong['RBB pivot sağ/sol mum'],9,'user saved indicator settings not overwritten');assert.equal(chartCtx.revBotChartInputs({...original,code:'custom'},wrong),wrong);
 assert.match(html,/isOriginalRevBotStudy\(item\)&&Object.hasOwn\(REV_BOT_SIGNAL_INPUTS,field.key\)\?\{locked:true/);assert.match(html,/if\(field.locked\)return field.def/);
});

test('shared REV canvas renders clean badges, divergence, percentages and net without overlap',()=>{
 const rendererCtx=vm.createContext({window:{}});
 vm.runInContext(src.slice(src.indexOf('const entryMoney='),src.indexOf('const trade=')),rendererCtx);
 vm.runInContext(src.slice(src.indexOf('function drawRevLabels('),src.indexOf('window.__pcPaintOtherBots=')),rendererCtx);
 const draw=rendererCtx.window.__pcDrawRevLabels;
 const bars=Array.from({length:6},(_,i)=>({t:i*1000,h:110,l:90}));
 const env={bars,curTf:{ms:1000},i0:0,i1:5,pw:400,mainH:250,bw:20,xOf:i=>40+i*60,y:v=>210-v};
 const marks=[],rects=[],fake={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},measureText(t){return {width:t.length*6}},fillText(t,x,y){marks.push({t,x,y,color:this.fillStyle})},fillRect(x,y,w,h){rects.push({x,y,w,h})}};
 const position={t:999,entry:100,side:-1,cashAtEntry:1000,money:{kind:'cash',amount:1000},bt:true,signalAt:1000,adds:[{at:3000,price:98,margin:500,cashAtAdd:1000}],closes:[{t:2000,price:91,kind:'TP1',amount:750,pct:75,net:42}]};
 draw(fake,env,[position],t=>Math.floor(t/1000),new Map(),{plots:[{title:'REV gerçek giriş nedeni',v:[2]}],shapes:[{title:'REV GU SHORT',i:0},{title:'REV NU LONG',i:4}]});
 const texts=marks.map(m=>m.t);for(const t of ['SAT','GU','NU','(1.000$)','(%100)','TP','(750$)','(%75)','(+42$)','S-EK','(500$)','(%50)'])assert.ok(texts.includes(t),t);
 assert.ok(!texts.some(t=>/≈|tem\.|önizleme|TP1/.test(t)));assert.equal(rects.length,5);
 const short=marks.find(m=>m.t==='SAT'),gu=marks.find(m=>m.t==='GU'),amount=marks.find(m=>m.t==='(1.000$)');assert.ok(short.y>gu.y&&gu.y>amount.y);
 for(const a of marks)for(const b of marks)if(a!==b&&a.x===b.x)assert.ok(Math.abs(a.y-b.y)>=12,JSON.stringify([a,b]));
});

test('REV reversal separates previous exit from new entry on the same candle, GU once, directional triangle attached',()=>{
 const sandbox=vm.createContext({window:{}});
 vm.runInContext(src.slice(src.indexOf('const entryMoney='),src.indexOf('const trade=')),sandbox);
 vm.runInContext(src.slice(src.indexOf('function drawRevLabels('),src.indexOf('window.__pcPaintOtherBots=')),sandbox);
 const draw=sandbox.window.__pcDrawRevLabels;
 const bars=Array.from({length:4},(_,i)=>({t:i*1000,h:110,l:90}));
 const env={bars,curTf:{ms:1000},i0:0,i1:3,pw:390,mainH:300,bw:20,xOf:i=>60+i*70,y:v=>250-v};
 for(const side of [-1,1]){
  const marks=[],rects=[],paths=[];let path=[];
  const ctx={save(){},restore(){},beginPath(){path=[]},moveTo(x,y){path.push([x,y])},lineTo(x,y){path.push([x,y])},closePath(){},fill(){paths.push({points:path,color:this.fillStyle})},measureText(t){return {width:t.length*6}},fillText(t,x,y){marks.push({t,x,y})},fillRect(x,y,w,h){rects.push({x,y,w,h,color:this.fillStyle})}};
  const newTag=side===-1?'SAT':'AL',priorTag=side===-1?'AL':'SAT';
  const old={t:999,entry:100,side:-side,cashAtEntry:114,money:{kind:'cash',amount:114},bt:true,signalAt:1000,adds:[],closes:[{t:2000,price:99,kind:'REV_EXIT',amount:114,pct:100,net:-.37}]};
  const next={t:1999,entry:99,side,cashAtEntry:113,money:{kind:'cash',amount:113},bt:true,signalAt:2000,adds:[],closes:[]};
  draw(ctx,env,[old,next],t=>Math.floor(t/1000),new Map(),{plots:[{title:'REV gerçek giriş nedeni',v:[0,2]}],shapes:[{title:'REV GU '+(side===-1?'SHORT':'LONG'),i:1}]});
  const text=marks.map(m=>m.t);
  assert.equal(text.filter(x=>x==='GU').length,1);
  assert.equal(text.filter(x=>x==='(%100)').length,3); // old entry, old exit, new entry
  assert.ok(text.includes('(-0,37$)'));assert.ok(!text.includes('(-0$)'));
  const opening=marks.find(m=>m.t===newTag),exit=marks.find(m=>m.t==='ÇIKIŞ'),gu=marks.find(m=>m.t==='GU'),enterCash=marks.find(m=>m.t==='(113$)');
  assert.equal(opening.x,exit.x);assert.equal(opening.x,gu.x);
  if(side===-1){assert.ok(opening.y<env.y(110));assert.ok(exit.y>env.y(90));assert.ok(opening.y>gu.y&&gu.y>enterCash.y);}
  else {assert.ok(opening.y>env.y(90));assert.ok(exit.y<env.y(110));assert.ok(opening.y<gu.y&&gu.y<enterCash.y);}
  const expectedColor=side===1?'#2563eb':'#ea580c',badge=rects.find(r=>r.color===expectedColor&&r.y===opening.y);
  assert.ok(badge);const edge=side===1?badge.y:badge.y+11;
  assert.ok(paths.some(p=>p.color===expectedColor&&p.points[0]?.[1]===edge&&p.points[1]?.[1]===edge-side*6&&p.points[2]?.[1]===edge));
  // A reversal puts the exit on the other side from an ordinary close.
  const closing=rects.find(r=>r.color==='#dc2626'&&r.y===exit.y),base=side===1?closing.y+closing.h:closing.y;
  const tail=paths.find(p=>p.color===closing.color);
  assert.deepEqual(tail?.points.slice(0,3),[[exit.x-5,base],[exit.x,base+side*6],[exit.x+5,base]]);
  assert.ok(text.includes(priorTag));
 }
});

test('RBB visible name distinguishes old VWAP indicator without changing canonical source',()=>{
 const item=ctx.PINE_CATALOG.find(x=>x.id==='p_czf_liq_next'),old=ctx.PINE_CATALOG.find(x=>x.id==='p_czf_makine_rbb_vwap');
 assert.equal(item.name,'RBB');assert.equal(old.name,'RBB · VWAP');assert.match(item.code,/indicator\("REV-CZF"/);
 assert.match(src,/\['rev','RBB Bot','RBB'\]/);
});
test('RBB entry stays on its candle wick regardless of collision, pan or clipping',()=>{
 const sandbox=vm.createContext({window:{}});vm.runInContext(src.slice(src.indexOf('const entryMoney='),src.indexOf('const trade=')),sandbox);vm.runInContext(src.slice(src.indexOf('function drawRevLabels('),src.indexOf('window.__pcPaintOtherBots=')),sandbox);
 const draw=sandbox.window.__pcDrawRevLabels,bars=[{t:0,h:110,l:90},{t:1000,h:110,l:90},{t:2000,h:110,l:90}],pos=side=>({t:1001,entry:100,side,cashAtEntry:1000,money:{kind:'cash',amount:1000},bt:false,adds:[],closes:[]});
 const render=(side,offset,x=1,prior=0)=>{const marks=[],clips=[];const c={save(){},restore(){},beginPath(){},rect(...a){clips.push(a)},clip(){},moveTo(){},lineTo(){},closePath(){},fill(){},fillRect(){},measureText(t){return{width:t.length*6}},fillText(t,x,y){marks.push({t,x,y})}};const e={bars,curTf:{ms:1000},i0:0,i1:2,pw:120,mainH:100,bw:10,xOf:i=>x+(i-1)*8,y:v=>offset-v},stack=new Map([['1|'+(side===1?'belowbar':'abovebar'),prior]]);draw(c,e,[pos(side)],t=>Math.floor(t/1000),stack,null);return{marks,clips}};
 // LONG: low at 80, text partly visible below, no previous layout's stack or x clamp.
 let z=render(1,170,1,72);assert.deepEqual(z.clips,[[0,0,120,100]]);assert.deepEqual(z.marks.find(m=>m.t==='AL'),{t:'AL',x:1,y:91});
 // Move candle down 30px beyond bottom. Do not flip to above or clamp.
 z=render(1,200,1,72);assert.ok(!z.marks.some(m=>m.t==='AL'));
 // SHORT: high at 19, the nearest badge is partly above the viewport; stays with candle.
 z=render(-1,129,119,72);const sh=z.marks.find(m=>m.t==='SAT');assert.ok(sh);assert.equal(sh.x,119);assert.ok(sh.y<19);
 // Move it fully above the chart: do not draw it on the underside.
 z=render(-1,90,119,72);assert.ok(!z.marks.some(m=>m.t==='SAT'));
});

test('RBB TP, exit and compact addition badges point to their own candle; SL, NU and GU stay plain',()=>{
 const sandbox=vm.createContext({window:{}});
 vm.runInContext(src.slice(src.indexOf('const entryMoney='),src.indexOf('const trade=')),sandbox);
 vm.runInContext(src.slice(src.indexOf('function drawRevLabels('),src.indexOf('window.__pcPaintOtherBots=')),sandbox);
 const bars=Array.from({length:7},(_,i)=>({t:i*1000,h:110,l:90}));
 for(const side of [-1,1])for(const offset of [0,17.5]){
  const badges=[],paths=[];let path=[],rect;
  const ctx={save(){},restore(){},beginPath(){path=[]},moveTo(x,y){path.push([x,y])},lineTo(x,y){path.push([x,y])},closePath(){},
   fill(){paths.push({points:path,color:this.fillStyle})},fillRect(x,y,w,h){rect={x,y,w,h,color:this.fillStyle}},
   fillText(text,x,y){if(rect?.y===y)badges.push({...rect,text,cx:x})}};
  const env={bars,curTf:{ms:1000},i0:0,i1:6,pw:390,mainH:300,bw:20,xOf:i=>20+i*50+offset,y:v=>250-v-offset};
  const trade={t:-1,side,closes:[{t:100,price:95,kind:'TP1',net:1},{t:1100,price:97,kind:'REV_EXIT',net:-2}]};
  const candidates=['tp','exit','stop','add'].map((kind,n)=>({i:n+2,kind,side}));
  const shapes=[{i:6,title:'REV NU LONG'},{i:6,title:'REV GU SHORT'}];
  sandbox.window.__pcDrawRevLabels(ctx,env,[trade],t=>Math.floor(t/1000),new Map(),{shapes},candidates);
  const arrows=paths.filter(p=>p.color!=='#ff7900');
  assert.equal(arrows.length,5);
  for(const [i,tag] of ['TP','ÇIKIŞ','TP?','ÇIKIŞ?'].entries()){
   const b=badges.find(b=>b.text===tag),x=env.xOf(i);
   assert.equal(b.cx,x);assert.equal(b.x+b.w/2,x);
   const edge=side===1?b.y+b.h:b.y;
   assert.equal(b.color,['#16a34a','#dc2626'][i]??(side===1?'#2563eb':'#ea580c'));
   const arrow=arrows.find(a=>a.points[1][0]===x);
   assert.equal(arrow.color,b.color);
   assert.deepEqual(arrow.points,[[x-5,edge],[x,edge+side*6],[x+5,edge],[x+5,edge-side],[x-5,edge-side]]);
  }
  for(const tag of ['SL?','NU','GU'])assert.ok(badges.some(b=>b.text===tag));
  const add=badges.find(b=>b.text===(side===1?'A-EK?':'S-EK?')),x=env.xOf(5);
  assert.equal(add.cx,x);assert.equal(add.color,side===1?'#2563eb':'#ea580c');
  const edge=side===1?add.y:add.y+add.h;
  const tip=arrows.find(a=>a.points[1][0]===x);
  assert.equal(tip.color,add.color);
  assert.deepEqual(tip.points,[[x-5,edge],[x,edge-side*6],[x+5,edge]]);
 }
});

test('RBB projected entries use AL?/SAT? with attached directional tips and preserve NU/GU',()=>{
 const renderer=vm.createContext({window:{}});
 vm.runInContext(src.slice(src.indexOf('const entryMoney='),src.indexOf('const trade=')),renderer);
 vm.runInContext(src.slice(src.indexOf('function drawRevLabels('),src.indexOf('window.__pcPaintOtherBots=')),renderer);
 const env={bars:[{h:100,l:90},{h:110,l:95}],curTf:{ms:1000},i0:0,i1:1,pw:300,mainH:300,bw:20,xOf:i=>75+i*90,y:v=>240-v};
 const texts=[],paths=[];let path;
 const cv={save(){},restore(){},beginPath(){path=[]},moveTo(x,y){path.push([x,y])},lineTo(x,y){path.push([x,y])},closePath(){},
  fill(){paths.push([this.fillStyle,path])},fillRect(){},measureText(t){return{width:t.length*6}},fillText(t){texts.push(t)}};
 renderer.window.__pcDrawRevLabels(cv,env,[],()=>-1,new Map(),{plots:[{title:'REV gerçek giriş nedeni',v:[1,2]}]},[{i:0,side:1,kind:'entry'},{i:1,side:-1,kind:'entry'}]);
 assert.deepEqual(texts,['AL?','NU','GU','SAT?']);
 assert.deepEqual(paths.map(([c])=>c),['#2563eb','#ea580c']);
 assert.deepEqual(paths.map(([,p])=>p[1][0]),[75,165]);
});

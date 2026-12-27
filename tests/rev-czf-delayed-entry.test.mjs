import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {revCzfSignals} from '../cloudflare/rev-czf-generated.mjs';
const cx=vm.createContext({performance,setTimeout});vm.runInContext(fs.readFileSync(new URL('../index.html',import.meta.url),'utf8').match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);const src=cx.PINE_CATALOG.find(x=>x.id==='p_czf_liq_next').code;
const bars=JSON.parse(fs.readFileSync(new URL('rev-czf-btc-usdm-daily-2022-2026.json',import.meta.url),'utf8')).map(([t,o,h,l,c,v])=>({t,closeTime:t+86400000,o,h,l,c,v,confirmed:true}));
const run=(b,inputs={},lastConfirmed=true,source=src)=>{const r=cx.PusulaPine.run(source+'\nplot(longSignal?1:shortSignal?-1:0,title="raw")\nplot(strictReady?1:0,title="strict ready")\nplot(strictAt,title="strict at")',b,{tf:'D',sym:'BTCUSDT.P',compatV6:true,lastConfirmed,inputs});assert.equal(r.err,null);return r};const at=(y,m,d)=>bars.findIndex(b=>b.t===Date.UTC(y,m-1,d));
const has=(r,i,text)=>r.shapes.some(s=>s.i===i&&s.text===text);
test('HH/LL-dependent delayed entry, S distinct from LO/SH, server parity both directions',()=>{
 for(const mirror of [false,true]){
 const b=mirror?bars.map(x=>({...x,o:200000-x.o,h:200000-x.l,l:200000-x.h,c:200000-x.c})):bars;
 const r=run(b),raw=r.plots.find(p=>p.title==='raw').v;
 assert.equal(r.inputs.find(x=>x.title==='REV · sonraki tek mum renk teyidi').def,true);assert.equal(r.inputs.find(x=>x.title==='İzleme kırılımında ara kâr %').def,75);
 const entry=mirror?'SH':'LO',other=mirror?'LO':'SH';
 assert.ok(has(r,at(2023,3,14),entry));assert.ok(has(r,at(2023,3,15),'S'));assert.ok(!has(r,at(2023,3,15),other));assert.ok(!has(r,at(2023,3,16),other));assert.ok(!has(r,at(2023,3,17),other));
 assert.ok(!has(run(b.slice(0,at(2023,3,14)+1).map((x,i)=>({...x,confirmed:i!==at(2023,3,14)})),{},false),at(2023,3,14),entry));
 const entries=r.shapes.filter(s=>s.text==='LO'||s.text==='SH'),hh=r.plots.find(p=>p.title==='REV teyitli HH').v,ll=r.plots.find(p=>p.title==='REV teyitli LL').v;for(const s of entries.slice(1)){const side=s.text==='LO'?1:-1;if(r.plots.find(p=>p.title==='strict ready').v[s.i]===1){const anchor=r.plots.find(p=>p.title==='strict at').v[s.i-1];assert.ok(s.i-anchor>=1&&s.i-anchor<=6);assert.ok(side*(b[s.i].c-(side===1?b[anchor].h:b[anchor].l))>0);assert.ok(has(r,s.i,'S'));continue;}if(raw[s.i]===side && r.plots.find(p=>p.title==="REV gerçek giriş nedeni").v[s.i]===2){assert.ok(has(r,s.i,"GU"));continue;}const anchor=raw.slice(0,s.i).findLastIndex(v=>v!==0);assert.ok(anchor>=0&&raw[anchor]===side);const age=s.i-anchor,level=side===1?ll[anchor]:hh[anchor],outside=Number.isFinite(level)&&side*(b[anchor].c-level)<0,inside=Number.isFinite(level)&&side*(b[anchor].c-level)>0;assert.ok(age>=1);if(outside){assert.ok(age<=6);if(age===1)assert.ok(side*(b[s.i].c-b[s.i].o)>0);else assert.ok(side*(b[s.i].c-(side===1?b[anchor].h:b[anchor].l))>0);}else{assert.ok(side*(b[s.i].c-b[s.i].o)>0);if(!inside)assert.equal(age,1);}}
 const masks=revCzfSignals(b.map(x=>({openTime:x.t,closeTime:x.closeTime,open:x.o,high:x.h,low:x.l,close:x.c,volume:x.v})),{},'D','BTCUSDT.P');for(let i=0;i<b.length;i++)assert.equal(masks[i],(has(r,i,'LO')?1:0)|(has(r,i,'SH')?2:0));
 }
});
test('four-year 100 USDT full balance, live execution labels, TP 75% and fees reproduce revised outcome',()=>{
 const r=run(bars),entries=new Map(),exits=new Set(),tp=new Set();for(const s of r.shapes){if(s.text==='LO'||s.text==='SH')entries.set(s.i,s.text==='LO'?1:-1);if(s.text==='S')exits.add(s.i);if(s.text==='TP1')tp.add(s.i);}
 let cash=100,pos=null,mark=100,peak=100,dd=0,n=0,wins=0;function close(b,q){let px=b.c*(1-pos.side*.0002),net=q*pos.size*(pos.side*(px/pos.entry-1)-.0005*(1+px/pos.entry));cash+=net;pos.net+=net;pos.rem-=q;if(pos.rem<1e-9){n++;wins+=pos.net>0;pos=null;}}
 for(let i=at(2023,1,1);i<bars.length;i++){let b=bars[i];if(exits.has(i)&&pos)close(b,pos.rem);if(entries.has(i)&&!pos){let side=entries.get(i);pos={side,entry:b.c*(1+side*.0002),size:cash,rem:1,net:0};}if(tp.has(i)&&pos&&pos.rem===1)close(b,.75);mark=cash+(pos?pos.rem*pos.size*(pos.side*(b.c*(1-pos.side*.0002)/pos.entry-1)-.0005*(1+b.c*(1-pos.side*.0002)/pos.entry)):0);peak=Math.max(peak,mark);dd=Math.max(dd,(peak-mark)/peak*100);}
 assert.equal(n,63);assert.equal(wins,33);assert.ok(Math.abs(mark-499.295913822903)<1e-6);assert.ok(Math.abs(dd-41.15619856721902)<1e-6);
});
test('tracking step covers the full candle from its left boundary, not the preceding candle level',()=>{
 const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');const a=html.indexOf('function pineRevStepPath('),z=html.indexOf('function* paintPineSteps',a);const f=vm.runInNewContext(html.slice(a,z)+'\npineRevStepPath');const path=[],ctx={moveTo:(x,y)=>path.push(['M',x,y]),lineTo:(x,y)=>path.push(['L',x,y])};f(ctx,[{x:10,y:57594},{x:20,y:58654}],10);assert.deepEqual(path,[['M',5,57594],['L',15,57594],['L',15,58654],['L',25,58654]]);
});

test('RBB filter excludes Aug 28 old candidate and June 5 unwanted exit; strict wick confirmation remains in isolated old candidate',()=>{
 const i=at(2026,8,28);
 const noRbbFilter=src.replace(/ and \(na\(rbbPrevious(?:HH|LL)\) or rbb(?:MainUpZoneHigh|MainDownZoneLow|TurnShortTop|TurnLongBottom) [<>]= rbbPrevious(?:HH|LL)\)/g,'');
 for(const mirror of [false,true]){
  const source=mirror?bars.map(x=>({...x,o:200000-x.o,h:200000-x.l,l:200000-x.h,c:200000-x.c})):bars;
  const side=mirror?'LO':'SH',r=run(source);assert.ok(!has(r,i,'S'));assert.ok(!has(r,i,side));assert.ok(!has(r,at(2025,6,5),'S'));
  for(let j=i+1;j<=i+6;j++)assert.ok(!has(r,j,side));
  const b=source.slice(0,i+2),old=b[i+1],v=mirror?{o:124000,h:125000,l:123100,c:123300}:{o:76000,h:76900,l:75000,c:76700};b[i+1]={...old,...v};
  const confirmed=run(b,{},true,noRbbFilter);assert.ok(has(confirmed,i+1,side));assert.ok(has(confirmed,i+1,'S'));assert.ok(!has(confirmed,i,'S'));
  assert.ok(!has(run(b.map((x,j)=>({...x,confirmed:j!==i+1})),{},false,noRbbFilter),i+1,side));
 }
});

test('GU confirmed Aug 18 closes old and opens new on the same candle, mirrored; incomplete candle does not execute',()=>{const i=at(2026,8,18);for(const mirror of [false,true]){const b=mirror?bars.map(x=>({...x,o:200000-x.o,h:200000-x.l,l:200000-x.h,c:200000-x.c})):bars;const side=mirror?'SH':'LO',r=run(b);assert.ok(has(r,i,side));assert.ok(has(r,i,'GU'));assert.ok(has(r,i,'S'));assert.ok(!has(r,i+1,side));assert.ok(!has(run(b.slice(0,i+1).map((x,j)=>({...x,confirmed:j!==i})),{},false),i,side));}});

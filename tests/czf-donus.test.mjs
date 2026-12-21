import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cx=vm.createContext({performance,setTimeout});
vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const item=cx.PINE_CATALOG.find(x=>x.id==='p_czf_donus');
const previous=cx.PINE_CATALOG.find(x=>x.id==='p_czf_liq');
const raw=JSON.parse(fs.readFileSync(new URL('./czf-btc-30m-dec20.json',import.meta.url)));
const set=raw.bars.map(([o,h,l,c,v],i)=>({t:raw.start+i*raw.step,closeTime:raw.start+(i+1)*raw.step,o,h,l,c,v,confirmed:true}));
const run=(bars=set,tf='30',study=item,lastConfirmed=true)=>cx.PusulaPine.run(study.code,bars,{tf,sym:'BINANCE:BTCUSDT.P',compatV6:true,lastConfirmed});
const signals=out=>Array.from(out.shapes,x=>[x.i,x.title]);
test('new library indicator is visual only and keeps CZF-LIQ separate',()=>{
 assert.equal(item.name,'CZF Dönüş');
 assert.equal(item.visualOnly,true);
 assert.ok(previous?.code.includes('CZF-LIQ'));
 assert.ok(html.includes('libItems().filter(it=>!it.visualOnly'));
 assert.deepEqual(signals(run(set,'60')),[]);
});
test('BTC fixture marks the sweep first, strict close confirmation later, and cancels failed zones',()=>{
 const out=run();assert.equal(out.err,null);
 assert.ok(out.boxes.some(b=>b.left===47&&b.right===51&&b.text==='Aday iptal'));
 const long=out.boxes.find(b=>b.left===69);
 assert.equal(long.text,'Yukarı dönüş onaylandı');assert.equal(long.right,83);
 assert.equal(set[69].l,long.bottom);assert.ok(set[69].c>long.top);
 assert.ok(signals(out).some(([i,s])=>i===69&&s==='Yukarı dönüş adayı'));
 assert.ok(signals(out).some(([i,s])=>i===83&&s==='Long onayı'));
 assert.ok(signals(out).some(([,s])=>s==='Short onayı'));
 const open=run(set.slice(0,84).map((b,i)=>i===83?{...b,confirmed:false}:b),'30',item,false);
 assert.ok(!signals(open).some(([i])=>i===83));
 const same=run(set.slice(0,84).map((b,i)=>i===83?{...b,c:set[82].c}:b));
 assert.ok(!signals(same).some(([i,s])=>i===83&&s==='Long onayı'));
});
test('prefix replay matches full-chart signals, including mirrored counts',()=>{
 const full=run();
 for(const i of new Set([46,48,69,70,82,83,84,119,180,259,...signals(full).map(([i])=>i+1)])){
   assert.deepEqual(signals(run(set.slice(0,i))),signals(full).filter(([j])=>j<i));
 }
 const mirror=set.map(b=>({...b,o:100000-b.o,c:100000-b.c,h:100000-b.l,l:100000-b.h}));
 const reverse=new Map([['Yukarı dönüş adayı','Aşağı dönüş adayı'],['Aşağı dönüş adayı','Yukarı dönüş adayı'],['Long onayı','Short onayı'],['Short onayı','Long onayı'], ...['Takip eden stop','Ters onay'].flatMap(k=>[[`Long çıkış · ${k}`,`Short çıkış · ${k}`],[`Short çıkış · ${k}`,`Long çıkış · ${k}`]])]);
 const normalize=arr=>arr.map(a=>a.join(':')).sort();
 assert.deepEqual(normalize(signals(run(mirror))),normalize(signals(full).map(([i,s])=>[i,reverse.get(s)])));
});

const runVote=(bars=set, extra={})=>cx.PusulaPine.run(item.code,bars,{
 tf:'30',sym:'BINANCE:BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs:{'Onay modu':'Çoğunluk Onayı'},...extra
});
const confirmations=out=>signals(out).filter(([,s])=>s.endsWith('onayı'));
const values=(out,title)=>Array.from(out.plots.find(p=>p.title===title).v);
test('majority requires 3 of 4, skips a classic signal with only two votes, and works in both directions',()=>{
 const full=runVote();assert.equal(full.err,null);
 assert.deepEqual(confirmations(full),[[88,'Long onayı'],[160,'Long onayı'],[229,'Short onayı']]);
 assert.equal(values(full,'Kullanılan oy sayısı')[159],4);
 assert.equal(values(full,'Long onay oyu')[83],2);
 assert.ok(full.boxes.filter(b=>b.text.includes('onaylandı')).every(b=>b.text.endsWith('3/4')));
 const unclosed=set.slice(0,161).map((b,i)=>i===160?{...b,confirmed:false}:b);
 assert.deepEqual(confirmations(runVote(unclosed,{lastConfirmed:false})),[[88,'Long onayı']]);
 for(const n of [70,84,159,160,212,253])assert.deepEqual(confirmations(runVote(set.slice(0,n))),confirmations(full).filter(([i])=>i<n));
});
test('three independently supplied series contribute only one breadth vote; missing or duplicate entries do not vote',()=>{
 const inputs={'Onay modu':'Çoğunluk Onayı','Katılım sepeti 1':'TEST:A','Katılım sepeti 2':'TEST:B','Katılım sepeti 3':'TEST:C'};
 const requests=new Set();
 const feeds=Object.fromEntries(['TEST:A','TEST:B','TEST:C'].map((key,n)=>[key,set.map((b,i)=>{
   const q=100*(n+1)+i;return {...b,o:q-.25,h:q+1,l:q-1,c:q};
 })]));
 const breadth=runVote(set,{inputs,ext:(sym,tf)=>{requests.add(sym);return feeds[sym]||[]}});
 assert.equal(breadth.err,null);
 assert.ok(['TEST:A','TEST:B','TEST:C'].every(k=>requests.has(k)));
 const counted=values(breadth,'Kullanılan oy sayısı');
 assert.equal(counted[83],5);
 assert.ok(confirmations(breadth).some(([i,s])=>i===83&&s==='Long onayı'));
 assert.equal(values(breadth,'Long onay oyu')[83],3);
 assert.ok(breadth.boxes.some(b=>b.text.endsWith('3/5')));
 for(const mode of ['missing','duplicate']){
   const args=mode==='missing'?inputs:{...inputs,'Katılım sepeti 3':'TEST:A'};
   const out=runVote(set,{inputs:args,ext:sym=>sym==='TEST:C'?[]:feeds[sym]||[]});
   assert.equal(values(out,'Kullanılan oy sayısı')[83],4);
   assert.deepEqual(confirmations(out),confirmations(runVote()));
 }
});

test('ARSI and its average exactly match 34 RMA / 21 TMA from ARSI MTF Sade',()=>{
 const lib=cx.PINE_CATALOG.find(x=>x.id==='n_arsi');
 const charts=cx.PusulaPine.run(lib.code,set,{tf:'30',sym:'BINANCE:BTCUSDT.P',compatV6:true,lastConfirmed:true});
 const out=runVote();
 assert.equal(charts.err,null);
 assert.deepEqual(values(out,'ARSI (34 RMA)'),values(charts,'Grafik ARSI'));
 assert.deepEqual(values(out,'ARSI ortalaması (21 TMA)'),values(charts,'Grafik ARSI ortalaması'));
 const avg=values(out,'ARSI ortalaması (21 TMA)');
 assert.ok(avg[88]>avg[87]);
});

test('exit stop starts at the sweep, only tightens, and triggers on close rather than wick',()=>{
 const withStop=(bars=set,lastConfirmed=true)=>cx.PusulaPine.run(item.code,bars,{
  tf:'30',sym:'BINANCE:BTCUSDT.P',compatV6:true,lastConfirmed,inputs:{'Takip eden stop çizgisi':true}
 });
 const full=withStop();
 const stop=values(full,'Long takip stopu');
 assert.equal(stop[83],42488.8);
 assert.equal(stop[93],42488.8);
 assert.equal(stop[94],44911.9);
 assert.equal(stop[97],44911.9);
 assert.ok(signals(full).some(([i,s])=>i===98&&s==='Long çıkış · Takip eden stop'));
 assert.ok(!confirmations(full).some(([i])=>i===98));
 for(const close of [44911.9,44920]){
  const bars=set.slice(0,99).map((b,i)=>i===98?{...b,c:close}:b);
  assert.ok(bars[98].l<44911.9);
  assert.ok(!signals(withStop(bars)).some(([i,s])=>i===98&&s.includes('çıkış')));
 }
 const open=set.slice(0,99).map((b,i)=>i===98?{...b,confirmed:false}:b);
 assert.ok(!signals(withStop(open,false)).some(([i,s])=>i===98&&s.includes('çıkış')));
 const liveSignals=confirmations(full);
 assert.deepEqual(liveSignals,[[83,'Long onayı'],[102,'Long onayı'],[158,'Long onayı'],[211,'Short onayı'],[251,'Long onayı']]);
});

const runBalanced=(bars=set,extra={},lastConfirmed=true)=>cx.PusulaPine.run(item.code,bars,{
 tf:'30',sym:'BINANCE:BTCUSDT.P',compatV6:true,lastConfirmed,inputs:{'Onay modu':'Dengeli',...extra}
});
test('Balanced requires meaningful sweeps, counts structure once, and can confirm without ARSI',()=>{
 const o=runBalanced();assert.equal(o.err,null);
 assert.deepEqual(confirmations(o),[[158,'Long onayı'],[211,'Short onayı']]);
 assert.ok(o.boxes.some(b=>b.left===157&&b.right===158&&b.text.endsWith('Yapı + Hacim')));
 assert.ok(o.boxes.some(b=>b.left===208&&b.right===211&&b.text.endsWith('Yapı + Hacim')));
 assert.equal(values(o,'Long onay oyu')[158],2);
 assert.equal(values(o,'Short onay oyu')[211],2);
 const permissive=runBalanced(set,{'Dengeli · Asgari fitil süpürmesi (ATR)':0});
 assert.ok(confirmations(permissive).some(([i])=>i===102));
 assert.ok(!confirmations(o).some(([i])=>i===102));
 assert.deepEqual(confirmations(runBalanced(set,{'Dengeli · Bölgeden azami uzaklık (ATR)':1})),[]);
 const noVolume=set.map(b=>({...b,v:0}));
 const noVolumeOutput=runBalanced(noVolume);
 assert.ok(!confirmations(noVolumeOutput).some(([i])=>i===158));
 const open=set.slice(0,159).map((b,i)=>i===158?{...b,confirmed:false}:b);
 assert.deepEqual(confirmations(runBalanced(open,{},false)),[]);
});

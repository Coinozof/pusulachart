// Archived historical research regression fixture; not the live REV-CZF logic.
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import test from 'node:test';
const H=3600000,cx=vm.createContext({performance,setTimeout}),h=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');vm.runInContext(h.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const src=fs.readFileSync(new URL('./fixtures/rev-czf-retired-202612231955.pine',import.meta.url),'utf8'),start=src.indexOf('// Ana dönüş kuralı:'),end=src.indexOf('plotshape(longSignal,');const code='//@version=6\nindicator("REV-CZF")\nbool longSignal = false\nbool shortSignal = false\n'+src.slice(start,end)+'\nplot(rbbMainLong?1:0,title="RL")\nplot(rbbMainShort?1:0,title="RS")';
const run=(a,mirror=false,lastConfirmed=true)=>{const b=a.map(([o,h,l,c],i)=>({t:Date.UTC(2026,0,1)+i*H,o:mirror?200-o:o,h:mirror?200-l:h,l:mirror?200-h:l,c:mirror?200-c:c,v:100,confirmed:i!==a.length-1||lastConfirmed,closeTime:Date.UTC(2026,0,1)+(i+1)*H}));const r=cx.PusulaPine.run(code,b,{tf:'60',sym:'BTCUSDT.P',compatV6:true,lastConfirmed});assert.equal(r.err,null);return r.plots.find(p=>p.title===(mirror?'RL':'RS')).v.flatMap((v,i)=>v===1?[i]:[])};
const flat=()=>[105,106,104,105];const seed=()=>{let a=Array.from({length:42},flat);a[10]=[100,120,95,103];a[25]=[104,110,103,107];a.push([105,106,100,101]);return a};const breach=[101,121,101,119],close=[119,119,98,99],wick=[119,119,98,101],wait=[115,119,107,115];
test('confirmed pivot, mirrored twelve-bar boundary, strict wick breach, confirmed bars and uninterrupted runs',()=>{for(const m of [false,true]){
 let a=seed();a.push(breach,close);assert.deepEqual(Array.from(run(a,m)),[44]);
 a=seed();a.push([101,115,101,114],[114,115,98,99]);assert.deepEqual(Array.from(run(a,m)),[44],'prior 34-bar extreme no longer required');
 a=seed();a.push(breach,wick,...Array.from({length:10},()=>wait),close);assert.deepEqual(Array.from(run(a,m)),[44],'first wick breach despite inside close');
 a=seed();a.push(breach,[119,119,100,101],...Array.from({length:10},()=>wait),wick);assert.deepEqual(Array.from(run(a,m)),[55],'12th candle inclusive; equality not a breach');
 a=seed();a.push(breach,wick);assert.deepEqual(Array.from(run(a,m,false)),[],'open candle wick not yet confirmed');
 a=seed();a.push(breach,...Array.from({length:12},()=>wait),close);assert.deepEqual(Array.from(run(a,m)),[],'13th expired');
 a=seed();a.push(breach,[119,125,117,124],...Array.from({length:11},()=>wait),close);assert.deepEqual(Array.from(run(a,m)),[56],'new extreme inside run resets clock');
 a=seed();a.push(breach,close);assert.deepEqual(Array.from(run(a,m,false)),[],'unclosed confirmation');
 a=seed();a.push(flat(),breach,close);assert.deepEqual(Array.from(run(a,m)),[],'doji breaks run');
}
});

const runBoxes=(a,mirror=false,inputs={})=>{const b=a.map(([o,h,l,c],i)=>({t:Date.UTC(2026,0,1)+i*H,o:mirror?200-o:o,h:mirror?200-l:h,l:mirror?200-h:l,c:mirror?200-c:c,v:100,confirmed:true,closeTime:Date.UTC(2026,0,1)+(i+1)*H}));const r=cx.PusulaPine.run(code,b,{tf:'60',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs});assert.equal(r.err,null);return r.boxes.filter(b=>!b.d);};
test('confirmed RBB boxes: pastel mirror colors, no border, 90+54 bar fixed geometry, archival persistence and recent overlap wins',()=>{for(const mirror of [false,true]){let a=seed();a.push(breach,close);let z=runBoxes(a,mirror);assert.equal(z.length,2);assert.equal(z[1].left,z[0].right);assert.equal(z[1].right-z[0].left,144);assert.equal(z[1].border_width,0);assert.equal(z[1].bgcolor.split(",").at(-1),"0.150)");assert.equal(z[0].bgcolor.split(",").at(-1),"0.300)");assert.equal(z[0].border_width,0);assert.ok(z[0].border_color==null||Number.isNaN(z[0].border_color));assert.equal(z[0].right-z[0].left,90);assert.ok(z[0].bgcolor.includes(mirror?'128,191,255':'242,139,130'));assert.equal(runBoxes(a,mirror,{'RBB bölgelerini göster':false}).length,0);assert.equal(runBoxes(a,mirror,{'RBB ana dönüş kuralı (34/8)':false}).length,0);let small=runBoxes(a,mirror,{'RBB bölge uzunluğu':30});assert.equal(small[0].right-small[0].left,30);assert.equal(small[1].left,small[0].right);assert.equal(small[1].right-small[0].left,144);a.push(...Array.from({length:45},flat),[108,109,103,104],[104,131,104,129]);assert.equal(runBoxes(a,mirror).length,2);a.push([129,129,102,102]);z=runBoxes(a,mirror);assert.equal(z.length,2);assert.equal(z[0].left,90);a=seed();a.push(breach,close,...Array.from({length:45},flat),[113,114,109,110],[110,131,110,129],[129,129,108,108]);assert.equal(runBoxes(a,mirror).length,4);a=seed();a.push(breach,close,...Array.from({length:89},flat));assert.equal(runBoxes(a,mirror).length,2);a.push(...Array.from({length:53},flat));assert.equal(runBoxes(a,mirror).length,2);a.push(flat());assert.equal(runBoxes(a,mirror).length,2);assert.equal(runBoxes(a,mirror)[1].right-runBoxes(a,mirror)[0].left,144);}});
test('RBB default independently adds signals, disabled restores existing synthesis, RBB first confirmed close cannot be suppressed by earlier synthesis',()=>{const a=seed();a.push(breach,close);const b=a.map(([o,h,l,c],i)=>({t:Date.UTC(2026,0,1)+i*H,o,h,l,c,v:100,confirmed:true,closeTime:Date.UTC(2026,0,1)+(i+1)*H}));const synthetic=code.replace('bool shortSignal = false','bool shortSignal = bar_index == 43')+'\nplot(shortSignal?1:0,title="OUT")';const r=cx.PusulaPine.run(synthetic,b,{tf:'60',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true});assert.equal(r.err,null);assert.deepEqual(Array.from(r.plots.find(p=>p.title==='OUT').v).flatMap((v,i)=>v===1?[i]:[]),[43,44]);assert.equal(r.boxes.filter(x=>!x.d).length,2);});
test('same-bar RBB overrides the opposite synthesis label; toggle off restores original signal',()=>{
  for(const mirror of [false,true]){
    const a=seed();a.push(breach,close);
    const b=a.map(([o,h,l,c],i)=>({t:Date.UTC(2026,0,1)+i*H,o:mirror?200-o:o,h:mirror?200-l:h,l:mirror?200-h:l,c:mirror?200-c:c,v:100,confirmed:true,closeTime:Date.UTC(2026,0,1)+(i+1)*H}));
    const prior=mirror?'shortSignal':'longSignal';
    const synthetic=code.replace('bool '+prior+' = false','bool '+prior+' = bar_index == 44')+'\nplot(longSignal?1:0,title="LONG OUT")\nplot(shortSignal?1:0,title="SHORT OUT")';
    const result=enabled=>cx.PusulaPine.run(synthetic,b,{tf:'60',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs:{'RBB ana dönüş kuralı (34/8)':enabled}});
    const on=result(true),off=result(false);
    assert.equal(on.err,null);assert.equal(off.err,null);
    const own=mirror?'LONG OUT':'SHORT OUT',opposite=mirror?'SHORT OUT':'LONG OUT';
    assert.equal(on.plots.find(p=>p.title===own).v[44],1);
    assert.equal(on.plots.find(p=>p.title===opposite).v[44],0);
    assert.equal(off.plots.find(p=>p.title===own).v[44],0);
    assert.equal(off.plots.find(p=>p.title===opposite).v[44],1);
    assert.equal(on.boxes.filter(x=>!x.d).length,2);
  }
});
test('opposite-color wick sweeps a stricter new extreme without invalidating active RBB, mirrored',()=>{for(const m of [false,true]){let a=seed();a.push(breach,[119,125,105,111],close);assert.deepEqual(Array.from(run(a,m)),[45]);a=seed();a.push(breach,[119,125,98,99],close);assert.deepEqual(Array.from(run(a,m)),[45]);a=seed();a.push(breach,[124,125,122,123],close);assert.deepEqual(Array.from(run(a,m)),[]);a=seed();a.push(breach,...Array.from({length:12},()=>wait),[119,125,105,111],close);assert.deepEqual(Array.from(run(a,m)),[]);}});

test('BTCUSDT 30m 18 Dec: last green wick preserves 16:00 candidate, 17:30 RBB confirms without duplicate',()=>{
  const x=JSON.parse(fs.readFileSync(new URL('./czf-btc-30m-dec20.json',import.meta.url),'utf8'));
  const b=x.bars.map(([o,h,l,c,v],i)=>({t:x.start+i*x.step,o,h,l,c,v,closeTime:x.start+(i+1)*x.step,confirmed:true}));
  const i=b.findIndex(x=>x.t===Date.UTC(2026,11,18,14,30));
  assert.equal(b[i].c,44745.9);
  const r=cx.PusulaPine.run(src+'\nplot(rbbMainLong?1:0,title="RBB LONG CHECK")',b.slice(0,i+1),{tf:'30',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true});
  assert.equal(r.err,null);assert.equal(r.plots.find(p=>p.title==='RBB LONG CHECK').v[i],1);
  assert.equal(r.shapes.filter(s=>s.text==='LONG'&&s.i===i).length,1);
  assert.ok(r.boxes.some(z=>!z.d&&z.bottom===44445.3&&z.top===44577.8));
});

test('overlap deletes exactly within 120 confirmed bars, but older overlapping history remains',()=>{for(const mirror of [false,true]){for(const [n,count] of [[117,2],[118,4]]){const a=seed();a.push(breach,close,...Array.from({length:n},flat),[108,109,103,104],[104,131,104,129],[129,129,102,102]);const z=runBoxes(a,mirror);assert.equal(z.length,count);if(n===118)assert.equal(z[0].left,42);}}});
test('REV-CZF historical box opt-in avoids global 500 box eviction; other indicators unchanged',()=>{const b=Array.from({length:510},(_,i)=>({t:Date.UTC(2026,0,1)+i*H,o:100,h:102,l:99,c:101,v:100,confirmed:true,closeTime:Date.UTC(2026,0,1)+(i+1)*H}));const code=(title,flag)=>'//@version=6\nindicator("'+title+'",overlay=true,pc_keep_rbb_history='+flag+')\nbox.new(bar_index,high,bar_index+1,low)';for(const [title,flag,count] of [['REV-CZF','true',510],['REV-CZF','false',500],['Other','true',500]]){const r=cx.PusulaPine.run(code(title,flag),b,{tf:'60',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true});assert.equal(r.err,null);assert.equal(r.boxes.filter(z=>!z.d).length,count);}});

test('Pivot/12 toggle retains historical input key, and the visible label shows new interval',()=>{const a=seed();a.push(breach,close);const b=a.map(([o,h,l,c],i)=>({t:Date.UTC(2026,0,1)+i*H,o,h,l,c,v:100,confirmed:true,closeTime:Date.UTC(2026,0,1)+(i+1)*H}));const r=cx.PusulaPine.run(src,b,{tf:'60',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs:{'RBB ana dönüş kuralı (34/8)':false}});assert.equal(r.err,null);const x=r.inputs.find(x=>x.title==='RBB ana dönüş kuralı (Pivot/12)');assert.equal(x.key,'RBB ana dönüş kuralı (34/8)');assert.equal(r.boxes.filter(z=>!z.d).length,0);});
test('confirmed pivot markers use selected left/right window and display HH LH HL LL at original candles, not before right confirmation',()=>{
 const fixture=Array.from({length:60},(_,i)=>[100,106+(i%2)*.1,94-(i%2)*.1,100]);
 fixture[10]=[100,120,90,101];fixture[22]=[100,115,92,101];fixture[34]=[100,125,88,101];
 const markers=(n,show=true,limit=fixture.length,lastConfirmed=true)=>{const bars=fixture.slice(0,limit).map(([o,h,l,c],i)=>({t:Date.UTC(2026,0,1)+i*H,o,h,l,c,v:100,confirmed:i!==limit-1||lastConfirmed,closeTime:Date.UTC(2026,0,1)+(i+1)*H}));const r=cx.PusulaPine.run(src,bars,{tf:'60',sym:'BTCUSDT.P',compatV6:true,lastConfirmed,inputs:{'RBB pivot sağ/sol mum':n,'RBB HH/LH/HL/LL pivotları göster':show}});assert.equal(r.err,null);return Array.from(r.shapes.filter(x=>x.title?.startsWith('RBB ')),x=>[x.i,x.barIndex,x.text]);};
 for(const n of [3,4,5,6,10]){const marks=markers(n);for(const [i,j] of marks)assert.equal(j-i,n);assert.ok(marks.some(x=>x[0]===10&&x[1]===10+n&&x[2]==='H'));assert.ok(marks.some(x=>x[0]===22&&x[2]==='LH'));assert.ok(marks.some(x=>x[0]===22&&x[2]==='HL'));assert.ok(marks.some(x=>x[0]===34&&x[2]==='HH'));assert.ok(marks.some(x=>x[0]===34&&x[2]==='LL'));assert.equal(markers(n,false).length,0);assert.equal(markers(n,true,10+n).some(x=>x[0]===10),false);assert.equal(markers(n,true,10+n+1,false).some(x=>x[0]===10),false);}
});

test('flip repeats both ways within 90 confirmed bars, not on wick, same side, interior or bar 91',()=>{
 for(const mirror of [false,true]){
  const a=seed();a.push(breach,close,[99,107,98,105],[105,107,104,105],[105,108,104,107],[107,109,106,108],[108,109,100,102],[102,105,99,99.5]);
  // short region is [100,106], so first 107 close flips LONG, then 99.5 flips SHORT.
  while(a.length<134) a.push([105,106,104,105]);
  a.push([105,109,105,108],[108,109,98,99]);
  const bars=a.map(([o,h,l,c],i)=>({t:Date.UTC(2026,0,1)+i*H,o:mirror?200-o:o,h:mirror?200-l:h,l:mirror?200-h:l,c:mirror?200-c:c,v:100,confirmed:true,closeTime:Date.UTC(2026,0,1)+(i+1)*H}));
  const result=cx.PusulaPine.run(code+'\nplot(rbbFlipLong?1:0,title="FL")\nplot(rbbFlipShort?1:0,title="FS")',bars,{tf:'60',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true});
  assert.equal(result.err,null);
  const hits=t=>Array.from(result.plots.find(p=>p.title===t).v).flatMap((v,i)=>v===1?[i]:[]);
  assert.deepEqual(hits(mirror?'FS':'FL'),[47,134]);
  assert.deepEqual(hits(mirror?'FL':'FS'),[50]);
 }
});
test('lower high inside bullish run does not reset the twelve-bar window; mirror',()=>{
 for(const m of [false,true]){
   const a=seed();a.push(breach,[110,120,109,111],...Array.from({length:11},()=>wait),close);
   assert.deepEqual(Array.from(run(a,m)),[]);
 }
});

test('nonoverlapping RBB regions keep independent repeating 90-bar flip tracking, overlaps retire older regions',()=>{
 const decl=src.slice(src.indexOf('var array<int> rbbFlipAt'),src.indexOf('if rbbMainEnabled and barstate.isconfirmed and bar_index >= 2*rbbPivotBars'));
 const flip=src.slice(src.indexOf('// Every unexpired RBB'),src.indexOf('bool rbbOutputLong'));
 const run=(overlap)=>{
  const p='//@version=6\nindicator("flip test")\nbool rbbMainEnabled=true\nbool rbbMainLong=bar_index==3\nbool rbbMainShort=bar_index==1\nfloat rbbMainLongBoundary='+ (overlap?'105':'126')+'\nfloat rbbMainLongZoneLow='+ (overlap?'99':'120')+'\nfloat rbbMainShortZoneHigh=106\nfloat rbbMainShortBoundary=100\n'+decl+flip+'\nplot(rbbFlipLong?1:0,title="L")\nplot(rbbFlipShort?1:0,title="S")';
  const bars=Array.from({length:94},(_,i)=>{let c=[99,99,99,125,110,99,107][i]??105;if(i===91)c=99;if(i===92)c=107;return {t:Date.UTC(2026,0,1)+i*H,o:c,h:c+1,l:c-1,c,v:100,confirmed:true,closeTime:Date.UTC(2026,0,1)+(i+1)*H};});
  const r=cx.PusulaPine.run(p,bars,{tf:'60',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true});assert.equal(r.err,null);
  const hits=t=>Array.from(r.plots.find(p=>p.title===t).v).flatMap((v,i)=>v===1?[i]:[]);return {L:hits('L'),S:hits('S')};
 };
 const a=run(false),b=run(true);assert.ok(a.L.includes(6),'older short zone flips long after later zone');assert.ok(a.S.includes(5),'old zone flips back short');assert.ok(a.S.includes(91),'90th subsequent candle still valid');assert.ok(!a.L.includes(92),'91st candle expired');assert.ok(!b.L.includes(6),'overlap retires old zone; new zone remains');
});

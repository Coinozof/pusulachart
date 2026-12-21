import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import test from 'node:test';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),cx=vm.createContext({performance,setTimeout});vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const item=cx.PINE_CATALOG.find(x=>x.id==='p_czf_liq'),classic=item.code.split('// İkinci kural:')[0];
const x=JSON.parse(fs.readFileSync(new URL('./czf-liq-btc-sept-oct-daily.json',import.meta.url))),D=86400000;
const b=x.bars.map(([o,h,l,c,v],i)=>({t:x.start+i*D,closeTime:x.start+(i+1)*D,o,h,l,c,v,confirmed:true}));
const i=(m,d)=>(Date.UTC(2026,m-1,d)-x.start)/D;
function run(a=b,on=true,lastConfirmed=true,script=item.code){const r=cx.PusulaPine.run(script,a,{tf:'D',sym:'BTCUSDT.P',compatV6:true,lastConfirmed,inputs:{'Çift Tepe/Dip + 3 Mum':on}});assert.equal(r.err,null);return r;}
const tags=r=>Array.from(r.shapes,s=>[s.i,s.text]);const from=r=>tags(r).filter(([j,t])=>j>=i(10,2)&&j<=i(10,8)&&/ 2[TD]$/.test(t));
test('BTC short labels on Oct 7 and is not retroactive or allowed on an open candle',()=>{
 assert.deepEqual(from(run()),[[i(10,7),'SHORT 2T']]);
 assert.deepEqual(from(run(b.slice(0,i(10,7)+1),true,false)),[]);
 assert.deepEqual(from(run(b.slice(0,i(10,7)+1))),[[i(10,7),'SHORT 2T']]);
 const mirrored=b.map(x=>({...x,o:200000-x.o,h:200000-x.l,l:200000-x.h,c:200000-x.c}));
 assert.deepEqual(from(run(mirrored)),[[i(10,7),'LONG 2D']]);
});
test('crossing the first top, a doji, or an out-of-window third candle cannot give the secondary short',()=>{
 const map=(day,fn)=>b.map((x,j)=>j===i(10,day)?fn(x):x);
 assert.deepEqual(from(run(map(6,x=>({...x,c:x.o})))),[]);
 assert.ok(!from(run(map(2,x=>({...x,h:87600})))).some(([j])=>j===i(10,7)));
 const late=b.map((x,j)=>j===i(10,5)?{...x,c:x.o}:j===i(10,8)?{...x,c:x.o}:x);
 assert.deepEqual(from(run(late)),[]);
});
test('disabled mode preserves original labels and alarm IDs',()=>{
 const r=run(b,false),old=run(b,false,true,classic);
 assert.deepEqual(tags(r),tags(old));
 assert.deepEqual(Array.from(r.alertConds).filter(x=>x.id==='12'||x.id==='13').map(x=>[x.id,x.title,Array.from(x.bars)]),Array.from(old.alertConds).map(x=>[x.id,x.title,Array.from(x.bars)]));
 assert.equal(r.alertConds.filter(x=>/(Dip|Tepe)/.test(x.title)).every(x=>x.bars.length===0),true);
});
function runNeck(a=b,on=true,lastConfirmed=true){
 const r=cx.PusulaPine.run(item.code,a,{tf:'D',sym:'BTCUSDT.P',compatV6:true,lastConfirmed,inputs:{'Çift Tepe/Dip + 3 Mum':true,'Çift Tepe/Dip + Boyun Kırılımı':on}});
 assert.equal(r.err,null);return r;
}
test('neckline breaks at Oct 8 close, independent of the Oct 7 momentum label',()=>{
 const extra=r=>tags(r).filter(([j,t])=>j>=i(10,2)&&j<=i(10,8)&&/ (2T|2D|BK)$/.test(t));
 assert.deepEqual(extra(runNeck()),[[i(10,7),'SHORT 2T'],[i(10,8),'SHORT BK']]);
 const mirrored=b.map(x=>({...x,o:200000-x.o,h:200000-x.l,l:200000-x.h,c:200000-x.c}));
 assert.deepEqual(extra(runNeck(mirrored)),[[i(10,7),'LONG 2D'],[i(10,8),'LONG BK']]);
 assert.deepEqual(extra(runNeck(b.slice(0,i(10,8)+1),true,false)),[[i(10,7),'SHORT 2T']]);
 for(const closed of [82500.1,82600]) {
  const wick=b.map((x,j)=>j===i(10,8)?{...x,c:closed}:x);
  assert.deepEqual(extra(runNeck(wick)),[[i(10,7),'SHORT 2T']]);
 }
 assert.deepEqual(tags(runNeck(b,false)),tags(run()));
 const cond=Array.from(runNeck().alertConds).filter(a=>a.bars.length).map(a=>a.id);
 assert.ok(cond.includes('20'));
 assert.ok(runNeck().alertConds.find(a=>a.title==='Short · Boyun Kırılımı').bars.includes(i(10,8)));
});
test('engulfing remains a separate switch and tests the whole body rather than wicks',()=>{
 const crafted=b.map((x,j)=>j===i(10,5)?{...x,o:85500,c:86200}:j===i(10,6)?{...x,o:86300,c:85400}:x);
 const runY=(chart,on,lastConfirmed=true)=>{
  const r=cx.PusulaPine.run(item.code,chart,{tf:'D',sym:'BTCUSDT.P',compatV6:true,lastConfirmed,inputs:{'Çift Tepe/Dip + Yutan Mum':on}});
  assert.equal(r.err,null);
  return tags(r).filter(([k,t])=>k>=i(10,2)&&k<=i(10,8)&&t.endsWith('YM'));
 };
 assert.deepEqual(runY(crafted,true),[[i(10,6),'SHORT YM']]);
 assert.deepEqual(runY(crafted,false),[]);
 assert.deepEqual(runY(crafted.slice(0,i(10,6)+1),true,false),[]);
 assert.deepEqual(runY(crafted.map((x,j)=>j===i(10,6)?{...x,c:85600}:x),true),[]);
 const mirror=crafted.map(x=>({...x,o:200000-x.o,h:200000-x.l,l:200000-x.h,c:200000-x.c}));
 assert.deepEqual(runY(mirror,true),[[i(10,6),'LONG YM']]);
});
test('wick rejection is an independent candidate and waits for a later confirmed close',()=>{
 const data=[...Array.from({length:50},()=>[109,111,107,109]),[109,114,108,109],[109,110,106,107]].map(([o,h,l,c],j)=>({...b[j],o,h,l,c}));
 const check=(chart,on=true,lastConfirmed=true)=>{
  const r=cx.PusulaPine.run(item.code,chart,{tf:'D',sym:'BTCUSDT.P',compatV6:true,lastConfirmed,inputs:{'Sert Fitil Reddi':on}});
  assert.equal(r.err,null);return tags(r).filter(([,t])=>t.endsWith('FR'));
 };
 assert.deepEqual(check(data),[[51,'SHORT FR']]);
 assert.deepEqual(check(data,false),[]);
 assert.deepEqual(check(data.slice(0,51)),[]);
 assert.deepEqual(check(data,true,false),[]);
 assert.deepEqual(check(data.map((x,j)=>j===51?{...x,c:108}:x)),[]);
 const rev=data.map(x=>({...x,o:220-x.o,h:220-x.l,l:220-x.h,c:220-x.c}));
 assert.deepEqual(check(rev),[[51,'LONG FR']]);
});
test('OI and CVD add independent points and never change the original entry alerts',()=>{
 const seq=i=>[100,103,108,116,120,116,113,110,111,113,116,120,122,119,117,116,115][i];
 const t=Array.from({length:67},(_,j)=>{const c=j>=45?(seq(j-45)??115):100;return {...b[j],o:c,h:c+1,l:c-1,c}});
 const mk=(a,v,gap)=>t.map((x,i)=>{const val=(i>=47&&i<=52?a:i>=55&&i<=61?v:80);return {...x,o:gap&&i>=53?2:1,h:val,l:val,c:val};});
 const inps={'OI Uyumsuzluğu Puanı':true,'CVD Uyumsuzluğu Puanı':true};
 const calc=(price,oi,cvd,inputs=inps,lastConfirmed=true)=>cx.PusulaPine.run(item.code,price,{
  tf:'D',sym:'BTCUSDT.P',compatV6:true,lastConfirmed,inputs,ext:s=>s==='PUSULA:LIQ_OI'?oi:s==='PUSULA:LIQ_CVD'?cvd:[]
 });
 const output=calc(t,mk(130,110,false),mk(200,160,false)),at=59;
 assert.equal(output.err,null);
 const v=(r,title)=>r.plots.find(x=>x.title===title).v[at];
 assert.equal(v(output,'OI Short destek puanı'),1);
 assert.equal(v(output,'CVD Short destek puanı'),1);
 assert.equal(v(output,'Short destek puanı (OI + CVD + MACD)'),2);
 assert.equal(v(calc(t,[],mk(200,160,false)),'Short destek puanı (OI + CVD + MACD)'),1);
 assert.equal(v(calc(t,mk(130,110,true),mk(200,230,false)),'Short destek puanı (OI + CVD + MACD)'),0);
 assert.equal(v(calc(t.slice(0,at+1),mk(130,110,false),mk(200,160,false),inps,false),'Short destek puanı (OI + CVD + MACD)'),NaN);
 assert.deepEqual(Array.from(output.alertConds).map(x=>[x.id,...x.bars]),Array.from(calc(t,[],[],{}).alertConds).map(x=>[x.id,...x.bars]));
 const refl=t.map(x=>({...x,o:220-x.o,c:220-x.c,l:220-x.h,h:220-x.l}));
 assert.equal(v(calc(refl,mk(110,130,false),mk(160,200,false)),'Long destek puanı (OI + CVD + MACD)'),2);
});
test('MACD reads the local histogram, not a CVD or OI feed',()=>{
 const x=run(b,true,true,item.code), r=cx.PusulaPine.run(item.code,b,{
   tf:'D',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs:{'MACD Histogram Uyumsuzluğu Puanı':true},ext:()=>{throw Error('MACD must not call external feeds');}
 });
 assert.equal(r.err,null);assert.ok(r.plots.find(p=>p.title==='MACD Histogramı Short destek puanı'));
 assert.deepEqual(Array.from(r.alertConds).filter(a=>a.id==='12'||a.id==='13').map(a=>[a.id,...a.bars]),Array.from(x.alertConds).filter(a=>a.id==='12'||a.id==='13').map(a=>[a.id,...a.bars]));
});

test('CZF-LIQ opt-in upper context requests prior-closed higher bars; missing context gives no stars',()=>{
 let requests=[];
 const r=cx.PusulaPine.run(item.code,b,{tf:'D',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs:{'Üst Zaman Dilimi Desteği':true,'Dönüş Etiketinde Yıldızlar':true},ext:(s,tf)=>{requests.push([s,tf]);return []}});
 assert.equal(r.err,null);
 assert.ok(requests.some(([s,tf])=>s==='BTCUSDT.P'&&tf==='W'));
 const plots=r.plots.filter(p=>String(p.key??p.title??'').includes('yıldızları'));
 assert.ok(plots.every(p=>Array.from(p.values??[]).every(x=>!x)));
});
test('AVWAP option waits for a retest, not merely a crossing or an open bar',()=>{
 const data=[[100,101,99,100],[101,102,100,101],[96,98,94,96],[99,101,98,100],[103,104,102,103],[106,107,105,106],[105,106,104,105],[102,103,101,102],[99,100,97,98],[98,103,96,98]].map(([o,h,l,c],i)=>({...b[i],o,h,l,c,v:10}));
 const runAV=(d,lastConfirmed)=>{const r=cx.PusulaPine.run(item.code,d,{tf:'D',sym:'BTCUSDT.P',compatV6:true,lastConfirmed,inputs:{'Çıpalı VWAP Kırılımı ve Geri Test':true}});assert.equal(r.err,null);return tags(r).filter(([,s])=>s.endsWith(' AV'));};
 assert.deepEqual(runAV(data.slice(0,-1),true),[]);
 assert.deepEqual(runAV(data,false),[]);
 assert.deepEqual(runAV(data,true),[[9,'SHORT AV']]);
 const mirror=data.map(x=>({...x,o:200-x.o,h:200-x.l,l:200-x.h,c:200-x.c}));
 assert.deepEqual(runAV(mirror,true),[[9,'LONG AV']]);
});

test('unified optional display keeps one tag and preserves both independently verified alert events',()=>{
 const r=cx.PusulaPine.run(item.code,b,{tf:'D',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs:{'Çift Tepe/Dip + 3 Mum':true,'Çift Tepe/Dip + Boyun Kırılımı':true,'Dönüş Etiketinde Yıldızlar':true}});
 assert.equal(r.err,null);
 const unified=Array.from(r.labels).filter(l=>l.barIndex>=i(10,7)&&l.barIndex<=i(10,8)&&l.text==='SHORT').map(x=>x.barIndex);
 assert.deepEqual(unified,[i(10,7)]);
 assert.ok(r.alertConds.find(a=>a.title==='Short · Boyun Kırılımı').bars.includes(i(10,8)));
});

test('the reversal contains exactly the reported vertical liquidation stars; missing feed adds none',()=>{
 const withPoints=b.map(q=>({...q,o:0,h:3,l:0,c:3}));
 for(const [feed,expected] of [[withPoints,'SHORT|★|★|★'],[[],'SHORT']]){
  const r=cx.PusulaPine.run(item.code,b,{tf:'D',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs:{'Çift Tepe/Dip + 3 Mum':true,'Gerçekleşmiş Tasfiye Desteği':true,'Dönüş Etiketinde Yıldızlar':true},ext:name=>name==='PUSULA:LIQ_WEEK'?feed:[]});
  assert.equal(r.err,null);
  assert.equal(r.labels.find(l=>l.barIndex===i(10,7))?.text,expected);
 }
});

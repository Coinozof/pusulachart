import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),cx=vm.createContext({performance,setTimeout});
vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const orig=cx.PINE_CATALOG.find(x=>x.id==='p_czf_liq').code;
const U=3600000;
const candles=(p,tf=60,st=Date.UTC(2026,9,1))=>p.map(([o,h,l,c,v=100],i)=>({o,h,l,c,v,t:st+i*tf*60000,closeTime:st+(i+1)*tf*60000,confirmed:true}));
const opt={'Dönüş Etiketinde Yıldızlar':true,'4 Saat Kapanış Teyidi':true};
const run=(bars,code=orig,inputs=opt,lastConfirmed=true,tf='60')=>{
  const r=cx.PusulaPine.run(code,bars,{tf,sym:'BTCUSDT.P',compatV6:true,lastConfirmed,inputs});
  assert.equal(r.err,null);
  return r;
};
const fixture=orig.replace('bool anyBull = longSignal or extraLong or neckLong or engulfLong or wickLong or trendLong or dailyLong','bool anyBull = barstate.isconfirmed and volume > 100 && volume < 200').replace('bool anyBear = shortSignal or extraShort or neckShort or engulfShort or wickShort or trendShort or dailyShort','bool anyBear = barstate.isconfirmed and volume >= 200').replaceAll(' && ',' and ');
const sig=r=>Array.from(r.labels).filter(l=>/^(LONG|SHORT)/.test(l.text)).map(l=>[l.barIndex,l.text]);
const bars=candles([
 ...Array.from({length:32},()=>[104,106,102,104]),
 [103,104,100,102],[102,104,101,103],[103,105,102,104],[104,106,103,105],
 [104,105,98,99],[99,102,97,101],[101,104,100,103,101],[103,105,102,104],
 [104,106,103,105,101],[105,106,104,105],[105,106,103,104],[104,105,102,104],
]);
test('4H confirmation is added only at completed close without moving the first label, and counts once',()=>{
 const soFar=bars.slice(0,39),atClose=bars.slice(0,40);
 assert.deepEqual(sig(run(soFar,fixture)),[[38,'LONG']]);
 assert.deepEqual(sig(run(atClose,fixture,opt,false)),[[38,'LONG']]);
 const out=run(atClose,fixture);
 assert.deepEqual(sig(out),[[38,'LONG|★']]);
 const timing=out.plots.find(p=>p.title==='Long 4S kapanış teyidi').v;
 assert.equal(timing[39],1);
 assert.ok(timing.slice(0,39).every(Number.isNaN));
 assert.deepEqual(sig(run(bars,fixture)),[[38,'LONG|★']]);
 assert.deepEqual(sig(run(bars,fixture,{'Dönüş Etiketinde Yıldızlar':true})),[[38,'LONG']]);
 const noMid=bars.filter((_,i)=>i!==37);
 assert.equal(run(noMid,fixture).plots.find(p=>p.title==='Long 4S kapanış teyidi').v.some(x=>x===1),false);
});
test('short mirror and 30-minute boundaries are symmetric',()=>{
 const refl=bars.map(b=>({...b,o:220-b.o,c:220-b.c,h:220-b.l,l:220-b.h,v:b.v===101?201:100}));
 assert.deepEqual(sig(run(refl.slice(0,40),fixture)),[[38,'SHORT|★']]);
 const half=bars.flatMap(b=>[{...b,c:b.o,v:100,closeTime:b.t+U/2},{...b,t:b.t+U/2}]);
 const closed=run(half.slice(0,80),fixture,opt,true,'30');
 assert.deepEqual(sig(closed),[[77,'LONG|★']]);
 assert.deepEqual(sig(run(half.slice(0,80),fixture,opt,false,'30')),[[77,'LONG']]);
});
test('repeat on the same swing is grouped, separately confirmed pivot at the same price gets a new label',()=>{
 const fresh=candles([
 ...Array.from({length:27},()=>[104,106,102,104]),
 [104,105,100,101],[101,103,98,101],[101,104,100,103],[103,105,102,104,101],
 [104,105,103,104,101],[104,107,103,106],[106,108,105,107],
 [107,107,103,104],[104,105,101,102],[102,104,98,101],[101,105,100,104],
 [104,106,103,105,101],[105,107,104,106,101]
 ]);
 assert.deepEqual(sig(run(fresh,fixture,{'Dönüş Etiketinde Yıldızlar':true})),[[30,'LONG'],[38,'LONG']]);
});
test('trend breakout needs complete falling 4H structure, a breakout and follow-through are not enough without an Order Block retest',()=>{
 const d=candles([
 ...Array.from({length:24},()=>[121,125,120,121]),
 [123,126,120,123],[119,121,115,119],[119,122,119,121],[120,121,119,120],
 [120,123,118,121],[116,119,110,117],[117,121,115,118],[118,121,115,118],
 [118,120,114,118],[112,116,105,113],[113,117,110,115],[115,117,110,114],
 [114,126,113,124],[124,129,124,127],[117,125,116,122]
 ]);
 const enabled={'Trend Değişimi · Kırılım ve Onay':true};
 const trades=r=>Array.from(r.shapes).filter(l=>/ TD$/.test(l.text)).map(l=>[l.i,l.text]);
 const armed=run(d.slice(0,37),orig,enabled);
 assert.deepEqual(trades(armed),[]);
 assert.equal(armed.plots.find(p=>p.title==='Long trend kırılımı izlemede').v.at(-1),117);
 assert.deepEqual(trades(run(d.slice(0,38),orig,enabled)),[]);
 assert.deepEqual(trades(run(d,orig,enabled)),[[38,'LONG TD']]);
 assert.deepEqual(trades(run(d,orig,enabled,false)),[]);
 assert.deepEqual(trades(run(d,orig,{})),[]);
 assert.deepEqual(trades(run(d.filter((_,i)=>i!==27),orig,enabled)),[]);
 const wick=d.map((b,i)=>i===36?{...b,c:123}:i===37?{...b,c:109,l:108}:b);
 assert.deepEqual(trades(run(wick,orig,enabled)),[]);
 const stopped=d.map((b,i)=>i===37?{...b,c:109,l:108}:b).concat([{...d[37],t:d[37].t+U,closeTime:d[37].closeTime+U}]);
 assert.deepEqual(trades(run(stopped,orig,enabled)),[]);
 const red=d.map((b,i)=>i===38?{...b,o:124}:b);
 assert.deepEqual(trades(run(red,orig,enabled)),[]);
 const mirror=d.map(b=>({...b,o:250-b.o,c:250-b.c,h:250-b.l,l:250-b.h}));
 assert.deepEqual(trades(run(mirror,orig,enabled)),[[38,'SHORT TD']]);
});
test('one preset enables all alternatives and supports without changing established RBB alerts',()=>{
 const requested=[];
 const switches=['Çift Tepe/Dip + 3 Mum','Çift Tepe/Dip + Boyun Kırılımı','Çift Tepe/Dip + Yutan Mum','Sert Fitil Reddi','OI Uyumsuzluğu Puanı','CVD Uyumsuzluğu Puanı','MACD Histogram Uyumsuzluğu Puanı','Hacim-Fiyat Desteği','Üst Zaman Dilimi Desteği','Gerçekleşmiş Tasfiye Desteği','4 Saat Kapanış Teyidi','Dönüş Etiketinde Yıldızlar','Teyitleri Dönüş Bölgesinden Topla','Günlük MTF Çizgi ve Blok Dönüşü','Haftalık MTF Takip Çizgisi','Trend Değişimi · Kırılım ve Onay'];
 const opts=inputs=>({tf:'60',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs,ext:s=>{requested.push(s);return []}});
 vm.runInContext(html.match(/function effectiveCzfLiqInputs\(input\) \{[\s\S]*?\n\}/)[0],cx);
 const applied=cx.effectiveCzfLiqInputs({'Tüm Dönüşleri İzle':true});
 const preset=cx.PusulaPine.run(orig,bars,opts(applied));
 assert.ok(preset.inputs.some(x=>x.title==='Tüm Dönüşleri İzle'));
 const manual=cx.PusulaPine.run(orig,bars,opts(Object.fromEntries(switches.map(s=>[s,true]))));
 const old=run(bars,orig,{});
 assert.equal(preset.err,null);
 assert.equal(manual.err,null);
 const tags=r=>Array.from(r.labels,l=>[l.barIndex,l.text,l.tooltip]);
 const alerts=r=>Array.from(r.alertConds,x=>[x.id,x.title,Array.from(x.bars)]);
 assert.deepEqual(tags(preset),tags(manual));
 assert.deepEqual(alerts(preset),alerts(manual));
 assert.deepEqual(alerts(preset).filter(x=>x[0]==='12'||x[0]==='13'),alerts(old).filter(x=>x[0]==='12'||x[0]==='13'));
 assert.ok(['PUSULA:LIQ_OI','PUSULA:LIQ_CVD','PUSULA:LIQ_WEEK'].every(x=>requested.includes(x)));
 assert.ok(html.includes('LIQ_WEEK')&&html.includes("item.inputs?.['Tüm Dönüşleri İzle']===true")&&html.includes("inst.inputs?.['Tüm Dönüşleri İzle']===true"));
});

test('zone-window stars stop at the confirmed label; no fixed wait or post-close repaint',()=>{
 const on={...opt,'Teyitleri Dönüş Bölgesinden Topla':true};
 const extra=fixture.replace('bool bullCandidate = newRbbBull or newTrendBull or newBullShape or bottomRejectAt == bar_index or anyBull','bool bullCandidate = bar_index == 37').replace('bool bullVol = volumeOn and not na(flowBullAt) and bar_index - flowBullAt <= 6','bool bullVol = bar_index == 36 or bar_index == 37');
 assert.deepEqual(sig(run(bars.slice(0,38),extra,on)),[]);
 assert.deepEqual(sig(run(bars.slice(0,39),extra,on,false)),[]);
 assert.deepEqual(sig(run(bars.slice(0,39),extra,on)),[[38,'LONG|★']]);
 assert.deepEqual(sig(run(bars,extra,on)),[[38,'LONG|★']]);
 assert.ok(html.includes("ctx.fillStyle='#f6c945'")&&html.includes('stars:l.czfSupportStars'));
});

test('watch box stays neutral until the opposite edge and confirmation, and does not relabel continuation',()=>{
 const on={'Dönüş Etiketinde Yıldızlar':true,'Teyitleri Dönüş Bölgesinden Topla':true};
 const hooks=fixture.replace(/bool bullCandidate = [^\n]+/,'bool bullCandidate = bar_index == 32')
   .replace(/bool bearCandidate = [^\n]+/,'bool bearCandidate = bar_index == 36 or bar_index == 40')
   .replace(/bool anyBull = [^\n]+/,'bool anyBull = barstate.isconfirmed and (bar_index == 33 or bar_index == 38)')
   .replace(/bool anyBear = [^\n]+/,'bool anyBear = barstate.isconfirmed and (bar_index == 37 or bar_index == 42)');
 const xs=candles([
  ...Array.from({length:32},()=>[103,106,100,103]),
  [100,102,98,100],[103,106,101,105],[106,109,105,108],[108,112,107,111],
  [111,114,109,112],[112,113,110,112],[113,116,111,115],[115,116,113,114],
  [114,116,112,114],[114,115,113,114],[113,114,110,111],[111,112,108,109]
 ]);
 const before=run(xs.slice(0,33),hooks,on);
 assert.deepEqual(sig(before),[]);
 assert.ok(before.boxes.some(x=>x.left===32&&String(x.extend).endsWith('right')&&x.border_width===0),JSON.stringify(before.boxes));
 const continuation=run(xs.slice(0,40),hooks,on);
 assert.deepEqual(sig(continuation),[[33,'LONG']]);
 assert.equal(continuation.plots.find(x=>x.title==='Birleşik dönüş yönü').v.at(-1),1);
 assert.deepEqual(sig(run(xs.slice(0,43),hooks,on,false)),[[33,'LONG']]);
 const ended=run(xs,hooks,on);
 assert.deepEqual(sig(ended),[[33,'LONG'],[42,'SHORT']]);
 assert.equal(ended.plots.find(x=>x.title==='Birleşik dönüş yönü').v.at(-1),-1);
});
test('BTC December 19 01:00 and 01:30 have no obsolete AV reversal; remaining alarm identities stay stable',()=>{
 const x=JSON.parse(fs.readFileSync(new URL('./czf-btc-30m-dec20.json',import.meta.url)));
 const chart=x.bars.map(([o,h,l,c,v],i)=>({t:x.start+i*x.step,closeTime:x.start+(i+1)*x.step,o,h,l,c,v,confirmed:true}));
 const i=chart.findIndex(b=>b.t===Date.UTC(2026,11,18,22));
 assert.equal(i,173);
 vm.runInContext(html.match(/function effectiveCzfLiqInputs\(input\) \{[\s\S]*?\n\}/)[0],cx);
 const map=vm.runInContext('('+html.match(/alertConditionIds:(\{'Long · Trend Değişimi':[^}]+\})/)[1]+')',cx);
 for(const grouped of [false,true]){
   const inputs={...cx.effectiveCzfLiqInputs({'Tüm Dönüşleri İzle':true}),'Dönüş Etiketinde Yıldızlar':grouped,'Teyitleri Dönüş Bölgesinden Topla':grouped,'Çıpalı VWAP Kırılımı ve Geri Test':true};
   const r=cx.PusulaPine.run(orig,chart,{tf:'30',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs,alertConditionIds:map});
   assert.equal(r.err,null);
   assert.equal(r.shapes.some(x=>[i,i+1].includes(x.i)&&/^(LONG|SHORT)/.test(x.text)),false);
   assert.equal(r.labels.some(x=>[i,i+1].includes(x.barIndex)&&/^(LONG|SHORT)/.test(x.text)),false);
   assert.deepEqual(Array.from(r.alertConds,x=>x.id),['12','13','19','20','24','25','29','30','38','39','93','94','195','196','301','302']);
 }
});

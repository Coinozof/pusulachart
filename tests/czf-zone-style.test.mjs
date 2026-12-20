import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const context=createContext({});
runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],context);
const {PusulaPine:pine,PINE_CATALOG:catalog}=context;
const chart=Array.from({length:450},(_,i)=>{
  const v=200+Math.sin(i/7)*20+Math.cos(i/29)*30+i/35+Math.sin(i/2)*3;
  return {t:Date.UTC(2026,0,1)+3600000*i,o:v+Math.sin(i/3)*3,h:v+4,l:v-4,c:v,v:100,confirmed:true};
});
const rbbName='RBB · Görünüm', obName='BU-OB / BE-OB · Görünüm';
const rbbToggle=rbbName+' / RBB bölgelerini göster', obToggle=obName+' / BU-OB / BE-OB bölgelerini göster';
const bbToggle=obName+' / BU-BB / BE-BB bölgelerini göster';
const rbbLength=rbbName+' / Sağa uzama (mum)', obLength=obName+' / Sağa uzama (mum)';
const rbb=x=>/RBB|^BullBB |^BEAR-OB$|^BULL OB$/.test(x.text);
const ob=x=>/^(Bu|Be)-OB$/.test(x.text);
const other=x=>/^(Bu|Be)-(BB|MB)$/.test(x.text);
const same=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
const tradeMarkers=o=>o.shapes.filter(x=>x.text==='LONG'||x.text==='SHORT');
for(const id of ['p_czf_makine_rbb_vwap','p_czf_vwap_mtf','p_czf_vwap_fib','s_czf_makine_rbb_vwap']) test(id+' draws independent borderless RBB and OB zones',()=>{
  const item=catalog.find(x=>x.id===id);
  const run=(inputs={})=>{
    const out=pine.run(item.code,chart,{tf:'60',sym:'BINANCE:BTCUSDT',lastConfirmed:true,compatV6:item.compatV6,inputs:{'Piyasa yapısı / Swing uzunluğu':2,...inputs}});
    assert.equal(out.err,null);
    return out;
  };
  const normal=run(), noRbb=run({[rbbToggle]:false}), noOb=run({[obToggle]:false}), noBb=run({[bbToggle]:false});
  assert.ok(normal.boxes.some(other));
  assert.equal(noBb.boxes.filter(other).length,0);
  same(noBb.boxes.filter(ob),normal.boxes.filter(ob));
  same(noBb.boxes.filter(rbb),normal.boxes.filter(rbb));
  same(tradeMarkers(noBb),tradeMarkers(normal));
  const shorter=run({[rbbLength]:12,[obLength]:12});
  const originalRbb=normal.boxes.filter(rbb), originalOb=normal.boxes.filter(ob);
  assert.ok(originalRbb.length&&originalOb.length);
  assert.ok(originalRbb.every(x=>x.text==='RBB-BeBB'||x.text==='RBB-BuBB'));
  for (const x of originalRbb) {
    assert.equal(x.bgcolor,x.text==='RBB-BeBB'?'rgba(217,88,104,0.180)':'rgba(39,159,157,0.180)');
  }
  assert.ok(originalRbb.concat(originalOb).every(x=>x.border_width===0&&x.bgcolor));
  const drawnZones=normal.boxes.filter(x=>rbb(x)||ob(x)||other(x));
  assert.ok(drawnZones.every(x=>x.border_width===0&&x.bgcolor));
  assert.ok(normal.boxes.filter(other).every(x=>['rgba(155,112,200,0.140)','rgba(136,147,157,0.140)'].includes(x.bgcolor)));
  assert.ok(originalOb.every(x=>['rgba(114,142,218,0.140)','rgba(198,141,56,0.140)'].includes(x.bgcolor)));
  assert.ok(normal.lines.length>0 && normal.lines.every(x=>x.y1===x.y2)); // horizontal MSB remains, diagonal ZigZag does not
  assert.ok(!normal.inputs.some(x=>x.title==='Show Zigzag'));

  assert.ok(originalOb.some(x=>x.text==='Bu-OB')&&originalOb.some(x=>x.text==='Be-OB'));
  assert.notEqual(originalOb.find(x=>x.text==='Bu-OB').bgcolor,originalOb.find(x=>x.text==='Be-OB').bgcolor);
  same(noRbb.boxes.filter(ob),originalOb);
  same(noOb.boxes.filter(rbb),originalRbb);
  assert.equal(noOb.boxes.filter(ob).length,0);
  assert.equal(noRbb.boxes.filter(rbb).length,0);
  assert.ok(noRbb.boxes.filter(x=>x.border_width===0&&!ob(x)&&!other(x)).every(x=>!x.text&&Number.isNaN(x.bgcolor)));
  for(const group of [rbb,ob]){
    const original=normal.boxes.filter(group), reduced=shorter.boxes.filter(group);
    assert.equal(original.length,reduced.length);
    assert.ok(original.every((x,i)=>x.right-reduced[i].right===78&&x.left===reduced[i].left));
  }
  for(const variant of [noRbb,noOb,shorter]){
    same(tradeMarkers(variant),tradeMarkers(normal));
    same(variant.boxes.filter(other),normal.boxes.filter(other));
  }
  for(const key of [rbbLength,obLength]) assert.equal(normal.inputs.find(x=>x.key===key).def,90);
});

test('OB and BB settings render in the same row, with separate checkboxes',()=>{
  const item=catalog.find(x=>x.id==='p_czf_makine_rbb_vwap');
  const out=pine.run(item.code,chart,{tf:'60',lastConfirmed:true,compatV6:true});
  const fields=[obToggle,bbToggle].map(key=>out.inputs.find(f=>f.key===key));
  assert.equal(fields[0].group,fields[1].group);
  assert.equal(fields[0].inline,fields[1].inline);
  assert.equal(fields[0].def,true);
  assert.equal(fields[1].def,true);
  const start=html.indexOf('function renderIndicatorField(');
  const end=html.indexOf('function indicatorLayerColors(',start);
  const runner=createContext({fields,settingEsc:String,readIndicatorSetting:f=>f.def,indicatorSession:{fields:[]}});
  const section=runInContext(html.slice(start,end)+'\nindicatorFieldGroups(fields,"Other");',runner);
  assert.equal((section.match(/indicator-row indicator-inline/g)||[]).length,1);
  assert.equal((section.match(/type="checkbox"/g)||[]).length,2);
  assert.match(section,/<span>BU-OB \/ BE-OB<\/span>/);
  assert.match(section,/<span>BU-BB \/ BE-BB<\/span>/);
});

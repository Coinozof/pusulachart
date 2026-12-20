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
const rbbLength=rbbName+' / Sağa uzama (mum)', obLength=obName+' / Sağa uzama (mum)';
const rbb=x=>/RBB|^BullBB /.test(x.text);
const ob=x=>/^(Bu|Be)-OB$/.test(x.text);
const other=x=>/^(Bu|Be)-(BB|MB)$/.test(x.text);
const same=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
const tradeMarkers=o=>o.shapes.filter(x=>x.text==='LONG'||x.text==='SHORT');
for(const id of ['p_czf_makine_rbb_vwap','p_czf_vwap_mtf','p_czf_vwap_fib','s_czf_makine_rbb_vwap']) test(id+' draws independent borderless RBB and OB zones',()=>{
  const item=catalog.find(x=>x.id===id);
  const run=(inputs={})=>{
    const out=pine.run(item.code,chart,{tf:'60',sym:'BINANCE:BTCUSDT',lastConfirmed:true,compatV6:item.compatV6,inputs});
    assert.equal(out.err,null);
    return out;
  };
  const normal=run(), noRbb=run({[rbbToggle]:false}), noOb=run({[obToggle]:false});
  const shorter=run({[rbbLength]:12,[obLength]:12});
  const originalRbb=normal.boxes.filter(rbb), originalOb=normal.boxes.filter(ob);
  assert.ok(originalRbb.length&&originalOb.length);
  assert.ok(originalRbb.concat(originalOb).every(x=>x.border_width===0&&x.bgcolor));
  assert.ok(originalOb.some(x=>x.text==='Bu-OB')&&originalOb.some(x=>x.text==='Be-OB'));
  assert.notEqual(originalOb.find(x=>x.text==='Bu-OB').bgcolor,originalOb.find(x=>x.text==='Be-OB').bgcolor);
  same(noRbb.boxes.filter(ob),originalOb);
  same(noOb.boxes.filter(rbb),originalRbb);
  assert.equal(noOb.boxes.filter(ob).length,0);
  assert.equal(noRbb.boxes.filter(rbb).length,0);
  assert.ok(noRbb.boxes.filter(x=>x.border_width===0&&!ob(x)).every(x=>!x.text&&Number.isNaN(x.bgcolor)));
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

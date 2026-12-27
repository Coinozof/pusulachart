import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('ten existing presets and six exact new reference palettes, theme and designer controls',()=>{
 const a=html.indexOf('const PREMIUM_COLOR_PALETTES='),b=html.indexOf('const defaultCustomColors',a),ctx={};vm.runInNewContext(html.slice(a,b)+'\nthis.p=PREMIUM_COLOR_PALETTES',ctx);
 const values=JSON.parse(JSON.stringify(ctx.p));assert.deepEqual(values.slice(0,4).map(p=>p.colors),[
 ['#111522','#1E263B','#303D59','#536684','#98A9C4','#DCE3EF'],
 ['#1D1015','#421B29','#702B40','#A64C61','#D28B96','#F1DDE0'],
 ['#17251F','#344B3A','#65745A','#A6A078','#D6C99A','#F1EBDD'],
 ['#211B1A','#382A28','#60433D','#916B60','#C1A094','#E8D8CE']]);
 assert.equal(values.length,16);assert.ok(values.slice(4,10).every(p=>p.original&&p.colors.length===6));
 assert.deepEqual(values.slice(10).map(p=>p.colors),[
 ['#0B3D3B','#115E59','#14B8A6','#5EEAD4','#CFFAFE','#F0FDFA'],
 ['#111827','#374151','#6B7280','#D1D5DB','#E5E7EB','#F9FAFB'],
 ['#0F172A','#1D4ED8','#3B82F6','#93C5FD','#DBEAFE','#F8FAFF'],
 ['#7F1D1D','#DC2626','#F87171','#FCA5A5','#FEE2E2','#FFF5F5'],
 ['#4C1D95','#7C3AED','#A78BFA','#C4B5FD','#EDE9FE','#FAF5FF'],
 ['#9D174D','#DB2777','#F472B6','#FDA4AF','#FBCFE8','#FFF1F6']]);assert.equal(new Set(values.map(p=>p.id)).size,16);assert.match(html,/premiumGroup/);assert.match(html,/renderPremiumColorChoices\(input\)/);
 const lum=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 for(const p of values){const [bg,surface,,,accent,text]=p.colors;assert.ok((lum(text)+.05)/(lum(p.surface||surface)+.05)>=4.5,p.name);assert.ok((lum(accent)+.05)/(lum(bg)+.05)>=4.5,p.name);}
});
test('selecting chart color produces complete coherent editable palette in light and dark',()=>{
 const ctx={};
 const a=html.indexOf('const PREMIUM_COLOR_PALETTES='),b=html.indexOf('const defaultCustomColors',a);
 const c=html.indexOf('const _h2r ='),d=html.indexOf('const _autoInkPair',c);
 const e=html.indexOf('function premiumAutoPalette('),f=html.indexOf('function applyStudioColorChoice(',e);
 vm.runInNewContext(html.slice(a,b)+html.slice(c,d)+"\nconst validStudioColor=x=>/^#[0-9a-f]{6}$/i.test(x);\n"+html.slice(e,f)+"\nthis.auto=premiumAutoPalette;this.contrast=_contrastRatio;",ctx);
 for(const hex of ['#111522','#dce3ef','#1d1015','#f1dde0','#17251f','#f1ebdd','#211b1a','#e8d8ce','#000000','#ffffff','#e9e9e7','#d32544','#676a71']){
  const x=ctx.auto(hex);assert.equal(x.inner,hex);assert.equal(Object.keys(x).length,8);
  assert.ok(Object.values(x).every(v=>/^#[0-9a-f]{6}$/i.test(v)));
  assert.ok(ctx.contrast(x.text,x.outer)>=4.5,hex+' outer');assert.ok(ctx.contrast(x.text,x.button)>=4.5,hex+' button');assert.notEqual(x.up,x.down);
 }
});

import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('four exact reference palettes and six original extensions, theme and designer controls',()=>{
 const a=html.indexOf('const PREMIUM_COLOR_PALETTES='),b=html.indexOf('const defaultCustomColors',a),ctx={};vm.runInNewContext(html.slice(a,b)+'\nthis.p=PREMIUM_COLOR_PALETTES',ctx);
 const values=JSON.parse(JSON.stringify(ctx.p));assert.deepEqual(values.slice(0,4).map(p=>p.colors),[
 ['#111522','#1E263B','#303D59','#536684','#98A9C4','#DCE3EF'],
 ['#1D1015','#421B29','#702B40','#A64C61','#D28B96','#F1DDE0'],
 ['#17251F','#344B3A','#65745A','#A6A078','#D6C99A','#F1EBDD'],
 ['#211B1A','#382A28','#60433D','#916B60','#C1A094','#E8D8CE']]);
 assert.equal(values.length,10);assert.ok(values.slice(4).every(p=>p.original&&p.colors.length===6));assert.match(html,/premiumGroup/);assert.match(html,/renderPremiumColorChoices\(input\)/);
 const lum=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 for(const p of values){const [bg,surface,,,accent,text]=p.colors;assert.ok((lum(text)+.05)/(lum(surface)+.05)>=4.5,p.name);assert.ok((lum(accent)+.05)/(lum(bg)+.05)>=4.5,p.name);}
});

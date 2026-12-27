import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const material=html.match(/<style id="pcClearWaterControls">([\s\S]*?)<\/style>/)[1];
test('clear glass material is dielectric and scoped to Tam Şeffaf',()=>{
 const ior=Number(material.match(/--pc-pbr-ior:([\d.]+)/)[1]),f0=Number(material.match(/--pc-pbr-f0:([\d.]+)/)[1]);assert.ok(Math.abs(((ior-1)/(ior+1))**2-f0)<1e-9);
 assert.match(material,/html\[data-pc-neutral="clear"\] \{/);
 const glass=material.match(/--pc-pbr-glass:([^;]+)/)[1];assert.equal((glass.match(/radial-gradient/g)||[]).length,3);assert.match(glass,/transparent/);assert.match(material,/--pc-pbr-depth:inset/);assert.match(material,/background-image:var\(--pc-pbr-pressed\)/);
});
test('PBR is visual only, keeps transparent chart surroundings and collector controls',()=>{
 const shells=html.match(/<style id="pcClearDrawingFrost">([\s\S]*?)<\/style>/)[1],orbs=html.match(/<style id="pcChartOrbMaterials">([\s\S]*?)<\/style>/)[1],collect=html.match(/<style id="pcChartOrbCollectors">([\s\S]*?)<\/style>/)[1];
 assert.match(shells,/background:transparent!important;\s*-webkit-backdrop-filter:none!important;\s*backdrop-filter:none!important;\s*pointer-events:auto!important/);assert.match(orbs,/background:var\(--pc-pbr-glass\)/);assert.match(collect,/background:transparent!important;background-image:none!important;box-shadow:none!important/);assert.doesNotMatch(material,/\b(?:height|width|pointer-events):[^;]*?(?:none!important|\d+px)/);
});

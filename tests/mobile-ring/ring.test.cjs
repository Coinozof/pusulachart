const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
require('../../mobile-ring-menu.js');
test('all seven visible sectors, finite nonoverlapping wedges with active extension',()=>{
 const {sectors,wedge}=globalThis.PusulaMobileRing;
 assert.equal(sectors.length,7); assert.equal(new Set(sectors.map(x=>x[0])).size,7);assert.ok(!sectors.some(x=>x[0]==='time'));
 for(let i=0;i<7;i++){
  const a=i*360/7-90;const normal=wedge(a-21,a+21),expanded=wedge(a-21,a+21,132);
  assert.ok(!/NaN|Infinity|undefined/.test(normal+expanded));assert.notEqual(normal,expanded);
 }
});
test('mobile release defaults to ring and reuses original controls',()=>{
 const s=fs.readFileSync('index.html','utf8'),c=fs.readFileSync('mobile-ring-menu.css','utf8');
 assert.ok(s.includes("PusulaMobileRing?.enabled(new URLSearchParams(location.search).get('mobile-ring'),location.hostname)"));
 const enabled=globalThis.PusulaMobileRing.enabled; assert.equal(enabled(null,"coinozof.github.io"),true);assert.equal(enabled("0","coinozof.github.io"),false);assert.equal(enabled("1","127.0.0.1"),true);assert.equal(enabled(null,"127.0.0.1"),false);
 for(const id of ['pcMobRadarBtn','pcMobTradeFab','pcMarketAnalysisBtn','pcTradingAgentsBtn','pcWorldMonitorBtn','pcMobToHomeBtn','pcMobUndoBtn','pcMobRedoBtn'])
  assert.ok(s.includes("click('"+id+"')"),id);
 assert.ok(c.includes('@media(max-width:767px)'));assert.ok(c.includes('prefers-reduced-motion'));
 assert.ok(s.includes("child('drawing','Çizim araçları',drawingGroups)"));assert.ok(s.includes('b.setTool(it.id)'));assert.ok(!/placeOrder|mtdPlaceBtn|submitOrder/.test(fs.readFileSync('mobile-ring-menu.js','utf8')));
});

test('round catalogue paging and rotary angle wrap',()=>{const {delta,catalogPage,sectorIndex,wedge}=globalThis.PusulaMobileRing;assert.equal(delta(-179,179),2);assert.equal(delta(179,-179),-2);assert.equal(delta(179,905),-6);const entries=Array.from({length:21},(_,i)=>({id:'tf-'+i}));const a=catalogPage(entries,0),b=catalogPage(entries,1);assert.equal(a.items.length,13);assert.equal(b.items.length,10);assert.equal(b.items[8].id,'tf-20');assert.equal(catalogPage(entries.slice(0,17),0).items.length,13);assert.equal(catalogPage(entries,2).index,0);assert.equal(sectorIndex(-90,0,8),0);assert.equal(sectorIndex(0,90,8),0);assert.match(wedge(-268,88),/ A121,121 0 1 1 /);});
test('rounded sectors and floating left launcher',()=>{const c=fs.readFileSync('mobile-ring-menu.css','utf8');assert.match(c,/position:absolute!important;left:6px!important;bottom:calc\(100%/);assert.match(globalThis.PusulaMobileRing.wedge(-110,-70),/ Q/)});

test('theme-aware SVG and active button palette',()=>{const c=fs.readFileSync('mobile-ring-menu.css','utf8');assert.ok(c.includes('--ring-button:var(--pc-ui-btn-bg'));assert.ok(c.includes('--ring-active:var(--active-button'));assert.ok(c.includes('stop-color:var(--ring-button)'));assert.ok(c.includes('--ring-sector-opacity:.58'));assert.ok(c.includes('--ring-base-opacity:.04'));assert.ok(c.includes('font:800 10.8px'));assert.ok(c.includes('font-size:9.2px'));});

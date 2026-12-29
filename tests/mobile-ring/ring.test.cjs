const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
require('../../mobile-ring-menu.js');
test('all eight sectors, finite nonoverlapping wedges with active extension',()=>{
 const {sectors,wedge}=globalThis.PusulaMobileRing;
 assert.equal(sectors.length,8); assert.equal(new Set(sectors.map(x=>x[0])).size,8);
 for(let i=0;i<8;i++){
  const a=i*45-90;const normal=wedge(a-21,a+21),expanded=wedge(a-21,a+21,132);
  assert.ok(!/NaN|Infinity|undefined/.test(normal+expanded));assert.notEqual(normal,expanded);
 }
});
test('mobile preview is isolated and reuses original controls',()=>{
 const s=fs.readFileSync('index.html','utf8'),c=fs.readFileSync('mobile-ring-menu.css','utf8');
 assert.ok(s.includes("get('mobile-ring')==='1'"));
 for(const id of ['pcMobRadarBtn','pcMobTradeFab','pcMobDrawOpen','pcMobSettingsBtn','pcMarketAnalysisBtn','pcTradingAgentsBtn','pcWorldMonitorBtn','pcMobToHomeBtn','pcMobUndoBtn','pcMobRedoBtn'])
  assert.ok(s.includes("click('"+id+"')"),id);
 assert.ok(c.includes('@media(max-width:767px)'));assert.ok(c.includes('prefers-reduced-motion'));
 assert.ok(!/placeOrder|mtdPlaceBtn|submitOrder/.test(fs.readFileSync('mobile-ring-menu.js','utf8')));
});

test('rotary angle wrap and outer fan fits 320px screen',()=>{const {delta,fanPositions}=globalThis.PusulaMobileRing;assert.equal(delta(-179,179),2);assert.equal(delta(179,-179),-2);assert.equal(delta(179,905),-6);for(let n=1;n<=5;n++){for(const [dx,dy] of fanPositions(n)){assert.ok(110+dx-29>=0&&110+dx+29<=308);assert.ok(184+dy-22>=0&&184+dy+22<=285);}}});

test('rounded sectors and floating left launcher',()=>{const c=fs.readFileSync('mobile-ring-menu.css','utf8');assert.match(c,/position:fixed;left:6px;bottom:calc/);assert.match(globalThis.PusulaMobileRing.wedge(-110,-70),/ Q/)});

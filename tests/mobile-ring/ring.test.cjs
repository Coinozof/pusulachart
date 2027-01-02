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
test('rounded sectors and bottom-row compass launcher',()=>{const c=fs.readFileSync('mobile-ring-menu.css','utf8');assert.match(c,/position:relative!important;inset:auto!important/);assert.match(c,/#pcMobChartBar > #pcMobRingLaunch\{[^}]*flex:0 0 66px!important/);assert.match(globalThis.PusulaMobileRing.wedge(-110,-70),/ Q/)});

test('theme-aware SVG and active button palette',()=>{const c=fs.readFileSync('mobile-ring-menu.css','utf8');assert.ok(c.includes('--ring-button:var(--pc-ui-btn-bg'));assert.ok(c.includes('--ring-active:var(--active-button'));assert.ok(c.includes('stop-color:var(--ring-button)'));assert.ok(c.includes('--ring-sector-opacity:.58'));assert.ok(c.includes('--ring-base-opacity:.04'));assert.ok(c.includes('font:800 10.8px'));assert.ok(c.includes('font-size:9.2px'));});

test('quiet detent audio only plays after a prepared gesture, rate limited',()=>{
 const {detentSlot,makeDetentSound}=globalThis.PusulaMobileRing;
 assert.equal(detentSlot(0,8),0);assert.equal(detentSlot(30,8),1);
 let plays=0,closed=0,instance;
 class FakeAudio{constructor(){instance=this;this.state='running';this.sampleRate=1000;this.currentTime=0;this.destination={};}createBuffer(ch,n){return {getChannelData:()=>new Float32Array(n)}}createGain(){return {gain:{value:0},connect(){},disconnect(){}}}createBufferSource(){return {connect(){},disconnect(){},start(){plays++}}}close(){closed++;return Promise.resolve()}}
 const sound=makeDetentSound(FakeAudio);sound.tick();assert.equal(plays,0);sound.prepare();assert.equal(plays,0);
 sound.tick();sound.tick();assert.equal(plays,1);instance.currentTime=.06;sound.tick();assert.equal(plays,2);sound.close();assert.equal(closed,1);sound.tick();assert.equal(plays,2);
});

test('lens smoothly expands nearby blades and contracts distant blades across the seam',()=>{
 const {lens}=globalThis.PusulaMobileRing;
 for(const count of [4,7,10,13,14,15]){
  const gap=360/count,focus=-90,dense=count>8;
  const slice=(n,strength)=>lens(focus+gap*n,gap,focus,strength,dense);
  const near=slice(0,1),neighbor=slice(1,1),far=slice(Math.floor(count/2),1);
  assert.ok(near.width>neighbor.width&&neighbor.width>far.width&&far.width<gap);
  assert.ok(near.outer>neighbor.outer&&neighbor.outer>far.outer);
  for(const strength of [0,.25,.50,.75,1]){
   let sum=0;
   for(let i=0;i<count;i++){
    const a=slice(i,strength),b=slice(i+1,strength);
    assert.ok(a.width>0&&a.inner<a.outer);
    assert.ok(Math.abs(a.angle+a.width/2-b.angle+b.width/2)<1e-8);
    sum+=a.width;
   }
   assert.ok(Math.abs(sum-360)<1e-8);
  }
 }
});
test('fan routes from any bearing and never crosses the left or bottom phone edge',()=>{
 const {fanLayout}=globalThis.PusulaMobileRing;
 for(let n=1;n<=7;n++)for(let a=-360;a<=360;a+=3){
  const {angles,span,route}=fanLayout(a,n);
  assert.equal(angles.length,n);assert.ok(!/Infinity|NaN/.test(route));
  for(const angle of angles){
   for(const edge of [angle-span/2,angle+span/2]){
    assert.ok(111+179*Math.cos(edge*Math.PI/180)>0);
    assert.ok(111-179*Math.sin(edge*Math.PI/180)>0);
   }
  }
 }
});

test('Radar keeps all 15 bots reachable on one dial, other groups still paginate',()=>{
 const {catalogPage}=globalThis.PusulaMobileRing;
 const cards=Array.from({length:15},(_,i)=>({id:'radar-bot-'+i}));
 const all=catalogPage(cards,0,'radar');
 assert.equal(all.pages,1);
 assert.deepEqual(all.items,cards);
 assert.equal(catalogPage(cards,0,'draw').pages,2);
 assert.equal(catalogPage([...cards,{id:'radar-bot-extra'}],0,'radar').pages,2);
});

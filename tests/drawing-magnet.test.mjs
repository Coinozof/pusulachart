import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=html.slice(html.indexOf('const magnetLevels = ['),html.indexOf('function updateMagnetIndicator('));
const state={magnetMode:'off'};
const snap=Function('state','bars','scale','chartIndexAtX','xOf',code+'\nreturn candleMagnetTarget;')(
  state,[{t:1}],{candles:[{o:100,h:100,l:100,c:100}],y:p=>p},()=>0,()=>100);
test('Magnet gives weak the legacy strong reach and doubles the new strong reach',()=>{
 const targetAt=delta=>snap({x:100,y:100+delta},false);
 assert.equal(targetAt(0),null);
 state.magnetMode='weak';
 assert.equal(targetAt(32)?.price,100);
 assert.equal(targetAt(33),null);
 state.magnetMode='strong';
 assert.equal(targetAt(64)?.price,100);
 assert.equal(targetAt(65),null);
});

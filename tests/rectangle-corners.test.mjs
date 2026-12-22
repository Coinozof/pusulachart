import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const src=html.slice(html.indexOf('function rectangleHandleAxes'),html.indexOf('function hitDrawingAt'));
const c=vm.createContext({DE:{handles:()=>[[5,5]]},iToT:i=>i*100,tToI:t=>t/100,tfMs:()=>100,curTf:'fixture'});vm.runInContext(src,c);
const env={toX:t=>t,toY:p=>100-p},inv={toX:t=>t,toY:p=>p},clean=x=>JSON.parse(JSON.stringify(x));
const rect=()=>({type:'rect',pts:[{t:10,p:70},{t:20,p:30}]});
test('four corners are visible, exact and derived from the legacy two points in either order',()=>{
 const x=rect();assert.deepEqual(clean(c.drawingHandles(x,env)),[[10,30],[20,30],[10,70],[20,70]]);
 x.pts.reverse();assert.deepEqual(clean(c.drawingHandles(x,env)),[[10,30],[20,30],[10,70],[20,70]]);
 assert.equal(c.drawingHandles({type:'hline',pts:[{t:10,p:70}]},env).length,1);
});
test('both right corners resize time only; both left corners resize price only',()=>{
 let x=rect();c.resizeRectangleCorner(x,3,{t:35,p:90},c.rectangleHandleAxes(x,env));assert.deepEqual(clean(x.pts),[{t:10,p:70},{t:35,p:30}]);assert.equal(x.pts.length,2);
 x=rect();c.resizeRectangleCorner(x,0,{t:8,p:80},c.rectangleHandleAxes(x,env));assert.deepEqual(clean(x.pts),[{t:10,p:80},{t:20,p:30}]);
 x=rect();c.resizeRectangleCorner(x,1,{t:24,p:85},c.rectangleHandleAxes(x,env));assert.deepEqual(clean(x.pts),[{t:10,p:70},{t:24,p:30}]);
 x=rect();c.resizeRectangleCorner(x,2,{t:7,p:15},c.rectangleHandleAxes(x,env));assert.deepEqual(clean(x.pts),[{t:10,p:70},{t:20,p:15}]);
});
test('right-bottom extension wins on candle-aligned zero-width rectangle and inverted scale preserves prices',()=>{
 let x={type:'rect',pts:[{t:10,p:70},{t:10,p:30}]};assert.equal(c.hitDrawingHandle(x,env,10,70,9),3);
 c.resizeRectangleCorner(x,3,{t:40,p:55},c.rectangleHandleAxes(x,env));assert.deepEqual(clean(x.pts),[{t:10,p:70},{t:40,p:30}]);
 x=rect();assert.deepEqual(clean(c.drawingHandles(x,inv)),[[10,30],[20,30],[10,70],[20,70]]);
 c.resizeRectangleCorner(x,0,{t:5,p:20},c.rectangleHandleAxes(x,inv));assert.deepEqual(clean(x.pts),[{t:10,p:70},{t:20,p:20}]);
});

test('new placement uses first candle, second price, and ten candle default extension',()=>{
 const d={id:'rect',type:'rect',pts:[{t:1000,p:70},{t:5000,p:30}],style:{width:4}};
 const result=c.completeRectanglePlacement(d);assert.deepEqual(clean(result.pts),[{t:1000,p:70},{t:2000,p:30}]);assert.deepEqual(d.pts,[{t:1000,p:70},{t:5000,p:30}]);
 assert.equal(result.style.width,4);
});

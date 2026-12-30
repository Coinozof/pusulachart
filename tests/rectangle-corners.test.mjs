import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const src=html.slice(html.indexOf('function rectangleHandleAxes'),html.indexOf('function hitDrawingAt'));
const c=vm.createContext({
  DE:{handles:()=>[[5,5]]},iToT:i=>i*100,
  candleMagnetTarget:()=>null,drawingMagnetActive:()=>false,
});
vm.runInContext(src,c);
const env={toX:t=>t/10,ix:x=>x/10,idx:t=>t/100,toY:p=>100-p,price:y=>100-y};
const inv={...env,toY:p=>p,price:y=>y};
const log={...env,toY:p=>100-10*Math.log(p),price:y=>Math.exp((100-y)/10)};
const clean=x=>JSON.parse(JSON.stringify(x));
const rect=()=>({type:'rect',pts:[{t:1000,p:70},{t:2000,p:30}]});
const gesture=(box,hi,e=env)=>({
  hi,rectAxes:c.rectangleHandleAxes(box,e),origPts:structuredClone(box.pts),sx:17,sy:12
});
const move=(box,g,dx,dy,e=env)=>c.dragRectangleHandle(box,g,{x:g.sx+dx,y:g.sy+dy},e);

test('four circles and four centered squares derive from either order of the original diagonal',()=>{
  const box=rect(),expected=[[100,30],[200,30],[100,70],[200,70],[100,50],[200,50],[150,30],[150,70]];
  assert.deepEqual(clean(c.drawingHandles(box,env)),expected);
  box.pts.reverse();
  assert.deepEqual(clean(c.drawingHandles(box,env)),expected);
  assert.deepEqual(clean(c.drawingHandles(box,inv)),expected);
  for (const type of ['hline','rotrect']) assert.equal(c.drawingHandles({...box,type},env).length,1);
});

test('corners resize on both axes and keep their opposite fixed in all four directions',()=>{
  for (const e of [env,inv,log]) for (const hi of [0,1,2,3]) {
    const box=rect(),g=gesture(box,hi,e),before=c.drawingHandles(box,e);
    for (const dx of [-10,10]) for (const dy of [-1,1]) {
      move(box,g,dx,dy,e);
      const handles=c.drawingHandles(box,e);
      assert.deepEqual(handles[3-hi],before[3-hi]);
      assert.equal(handles[hi][0],before[hi][0]+dx);
      assert.ok(Math.abs(handles[hi][1]-before[hi][1]-dy)<1e-7);
      assert.equal(box.pts.length,2);
    }
  }
});

test('midpoints resize normally and translate tangentially, even across the opposite edge',()=>{
  for (const e of [env,inv,log]) for (const hi of [4,5,6,7]) {
    const box=rect(),g=gesture(box,hi,e),before=c.drawingHandles(box,e);
    for (const [dx,dy] of [[10,4],[-10,-4],[120,55],[-120,-55],[0,0]]) {
      move(box,g,dx,dy,e);
      const handles=c.drawingHandles(box,e),other=hi^1;
      const reached=(i,x,y)=>Math.abs(handles[i][0]-x)<1e-7 && Math.abs(handles[i][1]-y)<1e-7;
      assert.ok([hi,other].some(i=>reached(i,before[hi][0]+dx,before[hi][1]+dy)));
      assert.ok([hi,other].some(i=>reached(i,before[other][0]+(hi>=6?dx:0),before[other][1]+(hi<6?dy:0))));
    }
    assert.deepEqual(clean(box.pts),rect().pts);
  }
});

test('nearest grip wins on tiny boxes and zero-width legacy boxes can still be extended',()=>{
  const tiny={type:'rect',pts:[{t:1000,p:70},{t:1100,p:64}]};
  c.drawingHandles(tiny,env).forEach(([x,y],i)=>assert.equal(c.hitDrawingHandle(tiny,env,x,y,14),i));
  const box={type:'rect',pts:[{t:1000,p:70},{t:1000,p:30}]};
  assert.equal(c.hitDrawingHandle(box,env,100,70,9),3);
  move(box,gesture(box,3),40,5);
  assert.deepEqual(clean(box.pts),[{t:1000,p:70},{t:1400,p:25}]);
});

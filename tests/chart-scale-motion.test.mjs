import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const start=html.indexOf('const motionPreference =');
const end=html.indexOf('function chartIndexAtX(',start);
assert.ok(start>0 && end>start);
function chart(off=5){
  const preference={matches:false};
  const scope=createContext({
    state:{set:{smoothZoomScroll:true},splitSync:{range:false},splitActive:0,type:'candle'},
    bars:Array.from({length:100},(_,t)=>({t})),view:{bw:8,off,manual:null},
    document:{hidden:false},window:{matchMedia:()=>preference},preference,
    replay:{active:false},pinch:null,drag:null,draft:null,measureDraft:null,isLoading:false,
    openingChart:0,loadSeq:1,curSym:{s:'BTCUSDT'},curTf:{k:'1G'},L:{pw:720},split:false,
    interactiveSplitLayout:()=>scope.split,now:0,performance:{now:()=>scope.now},
    requests:0,requestChartFrame:()=>scope.requests++
  });
  runInContext(html.slice(start,end),scope);
  scope.sample=(time,hi=100)=>{
    scope.now=time;
    scope.requests=0;
    scope.chartTimeMotion(800,480);
    const price=scope.chartPriceMotion(50,hi,false);
    return {x:scope.xOf(99),hi:price[1],queued:scope.requests>0};
  };
  return scope;
}
test('first live bar glides exactly one spacing after the opening frame; intrabar is vertical only',()=>{
  const c=chart();c.openingChart=c.loadSeq;
  const a=c.sample(0);
  c.openingChart=-1;
  c.bars.push({t:100});
  const b=c.sample(10,120),m=c.sample(85,120),d=c.sample(220,120);
  assert.equal(a.x,b.x);assert.equal(b.hi,100);
  assert.ok(b.queued && m.queued && !d.queued);
  assert.ok(m.x<a.x && m.x>d.x && m.hi>100 && m.hi<120);
  assert.equal(d.x,a.x-8);assert.equal(d.hi,120);
  assert.equal(c.sample(230,140).x,d.x);
  assert.equal(c.sample(300,140).x,d.x);
  assert.equal(c.sample(420,140).hi,140);
});
test('retargeted prices keep advancing; manual bounds are not adjusted by motion',()=>{
  const c=chart();c.sample(0);c.sample(5,110);
  let last=100;
  for(let i=1;i<=8;i++) {
    const {hi}=c.sample(5+i*12,110+i);
    assert.ok(hi>last);last=hi;
  }
  assert.equal(c.sample(310,118).hi,118);
  c.view.manual={lo:50,hi:125,lg:false};
  assert.equal(c.sample(320,125).hi,125);
  assert.deepEqual(c.view.manual,{lo:50,hi:125,lg:false});
});
test('historical viewport remains anchored after several appended bars and older history',()=>{
  const c=chart(-20), start=c.sample(0);
  c.bars.push({t:100},{t:101});assert.equal(c.sample(10).x,start.x);
  assert.equal(c.view.off,-22);assert.equal(c.sample(220).x,start.x);
  c.bars.unshift({t:-1});c.sample(330);assert.equal(c.xOf(100),start.x);
});
test('zoom fixes the selected point on screen while view already holds its real destination',()=>{
  const c=chart();c.sample(0);
  const x=c.xOf(85);
  c.view.bw=16;c.view.off=5-(720-x)/16;
  for (const t of [5,40,90,200]){
    c.sample(t);assert.equal(c.view.bw,16);assert.ok(Math.abs(c.toI(x)-85)<1e-8);
  }
});
test('replay, synchronized panes, reduced motion and turned-off profiles retain instantaneous movement',()=>{
  for(const skip of [c=>c.replay.active=true,c=>c.split=c.state.splitSync.range=true,
      c=>c.preference.matches=true,c=>c.state.set.smoothZoomScroll=false]){
    const c=chart(),old=c.sample(0);skip(c);c.bars.push({t:100});
    assert.deepEqual(c.sample(1,130),{x:old.x-8,hi:130,queued:false});
  }
});

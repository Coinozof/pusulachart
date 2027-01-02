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
  scope.sample=(time,hi=100,cost=0)=>{
    scope.now=time;
    scope.requests=0;
    scope.chartTimeMotion(800,480);
    const price=scope.chartPriceMotion(50,hi,false);
    const result={x:scope.xOf(99),hi:price[1],queued:scope.requests>0};
    scope.now=time+cost;scope.chartMotionFramePresented(time,scope.now);
    return result;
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

test('an unexpected 200 ms first paint preserves one near-target step, not another full animation',()=>{
  const c=chart(),start=c.sample(0,100,12);
  c.bars.push({t:100});
  const first=c.sample(16,120,200);
  assert.equal(first.x,start.x);assert.equal(first.hi,100);
  const next=c.sample(230,120);
  assert.ok(next.x<start.x && next.x>start.x-8,next);
  assert.ok(next.hi>118 && next.hi<120,next);
  const end=c.sample(246,120);
  assert.equal(end.x,start.x-8);assert.equal(end.hi,120);assert.ok(!end.queued);
});
test('a costly previous render leads on the first visible frame; repeated 500 ms renders do not prolong stale targets',()=>{
  const c=chart(),start=c.sample(0,100,500);
  c.bars.push({t:100});
  const a=c.sample(510,120,500);
  assert.ok(a.x>start.x-8 && a.x<start.x-.9,a);
  assert.ok(a.hi>119 && a.hi<120,a);
  // New target before the next draw: the previous transition is advanced
  // first, then the newest target is nearly reached in this very render.
  const b=c.sample(1020,160,500);
  assert.equal(b.x,start.x-8);
  assert.ok(b.hi>159 && b.hi<160,b);
  const end=c.sample(1530,160,500);
  assert.equal(end.hi,160);assert.deepEqual(c.view,{bw:8,off:5,manual:null});
  assert.ok(!end.queued);
});
test('a slow moving gesture catches up instead of moving backward or restarting',()=>{
  const c=chart(),a=c.sample(0,100,70);
  c.drag={mode:'pan'};
  c.view.off=20;
  const b=c.sample(100,100,70);
  assert.ok(b.x<a.x);
  c.drag=null;c.view.off=30;
  const m=c.sample(180,100,70);
  assert.ok(m.x<b.x);
  const end=c.sample(400,100,0);
  assert.equal(end.x,a.x-25*8);
  assert.ok(!end.queued);
});

test('ordinary 60fps paint keeps the original time-based transition',()=>{
  const c=chart(),a=c.sample(0,100,12);
  c.bars.push({t:100});
  const b=c.sample(16,120,12);
  assert.equal(b.x,a.x);assert.equal(b.hi,100);
  const middle=c.sample(96,120,12);
  assert.ok(Math.abs(middle.hi-(100+20*(1-(1-80/160)**3)))<1e-10);
  assert.ok(Math.abs(middle.x-(a.x-8*(1-(1-80/170)**3)))<1e-10);
  const end=c.sample(186,120,12);
  assert.equal(end.hi,120);assert.equal(end.x,a.x-8);assert.ok(!end.queued);
});

test('late callbacks and unanticipated 500 ms renders never force a stale intermediate frame',()=>{
  for(const [cost,next] of [[200,450],[500,550]]){
    const c=chart(),start=c.sample(0,100,12);c.bars.push({t:100});c.sample(16,120,cost);
    const end=c.sample(next,120);
    assert.equal(end.hi,120);assert.equal(end.x,start.x-8);assert.ok(!end.queued);
  }
});
test('a target changed after the expensive paint retargets it immediately',()=>{
  const c=chart();c.sample(0,100,12);c.sample(20,120,200);
  const current=c.sample(240,160);
  assert.ok(current.hi>150 && current.hi<160,current);
  assert.equal(c.sample(430,160).hi,160);
});

test('after a delayed draw a changed visible price range never overshoots to an unseen old goal',()=>{
  const c=chart();c.sample(0,100,12);
  const painted=c.sample(20,200,200);
  assert.equal(painted.hi,100);
  const newRange=c.sample(240,160);
  assert.ok(newRange.hi>150 && newRange.hi<160,newRange);
  assert.equal(c.sample(430,160).hi,160);
  // The same rule for a render with known high cost and a moving goal.
  const d=chart();d.sample(0,100,500);
  const old=d.sample(510,200,500);
  const latest=d.sample(1020,199.5,500);
  assert.ok(latest.hi>old.hi&&latest.hi<199.5,latest);
  assert.equal(d.sample(1530,199.5).hi,199.5);
});

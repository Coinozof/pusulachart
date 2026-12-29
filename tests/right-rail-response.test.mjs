import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
function fixture(){
 const a=html.indexOf('let sideVisualEpoch=0'),b=html.indexOf('function releaseSideDock',a);
 assert.ok(a>=0&&b>a);let seq=0,frames=[],timers=new Map(),writes=0,work=[],hooks={},owner='one';
 const c=vm.createContext({window:{addEventListener:(name,fn)=>hooks[name]=fn},document:{hidden:false,addEventListener:(name,fn)=>hooks[name]=fn},requestAnimationFrame:fn=>frames.push(fn),setTimeout(fn){timers.set(++seq,fn);return seq},clearTimeout:id=>timers.delete(id),accountWorkspace:{paperOwner:()=>owner},saveState:navigationOnly=>{assert.equal(navigationOnly,true);writes++},record:v=>work.push(v)});
 vm.runInContext(html.slice(a,b),c);
 return{c,work,owner:x=>owner=x,writes:()=>writes,frame(){frames.splice(0).forEach(fn=>fn())},flush:()=>hooks.pagehide(),nav(name){vm.runInContext(`finishSideVisual(++sideVisualEpoch,true,()=>record(${JSON.stringify(name)}))`,c)}};
}
test('rail navigation defers profile and journal work until after first paint',()=>{
 const f=fixture();f.nav('watch');assert.equal(f.writes(),0);assert.deepEqual(f.work,[]);
 f.frame();assert.deepEqual(f.work,[]);f.frame();assert.deepEqual(f.work,['watch']);
 f.flush();assert.equal(f.writes(),1);f.flush();assert.equal(f.writes(),1);
});
test('rapid panel changes execute only latest view work and retain last save on page exit',()=>{
 const f=fixture();for(const x of ['watch','scan','journal','closed'])f.nav(x);
 f.frame();f.frame();assert.deepEqual(f.work,['closed']);f.flush();assert.equal(f.writes(),1);
});
test('deferred panel preference cannot write to a different cloud account',()=>{const f=fixture();f.nav('watch');f.owner('other');f.flush();assert.equal(f.writes(),0);});
test('right rail has a fast path without changing underlying trading actions',()=>{
 assert.match(html,/function openSideTab\(tab, toggle = false, fast = toggle\)/);
 assert.match(html,/setDockPanel\(button.dataset.dock,\$\('#dock'\).classList.contains\('collapsed'\) \|\| dockTab\(\) !== button.dataset.dock,true\)/);
 assert.match(html,/function closeSidePanel\(fast=false\)/);
 assert.match(html,/finishSideVisual\(epoch,fast,\(\)=>\{syncBottomPanelInsets\(\);sched\(\);\}\)/);
});

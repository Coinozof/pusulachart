import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../bot-settings-adapters.js',import.meta.url),'utf8');
const policy={normalize:x=>{const {_saved,...rest}=x;return rest},estimate:()=>({insufficient:false})};
const mount=vm.runInNewContext(src.slice(src.indexOf('// Settings are editable'),src.indexOf('function mountResearch'))+'\nwithSavedEditor',{P:()=>policy});
function setup(){
 let draft={scope:'all',frame:'all',strategy:'all',leverage:1,allocation:'fixed',amount:100,cash:1000,available:1000},active=false,existing=null,open=false,starts=0,archive=0;const persisted={};
 const a={current:()=>({values:draft,canStart:!active,canStop:active,description:''}),start(){active=true;starts++},stop(){active=false}};
 mount(a,{get:()=>draft,set:v=>draft=v,storage:{setItem:(k,v)=>persisted[k]=JSON.parse(v)},key:'draft',running:()=>active,existing:()=>!!existing,existingPolicy:()=>existing,existingValues:()=>existing,validate:()=>policy.normalize(draft),runtime:{canArchive:()=>true,load:()=>({positions:open?{one:{}}:{}})},archive:()=>({click:()=>{archive++;existing=null}})});
 return {a,persisted,startCount:()=>starts,archiveCount:()=>archive,existing:(v,isOpen)=>{existing=v;open=isOpen}};
}
test('manual start and every restart require explicit save; edits invalidate it',()=>{
 const {a,persisted,startCount}=setup();
 assert.equal(a.current().canStart,false);assert.throws(()=>a.start(),/KAYDETE BASINIZ/);
 a.save();assert.equal(persisted.draft._saved,true);assert.equal(a.current().canStart,true);
 a.set('amount',90);assert.equal(a.current().needsSave,true);a.save();a.start();a.current();a.stop();assert.equal(a.current().canStart,false);assert.equal(startCount(),1);
 a.save();a.start();assert.equal(startCount(),2);
});
test('changed settings never discard unfinished sessions',()=>{
 const {a,persisted,existing,archiveCount}=setup();a.save();existing({...persisted.draft,_saved:undefined},true);
 a.set('amount',80);a.save();assert.throws(()=>a.start(),/Açık\/bekleyen/);assert.equal(archiveCount(),0);
 existing({...persisted.draft,amount:100,_saved:undefined},false);a.start();assert.equal(archiveCount(),1);
});

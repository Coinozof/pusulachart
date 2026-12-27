import fs from 'node:fs';import vm from 'node:vm';import test from 'node:test';import assert from 'node:assert/strict';
const h=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),c=vm.createContext({});
vm.runInContext(h.slice(h.indexOf('function pineRevBadgeSlots('),h.indexOf('function* paintPineSteps(')),c);
const shape=(i,title,loc)=>({i,title,loc,style:'labeldown'});
test('REV score stacks on same side as entry; STOP is between signal and score; both directions',()=>{
 for(const side of ['SHORT','LONG'])for(const kind of ['NU','GU']){
 const loc=side==='SHORT'?'abovebar':'belowbar',inverse=side==='SHORT'?'belowbar':'abovebar';
 const entry=shape(10,side==='SHORT'?'Short etiketi':'Long etiketi',loc),stop=shape(10,'REV koruyucu stop '+(side==='SHORT'?'LONG':'SHORT'),loc),score=shape(10,'REV '+kind+' '+side,loc),other=shape(11,'REV koruyucu stop LONG',loc);
 const n=c.pineRevBadgeSlots([score,other,stop,entry]);
 assert.deepEqual([n.get(entry).rank,n.get(stop).rank,n.get(score).rank],[0,1,2]);assert.equal(n.get(score).loc,loc);assert.equal(n.has(other),false);
 const only=c.pineRevBadgeSlots([score,entry]);assert.equal(only.get(score).rank,1);
 const hidden=c.pineRevBadgeSlots([score,entry,{...stop,display:'none'}]);assert.equal(hidden.get(score).rank,1);
 }
});

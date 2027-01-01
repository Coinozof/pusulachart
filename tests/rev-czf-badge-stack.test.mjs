import fs from 'node:fs';import vm from 'node:vm';import test from 'node:test';import assert from 'node:assert/strict';
const h=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),c=vm.createContext({});
vm.runInContext(h.slice(h.indexOf('function pineRevPresentationShapes('),h.indexOf('function* paintPineSteps(')),c);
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

test('localized RBB names on actual entry and prior causal divergence stacked next bar only',()=>{
 const raw=[{i:25,title:'REV NU LONG',text:'NU',loc:'belowbar'},{i:25,title:'REV çıkış SHORT',text:'S',loc:'abovebar'},{i:27,title:'REV GU SHORT',text:'GU',loc:'abovebar'},{i:28,title:'REV giriş SHORT',text:'SH',loc:'abovebar'},{i:31,title:'REV giriş LONG',text:'LO',loc:'belowbar'}];
 const shown=c.pineRevPresentationShapes(raw,null,true),slots=c.pineRevBadgeSlots(shown);
 assert.equal(shown.find(x=>x.i===28&&x.title==='REV giriş SHORT').text,'SAT');
 assert.equal(shown.find(x=>x.i===31).text,'AL');
 assert.ok(!shown.some(x=>x.i===25&&x.text==='AL'));
 const congruent=shown.find(x=>x.i===28&&x.text==='GU');assert.ok(congruent);assert.equal(slots.get(congruent).rank,1);
 assert.equal(raw[3].text,'SH');
 assert.equal(c.pineRevPresentationShapes(raw)[3].text,'SHORT','non-RBB output is unchanged');
 const older=[{title:'Long etiketi',text:'LONG'},{title:'Short etiketi',text:'SHORT'}];
 assert.deepEqual(c.pineRevPresentationShapes(older,null,true).map(s=>s.text),['AL','SAT']);
});

test('S above HH, mirrored S under LL, and no other caption overlaps',()=>{for(const [pivot,exit,loc,other] of [['RBB HH','REV çıkış LONG','abovebar','belowbar'],['RBB LL','REV çıkış SHORT','belowbar','abovebar']]){const hh=shape(28,pivot,loc),s=shape(28,exit,other),tp=shape(28,'REV ara kâr LONG',loc);const result=c.pineRevBadgeSlots([s,hh,tp]);assert.equal(result.get(hh).rank,0);assert.equal(result.get(s).rank,1);assert.equal(result.get(s).loc,loc);assert.equal(result.get(tp).rank,2);}});

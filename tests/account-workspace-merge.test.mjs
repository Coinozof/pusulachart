import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createContext,runInContext} from 'node:vm';

const source=readFileSync(new URL('../account-workspace.js',import.meta.url),'utf8');
const window={localStorage:{},sessionStorage:{getItem:()=>null,removeItem(){}},addEventListener(){}};
const runtime=createContext({window,location:{hostname:'localhost'},navigator:{},document:{addEventListener(){}}});
const anchor='  return {storage,layoutsKey,active,dirty,markup';
assert.ok(source.includes(anchor));
runInContext(source.replace(anchor,'  window.testMerge=merge;\n'+anchor),runtime);
const merge=(...args)=>JSON.parse(JSON.stringify(window.testMerge(...args)));

test('two devices can change different watchlists and keep both new records',()=>{
  const one={id:'a',name:'A',pairs:['ETHUSDT']},two={id:'b',name:'B',pairs:['SOLUSDT']};
  const local={...one,name:'Telefon'},remote={...two,name:'Bilgisayar'},added={id:'c',name:'C',pairs:[]};
  const result=merge({favLists:[one,two]},{favLists:[local,two]},{favLists:[one,remote,added]});
  assert.deepEqual(result.value.favLists,[local,remote,added]);
});

test('a deletion and edit of the same alarm stay in conflict',()=>{
  const row={id:'alarm_1',active:true,name:'Alarm'};
  assert.deepEqual(merge({alarms:[row]},{alarms:[]},{alarms:[{...row,name:'New'}]}),{conflict:true});
});

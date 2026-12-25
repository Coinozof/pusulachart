import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createContext,runInContext} from 'node:vm';

const source=readFileSync(new URL('../account-workspace.js',import.meta.url),'utf8');
const window={localStorage:{},sessionStorage:{getItem:()=>null,removeItem(){}},addEventListener(){}};
const runtime=createContext({window,location:{hostname:'localhost'},navigator:{},document:{addEventListener(){}}});
const anchor='  return {storage,layoutsKey,active,dirty,';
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


test('closed bot result wins over an open live valuation, not another close or a changed fill',()=>{
  const open={id:'aisim_a',source:'ai_sim',sym:'BTCUSDT.P',status:'open',entry:100,entryAt:1000,qty:1,
    side:'LONG',tf:'30d',botTag:'AVWAP-3X',t:null,pnl:0,mark:100};
  const mark={...open,pnl:2,mark:102};
  const closed={...open,status:'closed',pnl:5,t:2000,exit:105};
  const wrap=row=>({journal:row?[row]:[]});
  assert.deepEqual(merge(wrap(open),wrap(closed),wrap(mark)).value,wrap(closed));
  assert.deepEqual(merge(wrap(open),wrap(mark),wrap(closed)).value,wrap(closed));
  assert.deepEqual(merge(wrap(open),wrap(closed),wrap({...closed,pnl:-2,exit:98})),{conflict:true});
  assert.deepEqual(merge(wrap(open),wrap(closed),wrap({...mark,qty:0.5})),{conflict:true});
  assert.deepEqual(merge(wrap(open),wrap(closed),wrap(null)),{conflict:true});
});

test('an offline mobile tab shows its confirmed journal, not its unsent draft',()=>{
  const key='pusula_terminal_v5', open={id:'aisim_a',source:'ai_sim',status:'open'};
  const closed={...open,status:'closed',pnl:5};
  const st={
    pusula_account_workspace_v1:JSON.stringify({id:'a'.repeat(32),handle:'fixture',revision:1,
      data:{[key]:JSON.stringify({journal:[open]})},base:{[key]:JSON.stringify({journal:[closed]})}}),
    pusula_account_session_v1:JSON.stringify({handle:'fixture',token:'a'.repeat(64)})
  };
  const events=[],ownersAtReady=[];
  const window={localStorage:{},sessionStorage:{getItem:k=>st[k]??null},addEventListener(){},dispatchEvent:e=>{
    events.push(e.type);
    if(e.type==='pusula-paper-account-ready')ownersAtReady.push(window.PusulaAccountWorkspace.paperOwner());
  }};
  runInContext(source,createContext({window,location:{hostname:'localhost'},navigator:{userAgent:'iPhone'},
    document:{addEventListener(){},getElementById:()=>null,querySelectorAll:()=>[]},TextEncoder,AbortSignal,Event,
    setInterval:()=>1,clearInterval(){}, fetch:()=>new Promise(()=>{})}));
  const api=window.PusulaAccountWorkspace;
  assert.deepEqual(events,[]);
  assert.equal(api.paperOwner(),null); // a cached tab is not an authenticated runtime owner
  const identity={id:'a'.repeat(32),handle:'fixture'},session={token:'a'.repeat(64)};
  api.setIdentity(identity,session,()=>{});
  assert.deepEqual(events,['pusula-cloud-test-journal','pusula-paper-account-ready']);
  assert.deepEqual(ownersAtReady,[identity.id]);
  assert.equal(api.paperOwner(),identity.id);
  assert.deepEqual(JSON.parse(JSON.stringify(api.readJournalReport().rows)),[closed]);
  assert.deepEqual(JSON.parse(api.storage.getItem(key)).journal,[open]);
  api.setIdentity(identity,session,()=>{});
  assert.deepEqual(events,['pusula-cloud-test-journal','pusula-paper-account-ready']); // no duplicate resume on revalidation
});

test('merges phone test rows without editing a desktop position in the same symbol',()=>{
  const base={id:'desk',source:'ai_sim',sym:'BTCUSDT.P',botTag:'AVWAP-3X',status:'open'};
  const phone={...base,id:'phone',source:'ai_sim_mobile',mobileOwner:'phone-owner',
    entryAt:1000,entry:100,pnl:0,mark:100};
  const closed={...phone,status:'closed',pnl:5,t:2000,exit:105};
  const refreshed={...base,mark:110,pnl:10};
  const wrap=(...rows)=>({journal:rows});
  assert.deepEqual(merge(wrap(base,phone),wrap(base,closed),wrap(refreshed,phone)).value,wrap(refreshed,closed));
});

test('alarm history from both devices merges even for legacy rows without an id',()=>{
 const old={sym:'BTCUSDT',title:'Eski',t:1};
 const phone={eventId:'phone',sym:'BTCUSDT.P',t:2,notice:{sound:true}};
 const web={eventId:'web',sym:'ETHUSDT.P',t:3,notice:{sound:true}};
 const result=merge({alarmHistory:[old]},{alarmHistory:[phone,old]},{alarmHistory:[web,old]});
 assert.deepEqual(result.value.alarmHistory,[web,phone,old]);
 const same=merge({alarmHistory:[old]},{alarmHistory:[phone,old]},{alarmHistory:[{...phone,t:3,received:true},old]});
 assert.equal(same.value.alarmHistory.length,2);assert.equal(same.value.alarmHistory[0].received,true);
});
test('simultaneous one-shot firing does not conflict or double the count',()=>{
 const rule={id:'al_1',status:'active',trigger:'once',fireCount:0,notify:{sound:true}};
 const fired=t=>({...rule,status:'done',fireCount:1,lastTriggeredAt:t});
 const result=merge({alarms:[rule]},{alarms:[fired(1000)]},{alarms:[fired(1100)]});
 assert.equal(result.value.alarms[0].status,'done');assert.equal(result.value.alarms[0].fireCount,1);
 assert.equal(result.value.alarms[0].lastTriggeredAt,1100);
});

test('drawing style defaults edited on different devices merge by tool without changing drawings',()=>{
  const before={savedDrawDef:{hline:{width:1},rect:{color:'#111111'}},draw:{BTCUSDT:[{id:'saved-line'}]}};
  const phone=structuredClone(before),desktop=structuredClone(before);
  phone.savedDrawDef.hline.width=4;desktop.savedDrawDef.rect.color='#aa55cc';
  const result=merge(before,phone,desktop).value;
  assert.deepEqual(result.savedDrawDef,{hline:{width:4},rect:{color:'#aa55cc'}});
  assert.deepEqual(result.draw,before.draw);
});

test('durable profile draft survives tab loss, restores alarm edit, and never replaces other device changes',()=>{
  const key='pusula_terminal_v5',id='a'.repeat(32),owner={id,handle:'fixture'};
  const before={alarms:[{id:'al_1',name:'Alarm',notify:{sound:true},trigger:'bar_close'}],set:{tz:'UTC'},journal:[{id:'j',status:'open'}]};
  const after={...before,alarms:[{...before.alarms[0],notify:{sound:false},name:'New'}],set:{tz:'Europe/Istanbul'},journal:[{id:'j',status:'closed'}]};
  const cloud={...before,alarms:[before.alarms[0],{id:'al_other',name:'Desktop'}],journal:[{id:'j',status:'open'},{id:'j2',status:'closed'}]};
  const win={localStorage:{},sessionStorage:{getItem:()=>null,removeItem(){}},addEventListener(){}};
  const runtime=createContext({window:win,location:{hostname:'localhost'},navigator:{},document:{addEventListener(){}}});
  runInContext(source.replace(anchor,'  window.testDraft={draftChanges,restoreDraft};\n'+anchor),runtime);
  const changes=win.testDraft.draftChanges({[key]:JSON.stringify(before)},{[key]:JSON.stringify(after)});
  assert.ok(changes[key].fields.alarms);assert.ok(changes[key].fields.set);assert.ok(!changes[key].fields.journal);
  const restored=win.testDraft.restoreDraft({[key]:JSON.stringify(cloud)},{...owner,revision:1,changes});
  const result=JSON.parse(restored.merged[key]);assert.deepEqual(result.alarms,[after.alarms[0],cloud.alarms[1]]);
  assert.deepEqual(result.set,after.set);assert.deepEqual(result.journal,cloud.journal);
  const conflict=win.testDraft.restoreDraft({[key]:JSON.stringify({...cloud,alarms:[{...before.alarms[0],name:'Concurrent'},cloud.alarms[1]]})},{...owner,revision:1,changes});
  assert.equal(conflict.merged,null);
});

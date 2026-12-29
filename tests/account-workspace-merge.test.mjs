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

test('quota-safe cache pack roundtrips non-ASCII, empty and large workspace without losing fields',()=>{
 const win={localStorage:{},sessionStorage:{getItem:()=>null,removeItem(){}},addEventListener(){}};
 const context=createContext({window:win,location:{hostname:'localhost'},navigator:{},document:{addEventListener(){}},TextEncoder,TextDecoder});
 runInContext(source.replace(anchor,'  window.pack=packTab;window.unpack=unpackTab;\n'+anchor),context);
 for(const raw of ['',JSON.stringify({text:'İğüşöç 🚀 中文 \u0000',n:123}),JSON.stringify(Array.from({length:4000},(_,i)=>({id:i,bot:'REV-CZF',source:'ai_sim',entryAt:1234556,status:'open',pnl:0}))),Array.from({length:80000},(_,i)=>String.fromCharCode(33+(i*i*13+i*191)%89)).join('')]){
  assert.equal(win.unpack(win.pack(raw)),raw);
  if(raw.length>10000)assert.ok(win.pack(raw).length<raw.length);
 }
 assert.throws(()=>win.unpack('PCW1:'+String.fromCharCode(1000)),/Geçersiz/);
});
test('signed phone opens a large cloud workspace via packed tab cache, preserving local data',async()=>{
 const id='a'.repeat(32),token='a'.repeat(64),account={id,handle:'fixture'};
 const journal=[{id:'a',source:'ai_sim',sym:'BTCUSDT.P',status:'open',botTag:'REV-CZF',entry:99,qty:1}];
 const chart=JSON.stringify({journal,draw:Array.from({length:8000},(_,i)=>({id:i,color:'green',size:4,name:'same long label'}))});
 const data={pusula_terminal_v5:chart},st=new Map([['pusula_account_session_v1',JSON.stringify({handle:account.handle,token})]]),local=new Map([['pusula_terminal_v5','original-local-data']]);let jumped=0;
 function storage(map,limit){return{getItem:k=>map.get(k)??null,setItem(k,v){if(v.length>limit)throw Object.assign(Error('quota'),{name:'QuotaExceededError'});map.set(k,v);},removeItem:k=>map.delete(k)}}
 const win={localStorage:storage(local,2000000),sessionStorage:storage(st,100000),addEventListener(){},dispatchEvent(){}};
 const ctx=createContext({window:win,location:{hostname:'localhost',href:'http://localhost/',replace:()=>jumped++},navigator:{userAgent:'iPhone',onLine:true},document:{addEventListener(){},getElementById:()=>null,querySelectorAll:()=>[],hidden:false},TextEncoder,TextDecoder,AbortSignal,Event,URL,setInterval:()=>1,clearInterval(){},fetch:async()=>({ok:true,json:async()=>({revision:2,at:10,data})})});
 runInContext(source,ctx);win.PusulaAccountWorkspace.setIdentity(account,{token},()=>{});await new Promise(r=>setTimeout(r,50));
 assert.equal(jumped,1);assert.ok(st.get('pusula_account_workspace_v1').startsWith('PCW1:'));assert.equal(local.get('pusula_terminal_v5'),'original-local-data');
 const win2={...win};runInContext(source,createContext({window:win2,location:{hostname:'localhost'},navigator:{userAgent:'iPhone'},document:{addEventListener(){},getElementById:()=>null,querySelectorAll:()=>[]},TextEncoder,TextDecoder,AbortSignal,Event,setInterval:()=>1,clearInterval(){},fetch:()=>new Promise(()=>{})}));
 assert.equal(win2.PusulaAccountWorkspace.active(),true);assert.equal(win2.PusulaAccountWorkspace.storage.getItem('pusula_terminal_v5'),chart);
 assert.equal(win2.PusulaAccountWorkspace.readTestJournal(),null); // not yet authenticated
});
test('hard quota still displays confirmed cloud bot rows read-only, never overwrites local or cloud',async()=>{
 const a={id:'a'.repeat(32),handle:'first'},b={id:'b'.repeat(32),handle:'second'},s={token:'a'.repeat(64)},journal=[{id:'desk',source:'ai_sim',sym:'BTCUSDT.P',status:'open',botTag:'REV-CZF'}];let calls=[],events=[],poll;
 const win={localStorage:{getItem:()=>null},sessionStorage:{getItem:()=>null,setItem(){throw Object.assign(Error('quota'),{name:'QuotaExceededError'})},removeItem(){}},addEventListener(){},dispatchEvent(e){events.push(e.type)}};
 const ctx=createContext({window:win,location:{hostname:'localhost',href:'http://localhost/',replace(){throw Error('must not reload')}},navigator:{userAgent:'iPhone',onLine:true},document:{addEventListener(){},getElementById:()=>null,querySelectorAll:()=>[],hidden:false},TextEncoder,TextDecoder,AbortSignal,Event,URL,setInterval(fn){poll=fn;return 1},clearInterval(){},clearTimeout(){},fetch:async(_,opts)=>{const v=JSON.parse(opts.body);calls.push(v);return {ok:true,json:async()=>({revision:1,at:10,data:{pusula_terminal_v5:JSON.stringify({journal:v.handle==='first'?journal:[]})}})}}});
 runInContext(source,ctx);const api=win.PusulaAccountWorkspace;api.setIdentity(a,s,()=>{});await new Promise(r=>setTimeout(r,25));
 assert.equal(api.active(),false);assert.deepEqual(JSON.parse(JSON.stringify(api.readTestJournal())),journal);assert.ok(api.journalSyncStatus().includes('okunuyor'));assert.ok(events.includes('pusula-cloud-test-journal'));assert.ok(calls.every(x=>x.action==='workspaceGet'));
 poll();await new Promise(r=>setTimeout(r,25));assert.ok(calls.length>=2);assert.equal(calls.at(-1).action,'workspaceJournalGet');
 api.setIdentity(b,{token:'b'.repeat(64)},()=>{});assert.equal(api.readTestJournal(),null);await new Promise(r=>setTimeout(r,25));assert.deepEqual(JSON.parse(JSON.stringify(api.readTestJournal())),[]);api.close();assert.equal(api.readTestJournal(),null);
});


test('mobile full workspace network failure still reads authenticated cloud journal without replaying writes',async()=>{
 const key='pusula_terminal_v5',id='a'.repeat(32),token='a'.repeat(64),owner={id,handle:'fixture'};
 const localRow={id:'local',source:'ai_sim',sym:'ETHUSDT.P',status:'open'};
 const cloudRow={id:'desktop',source:'ai_sim',sym:'BTCUSDT.P',status:'closed'};
 const older={journal:[localRow],set:{tz:'UTC'}},local=new Map(),st=new Map([
 ['pusula_account_workspace_v1',JSON.stringify({id,handle:'fixture',revision:1,data:{[key]:JSON.stringify(older)}})],
 ['pusula_account_session_v1',JSON.stringify({handle:'fixture',token})]]);
 const storage=m=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
 const calls=[],events=[];
 const win={localStorage:storage(local),sessionStorage:storage(st),addEventListener(){},dispatchEvent(e){events.push(e.type)}};
 const ctx=createContext({window:win,location:{hostname:'localhost',href:'http://localhost/',replace(){throw Error('must not reload')}},navigator:{userAgent:'iPhone',onLine:true},document:{addEventListener(){},getElementById:()=>null,querySelectorAll:()=>[],hidden:false},TextEncoder,TextDecoder,AbortSignal,Event,URL,setInterval:()=>1,clearInterval(){},fetch:async(_,opts)=>{
  const v=JSON.parse(opts.body);calls.push(v.action);
  if(v.action==='workspaceGet')throw new TypeError('Load failed');
  if(v.action==='workspaceJournalGet')return {ok:true,json:async()=>({revision:2,at:10,journal:[cloudRow],timezone:'UTC'})};
  throw Error('Unexpected write')
 }});
 runInContext(source,ctx);const api=win.PusulaAccountWorkspace;api.setIdentity(owner,{token},()=>{});
 await new Promise(r=>setTimeout(r,25));
 assert.deepEqual(calls.slice(0,2),['workspaceGet','workspaceJournalGet']);
 assert.deepEqual(JSON.parse(JSON.stringify(api.readTestJournal())),[cloudRow]);
 assert.deepEqual(JSON.parse(api.storage.getItem(key)).journal,[localRow]);assert.equal(api.active(),true);
 assert.ok(!calls.includes('workspaceSave'));assert.ok(events.includes('pusula-cloud-test-journal'));
});

test('quota-blocked desktop can explicitly upload missing local Test Et trades without replacing cloud settings or closed rows',async()=>{
 const key='pusula_terminal_v5',account={id:'a'.repeat(32),handle:'fixture'},token='a'.repeat(64);
 const same={id:'same',source:'ai_sim',sym:'BTCUSDT.P',side:'LONG',entry:100,entryAt:1000,qty:1,value:100,tf:'1d',botTag:'REV-CZF',status:'open'};
 const closed={...same,status:'closed',pnl:5,t:2000,exit:105};
 const remoteClosed={...closed,id:'preserved',pnl:7},localConflict={...remoteClosed,pnl:-10};
 const missing={...closed,id:'missing',pnl:9};
 const localRaw=JSON.stringify({journal:[closed,localConflict,missing],set:{tz:'UTC'}});
 const remote={journal:[same,remoteClosed],set:{tz:'Europe/Istanbul'},draw:{BTC:[{id:'keep'}]}};
 let head={revision:1,at:10,data:{[key]:JSON.stringify(remote)}},writes=0;
 const local=new Map([[key,localRaw]]),win={localStorage:{getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)},sessionStorage:{getItem:()=>null,setItem(){throw Object.assign(Error('quota'),{name:'QuotaExceededError'})},removeItem(){}},addEventListener(){},dispatchEvent(){}};
 const ctx=createContext({window:win,location:{hostname:'localhost',href:'http://localhost/',replace(){throw Error('must not reload')}},navigator:{userAgent:'Windows Edge',onLine:true},document:{addEventListener(){},getElementById:()=>null,querySelectorAll:()=>[],hidden:false},TextEncoder,TextDecoder,AbortSignal,Event,URL,setInterval:()=>1,clearInterval(){},confirm:()=>true,fetch:async(_,opts)=>{const v=JSON.parse(opts.body);assert.equal(v.handle,'fixture');if(v.action==='workspaceSave'){assert.equal(v.revision,head.revision);writes++;head={revision:head.revision+1,at:20,data:v.data};}return {ok:true,json:async()=>head};}});
 runInContext(source,ctx);const api=win.PusulaAccountWorkspace;api.setIdentity(account,{token},()=>{});await new Promise(r=>setTimeout(r,25));
 assert.equal(api.active(),false);assert.equal(writes,0);assert.match(api.markup(),/Yerel Test Et kayıtlarını buluta ekle/);
 api.control({dataset:{cloudSync:'import-test'}});await new Promise(r=>setTimeout(r,25));
 assert.equal(writes,1);assert.equal(api.active(),false);assert.equal(local.get(key),localRaw);
 assert.deepEqual(JSON.parse(head.data[key]),{...remote,journal:[closed,remoteClosed,missing]});
 api.control({dataset:{cloudSync:'import-test'}});await new Promise(r=>setTimeout(r,25));assert.equal(writes,1);
});

test('journal-only fallback retries full followed workspace after backoff without writes',async()=>{
 const id='a'.repeat(32),key='pusula_terminal_v5',owner={id,handle:'fixture'},token='a'.repeat(64);
 const row={id:'remote-rev',source:'ai_sim_mobile',sym:'BTCUSDT.P',status:'open',botTag:'REV-CZF'};
 const local=new Map([['pusula.account.cloud-follow.v1.'+id,'1']]),tab=new Map();
 const calls=[];let fail=true,now=100000,poll,reload=0;
 const storage=m=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
 class TestDate extends Date{static now(){return now}}
 const win={localStorage:storage(local),sessionStorage:storage(tab),addEventListener(){},dispatchEvent(){}};
 const ctx=createContext({window:win,location:{hostname:'localhost',href:'http://localhost/',replace(){reload++}},navigator:{userAgent:'iPhone',onLine:true},document:{addEventListener(){},getElementById:()=>null,querySelectorAll:()=>[],hidden:false},Date:TestDate,TextEncoder,TextDecoder,AbortSignal,Event,URL,setInterval(fn){poll=fn;return 1},clearInterval(){},fetch:async(_,opts)=>{
   const v=JSON.parse(opts.body);calls.push(v.action);
   if(v.action==='workspaceJournalGet')return {ok:true,json:async()=>({revision:4,journal:[row],timezone:'UTC'})};
   if(v.action==='workspaceGet'){if(fail)throw new TypeError('temporary failure');return {ok:true,json:async()=>({revision:4,at:now,data:{[key]:JSON.stringify({journal:[row]})}})};}
   throw Error('unexpected write');
 }});
 runInContext(source,ctx);const api=win.PusulaAccountWorkspace;api.setIdentity(owner,{token},()=>{});
 await new Promise(r=>setTimeout(r,20));
 assert.deepEqual(calls,['workspaceGet','workspaceJournalGet']);
 assert.deepEqual(JSON.parse(JSON.stringify(api.readTestJournal())),[row]);
 now+=8000;poll();await new Promise(r=>setTimeout(r,20));
 assert.equal(calls.at(-1),'workspaceJournalGet');assert.equal(reload,0);
 now+=8000;fail=false;poll();await new Promise(r=>setTimeout(r,20));
 assert.equal(calls.at(-1),'workspaceGet');assert.equal(reload,1);
 assert.equal(JSON.parse(tab.get('pusula_account_workspace_v1')).revision,4);
 assert.ok(!calls.includes('workspaceSave'));
});

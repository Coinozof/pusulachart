import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const source=readFileSync(new URL('../account-workspace.js',import.meta.url),'utf8');
const chart='pusula_terminal_v5',layout='pusulachart_guest_layouts_v1';
const account={id:'a'.repeat(32),handle:'fixture'},other={id:'b'.repeat(32),handle:'other'};
const pending='pusula.account.pending-settings.v1.',session='pusula_account_session_v1',cache='pusula_account_workspace_v1';
function storage(map,limit=Infinity){
  return {getItem:k=>map.get(k)??null, setItem(k,v) {
    if(v.length>limit)throw new DOMException('fixture quota','QuotaExceededError');
    map.set(k,v);
  }, removeItem(k){map.delete(k);},key:i=>[...map.keys()][i],get length(){return map.size;}};
}
function app(local,tab=new Map(),limit=Infinity){
  const window={localStorage:storage(local,limit),sessionStorage:storage(tab),addEventListener(){},dispatchEvent(){}};
  const context=createContext({window,location:{hostname:'localhost'},navigator:{onLine:false,userAgent:'fixture'},
    document:{addEventListener(){},querySelectorAll:()=>[],getElementById:()=>null},
    Event,DOMException,TextEncoder,TextDecoder,setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){}});
  const anchor='  return {storage,layoutsKey,active,dirty,';
  runInContext(source.replace(anchor,'  window.qa={readDraft,restoreDraft,deviceSeed,login:account=>identity=account,transition:()=>switching=true};\n'+anchor),context);
  return {store:window.PusulaAccountWorkspace.storage,...window.qa};
}
const history=[{sym:'FETUSDT.P',id:'older',status:'closed',source:'ai_sim',qty:2,pnl:12},
  {sym:'ETHUSDT.P',id:'open',status:'open',source:'ai_sim',qty:5,entry:102}];
const payload={set:{smoothZoomScroll:true},draw:{'FETUSDT.P':Array.from({length:1800},(_,i)=>({
  id:'line-'+i,style:{text:'İğüşöç 🌙',width:1,color:'#888888'},pts:[{p:97,t:100000+i}]}))},
  journal:history,alarms:[{id:'alarm',status:'active',fireCount:2}],lib:{act:[{id:'s_gerar_range',appearance:{series:{'plot:16':{enabled:false}}}}]}};
test('quota retry packs only the edited record; reload and seed preserve Unicode, layout, alerts and trades',()=>{
  const raw=JSON.stringify(payload),layouts=JSON.stringify({layouts:[{id:'one',snapshot:{state:{draw:payload.draw}}}]});
  const local=new Map([[chart,'{"old":1}'],[pending+other.id,'other'],['archive','archive']]);
  const a=app(local,new Map(),31000);
  a.store.setItem(chart,raw);a.store.setItem(layout,layouts);
  for(const key of [chart,layout])assert.match(local.get(key),/^PCW1:/);
  const b=app(local);b.login(account);
  assert.equal(b.store.getItem(chart),raw);assert.equal(b.store.getItem(layout),layouts);
  assert.deepEqual(JSON.parse(b.deviceSeed()[chart]),payload);
  assert.deepEqual(JSON.parse(b.deviceSeed()['pusula.cloud-layouts.v1']).layouts,JSON.parse(layouts).layouts);
  assert.equal(local.get(pending+other.id),'other');assert.equal(local.get('archive'),'archive');
});
test('account quota retry restores the matching owner draft, preserving a concurrent paper close',()=>{
  const base={...payload,draw:{}},raw=JSON.stringify(payload);
  const local=new Map([[chart,'{"guest":true}'],[pending+other.id,'other'],['archive','archive']]);
  const tab=new Map([[session,JSON.stringify({handle:account.handle,token:'d'.repeat(64)})],
    [cache,JSON.stringify({...account,revision:1,data:{[chart]:JSON.stringify(base)}})]]);
  const a=app(local,tab,31000);a.login(account);a.store.setItem(chart,raw);
  assert.match(local.get(pending+account.id),/^PCW1:/);
  assert.equal(local.get(chart),'{"guest":true}');assert.equal(local.get(pending+other.id),'other');
  const b=app(local);b.login(account);
  assert.equal(b.readDraft(other),null);
  const newer=[history[0],{...history[1],status:'closed',pnl:4}];
  const restored=b.restoreDraft({[chart]:JSON.stringify({...base,journal:newer})},b.readDraft(account));
  assert.deepEqual(JSON.parse(restored.merged[chart]),{...payload,journal:newer});
  assert.equal(local.get('archive'),'archive');
  a.transition();assert.throws(()=>a.store.setItem(chart,'{}'),e=>e.workspaceIdentity===true);
  assert.equal(a.store.getItem(chart),raw);
});
test('hard quota leaves old chart intact, invalid signed-in JSON is never reported saved',()=>{
  const local=new Map([[chart,'{"old":true}']]);
  assert.throws(()=>app(local,new Map(),100).store.setItem(chart,JSON.stringify(payload)),e=>e.name==='QuotaExceededError');
  assert.equal(local.get(chart),'{"old":true}');
  const tab=new Map([[session,JSON.stringify({handle:account.handle,token:'d'.repeat(64)})],
    [cache,JSON.stringify({...account,revision:1,data:{[chart]:'{}'}})]]);
  const a=app(local,tab);a.login(account);
  assert.throws(()=>a.store.setItem(chart,'{'),e=>e.workspaceInvalid===true);
  assert.equal(a.store.getItem(chart),'{}');
});

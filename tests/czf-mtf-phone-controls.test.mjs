import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
// The native CZF implementation depends on the shared production phone/account
// helpers defined earlier in the page. Execute that real source in the VM too.
const nativeHelpers=html.slice(html.indexOf('  function phoneKey(create=false)'),html.indexOf('  const ownedMobileRow='));
assert.ok(nativeHelpers.includes('const nativePhoneAccount')&&nativeHelpers.includes('function clearNativeIntent'));

const src=html.slice(html.indexOf("  const czfPhoneKey='CZF MTF';"),html.indexOf('  const czfMtfEventData = '));
function harness(){
 const key='CZF MTF',sym='BTCUSDT.P',owner='18efd6ab-8645-4a38-8447-3fa6b3a68ad4';
 const own={source:'ai_sim_mobile',botTag:key,status:'open',mobileOwner:owner,sym,side:'LONG',id:'own'};
 const other={...own,id:'other',mobileOwner:'other-phone'},desktop={...own,id:'desktop',source:'ai_sim'};
 const history={...own,id:'history',status:'closed'},state={journal:[own,other,desktop,history]};
 const saves=new Map([['pusula.avwap3xg.mobile-owner.v1',owner]]),notices=new Map(); let scans=0,ownsLock=false,quote=null,signed=true,workspace=true,approve=true,account='alice';
 const s=vm.createContext({
  accountWorkspace:{signedWorkspace:()=>signed&&workspace,paperOwner:()=>signed?account:null}, accountProfile:{id:'alice'},window:{},mobileKey:null,
  navigator:{onLine:true,locks:{request:async(_,opts,fn)=>{
   assert.equal(opts.ifAvailable,true);
   if(ownsLock)return fn(null);ownsLock=true;
   try{return await fn({});}finally{ownsLock=false;}
  }}},document:{hidden:false},isPhoneUI:()=>true,Date,state,botNotices:notices,
  localStorage:{getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)},radarUsdMRow:r=>r.sym===sym,
  readCzfMtfRules:()=>({pair:sym,list:'list',chart:4,upper:12}),
  botFormSnapshot:()=>({row:[],strategy:{}}),readCzfMtfBacktestStops:()=>({remainderStop:5}),
  syncDesktopBotRows(){},evaluateRadarAlarm:()=>scans++,confirm:()=>approve,
  PusulaAvwap3xSim:{key:k=>k,readQuotes:async()=>quote?new Map([[sym,quote]]):new Map()},
  avwap3xgBookJson(){},radarUsdMFill:(_,q,side)=>q?.venue==='usd-m'?(side==='LONG'?q.bid:q.ask):null,
  closeBotJournalTrade:(_,k,p,_reason,_name,_q,al,id)=>{
   assert.equal(k,key);assert.equal(al.runDevice,'mobile');
   const r=state.journal.find(x=>x.id===id);assert.equal(r,own);r.exit=p;r.status='closed';return true;
  }
 });
 const api=vm.runInContext(nativeHelpers+'\n'+src+'\n({startMobileCzf,stopMobileCzf,clearMobileCzf,tickMobileCzf,releaseMobileCzf,resumeMobileCzf,get:()=>mobileCzf,ownedMobileCzfRow,saveMobileCzfPrefs,readNativeIntent})',s);
 const row={querySelector:()=>({reportValidity:()=>true})};
 return {s,api,row,own,other,desktop,history,state,saves,scans:()=>scans,quote:q=>{quote=q;},sign:b=>{signed=b;},
  approve:b=>{approve=b;},account:id=>{account=id;},workspace:ready=>{workspace=ready;},locked:()=>ownsLock,block:()=>{ownsLock=true;},unblock:()=>{ownsLock=false;},intent:()=>api.readNativeIntent('czf')};
}
test('phone start uses a single local lock and durably remembers its exact setup; stop drains and can resume after foreground release',async()=>{
 const t=harness();t.api.startMobileCzf(t.row);t.api.startMobileCzf(t.row);
 assert.equal(t.api.get().runDevice,'mobile');assert.equal(t.api.get().botSetupStrategy.chart,4);assert.equal(t.scans(),1);
 const initial=t.intent();assert.equal(initial.phase,'active');assert.equal(initial.account,'alice');assert.equal(initial.run.id,t.api.get().id);
 assert.equal(initial.run.botSetupStrategy.chart,4);assert.equal(initial.run.botSetupStrategy.upper,12);
 assert.equal(t.saves.size,3); // device identity, preferences, durable run are distinct
 assert.ok(t.saves.has('pusula.czfmtf.mobile.prefs.v1:alice'));
 t.api.stopMobileCzf();
 assert.equal(t.api.get().botDraining,true);assert.equal(t.intent().phase,'draining');assert.equal(t.desktop.status,'open');assert.equal(t.other.status,'open');
 t.s.document.hidden=true;t.api.tickMobileCzf();assert.equal(t.scans(),1);
 t.s.document.hidden=false;t.api.tickMobileCzf();assert.equal(t.scans(),2);
 t.sign(false);t.api.tickMobileCzf();assert.equal(t.api.get(),null);assert.equal(t.intent(),null);
 await new Promise(resolve=>setImmediate(resolve));
 t.sign(true);t.account('bob');t.api.resumeMobileCzf();assert.equal(t.api.get(),null);assert.equal(t.intent(),null);
 t.account('alice');t.api.resumeMobileCzf();
 assert.equal(t.api.get().botDraining,true);assert.equal(t.api.get().id,initial.run.id);
 assert.equal(t.api.get().createdAt,initial.run.createdAt);assert.ok(t.api.get().entryAfter>=initial.run.createdAt);
 assert.equal(t.scans(),3);assert.equal(t.own.status,'open');assert.equal(t.desktop.status,'open');
});
test('phone clear requires confirmation and a fresh USD-M quote; preserves all other records',async()=>{
 const t=harness();t.api.startMobileCzf(t.row);
 t.approve(false);await t.api.clearMobileCzf(t.row);assert.equal(t.own.status,'open');
 t.approve(true);await t.api.clearMobileCzf(t.row);assert.equal(t.own.status,'open');
 t.quote({venue:'spot',bid:98,ask:99});await t.api.clearMobileCzf(t.row);assert.equal(t.own.status,'open');
 t.quote({venue:'usd-m',bid:98,ask:99});await t.api.clearMobileCzf(t.row);
 assert.equal(t.own.status,'closed');assert.equal(t.own.exit,98);assert.equal(t.api.get(),null);assert.equal(t.intent(),null);
 assert.equal(t.desktop.status,'open');assert.equal(t.other.status,'open');assert.equal(t.state.journal.length,4);
});
test('guest, offline and another tab cannot start; an older phone position can be cleared under a fresh lock',async()=>{
 const t=harness();t.sign(false);t.api.startMobileCzf(t.row);assert.equal(t.api.get(),null);
 t.sign(true);t.s.navigator.onLine=false;t.api.startMobileCzf(t.row);assert.equal(t.api.get(),null);
 t.s.navigator.onLine=true;
 const blocked=harness();blocked.block();blocked.api.startMobileCzf(blocked.row);assert.equal(blocked.api.get(),null);assert.equal(blocked.intent(),null);
 t.quote({venue:'usd-m',bid:98,ask:99});await t.api.clearMobileCzf(t.row);
 assert.equal(t.own.status,'closed');assert.equal(t.api.get(),null);assert.equal(t.intent(),null);
});

test('explicit Stop on a suspended run acquires the real same-device lock and persists drain, not a new entry',async()=>{
 const t=harness();t.api.startMobileCzf(t.row);const initial=t.intent();t.api.releaseMobileCzf();
 await new Promise(resolve=>setImmediate(resolve));
 t.s.navigator.onLine=false;
 t.block();t.api.stopMobileCzf();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(t.intent().phase,'active'); // other tab's lock cannot be stolen
 // An independent browser owner cannot restore Alice's run.
 t.account('bob');assert.equal(t.intent(),null);t.api.resumeMobileCzf();assert.equal(t.api.get(),null);
 t.account('alice');assert.equal(t.intent().run.id,initial.run.id);
 t.unblock();t.api.stopMobileCzf();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(t.intent().phase,'draining');assert.equal(t.api.get(),null);
 t.s.navigator.onLine=true;t.api.resumeMobileCzf();
 assert.equal(t.api.get().botDraining,true);assert.equal(t.api.get().id,initial.run.id);
 t.quote({venue:'usd-m',bid:98,ask:99});await t.api.clearMobileCzf(t.row);
 assert.equal(t.intent(),null);assert.equal(t.own.status,'closed');assert.equal(t.other.status,'open');assert.equal(t.desktop.status,'open');
});

test('verified account without loaded cloud workspace never starts or reads native intent; exact saved run resumes only after activation',async()=>{
 const t=harness();t.workspace(false);
 assert.equal(t.s.accountWorkspace.paperOwner(),'alice');assert.equal(t.s.accountWorkspace.signedWorkspace(),false);
 t.api.startMobileCzf(t.row);assert.equal(t.api.get(),null);assert.equal(t.scans(),0);assert.equal(t.intent(),null);
 t.workspace(true);t.api.startMobileCzf(t.row);const initial=t.intent();
 assert.ok(initial&&initial.phase==='active');assert.equal(t.scans(),1);
 t.api.releaseMobileCzf();await new Promise(resolve=>setImmediate(resolve));
 const saved=[...t.saves.entries()].find(([k])=>k.startsWith('pusula.native.mobile.run.v1:czf:'));
 t.workspace(false);assert.equal(t.s.accountWorkspace.paperOwner(),'alice');assert.equal(t.intent(),null);
 t.api.tickMobileCzf();t.api.stopMobileCzf();assert.equal(t.scans(),1);assert.equal(t.api.get(),null);assert.equal(t.saves.get(saved[0]),saved[1]);
 assert.equal(t.api.readNativeIntent('czf','alice',initial.owner),null);
 t.workspace(true);t.api.resumeMobileCzf();assert.equal(t.api.get().id,initial.run.id);
 assert.equal(t.api.get().createdAt,initial.run.createdAt);assert.ok(t.api.get().entryAfter>=initial.run.createdAt);
 assert.equal(t.scans(),2);assert.equal(t.own.status,'open');assert.equal(t.desktop.status,'open');
});

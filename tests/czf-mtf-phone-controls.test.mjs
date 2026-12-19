import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const src=html.slice(html.indexOf("  const czfPhoneKey='CZF MTF';"),html.indexOf('  const czfMtfEventData = '));
function harness(){
 const key='CZF MTF',sym='BTCUSDT.P',owner='this-phone';
 const own={source:'ai_sim_mobile',botTag:key,status:'open',mobileOwner:owner,sym,side:'LONG',id:'own'};
 const other={...own,id:'other',mobileOwner:'other-phone'},desktop={...own,id:'desktop',source:'ai_sim'};
 const history={...own,id:'history',status:'closed'},state={journal:[own,other,desktop,history]};
 const saves=new Map(),notices=new Map(); let scans=0,ownsLock=false,quote=null,signed=true,approve=true;
 const s=vm.createContext({
  accountWorkspace:{signedWorkspace:()=>signed}, accountProfile:{id:'alice'},window:{},
  navigator:{onLine:true,locks:{request:async(_,opts,fn)=>{
   assert.equal(opts.ifAvailable,true);
   if(ownsLock)return fn(null);ownsLock=true;
   try{return await fn({});}finally{ownsLock=false;}
  }}},document:{hidden:false},isPhoneUI:()=>true,phoneKey:()=>owner,Date,state,botNotices:notices,
  localStorage:{getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)},radarUsdMRow:r=>r.sym===sym,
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
 const api=vm.runInContext(src+'\n({startMobileCzf,stopMobileCzf,clearMobileCzf,tickMobileCzf,get:()=>mobileCzf,ownedMobileCzfRow,saveMobileCzfPrefs})',s);
 const row={querySelector:()=>({reportValidity:()=>true})};
 return {s,api,row,own,other,desktop,history,state,saves,scans:()=>scans,quote:q=>{quote=q;},sign:b=>{signed=b;},
  approve:b=>{approve=b;},locked:()=>ownsLock,block:()=>{ownsLock=true;}};
}
test('phone start uses a single local lock and remembers the phone setup; stop only drains after an open',()=>{
 const t=harness();t.api.startMobileCzf(t.row);t.api.startMobileCzf(t.row);
 assert.equal(t.api.get().runDevice,'mobile');assert.equal(t.api.get().botSetupStrategy.chart,4);assert.equal(t.scans(),1);assert.equal(t.saves.size,1);
 t.api.stopMobileCzf();
 assert.equal(t.api.get().botDraining,true);assert.equal(t.desktop.status,'open');assert.equal(t.other.status,'open');
 t.s.document.hidden=true;t.api.tickMobileCzf();assert.equal(t.scans(),1);
 t.s.document.hidden=false;t.api.tickMobileCzf();assert.equal(t.scans(),2);
 t.sign(false);t.api.tickMobileCzf();assert.equal(t.api.get(),null);
});
test('phone clear requires confirmation and a fresh USD-M quote; preserves all other records',async()=>{
 const t=harness();t.api.startMobileCzf(t.row);
 t.approve(false);await t.api.clearMobileCzf(t.row);assert.equal(t.own.status,'open');
 t.approve(true);await t.api.clearMobileCzf(t.row);assert.equal(t.own.status,'open');
 t.quote({venue:'spot',bid:98,ask:99});await t.api.clearMobileCzf(t.row);assert.equal(t.own.status,'open');
 t.quote({venue:'usd-m',bid:98,ask:99});await t.api.clearMobileCzf(t.row);
 assert.equal(t.own.status,'closed');assert.equal(t.own.exit,98);assert.equal(t.api.get(),null);
 assert.equal(t.desktop.status,'open');assert.equal(t.other.status,'open');assert.equal(t.state.journal.length,4);
});
test('guest, offline and another tab cannot start; an older phone position can be cleared under a fresh lock',async()=>{
 const t=harness();t.sign(false);t.api.startMobileCzf(t.row);assert.equal(t.api.get(),null);
 t.sign(true);t.s.navigator.onLine=false;t.api.startMobileCzf(t.row);assert.equal(t.api.get(),null);
 t.s.navigator.onLine=true;
 const blocked=harness();blocked.block();blocked.api.startMobileCzf(blocked.row);assert.equal(blocked.api.get(),null);
 t.quote({venue:'usd-m',bid:98,ask:99});await t.api.clearMobileCzf(t.row);
 assert.equal(t.own.status,'closed');assert.equal(t.api.get(),null);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import fs from 'node:fs';
import p from '../bot-settings-policy.js';
const source=fs.readFileSync(new URL('../bot-profile-settings.js',import.meta.url),'utf8');
function setup(){
  const account={owner:'qa-a',pending:false}, events=[];
  const ctx={PusulaBotSettingsPolicy:p, __pcPaperContext:()=>account, Event, dispatchEvent:e=>events.push(e.type),queueMicrotask};
  vm.runInNewContext(source,ctx);
  return {api:ctx.PusulaBotProfileSettings,account,events};
}
const base={scope:'fl:qa',frame:'4h',strategy:'rev75',leverage:1,
  cash:250,available:100,allocation:'percent',amount:80,stopPct:3,tp1Stop:'entry'};
const range={scope:'one:qa:BTCUSDT',frame:'all',period:null,multiplier:2.1,cash:235,from:'2025-01-01',to:'2026-01-01',
 parameters:[{symbol:'BTCUSDT',frame:'8h',period:6,multiplier:2.1,history:[42],eligible:true}],receipts:['never']};
const snap=cards=>({version:1,owner:'qa-a',cards});
test('aliases and pending adapters safely hydrate; only explicit scalar allowlist survives',async()=>{
  const {api,events}=setup();
  const preset=snap({gerar:range,rbb:{values:{...base,_saved:true,active:true,token:'never',alarm:{},position:1}},unknown:{apiKey:'never'}});
  assert.equal(api.restore(preset),true);
  let applied;
  api.register('range',{bound:()=>true,read:()=>null,restore:x=>{applied=x;}});
  await Promise.resolve();
  assert.equal(applied.parameters[0].frame,'8h');
  assert.equal(applied.parameters[0].period,6);
  assert.equal(applied.parameters[0].multiplier,2.1);
  const clean=api.capture(preset);
  assert.equal(clean.cards.rev.values.scope,base.scope);
  assert.equal(clean.cards.rev.values.available,100);
  assert.deepEqual(Object.keys(clean.cards).sort(),['range','rev']);
  assert.doesNotMatch(JSON.stringify(clean),/active|_saved|token|history|position|alarm|eligible|receipt|apiKey|never/i);
  assert.deepEqual(events,[]);
  clean.cards.range.parameters[0].period=500;
  assert.equal(api.capture().cards.range.parameters[0].period,6);
});
test('JSON round trip, manual dates, disconnected or superseded editor, sign-in and account switching',()=>{
  const {api,events,account}=setup();let current={values:base};
  const entry={bound:()=>true,read:()=>current,restore:()=>{}};
  const old=api.register('rev',entry);
  const editor=api.register('rev',entry);
  old.saved();assert.equal(events.length,0);
  editor.saved();
  editor.dates({from:'2025-02-03',to:'2026-02-04'});
  const record=JSON.parse(JSON.stringify(api.capture()));
  assert.deepEqual(events,['pusula-bot-settings-saved','pusula-bot-settings-saved']);
  assert.equal(record.cards.rev.from,'2025-02-03');
  account.owner=null;account.pending=true;editor.saved();
  assert.equal(api.capture(record),undefined);assert.equal(api.restore(record),false);
  account.owner='qa-b';account.pending=false;
  assert.equal(api.restore(record),false);assert.equal(api.sanitize(record),undefined);
  assert.equal(api.capture(record),undefined);
  editor.saved();assert.equal(events.length,2);
  account.owner=null;assert.equal(api.capture(record),undefined);
});
test('missing, hostile or partially upgraded entries never invalidate unrelated user preferences',()=>{
  const {api}=setup();
  const prior=snap({range,obvx:{values:{...base,scope:'all_favs',frame:'2h',strategy:'tzlema'}}});
  const bad=snap({range:{...range,cash:-1},rev:{values:{...base,scope:'https://api.invalid/'}},alfa:{values:{...base,amount:120}}});
  assert.deepEqual(Object.keys(api.sanitize(bad).cards),[]);
  api.register('rev',{bound:()=>true,read:()=>{throw Error('quota');},restore:()=>{}});
  assert.deepEqual(Object.keys(api.capture(prior).cards).sort(),['obvx','range']);
  assert.equal(api.restore({...prior,version:2}),false);
  assert.equal(api.sanitize({...prior,version:2}),undefined);
});
test('display preferences do not import alarm/checkpoint fields or move across identities',()=>{
  const {api,account,events}=setup();
  const profile={...snap({}),layers:{rev:{attached:true,visible:false,alarmPrefs:{enabled:true}},bad:{attached:true,visible:true}}};
  assert.equal(api.restore(profile),true);
  assert.deepEqual(events,['pusula-bot-layer-settings']);
  api.saveLayer('ict',true,true);
  const data=api.capture(profile);
  assert.equal(data.layers.rev.visible,false);
  assert.equal(data.layers.ict.attached,true);
  assert.doesNotMatch(JSON.stringify(data),/alarm|enabled|bad/);
  account.owner='qa-b';
  assert.equal(api.layer('ict'),undefined);
  assert.equal(api.capture(data),undefined);
});

import {rangePreferences,retainRangePreferences} from '../range-bot-panel.mjs';
import {profileKey} from '../range-session.mjs';
test('GERAR selected and older list presets: no duplicate, rejected, removed, superseded or private records',()=>{
  const lists=[{id:'A',pairs:['BTCUSDT.P','ETHUSDT.P','XRPUSDT.P','LTCUSDT.P']},{id:'B',pairs:['BTCUSDT.P']}];
  const state={receipts:{},saved:{},lanes:{private:{position:true}}};
  function put(scope,symbols,period,{allowed=symbols,rejected=[]}={}){
    const from='2025-01-01',to='2025-02-01',pair='all',cash=100,frame='4h',multiplier=3;
    const signature=JSON.stringify([scope,pair,symbols,cash,frame,period,multiplier,from,to]);
    const ids=[];
    for(const symbol of symbols){
      if(rejected.includes(symbol))continue;
      const id=profileKey(scope,symbol);
      state.saved[id]={signature,symbol,scope,best:{eligible:true,net:50,frame,period,multiplier,history:[1]}};
      ids.push(id);
    }
    state.receipts[signature]={ids,symbols:allowed,completedAt:Object.keys(state.receipts).length+1};
    state.form={scopeValue:'fl:'+scope,scope,pair,symbols,cash,frame,period,multiplier,from,to};
  }
  put('A',['ETHUSDT','XRPUSDT','LTCUSDT'],2);
  put('A',['BTCUSDT','ETHUSDT','XRPUSDT','LTCUSDT','OLDUSDT'],3,{allowed:['BTCUSDT','ETHUSDT','XRPUSDT','OLDUSDT'],rejected:['ETHUSDT']});
  put('B',['BTCUSDT'],8);
  const result=rangePreferences(state,lists);
  assert.deepEqual(result.parameters,[{symbol:'BTCUSDT',frame:'4h',period:8,multiplier:3}]);
  assert.equal(result.groups.length,1);
  assert.equal(result.groups[0].scope,'fl:A');
  assert.deepEqual(result.groups[0].parameters.map(p=>[p.symbol,p.period]),[['BTCUSDT',3],['XRPUSDT',3]]);
  const {api}=setup();
  const clean=api.sanitize(snap({range:{...result,groups:[{...result.groups[0],receipts:['private'],lanes:{},history:[1],active:true}]}}));
  assert.doesNotMatch(JSON.stringify(clean),/receipt|history|eligible|private|active|lane|net|position|signature/i);
  const retained=retainRangePreferences(result,[{id:'A',pairs:['XRPUSDT.P']},lists[1]]);
  assert.equal(retained.groups[0].parameters.length,1);
  assert.equal(retained.groups[0].parameters[0].symbol,'XRPUSDT');
  assert.equal(retainRangePreferences(retained,[]),null);
  // After a second device saves B only, never import a different local
  // layout's prior results for A; keep just this profile's remaining hint.
  put('B',['BTCUSDT'],6);
  const next=rangePreferences(state,lists,retained);
  assert.equal(next.parameters[0].period,6);
  assert.deepEqual(next.groups,retained.groups);
});
test('GERAR last removed member clears only the display preset, not another card',()=>{
  const {api,events}=setup();
  const current=snap({range,rev:{values:base}});
  api.restore(current);
  const view=api.register('range',{bound:()=>true,read:()=>null,retain:()=>null,restore:()=>{}});
  view.prune();
  const updated=api.capture(current);
  assert.deepEqual(Object.keys(updated.cards),['rev']);
  assert.deepEqual(events,['pusula-bot-settings-saved']);
});

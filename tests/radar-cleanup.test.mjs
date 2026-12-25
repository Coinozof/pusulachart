import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
// The native CZF implementation depends on the shared production phone/account
// helpers defined earlier in the page. Execute that real source in the VM too.
const nativeHelpers=html.slice(html.indexOf('  function phoneKey(create=false)'),html.indexOf('  const ownedMobileRow='));
assert.ok(nativeHelpers.includes('const nativePhoneAccount')&&nativeHelpers.includes('function clearNativeIntent'));

const mobileCanRunSrc=html.slice(html.indexOf('  const mobileCanRun='),html.indexOf('  const canScanSimAlarm='));
assert.ok(mobileCanRunSrc.includes('nativePhoneOnline'));
const src=html.slice(html.indexOf('  const botFlattening = new Set();'),html.indexOf('  window.pcSyncDesktopBotRows=syncDesktopBotRows;'));
const key='AVWAP-CZF';
function setup({position=false,confirmed=true,persist=true,active=false,price=100}={}) {
  const row={dataset:{radarBot:key},children:new Map(),querySelector(sel){if(!this.children.has(sel))this.children.set(sel,{dataset:{},open:true,attrs:{},setAttribute(k,v){this.attrs[k]=v;}});return this.children.get(sel);}};
  const a={id:'own',bot:key,active,botDraining:position&&!active};
  const other={id:'other',bot:'AVWAP-CZF 2',active:false,hits:[{}]};
  const history={id:'old',source:'ai_sim',status:'closed',botTag:key};
  const open={id:'now',source:'ai_sim',status:'open',botTag:key,sym:'BTCUSDT.P',testExchange:'bnf',side:'LONG'};
  const mobile={id:'mobile',source:'ai_sim_mobile',status:'open',botTag:key};
  const journal=[history,...(position?[open]:[]),mobile];
  const notices=[], dialogs=[];
  const $=sel=>sel==='#scBotRows'?{querySelector:()=>row,querySelectorAll:()=>[row]}:null;
  const context=vm.createContext({radarAlarms:[a,other],isPhoneUI:()=>false,accountWorkspace:{viewer:()=>false,paperOwner:()=>null},navigator:{onLine:true},runtimeStates:{},phaseNames:{},
    document:{hidden:false},mobileAvwap:null,mobileStopPending:false,mobileKey:null,localStorage:{getItem:()=>null,setItem(){},removeItem(){}},
    window:{confirm:msg=>{dialogs.push(msg);return confirmed;}},
    state:{journal},botJournalTag:r=>r.botTag,saveRadarAlarms:()=>persist,renderRadarAlarms:()=>{},renderRadarOpenCounts:()=>{},
    radarInFlight:new Map(),radarRescanPending:new Set(['own','other']),avwapRadarScanStates:new Map(),avwap3xgRankNotice:new Map(),CSS:{escape:s=>s},$,resolveSym:()=>null,avwap3xgBookJson:()=>{},revealBotTrades:()=>{},
    PusulaAvwap3xSim:{label:s=>s,key:s=>s,isUsdtPerpetual:()=>true,readQuotes:async()=>new Map([['BTCUSDT.P',{venue:'usd-m',bid:100,ask:101}]]),price:()=>price},
    closeBotJournalTrade:()=>{notices.push('close');open.status='closed';return true;},
  });
  vm.runInContext(html.slice(html.indexOf('  function radarUsdMBot('),html.indexOf('  function avwapEntryQuality(')),context);
  vm.runInContext(nativeHelpers+'\n'+mobileCanRunSrc+'\n'+src,context);
  const sync=()=>context.syncDesktopBotRows();
  const clear=()=>context.flattenDesktopBot(key);
  const button=()=>row.querySelector('.radar-bot-clear');
  return {context,sync,clear,button,row,a,other,journal,history,mobile,notices,dialogs};
}
test('stopped setup is cleanable after zero open trades; only its setup and pending scan are removed',async()=>{
  const {context,sync,clear,button,other,journal,history,mobile,dialogs}=setup();
  sync(); assert.equal(button().disabled,false);
  await clear();
  assert.equal(button().disabled,true);
  assert.deepEqual(Array.from(context.radarAlarms),[other]);
  assert.deepEqual(journal,[history,mobile]);
  assert.deepEqual(Array.from(context.radarRescanPending),['other']);
  assert.match(dialogs[0],/kurulumu ve parite listesi/);
});
test('decline and storage failure preserve stopped setup',async()=>{
  for(const options of [{confirmed:false},{persist:false}]){
    const {context,clear,a}=setup(options);
    await clear();
    assert.equal(context.radarAlarms[0],a);
  }
});
test('draining setup is removed only after all eligible open trades close with a real quote',async()=>{
  for(const quote of [100,null]){
    const {clear,context,a,journal,notices}=setup({position:true,price:quote});
    await clear();
    assert.equal(context.radarAlarms.includes(a),quote===null);
    assert.equal(journal[1].status,quote===null?'open':'closed');
    assert.equal(notices.length,quote===null?0:1);
    assert.equal(journal.at(-1).status,'open');
  }
});
test('active configuration with no open positions is still disabled and remains installed',async()=>{
  const {sync,clear,button,context,a}=setup({active:true});
  sync(); assert.equal(button().disabled,true);
  await clear();
  assert.equal(context.radarAlarms[0],a);
});

test('Radar drawing uses real in-flight state and turns idle when a setup starts draining',()=>{
  const {context,sync,row,a}=setup({active:true});
  const icon=row.querySelector('[data-czf-radar]');
  sync();
  assert.equal(icon.dataset.scanning,'false');
  assert.equal(icon.attrs['aria-label'],'Tarama bekliyor');
  context.radarInFlight.set(a.id,1);
  sync();
  assert.equal(icon.dataset.scanning,'true');
  assert.equal(icon.attrs['aria-label'],'Tarama sürüyor');
  a.botDraining=true;
  sync();
  assert.equal(icon.dataset.scanning,'false');
  assert.equal(icon.attrs['aria-label'],'Bot durdu');
});

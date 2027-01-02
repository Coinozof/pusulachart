import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const from=html.indexOf('const remoteChartFields=new Set(');
const to=html.indexOf('\nfunction unlockAlarmAudio',from);
const source=html.slice(from,to);
const chart='pusula_terminal_v5',layout='pusula.cloud-layouts.v1';
const map=(state,activeLayoutId='fixture')=>({[chart]:JSON.stringify(state),[layout]:JSON.stringify({layouts:[{id:activeLayoutId,snapshot:{state:{indCfg:{}}}}],activeLayoutId})});
const noop=()=>{};
function fixture(){
 let adapter, refresh=0;
 const state={nativeIndicatorMigrationV1:true,indicatorListCollapsed:false,favLists:[{id:'fl',pairs:['BTCUSDT']}],journal:[{id:'qa',status:'open'}]};
 const sandbox={state,DEF_STATE:{lib:{}},accountWorkspace:{layoutsKey:layout,setLiveAdapter(x){adapter=x;}},
   CHART_STATE_STORAGE:chart,CHART_PRESET_PREFIX:'pusula.chart-preset.v1.',CHART_AUTOSAVE_KEY:'pusula.chart-autosave.v1',
   csSnap:null,pendingDrawingEdit:()=>false,drag:false,draft:false,wlDrag:false,watchColumnDrag:false,replay:{active:false},
   document:{querySelector:()=>null,activeElement:{closest:()=>null}},dockTab:()=>'none',
   window:{pcRefreshNativeBotLists:()=>refresh++},$(){return {classList:{contains:()=>true}}},
   marketView:null,renderFavBar:noop,renderFavPop:noop,renderTfs:noop,renderWatchlist:noop,renderObjTree:noop,renderAlarms:noop,
   journalPanelOpen:()=>false,presetDialog:{open:false},_pqmEl:null,sched:noop,scheduleSplitPreview:noop};
 runInContext(source,createContext(sandbox));
 return {adapter,state,sandbox,refresh:()=>refresh};
}
test('profile migration marker and indicator collapse do not reload a watchlist edit or disturb an open journal',()=>{
 const f=fixture(),before={...f.state,nativeIndicatorMigrationV1:false},after={...before,nativeIndicatorMigrationV1:true,indicatorListCollapsed:true,favLists:[{id:'fl',pairs:['BTCUSDT','FETUSDT']}]};
 const plan=f.adapter.plan(map(after),map(before));
 assert.ok(plan);assert.equal(plan.chart.nativeIndicatorMigrationV1,true);
 f.adapter.apply(plan);
 assert.deepEqual(JSON.parse(JSON.stringify(f.state.favLists)),after.favLists);
 assert.equal(f.state.indicatorListCollapsed,true);
 assert.equal(f.state.nativeIndicatorMigrationV1,true);
 assert.deepEqual(f.state.journal,before.journal);
 assert.equal(f.refresh(),1);
 // An older device cannot cause a second legacy migration.
 f.adapter.apply({chart:{nativeIndicatorMigrationV1:false}});
 assert.equal(f.state.nativeIndicatorMigrationV1,true);
});
test('real layout selection and an open settings dialog still require normal conflict/reload handling',()=>{
 const f=fixture(),before=map(f.state),after=map({...f.state,indicatorListCollapsed:true});
 assert.equal(f.adapter.plan(map(f.state,'different'),before),null);
 f.sandbox.csSnap={set:{}};
 assert.equal(f.adapter.plan(after,before),null);
});

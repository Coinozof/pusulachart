const workspaceFixtureKey='workspace-sync-'+new URL(location.href).searchParams.get('width');
const workspaceFixtureReloaded=sessionStorage.getItem(workspaceFixtureKey)==='reload';
if(!workspaceFixtureReloaded) {
  localStorage.setItem('pusula_terminal_v5',JSON.stringify({
    symKey:'BTCUSDT',tfKey:'4s',sideOpen:false,ind:{czf:false,arsiMtf:false},lib:{act:[]},
    favLists:[{id:'watch-a',name:'Takip',pairs:['BTCUSDT']}]
  }));
  localStorage.removeItem('pusula.workspace-sync.v1');
  for(const key of Object.keys(localStorage)) {
    if(key.startsWith('pusula.chart-preset.v1.')) localStorage.removeItem(key);
  }
  const layout={kind:'layout',name:'Ortak',snapshot:{symKey:'BTCUSDT',tfKey:'4s',drawingsBySymbol:{}},updatedAt:1};
  localStorage.setItem('pusula.chart-preset.v1.'+JSON.stringify(['layout','Ortak']),JSON.stringify(layout));
}
window.seedBenchmarkState=false;

window.seedBenchmarkState=false;
const fixtureKey='workspace-fixture-'+new URL(location.href).searchParams.get('width');
if (!sessionStorage.getItem(fixtureKey)) {
  localStorage.clear();
  const t=Math.floor(Date.now()/144e5)*144e5;
  const legacy=(id,price)=>({id,type:'hline',p1:{t,price},col:'#df9000'});
  localStorage.setItem('pusula_terminal_v5',JSON.stringify({
    symKey:'BTCUSDT',tfKey:'4s',sideOpen:false,favLists:[],flowVenues:['binance'],
    ind:{czf:false,arsiMtf:false},lib:{act:[]},
    draw:{BTCUSDT:[legacy('btc-old',54000)],ETHUSDT:[legacy('eth-old',54200)]},
    chartPresets:[{kind:'layout',name:'Eski düzen',
      snapshot:{symKey:'BTCUSDT',tfKey:'4s',drawings:[legacy('old-preset',54100)]},updatedAt:1}]
  }));
  localStorage.setItem('pusula.chart-autosave.v1',JSON.stringify({
    enabled:true,updatedAt:1,snapshot:{symKey:'BTCUSDT',tfKey:'4s',drawings:[legacy('old-autosave',54300)]}
  }));
  sessionStorage.setItem(fixtureKey,'initial');
}

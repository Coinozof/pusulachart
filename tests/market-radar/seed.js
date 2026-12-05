const radarFixtureKey='radar-reload-'+new URL(location.href).searchParams.get('width');
const radarReloaded=sessionStorage.getItem(radarFixtureKey)==='yes';
const radarFixtureTime=Date.UTC(2026,11,4,18);
Date.now=()=>radarFixtureTime;
window.radarMarketRequests=[];
window.mockMarketKlines=async url=>{
  const symbol=url.searchParams.get('symbol'), interval=url.searchParams.get('interval');
  radarMarketRequests.push({symbol,interval});
  if(symbol==='SOLUSDT') return Response.json([]);
  const step=interval==='1d'?864e5:144e5;
  const end=Math.floor(Date.now()/step)*step;
  const volume={BTCUSDT:12,ETHUSDT:20,BNBUSDT:2,XRPUSDT:18,ADAUSDT:null}[symbol];
  const rows=Array.from({length:symbol==='BNBUSDT' ? 2 : 8},(_,i)=>{
    const t=end-(symbol==='BNBUSDT'?1:7)*step+i*step;
    return [t,100,105,95,100+i,t===end && Number.isFinite(volume)?99:volume,t+step-1,0,0,1];
  });
  return Response.json(rows);
};
if(!radarReloaded) localStorage.setItem('pusula_terminal_v5',JSON.stringify({
  symKey:'BTCUSDT',tfKey:'4s',sideOpen:false,theme:innerWidth===320?'light':'dark',
  favLists:[
    {id:'radar-source',name:'Taranacaklar',pairs:['BTCUSDT','BNBUSDT','ETHUSDT','XRPUSDT','SOLUSDT','ADAUSDT']},
    {id:'radar-destination',name:'Takip',pairs:['LINKUSDT','ETHUSDT']}
  ],
  ind:{czf:false,arsiMtf:false},lib:{act:[]}
}));
window.seedBenchmarkState=false;

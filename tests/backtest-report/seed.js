window.seedBenchmarkState=false;
const archiveFixtureKey='backtest-report-'+new URL(location.href).searchParams.get('width');
const archiveFixtureReloaded=sessionStorage.getItem(archiveFixtureKey)==='reload';
const archiveStart=Date.UTC(2026,9,5), archiveStep=4*3600e3;
const archiveStrategy=`//@version=6
strategy("Rapor Sürümü", commission_type=strategy.commission.percent, commission_value=0.1)
flow = request.security("BINANCE:ETHUSDT", "240", close)
if bar_index == 0 and flow > 50
    strategy.entry("Long", strategy.long, qty=2)
    strategy.exit("Protect", "Long", stop=90, limit=110, comment="Arşiv işlemi")`;
Date.now=()=>archiveStart+3.5*archiveStep;
const marketValues=[[100,103,99,101],[105,113,85,99],[101,104,100,102],[102,103,101,102]];
window.archiveMarketRequests=[];
window.mockMarketKlines=async url=>{
  const symbol=url.searchParams.get('symbol'), interval=url.searchParams.get('interval');
  const from=+(url.searchParams.get('startTime')||0), until=+(url.searchParams.get('endTime')||Infinity);
  archiveMarketRequests.push({symbol,interval,from,until});
  if(interval!=='4h') return Response.json([]);
  const rows=marketValues.map(([o,h,l,c],i)=>{
    const t=archiveStart+i*archiveStep;
    if(symbol==='ETHUSDT') o=h=l=c=archiveFixtureReloaded?15:65;
    return [t,o,h,l,c,8,t+archiveStep-1,0,0,4];
  });
  return Response.json(rows.filter(row=>row[0]>=from&&row[0]<=until));
};
if (!archiveFixtureReloaded) localStorage.setItem('pusula_terminal_v5',JSON.stringify({
  symKey:'BTCUSDT',tfKey:'4s',sideOpen:false,favLists:[],ind:{czf:false,arsiMtf:false},
  lib:{user:[{id:'u_report_fixture',name:'Rapor Sürümü',group:'strateji',code:archiveStrategy}],
    act:[{id:'u_report_fixture',uid:'report-active',inputs:{}}]}
}));

window.seedBenchmarkState=false;
const splitTestKey='split-navigation-fixture-'+new URL(location.href).searchParams.get('width');
if (!sessionStorage.getItem(splitTestKey)) {
  localStorage.clear();
  localStorage.setItem('pusula_terminal_v5',JSON.stringify({
    symKey:'BTCUSDT',tfKey:'4s',sideOpen:false,favLists:[],flowVenues:['binance'],
    ind:{czf:false,arsiMtf:false},lib:{act:[]},splitLayout:'4',
    splitPanes:[{symbol:'BTCUSDT',tf:'4s'},{symbol:'ETHUSDT',tf:'1s'}, {symbol:'SOLUSDT',tf:'30d'}, {symbol:'BNBUSDT',tf:'1G'}]
  }));
  sessionStorage.setItem(splitTestKey,'initial');
}
window.splitMockRequests=[];
window.mockMarketKlines=async url=>{
  const symbol=url.searchParams.get('symbol'), frame=url.searchParams.get('interval');
  window.splitMockRequests.push([symbol,frame,url.searchParams.get("endTime")]);
  const step={'30m':18e5,'1h':36e5,'4h':144e5,'1d':864e5,'5m':3e5}[frame] || 144e5;
  const base={BTCUSDT:54000,ETHUSDT:3000,SOLUSDT:190,BNBUSDT:500}[symbol] || 100;
  const limit=Number(url.searchParams.get('limit') || 500);
  const reference=Math.floor(Date.now()/step)*step;
  const end=Math.min(reference,Number(url.searchParams.get('endTime') || reference));
  const count=Math.min(limit,1000);
  const rows=Array.from({length:count},(_,index)=>{
    const t=Math.floor(end/step)*step-(count-index-1)*step;
    const open=base*(1+Math.sin(t/step/23)/40), close=open*(1+Math.sin(t/step/5)/200);
    return [t,open,Math.max(open,close)*1.003,Math.min(open,close)*.997,close,4,t+step-1,0,0,2];
  });
  // Force a late secondary response after the newer timeframe is selected.
  await new Promise(resolve=>setTimeout(resolve,symbol==='ETHUSDT' && frame==='1d' ? 240 : 15));
  return Response.json(rows);
};

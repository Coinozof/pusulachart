window.seedBenchmarkState=false;
const switchClock=Date.UTC(2026,11,5,9);
Date.now=()=>switchClock;
const switchStep=144e5;
const switchRequests=[];
const switchHistory=symbol=>Array.from({length:1000},(_,i)=>{
  const price=({BTCUSDT:54000,ETHUSDT:3200,SOLUSDT:140,BNBUSDT:700})[symbol] ?? 100;
  const start=Math.floor(switchClock/switchStep)*switchStep-(999-i)*switchStep;
  const open=price*(1+i/10000), close=open*(1+Math.sin(i)*.001);
  return [start,open,Math.max(open,close)*1.001,Math.min(open,close)*.999,close,12,start+switchStep-1,0,0,6];
});
window.mockMarketKlines=async url=>{
  const symbol=url.searchParams.get('symbol');
  switchRequests.push({symbol,host:url.host,at:performance.now()});
  if(symbol==='ETHUSDT' && url.host==='data-api.binance.vision') return new Response('',{status:403});
  await new Promise(resolve=>setTimeout(resolve,symbol==='BTCUSDT' ? 160 : 65));
  return Response.json(switchHistory(symbol).slice(-Number(url.searchParams.get('limit')||1000)));
};
localStorage.setItem('pusula_terminal_v5',JSON.stringify({symKey:'BTCUSDT',tfKey:'4s',sideOpen:false,favLists:[],ind:{czf:false,arsiMtf:false},lib:{act:[]}}));
const cachedRows=switchHistory('BTCUSDT').map((row,i)=>[...row.slice(0,6),row[6]+1,i<999,-2]);
sessionStorage.setItem('pusula.last-chart.v1',JSON.stringify({key:'bn|BTCUSDT|4s',at:switchClock,rows:cachedRows,feed:'bn',receivedAt:switchClock}));

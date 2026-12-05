window.seedBenchmarkState=false;
const brokerStart=Date.UTC(2026,9,5), brokerStep=4*3600e3;
Date.now=()=>brokerStart+3.5*brokerStep;
const brokerRow=(time,step,o,h,l,c)=>[time,o,h,l,c,10,time+step-1,0,0,5];
const brokerPrices=[
  brokerRow(brokerStart,brokerStep,100,102,99,101),
  brokerRow(brokerStart+brokerStep,brokerStep,105,112,85,99),
  brokerRow(brokerStart+2*brokerStep,brokerStep,101,104,100,102),
  brokerRow(brokerStart+3*brokerStep,brokerStep,108,999,1,777)
];
const childStep=brokerStep/8;
const childPrices=[
  [105,106,85,94],
  [94,112,94,99],
  ...Array.from({length:6},()=>[99,100,98,99])
].map(([o,h,l,c],i)=>brokerRow(brokerStart+brokerStep+i*childStep,childStep,o,h,l,c));
window.brokerRequests=[];
window.mockMarketKlines=async url=>{
  const interval=url.searchParams.get('interval'), start=+(url.searchParams.get('startTime')||0);
  const end=+(url.searchParams.get('endTime')||Infinity);
  brokerRequests.push({interval,start,end});
  const source=interval==='4h'?brokerPrices:interval==='30m'?childPrices:[];
  return Response.json(source.filter(row=>row[0]>=start && row[0]<=end));
};
localStorage.setItem('pusula_terminal_v5',JSON.stringify({
  symKey:'BTCUSDT',tfKey:'4s',sideOpen:false,favLists:[],
  ind:{czf:false,arsiMtf:false},
  lib:{user:[{id:'u_backtest_fixture',name:'Backtest Emir Testi',group:'strateji',
    code:`//@version=6
strategy("Backtest Emir Testi")
if bar_index == 0
    strategy.entry("Long", strategy.long)
    strategy.exit("Bracket", "Long", stop=90, limit=110)`}],
    act:[{id:'u_backtest_fixture',uid:'backtest-fixture',inputs:{}}]}
}));

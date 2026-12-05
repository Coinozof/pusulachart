window.seedBenchmarkState=false;
const pineFixtureKey='pine-live-'+new URL(location.href).searchParams.get('width');
const pineFixtureReloaded=sessionStorage.getItem(pineFixtureKey)==='reload';
const pineStep=4*3600e3;
const pineStart=Date.UTC(2026,11,5,8);
let pineClock=pineStart+(pineFixtureReloaded?pineStep+1000:3600e3);
Date.now=()=>pineClock;
const pineCandles=Array.from({length:24},(_,i)=>{
  const t=pineStart+(i-23)*pineStep, price=i===23 && pineFixtureReloaded?121:100;
  return [t,100,Math.max(102,price),98,price,5,t+pineStep-1,0,0,2.5];
});
if(pineFixtureReloaded){
  const t=pineStart+pineStep;
  pineCandles.push([t,100,102,98,100,5,t+pineStep-1,0,0,2.5]);
}
window.mockMarketKlines=async url=>{
  if (url.searchParams.get('symbol')!=='BTCUSDT' || url.searchParams.get('interval')!=='4h') return Response.json([]);
  return Response.json(pineCandles.slice(-Number(url.searchParams.get('limit')||500)));
};
if(!pineFixtureReloaded){
  const id='u_pine_live_fixture', uid='pine-live-fixture';
  const code=`//@version=6
indicator("Pine Live Fixture")
plot(ta.atr(1), "ATR")
plotshape(barstate.isconfirmed and close > 115, "Confirmed signal")
if close > 115
    alert("Closed at {{close}}", alert.freq_once_per_bar_close)
alertcondition(barstate.islast and barstate.isrealtime and barstate.isconfirmed and close > 115, "Closed condition", "Latest confirmed candle")`;
  const rule=(id,src,trigger,indicatorMonitor)=>({
    id,sym:'BTCUSDT',tf:'4s',src,trigger,indicatorMonitor,op:'crossing',name:id,
    openEnded:true,status:'active',createdAt:pineStart,lastTriggeredAt:0,fireCount:0,
    notify:{sound:false,pop:false,desktop:false,routes:[]}
  });
  const alarms=[
    rule('fixture-alert-call','pine_al:'+uid,'bar',false),
    rule('fixture-condition','pine_ac:'+uid+':20','bar_close',true)
  ];
  localStorage.setItem('pusula_terminal_v5',JSON.stringify({
    symKey:'BTCUSDT',tfKey:'4s',sideOpen:false,favLists:[],flowVenues:['binance'],
    ind:{czf:false,arsiMtf:false},alarms,alarmHistory:[],
    lib:{user:[{id,name:'Pine Live Fixture',group:'benim',code}],act:[{id,uid,inputs:{}}]}
  }));
}

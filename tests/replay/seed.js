window.seedBenchmarkState=false;
const replayFixtureTag='replay-fixture-'+new URL(location.href).searchParams.get('width');
const replayFixtureRestored=sessionStorage.getItem(replayFixtureTag)==='restored';
const fixtureStep=4*3600e3, replayFixtureStart=Date.UTC(2026,9,4);
const replayTargetIndex=13;
Date.now=()=>replayFixtureStart+79.5*fixtureStep;
const fixturePrices=Array.from({length:80},(_,i)=>{
  const t=replayFixtureStart+i*fixtureStep, price=i===79?9000:100+i;
  return [t,price,price+2,price-2,price,5,t+fixtureStep-1,0,0,2.5];
});
const fixtureDaily=Array.from({length:14},(_,i)=>{
  const t=replayFixtureStart+i*864e5, price=1000+i;
  return [t,price,price+2,price-2,price,5,t+864e5-1,0,0,2.5];
});
window.replayFixtureCalls=[];
window.mockMarketKlines=async url=>{
  const symbol=url.searchParams.get('symbol'), frame=url.searchParams.get('interval');
  const before=+(url.searchParams.get('endTime')||Infinity);
  replayFixtureCalls.push({symbol,frame,before});
  const source=frame==='4h'?fixturePrices:frame==='1d'?fixtureDaily:[];
  return Response.json(source.filter(row=>row[0]<=before).slice(-24));
};
if(!replayFixtureRestored){
  const id='u_replay_fixture', uid='replay-fixture';
  const code=`//@version=6
indicator("Replay Fixture")
plot(request.security(syminfo.tickerid, "D", close, lookahead=barmerge.lookahead_on), "Daily")
plot(timenow, "Clock")
plot(close, "Price")`;
  localStorage.removeItem('pusulachart-replay-v1');
  localStorage.setItem('pusula_terminal_v5',JSON.stringify({
    symKey:'BTCUSDT',tfKey:'4s',sideOpen:false,favLists:[],flowVenues:['binance'],
    set:{tz:'Europe/Istanbul'},ind:{czf:false,arsiMtf:false},
    lib:{user:[{id,name:'Replay Fixture',group:'benim',code}],act:[{id,uid,inputs:{}}]}
  }));
}

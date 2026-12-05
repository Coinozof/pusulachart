const paperFixtureKey='paper-fixture-'+new URL(location.href).searchParams.get('width');
const paperFixtureReloaded=sessionStorage.getItem(paperFixtureKey)==='reload';
const paperTestStart=Date.UTC(2026,11,4,12);
const paperTestStep=300_000;
let paperTestNow=paperTestStart+60_000;
Date.now=()=>paperTestNow;
window.seedBenchmarkState=false;
window.mockMarketKlines=async url=>{
  const tf=url.searchParams.get('interval'), step=tf==='5m'?paperTestStep:86_400_000;
  const last=Math.floor(paperTestNow/step)*step;
  const rows=Array.from({length:40},(_,n)=>{
    const t=last-(39-n)*step;
    return [t,100,115,85,100,12,t+step-1,0,0,5];
  });
  return Response.json(rows);
};
if(!paperFixtureReloaded) localStorage.setItem('pusula_terminal_v5',JSON.stringify({
  symKey:'BTCUSDT',tfKey:'5d',sideOpen:false,favLists:[],theme:innerWidth===320?'light':'dark',
  set:{stat:{buySell:true}},ind:{czf:false,arsiMtf:false},lib:{act:[]},journal:[]
}));

window.seedBenchmarkState=false;
const customPineClock=Date.UTC(2026,11,5,9);
Date.now=()=>customPineClock;
const customPineScripts=[{
  id:'fixture-heavy',name:'Özel ortalama',code:`//@version=5
indicator("Özel ortalama", overlay=true)
period = input.int(80, "Örnek sayısı")
float total = 0.0
for j = 1 to period
    total += math.sqrt(close + j)
plot(total / period, "Ortalama")`
},{
  id:'fixture-daily',name:'Günlük fiyat',compatV6:true,code:`//@version=6
indicator("2 Zaman Dilimi")
plot(close, "Grafik")
plot(request.security(syminfo.tickerid, "D", close), "Günlük")`
},{
  id:'fixture-strategy',name:'Özel strateji',code:`//@version=5
strategy("Özel strateji", overlay=true)
if ta.crossover(close, ta.sma(close, 10))
    strategy.entry("AL", strategy.long)
if ta.crossunder(close, ta.sma(close, 10))
    strategy.close("AL")
plot(ta.sma(close, 10), "Ortalama")`
}];
localStorage.setItem('pusula_terminal_v5',JSON.stringify({
  symKey:'BTCUSDT',tfKey:'4s',sideOpen:false,favLists:[],ind:{czf:false,arsiMtf:false},
  lib:{user:customPineScripts,act:customPineScripts.map(({id})=>({id,uid:id,inputs:{}}))}
}));

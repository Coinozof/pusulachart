window.seedBenchmarkState=false;
const startupPine='//@version=5\nindicator("Açılış testi", overlay=true)\nplot(close, "Fiyat")\nalertcondition(close > 0, title="AL", message="Al")';
localStorage.setItem('pusula_terminal_v5',JSON.stringify({
  symKey:'BTCUSDT',tfKey:'4s',sideOpen:false,favLists:[],ind:{czf:false,arsiMtf:false},
  lib:{
    act:[{uid:'startup-0',id:'startup-passive',inputs:{}},{uid:'startup-1',id:'startup-study',inputs:{}}],
    user:[
      {id:'startup-passive',name:'Fiyat çizgisi',code:'//@version=5\nindicator("Fiyat çizgisi", overlay=true)\nplot(close)'},
      {id:'startup-study',name:'Açılış testi',code:startupPine}
    ]
  }
}));

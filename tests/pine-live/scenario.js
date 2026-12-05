(async()=>{
  const check=(ok,message)=>{if(!ok)throw Error(message);};
  const frames=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const evaluate=()=>pineRunInst(state.lib.act.find(x=>x.uid==='pine-live-fixture'));
  const deliveries=()=>state.alarmHistory.filter(row=>row.title?.startsWith('fixture-'));
  const eventCode=()=>evaluate().alertConds.find(row=>row.title==='Closed condition').id;
  const publish=(time,close,high,confirmed)=>{
    const stream=perfSockets.findLast(ws=>ws.url.includes('btcusdt@kline_4h'));
    check(stream,'Chart did not subscribe to market candles');
    stream.onmessage({data:JSON.stringify({stream:'btcusdt@kline_4h',data:{k:{
      s:'BTCUSDT',i:'4h',t:time,T:time+pineStep-1,x:confirmed,o:100,h:high,l:98,c:close,v:5,V:2.5
    }}})});
  };
  try {
    await initialChartReady;
    await frames();
    const condition=state.alarms.find(row=>row.id==='fixture-condition');
    check(condition,'Seeded Pine condition was missing');
    if(pineFixtureReloaded){
      check(bars.at(-2).t===pineStart&&bars.at(-2).c===121,'Final candle was missing after reload');
      check(evaluate().shapes.some(shape=>bars[shape.i].t===pineStart),'Closed signal changed on reload');
      check(deliveries().length===2,'Delivery records were lost or repeated on reload');
      check(new Set(deliveries().map(row=>row.eventId)).size===2,'Saved records are missing unique event keys');
      await pollIndicatorAlarms();
      checkChartIndicatorAlarms();
      check(deliveries().length===2&&state.alarms.every(row=>row.fireCount===1),'Reload replayed an already delivered alarm');
      document.documentElement.dataset.perfResult='PASS Pine live updates, close frequencies, duplicate packets, and full page reload';
      return;
    }
    condition.src='pine_ac:pine-live-fixture:'+eventCode();
    check(bars.at(-1).confirmed===false,'REST open candle missing explicit unconfirmed state');
    pineClock+=5000;
    publish(pineStart,130,134,false);
    check(evaluate().plots[0].v.at(-1)===36,'ATR ignored a live candle update');
    check(deliveries().length===0,'A closing alert fired during an open candle');
    publish(pineStart,101,103,false);
    check(evaluate().plots[0].v.at(-1)===5,'ATR kept values from the superseded update');
    check(evaluate().shapes.length===0,'An intrabar signal stayed on the chart');
    pineClock=pineStart+pineStep+50;
    checkChartIndicatorAlarms();
    check(deliveries().length===0,'Passing the scheduled time confirmed a stale candle');
    publish(pineStart,121,123,true);
    check(evaluate().shapes.some(shape=>bars[shape.i].t===pineStart),'The closing signal was not drawn');
    check(deliveries().length===2,'Expected both legacy alert() and saved alertcondition() at the closing packet');
    check(deliveries().every(row=>row.t===pineStart+pineStep&&row.price===121),'Delivery used an open time or a different price');
    publish(pineStart,121,123,true);
    publish(pineStart+pineStep,100,102,false);
    checkChartIndicatorAlarms();
    check(deliveries().length===2,'A repeated closing packet or next candle duplicated a delivery');
    check(state.alarms.every(row=>row.lastBarFired===pineStart),'The closing watermark was not saved');
    sessionStorage.setItem(pineFixtureKey,'reload');
    location.reload();
  } catch(error) {
    document.documentElement.dataset.perfResult='FAIL '+error.stack;
  }
})();

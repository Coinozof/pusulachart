(async()=>{
  const check=(ok,message)=>{if(!ok)throw Error(message);};
  const wait=async(test,message)=>{
    for(let i=0;i<200;i++){
      if(test())return;
      await new Promise(resolve=>setTimeout(resolve,40));
    }
    throw Error(message);
  };
  try {
    await initialChartReady;
    const fetchChart=window.fetch, requests=[];
    let stored=[], group=null, lockTest=false;
    const fixtureTime=Date.now();
    const event={id:'al_fixture',eventId:'fixture:close',t:fixtureTime,sym:'BTCUSDT',tf:'4s',price:65000,
      shared:true,mode:'candle',title:'Kapanış kaydı',body:'BTCUSDT mum kapanışı'};
    const config={sharedAlarms:true,serverIndicatorAlarms:true,serverPriceCloseAlarms:true,lockScreenTest:true};
    const snapshot=()=>({group,devices:1,alarms:stored,events:[{...event,deliveries:[
      {channel:'push',status:lockTest?'accepted':'retry',count:1,attempts:lockTest?2:1}
    ]}],cronOnline:true,candleOnline:true,feedOnline:true});
    pushOrigin='https://alarm.test';
    pushToken='a'.repeat(64);
    pushConfig=config;
    pushChannels={push:true,phone:true};
    window.fetch=async(input,init)=>{
      if(!String(input).startsWith(pushOrigin+'/')) return fetchChart(input,init);
      const action=new URL(input).pathname.split('/').at(-1);
      const body=JSON.parse(init?.body||'{}');
      requests.push({action,body});
      if (action==='shared-start') group='fixture-group';
      if (action==='shared-save') stored=body.changes.map(change=>({...change.rule,rev:1}));
      if (action==='test') {lockTest=body.lockScreen===true;return Response.json({scheduledAt:fixtureTime+45000});}
      return Response.json(snapshot());
    };
    showChannels();
    openTvAlarmModal({src:'price'});
    check(!$('#tvaServerRsi').hidden,'Server candle price setting was hidden');
    check($('#tvaServerLength').hidden,'Price editor showed RSI length');
    $('#tvaServerEnabled').click();
    $('#tvaServerWatch').value='closes-list';
    $('#tvaServerWatch').dispatchEvent(new Event('change'));
    check($('#tvaServerWatchInfo').textContent.includes('2 Binance Spot'),'Watchlist count did not exclude repeated or unsupported symbols');
    $('#tvaVal1').value='63000';
    $('#tvaSaveBtn').click();
    await wait(()=>requests.some(request=>request.action==='shared-save')&&state.alarms.length===2,'Watchlist alarms were not saved');
    check(requests.some(request=>request.action==='shared-start'),'A single device could not initialize server alarms');
    check(stored.every(item=>item.study.id==='price-close'&&item.level===63000),'Rule did not use the confirmed price study');
    check(stored.map(item=>item.symbol).sort().join(',')==='BTCUSDT,ETHUSDT','Wrong watchlist members were saved');
    check(state.alarms.every(item=>item.src==='price'&&item.srcLabel==='Fiyat kapanışı'),'Server price alarms appeared as RSI');
    openAlarmCenter('history');
    await wait(()=>$('#alarmCenterHistory').textContent.includes('Yeniden denenecek'),'Delivery retry status was not displayed');

    selectAlarmCenterTab('settings');
    check(!$('#pushLockTest').hidden,'Lock-screen test was unavailable on a registered device');
    $('#pushLockTest').click();
    await wait(()=>lockTest&&$('#pushStatus').textContent.includes('kilitle'),'Delayed lock-screen request did not reach the server');
    selectAlarmCenterTab('history');
    await wait(()=>$('#alarmCenterHistory').textContent.includes('Sağlayıcı kabul etti'),'Delivery update did not replace the old status');
    check(state.alarmHistory.filter(row=>row.eventId===event.eventId).length===1 &&
      Array.from(document.querySelectorAll('#alarmCenterHistory .tva-log-row'))
        .filter(row=>row.textContent.includes('Kapanış kaydı')).length===1,
      'An updated delivery produced a second history entry');
    document.documentElement.dataset.perfResult='PASS Watchlist close settings, single-device enrollment, delivery history, and delayed test request';
  } catch(error) {
    document.documentElement.dataset.perfResult='FAIL '+error.stack;
  }
})();

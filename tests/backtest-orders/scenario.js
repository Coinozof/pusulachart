(async()=>{
  const check=(ok,message)=>{if(!ok)throw Error(message);};
  const near=(a,b)=>Math.abs(a-b)<1e-7;
  const wait=async(test,message)=>{
    for(let i=0;i<150;i++){
      if(test())return;
      await new Promise(resolve=>setTimeout(resolve,50));
    }
    throw Error(message+' · '+$('#bt-status').textContent);
  };
  try {
    await initialChartReady;
    if (innerWidth<768) {
      $('#mobilePineBtn').click();
      $('#mobilePineMenu [data-mobile-pine="strat"]').click();
    } else {
      $('#mobileChartToolsBtn').click();
      $('[data-workspace-tool=strat]').click();
    }
    check(btPanelOpen(),'Could not open the backtest panel');
    $('#bt-from').value='2026-10-05';
    $('#bt-until').value='2026-10-05';
    $('#bt-form .bt-costs').open=true;
    const modelRect=$('#bt-execution').getBoundingClientRect();
    check(modelRect.width>0 && modelRect.right<=innerWidth+1,'Execution selector overflows the panel');
    $('#bt-run').click();
    await wait(()=>!$('#bt-result').hidden,'OHLC test did not complete');
    check(near(backtest.curve.at(-1).value,10005),'Default OHLC path chose the wrong result');
    $('[data-bt-tab="trades"]').click();
    check($('#bt-trades').textContent.includes('Hedef'),'Trade report did not identify the target fill');

    $('#bt-execution').value='intrabar';
    $('#bt-fee').value='1';
    $('#bt-funding').value='0.20';
    $('#bt-run').click();
    await wait(()=>!$('#bt-result').hidden&&$('#bt-status').textContent.includes('OHLC 2 mum'),'Intrabar test did not complete with expected coverage');
    check($('#bt-status').textContent.includes('(30 Dakika) 1 mum'),'Intrabar source and fallback count were not shown');
    check(brokerRequests.some(request=>request.interval==='30m' && request.end===brokerStart+3*brokerStep-1),
      'The lower-timeframe request included an open or future parent candle');
    check(near(backtest.curve.at(-1).value,9982.84),'Stop, commission and funding did not reach the report');
    check($('#bt-trades').textContent.includes('Stop'),'Trade report did not identify the stop fill');
    $('[data-bt-tab="stats"]').click();
    check($('#bt-stats').textContent.includes('Limit teyidi') && $('#bt-stats').textContent.includes('Alt mum sırası'),
      'Execution assumptions were missing from the report');
    document.documentElement.dataset.perfResult='PASS Backtest OHLC, reconciled lower candles, costs, and trade report';
  } catch(error) {
    document.documentElement.dataset.perfResult='FAIL '+error.stack;
  }
})();

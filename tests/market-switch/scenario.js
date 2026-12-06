(async()=>{
  const check=(condition,message)=>{if(!condition) throw Error(message);};
  const next=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const drawOnce=draw, waitForPaint=waitForFirstPricePaint;
  const frames=[];
  let waits=0;
  waitForFirstPricePaint=function(seq){ waits++; return waitForPaint(seq); };
  draw=function(){
    const previous=lastPaintedChart;
    drawOnce();
    if(bars.length && lastPaintedChart!==previous) frames.push({market:lastPaintedChart?.market,cached:isLoading,price:bars.at(-1).c,at:performance.now()});
  };
  try {
    await initialChartReady;
    check(frames.some(frame=>frame.market==='bn|BTCUSDT'&&frame.cached),'The saved BTC candles did not paint before the live response');
    check(waits===0,'The live response waited for a price that was already painted');
    check(!$('#banner'),'A market loading banner is still in the chart');

    const changes=new MutationObserver(()=>{});
    changes.observe(splitViewport,{childList:true});
    const save=saveState;
    let savedAfterRequest=false;
    saveState=function(){
      savedAfterRequest ||= switchRequests.some(entry=>entry.symbol==='ETHUSDT');
      return save();
    };
    const start=performance.now();
    let eth;
    try { eth=pickSym(resolveSym('ETHUSDT')); }
    finally { saveState=save; }
    check(savedAfterRequest,'Symbol selection saved settings before starting the market request');
    check(!changes.takeRecords().some(record=>[...record.removedNodes].includes(cw)),
      'The single chart was detached during the symbol switch');
    changes.disconnect();
    await eth;
    const ethFrame=frames.find(frame=>frame.market==='bn|ETHUSDT');
    check(ethFrame && ethFrame.price===switchHistory('ETHUSDT').at(-1)[4],'The cold chart did not paint the selected market');
    const ethRequests=switchRequests.filter(entry=>entry.symbol==='ETHUSDT');
    check(ethRequests[0]?.host==='data-api.binance.vision'&&ethRequests.length===2,'A rejected Binance host did not fall back to the next source');
    check($('#liveStatusBtn').getAttribute('aria-label').includes('Canlı veriyi yenile'),'Market state is inaccessible');
    const fallbackAt=ethRequests[1].at-ethRequests[0].at;

    const provider=window.mockMarketKlines;
    let releaseSlow;
    window.mockMarketKlines=url=>{
      if(url.searchParams.get('symbol')!=='SOLUSDT') return provider(url);
      return new Promise(resolve=>{releaseSlow=()=>resolve(Response.json(switchHistory('SOLUSDT')));});
    };
    const slow=pickSym(resolveSym('SOLUSDT'));
    const newest=pickSym(resolveSym('BNBUSDT'));
    await newest;
    releaseSlow();
    await slow;
    await next();
    check(curSym.s==='BNBUSDT' && lastPaintedChart?.market==='bn|BNBUSDT' && !isLoading,
      'A superseded response replaced the latest symbol');

    window.mockMarketKlines=async()=>new Response('',{status:503});
    await pickSym(resolveSym('DOGEUSDT'));
    check(!bars.length&&!$('#banner')&&$('#liveStatusBtn').title.includes('Piyasa verisi alınamadı'),
      'A real missing feed was not exposed at the connection status');
    window.mockMarketKlines=provider;
    const beforeReturn=waits, frameIndex=frames.length;
    await pickSym(resolveSym('BTCUSDT'));
    check(frames.slice(frameIndex).some(frame=>frame.market==='bn|BTCUSDT'&&frame.cached) && waits===beforeReturn,
      'Returning to a cached market used an unnecessary first-paint wait');
    await next();
    check(!chartSeries.has('closes'),'The chart prepared closing prices for unused indicators');
    state.ind.rsi=true;
    sched();
    const rsiReady=()=>chartSeries.has('closes')&&subScales.some(pane=>pane.id==='rsi');
    for (let frame=0;frame<30&&!rsiReady();frame++) await next();
    check(rsiReady(),'The enabled indicator did not get its closing prices');
    document.documentElement.dataset.perfResult='PASS '+JSON.stringify({fallbackAt:+fallbackAt.toFixed(1),
      switchPaint:+(ethFrame.at-start).toFixed(1),cachedStartup:true,cachedReturn:true,latestSymbolWins:true});
  } catch(error) { document.documentElement.dataset.perfResult='FAIL '+error.stack; }
})();

(async()=>{
  const check=(condition,message)=>{if(!condition) throw Error(message);};
  const wait=async(test,message)=>{
    for(let i=0;i<150;i++) {
      if(test()) return;
      await new Promise(resolve=>setTimeout(resolve,40));
    }
    throw Error(message);
  };
  const draws=[];
  let pineCalls=0, openingSlice=false;
  const originalRun=PusulaPine.run, originalDraw=draw;
  PusulaPine.run=function(code) {
    if(code===startupPine) pineCalls++;
    return originalRun.apply(this,arguments);
  };
  draw=function() {
    const previous=lastPaintedChart;
    const result=originalDraw.apply(this,arguments);
    if (stagedChart) {
      openingSlice=true;
      if(lastPaintedChart!==previous) throw Error('A partial opening frame was marked as painted');
    }
    if(bars.length && lastPaintedChart!==previous) draws.push({frame:lastPaintedChart?.timeframe,pineCalls});
    return result;
  };
  try {
    await initialChartReady;
    await wait(()=>draws.length>0,'Initial candles did not paint');
    check(draws[0].frame==='4s'&&draws[0].pineCalls===0,'A saved custom Pine script ran before the first price paint');
    check(openingSlice,'The opening did not exercise the progressive renderer');
    if (window.Worker) {
      await wait(()=>pineChartResults.get('startup-1')?.out?.plots.length,'The custom study did not arrive from the worker');
      check(pineCalls===0,'The custom chart study ran on the main thread');
    } else await wait(()=>pineCalls>0,'The custom study did not resume after the first price paint');
    const measured=pineCalls;
    renderWatchlist();
    check(pineCalls===measured,'The watchlist badge executed Pine');
    check($('#wlBtnEng .wl-bd').textContent==='1/1','The real alarm declaration disappeared from the engine badge');
    const signal=await evalIndsOnBars(bars,curSym,()=>true);
    check(signal?.side==='AL','A passive study blocked a later actionable alarm');
    if (window.Worker) check(pineCalls===measured,'The watchlist evaluated the custom alert study on the main thread');

    chartTimeAxis=undefined;
    draw();
    const firstAxis=chartTimeAxis;
    const lastBar=bars.at(-1), width=view.bw, zone=state.set.tz;
    bars[bars.length-1]={...lastBar,c:lastBar.c+.01,h:Math.max(lastBar.h,lastBar.c+.01)};
    draw();
    check(chartTimeAxis===firstAxis,'A price-only candle update rebuilt the time axis');
    bars[bars.length-1]=lastBar;
    view.bw=width*1.5;
    draw();
    check(chartTimeAxis!==firstAxis&&chartTimeAxis.ticks.length>0,'Zoom left stale time ticks');
    const zoomed=chartTimeAxis;
    state.set.tz=zone==='UTC'?'America/New_York':'UTC';
    rebuildFmt();
    draw();
    check(chartTimeAxis!==zoomed&&chartTimeAxis.format===fAxisCalendar,'Timezone change left stale time labels');
    view.bw=width;
    state.set.tz=zone;
    rebuildFmt();

    const linkClick=HTMLAnchorElement.prototype.click;
    let download;
    try {
      HTMLAnchorElement.prototype.click=function(){ download={href:this.href,name:this.download}; };
      $('#dlIndexBtn').click();
    } finally { HTMLAnchorElement.prototype.click=linkClick; }
    check(offlineProjectHtml===null&&download?.href===location.href&&download.name==='index.html',
      'The hosted HTML download did not use the original document URL');

    const request=window.fetch;
    let release, fetched=false, savedAfterFetch=false;
    const originalSave=saveState;
    window.fetch=async(input,options)=>{
      const url=new URL(input);
      if(url.pathname.endsWith('/klines')&&url.searchParams.get('interval')==='30m') {
        fetched=true;
        await new Promise(resolve=>{release=resolve;});
      }
      return request(input,options);
    };
    saveState=function() {
      savedAfterFetch ||= fetched;
      return originalSave();
    };
    const slower=setTimeframe('30d');
    saveState=originalSave;
    check(savedAfterFetch,'Timeframe persistence ran before the candle request started');
    await wait(()=>fetched,'The replacement timeframe did not start fetching');
    check(lastPaintedChart?.timeframe==='4s','The previous price frame disappeared during the request');
    const daily=setTimeframe('1G');
    await daily;
    check(lastPaintedChart?.timeframe==='1G'&&!isLoading,'The newer timeframe did not publish its first price frame');
    release();
    await slower;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const dailyFirst=draws.find(row=>row.frame==='1G');
    check(curTf.k==='1G'&&lastPaintedChart?.timeframe==='1G'&&dailyFirst,'A superseded request replaced the newer timeframe');
    document.documentElement.dataset.perfResult='PASS Startup order, time-axis reuse and invalidation, project download, and timeframe request order';
  } catch(error) {document.documentElement.dataset.perfResult='FAIL '+error.stack;}
})();

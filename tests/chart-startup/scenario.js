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
  let pineCalls=0;
  const originalRun=PusulaPine.run, originalDraw=draw;
  PusulaPine.run=function(code) {
    if(code===startupPine) pineCalls++;
    return originalRun.apply(this,arguments);
  };
  draw=function() {
    const result=originalDraw.apply(this,arguments);
    if(bars.length) draws.push({frame:lastPaintedChart?.timeframe,pineCalls});
    return result;
  };
  try {
    await initialChartReady;
    await wait(()=>draws.length>0,'Initial candles did not paint');
    check(draws[0].frame==='4s'&&draws[0].pineCalls===0,'A saved custom Pine script ran before the first price paint');
    await wait(()=>pineCalls>0,'The custom study did not resume after the first price paint');
    const measured=pineCalls;
    renderWatchlist();
    check(pineCalls===measured,'The watchlist badge executed Pine');
    check($('#wlBtnEng .wl-bd').textContent==='1/1','The real alarm declaration disappeared from the engine badge');
    const signal=await evalIndsOnBars(bars,curSym,()=>true);
    check(signal?.side==='AL','A passive study blocked a later actionable alarm');

    const request=window.fetch;
    let release, fetched=false;
    window.fetch=async(input,options)=>{
      const url=new URL(input);
      if(url.pathname.endsWith('/klines')&&url.searchParams.get('interval')==='30m') {
        fetched=true;
        await new Promise(resolve=>{release=resolve;});
      }
      return request(input,options);
    };
    const slower=setTimeframe('30d');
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
    document.documentElement.dataset.perfResult='PASS First price precedes saved Pine, watchlist metadata is lightweight, and old timeframe responses cannot replace a new chart';
  } catch(error) {document.documentElement.dataset.perfResult='FAIL '+error.stack;}
})();

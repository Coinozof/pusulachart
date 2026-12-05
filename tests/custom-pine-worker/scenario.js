(async()=>{
  const check=(condition,message)=>{if(!condition) throw Error(message);};
  const wait=async(condition,message)=>{
    for(let i=0;i<180;i++){
      if(condition()) return;
      await new Promise(resolve=>setTimeout(resolve,40));
    }
    throw Error(message);
  };
  const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const metrics={startup:[],live:[]};
  let phase='startup', firstPrice, chartPineRuns=0, drawing=false;
  const originalRun=PusulaPine.run, originalDraw=draw;
  PusulaPine.run=function(code){
    if(drawing && customPineScripts.some(item=>item.code===code)) chartPineRuns++;
    return originalRun.apply(this,arguments);
  };
  draw=function(){
    const started=performance.now();
    drawing=true;
    try {originalDraw();} finally {drawing=false;}
    if(!bars.length) return;
    firstPrice ??= performance.now()-window.perfClock;
    metrics[phase]?.push(performance.now()-started);
  };
  try {
    await initialChartReady;
    const worker=Boolean(window.Worker);
    const output=id=>worker ? pineChartResults.get(id)?.out : pineCache.get(id)?.out;
    const isReady=({id})=>{
      const result=output(id);
      return result && !result.err && !result.need.length && result.plots.at(-1).v.some(Number.isFinite);
    };
    await wait(()=>customPineScripts.every(isReady),'A custom indicator or strategy returned no usable chart output');
    const readyAt=performance.now()-window.perfClock;
    check(output('fixture-strategy').strat.count>0,'The strategy did not produce trades');
    if(worker) {
      check(chartPineRuns===0,'A custom script ran inside the draw callback');
      check(pineChartResults.get('fixture-daily').requests.some(([,frame])=>frame==='D'),'The worker did not request daily data');
    } else check(chartPineRuns>0,'The synchronous chart fallback did not run');

    phase='live';
    const ws=window.perfSockets.find(socket=>socket.url.includes('kline'));
    const base=bars.at(-1);
    for(let i=1;i<=12;i++){
      const k={t:base.t,o:base.o,h:base.h+i,l:base.l,c:base.c+i,v:base.v+i,T:base.closeTime-1,s:'BTCUSDT',i:'4h',x:false,V:8};
      ws.onmessage({data:JSON.stringify({stream:'btcusdt@kline_4h',data:{k}})});
      await nextFrame();
    }
    check(bars.at(-1).c===base.c+12,'A live candle update was dropped');
    await wait(()=>!Object.values(pineChartLanes).some(lane=>lane.work||lane.queue.size),'Worker jobs did not settle');
    phase='verify';
    if(worker) check(chartPineRuns===0,'A live redraw ran a custom script on the main thread');
    for(const inst of state.lib.act) {
      const displayed=output(inst.id);
      const direct=pineRunInst(inst);
      check(JSON.stringify(displayed)===JSON.stringify(direct),'The chart differs from a direct Pine run for '+inst.id);
    }

    const heavy=state.lib.act.find(({id})=>id==='fixture-heavy');
    const oldValue=output(heavy.id).plots[0].v.at(-1);
    heavy.inputs={'Örnek sayısı':15};
    sched();
    await wait(()=>Number.isFinite(output(heavy.id)?.plots[0].v.at(-1))&&output(heavy.id).plots[0].v.at(-1)!==oldValue,
      'Changing a Pine input left stale results');
    check(output(heavy.id).plots[0].v.at(-1)===pineRunInst(heavy).plots[0].v.at(-1),'The new input produced a different result');

    await setTimeframe('30d');
    await wait(()=>customPineScripts.every(isReady) && (!worker || customPineScripts.every(({id})=>pineChartResults.get(id).source===bars)),
      'A previous chart job overwrote the new interval');
    if(worker) {
      const active=state.lib.act;
      const extra=Array.from({length:25},(_,i)=>({uid:'extra-'+i,id:'k_ema',inputs:{}}));
      state.lib.act=[...active,...extra];
      chartPineOutputs({left:0,right:bars.length-1});
      check(state.lib.act.every(({uid})=>pineChartResults.has(uid)),'An active study was evicted from the worker cache');
      state.lib.act=active;
      chartPineOutputs({left:0,right:bars.length-1});
      check(extra.every(({uid})=>!pineChartResults.has(uid)),'Removed studies remained in the worker cache');
    }
    const ms=value=>+value.toFixed(1);
    document.documentElement.dataset.perfResult='PASS '+JSON.stringify({worker,firstPrice:ms(firstPrice),readyAt:ms(readyAt),
      startupPeak:ms(Math.max(...metrics.startup)),livePeak:ms(Math.max(...metrics.live)),chartPineRuns});
  }catch(error){document.documentElement.dataset.perfResult='FAIL '+error.stack;}
})();

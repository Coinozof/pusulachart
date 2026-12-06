const benchSamples={load:[],wheel:[],pan:[],sub:[],live:[]}, benchPine=[], liveJobs={};
let benchMode='load', firstRender=0, firstDrawCost=0, allStudiesReady=0, switchStart=0, firstSwitchPaint=0;
const drawOnce=draw, engineRun=PusulaPine.run;
const measureText=ctx.measureText;
let liveTextMeasurements=0;
ctx.measureText=function() {
  if (benchMode==='live') liveTextMeasurements++;
  return measureText.apply(this,arguments);
};
const runNext=typeof runNextPineChartJob==='function' ? runNextPineChartJob : null;
draw=function() {
  const start=performance.now(), phase=benchMode;
  const result=drawOnce.apply(this,arguments);
  if (bars.length) {
    if(!firstRender && lastPaintedChart && (lastPaintedChart.load===undefined || lastPaintedChart.load===loadSeq)) {
      firstRender=performance.now()-window.perfClock;
      firstDrawCost=performance.now()-start;
    }
    if(benchSamples[phase]) benchSamples[phase].push(performance.now()-start);
    if(phase==='switch' && !firstSwitchPaint && !isLoading && lastPaintedChart?.timeframe==='30d') {
      firstSwitchPaint=performance.now()-switchStart;
    }
  }
  return result;
};
if (runNext) runNextPineChartJob=function(lane) {
  const previous=lane.work;
  runNext(lane);
  const item=lane.work?.item;
  if(benchMode==='live' && item && lane.work!==previous) liveJobs[item.id]=(liveJobs[item.id]||0)+1;
};
PusulaPine.run=function(code) {
  const phase=benchMode, start=performance.now();
  const out=engineRun.apply(this,arguments);
  if(benchSamples[phase]) benchPine.push([phase,code.length,performance.now()-start]);
  return out;
};
(async()=>{
  const nextFrame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const waitForChart=async(check,label)=>{
    const started=performance.now();
    while (!check()) {
      if (performance.now()-started>12000) throw Error(label);
      await new Promise(resolve=>setTimeout(resolve,20));
    }
  };
  const origin=()=>cv.getBoundingClientRect();
  const wheel=(x,y,delta)=>cv.dispatchEvent(new WheelEvent('wheel',{clientX:x,clientY:y,deltaY:delta,cancelable:true}));
  const pointer=(type,x,y)=>cv.dispatchEvent(new PointerEvent(type,{pointerId:1,pointerType:'mouse',isPrimary:true,button:0,
    clientX:x,clientY:y,bubbles:true,cancelable:true}));
  try {
    await initialChartReady;
    await nextFrame();
    if(bars.length!==1000) throw Error('Expected 1000 chart candles, found '+bars.length);
    await new Promise(resolve=>setTimeout(resolve,350));
    const waitForStudies=async()=>{
      if(typeof pineChartResults==='undefined' || !window.Worker) return;
      const started=performance.now();
      while(Object.values(pineChartLanes).some(lane=>lane.work || lane.queue.size) || !['p_czf_makine_rbb_vwap','p_open_interest'].every(id=>pineChartResults.get(id)?.out)) {
        if(performance.now()-started>12000) throw Error('Worker timed out: '+JSON.stringify([...pineChartResults].map(([id,r])=>[id,r.requests,r.out?.err,r.out?.candles?.length])));
        await new Promise(resolve=>setTimeout(resolve,50));
      }
      await waitForChart(()=>typeof openingChart==='undefined' || openingChart!==loadSeq,'The last opening chart frame was not presented');
      await nextFrame();
    };
    await waitForStudies();
    const usedStudies=document.querySelectorAll('#chartIndicatorCells .ind-pill').length;
    if (usedStudies<4) throw Error('The chart did not finish presenting its indicators');
    allStudiesReady=performance.now()-window.perfClock;
    const mainPoint=()=>[origin().left+(L.ox||0)+L.pw*.48,origin().top+L.mainH*.45];
    let [x,y]=mainPoint();
    benchMode='wheel';
    for(let i=0;i<22;i++){wheel(x,y,i%2?60:-60);await nextFrame();}
    benchMode='pan';
    [x,y]=mainPoint(); pointer('pointerdown',x,y);
    for(let i=0;i<22;i++){pointer('pointermove',x+(i%2?-100:120),y);await nextFrame();}
    pointer('pointerup',x,y); await nextFrame();
    benchMode='sub';
    const sub=subScales.find(scale=>scale.id==='pine:p_open_interest' || scale.label==='OI');
    if(!sub) throw Error('Lower pane not rendered');
    const oiInst=state.lib.act.find(item=>item.id==='p_open_interest');
    const oiOutput=typeof pineChartResults==='undefined' || !window.Worker ? pineRunInst(oiInst) : pineChartResults.get(oiInst.uid)?.out;
    if(!oiOutput?.candles.length) throw Error('OI fixture has no candles');
    for(let i=0;i<22;i++){
      wheel(origin().left+(L.ox||0)+L.pw+8,origin().top+(sub.y0+sub.y1)/2,i%2?40:-40);
      await nextFrame();
    }
    benchMode='live';
    const ws=window.perfSockets.find(sock=>sock.url.includes('kline'));
    const [t,o,h,l,c,v,T]=window.mockBars.at(-1);
    for(let i=0;i<22;i++){
      const data={stream:'btcusdt@kline_4h',data:{k:{t,o,h:h+i,l,c:c+i,v:v+i,T,s:'BTCUSDT',i:'4h',x:false,V:8}}};
      ws.onmessage({data:JSON.stringify(data)});
      await nextFrame();
    }
    if(bars.at(-1).c!==c+21) throw Error('Final price did not update');
    benchMode='settle';
    await waitForStudies();
    const parity=state.lib.act.filter(inst=>typeof pineChartResults!=='undefined' && pineChartResults.get(inst.uid)?.out).map(inst=>{
      const workerOut=pineChartResults.get(inst.uid).out, syncOut=pineRunInst(inst);
      if(workerOut.err || syncOut.err || JSON.stringify(workerOut)!==JSON.stringify(syncOut)) {
        const fields=Object.keys(syncOut).filter(key=>JSON.stringify(workerOut[key])!==JSON.stringify(syncOut[key]));
        throw Error(inst.id+' worker did not match sync: '+fields.join(', '));
      }
      return [inst.id,workerOut.plots.length,workerOut.candles.length];
    });
    await nextFrame();
    benchMode='switch';
    switchStart=performance.now();
    setTimeframe('30d');
    const retainedFrame=lastPaintedChart?.timeframe==='4s';
    await nextFrame();
    await waitForChart(()=>!isLoading && firstSwitchPaint,'The new timeframe did not present a frame');
    const switchTime=performance.now()-switchStart;
    if(isLoading || curTf.k!=='30d' || bars.length!==1000 || bars.at(-1).t-bars.at(-2).t!==18e5 || !retainedFrame || !firstSwitchPaint)
      throw Error('Timeframe transition did not retain the frame and load 30 minute candles');
    await waitForStudies();
    if (typeof pineChartResults!=='undefined' && window.Worker && !state.lib.act.every(inst=>{
      const record=pineChartResults.get(inst.uid);
      return record?.source===bars && record.out && !record.out.err;
    })) throw Error('An indicator kept the previous timeframe');
    const p95=rows=>rows.length ? +rows.slice().sort((a,b)=>a-b)[Math.ceil(rows.length*.95)-1].toFixed(1) : null;
    const p50=rows=>rows.length ? +rows.slice().sort((a,b)=>a-b)[Math.ceil(rows.length*.5)-1].toFixed(1) : null;
    const statistics=Object.fromEntries(Object.entries(benchSamples).map(([key,rows])=>[key,{n:rows.length,p50:p50(rows),p95:p95(rows)}]));
    const pine=Object.fromEntries([...new Set(benchPine.map(row=>row[1]))].map(length=>{
      const rows=benchPine.filter(row=>row[1]===length);
      return [length,{calls:rows.length,live:rows.filter(row=>row[0]==='live').length,p95:p95(rows.map(row=>row[2]))}];
    }));
    document.documentElement.dataset.perfResult='PASS '+JSON.stringify({firstRender:+firstRender.toFixed(1),firstDrawCost:+firstDrawCost.toFixed(1),bars:bars.length,usedStudies,allStudiesReady:+allStudiesReady.toFixed(1),statistics,pine,parity,liveJobs,liveTextMeasurements,openingMax:+Math.max(...benchSamples.load).toFixed(1),openingOverBudget:benchSamples.load.filter(ms=>ms>=32).length,firstSwitchPaint:+firstSwitchPaint.toFixed(1),switchTime:+switchTime.toFixed(1)});
  } catch(error) {
    document.documentElement.dataset.perfResult='FAIL '+error.stack;
  }
})();

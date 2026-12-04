(async()=>{
  const key='split-navigation-fixture-'+new URL(location.href).searchParams.get('width');
  const assert=(value,message)=>{ if (!value) throw Error(message); };
  const equal=(actual,expected,message)=>assert(JSON.stringify(actual)===JSON.stringify(expected),message+' '+JSON.stringify(actual));
  const wait=async(predicate,message)=>{
    const until=performance.now()+12000;
    while (!predicate() && performance.now()<until) await new Promise(r=>setTimeout(r,25));
    assert(predicate(),message);
  };
  const tick=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const toggle=(field,on)=>{
    openSplitMenu(splitMenuAnchor());
    const control=$('[data-split-sync="'+field+'"]');
    assert(control,'Missing toggle '+field);
    if (control.checked!==on) control.click();
    closeSplitMenu();
    equal(state.splitSync[field],on,'Sync toggle did not apply');
  };
  const pointer=(canvas,type,x,y,deltaY)=>{
    const rect=canvas.getBoundingClientRect();
    const props={button:0,pointerType:'mouse',pointerId:1,isPrimary:true,clientX:rect.left+x,
      clientY:rect.top+y,bubbles:true,cancelable:true,deltaY};
    canvas.dispatchEvent(type==='wheel' ? new WheelEvent(type,props) : new PointerEvent(type,props));
  };
  const activeTime=(x)=>iToT(toI(x));
  const rangeOf=index=>{
    const active=index===state.splitActive, slot=splitSlot(index), g=splitCells[index]?.geometry;
    if (active && !bars.length || !active && !g) return null;
    const data=active ? bars : g.data, frame=active ? curTf : g.frame;
    const width=active ? L.pw : g.width, viewport=active ? view : splitViewportAt(index);
    const right=data.length-.5+viewport.off, left=right-width/viewport.bw;
    return [drawingIndexTime(data,frame.ms,left),drawingIndexTime(data,frame.ms,right)];
  };
  const aligned=index=>{
    const range=rangeOf(index), expected=state.splitTimeRange;
    return range && expected && Math.abs(range[0]-expected.from)<300000 && Math.abs(range[1]-expected.to)<300000;
  };
  const priceMarket=(index,low,high)=>{
    const active=index===state.splitActive;
    const rows=active ? bars : readSplitBars(splitSlot(index));
    return (active ? !isLoading : splitCells[index].geometry) && rows.at(-1)?.c>low && rows.at(-1)?.c<high;
  };
  let phase='', mainTimes=[], splitTimes=[];
  const paint=draw, split=syncSplitCanvases;
  draw=function(){const start=performance.now(); paint(); if(phase) mainTimes.push(performance.now()-start);};
  syncSplitCanvases=function(){const start=performance.now(); split(); if(phase) splitTimes.push(performance.now()-start);};
  const percentile=rows=>rows.length ? +rows.sort((a,b)=>a-b)[Math.ceil(rows.length*.95)-1].toFixed(1) : null;
  try {
    await initialChartReady;
    await wait(()=>priceMarket(1,2000,4000) && priceMarket(2,120,250) && priceMarket(3,300,700),'Four price panes did not load their own markets');
    if (sessionStorage.getItem(key)==='reload') {
      equal(state.splitLayout,'4','Four-pane layout was lost on reload');
      equal([state.splitSync.cursor,state.splitSync.range],[true,true],'New sync toggles were lost on reload');
      assert(state.splitTimeRange?.to>state.splitTimeRange?.from,'Time interval was lost on reload');
      await wait(()=>[0,1,2,3].every(aligned),'Saved interval was not applied to all four charts');
      document.documentElement.dataset.perfResult='PASS '+sessionStorage.getItem(key+'-metrics');
      return;
    }

    const eth=splitCells[1], sol=splitCells[2], bnb=splitCells[3];
    for (const cell of [eth,sol,bnb]) assert(cell.canvas.tabIndex===0,'An inactive chart is not interactive');
    const mainBefore=view.bw;
    const positions=state.splitViewports.map(row=>row?.bw);
    pointer(bnb.canvas,'wheel',bnb.geometry.width*.52,bnb.geometry.top+15,-100);
    await tick();
    assert(splitViewportAt(3).bw>positions[3] && view.bw===mainBefore,'Fourth pane zoom edited the primary pane');
    assert(splitViewportAt(1).bw===positions[1] && splitViewportAt(2).bw===positions[2],'Fourth pane zoom edited a different secondary pane');

    // Put the cursor near recent candles on all widths without changing panel timeframes.
    toggle('range',true);
    await wait(()=>[0,1,2,3].every(aligned),'Initial visible range did not align across mixed timeframes');
    equal(state.splitPanes.map(p=>p.tf),['4s','1s','30d','1G'],'Range sync edited timeframes');
    const prev=state.splitTimeRange;
    const g=sol.geometry;
    pointer(sol.canvas,'wheel',g.width*.48,g.top+20,-100);
    await wait(()=>state.splitTimeRange!==prev && [0,1,2,3].every(aligned),'Secondary navigation did not publish a date range');

    toggle('cursor',true);
    await tick();
    let mainPaints=0, secondaryPaints=0;
    const mainMeasure=draw, splitMeasure=syncSplitCanvases;
    draw=function(){ mainPaints++; mainMeasure(); };
    syncSplitCanvases=function(){ secondaryPaints++; splitMeasure(); };
    const mouseX=L.pw*.65;
    const expected=activeTime(Math.max(0,Math.min(L.pw,mouseX)));
    pointer(cv,'pointermove',(L.ox||0)+mouseX,L.mainH*.45);
    await wait(()=>!eth.guide.hidden && !sol.guide.hidden && !bnb.guide.hidden,'Primary cursor did not appear on three receiving panes');
    assert(Math.abs(splitCursor.time-expected)<=curTf.ms,'Primary cursor did not publish its candle time');
    equal(eth.timeLabel.textContent,sol.timeLabel.textContent,'Synced cursor dates differ');
    pointer(cv,'pointerleave',(L.ox||0)+mouseX,L.mainH*.45);
    await wait(()=>eth.guide.hidden && sol.guide.hidden && bnb.guide.hidden,'Cursor guides remained on pointer leave');
    await tick();
    mainPaints=0; secondaryPaints=0;
    pointer(eth.canvas,'pointermove',eth.geometry.width*.55,eth.geometry.top+12);
    await wait(()=>!splitCells[0].guide.hidden && !sol.guide.hidden,'Secondary cursor did not reach the primary canvas');
    assert(mainPaints===0 && secondaryPaints===0,'Syncing a secondary cursor repainted a chart');
    draw=mainMeasure; syncSplitCanvases=splitMeasure;
    toggle('cursor',false);
    await wait(()=>splitCells.every(cell=>cell.guide.hidden),'Cursor disable did not clear overlays');

    // Ensure pagination runs when another timeframe initially has shorter history.
    const initialSol=readSplitBars(splitSlot(2))[0].t;
    const original=view.off;
    view.off=Math.max(1-bars.length,original-180);
    sched();
    queueSplitRange();
    await wait(()=>readSplitBars(splitSlot(2))[0].t<initialSol,'Date sync did not fetch the missing secondary history');
    await wait(()=>[0,1,2,3].every(aligned),'History pages did not restore the shared date window');

    const storedRange={...state.splitTimeRange};
    splitCells[2].expand.click();
    await wait(()=>expandedSplitPane===2 && !isLoading && state.splitActive===2,'Secondary pane did not expand and activate');
    equal(splitCells.filter(c=>getComputedStyle(c.pane).display!=='none').length,1,'Expansion did not hide the other panes');
    document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
    await wait(()=>expandedSplitPane===null && splitCells.filter(c=>getComputedStyle(c.pane).display!=='none').length===4,'Escape did not restore the layout');
    equal(state.splitTimeRange,storedRange,'Expanding a pane overwrote the synced date range');
    await wait(()=>[0,1,2,3].every(aligned),'Expansion changed the panel time windows');

    toggle('range',false);
    const independent=JSON.stringify(view);
    const other=splitCells[1];
    phase='gesture';
    for(let i=0;i<18;i++){
      pointer(other.canvas,'wheel',other.geometry.width*.54,other.geometry.top+15,i%2 ? 80 : -80);
      await tick();
    }
    equal(view,JSON.parse(independent),'Range disable still changed the primary window');
    toggle('range',true);
    await wait(()=>[0,1,2,3].every(aligned),'Re-enabling range sync did not work');
    mainTimes=[]; splitTimes=[];
    for(let i=0;i<18;i++){
      pointer(other.canvas,'wheel',other.geometry.width*.54,other.geometry.top+15,i%2 ? 80 : -80);
      await tick();
    }
    phase='';
    toggle('cursor',true);
    await wait(()=>[0,1,2,3].every(aligned),'Final date range was not synchronized');
    const snapshot=capturePreset('layout');
    equal([snapshot.splitSync.range,snapshot.splitSync.cursor],[true,true],'Layout snapshot omitted navigation flags');
    equal(snapshot.splitTimeRange,state.splitTimeRange,'Layout snapshot omitted the date range');
    sessionStorage.setItem(key+'-metrics',JSON.stringify({mainFrames:mainTimes.length,mainP95:percentile(mainTimes),
      secondaryFrames:splitTimes.length,secondaryP95:percentile(splitTimes)}));
    saveState();
    sessionStorage.setItem(key,'reload');
    location.reload();
  } catch(error) {
    document.documentElement.dataset.perfResult='FAIL '+error.stack;
  }
})();

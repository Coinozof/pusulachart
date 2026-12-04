(async()=>{
  const key='split-sync-fixture-'+new URL(location.href).searchParams.get('width');
  const assert=(truth,message)=>{ if (!truth) throw Error(message); };
  const equal=(a,b,message)=>assert(JSON.stringify(a)===JSON.stringify(b),message+' '+JSON.stringify(a));
  const pane=index=>state.splitPanes[index];
  const wait=async(predicate,message)=>{
    const stop=performance.now()+8000;
    while (!predicate() && performance.now()<stop) await new Promise(resolve=>setTimeout(resolve,24));
    assert(predicate(),message);
  };
  const next=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const wheel=(canvas,x,y,delta)=>{
    const rect=canvas.getBoundingClientRect();
    canvas.dispatchEvent(new WheelEvent('wheel',{
      clientX:rect.left+x,clientY:rect.top+y,deltaY:delta,cancelable:true,bubbles:true
    }));
  };
  const point=(canvas,type,x,y,id=1,pointerType='mouse')=>{
    const rect=canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType,isPrimary:id===1,button:0,
      clientX:rect.left+x,clientY:rect.top+y,cancelable:true,bubbles:true}));
  };
  const toggle=(field,on)=>{
    if (splitMenu.classList.contains('hidden')) {
      if (compactSplitToolbar.matches) {
        $('#mobileChartToolsBtn').click();
        $('[data-mobile-chart-command="layout"]').click();
      } else splitButton.click();
    }
    const control=$('[data-split-sync="'+field+'"]');
    assert(control,'Missing sync toggle '+field);
    if (control.checked!==on) control.click();
    equal(state.splitSync[field],on,'Sync toggle did not apply '+field);
    closeSplitMenu();
  };
  const checkMarket=(index,symbol,tf)=>{
    const cell=splitCells[index], data=readSplitBars(pane(index));
    return cell.geometry?.symbol===symbol && cell.geometry.tf===tf && data.length>100;
  };
  try {
    await initialChartReady;
    if (sessionStorage.getItem(key)==='reloaded') {
      equal(state.splitLayout,'2h','Saved layout did not reload');
      equal(state.splitSync,{symbol:false,timeframe:true,cursor:false,range:false},'Sync preferences did not reload');
      equal(pane(0).symbol,'SOLUSDT','Primary market was lost');
      equal(pane(1).symbol,'ETHUSDT','Secondary market was lost');
      equal(pane(0).tf,'4s','Primary timeframe was lost');
      equal(pane(1).tf,'4s','Secondary timeframe was lost');
      assert(view.bw>8 && splitViewportAt(1).bw>8,'Panel zoom was lost on reload');
      await wait(()=>checkMarket(1,'ETHUSDT','4s'),'The restored secondary market did not render');
      document.documentElement.dataset.perfResult='PASS independent graphs, sync settings, requests, restore and reload';
      return;
    }
    assert(bars[0]?.c>40000,'BTC data did not load '+JSON.stringify([curSym.s,curTf.k,bars[0],bars.length]));
    await wait(()=>checkMarket(1,'ETHUSDT','30d'),'ETH secondary data did not render');
    const cell=splitCells[1], canvas=cell.canvas;
    assert(readSplitBars(pane(1))[0].c<4000,'Secondary graph contains the primary market');
    const primary=JSON.stringify(view), originalBars=bars;
    let g=cell.geometry;
    wheel(canvas,g.width*.55,(g.top+g.bottom)/2,-100);
    assert(splitViewportAt(1).bw>8,'Secondary wheel did not zoom');
    let before=splitViewportAt(1).off;
    point(canvas,'pointerdown',g.width*.48,g.top+35);
    point(canvas,'pointermove',g.width*.48+26,g.top+35);
    point(canvas,'pointerup',g.width*.48+26,g.top+35);
    assert(splitViewportAt(1).off<before,'Secondary drag did not pan');
    await next();
    g=cell.geometry;
    wheel(canvas,g.width+5,(g.top+g.bottom)/2,-100);
    assert(splitViewportAt(1).manual,'Secondary scale did not zoom');
    const manual=structuredClone(splitViewportAt(1).manual);
    await next();
    equal(view,JSON.parse(primary),'Secondary gestures touched primary viewport');
    assert(bars===originalBars,'Secondary gestures replaced primary data');
    setScaleSet('log',true);
    await next();
    assert(state.set.log && !cell.geometry.range.lg,'Primary log scale changed the secondary scale mode');

    const secondaryBw=splitViewportAt(1).bw;
    cell.button.click();
    await wait(()=>!isLoading && curSym.s==='ETHUSDT','Secondary focus did not promote ETH');
    equal(view.bw,secondaryBw,'Zoom was lost upon promotion');
    equal(view.manual,manual,'Price scale was lost upon promotion');
    assert(!state.set.log,'Secondary pane inherited the primary log scale');
    state.indScale['fixture']={lo:2,hi:7};
    splitCells[0].button.click();
    await wait(()=>!isLoading && curSym.s==='BTCUSDT','Primary focus did not return to BTC');
    equal(view.bw,8,'Primary chart inherited the secondary zoom');
    assert(state.set.log,'Primary pane lost its own log scale');
    assert(!Object.hasOwn(state.indScale,'fixture'),'Primary chart inherited the secondary indicator scale');
    assert(splitViewportAt(1).indScale?.fixture?.hi===7,'Secondary indicator scale was lost after leaving the panel');

    toggle('symbol',true);
    equal(pane(1),{symbol:'BTCUSDT',tf:'30d'},'Symbol synchronization edited timeframe');
    pickSym(resolveSym('SOLUSDT'));
    await wait(()=>!isLoading && curSym.s==='SOLUSDT','SOL did not load');
    equal(pane(1),{symbol:'SOLUSDT',tf:'30d'},'Changed symbol did not synchronize');
    toggle('symbol',false);
    splitCells[1].button.click();
    await wait(()=>!isLoading && curTf.k==='30d','Second chart could not become active');
    pickSym(resolveSym('ETHUSDT'));
    await wait(()=>!isLoading && curSym.s==='ETHUSDT','ETH re-selection did not load');
    equal(pane(0).symbol,'SOLUSDT','Disabled symbol sync still propagated a symbol');
    splitCells[0].button.click();
    await wait(()=>!isLoading && curSym.s==='SOLUSDT','SOL focus not restored');
    toggle('timeframe',true);
    equal(pane(1),{symbol:'ETHUSDT',tf:'4s'},'Time sync changed another panel symbol');

    const pending=setTimeframe('1G');
    await wait(()=>window.splitMockRequests.some(([symbol,frame])=>symbol==='ETHUSDT' && frame==='1d'),
      'Daily secondary request was not started');
    const later=setTimeframe('30d');
    await Promise.all([pending,later]);
    await wait(()=>checkMarket(1,'ETHUSDT','30d'),'Secondary chart did not switch to 30 minutes');
    await new Promise(resolve=>setTimeout(resolve,310));
    assert(checkMarket(1,'ETHUSDT','30d'),'Late daily response replaced the current timeframe');
    const secondary=readSplitBars(pane(1));
    assert(secondary[1].t-secondary[0].t===18e5 && secondary[0].c<4000,'Wrong secondary data after a timed race');
    toggle('timeframe',false);
    await setTimeframe('4s');
    equal(pane(1).tf,'30d','Disabled time sync still changed the timeframe');
    toggle('timeframe',true);
    await wait(()=>checkMarket(1,'ETHUSDT','4s'),'Time sync could not be re-enabled');

    setSplitLayout('2h');
    await wait(()=>checkMarket(1,'ETHUSDT','4s'),'The stacked layout lost its secondary chart');
    const second=splitCells[1], cp=second.geometry;
    const tickY=(cp.top+cp.bottom)/2, rect=second.canvas.getBoundingClientRect();
    wheel(second.canvas,cp.width+5,tickY,-100);
    assert(splitViewportAt(1).manual,'Second scale did not respond in the stacked layout');
    second.canvas.dispatchEvent(new MouseEvent('dblclick',{clientX:rect.left+cp.width+5,clientY:rect.top+tickY,bubbles:true}));
    assert(!splitViewportAt(1).manual && !view.manual,'Resetting the secondary axis affected the primary axis');
    before=splitViewportAt(1).bw;
    point(second.canvas,'pointerdown',cp.width*.35,cp.top+35,1,'touch');
    point(second.canvas,'pointerdown',cp.width*.55,cp.top+35,2,'touch');
    point(second.canvas,'pointermove',cp.width*.75,cp.top+35,2,'touch');
    point(second.canvas,'pointerup',cp.width*.75,cp.top+35,2,'touch');
    point(second.canvas,'pointerup',cp.width*.35,cp.top+35,1,'touch');
    assert(splitViewportAt(1).bw>before,'Touch pinch did not zoom the secondary chart');
    wheel(cv,(L.ox||0)+L.pw*.48,L.mainH*.5,-100);
    await next();
    assert(view.bw>8,'Main chart did not zoom independently');
    const snapshot=capturePreset('layout');
    equal(snapshot.splitSync,{symbol:false,timeframe:true,cursor:false,range:false},'Layout snapshot omitted sync options');
    assert(snapshot.splitViewports[0].bw>8 && snapshot.splitViewports[1].bw>8,'Layout snapshot omitted independent zoom');
    restorePreset({kind:'layout',name:'İkili test',snapshot},{workspace:''});
    await wait(()=>!isLoading && checkMarket(1,'ETHUSDT','4s'),'Saved layout restore failed');
    saveState();
    sessionStorage.setItem(key,'reloaded');
    location.reload();
  } catch(error) {
    document.documentElement.dataset.perfResult='FAIL '+error.stack;
  }
})();

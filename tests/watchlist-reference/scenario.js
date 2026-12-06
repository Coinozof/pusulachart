(async()=>{
  const check=(ok,message)=>{if(!ok) throw Error(message);};
  const click=selector=>{
    const element=document.querySelector(selector);
    check(element,'Missing control '+selector);
    element.click();
  };
  const menu=()=>document.querySelector('#wlDD');
  try {
    await initialChartReady;
    state.favLists=[{id:'alpha',name:'Liste 1',pairs:['BTCUSDT']},{id:'beta',name:'Liste 2',pairs:['ETHUSDT']}];
    state.watchActiveId=null;
    click(innerWidth>=768?'#btnWatch':'#mobDock [data-mtab=watch]');
    check(!$('#rightPanel').classList.contains('hidden') && $('#sideTitle-watch').textContent==='Liste 1','Watchlist did not open with active list in header');
    check(watchRowsFor('alpha').length===1 && !watchRowsFor('beta').length,'Only the active list should be visible');
    click('#wlBtnLists');
    check(!menu().classList.contains('hidden'),'List picker did not open');
    click('[data-watch-action=pick][data-watch-id=beta]');
    check($('#sideTitle-watch').textContent==='Liste 2' && watchRowsFor('beta').length===1,'List selection failed');
    click('#wlBtnLists');
    click('[data-watch-action=create]');
    $('#wlRefName').value='Test listesi';
    $('#wlRefEdit').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
    const list=watchActiveList();
    check(list.name==='Test listesi' && list.pairs.length===0,'List should be created empty');
    const priorWidth=state.sideWidth;
    for (const width of [240,280,460]) {
      state.sideWidth=width;
      applyStudioToolbar('right');
      click('#wlAddBtn');
      const panel=$('#card-watch .side-card-head').getBoundingClientRect();
      const card=menu().getBoundingClientRect();
      const input=$('#wlRefSearch').getBoundingClientRect(), add=$('#wlRefAddForm button').getBoundingClientRect();
      check(Math.abs(card.width-panel.width)<=1 && Math.abs(card.left-panel.left)<=1,'Add card does not match panel width');
      check(input.width>0 && input.right<=add.left && add.right<=card.right-4,'Add button is clipped');
      click('[data-watch-action=close]');
    }
    state.sideWidth=priorWidth;
    applyStudioToolbar('right');
    click('#wlAddBtn');
    check($('#wlRefTarget').value===list.id,'Add card did not target the active list');
    click('[data-watch-symbol=BNBUSDT]');
    check(list.pairs.includes('BNBUSDT'),'Quick add did not update the underlying list');
    click('#wlBtnLists');
    click('[data-watch-action=rename][data-watch-id="'+list.id+'"]');
    $('#wlRefName').value='Yeni ad';
    $('#wlRefEdit').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
    check($('#sideTitle-watch').textContent==='Yeni ad','Rename did not update the header');
    click('[data-watch-action=section][data-watch-id="'+list.id+'"]');
    $('#wlRefName').value='Favoriler';
    $('#wlRefEdit').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
    check(watchSectionList(list).length===1 && $('#wlBody').textContent.includes('Favoriler'),'Section was not rendered');

    click('#wlColsBtn');
    click('[data-ref-col=volume]');
    click('[data-ref-metric=oi][data-ref-period=W]');
    check(!menu().classList.contains('hidden') && state.wlCols.includes('volume') && state.watchMetricPeriods.oi==='W','Column choices did not persist');
    const originalFetch=window.fetch, now=Date.now()-1000;
    window.fetch=(input,options)=>{
      const url=new URL(input);
      if (url.pathname.endsWith('/openInterestHist') && url.searchParams.get('symbol')==='BNBUSDT') {
        return Promise.resolve(Response.json(Array.from({length:8},(_,index)=>({timestamp:now-(7-index)*86400e3,sumOpenInterest:100+index*10}))));
      }
      return originalFetch(input,options);
    };
    state.wlCols.push('oi');
    try { await refreshReferenceWatchMetrics(); }
    finally { window.fetch=originalFetch; }
    check(Math.abs(getWlVal('BNBUSDT','oi')-70)<1e-7,'Weekly open interest was not calculated from provider samples');

    click('#wlBtnEng');
    check($('[data-watch-view=overview]') && menu().dataset.watchCard==='eng','Decision card did not open');
    click('[data-watch-view=earnings]');
    check(menu().textContent.includes('doğrulanmış veri yok'),'Earnings show synthetic data');
    check(!$('#wlPanelBtn')&&!$('#wlBtnMkts')&&!$('[data-watch-width]'),'Removed settings controls are still accessible');
    const theme=state.theme;
    const expectedColor=variable=>{
      const paint=document.createElement('div');
      paint.style.color=getComputedStyle(document.documentElement).getPropertyValue(variable);
      document.body.appendChild(paint);
      const color=getComputedStyle(paint).color;
      paint.remove();
      return color;
    };
    applyTheme('dark-basalt',false);
    check(getComputedStyle(menu()).backgroundColor===expectedColor('--panel2'),'Dark watch menu should use the raised surface');
    applyTheme('light-plaster',false);
    check(getComputedStyle(menu()).backgroundColor===expectedColor('--bg'),'Light watch menu should use the theme background');
    applyTheme(theme,false);
    click('#wlBtnLists');
    click('[data-watch-action=delete][data-watch-id="'+list.id+'"]');
    check(state.favLists.includes(list),'List was deleted before confirmation');
    click('[data-watch-action=confirm]');
    check(!state.favLists.includes(list),'List deletion failed');
    const saved=JSON.parse(localStorage.getItem(CHART_STATE_STORAGE));
    check(saved.watchMetricPeriods.oi==='W' && saved.wlCols.includes('volume'),'Settings missing from persisted state');
    document.documentElement.dataset.perfResult='PASS reference watchlist, list actions, decision, settings and persistence';
  } catch(error) { document.documentElement.dataset.perfResult='FAIL '+error.stack; }
})();

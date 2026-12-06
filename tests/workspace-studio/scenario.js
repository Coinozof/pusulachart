(async()=>{
  const check=(condition,message)=>{if(!condition) throw Error(message);};
  const change=(selector,value)=>{
    const input=Array.from($('#chartSetBody').querySelectorAll('input,select')).find(element=>selector(element.dataset));
    check(input,'Settings control missing');
    if(input.type==='checkbox') input.checked=value;
    else input.value=value;
    input.dispatchEvent(new Event('change',{bubbles:true}));
  };
  try {
    await initialChartReady;
    check(bars.length===1000 && !!$('#pcGlobeClip') && !$('[data-classic-workspace]'),'Studio did not initialize with real chart controls');
    check(THEMES.filter(theme=>/^(dark|light)-/.test(theme.id)).length===12,'Reference palettes missing');
    openChartSetModal();
    check(activeCsTab==='chart' && document.querySelectorAll('#chartSetBody [data-chart-section]').length===7,'Reference chart settings overview is incomplete');
    $('[data-chart-section=canvas]').click();
    check(activeCsTab==='canvas' && $('[data-cs=bgMode]'),'Canvas controls are disconnected');
    $('#csGraphBack').click();
    check(activeCsTab==='chart','Could not return to chart settings overview');
    closeChartSettings(false);
    const rail=Array.from($('#workspaceRail').querySelectorAll('button'),button=>button.dataset.rtab);
    check(rail.join(',')==='watch,radar,order,news,calendar,library,social,alerts','The right rail differs from the eight reference buttons');
    check($('#drawTools').querySelectorAll('button').length===18,'The reference drawing rail is incomplete');
    check(Object.values(referenceDrawingMenus).flatMap(group=>group.flatMap(([,tools])=>tools)).every(([id])=>DE.TOOL_MAP[id]),'A menu item has no drawing implementation');
    const count=drawingsOf().length;
    const smart=$('#drawTools [data-fly=smart]');
    openDrawFlyout('smart',smart);
    $('[data-reference-draw=fib]').click();
    check(drawingsOf().length===count+1 && drawingsOf().at(-1).type==='fibretr','Automatic Fibonacci did not create a real drawing');
    moveDrawingHistory(true);
    openChartSetModal('themes');
    const colorInput=$('[data-studio-color=inner]');
    colorInput.click();
    check(settingsColorChoices.length===80 && settingsColorChoices[0].dataset.value==='#ffffff','Reference color matrix did not open');
    check(customColorGrid.querySelector('.color-choice').getBoundingClientRect().width>=12,'Custom color swatches collapsed');
    settingsColorChoices[1].click();
    check(chartColor('--chart')==='#e5e7eb','Theme color did not use the shared matrix');
    closeChartSettings(false);
    const originalWidth=state.sideWidth;
    openChartSetModal('toolbar-top');
    const compare=$('#ctypeBtn'), indicator=$('#openIndModalBtn');
    const previous=compare.compareDocumentPosition(indicator);
    const indicatorIndex=studioOrder('top').indexOf('#openIndModalBtn');
    for (let index=indicatorIndex;index>studioOrder('top').indexOf('#ctypeBtn');index--) {
      $('#chartSetBody').querySelector(`[data-studio-index="${index}"][data-studio-move="-1"]`).click();
    }
    check(compare.compareDocumentPosition(indicator)!==previous,'Real toolbar buttons were not moved');
    document.querySelectorAll('[data-toolbar-detail]').forEach(button=>{
      if(button.dataset.toolbarDetail==='#ctypeBtn') button.click();
    });
    change(d=>d.toolDetail==='tooltip',false);
    check(!compare.title,'Toolbar tooltip setting did not reach the live button');
    $('[data-toolbar-back]').click();
    change(d=>d.studioTool==='#ctypeBtn',false);
    check(getComputedStyle(compare).display==='none','Top tool did not hide');
    activateCsTab('toolbar-left');
    change(d=>d.studioTool==='#drawTools [data-ltg=fib]',false);
    renderLeftTools();
    check($('#drawTools [data-ltg=fib]').hasAttribute('data-studio-hidden'),'Rebuilding the drawing bar lost the preference');
    activateCsTab('toolbar-right');
    change(d=>d.studioOption==='width','460');
    check(state.sideWidth===460,'Panel width did not update');
    change(d=>d.studioOption==='right',false);
    check($('#workspaceRail').hasAttribute('data-studio-hidden') && !!$('#chartSetBtn'),'Right rail cannot be recovered');
    activateCsTab('toolbar-bottom');
    change(d=>d.studioTool==='#dockClock',false);
    check(getComputedStyle($('#dockClock')).display==='none','Bottom clock did not hide');
    activateCsTab('themes');
    $('[data-theme-pick="light-marble"]').click();
    change(d=>d.studioColor==='inner','#eeeeff');
    check(chartColor('--chart')==='#eeeeff','Canvas did not pick up the custom palette');
    closeChartSettings(false);
    check(!compare.hasAttribute('data-studio-hidden') && compare.compareDocumentPosition(indicator)===previous,'Cancel did not restore toolbar');
    check(state.sideWidth===originalWidth && state.theme==='dark-basalt','Cancel did not restore width and theme');
    openChartSetModal('themes');
    $('[data-theme-pick="light-marble"]').click();
    change(d=>d.studioColor==='inner','#eeeeff');
    activateCsTab('toolbar-bottom');
    change(d=>d.studioOption==='times',false);
    closeChartSettings(true);
    const saved=JSON.parse(localStorage.getItem(CHART_STATE_STORAGE));
    check(saved.theme==='light-marble' && saved.studio.colors.inner==='#eeeeff' && saved.studio.times===false,'Save did not persist preferences');
    if(innerWidth>=768) {
      $('#studioMetrics').click();
      check($('#referenceMetrics').open && $('#referenceMetricsRows').textContent.includes(chartFeedName()),'Metrics shortcut did not open real market data');
      $('#referenceMetricsClose').click();
      $('#studioData').click();
      check(csDialog.open&&activeCsTab==='venues','Data shortcut did not open live source settings');
      closeChartSettings(false);
    } else {
      $('#referenceExploreBtn').click();
      check($('#referenceExplore').open,'Explore menu could not open on mobile');
      $('#referenceExplore [data-reference-action="#chartSetBtn"]').click();
      check(csDialog.open&&activeCsTab==='chart','Mobile Explore did not reach chart settings');
      closeChartSettings(false);
    }
    check(document.documentElement.scrollWidth<=innerWidth,'Workspace overflows horizontally');
    document.documentElement.dataset.perfResult='PASS toolbar order and visibility, existing shortcuts, theme palette, cancel and save';
  } catch(error) { document.documentElement.dataset.perfResult='FAIL '+error.stack; }
})();

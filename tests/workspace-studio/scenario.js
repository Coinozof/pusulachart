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
    check(bars.length===1000 && state.workspaceLook==='studio','Studio did not initialize with real chart controls');
    check(THEMES.filter(theme=>/^(dark|light)-/.test(theme.id)).length===12,'Reference palettes missing');
    const originalWidth=state.sideWidth;
    openChartSetModal('toolbar-top');
    const compare=$('#ctypeBtn'), indicator=$('#openIndModalBtn');
    const previous=compare.compareDocumentPosition(indicator);
    const indicatorIndex=studioOrder('top').indexOf('#openIndModalBtn');
    for (let index=indicatorIndex;index>studioOrder('top').indexOf('#ctypeBtn');index--) {
      $('#chartSetBody').querySelector(`[data-studio-index="${index}"][data-studio-move="-1"]`).click();
    }
    check(compare.compareDocumentPosition(indicator)!==previous,'Real toolbar buttons were not moved');
    change(d=>d.studioTool==='#ctypeBtn',false);
    check(getComputedStyle(compare).display==='none','Top tool did not hide');
    activateCsTab('toolbar-left');
    change(d=>d.studioTool==='#drawTools [data-ltg=fib]',false);
    renderLeftTools();
    check($('#drawTools [data-ltg=fib]').hasAttribute('data-studio-hidden'),'Rebuilding the drawing bar lost the preference');
    activateCsTab('toolbar-right');
    change(d=>d.studioOption==='width','640');
    check(state.sideWidth===640,'Panel width did not update');
    change(d=>d.studioOption==='right',false);
    check($('#workspaceRail').hasAttribute('data-studio-hidden') && $('#studioSettings').hasAttribute('data-studio-recovery'),'Right rail cannot be recovered');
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
      check(dockTab()==='scan'&&!$('#dock').classList.contains('collapsed'),'Metrics shortcut did not open the live scanner');
      $('#studioData').click();
      check(csDialog.open&&activeCsTab==='venues','Data shortcut did not open live source settings');
      closeChartSettings(false);
    }
    check(document.documentElement.scrollWidth<=innerWidth,'Workspace overflows horizontally');
    document.documentElement.dataset.perfResult='PASS toolbar order and visibility, existing shortcuts, theme palette, cancel and save';
  } catch(error) { document.documentElement.dataset.perfResult='FAIL '+error.stack; }
})();

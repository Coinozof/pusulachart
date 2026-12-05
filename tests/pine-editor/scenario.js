(async()=>{
  const check=(pass,message)=>{if(!pass)throw Error(message);};
  const wait=async(condition,message)=>{
    for(let i=0;i<150;i++){
      if(condition()) return;
      await new Promise(resolve=>setTimeout(resolve,40));
    }
    throw Error(message);
  };
  try {
    await initialChartReady;
    const value=()=>$('[data-chart-indicator="pine:fixture-active"] .ind-value')?.textContent;
    const original=libraryItem('u_fixture').code;
    await wait(()=>value()==='Pine hatası','Existing invalid indicator did not expose an error');
    openPineEditor('u_fixture');
    const unsupported='//@version=6\nindicator("Tanı testi")\nplot(\n    ta.fictionalAverage(close))';
    pineSource.value=unsupported;
    $('#pineRun').click();
    check($('#pinelog').dataset.error==='true','Pine editor accepted unsupported code');
    check($('#pinelog').textContent.includes('Satır 4') && $('#pinelog').textContent.includes('ta.fictionalAverage'),
      'Pine editor did not name the failing command and line');
    check(pineSource.value.slice(pineSource.selectionStart,pineSource.selectionEnd).trim()==='ta.fictionalAverage(close))',
      'Pine editor did not select the failing line');
    check(libraryItem('u_fixture').code===original,'Invalid edit replaced the saved version');

    pineSource.value='//@version=6\nindicator("Tanı testi")\nplot(request.financial(syminfo.tickerid, "ROE", "FY"))';
    $('#pineApply').click();
    check($('#pinelog').textContent.includes('Pine veri kaynağı desteklenmiyor'),'Missing data API did not use a separate error');

    const fixed='//@version=6\nindicator("Tanı testi")\nplot(ta.ema(close, 3), "EMA")';
    pineSource.value=fixed;
    $('#pineApply').click();
    check($('#pinelog').dataset.error==='false' && libraryItem('u_fixture').code===fixed,'Corrected script did not save');
    await wait(()=>value()&&value()!=='Pine hatası','Chart did not show a value after repair');
    check(pineRunInst(state.lib.act.find(item=>item.uid==='fixture-active')).plots[0].v.some(Number.isFinite),
      'Corrected indicator did not calculate real values');
    document.documentElement.dataset.perfResult='PASS Pine diagnostics, source selection, save and chart recovery';
  } catch(error) {
    document.documentElement.dataset.perfResult='FAIL '+error.stack;
  }
})();

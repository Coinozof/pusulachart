(async()=>{
  const check=(ok,message)=>{if(!ok)throw Error(message);};
  const wait=async(test,message)=>{
    for(let i=0;i<200;i++){
      if(test())return;
      await new Promise(resolve=>setTimeout(resolve,40));
    }
    throw Error(message+' · '+$('#bt-status').textContent+' · '+$('#bt-file-status').textContent);
  };
  const openPanel=panel=>{
    if (innerWidth<768) {
      $('#mobilePineBtn').click();
      $('#mobilePineMenu [data-mobile-pine="'+panel+'"]').click();
    } else $('#workspaceRail [data-dock="'+panel+'"]').click();
  };
  const addFile=text=>{
    const data=new DataTransfer();
    data.items.add(new File([text],'backtest.json',{type:'application/json'}));
    $('#bt-report-file').files=data.files;
    $('#bt-report-file').dispatchEvent(new Event('change'));
  };
  try {
    await initialChartReady;
    if (archiveFixtureReloaded) {
      openPanel('journal');
      $('[data-j-view="backtest"]').click();
      await wait(()=>!$('#j-bt-repeat').disabled,'Archived report missing after full reload');
      check($('#j-bt-run').options.length===1,'Saving twice duplicated a journal report');
      check($('#j-list').textContent.includes('Arşiv işlemi'),'Archived trade table did not load');
      check(journalBacktestReport.record.package.data.external[0][1][0].c===65,
        'Saved external market data was replaced by the current source');
      $('#j-bt-repeat').click();
      await wait(()=>backtest.report?.imported&&btPanelOpen(),'Archived report did not rerun');
      check(backtest.report.package.runId===sessionStorage.getItem(archiveFixtureKey+'-id'),'Archive rerun changed report identity');
      check(backtest.report.trades[0].exitPrice===110,'Archive rerun used the current market');
      check($('#bt-file-status').textContent.includes('sonuç doğrulandı'),'Successful integrity verification was not reported');
      document.documentElement.dataset.perfResult='PASS Download, import integrity, archived trade detail, and offline rerun after reload';
      return;
    }
    openPanel('strat');
    $('#bt-from').value='2026-10-05';
    $('#bt-until').value='2026-10-05';
    $('#bt-run').click();
    await wait(()=>!$('#bt-save-report').disabled && !$('#bt-result').hidden,'Report packaging did not finish');
    const original=backtest.report;
    check(original.trades.length===1&&original.trades[0].exitPrice===110,'Expected external-data strategy trade did not fill');
    check(original.package.data.external.length===1,'External data was missing in the report');
    const actions=$('#bt-save-journal').getBoundingClientRect();
    check(actions.width>0 && actions.right<=innerWidth+1,'Report actions overflowed the test viewport');

    const files=[], originalURL=URL.createObjectURL, originalClick=HTMLAnchorElement.prototype.click;
    URL.createObjectURL=blob=>{if(/csv|json/.test(blob.type))files.push(blob); return originalURL(blob);};
    HTMLAnchorElement.prototype.click=function(){if(!this.download)return originalClick.call(this);};
    try { $('#bt-save-report').click(); $('#bt-export-csv').click(); }
    finally { URL.createObjectURL=originalURL; HTMLAnchorElement.prototype.click=originalClick; }
    check(files.length===2,'Report and CSV download handlers were not invoked');
    const json=await files[0].text(), csv=await files[1].text();
    check(csv.includes('Komisyon')&&csv.includes('Arşiv işlemi')&&csv.includes(original.package.dataId),'The CSV lost trade details or data identity');

    $('#bt-save-journal').click();
    await wait(()=>original.saved,'Browser archive did not save');
    const tampered=parseBacktestJSON(json);
    tampered.data.candles[0].c+=3;
    addFile(backtestJSON(tampered));
    await wait(()=>$('#bt-file-status').textContent.includes('doğrulaması başarısız'),'A modified dataset was accepted');

    const item=state.lib.user.find(row=>row.id==='u_report_fixture');
    item.code=archiveStrategy+'\n// değiştirilmiş';
    addFile(json);
    await wait(()=>$('#bt-file-status').textContent.includes('kütüphanede bulunamadı'),'A different local script version was accepted');
    item.code=archiveStrategy;
    addFile(json);
    await wait(()=>backtest.report?.imported,'Original report file did not reopen');
    check(backtest.report.package.resultId===original.package.resultId,'Report file changed the result identity');
    $('#bt-save-journal').click();
    await wait(()=>backtest.report.saved,'Imported report did not save');
    sessionStorage.setItem(archiveFixtureKey+'-id',original.package.runId);
    sessionStorage.setItem(archiveFixtureKey,'reload');
    location.reload();
  } catch(error) {
    document.documentElement.dataset.perfResult='FAIL '+error.stack;
  }
})();

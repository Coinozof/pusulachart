(async()=>{
  const check=(ok,message)=>{if(!ok) throw Error(message);};
  const wait=async(test,message)=>{
    for(let i=0;i<240;i++){
      if(test()) return;
      await new Promise(resolve=>setTimeout(resolve,40));
    }
    throw Error(message);
  };
  const select=(selector,value)=>{
    const el=$(selector);
    el.value=value;
    el.dispatchEvent(new Event('change',{bubbles:true}));
  };
  const symbols=()=>Array.from(document.querySelectorAll('#scanbody [data-scsym]'),row=>row.dataset.scsym);
  const csvs=[];
  const openRadar=()=>$(innerWidth<768?'.mob-btn[data-dock="scan"]':'.ricon[data-dock="scan"]').click();
  const calList=$('#calList');
  try {
    await initialChartReady;
    let calendarMode='source';
    const marketFetch=window.fetch;
    window.fetch=async(input,init)=>{
      const url=new URL(input);
      if(url.pathname==='/calendar' || url.host==='nfs.faireconomy.media') {
        if(calendarMode==='error') return new Response(null,{status:503});
        const rows=calendarMode==='empty'?[]:[
          {title:'US CPI data',date:'2026-12-04T12:00:00Z',country:'USD',impact:'High',forecast:'2%'},
          {title:'Euro area PMI',date:'2026-12-04T10:00:00Z',country:'EUR',impact:'Medium'}
        ];
        return Response.json(url.pathname==='/calendar'?{events:rows}:rows);
      }
      return marketFetch(input,init);
    };
    HTMLAnchorElement.prototype.click=function(){
      if(this.download?.startsWith('PusulaChart-Radar-')) {
        const entry={filename:this.download};
        csvs.push(entry);
        fetchBlob(this.href).then(text=>entry.text=text);
      }
    };
    const fetchBlob=url=>new Promise((resolve,reject)=>{
      const xhr=new XMLHttpRequest();
      xhr.open('GET',url);
      xhr.onload=()=>resolve(xhr.responseText);
      xhr.onerror=reject;
      xhr.send();
    });

    if(radarReloaded) {
      await loadCalendar();
      check($('#calCurSel').value==='USD' && $('#calImpSel').value==='high','Calendar filters did not persist');
      check(state.favLists.find(list=>list.id==='radar-destination').pairs.join(',')==='LINKUSDT,ETHUSDT,BTCUSDT','Transferred pair order did not persist');
      openRadar();
      $('#marketScanner summary').click();
      check(Array.from($('#scanPreset').options).some(option=>option.value==='Günlük hacim'),'Preset disappeared on reload');
      select('#scanPreset','Günlük hacim');
      check($('#scanFrame').value==='1G' && $('#scanF0threshold').value==='10','Saved settings were not restored on reload');
      sessionStorage.removeItem(radarFixtureKey);
      document.documentElement.dataset.perfResult='PASS Radar results, missing candles and volume, closed daily frame, CSV, watchlist transfer, calendar statuses, persisted filters';
      return;
    }

    openRadar();
    $('#marketScanner summary').click();
    select('#scanFavList','radar-source');
    select('#scanExchange','bn');
    select('#scanFrame','1G');
    select('#scanF0indicator','native:volume');
    select('#scanF0threshold','10');
    $('#scanPresetName').value='Günlük hacim';
    $('#scanSaveSet').click();
    check($('#scanPreset').value==='Günlük hacim','Preset save did not select the saved set');
    select('#scanF0threshold','22');
    check($('#scanPreset').value==='','Editing a preset did not expose it for reloading');
    select('#scanPreset','Günlük hacim');
    check($('#scanF0threshold').value==='10','Restored preset inherited changes made to the draft');

    $('#scanRun').click();
    await wait(()=>!$('#scanViews').hidden,'Scan did not finish');
    check(symbols().join(',')==='BTCUSDT,ETHUSDT,XRPUSDT','Radar did not use the expected closed daily candles');
    check(radarMarketRequests.some(item=>item.symbol==='ETHUSDT'&&item.interval==='1d') && curTf.k==='4s','Scan changed or reused the chart interval');
    check($('#scanStatus').textContent.includes('3/6 değerlendirildi'),'Radar report counted missing data as evaluations');
    check($('#scanbody [data-scsym="BTCUSDT"]').textContent.includes('Binance Spot'),'Radar did not show actual market source');
    const box=$('#marketScanner').getBoundingClientRect();
    for(const id of ['scanFrame','scanPresetName','scanAppend','scanExport']){
      const rect=$('#'+id).getBoundingClientRect();
      check(rect.width>0&&rect.left>=box.left-1&&rect.right<=box.right+1,id+' overflowed the Radar panel');
    }
    $('#scanExport').click();
    await wait(()=>csvs[0]?.text,'Match CSV did not download');
    check(csvs[0].text.includes('2026-12-04T00:00:00.000Z')&&csvs[0].text.includes('BTCUSDT')&&
      !csvs[0].text.includes('SOLUSDT'),'CSV has the wrong matches or closure time');

    $('#scanMissing').click();
    check(symbols().join(',')==='ADAUSDT,BNBUSDT,SOLUSDT','Missing symbols did not appear in their own view');
    check($('#scanbody').textContent.includes('En az iki kapanmış mum'),'Missing history had no reason');
    check($('#scanbody').textContent.includes('seçili çıktısı için veri yetersiz'),'Missing volume was counted as zero');
    check($('#scanbody').textContent.includes('Mum verisi alınamadı'),'Failed requests had no reason');
    check($('#scanTransfer').hidden,'Missing results could be transferred');
    $('#scanExport').click();
    await wait(()=>csvs[1]?.text,'Missing-data CSV did not download');
    check(csvs[1].text.includes('Eksik veri nedeni') && csvs[1].text.includes('SOLUSDT') && !csvs[1].text.includes('ETHUSDT'),'Missing-data export used the wrong result view');

    $('#scanMatches').click();
    $('#scanbody [data-scsym="XRPUSDT"] input').click();
    select('#scanDestination','radar-destination');
    $('#scanAppend').click();
    check($('#scanTransferMsg').textContent.includes('1 eklendi') && $('#scanTransferMsg').textContent.includes('1 zaten listede'),'Transfer did not respect the selection or duplicates');
    $('#scanAppend').click();
    check($('#scanTransferMsg').textContent.includes('0 eklendi'),'Retry appended duplicates');

    $('#scanAdd').click();
    select('#scanF1indicator','native:volume');
    select('#scanF1threshold','100');
    check($('#scanViews').hidden,'Changing the filters left transferable results visible');
    $('#scanRun').click();
    await wait(()=>!$('#scanViews').hidden,'Combined scan did not finish');
    check($('#scanMatches').textContent.includes('(0)'), 'Open candles or unmatched filters produced false matches');

    await loadCalendar();
    $(innerWidth<768?'[data-mtab="news"]':'#btnCal').click();
    check(calList.textContent.includes('US TÜFE data') && !$('#card-cal').classList.contains('hidden'),'Verified calendar event did not render');
    select('#calCurSel','USD');
    select('#calImpSel','high');
    check(calList.querySelectorAll('[data-cbell]').length===1,'Calendar filters did not update results');
    calendarMode='error';
    await loadCalendar();
    check(calList.textContent.includes('Son alınan etkinlikler') && calList.querySelectorAll('[data-cbell]').length===1,'Failed refresh replaced verified events');
    calendarMode='empty';
    await loadCalendar();
    check(calList.textContent.includes('Seçili filtrelere uyan etkinlik yok') && !calList.querySelector('[data-cbell]'),'Empty calendar introduced demo events');
    sessionStorage.setItem(radarFixtureKey,'yes');
    location.reload();
  } catch(error) {
    document.documentElement.dataset.perfResult='FAIL '+error.stack;
  }
})();

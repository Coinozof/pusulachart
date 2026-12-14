(async()=>{
  const check=(ok,message)=>{ if (!ok) throw Error(message); };
  const waitFor=async predicate=>{
    for(let i=0;i<200;i++){
      if(predicate()) return;
      await new Promise(resolve=>setTimeout(resolve,10));
    }
    throw Error('Timeout waiting for research results: '+$('#researchStatus').textContent);
  };
  try {
    await initialChartReady;
    const original=curSym.s, dialog=$('#researchCenter'), pair=$('#researchPair');
    const result=$('#researchResult'), status=$('#researchStatus'), plot=$('#researchPlot');
    const day=86400000, end=Date.UTC(2025,0,1);
    const fetchFixture=window.fetch;
    let release;
    window.fetch=async(input,options)=>{
      const query=new URL(input).searchParams;
      if(query.get('interval')!=='1d'||!query.has('startTime')) return fetchFixture(input,options);
      const start=Number(query.get('startTime')), count=Number(query.get('limit'));
      const symbol=query.get('symbol');
      if(symbol==='EMPTYUSDT') return Response.json([]);
      if(symbol==='FAILUSDT') throw Error('offline');
      if(symbol==='SLOWUSDT') await new Promise(resolve=>{release=resolve;});
      if(symbol==='ETHUSDT' && (start!==end-7*day || +query.get('endTime')!==end-1)) return Response.json([]);
      const data=Array.from({length:count},(_,i)=>{
        const t=start+i*day, c=symbol==='ETHUSDT' ? 100+i : 25;
        return [t,c,c,c,c,1,t+day-1];
      });
      if(symbol==='ETHUSDT'){
        data[3][4]=null;
        data[4][6]=end+day;
        data.push(data[0],[end,200,200,200,200,1,end+day-1]);
      }
      return Response.json(data);
    };
    const shortcut = innerWidth<=767 ? $('#pcMobResearchBtn') : $('#studioResearch');
    const box = shortcut.getBoundingClientRect();
    check(box.width>0 && box.left>=0 && box.right<=innerWidth,'Research shortcut outside viewport');
    check(shortcut.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)),'Research shortcut obstructed');
    check(shortcut.getAttribute('aria-label')==='Piyasa Analizi' && shortcut.getAttribute('aria-controls')===dialog.id,'Incorrect shortcut label or target');
    shortcut.click();
    check(dialog.open && !$('#referenceMetrics').open,'Shortcut should open research directly');
    await waitFor(()=>!result.hidden);
    $('#researchClose').click();
    if(innerWidth<=767){
      $('#pcMobToolsMidBtn').click();
      $('[data-mtool5=research]').click();
    } else {
      $('#studioMetrics').click();
      $('#researchOpen').click();
      check(!$('#referenceMetrics').open,'Metrics dialog still open');
    }
    check(dialog.open,'Dialog did not open');
    await waitFor(()=>!result.hidden);
    check($('#researchCoverage').textContent==='30 / 30 gün','Default coverage');
    check(!$('#researchLine').getAttribute('d').includes('NaN'),'Flat series');
    const submit=symbol=>{
      pair.value=symbol;
      $('#researchEnd').value='2024-12-31';
      $('#researchDays').value='7';
      $('#researchForm').requestSubmit();
    };
    submit('slowusdt');
    await waitFor(()=>!!release);
    submit('eth/usdt');
    await waitFor(()=>!result.hidden);
    release();
    await new Promise(resolve=>setTimeout(resolve,40));
    check($('#researchSymbol').textContent==='ETHUSDT','Stale result');
    check($('#researchCoverage').textContent==='5 / 7 gün','Missing or duplicate days counted');
    check($('#researchLine').getAttribute('d').split('M').length===3,'Gap was connected');
    check($('#researchRows').rows.length===7 && $('#researchPrice').textContent==='106','Wrong closing day');
    const press=key=>plot.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
    press('Home');
    check($('#researchPrice').textContent==='100','Keyboard navigation');
    press('End');press('ArrowLeft');press('ArrowLeft');
    check($('#researchPrice').textContent==='Kayıt yok','Missing record filled');
    $('#researchResult details').open=true;
    const rect=dialog.getBoundingClientRect(), body=$('.modal-body',dialog);
    check(rect.left>=0 && rect.right<=innerWidth && rect.bottom<=innerHeight && body.scrollWidth<=body.clientWidth+1,'Viewport overflow');
    submit('??');
    check(result.hidden && status.hasAttribute('data-error'),'Invalid pair not rejected');
    submit('EMPTYUSDT');
    await waitFor(()=>status.textContent.includes('bulunamadı'));
    submit('FAILUSDT');
    await waitFor(()=>status.textContent.includes('alınamadı'));
    $('#researchClose').click();
    check(!dialog.open && curSym.s===original,'Main chart changed');
    document.documentElement.dataset.perfResult='PASS research center';
  } catch(error) {
    document.documentElement.dataset.perfResult='FAIL '+error.stack;
  }
})();

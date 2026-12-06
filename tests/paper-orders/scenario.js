(async()=>{
  const check=(ok,message)=>{if(!ok) throw Error(message);};
  const wait=async(test,message)=>{
    for(let i=0;i<180;i++){
      if(test()) return;
      await new Promise(resolve=>setTimeout(resolve,35));
    }
    throw Error(message);
  };
  const field=(id,value)=>{
    const el=$('#paper'+id);
    el.value=value;
    el.dispatchEvent(new Event('input',{bubbles:true}));
  };
  const paperRows=()=>state.journal.filter(row=>row.source==='paper');
  const openPositions=()=>{
    if(innerWidth<768) {
      $('#mobilePineBtn').click();
      $('[data-mobile-pine="position"]').click();
    } else $('[data-dock="position"]').click();
  };
  const fixtureBar=(i,o,h,l,c,confirmed=true)=>({t:paperTestStart+i*paperTestStep,o,h,l,c,v:12,
    closeTime:paperTestStart+(i+1)*paperTestStep,confirmed});
  const chart=(rows,time)=>{
    paperTestNow=time;
    bars=rows;
    marketReceivedAt=time;
    marketFeedOnline=true;
    updateTradeJournal();
    renderDock();
  };
  try {
    await initialChartReady;
    check(marketFeedOnline&&curTf.k==='5d','Fixture chart did not load');
    if(paperFixtureReloaded) {
      check(paperRows().length===3 && paperRows().filter(row=>row.status==='closed').length===2,'Journal did not persist or contains duplicate fills');
      openPositions();
      check($('#paperOrders').textContent.includes('işlem kaydı yok'),'Closed positions reappeared after reload');
      $('#paperJournal').click();
      check($('#j-list').textContent.includes('İptal') && $('#j-list').textContent.includes('Komisyon'),'Order history did not survive reload');
      const period=journalTotals(paperRows(),'day',state.set.tz);
      check(period.length===1 && period[0].count===2 && Math.abs(period[0].net+18.42)<0.001,'Dashboard counted cancellations or misreported net P&L');
      sessionStorage.removeItem(paperFixtureKey);
      document.documentElement.dataset.perfResult='PASS Chart entry, market and limit orders, confirmed fills, open and closed net P&L, cancellation, Replay guard, persisted journal';
      return;
    }

    openPositions();
    check(dockTab()==='position' && !$('#dock').classList.contains('collapsed'),'Positions did not open from the toolbar');
    $('#paperNew').click();
    check($('#paperTicket').open,'New order button did not open the ticket');
    $('#paperTicketCancel').click();

    openContextMenu(40,100,null,95);
    const contextButton=[...document.querySelectorAll('#ctxMenu button')].find(button=>button.textContent.includes('Deneme emri'));
    contextButton.click();
    check($('#paperTicket').open&&$('#paperType').value==='limit'&&+$('#paperPrice').value===95,'Chart context quote was not copied to the order ticket');
    const dialog=$('#paperTicket').getBoundingClientRect(), submit=$('#paperSubmit').getBoundingClientRect();
    check(dialog.left>=0&&dialog.right<=innerWidth&&submit.right<=dialog.right,'Ticket controls overflow on this viewport');
    field('Qty',2);field('Stop',90);field('Target',110);field('Fee',1);
    $('#paperSubmit').click();
    check(paperRows()[0].status==='pending'&&!$('#paperTicket').open,'Limit order was not placed');
    const chartLabels=[];
    const fillText=ctx.fillText;
    ctx.fillText=function(...args){chartLabels.push(args[0]);return fillText.apply(this,args);};
    try { draw(); }
    finally { ctx.fillText=fillText; }
    check(chartLabels.includes('Limit LONG'),'Pending order level was not drawn on the chart');
    const initial=fixtureBar(0,100,125,80,100);
    chart([initial,fixtureBar(1,100,105,94,104,false)],paperTestStart+paperTestStep+30_000);
    check(paperRows()[0].status==='pending','Unconfirmed candle or placement range filled the order');
    const filled=fixtureBar(1,100,105,94,104);
    chart([initial,filled,fixtureBar(2,104,104,104,104,false)],paperTestStart+2*paperTestStep+45_000);
    const long=paperRows()[0];
    check(long.entry===95&&long.status==='open','Confirmed limit entry price was wrong');
    check(Math.abs(paperOpenPnl(long,paperTradeMark(long))-14.02)<0.001,'Open P&L did not include both fees');
    $('#paperOrders [data-paper-action="close"]').click();
    check(long.status==='closed'&&Math.abs(long.pnl-14.02)<0.001,'Manual close used the wrong price or net P&L');

    await wait(()=>document.querySelector('#chartStatusRow [data-bs="sell"]'),'Chart sell button did not render');
    $('#chartStatusRow [data-bs="sell"]').click();
    check($('#paperType').value==='market'&&$('#paperSide').value==='SHORT','Chart sell did not open a short market ticket');
    field('Stop',111);field('Target',90);
    $('#paperSubmit').click();
    const short=paperRows()[0];
    check(short.status==='open'&&short.entry===104,'Market entry did not use the current price');
    const placement=fixtureBar(2,104,140,80,104);
    const gapped=fixtureBar(3,118,122,108,117);
    chart([initial,filled,placement,{...gapped,confirmed:false}],paperTestStart+3*paperTestStep+60_000);
    check(short.status==='open','Stop used the order candle or an unconfirmed future candle');
    chart([initial,filled,placement,gapped,fixtureBar(4,117,117,117,117,false)],paperTestStart+4*paperTestStep+50_000);
    check(short.reason==='stop'&&short.exit===118&&Math.abs(short.pnl+32.44)<0.001,'Short gap stop used a price unavailable at the open');

    $('#paperNew').click();
    field('Side','LONG');field('Type','limit');field('Price',90);
    $('#paperSubmit').click();
    $('#paperOrders [data-paper-action="cancel"]').click();
    check(paperRows()[0].status==='cancelled'&&paperRows()[0].pnl===undefined,'Cancellation created a realised result');
    replay.active=true;
    $('#paperNew').click();
    check($('#paperSubmit').disabled&&$('#paperFormStatus').textContent.includes('Replay'),'Replay allowed an order');
    $('#paperTicketCancel').click();
    replay.active=false;

    const otherMarket={id:'paper-other',sym:'ETHUSDT',tf:'5d',quote:'USDT',feed:'bn'};
    const other=makePaperTrade({kind:'limit',side:'LONG',qty:1,feeRate:0,price:95,stop:90,target:110},
      otherMarket,initial,curTf,paperTestStart+1000);
    const projection={source:'projection',status:'pending',sym:'ETHUSDT',tf:'5d',quote:'USDT',
      side:'LONG',entry:95,stop:90,target:110,qty:1,anchor:initial.t};
    const provider=window.mockMarketKlines;
    window.mockMarketKlines=url=>{
      if(url.searchParams.get('symbol')!=='ETHUSDT') return provider(url);
      const gap=fixtureBar(2,85,88,82,84);
      return Response.json([initial,filled,gap].map(bar=>[bar.t,bar.o,bar.h,bar.l,bar.c,bar.v,bar.closeTime-1,0,0,4]));
    };
    state.journal.push(other,projection);
    journalNextScan=0;
    await journalScanOtherMarkets([other,projection]);
    check(other.reason==='stop' && other.exit===85 && projection.reason==='stop' && projection.exit===85,
      'Off-chart tracking failed for a paper order or an existing Long/Short drawing');
    check(curSym.s==='BTCUSDT','Background tracking changed the selected chart');
    state.journal=state.journal.filter(row=>row!==other && row!==projection);
    saveState();
    window.mockMarketKlines=provider;

    $('#paperJournal').click();
    check($('#j-list').textContent.includes('Deneme') && $('#j-list').textContent.includes('Komisyon'),'Closed orders did not reach the Simülasyon journal');
    $('[data-j-view="projection"]').click();
    check(!$('#j-list').textContent.includes('Deneme'),'Paper rows appeared as projection drawings');
    sessionStorage.setItem(paperFixtureKey,'reload');
    location.reload();
  } catch(error) {document.documentElement.dataset.perfResult='FAIL '+error.stack;}
})();

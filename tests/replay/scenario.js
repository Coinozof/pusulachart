(async()=>{
  const check=(ok,message)=>{if(!ok)throw Error(message);};
  const wait=async(test,message)=>{
    for(let i=0;i<180;i++){
      if(test())return;
      await new Promise(resolve=>setTimeout(resolve,40));
    }
    throw Error(message);
  };
  const target=replayFixtureStart+replayTargetIndex*fixtureStep;
  const firstLoaded=replayFixtureStart+8*fixtureStep;
  const number=title=>pineRunInst(state.lib.act.find(study=>study.uid==='replay-fixture'))?.plots
    .find(plot=>plot.title===title)?.v.at(-1);
  try {
    await initialChartReady;
    if(replayFixtureRestored){
      check(replay.active && !replay.playing && !replay.picking,'Saved replay was not restored in pause');
      check(bars.at(-1)?.t===target,'Saved exact playback candle was lost');
      check(replay.full[0].t===firstLoaded,'Indicator warmup baseline changed on reload');
      check($('#rpSpeed').value==='320','Saved speed was lost');
      check(!perfSockets.some(s=>s.url.includes('btcusdt@kline_4h')),'Live candle feed started during restored replay');
      await wait(()=>number('Daily')===1001,'Restored MTF value changed');
      $('#rpExitBtn').click();
      await wait(()=>!isLoading&&!replay.active&&bars.at(-1)?.c===9000,'Live chart did not reload on exit');
      check(!localStorage.getItem('pusulachart-replay-v1'),'Exit retained the saved replay session');
      document.documentElement.dataset.perfResult='PASS Replay seek, history pages, MTF visibility, session reload, live return';
      return;
    }
    $('#replayBtn').click();
    check(replay.picking && replay.full.at(-1).c===178,'The forming candle entered the playback timeline');
    const toolbar=$('#replayBar').getBoundingClientRect();
    check(toolbar.width>0 && toolbar.left>=0 && toolbar.right<=innerWidth+1,'Replay controls overflowed the screen');
    $('#rpDateBtn').click();
    check($('#rpDateDialog').open,'Date picker did not open');
    const time=tzP(target,'Europe/Istanbul'), pad=n=>String(n).padStart(2,'0');
    $('#rpDateInput').value=[time.y,pad(time.mo),pad(time.d)].join('-');
    $('#rpTimeInput').value=pad(time.h)+':'+pad(time.mi);
    $('#rpDateForm button[type=submit]').click();
    await wait(()=>replay.idx>=0&&!$('#rpDateDialog').open,'Replay could not load the date');
    check(curTf.k==='4s' && bars.at(-1).t===target,'Date sought the wrong candle or changed the interval');
    check(replayFixtureCalls.filter(call=>call.frame==='4h'&&Number.isFinite(call.before)).length>=2,'Older candle pages were not requested');
    check(number('Clock')===target+fixtureStep,'Pine used the wall clock during replay');
    await wait(()=>number('Daily')===1001,'An unfinished daily candle leaked into the replay');
    const secondary={symbol:'BTCUSDT',tf:'1G'};
    await wait(()=>readSplitBars(secondary).length>0,'Same-cutoff preview data was not loaded');
    check(readSplitBars(secondary).every(row=>row.closeTime<=target+fixtureStep),'Secondary chart exposed future candles');
    $('#rpNextBtn').click();
    check(bars.at(-1).t===target+fixtureStep,'Forward control skipped a candle');
    check(number('Daily')===1001,'Forward control exposed the incomplete daily candle');
    $('#rpPrevBtn').click();
    check(bars.at(-1).t===target,'Back control skipped the prior candle');
    check(number('Daily')===1001,'Rewind retained a later indicator result');
    $('#rpSpeed').value='60';
    $('#rpSpeed').dispatchEvent(new Event('change'));
    $('#rpPlayBtn').click();
    await wait(()=>bars.at(-1).t>target,'Autoplay did not advance');
    $('#rpPlayBtn').click();
    check(!replay.playing,'Pause did not stop autoplay');
    while (bars.at(-1).t>target) $('#rpPrevBtn').click();
    $('#rpSpeed').value='320';
    $('#rpSpeed').dispatchEvent(new Event('change'));
    const saved=JSON.parse(localStorage.getItem('pusulachart-replay-v1'));
    check(saved.cursor===target && saved.first===firstLoaded,'Exact date or warmup baseline was not saved');
    sessionStorage.setItem(replayFixtureTag,'restored');
    location.reload();
  } catch(error) {
    document.documentElement.dataset.perfResult='FAIL '+error.stack;
  }
})();

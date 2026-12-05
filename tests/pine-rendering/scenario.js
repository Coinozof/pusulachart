(async()=>{
  const check=(condition,message)=>{if(!condition) throw Error(message);};
  try {
    await initialChartReady;
    const fixture=pineRenderingFixture(PinePaint,pinePaneRange);
    const {calls,indexReads,pixels,range}=fixture;
    check(calls.fillText===4,'Projected boxes outside the pane issued text draws or an edge box was lost');
    check(calls.stroke===53,'An offscreen line was stroked or a visible candle was lost');
    check(indexReads<350,'Indicator panes scanned the full candle history');
    check(pixels.some(value=>value!==0),'The visible pane was blank');
    check(range[0]<=65&&range[1]>=140,'Visible range omitted applicable Pine series');
    const candles=[{i:10,c:30},{i:10,c:33},{i:12,c:40}];
    check(pineCandleAt(candles,10)?.c===33 && !pineCandleAt(candles,11),'Duplicate or missing candle lookup changed');

    const originalClear=cursorInk.clearRect;
    let clears=0;
    cursorInk.clearRect=function(){clears++;return originalClear.apply(this,arguments);};
    mouse=null;
    draw(); draw();
    check(clears===0&&!cursorHasInk,'Idle cursor canvas was cleared again');
    touchTracking=true;
    mouse={x:L.pw*.45,y:L.mainH*.45};
    draw();
    check(cursorHasInk,'A moving cursor did not render');
    const x=Math.round(xOf(chartIndexAtX(mouse.x)))+L.ox, y=Math.floor(mouse.y);
    const dpr=window.devicePixelRatio||1;
    const readCursor=()=>cursorInk.getImageData(Math.floor(x*dpr)-2,Math.floor(y*dpr)-6,5,13).data;
    check(readCursor().some((value,i)=>i%4===3&&value>0),'The crosshair did not paint visible pixels');
    mouse=null;
    draw(); draw();
    check(clears===1&&!cursorHasInk&&readCursor().every(value=>value===0),'The previous cursor was not cleared exactly once');
    document.documentElement.dataset.perfResult='PASS '+JSON.stringify({calls,indexReads,cursorClears:clears});
  } catch(error) { document.documentElement.dataset.perfResult='FAIL '+error.stack; }
})();

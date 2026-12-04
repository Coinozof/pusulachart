window.perfClock=performance.now();
window.perfSockets=[];
const steps={'5m':3e5,'30m':18e5,'4h':144e5,'1d':864e5};
const fixtureNow=Date.now();
const makeBars=step=>Array.from({length:1000},(_,i)=>{
  const open=54000+i*.7+Math.sin(i/12)*625+Math.cos(i/36)*950, close=open+Math.sin(i)*77;
  const time=Math.floor(fixtureNow/step)*step-(999-i)*step;
  return [time,open,Math.max(open,close)+48,Math.min(open,close)-44,close,12,time+step-1,0,0,6];
});
const bars=makeBars(steps['4h']);
const fixtures=new Map([['4h',bars]]);
window.mockBars=bars;
window.fetch=async(input)=>{
  const u=new URL(input);
  if(u.pathname.endsWith('/klines')) {
    if (window.mockMarketKlines) return window.mockMarketKlines(u);
    if(u.searchParams.get('symbol')==='BTCUSDT' && +u.searchParams.get('limit')===1000) await new Promise(r=>setTimeout(r,80));
    const limit=+u.searchParams.get('limit')||1000;
    const frame=u.searchParams.get('interval');
    if(!fixtures.has(frame)) fixtures.set(frame,makeBars(steps[frame]||steps['4h']));
    return Response.json(fixtures.get(frame).slice(-limit));
  }
  if(u.pathname.endsWith('/openInterestHist')) {
    const sample=steps[u.searchParams.get('period')]||steps['5m'];
    const after=Math.max(+(u.searchParams.get('startTime')||0),fixtureNow-29*864e5);
    const before=Math.min(+(u.searchParams.get('endTime')||fixtureNow),fixtureNow);
    const symbol=u.searchParams.get('symbol'), pair=u.searchParams.get('pair');
    const rows=[];
    for(let t=Math.ceil(after/sample)*sample;t<=before;t+=sample){
      rows.push({symbol,pair,timestamp:t,sumOpenInterest:String(105000+Math.sin(t/144e6)*4000)});
    }
    return Response.json(rows.slice(-+(u.searchParams.get('limit')||500)));
  }
  if(u.pathname.endsWith('/openInterest')) return Response.json({symbol:u.searchParams.get('symbol'),openInterest:100000,time:fixtureNow});
  if(u.host==='data.binance.vision') return new Response(null,{status:404});
  return Response.json(u.pathname.endsWith('/ping')?{ok:true}:{});
};
WebSocket=class {
  constructor(url){this.url=url; window.perfSockets.push(this);setTimeout(()=>this.onopen?.(),1);}
  close(){}
};
HTMLCanvasElement.prototype.setPointerCapture=function(){};
if(new URL(location.href).searchParams.has('fallback')) window.Worker=undefined;
const idList=['p_czf_makine_rbb_vwap','p_open_interest','k_sma','k_rsi'];
if (window.seedBenchmarkState!==false) localStorage.setItem('pusula_terminal_v5',JSON.stringify({symKey:'BTCUSDT',tfKey:'4s',sideOpen:false,favLists:[],flowVenues:['binance'],
  ind:{czf:false,arsiMtf:false}, lib:{act:idList.map(id=>({id,uid:id,inputs:{}}))}}));

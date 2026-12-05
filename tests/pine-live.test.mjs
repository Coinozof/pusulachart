import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createContext,runInContext} from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const context=createContext({});
runInContext(html.slice(html.indexOf('var PusulaPine'),html.indexOf('/* ===== Gösterge kataloğu:')),context);
const {run}=context.PusulaPine;
const hour=3600e3;
const start=Date.UTC(2026,11,5);
const bar=(i,c=100,h=c+2,l=c-2)=>({t:start+i*hour,closeTime:start+(i+1)*hour,o:c,h,l,c,v:i+5});
const plot=(out,title)=>Array.from(out.plots.find(entry=>entry.title===title).v);

test('open candle changes invalidate derived values and do not commit a temporary Pine signal',()=>{
  const code=`//@version=6
indicator("Rollback")
var int persistent = 0
if close > 115
    persistent += 1
    alert("Close only", alert.freq_once_per_bar_close)
plot(persistent, "Persistent")
plot(ta.atr(1), "ATR")
plotshape(barstate.isconfirmed and close > 115, "Signal")`;
  const rows=[bar(0),bar(1,105),bar(2,120,125,100)];
  const simulate=lastConfirmed=>run(code,rows,{tf:'60',lastConfirmed});
  const peak=simulate(false);
  assert.deepEqual(plot(peak,'ATR'),[4,7,25]);
  assert.deepEqual(plot(peak,'Persistent'),[0,0,1]);
  assert.equal(peak.shapes.length,0);
  assert.equal(peak.alerts.length,0);
  rows[2]=bar(2,110,113,100);
  const retraced=simulate(false);
  assert.deepEqual(plot(retraced,'ATR'),[4,7,13]);
  assert.deepEqual(plot(retraced,'Persistent'),[0,0,0]);
  rows[2]=bar(2,121,125,100);
  const closed=simulate(true);
  assert.deepEqual(Array.from(closed.shapes,entry=>entry.i),[2]);
  assert.deepEqual(Array.from(closed.alerts,entry=>entry.message),['Close only']);
  rows.push(bar(3,124));
  const next=simulate(false);
  assert.deepEqual(plot(next,'ATR'),[4,7,25,5]);
  assert.deepEqual(Array.from(next.alerts,entry=>entry.i),[2]);
  const afterReload=run(code,structuredClone(rows),{tf:'60',lastConfirmed:false});
  assert.deepEqual(structuredClone(next),structuredClone(afterReload));
});

test('historical, opening, later and closing updates have distinct barstate flags in both engines',()=>{
  const code=`//@version=6
indicator("Bar state")
plot((barstate.ishistory ? 1 : 0) + (barstate.isrealtime ? 2 : 0) + (barstate.isnew ? 4 : 0) + (barstate.isconfirmed ? 8 : 0) + (barstate.islastconfirmedhistory ? 16 : 0), "Flags")`;
  const rows=[bar(0),bar(1),bar(2)];
  for(const compatV6 of [false,true]){
    const flags=options=>plot(run(code,rows,{tf:'60',compatV6,...options}),'Flags');
    assert.deepEqual(flags({lastConfirmed:false,firstUpdate:true}),[13,29,6]);
    assert.deepEqual(flags({lastConfirmed:false}),[13,29,2]);
    assert.deepEqual(flags({lastConfirmed:true,realtimeClose:rows[2].t}),[13,29,10]);
    assert.deepEqual(flags({lastConfirmed:true}),[13,13,29]);
  }
});

test('live gaps_on and historical merges never substitute an explicitly open external candle',()=>{
  const code=`//@version=6
indicator("Live HTF")
plot(request.security("TEST:SOURCE", "120", close, gaps=barmerge.gaps_on), "Confirmed")
plot(request.security("TEST:SOURCE", "120", close), "Continuous")`;
  const rows=Array.from({length:5},(_,i)=>bar(i));
  const feed=[
    {...bar(0,10),closeTime:start+2*hour,confirmed:true},
    {...bar(2,20),closeTime:start+4*hour,confirmed:false},
    {...bar(4,35),closeTime:start+6*hour,confirmed:false}
  ];
  const values=options=>run(code,rows,{tf:'60',sym:'TEST:CHART',ext:()=>feed,...options});
  const live=values({lastConfirmed:false,nowMs:start+4.5*hour});
  assert.deepEqual(plot(live,'Confirmed'),[NaN,10,NaN,NaN,NaN]);
  assert.deepEqual(plot(live,'Continuous'),[NaN,10,10,10,35]);
  feed[1]={...feed[1],confirmed:true};
  const reloaded=values({lastConfirmed:true});
  assert.deepEqual(plot(reloaded,'Confirmed'),[NaN,10,NaN,20,NaN]);
  assert.deepEqual(plot(reloaded,'Continuous'),[NaN,10,10,20,20]);
});

test('session time respects weekday, exchange timezone and shortened provider closes',()=>{
  const code=`//@version=6
indicator("Sessions")
plot(time("", "0930-1600:23456", "America/New_York"), "In session")
plot(time_close, "Close")
plot(time_close[1], "Prior close")
plot(time("", "1800-1700:23456", "America/New_York"), "Overnight")`;
  const dates=[
    [Date.UTC(2026,10,27,17,30),Date.UTC(2026,10,27,18)],
    [Date.UTC(2026,10,28,15),Date.UTC(2026,10,28,16)],
    [Date.UTC(2026,10,29,23),Date.UTC(2026,10,30,0)],
    [Date.UTC(2026,10,30,14,30),Date.UTC(2026,10,30,15,30)]
  ];
  // Saturday is present in this synthetic input to verify the explicit weekday filter.
  const rows=dates.map(([t,closeTime],i)=>({...bar(i),t,closeTime}));
  const out=run(code,rows,{tf:'60',lastConfirmed:true});
  assert.deepEqual(plot(out,'In session'),[dates[0][0],NaN,NaN,dates[3][0]]);
  assert.deepEqual(plot(out,'Close'),dates.map(item=>item[1]));
  assert.deepEqual(plot(out,'Prior close'),[NaN,...dates.slice(0,-1).map(item=>item[1])]);
  assert.deepEqual(plot(out,'Overnight'),[dates[0][0],NaN,dates[2][0],dates[3][0]]);
  const withoutWeekend=run(code,[rows[0],rows[3]],{tf:'60',lastConfirmed:true});
  assert.deepEqual(plot(withoutWeekend,'Prior close'),[NaN,dates[0][1]]);
});

test('strategies default to evaluating the script at close and distinguish order fills from intents',()=>{
  const template=(options='')=>`//@version=6
strategy("Close strategy"${options})
if close > 105
    strategy.entry("Long", strategy.long)
plot(close, "Signal input")`;
  const rows=[bar(0),bar(1,110)];
  const opts={tf:'60',lastConfirmed:false};
  const open=run(template(),rows,opts);
  assert.deepEqual(plot(open,'Signal input'),[100]);
  assert.equal(open.orderAlerts.length,0);
  const first=run(template(),[bar(0,110)],opts);
  assert.equal(first.meta.kind,'strategy');
  assert.equal(first.orderAlerts.length,0);
  const tick=run(template(', calc_on_every_tick=true'),rows,opts);
  assert.deepEqual(plot(tick,'Signal input'),[100,110]);
  assert.equal(tick.orderAlerts[0].pending,true);
  const closed=run(template(),rows,{...opts,lastConfirmed:true});
  assert.equal(closed.orderAlerts[0].pending,true);
  rows.push(bar(2,99));
  const filled=run(template(),rows,opts);
  assert.equal(filled.orderAlerts[0].i,2);
  assert.equal(filled.orderAlerts[0].price,99);
  assert.equal(filled.orderAlerts[0].pending,undefined);
});

test('reports varip explicitly because intrabar persistence cannot be reconstructed from candle snapshots',()=>{
  const out=run('//@version=6\nindicator("Ticks")\nvarip int ticks = 0\nplot(ticks)',[bar(0)]);
  assert.deepEqual(structuredClone(out.diagnostic),{feature:'varip',line:3,kind:'unsupported'});
});

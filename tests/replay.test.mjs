import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createContext,runInContext} from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const context=createContext({});
runInContext(html.slice(html.indexOf('var PusulaPine'),html.indexOf('/* ===== Gösterge kataloğu:')),context);
const {run}=context.PusulaPine;
const minute=60000;
const start=Date.UTC(2026,9,12);
const row=(offset,span,c,props={})=>({
  t:start+offset*minute,closeTime:start+(offset+span)*minute,o:c,h:c,l:c,c,v:1,...props
});
const values=(out,name)=>Array.from(out.plots.find(entry=>entry.title===name).v);

test('replay gates both higher-timeframe merge modes at each source close and uses the replay clock',()=>{
  const code=`//@version=6
indicator("Replay lookahead")
plot(request.security("TEST:EXTERNAL", "60", close, lookahead=barmerge.lookahead_on), "Lookahead")
plot(request.security("TEST:EXTERNAL", "60", close, gaps=barmerge.gaps_on), "Gaps")
plot(request.security("TEST:EXTERNAL", "60", last_bar_index), "Source index")
plot(timenow, "Clock")`;
  const chart=Array.from({length:6},(_,i)=>row(30*i,30,100+i));
  const feed=[row(0,60,10),row(60,60,50),row(120,60,190)];
  const simulate=(count,compatV6)=>{
    const cutoff=chart[count-1].closeTime;
    return run(code,chart.slice(0,count),{compatV6,tf:'30',sym:'TEST:CHART',
      lastConfirmed:true,nowMs:cutoff,replayUntil:cutoff,ext:()=>feed});
  };
  for(const compatV6 of [false,true]){
    const first=simulate(3,compatV6), next=simulate(4,compatV6);
    assert.deepEqual(values(first,'Lookahead'),[NaN,10,10]);
    assert.deepEqual(values(first,'Gaps'),[NaN,10,NaN]);
    assert.deepEqual(values(first,'Source index'),[NaN,0,0]);
    assert.deepEqual(values(first,'Clock'),Array(3).fill(chart[2].closeTime));
    assert.deepEqual(values(next,'Lookahead'),[NaN,10,10,50]);
    assert.deepEqual(values(next,'Gaps'),[NaN,10,NaN,50]);
    assert.deepEqual(structuredClone(simulate(3,compatV6)),structuredClone(first));
  }
  const ordinary=run(code,chart,{tf:'30',sym:'TEST:CHART',ext:()=>feed});
  assert.deepEqual(values(ordinary,'Lookahead'),[10,10,50,50,190,190]);
});

test('replay omits future and unconfirmed lower candles and delays samples published after the close',()=>{
  const code=`//@version=6
indicator("Replay data eligibility")
plot(array.size(request.security_lower_tf("TEST:EXTERNAL", "15", close)), "Intrabars")
plot(request.security("TEST:LATE", "30", close), "Delayed")`;
  const chart=[row(0,30,100),row(30,30,101)];
  const lower=[row(0,15,11),row(15,15,12,{confirmed:false}),row(30,15,21),row(45,15,22),row(60,15,999)];
  const late=[row(0,30,9,{sampleTime:start+35*minute}),row(30,30,17,{sampleTime:start+70*minute})];
  const out=run(code,chart,{compatV6:true,tf:'30',sym:'TEST:CHART',replayUntil:chart[1].closeTime,
    ext:symbol=>symbol==='TEST:LATE'?late:lower});
  assert.deepEqual(values(out,'Intrabars'),[1,2]);
  assert.deepEqual(values(out,'Delayed'),[NaN,9]);
});

import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
import e from '../czf-mtf-backtest.js';
const H=e.H,D=24*H,W=7*D,mon=Date.UTC(2026,11,21);
test('factory, exact eight standalone slots, original trade frame IDs and legacy 12h mode',()=>{
 const frames=['15m','30m','1h','2h','4h','6h','1d','1w'];
 assert.deepEqual(e.timeChoices().map(x=>x[0]),['all',...frames]);
 assert.deepEqual(e.scanTimes('all').map(j=>e.chartKey(j.chart)),['15d','30d','1s','2s','4s','6s','1G','1H']);
 assert.deepEqual(e.scanTimes('5m'),[]);for(const mode of frames)assert.equal(e.scanTimes(mode).length,1);
 assert.deepEqual(e.scanTimes('4h'),[{chart:4,upper:12}]);
 assert.ok(e.scanTimes('all8').some(j=>j.chart===12));
 assert.deepEqual(e.scanTimes('1w'),[{chart:168,upper:336}]);
 assert.equal(e.standardTime('all8'),false);
 assert.equal(e.closingAt(mon+5*D,W),mon);assert.equal(e.closingAt(mon-1,W),mon-W);
});
test('native Pine closes on real 15m and exchange-Monday weekly coordinates, not Thursday Unix epoch',async()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');const ctx=vm.createContext({});vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],ctx);
 const code=ctx.PINE_CATALOG.find(i=>i.id==='p_czf_vwap_mtf').code;
 for(const mode of ['15m','1w']){
  const rules=e.scanTimes(mode)[0],step=e.candleSpec(rules).step,first=mon-e.warmup(rules);
  const rows=Array.from({length:(mon-first)/step},(_,i)=>{const t=first+i*step,p=100+Math.sin(i/7)+2*Math.cos(i/17)+i/100;return [t,p-.1,p+1,p-1,p,75+i%21,t+step-1];});
  const run=()=>e.signal12(rows,mon,{pair:'BTCUSDT',pine:{run:ctx.PusulaPine.run},code,rules});
  const res=await run();assert.equal(res.signalAt,mon);assert.ok(res.fourHistory.length>=100);assert.ok(res.fourHistory.some(b=>b.lows.some(Boolean)||b.highs.some(Boolean)));
  if(mode==='1w'){assert.ok(res.fourHistory.every(b=>new Date(b.t).getUTCDay()===1));await assert.rejects(()=>e.signal12(rows,mon+3*D,{rules}),/kapanışı/);}
 }
});

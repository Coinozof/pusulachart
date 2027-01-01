import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import assert from 'node:assert/strict';
import matrix from '../czf-rule-matrix.js';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ctx=createContext({performance,setTimeout});
runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],ctx);
const daily=ctx.PINE_CATALOG.find(x=>x.id==='p_range_daily');
const day=86400000;
const data=Array.from({length:375},(_,i)=>{
  const t=Date.UTC(2024,2,1)+i*day;
  const c=100+7*Math.sin(i/5)+3*Math.cos(i/11)+1.3*Math.cos(i*1.7);
  return {t,o:c-0.1,h:c+1,l:c-1,c,v:100};
});
// A flat close cannot initiate a fresh crossover.
for(let i=10;i<data.length;i+=37)data[i].c=data[i-1].c;
function study(rows,options={}){
  const out=ctx.PusulaPine.run(daily.code,rows,{sym:'BTCUSDT.P',tf:'1D',compatV6:daily.compatV6,lastConfirmed:true,...options});
  assert.ifError(out.err);
  return out;
}
// Reference recurrence of the original CZF-RANGE2 before order management.
function expected(rows,period,mult){
  let avg,smoothed,filter,up=0,down=0,last=0;
  const marks=[];
  for(let i=1;i<rows.length;i++){
    const price=rows[i].c,change=Math.abs(price-rows[i-1].c);
    const k=2/(period+1),m=1/period;
    avg=avg===undefined?change:k*change+(1-k)*avg;
    smoothed=smoothed===undefined?avg:m*avg+(1-m)*smoothed;
    const width=smoothed*mult,prev=filter??0;
    const next=price>prev?Math.max(prev,price-width):Math.min(prev,price+width);
    if(next>filter){up++;down=0;}
    if(next<filter){down++;up=0;}
    filter=next;
    const side=!change?0:price>filter&&up?1:price<filter&&down?-1:0;
    if(side!==0&&side===-last)marks.push([i,side>0?'AL':'SAT']);
    if(side!==0)last=side;
  }
  return marks;
}
const marks=out=>structuredClone(out.shapes.map(s=>[s.i,s.text]));
test('RANGE-CZF: independent daily trend indicator, not a bot or strategy',()=>{
  assert.equal(ctx.PINE_CATALOG.filter(x=>x.id===daily.id).length,1);
  assert.equal(daily.group,'trend');
  assert.equal(matrix.adapter(daily),null);
  assert.equal(matrix.family(daily),false);
  assert.ok(html.includes('item.id!==RANGE_DAILY_ID && (ids.has(item.id)||chartIndicatorVisible('));
  assert.doesNotMatch(daily.code,/AVWAP|strategy\.|request\.security/i);
  const out=study(data);
  assert.equal(out.meta.kind,'indicator');
  assert.deepEqual(structuredClone(out.inputs.map(f=>[f.title,f.def])),[['Sampling Period',6],['Range Multiplier',2]]);
  assert.equal(out.sigs.length,0);
  assert.equal(out.alertMeta.hasStratOrders,false);
  assert.equal(daily.name,'RANGE-CZF');
  assert.equal(daily.shortName,daily.name);
  assert.equal(out.meta.title,daily.name);
  assert.equal(out.meta.short,daily.name);
  assert.ok(out.alertConds.every(ac=>ac.message.startsWith('RANGE-CZF | ')));
  assert.equal(Array.from(matrix.plans([{key:'x',id:daily.id}],[60,1440])).length,0);
});
test('RANGE-CZF: labels and alarms match the original recurrence at defaults and changed settings',()=>{
  for(const [p,m] of [[6,2],[8,3.5],[1,.5]]){
    const out=study(data,p===6?{}:{inputs:{'Sampling Period':p,'Range Multiplier':m}});
    const want=expected(data,p,m);
    assert.ok(want.length>=2);
    assert.deepEqual(marks(out),want);
    assert.equal(out.alertConds.length,2);
    for(const name of ['AL','SAT']){
      const ac=out.alertConds.find(x=>x.title.startsWith(name+' '));
      assert.deepEqual(Array.from(ac.bars),want.filter(v=>v[1]===name).map(v=>v[0]));
      assert.ok(out.shapes.filter(s=>s.text===name).every(s=>s.loc===(name==='AL'?'belowbar':'abovebar')));
    }
  }
});
test('RANGE-CZF: no open candle or non-daily shapes, alert events, or band values',()=>{
  const signal=expected(data,6,2).at(-1)[0],prefix=data.slice(0,signal+1);
  const out=study(prefix,{lastConfirmed:false});
  assert.ok(out.shapes.every(s=>s.i<signal));
  assert.ok(out.alertConds.every(a=>!a.bars.includes(signal)));
  assert.ok(out.plots.every(p=>!Number.isFinite(p.v[signal])));
  assert.equal(study(prefix).shapes.at(-1).i,signal);
  for(const tf of ['120','240','720','3D','W']){
    const off=study(data,{tf});
    assert.equal(off.shapes.length,0);
    assert.ok(off.alertConds.every(a=>!a.bars.length));
    assert.ok(off.plots.every(p=>!p.v.some(Number.isFinite)));
  }
});

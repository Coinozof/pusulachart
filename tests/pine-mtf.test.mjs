import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const context=createContext({});
runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],context);
const {PusulaPine:pine,PINE_CATALOG:catalog}=context;
const hour=3600000, start=Date.UTC(2026,3,1);
const close=(value,index,step=hour,origin=start)=>({
  t:origin+index*step,closeTime:origin+(index+1)*step,confirmed:true,
  o:value-.25,h:value+1,l:value-1,c:value,v:100+index%17
});
const numbers=(out,title)=>Array.from(out.plots.find(plot=>plot.title===title).v);
const run=(id,bars,options={})=>{
  const item=catalog.find(item=>item.id===id);
  assert.ok(item,id);
  const out=pine.run(item.code,bars,{tf:'60',sym:'BINANCE:BTCUSDT',lastConfirmed:true,compatV6:item.compatV6,...options});
  assert.equal(out.err,null,id);
  return out;
};
const same=(actual,expected,name)=>{
  assert.equal(actual.length,expected.length,name);
  for(let i=0;i<expected.length;i++){
    const a=actual[i]??NaN, b=expected[i]??NaN;
    assert.ok(Number.isNaN(b) ? Number.isNaN(a) : Number.isFinite(a) && Math.abs(a-b)<=Math.max(1e-9,Math.abs(b)*1e-12),
      `${name} at candle ${i+1}: ${a} vs ${b}`);
  }
};

function prices(count,step=hour){
  return Array.from({length:count},(_,i)=>{
    const v=200+Math.sin(i/7)*20+Math.cos(i/29)*30+i/35+Math.sin(i/2)*3;
    const row=close(v,i,step);
    return {...row,o:v+Math.sin(i/3),h:row.h+Math.abs(Math.sin(i))*2,l:row.l-Math.abs(Math.cos(i))*3};
  });
}
function aggregate(rows,step){
  const grouped=Map.groupBy(rows,b=>Math.floor((b.t-start)/step));
  return [...grouped].map(([index,samples])=>({
    t:start+index*step,closeTime:start+(index+1)*step,confirmed:true,o:samples[0].o,c:samples.at(-1).c,
    h:Math.max(...samples.map(b=>b.h)),l:Math.min(...samples.map(b=>b.l)),v:samples.reduce((sum,b)=>sum+b.v,0)
  }));
}

function ema(values,n){
  let previous=NaN;
  return values.map(value=>{
    if(Number.isNaN(value))return previous;
    previous=Number.isNaN(previous)?value:(2*value+(n-1)*previous)/(n+1);
    return previous;
  });
}
function wilder(values,n){
  const initial=[];
  let previous=NaN;
  return values.map(value=>{
    if(Number.isNaN(value))return previous;
    if(initial.length<n){
      initial.push(value);
      if(initial.length===n)previous=initial.reduce((a,b)=>a+b,0)/n;
    }else previous=previous+(value-previous)/n;
    return previous;
  });
}
function rsi(values,n){
  let previous=NaN;
  const moves=values.map(value=>{
    if(Number.isNaN(value))return NaN;
    const delta=value-previous;
    previous=value;
    return delta;
  });
  const gain=wilder(moves.map(v=>Math.max(0,v)),n), loss=wilder(moves.map(v=>Math.max(0,-v)),n);
  return gain.map((g,i)=>loss[i]===0?100:100*g/(g+loss[i]));
}

test('EMA and Wilder RSI match standalone formulas on the same 360 closed bars',()=>{
  const chart=prices(360), values=chart.map(b=>b.c);
  same(numbers(run('k_ema',chart),'EMA'),ema(values,20),'EMA 20');
  same(numbers(run('k_rsi',chart),'RSI'),rsi(values,14),'RSI 14');
});

test('RSI counts valid changes across missing source samples',()=>{
  const chart=[14,16,21,14,18,11,20,15,14,33,38,22].map((v,i)=>close(v,i));
  const code=`//@version=5
indicator("Sparse")
x = bar_index == 2 or bar_index == 5 ? na : close
plot(ta.rsi(x, 3), "RSI")`;
  const out=pine.run(code,chart,{tf:'60'});
  assert.equal(out.err,null);
  same(numbers(out,'RSI'),rsi(chart.map((b,i)=>[2,5].includes(i)?NaN:b.c),3),'Sparse RSI');
});

for(const compatV6 of [false,true]) {
  test('higher timeframe values appear on their closing candle with gaps mode '+compatV6,()=>{
    const bars=Array.from({length:12},(_,i)=>close(i+1,i));
    const code=`//@version=5
indicator("HTF")
src = input.source(close, "Source")
plot(request.security(syminfo.tickerid, "240", src, gaps=barmerge.gaps_off), "Hold")
plot(request.security(syminfo.tickerid, "240", src, gaps=barmerge.gaps_on), "Gaps")
plot(request.security(syminfo.tickerid, "240", src, lookahead=barmerge.lookahead_on), "Lookahead")`;
    const out=pine.run(code,bars,{tf:'60',sym:'TEST:PRICE',compatV6});
    assert.equal(out.err,null);
    same(numbers(out,'Hold'),[NaN,NaN,NaN,4,4,4,4,8,8,8,8,12],'HTF hold');
    same(numbers(out,'Gaps'),[NaN,NaN,NaN,4,NaN,NaN,NaN,8,NaN,NaN,NaN,12],'HTF gaps');
    same(numbers(out,'Lookahead'),[4,4,4,4,8,8,8,8,12,12,12,12],'HTF lookahead');
  });
}

test('function parameter history counts evaluations belonging to that written call',()=>{
  const chart=[11,22,33,44,55,66,77].map((v,i)=>close(v,i));
  const code=`//@version=5
indicator("Local history")
prior(float value) => value[2]
plot(bar_index % 2 == 0 ? prior(close) : na, "Even")
plot(bar_index % 2 == 1 ? prior(close) : na, "Odd")`;
  for(const compatV6 of [false,true]){
    const out=pine.run(code,chart,{tf:'60',compatV6});
    assert.equal(out.err,null);
    same(numbers(out,'Even'),[NaN,NaN,NaN,NaN,11,NaN,33],'Even calls');
    same(numbers(out,'Odd'),[NaN,NaN,NaN,NaN,NaN,22,NaN],'Odd calls');
  }
});

test('uses actual session close times including shortened chart candles',()=>{
  const bars=Array.from({length:6},(_,i)=>close(i+1,i));
  bars[3].closeTime=bars[3].t+hour/3;
  const feed=[{...close(40,0,4*hour),closeTime:bars[3].t+hour/2},close(80,1,4*hour)];
  const out=pine.run('indicator("Session")\nplot(request.security("TEST:DAILY", "240", close), "Value")',bars,
    {tf:'60',sym:'TEST:PRICE',ext:()=>feed});
  assert.equal(out.err,null);
  same(numbers(out,'Value'),[NaN,NaN,NaN,NaN,40,40],'Shortened session');
});

test('lower timeframe scalar and array use intrabars from the chart interval only',()=>{
  const chart=Array.from({length:3},(_,i)=>close(i+1,i));
  const feed=[12,34,56,78].map((v,i)=>close(v,i,hour/2)).filter(b=>b.t<start+hour||b.t>=start+hour*2);
  const code=`//@version=5
indicator("Lower")
plot(request.security(syminfo.tickerid, "30", close), "Last")
plot(request.security(syminfo.tickerid, "30", close, lookahead=barmerge.lookahead_on), "First")
plot(array.size(request.security_lower_tf(syminfo.tickerid, "30", close)), "Count")`;
  const out=pine.run(code,chart,{tf:'60',sym:'TEST:PRICE',ext:()=>feed});
  assert.equal(out.err,null);
  same(numbers(out,'Last'),[34,NaN,NaN],'Lower last');
  same(numbers(out,'First'),[12,NaN,NaN],'Lower first');
  same(numbers(out,'Count'),[2,0,0],'Lower count');
});

test('ARSI and its TMA match eight independently calculated chart and MTF series',()=>{
  const raw=prices(3600,30*60000);
  const chart=aggregate(raw,hour);
  const feeds=new Map([['30',raw],['240',aggregate(raw,4*hour)],['D',aggregate(raw,24*hour)]]);
  const out=run('n_arsi',chart,{strictMtf:true,pineVersion:5,
    ext:(symbol,frame)=>symbol==='BINANCE:BTCUSDT'?feeds.get(frame==='1D'?'D':frame):null});
  const reference=rows=>{
    const v=rows.map(b=>b.c), size=34;
    const tops=v.map((_,i)=>i<size-1?NaN:Math.max(...v.slice(i-size+1,i+1)));
    const bottoms=v.map((_,i)=>i<size-1?NaN:Math.min(...v.slice(i-size+1,i+1)));
    const deltas=v.map((x,i)=>tops[i]>tops[i-1]?tops[i]-bottoms[i]:
      bottoms[i]<bottoms[i-1]?bottoms[i]-tops[i]:x-v[i-1]);
    const gains=wilder(deltas,size), abs=wilder(deltas.map(Math.abs),size);
    const arsi=gains.map((gain,i)=>abs[i] ? 50+50*gain/abs[i] : 50);
    return [arsi,wilder(ema(arsi,21),21)];
  };
  const plots=['Grafik ARSI','Grafik ARSI ortalaması','30dk ARSI','30dk ortalama','4S ARSI','4S ortalama','Günlük ARSI','Günlük ortalama'];
  for(const [index,rows] of [chart,...feeds.values()].entries()){
    const [arsi,average]=reference(rows);
    let j=-1;
    const lookup=chart.map(row=>{
      while(j+1<rows.length && rows[j+1].closeTime<=row.closeTime)j++;
      return j;
    });
    same(numbers(out,plots[index*2]),lookup.map(k=>arsi[k]??NaN),plots[index*2]);
    same(numbers(out,plots[index*2+1]),lookup.map(k=>average[k]??NaN),plots[index*2+1]);
  }
});

test('CZF matches six anchored VWAP lines and four pivot marker series on fixed candles',()=>{
  const chart=prices(360,4*hour);
  const out=run('p_czf_makine_rbb_vwap',chart,{tf:'240',ext:(sym,frame)=>sym==='BINANCE:BTCUSDT'&&frame==='D'?aggregate(chart,24*hour):[],
    inputs:{'VWAP / Nubia: Always show':true}});
  for(const [index,length] of [17,50,100].entries()){
    for(const [word,field,sign] of [['Highest','h',1],['Lowest','l',-1]]){
      const title=`#${index+1} ${word} AVWAP`;
      const samples=[];
      const ref=chart.map((bar,i)=>{
        if(i<length-1)return NaN;
        const window=chart.slice(i-length+1,i+1);
        const anchor=window.findLastIndex(b=>sign*b[field]===Math.max(...window.map(item=>sign*item[field])));
        const distance=window.length-1-anchor;
        if(!distance)return NaN;
        // getVwap() is called only when getMidas() has a nonzero anchor distance.
        samples.push(bar);
        const offsets=distance===1 ? [0,1,0] : Array.from({length:distance},(_,k)=>k);
        const used=offsets.map(k=>samples.at(-k-1)).filter(Boolean);
        return used.reduce((acc,b)=>acc+b[field]*b.v,0)/used.reduce((acc,b)=>acc+b.v,0);
      });
      same(numbers(out,title),ref,title);
    }
  }
  const expected=new Map([['HH tepe',[]],['LH tepe',[]],['LL dip',[]],['HL dip',[]]]);
  for(const [field,sign,major,minor] of [['h',1,'HH tepe','LH tepe'],['l',-1,'LL dip','HL dip']]){
    let previous=-Infinity;
    for(let i=8;i<chart.length-8;i++){
      const window=chart.slice(i-8,i+9), chosen=window.findLastIndex(row=>sign*row[field]===Math.max(...window.map(b=>sign*b[field])));
      if(chosen!==8)continue;
      const value=sign*chart[i][field];
      expected.get(value>previous?major:minor).push(i);
      previous=value;
    }
  }
  for(const [title,positions] of expected){
    assert.ok(positions.length,title);
    assert.deepEqual(Array.from(out.shapes).filter(row=>row.title===title).map(row=>row.i),positions,title);
  }
});

test('OI quantity, notional candles and change match fixed external contracts',()=>{
  const chart=prices(280);
  const um=prices(280).map((b,i)=>({...b,o:2400+3*i,h:2405+3*i,l:2398+3*i,c:2403+3*i}));
  const cm=prices(280).map((b,i)=>({...b,o:210+2*i,h:213+2*i,l:200+2*i,c:205+2*i}));
  const ext=symbol=>symbol==='BINANCE:BTCUSDT.P_OI'?um:symbol==='BINANCE:BTCUSD.P_OI'?cm:[];
  const options={sym:'BINANCE:BTCUSDT.P',basecurrency:'BTC',strictMtf:true,pineVersion:5,ext};
  for(const measure of ['COIN','USD']){
    const converted=chart.map((bar,i)=>{
      const total=field=>um[i][field]+cm[i][field]*100/bar.c;
      const value=field=>measure==='USD'?total(field)*bar.c:total(field);
      return {h:value('h'),l:value('l'),c:value('c')};
    });
    const out=run('p_open_interest',chart,{...options,inputs:{Measure:measure}});
    const rendered=Array.from(out.candles);
    assert.deepEqual(rendered.map(b=>b.i),chart.slice(1).map((_,i)=>i+1));
    for(const field of ['h','l','c'])same(rendered.map(b=>b[field]),converted.slice(1).map(b=>b[field]),'OI '+measure+' '+field);
    same(rendered.map(b=>b.o),converted.slice(0,-1).map(b=>b.c),'OI previous close');
    const change=run('p_open_interest',chart,{...options,inputs:{Measure:measure,View:'OI Change'}});
    same(numbers(change,'Open Interest Change'),converted.map((b,i)=>b.c-(converted[i-1]?.c??NaN)),'OI change '+measure);
  }
});

test('reports unsupported calls on their source line even in an inactive branch',()=>{
  const code=`//@version=6
indicator("Pine")
if false
    plot(
        ta.unsupportedIndicator(close))
plot(close)`;
  const out=pine.inspect(code,[close(10,0)],{compatV6:true});
  assert.equal(out.err,'Satır 5 · Pine komutu desteklenmiyor · ta.unsupportedIndicator');
  assert.deepEqual(structuredClone(out.diagnostic),{feature:'ta.unsupportedIndicator',line:5,kind:'unsupported'});
});

test('reports missing data APIs and imports separately from empty OHLCV responses',()=>{
  for(const [source,name,kind] of [
    ['plot(request.financial(syminfo.tickerid, "ROE", "FY"))','request.financial','unsupported-data'],
    ['import TradingView/ta/7 as external','import','unsupported']
  ]){
    const out=pine.run('//@version=6\nindicator("Test")\n'+source,[close(10,0)],{compatV6:true});
    assert.equal(out.diagnostic.feature,name);
    assert.equal(out.diagnostic.kind,kind);
    assert.equal(out.diagnostic.line,3);
  }
  const empty=pine.run('indicator("Test")\nplot(request.security("TEST:FEED", "D", close), "Data")',
    [close(10,0)],{tf:'60',sym:'TEST:CHART',ext:()=>null});
  assert.equal(empty.err,null);
  assert.deepEqual(structuredClone(empty.need),[{sym:'TEST:FEED',tf:'D'}]);
});

test('accepts user functions, quotes, comments and built-in scripts',()=>{
  const code=`//@version=6
indicator("ta.notAFunction(1) — //")
f(x) => math.abs(x)
plot(f(close), "Value") // foo()
`;
  assert.equal(pine.run(code,[close(10,0)],{compatV6:true}).err,null);
  // All catalogue scripts should still parse against the real runtime API.
  const rows=prices(8);
  for(const item of catalog)run(item.id,rows);
});

test('CZF-VWAP-MTF preserves chart AVWAP and uses confirmed prices from the selected higher timeframe',()=>{
  const pricesFor=step=>Array.from({length:1800},(_,i)=>{
    const c=100+14*Math.sin(i/23)+8*Math.cos(i/61);
    return {...close(c,i,step),h:c+1+(i%6)/3,l:c-1,v:80+i%17};
  });
  const chart=pricesFor(4*hour);
  const id='p_czf_vwap_mtf', item=catalog.find(item=>item.id===id);
  assert.equal(item.name,'CZF-VWAP-MTF');
  assert.equal(item.group,'priceaction');
  const key='VWAP · Üst Zaman Dilimi / Üst zaman dilimi';
  const requested=[];
  const runMtf=(bars,chartTf,frame,ref)=>run(id,bars,{tf:chartTf,inputs:frame==='1D'?{}:{[key]:frame},ext:(ticker,tf)=>{
    if(ticker!=='BINANCE:BTCUSDT') return [];
    requested.push(tf);
    return tf===frame ? ref : [];
  }});
  for(const [chartTf,frame,step] of [['240','1D',24*hour],['240','720',12*hour],['30','60',hour],['30','240',4*hour]]){
    const rows=chartTf==='30'?pricesFor(hour/2):chart;
    const base=run('p_czf_makine_rbb_vwap',rows,{tf:chartTf,ext:()=>[]});
    const higher=aggregate(rows,step), out=runMtf(rows,chartTf,frame,higher);
    const prefix=runMtf(rows.slice(0,-4),chartTf,frame,higher.slice(0,-1));
    for(const [label,side] of [['Highest','h'],['Lowest','l']]){
      same(numbers(out,'#3 '+label+' AVWAP'),numbers(base,'#3 '+label+' AVWAP'),label+' current chart');
      const raw=(index,window)=>{
        let anchor=index;
        for(let i=index-1;i>=Math.max(0,index-window+1);i--) {
          if(side==='h' ? higher[i].h>higher[anchor].h : higher[i].l<higher[anchor].l) anchor=i;
        }
        if(anchor===index)return NaN;
        const sample=higher.slice(anchor+1,index+1);
        return sample.reduce((sum,bar)=>sum+bar[side]*bar.v,0)/sample.reduce((sum,bar)=>sum+bar.v,0);
      };
      const title='Üst TF · #3 '+label+' AVWAP';
      const actual=numbers(out,title);
      assert.ok(actual.some(Number.isFinite),title);
      const expected=rows.map(bar=>{
        const i=Math.floor((bar.t-start)/step)-1;
        if(i<0)return NaN;
        const v=raw(i,100), compare=raw(i,50);
        const visible=side==='h' ? v>higher[i].l && (Number.isNaN(compare)||compare<v) :
          v<higher[i].h && (Number.isNaN(compare)||compare>v);
        return visible?v:NaN;
      });
      same(actual.slice(600),expected.slice(600),frame+' '+title);
      const cut=numbers(prefix,title);
      same(cut,actual.slice(0,cut.length),frame+' confirmed higher candles cannot repaint');
    }
    assert.ok(requested.includes(frame),frame);
  }
  const daily=aggregate(chart,24*hour);
  const sameTf=runMtf(daily,'1D','1D',daily);
  for(const label of ['Highest','Lowest']){
    assert.ok(numbers(sameTf,'Üst TF · #3 '+label+' AVWAP').every(v=>!Number.isFinite(v)));
  }
});

test('CZF-VWAP-FIB is a separate 21/55/89 study with no extra Fibonacci lines',()=>{
  const id='p_czf_vwap_fib', item=catalog.find(item=>item.id===id);
  assert.equal(item.name,'CZF-VWAP-FIB');
  assert.equal(item.group,'priceaction');
  const chart=prices(420),inputs={'VWAP / Nubia: Always show':true};
  const fib=run(id,chart,{inputs});
  const orig=run('p_czf_makine_rbb_vwap',chart,{inputs:{...inputs,'VWAP / #1 Length':21,'VWAP / #2 Length':55,'VWAP / #3 Length':89}});
  const defaults=out=>[1,2,3].map(n=>out.inputs.find(field=>field.key==='VWAP / #'+n+' Length').def);
  assert.deepEqual(defaults(fib),[21,55,89]);
  assert.deepEqual(defaults(orig),[17,50,100]);
  assert.deepEqual(fib.plots,orig.plots);
  assert.deepEqual(fib.fills,orig.fills);
  assert.deepEqual(fib.alertConds,orig.alertConds);
});

test('every CZF AVWAP variant shares the two confirmed upper #3 lines',()=>{
  const chart=prices(330,4*hour), higher=aggregate(chart,8*hour);
  const inputs={'VWAP · Üst Zaman Dilimi / Üst zaman dilimi':'480','VWAP · Üst Zaman Dilimi / Orijinal görünürlük kuralını uygula':false};
  function exec(id,extra={},frames=higher){
    return run(id,chart,{tf:'240',inputs:{...inputs,...extra},ext:(s,t)=>s==='BINANCE:BTCUSDT'&&t==='480'?frames:[]});
  }
  const mtf=exec('p_czf_vwap_mtf'),fibBasis=exec('p_czf_makine_rbb_vwap',{'VWAP / #2 Length':55,'VWAP / #3 Length':89});
  for(const id of ['p_czf_makine_rbb_vwap','p_czf_vwap_fib','s_czf_makine_rbb_vwap']){
    const altered=higher.map((bar,i)=>i===higher.length-1?{...bar,h:bar.h*2,l:bar.l*.5,v:bar.v*100}:bar);
    const out=exec(id),past=exec(id,{},altered);
    for(const side of ['Highest','Lowest']){
      const title='Üst TF · #3 '+side+' AVWAP';
      const actual=numbers(out,title);
      assert.ok(actual.some(Number.isFinite),id+' '+title);
      same(actual,numbers(id==='p_czf_vwap_fib'?fibBasis:mtf,title),id+' '+title);
      same(actual,numbers(past,title),id+' still-open higher bar not used');
    }
  }
});

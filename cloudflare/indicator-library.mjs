import {REV_VERSION,revCzfSignals,revCzfInputs} from './rev-czf-generated.mjs';
const comparisons = {
  crossing_up:(a,b,n)=>a<=n && b>n,
  crossing_down:(a,b,n)=>a>=n && b<n,
  crossing:(a,b,n)=>(a<=n && b>n)||(a>=n && b<n),
  greater:(_a,b,n)=>b>n,
  less:(_a,b,n)=>b<n
};

function rsiValues(candles,length) {
  const values = new Array(candles.length).fill(null);
  let up=0, down=0;
  for(let i=1; i<candles.length; i++) {
    const change=candles[i].close-candles[i-1].close;
    const gain=Math.max(change,0), loss=Math.max(-change,0);
    if(i<=length) {
      up+=gain/length;
      down+=loss/length;
    } else {
      up+=(gain-up)/length;
      down+=(loss-down)/length;
    }
    if(i>=length) values[i]=down===0?100:100-100/(1+up/down);
  }
  return values;
}

const rsi = {
  normalize({study, op, level}) {
    const {length, source} = study.input ?? {};
    if (source !== 'close' || !Number.isInteger(length) || length < 1 || length > 200 ||
        !Object.hasOwn(comparisons, op) || !Number.isFinite(level) || level < 0 || level > 100) return null;
    return {study: {id: 'rsi', version: 1, input: {length, source}}, op, level};
  },
  conditionKey(rule) {
    return [rule.op, rule.level];
  },
  calculate(candles, {length}) {
    return candles.length >= length + 2 ? rsiValues(candles, length) : null;
  },
  matches(rule, previous, current) {
    return Number.isFinite(previous) && Number.isFinite(current) &&
      comparisons[rule.op](previous, current, rule.level);
  },
  fields(value) {
    return {rsi: value.toFixed(2)};
  },
  defaultMessage(symbol, fields) {
    return symbol + ' · RSI ' + fields.rsi;
  }
};

const closePrice = {
  normalize({op,level}) {
    if (!Object.hasOwn(comparisons,op) || !Number.isFinite(level) || level<=0) return null;
    return {study:{id:'price-close',version:1,input:{}},op,level};
  },
  conditionKey: rsi.conditionKey,
  calculate: candles=>candles.length>=2 ? candles.map(bar=>bar.close) : null,
  matches: rsi.matches,
  fields:()=>({}),
  defaultMessage: (symbol,fields)=>symbol+' · Mum kapanışı '+fields.close
};

// Only built-in, statically compiled REV-CZF; arbitrary user Pine never executes on the server.
const revFields=revCzfInputs().filter(f=>f.type==='bool'||f.type==='int'||f.type==='float');
const rev={
  normalize({study}){
    const direction=study.input?.direction;
    let raw=study.input?.settings;
    if(!['buy','sell','either'].includes(direction)||!raw||typeof raw!=='object'||Array.isArray(raw))return null;
    const oldArsi='ARSI 14 / TMA 2 uyumsuzluğu · erken LONG/SHORT',newArsi='ARSI 14 / TMA 3 uyumsuzluğu · erken LONG/SHORT';
    if(Object.hasOwn(raw,oldArsi)&&!Object.hasOwn(raw,newArsi))raw={...raw,[newArsi]:raw[oldArsi]};
    const settings={};
    for(const field of revFields){
      if(!Object.hasOwn(raw,field.key))continue;
      const value=raw[field.key];
      if(field.type==='bool' ? typeof value!=='boolean' : !Number.isFinite(value)||(field.type==='int'&&!Number.isInteger(value))||(field.min!=null&&value<field.min)||(field.max!=null&&value>field.max))return null;
      settings[field.key]=value;
    }
    return {study:{id:'rev-czf',version:REV_VERSION,input:{direction,settings}},op:'crossing',level:0};
  },
  conditionKey:()=>[],
  calculate(candles,input,rule){
    if(candles.length<120)return null;
    const en={ '1d':'1','3d':'3','5d':'5','15d':'15','30d':'30','1s':'60','2s':'120','3s':'180','4s':'240','6s':'360','8s':'480','12s':'720','1G':'D','1H':'W'};
    if(!en[rule.tf])return null;
    return revCzfSignals(candles,input.settings,en[rule.tf],rule.symbol);
  },
  matches(rule,_prior,now) {
    const direction=rule.study.input.direction;
    return !!(now&(direction==='buy'?1:direction==='sell'?2:3));
  },
  fields(value,rule){return {signal:rule.study.input.direction==='sell'||!(value&1)?'SHORT':'LONG'};},
  defaultMessage(symbol,fields){return fields.signal+' | '+symbol+' | '+fields.interval+' | Kapanış: '+fields.close;}
};
// Keep implementations for active versions so saved alarms retain their settings and behavior.
const library = new Map([['rsi', new Map([[1, rsi]])],['price-close', new Map([[1, closePrice]])],['rev-czf',new Map([[202612231635,rev],[202612231955,rev],[202612261728,rev],[202612261832,rev],[202612262030,rev],[202612262125,rev],[202612262225,rev],[202612270005,rev],[202612270312,rev],[202612270959,rev],[202612271220,rev],[202612271350,rev],[202612272020,rev],[202612272245,rev],[202612280015,rev],[REV_VERSION,rev]])]]);

export function findIndicatorStudy(study) {
  return library.get(study?.id)?.get(study?.version);
}

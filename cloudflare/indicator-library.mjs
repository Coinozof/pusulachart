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

// Keep implementations for active versions so saved alarms retain their settings and behavior.
const library = new Map([['rsi', new Map([[1, rsi]])]]);

export function findIndicatorStudy(study) {
  return library.get(study?.id)?.get(study?.version);
}

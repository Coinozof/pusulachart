/* Last successful historical test only; never writes to paper runtime or journal. */
const key='pc-rev-czf-backtest-v1';
const validRow=r=>r&&r.botTag==='REV-CZF'&&typeof r.symbol==='string'&&typeof r.frame==='string'&&['LONG','SHORT'].includes(r.side)&&Number.isSafeInteger(r.entryAt)&&Number.isFinite(r.entry)&&r.entry>0&&['open','closed'].includes(r.status)&&Array.isArray(r.fills);
const valid=x=>x?.version===1&&Number.isSafeInteger(x.completedAt)&&typeof x.message==='string'&&typeof x.strategyVersion==='string'&&Array.isArray(x.rows)&&x.rows.every(validRow);
export function loadBacktest(storage){try{const x=JSON.parse(storage?.getItem(key)||'null');return valid(x)?x:null}catch{return null}}
export function saveBacktest(storage,record){if(!valid(record))return false;try{if(!storage)return false;const text=JSON.stringify(record);storage.setItem(key,text);return storage.getItem(key)===text}catch{return false}}

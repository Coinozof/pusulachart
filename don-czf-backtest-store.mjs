const key='pc-don-czf-backtest-v1';
const valid=x=>x?.version===1&&Number.isSafeInteger(x.completedAt)&&typeof x.message==='string'&&typeof x.strategyVersion==='string'&&Array.isArray(x.rows)&&x.rows.every(r=>r?.botTag==='DÖN-CZF'&&Number.isSafeInteger(r.entryAt)&&Array.isArray(r.fills));
export function loadBacktest(storage){try{const x=JSON.parse(storage?.getItem(key)||'null');return valid(x)?x:null}catch{return null}}
export function saveBacktest(storage,record){try{if(!valid(record)||!storage)return false;const text=JSON.stringify(record);storage.setItem(key,text);return storage.getItem(key)===text}catch{return false}}

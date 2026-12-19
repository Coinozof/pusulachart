import {test} from 'node:test';
import assert from 'node:assert/strict';
import E from '../radar-trade-export.js';
const at=Date.UTC(2026,5,1);
test('journal download includes only the selected bot’s closed Test Et rows, including older closed trades',()=>{
 const base={sym:'ETHUSDT.P',status:'closed',source:'ai_sim',botTag:'BOOTSTRAP 4S',tf:'4s',side:'LONG',entryAt:at,t:at+3600000,entry:123.4,exit:122.5,pnl:-1.32,quote:'USDT',reasonDetail:'Stop; "test"'};
 const rows=E.journalRows([base,{...base,source:'ai_sim_mobile',sym:'BTCUSDT.P',t:at+7200000},
   {...base,status:'open'},{...base,source:'manual',sym:'MANUAL'},{...base,botTag:'OTHER',sym:'OTHER'}],base.botTag,r=>r.botTag);
 assert.equal(rows.length,2);
 assert.equal(rows[0][1],'Test Et (telefon)');
 const csv=E.csv(rows);
 assert.ok(csv.startsWith('\ufeff"Bot";'));
 assert.match(csv,/2026-06-01T00:00:00.000Z/);
 assert.match(csv,/123,4;122,5;;-1,32/);
 assert.match(csv,/"Stop; ""test"""/);
 assert.doesNotMatch(csv,/OTHER|MANUAL/);
});
test('text cells cannot become spreadsheet formulas while numeric losses remain numbers',()=>{
 const rows=E.backtestRows([{side:-1,entryTime:at,exitTime:at+1,entry:1.25,exit:1.5,net:-2.30,funding:0,reason:'  =1+1'}],
  {bot:'=test',pair:'ETHUSDT',frame:'4h'});
 const csv=E.csv(rows);
 assert.match(csv,/"'=test"/);
 assert.match(csv,/;"SHORT";/);
 assert.match(csv,/;1,25;1,5;;-2,3;"USDT";;0;"'  =1\+1"/);
});

test('portfolio Backtest export preserves the actual per-trade symbol',()=>{
 const B=E;
 const rows=B.backtestRows([{sym:'BTCUSDT',side:1,net:2},{side:-1,net:3}],{bot:'CZF MTF',pair:'Favori liste',frame:'4s/12s'});
 assert.deepEqual(Array.from(rows,r=>r[2]),['Favori liste','BTCUSDT']);
});

/* Historical replay of the SAME Alfa PA v2 wallet/entry rules. Closed real
 * USD-M OHLC only. Intrabar order unknown: adverse stop first, then TP1,
 * possible remaining stop, then TP2. All intrabar timestamps are candle-end
 * approximations; no historical executable book quote is claimed. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./paper-session.js'):root.PusulaAlfaPaperV2,typeof module==='object'&&module.exports?require('../bot-settings-structure.js'):root.PusulaBotSettingsStructure);if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaAlfaCardBacktest=api;})(globalThis,(P,Structure)=>{'use strict';
function run({bySymbol,seeds={},funding={},candidates,start,end,unit,wallet}){
 if(!P||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<=start||start%unit||end%unit)throw Error('Geçersiz test aralığı.');
 const symbols=Object.keys(bySymbol),data={},byAt=new Map(),fundAt=new Map(),card=wallet?.cardPolicy,structure=card&&[card.target,card.tp1Stop].some(x=>x==='ltf'||x==='htf')?Structure.create(bySymbol,seeds,unit):null;
 for(const s of symbols){const arr=bySymbol[s],map=new Map(arr.map(r=>[+r[0],r.map(Number)]));for(let t=start;t<end;t+=unit){const r=map.get(t);if(!r||r[6]!==t+unit-1||![r[1],r[2],r[3],r[4]].every(Number.isFinite)||r[3]<=0||r[3]>Math.min(r[1],r[4])||r[2]<Math.max(r[1],r[4]))throw Error(s+' tarihsel USD-M mum kapsamı eksik.');}data[s]=map;
  if(!Array.isArray(funding[s]))throw Error(s+' tarihsel fonlama kapsamı eksik.');
  for(const x of funding[s]){const t=+x.fundingTime;if(!Number.isFinite(t)||!Number.isFinite(+x.fundingRate)||!(+x.markPrice>0))throw Error(s+' fonlama verisi geçersiz.');if(t<start||t>=end)continue;const b=Math.floor(t/unit)*unit;if(!fundAt.has(b))fundAt.set(b,{});const z=fundAt.get(b);(z[s]||(z[s]=[])).push(x);}
 }
 for(const c of candidates||[]){if(!data[c.symbol]||!Number.isSafeInteger(c.entryAt)||c.entryAt%unit||c.entryAt<start||c.entryAt>=end)continue;(byAt.get(c.entryAt)||byAt.set(c.entryAt,[]).get(c.entryAt)).push(c);}
 let state=P.create('historical:'+start,start,wallet);const q=(price,at)=>({source:'BINANCE_USDM',historical:true,bid:price,ask:price,exchangeAt:at,receivedAt:at});
 function evidence(t){const z={};if(structure)for(const p of Object.values(state.positions))for(const rule of ['ltf','htf']){const e=structure.evidence(p.sym,p.tf,rule,p.side,t);if(e)z[p.sym+'|'+p.tf+'|'+rule+'|'+p.side]=e;}return z;}
 for(let t=start;t<end;t+=unit){const c=byAt.get(t)||[],active=Object.values(state.positions);if(!active.length&&!c.length)continue;
  const opens=Object.fromEntries(symbols.map(s=>[s,q(data[s].get(t)[1],t)])),events=fundAt.get(t)||{},struct=evidence(t);
  state=P.advance(state,{market:'BINANCE_USDM',now:t,quotes:opens,candidates:c,funding:events,historical:true,historicalPhase:'open',historyPeriod:unit,structures:struct});
  const at=t+unit-1,closes=Object.fromEntries(symbols.map(s=>[s,q(data[s].get(t)[4],at)]));
  for(const phase of ['stop','tp1','poststop','tp2']){
   if(!Object.keys(state.positions).length)break;
   const pq={};
   for(const p of Object.values(state.positions)){const b=data[p.sym].get(t),adverse=p.side===1?b[3]:b[2],favorable=p.side===1?b[2]:b[3];let val=b[4];
    if(phase==='stop'||phase==='poststop'){if(p.side*(adverse-p.sl)<=0)val=p.sl;}
    else if(phase==='tp1'&&!p.tp1Hit&&Number.isFinite(p.tp1)&&p.side*(favorable-p.tp1)>=0)val=p.tp1;
    else if(phase==='tp2'&&Number.isFinite(p.tp2)&&p.side*(favorable-p.tp2)>=0)val=p.tp2;
    pq[p.positionKey||p.sym]=q(val,at);
   }
   state=P.advance(state,{market:'BINANCE_USDM',now:at,quotes:closes,positionQuotes:pq,funding:events,historical:true,historicalPhase:phase,historyPeriod:unit,structures:struct});
  }
  // Mark actual close after the simulated threshold sequence, with no extra
  // fills, so remaining positions have honest unrealised P/L at the test end.
  if(Object.keys(state.positions).length)state=P.advance(state,{market:'BINANCE_USDM',now:at,quotes:closes,historical:true,historicalPhase:'mark',historyPeriod:unit,funding:events});
 }
 const open=Object.values(state.positions),net=P.equity(state)-state.cfg.initial;
 return {mode:'PAPER_BACKTEST',timePrecision:'CANDLE',executionAssumption:'Adverse intrabar stop first; then TP1, risk-only stop, TP2. Entry at actual next candle open; spread not available historically, configured slip/fees. No exchange fills.',start,end,unit,initial:state.cfg.initial,final:P.equity(state),net,dd:state.maxDdPct/100,open:open.length,closed:state.ledger.length,ledger:state.ledger,openPositions:open,fees:state.fees,blocked:state.cardBlocked||{}};
}
return {run};
});

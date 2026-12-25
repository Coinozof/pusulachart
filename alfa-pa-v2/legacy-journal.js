/* Legacy open positions are managed from durable trade rows, never chart candles or a replay.
   Migration is read-only when a pre-existing partial fill lacks a reliable remaining quantity. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaLegacyAlfa=api;})(globalThis,function(){'use strict';
function mark(row,quote,cfg,now){
 if(!row||row.status!=='open'||row.botTag!=='ALFA BOT'||row.engineVersion||/\[Backtest\]/i.test(row.note||''))return null;
 const bid=+quote?.bidPrice,ask=+quote?.askPrice,at=+quote?.time;
 if(quote?.symbol!==String(row.sym||'').replace(/\.P$/,'')||!(bid>0&&ask>=bid&&Number.isSafeInteger(at)&&at>=row.entryAt&&at<=now&&now-at<=15000&&at>(row.markAt||0)))return null;
 const side=row.side==='LONG'?1:row.side==='SHORT'?-1:0,price=side===1?bid:ask,initial=row.qty;
 let remaining=Number.isFinite(row.remainingQty)?row.remainingQty:row.tp1Taken?NaN:initial;
 if(!side||!(initial>0&&remaining>0&&remaining<=initial&&row.entry>0&&row.mark>0&&Number.isFinite(row.pnl)&&row.stop>0&&row.tp1>0&&row.tp2>0))return null;
 const fee=(row.paperFeePct??cfg?.commissionPct??.05)/100,part=(row.paperTp1Pct??cfg?.tp1CloseRatio??50)/100,be=row.paperMoveBE??cfg?.moveToBeOnTp1??true;
 if(!(fee>=0&&fee<=.01&&part>0&&part<1))return null;
 let realized=Number.isFinite(row.paperRealized)?row.paperRealized:row.pnl-side*(row.mark-row.entry)*remaining;
 const next={...row,mark:price,markAt:at},close=(qty)=>{const net=side*(price-row.entry)*qty-fee*price*qty;realized+=net;remaining-=qty;return net;};
 if(side*(price-row.stop)<=0){close(remaining);Object.assign(next,{reason:row.beArmed?'be':'sl',reasonDetail:row.beArmed?'BE_STOP':'STOP_LOSS'});}
 else {
   if(!row.tp1Taken&&side*(price-row.tp1)>=0){next.realizedPartialPnl=close(Math.min(initial*part,remaining));next.tp1Taken=true;next.tp1At=at;if(be){next.stop=row.entry;next.beArmed=true;}}
   if(side*(price-row.tp2)>=0){close(remaining);next.reason='tp';next.reasonDetail='TP2_TARGET';}
 }
 if(remaining<=initial*1e-9){remaining=0;Object.assign(next,{status:'closed',t:at,exit:price});}
 next.remainingQty=remaining;next.paperRealized=realized;next.pnl=Number((realized+side*(price-row.entry)*remaining).toFixed(2));
 // A repeated identical mark incurs no storage writes unless a fill/stop transition occurred.
 if(next.status===row.status&&next.mark===row.mark&&next.pnl===row.pnl&&next.tp1Taken===row.tp1Taken)return null;
 return next;
}
return {mark};
});

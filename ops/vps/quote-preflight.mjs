// Test a prospective VPS with public Binance USD-M quotes only.
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {pilotQuotes} from '../../cloudflare/exit-pilot.mjs';

export async function probeQuotes({samples=12,interval=5000,read=pilotQuotes,clock=Date.now,pause=delay}={}) {
  if (!Number.isSafeInteger(samples) || samples<2 || samples>120 ||
      !Number.isFinite(interval) || interval<3000) throw Error('Invalid probe window');
  const symbols=['BTCUSDT','ETHUSDT'], result={samples,attempted:0,valid:0,stop:null,details:[]};
  const seen=new Map();
  for (let i=0;i<samples;i++) {
    if (i) await pause(interval);
    const {status,quotes}=await read();
    result.attempted++;
    if ([401,403,418,429,451].includes(status)) {
      result.stop='HTTP '+status;
      break; // Respect explicit access or rate restrictions; don't rotate hosts or IPs.
    }
    const at=clock();
    const fresh=symbols.map(symbol=>{
      const q=quotes.get(symbol), stamp=q?.t;
      const good=status===200 && q && Number.isFinite(q.bid) && Number.isFinite(q.ask) && q.bid>0 && q.ask>=q.bid &&
        Number.isSafeInteger(stamp) && stamp>=at-5000 && stamp<=at+1500 && stamp>(seen.get(symbol)??0);
      if (good) seen.set(symbol,stamp);
      return {symbol,ageMs:Number.isSafeInteger(stamp)?at-stamp:null,valid:Boolean(good)};
    });
    const ok=fresh.every(quote=>quote.valid);
    if(ok)result.valid++;
    result.details.push({at:new Date(at).toISOString(),http:status,quotes:fresh});
  }
  result.ok=result.attempted===samples && result.valid===samples && !result.stop;
  return result;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const report=await probeQuotes({samples:Number(process.argv[2]??12)});
    console.log(JSON.stringify(report,null,2));
    process.exitCode=report.ok?0:1;
  } catch (error) {
    console.error(error.message);process.exitCode=2;
  }
}

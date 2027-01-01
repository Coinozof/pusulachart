// Binance USD-M public data only. Orders and account credentials are not part of this adapter.
import {compute, STEP, WARMUP} from './obvx-signals.mjs?v=1';
import {create, apply, history, mark} from './obvx-bot-engine.mjs?v=1';
import {historicalFunding} from './rev-czf-funding.mjs?v=1';
import {decodeKlines} from './don-czf-data.mjs?v=1';

export const FRAME='2h', MARKET='BINANCE_USDM', MAX_PAIRS=6;
const DAY=86400000;
export const boundary=t=>Math.floor(t/STEP)*STEP;
export const key=s=>s+'|'+FRAME;
export const defaults=Object.freeze({
  scope:'current', frame:FRAME, strategy:'tzlema', leverage:1, target:'reverse',
  maxPair:1, allocation:'percent', amount:100, cash:100, available:100, market:MARKET
});

// Reject other feeds, including plain spot tickers. Normalizing a mixed list
// before checking its members could silently turn spot picks into futures.
export function selectedSymbols(host,scope,radar='') {
  const lists=host?.favLists||[];
  const contents=l=>l?.pairs||l?.syms||l?.items||[];
  let picks;
  if(scope==='current') picks=[host?.curSym];
  else if(scope?.startsWith('pair:')) picks=[scope.slice(5)+'.P'];
  else if(scope==='all_favs') picks=[...lists.flatMap(contents),...(host.favs||[])];
  else if(scope==='radar'&&radar&&radar!=='all')
    picks=contents(lists.find(x=>String(x.id)===radar||x.name===radar));
  else if(scope?.startsWith('fl:')) picks=contents(lists.find(x=>'fl:'+x.id===scope));
  if(!picks?.length) throw Error('Bir Binance USD-M paritesi veya dolu liste seçin.');
  const symbols=new Set();
  for(const item of picks) {
    const name=String(item?.s??item?.symbol??item?.sym??item).toUpperCase();
    if(!/^[A-Z0-9]{2,25}USDT\.P$/.test(name)||
        item?.src&&item.src!=='bnf'||item?.venue&&item.venue!=='binance'||
        item?.kind&&item.kind!=='futures')
      throw Error('Yalnız Binance USD-M (.P) paritesi seçin. Diğer borsalar ve spot sözleşmeye dönüştürülmez.');
    if(scope?.startsWith('pair:')&&!host?.syms?.some(x=>(x?.s??x)===name&&(!x?.src||x.src==='bnf')))
      throw Error('Seçili Binance USD-M paritesi katalogda yok.');
    symbols.add(name.slice(0,-2));
  }
  if(symbols.size>MAX_PAIRS) throw Error('Listeyi bölün: OBV-X en fazla '+MAX_PAIRS+' parite tarar.');
  return [...symbols].sort();
}

async function candles(host,symbol,from,to,signal,progress) {
  const bars=[];
  for(let cursor=from;cursor<to;){
    signal?.throwIfAborted();
    const end=Math.min(cursor+1000*STEP,to);
    const data=await host.request('/klines',{symbol,interval:FRAME,startTime:cursor,endTime:end-1,limit:1000},signal);
    signal?.throwIfAborted();
    if(!Array.isArray(data)||!data.length||data.length>(end-cursor)/STEP)
      throw Error(symbol+' · 2 saatlik mumlar eksik.');
    for(const row of data) {
      if(!Array.isArray(row)||+row[0]!==cursor||row.slice(0,7).some(x=>x==null||String(x).trim()===''))
        throw Error(symbol+' · Mum sırası, fiyat veya hacim bilgisi eksik.');
      cursor+=STEP;
    }
    bars.push(...decodeKlines(data,STEP));
    progress?.((cursor-from)/(to-from));
  }
  return bars;
}

// Public USDT-M settlements are normally 8h apart (some symbols settle
// more often). Allow small exchange timing offsets; never assume missing funding is zero.
export function requireCoverage(symbol,rows,from,to) {
  const limit=4*STEP+120000;
  let prev=from;
  for(const r of rows) {
    if(+r.fundingTime-prev>limit)throw Error(symbol+' · Fonlama kayıtlarında boşluk var.');
    prev=+r.fundingTime;
  }
  if(to-prev>limit||to-from>=4*STEP&&!rows.length)throw Error(symbol+' · Fonlama doğrulanamadı.');
}

function decisions(bars,end) {
  const out=compute(bars,{now:end});
  if(!out.ready||out.latestClosedAt!==end)throw Error('2 saatlik kapanış ve hacim doğrulanamadı.');
  return out.signals;
}
export async function forwardSignal({host,symbol,anchor,end,previous,position,cache,signal}) {
  const prior=cache.get(symbol)||[];
  const start=prior.at(-1)?.closeTime??anchor;
  if(!Number.isSafeInteger(start)||start>end||end-start>60000*STEP)
    throw Error('OBV-X veri başlangıcı doğrulanamadı.');
  const bars=prior.concat(await candles(host,symbol,start,end,signal));
  const signals=decisions(bars,end);
  cache.set(symbol,bars);
  // Reconnecting after one or more missed candles: close the old direction
  // at a current quote if a reversal was missed. Never fill at a stale price.
  const missed=position&&end-previous>STEP&&signals.slice(-(end-previous)/STEP).includes(-position.side);
  return {at:end,entry:missed?-position.side:signals.at(-1),price:bars.at(-1).close,exitOnly:!!missed};
}

export async function backtest({host,policy,symbols,from,to,signal,onProgress=()=>{},now=Date.now()}) {
  const start=Date.parse(from+'T00:00:00Z'),end=Math.min(Date.parse(to+'T00:00:00Z')+DAY,boundary(now));
  const pairs=[...symbols].sort(),count=(end-start)/STEP;
  if(!(count>0)||!Number.isInteger(count)||!pairs.length||pairs.length>MAX_PAIRS||
      pairs.length*(count+WARMUP)>60000) throw Error('Geçerli, en fazla 60.000 mumluk bir test aralığı seçin.');
  let state=create(policy,pairs),proxyCount=0;
  const lanes=[],prices={};
  for(const symbol of pairs) {
    signal?.throwIfAborted();
    const progress=(part,what)=>onProgress(symbol,Math.floor(65*(lanes.length+part)/pairs.length),what);
    progress(0,'Kapanmış mumlar');
    const bars=await candles(host,symbol,start-WARMUP*STEP,end,signal,q=>progress(.7*q,'Kapanmış mumlar'));
    const funding=await historicalFunding(host.request.bind(host),symbol,start,end,signal,(q,phase)=>progress(.7+.3*q,phase));
    signal?.throwIfAborted();
    requireCoverage(symbol,funding.rows,start,end);
    proxyCount+=funding.proxyCount;
    lanes.push({symbol,bars,signals:decisions(bars,end),funding:funding.rows,next:0});
  }

  for(let i=0;i<=count;i++) {
    if(i%Math.max(1,Math.ceil(count/60))===0){
      onProgress(pairs.join(', '),65+Math.floor(34*i/count),'İşlemler');
      await new Promise(r=>setTimeout(r,0));
      signal?.throwIfAborted();
    }
    const at=start+i*STEP;
    for(const lane of lanes) {
      const {symbol,bars,signals,funding}=lane;
      const price=i===count?bars.at(-1).close:bars[i+WARMUP].open;
      const entry=i===count?0:signals[i+WARMUP-1]; // only the PREVIOUS candle decides
      prices[key(symbol)]=price;
      const first=lane.next;
      while(lane.next<funding.length&&funding[lane.next].fundingTime<=at)lane.next++;
      if(entry||first<lane.next&&state.positions[key(symbol)])
        state=apply(state,{symbol,frame:FRAME,event:{at,price,entry},
          funding:funding.slice(first,lane.next),historical:true});
    }
    mark(state,prices);
  }
  const {equity,unrealized}=mark(state,prices);
  if(!Number.isFinite(equity)||!Number.isFinite(unrealized))throw Error('Son değerleme yapılamadı.');
  const rows=history(state,prices).map(r=>({...r,backtest:true,source:'backtest'}));
  const initial=policy.cash*pairs.length,closed=state.ledger.length;
  const num=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:2,minimumFractionDigits:2});
  const summary='Geçmiş test tamamlandı · %100 · '+closed+' kapanan · '+(rows.length-closed)+' açık · '+
    'Başlangıç '+num(initial)+' USDT · Kasa '+num(state.cash)+' · Açık K/Z '+num(unrealized)+
    ' · Toplam '+num(equity)+' USDT · Net '+num(equity-initial)+' (%'+num((equity/initial-1)*100)+
    ') · Komisyon '+num(state.fees)+' · Fonlama '+num(state.funding)+' · 2 saatlik örneklemede en yüksek düşüş %'+num(state.drawdown*100)+
    ' · UTC · Kayma yok; açık işlemlerde tahmini kapanış ücreti dahil.'+
    (proxyCount?' '+proxyCount+' fonlama fiyatı Binance mark mumu açılışıyla tamamlandı.':'');
  return {version:1,completedAt:Date.now(),from,to,end,symbols:pairs,policy,summary,rows,initial,
    equity,unrealized,closed,fees:state.fees,funding:state.funding,drawdown:state.drawdown,proxyCount};
}

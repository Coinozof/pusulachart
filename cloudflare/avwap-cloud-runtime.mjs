/* Paper-only AVWAP execution on public Kraken Spot data.
 * The canonical shared 3/3 math and existing strategy/target functions are used.
 * No exchange credentials, order endpoints, fabricated flow or future candles. */
import '../avwap3x-panel.js';
import '../bot-settings-avwap.js';
import PolicyModule from '../bot-settings-policy.js';
import StructureModule from '../bot-settings-structure.js';
import NativeModule from '../bot-settings-native.js';
const P=globalThis.PusulaBotSettingsPolicy??PolicyModule;
const N=globalThis.PusulaNativeCard??NativeModule;
const S=globalThis.PusulaAvwap3xSim;
const A=globalThis.PusulaAvwapCard;
export const MARKET='KRAKEN_SPOT_PAPER',BOT='AVWAP-3XG',VERSION=1;
const M=60000,H=60*M,D=24*H;
const frames=Object.freeze({'15m':15,'30m':30,'1h':60,'2h':120,'4h':240,'6h':360,'12h':720,'1d':1440});
export const frameMs=f=>{if(!frames[f])throw Error('Desteklenmeyen AVWAP zaman dilimi.');return frames[f]*M;};
const native={'15m':15,'30m':30,'1h':60,'2h':60,'4h':240,'6h':60,'12h':240,'1d':1440};
const positive=x=>Number.isFinite(x)&&x>0;
const key=(s,f)=>s+'|'+f;
export function validate(input){
 const c=P.normalize(input?.policy??{}),symbols=[...new Set(input?.symbols??[])];
 if(!c.scope||!c.strategy||!c.frame||!positive(c.cash)||c.available==null||!c.allocation||!positive(c.amount)||!c.leverage||
   !symbols.length||symbols.length>6||symbols.some(s=>typeof s!=='string'||!(/^[A-Z0-9]{2,16}USDT$/).test(s)))throw Error('Kraken bulut denemesi için 1–6 USDT paritesi ve tam ayarlar gerekli.');
 if(c.aiScore!=null)throw Error('Binance piyasa nabzı/AI eşiği Kraken Spot için doğrulanmadı. Bu ayarla başlatılamaz.');
 if(['ltf','htf'].includes(c.target)||['ltf','htf'].includes(c.tp1Stop)||c.tp2Stop||c.tp3Stop)throw Error('Yapısal alt/üst zaman stopu bu Kraken bulut adayında henüz doğrulanmadı.');
 const strategy=S.strategy(input.strategy);
 if(!['protected','pure','net_1','net_2','net_5','tp1_1_pure'].includes(input.strategy?.tpMode)||c.strategy!=='all'&&c.strategy!==strategy.tpMode)throw Error('Özgün AVWAP çıkış şekli uyuşmuyor.');
 if(c.tp1Stop&&!['protected','tp1_1_pure'].includes(strategy.tpMode))throw Error('TP1 sonrası stop için gerçek kısmi AVWAP çıkışı gerekli.');
 if(c.leverage!==1)throw Error('Kraken Spot bulut denemesi yalnız 1x sanal referanslıdır; ayar değiştirilmedi.');
 const ordered=c.frame==='all'?Object.keys(frames):[c.frame];ordered.forEach(frameMs);
 // Kraken 720 native closes gives at most 119 complete 6h bars.
 if(ordered.includes('6h')&&Math.max(strategy.len1,strategy.len2,strategy.len3)>118)throw Error('Kraken 6 saat geçmiş mum sayısı seçilen AVWAP uzunluğuna yetmiyor.');
 return {policy:c,symbols,frames:ordered,strategy,maxOpen:Math.min(c.maxOpen??6,symbols.length),maxPerScan:Math.min(6,Math.max(1,Number(input.maxPerScan)||6))};
}
function aggregate(rows,step,period,at){
 const groups=new Map();
 for(const r of rows){const t=Number(r[0])*1000,o=+r[1],h=+r[2],l=+r[3],c=+r[4],v=+r[6];
  if(!Number.isSafeInteger(t)||t%step||t+step>at||![o,h,l,c,v].every(Number.isFinite)||l<=0||l>Math.min(o,c)||h<Math.max(o,c)||v<0)continue;
  const k=Math.floor(t/period)*period,a=groups.get(k)||[];a.push({t,o,h,l,c,v});groups.set(k,a);}
 return [...groups].sort((a,b)=>a[0]-b[0]).flatMap(([t,a])=>{a.sort((x,y)=>x.t-y.t);if(a.length!==period/step||a.some((x,i)=>x.t!==t+i*step))return [];
 return [{t,o:a[0].o,h:Math.max(...a.map(x=>x.h)),l:Math.min(...a.map(x=>x.l)),c:a.at(-1).c,v:a.reduce((s,x)=>s+x.v,0)}];});
}
async function get(endpoint,params,fetcher=fetch){
 const r=await fetcher('https://api.kraken.com/0/public/'+endpoint+'?'+new URLSearchParams(params),{method:'GET',redirect:'manual',signal:AbortSignal.timeout(7000),cf:{cacheTtl:0}});
 if(!r.ok)throw Object.assign(Error('Kraken '+endpoint+' HTTP '+r.status),{status:r.status,retryAfter:r.headers.get('Retry-After')});
 const v=await r.json();if(!Array.isArray(v.error)||v.error.length)throw Error('Kraken '+endpoint+': '+(v.error||[]).join(', ').slice(0,120));return v.result;
}
export async function resolvePairs(symbols,fetcher=fetch){
 const market=await get('AssetPairs',{},fetcher),mapping={};
 for(const symbol of symbols){const wanted=symbol==='BTCUSDT'?'XBTUSDT':symbol;const matches=Object.entries(market).filter(([_,r])=>r.status==='online'&&(r.altname===wanted||r.wsname?.replace('/','')===wanted));if(matches.length!==1)throw Error(symbol+' için benzersiz aktif Kraken USDT Spot paritesi yok.');mapping[symbol]=matches[0][0];}return mapping;
}
function only(result,pair){const data=Object.hasOwn(result,pair)?result[pair]:Object.entries(result).filter(([k])=>k!=='last').length===1?Object.entries(result).find(([k])=>k!=='last')[1]:null;if(!Array.isArray(data)&&!data)throw Error('Kraken parite eşleşmedi.');return data;}
export async function readBars(symbol,frame,pair,now,fetcher=fetch){
 const unit=native[frame],step=unit*M,period=frameMs(frame),end=Math.floor(now/period)*period;
 const result=await get('OHLC',{pair,interval:String(unit),since:String((Math.floor(now/step)*step-720*step)/1000)},fetcher);
 const rows=only(result,pair);if(!Array.isArray(rows))throw Error('Kraken mum verisi yok.');
 const bars=aggregate(rows,step,period,end).slice(-152);
 if(!bars.length||bars.at(-1).t+period!==end||bars.some((b,i)=>i&&b.t!==bars[i-1].t+period))throw Error(symbol+' kapanmış Kraken mum zinciri eksik.');
 return bars;
}
export function signal(bars,frame,strategy){
 const need=Math.max(24,strategy.len1,strategy.len2,strategy.len3),step=frameMs(frame);if(bars.length<need||bars.slice(-need).some((x,i,a)=>i&&x.t!==a[i-1].t+step))throw Error('AVWAP için doğrulanmış kapanmış mumlar eksik.');
 const m=A.signalMath(bars,strategy.len1,strategy.len2,strategy.len3),i=bars.length-1,b=bars[i],h3=m.h3Vis[i],l3=m.l3Vis[i],h=m.h1Vis[i]&&m.h2Vis[i]&&h3,l=m.l1Vis[i]&&m.l2Vis[i]&&l3,side=l&&!h?1:h&&!l?-1:0;
 return {at:b.t+step,price:b.c,side,h3,l3,line:side===1?m.m3.botL[i]:side===-1?m.m3.topH[i]:null,frame,frameMs:step};
}
export async function readQuote(symbol,pair,fetcher=fetch,clock=Date.now){
 const start=clock(),book=only(await get('Depth',{pair,count:'1'},fetcher),pair),now=clock();
 const bid=Number(book.bids?.[0]?.[0]),ask=Number(book.asks?.[0]?.[0]),bidAt=Number(book.bids?.[0]?.[2])*1000,askAt=Number(book.asks?.[0]?.[2])*1000,exchangeAt=Math.min(bidAt,askAt);
 if(!positive(bid)||!positive(ask)||ask<bid||!Number.isSafeInteger(bidAt)||!Number.isSafeInteger(askAt)||Math.max(bidAt,askAt)>now||now-exchangeAt>15000||now-start>8000)throw Error(symbol+' taze Kraken alış/satış kotasyonu yok.');
 return {symbol,source:MARKET,bid,ask,exchangeAt,receivedAt:now};
}
function quote(q,s,now){if(!q||q.symbol!==s||q.source!==MARKET||!positive(q.bid)||!positive(q.ask)||q.ask<q.bid||q.exchangeAt>q.receivedAt||q.receivedAt>now||now-q.exchangeAt>15000||now-q.receivedAt>5000)throw Error(s+' güncel Kraken kotasyonu yok.');return q;}
const px=(q,side,open)=>side===(open?1:-1)?q.ask:q.bid;
export function seed(config,pairs,events,now){
 const c=validate(config),boundaries={};for(const s of c.symbols)for(const f of c.frames){const e=events[key(s,f)];if(!e||e.at!==Math.floor(now/frameMs(f))*frameMs(f))throw Error('Başlangıçta güncel mum eksik.');boundaries[key(s,f)]=e.at;}
 return {version:VERSION,mode:'PAPER_ONLY',strategy:BOT,market:MARKET,state:'running',config:c,pairs,boundaries,startedAt:now,lastCheckedAt:now,polls:0,cash:c.policy.cash,peak:c.policy.cash,drawdown:0,equity:c.policy.cash,positions:{},ledger:[],sequence:0,fees:0,runId:crypto.randomUUID()};
}
function fee(p,n){return p.entry*n*p.feeRate;}
function close(r,p,price,now,reason,qty=p.qty){const cost=fee(p,qty),net=p.side*(price-p.entry)*qty-cost;
 r.cash+=net;r.fees+=cost;p.net+=net;p.fees+=cost;p.marginRemaining*=1-qty/p.qty;p.qty-=qty;p.fills.push({kind:reason,at:now,price,qty,net,fee:cost});
 if(p.qty<=1e-10){r.ledger.push({...p,status:'closed',exitAt:now,t:now,exit:price,exitPrice:price,pnl:p.net,cashAfter:r.cash,reason});delete r.positions[p.symbol];}
}
function mark(r){let u=0;for(const p of Object.values(r.positions)){const q=r.marks?.[p.symbol],price=q?px(q,p.side,false):p.entry;p.pnl=p.net+p.side*(price-p.entry)*p.qty-fee(p,p.qty);u+=p.side*(price-p.entry)*p.qty-fee(p,p.qty);}
 r.equity=r.cash+u;r.unrealized=u;r.peak=Math.max(r.peak,r.equity);r.drawdown=Math.max(r.drawdown,(r.peak-r.equity)/Math.max(r.peak,1e-9));}
export function step(record,{events={},quotes={},now}){
 if(record.strategy!==BOT||record.version!==VERSION||record.state!=='running')throw Error('AVWAP sunucu oturumu çalışmıyor.');
 const r=structuredClone(record),c=r.config.policy,strategy=r.config.strategy,ranked=[];r.marks??={};
 // Every position has fresh bid/ask before making any changes.
 for(const s of r.config.symbols)if(quotes[s])r.marks[s]=quote(quotes[s],s,now);
 for(const p of Object.values(r.positions)){const q=quote(quotes[p.symbol],p.symbol,now),price=px(q,p.side,false),e=events[key(p.symbol,p.frame)],newClose=e&&e.at>r.boundaries[key(p.symbol,p.frame)];
  const stop=positive(p.stop)&&p.side*(price-p.stop)<=0,target=positive(p.target)&&p.side*(price-p.target)>=0,native=newClose&&(p.side===1?e.h3:e.l3),reverse=newClose&&p.exitRule==='reverse'&&e.side===-p.side;
  if(stop||target||native||reverse){close(r,p,price,now,stop?'STOP':target?'TARGET':'AVWAP_3_REVERSE');continue;}
  if(p.partial&&!p.tp1Done&&p.side*(price-p.tp1)>=0){close(r,p,price,now,'TP1',p.qty*.5);p.tp1Done=true;const chosen=N.afterTp(c,p,{});if(positive(chosen))p.stop=chosen;else if(strategy.tpMode==='protected'&&!c.tp1Stop)p.stop=p.side===1?Math.max(p.stop??0,p.entry):Math.min(p.stop??Infinity,p.entry);}
  if(p.tp1Done&&strategy.tpMode==='protected'&&!c.tp1Stop){p.bestPrice=p.side===1?Math.max(p.bestPrice,price):Math.min(p.bestPrice,price);const st=p.bestPrice-p.side*p.entry*.015*1.1;p.stop=p.side===1?Math.max(p.stop,st):Math.min(p.stop,st);}
 }
 for(const [k,e] of Object.entries(events)){const [symbol,frame]=k.split('|'),previous=r.boundaries[k];if(!r.config.symbols.includes(symbol)||!r.config.frames.includes(frame)||e.at<=previous)continue;
  r.boundaries[k]=e.at;
  const gap=e.at<=Number(r.resumeFloor||0)||e.at-previous>frameMs(frame)||now-e.at>=Math.min(frameMs(frame),900000);
  if(!gap&&e.side&&e.line>0&&!r.positions[symbol]&&quotes[symbol]){const q=quote(quotes[symbol],symbol,now),price=px(q,e.side,true),score=S.proximity(price,e.line)?.score;ranked.push({...e,symbol,price,score});}
 }
 ranked.sort((a,b)=>b.score-a.score||b.frameMs-a.frameMs||a.symbol.localeCompare(b.symbol));let count=0;
 for(const e of ranked){if(count>=r.config.maxPerScan||Object.keys(r.positions).length>=r.config.maxOpen||r.positions[e.symbol])continue;
  const list=Object.values(r.positions);if(!N.slots(c,list.map(p=>({...p,tf:p.frame})),e.symbol,e.frame)||r.ledger.some(p=>p.symbol===e.symbol&&now-p.exitAt<60000))continue;
  const reserved=list.reduce((a,p)=>a+p.marginRemaining,0),size=N.size(c,{cash:r.cash,free:Math.max(0,r.cash-reserved)},{leverage:1,margin:100});
  if(!size)continue;const side=e.side===1?'LONG':'SHORT',z=S.planAt(e.price,side,{avwapTpMode:strategy.tpMode,avwapFeeFrac:strategy.feePct/100}),partial=['protected','tp1_1_pure'].includes(strategy.tpMode);
  const plan=z&&N.levels(c,e.price,e.side,{stop:z.stop,target:partial?z.tp2:z.tp1,tp1:partial?z.tp1:null},partial);if(!plan)continue;
  const qty=size.notional/e.price,id='avwap-cloud:'+r.startedAt+':'+(++r.sequence);
  r.positions[e.symbol]={id,symbol:e.symbol,sym:e.symbol+'.P',market:MARKET,botTag:BOT,frame:e.frame,side:e.side,entry:e.price,entryAt:now,signalAt:e.at,qty,initialQty:qty,marginRemaining:size.margin,value:size.notional,feeRate:strategy.feePct/100,net:0,fees:0,funding:0,status:'open',fills:[{kind:'ENTRY',at:now,price:e.price,qty}],bestPrice:e.price,...plan,tp1Done:false};count++;
 }
 if(r.ledger.length>=500){r.state='blocked';r.error='Sanal kayıt sınırı; işlemler korunuyor.';}
 r.lastCheckedAt=now;r.polls++;mark(r);return r;
}
export function pause(r,now){return {...r,state:'paused',pausedAt:now};}
export function closeMarket(record,quotes,now){if(record.state!=='paused')throw Error('Önce bot durdurulmalı.');const r=structuredClone(record);for(const p of Object.values(r.positions))quote(quotes[p.symbol],p.symbol,now);for(const p of Object.values(r.positions))close(r,p,px(quotes[p.symbol],p.side,false),now,'MANUAL_MARKET');mark(r);return r;}
export function summarize(r){if(!r)return null;const {ledger,positions,marks,...safe}=r;return {...safe,policy:r.config.policy,history:[...ledger,...Object.values(positions)].map(p=>({...p,side:p.side===1?'LONG':'SHORT',tf:p.frame,source:'ai_sim',testExchange:'kraken',cloudPaper:true,quote:'USDT',mark:p.status==='closed'?p.exit:(marks?.[p.symbol]?px(marks[p.symbol],p.side,false):p.entry),note:'AVWAP-3XG · Kraken Spot Bulut (sanal)'})),funding:0,lastClosedAt:Math.max(...Object.values(r.boundaries)),symbol:r.config.symbols[0],frame:r.config.policy.frame};}

// Reuse one native candle response per market/interval during a scan. Do not
// retain current candles across scans, or share account state across sessions.
export function oneScanFetcher(fetcher=fetch){const cache=new Map();return async(url,opts)=>{if(!url.includes('/OHLC?'))return fetcher(url,opts);if(!cache.has(url))cache.set(url,fetcher(url,opts));return (await cache.get(url)).clone();};}
export async function collect(config,pairs,boundaries,now,fetcher=fetch){const events={},read=oneScanFetcher(fetcher);for(const symbol of config.symbols)for(const frame of config.frames){const k=key(symbol,frame),edge=Math.floor(now/frameMs(frame))*frameMs(frame);if(boundaries?.[k]===edge)continue;events[k]=signal(await readBars(symbol,frame,pairs[symbol],now,read),frame,config.strategy);}return events;}

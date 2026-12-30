/* Native Alfa PA V2, account-scoped paper session on public Kraken Spot.
 * No exchange orders, no Binance prices mixed into the session. */
import Engine from '../alfa-pa-v2/paper-session.js';
import ScopeModule from '../bot-scope.js';
import StructureModule from '../bot-settings-structure.js';
import {candidates,variants} from './alfa-cloud-signal.mjs';
const P=globalThis.PusulaAlfaPaperV2??Engine,Scope=globalThis.PusulaBotScope??ScopeModule,S=globalThis.PusulaBotSettingsStructure??StructureModule;
export const BOT='ALFA-PA-V2',MARKET='KRAKEN_SPOT_PAPER',VERSION=1,FIVE=300000;
const H=3600000,D=24*H,BASE='https://api.kraken.com/0/public/',positive=x=>Number.isFinite(x)&&x>0;
export function validate(input){
 const symbols=[...new Set(input?.symbols??[])],frame=input?.frame,variant=input?.variant,minConfidence=input?.minConfidence,scope=input?.scope;
 if(!symbols.length||symbols.length>20||symbols.some(s=>typeof s!=='string'||!(/^[A-Z0-9]{2,25}USDT$/).test(s))||!Scope.isStandard(frame)||frame==='5m'||!(variant==='all'||Object.hasOwn(variants,variant))||!Number.isFinite(minConfidence)||minConfidence<55||minConfidence>100||!scope)throw Error('Alfa: geçerli 1–20 Kraken USDT Spot paritesi, zaman ve model gerekiyor.');
 const wallet=P.config(input.wallet);
 if(wallet.cardPolicy?.aiScore!=null)throw Error('Kraken Spot için Binance piyasa AI puanı doğrulanmadı; bu ayarla giriş çalıştırılmaz.');
 if(wallet.cardPolicy?.leverage>2)throw Error('Alfa sanal kaldıraç sınırı 2x; ayarlar değiştirilmedi.');
 return {symbols,scope,frame,variant,minConfidence,wallet};
}
async function get(endpoint,params,fetcher=fetch){
 const r=await fetcher(BASE+endpoint+'?'+new URLSearchParams(params),{method:'GET',redirect:'manual',signal:AbortSignal.timeout(7000),cf:{cacheTtl:0}});
 if(!r.ok)throw Object.assign(Error('Kraken '+endpoint+' HTTP '+r.status),{status:r.status,retryAfter:r.headers.get('Retry-After')});
 const v=await r.json();if(!Array.isArray(v.error)||v.error.length)throw Object.assign(Error('Kraken '+endpoint+': '+(v.error||[]).join(', ').slice(0,120)),{status:/rate limit|throttled/i.test((v.error||[]).join())?429:undefined});return v.result;
}
function only(r,pair){const keys=Object.keys(r||{}).filter(k=>k!=='last');if(keys.length!==1||!Object.hasOwn(r,pair)&&keys[0]!==pair)throw Error('Kraken parite yanıtı uyuşmuyor.');return r[keys[0]];}
export async function resolvePairs(symbols,fetcher=fetch){const a=await get('AssetPairs',{},fetcher),out={};for(const s of symbols){const target=s==='BTCUSDT'?'XBTUSDT':s,matches=Object.entries(a).filter(([_,r])=>r.status==='online'&&(r.altname===target||r.wsname?.replace('/','')===target));if(matches.length!==1)throw Error(s+' için aktif Kraken USDT paritesi yok.');out[s]=matches[0][0];}return out;}
export async function candles(pair,interval,boundary,prior=[],fetcher=fetch){
 const unit=interval*60000,end=Math.floor(boundary/unit)*unit,since=prior.length?prior.at(-1)[0]+unit:end-720*unit;
 if(prior.length&&since===end)return prior;
 const d=await get('OHLC',{pair,interval:String(interval),since:String(since/1000)},fetcher),raw=only(d,pair);
 if(!Array.isArray(raw))throw Error('Kraken OHLC yok.');
 const b=raw.map(x=>[Number(x[0])*1000,...x.slice(1,5).map(Number),Number(x[6]),Number(x[0])*1000+unit-1]).filter(x=>x[0]+unit<=end);
 const rows=[...new Map([...prior,...b].map(x=>[x[0],x])).values()].sort((a,b)=>a[0]-b[0]).slice(-720);
 if(rows.length<24||rows.at(-1)[0]+unit!==end||rows.some((r,i)=>!Number.isSafeInteger(r[0])||r[0]%unit||![r[1],r[2],r[3],r[4],r[5]].every(Number.isFinite)||!positive(r[3])||r[3]>Math.min(r[1],r[4])||r[2]<Math.max(r[1],r[4])||r[5]<0||r[6]!==r[0]+unit-1||i&&r[0]!==rows[i-1][0]+unit))throw Error('Kraken mum zinciri eksik; geçmişe işlem yok.');
 return rows;
}
export async function quote(symbol,pair,fetcher=fetch,clock=Date.now){const begin=clock(),[t,r]=await Promise.all([get('Ticker',{pair},fetcher),get('Trades',{pair,count:'1'},fetcher)]),now=clock(),ticker=only(t,pair),trades=only(r,pair),bid=Number(ticker.b?.[0]),ask=Number(ticker.a?.[0]),exchangeAt=Math.floor(+trades[0]?.[2]*1000);
 const q={symbol,source:MARKET,bid,ask,exchangeAt,receivedAt:now};if(now-begin>8000||!P.quote(q,now,MARKET))throw Error(symbol+' güncel Kraken alış/satış kotasyonu yok.');return q;}
export function create(input,pairs,now){
 const config=validate(input);return {version:VERSION,mode:'PAPER_ONLY',strategy:BOT,market:MARKET,state:'running',startedAt:now,lastCheckedAt:now,runId:crypto.randomUUID(),config,pairs,ledger:P.create('alfa-cloud-'+crypto.randomUUID(),now,config.wallet,MARKET),lastBoundary:null,polls:0,warm:{},scan:null,error:null};
}
export function scanPlans(config,symbol,raw,hours,days,boundary,start){
 if(raw.length<100||hours.length<100||days.length<100)throw Error(symbol+' Kraken ısınma geçmişi yetersiz, yeni giriş yok.');
 return candidates({market:MARKET,bySymbol:{[symbol]:raw},seeds:{[symbol]:{hours,days}},boundary,frame:config.frame,variant:config.variant,minTradeTs:start,minConfidence:config.minConfidence,wallet:config.wallet});
}
export function structures(record,raw,hours,days,boundary,symbol){
 const c=record.config.wallet.cardPolicy;if(!c||![c.target,c.tp1Stop].some(x=>x==='ltf'||x==='htf'))return {};
 const found={},z=S.create({[symbol]:raw},{[symbol]:{hours,days}},FIVE);
 for(const p of Object.values(record.ledger.positions))if(p.sym===symbol)for(const r of ['ltf','htf']){const evidence=z.evidence(symbol,p.tf,r,p.side,boundary);if(evidence)found[symbol+'|'+p.tf+'|'+r+'|'+p.side]=evidence;}
 return found;
}
export function advance(record,{now,quotes={},plans=[],structures={},scanBoundary=null,resumeFloor=0,mature=false,guardOnly=false}){
 if(record.strategy!==BOT||record.version!==VERSION||record.state!=='running')throw Error('Alfa bulut oturumu çalışmıyor.');
 const r=structuredClone(record),valid=plans.filter(p=>p.entryAt>=Math.max(r.startedAt,resumeFloor)&&p.entryAt<=now&&now-p.entryAt<=90000);
 // Risk is processed with current real quotes, never hypothetical historical fills.
 r.ledger=P.advance(r.ledger,{market:MARKET,now,quotes,candidates:valid,funding:{},fundingReady:true,structures});
 if(scanBoundary!=null)r.lastBoundary=scanBoundary;
 if(mature)r.warmReady=true;
 r.lastCheckedAt=now;r.polls++;r.error=null;r.nextAt=null;
 if(r.ledger.ledger.length>=500){r.state='blocked';r.error='Sanal işlem kayıt sınırı; kayıtlar korundu.';}
 return r;
}
export function pause(r,now){return {...r,state:'paused',pausedAt:now,scan:null};}
export function closeMarket(record,quotes,now){if(record.state!=='paused')throw Error('Önce Alfa Bulut Botu durdurulmalı.');const r=structuredClone(record);r.ledger=P.advance(r.ledger,{market:MARKET,now,quotes,manualCloseAll:true,funding:{},fundingReady:true});r.lastCheckedAt=now;return r;}
export function summary(r){
 if(!r)return null;
 const {ledger,scan,lastStructures,...safe}=r,history=[...ledger.ledger,...Object.values(ledger.positions)].map(p=>({id:p.id,symbol:p.sym,sym:p.sym,tf:p.tf,frame:p.tf,side:p.direction,status:p.status==='OPEN'?'open':'closed',entry:p.entry,entryAt:p.entryTs,exit:p.exitPrice,exitAt:p.exitTs,t:p.exitTs??null,qty:p.qty,remainingQty:p.remQty,value:p.entry*p.qty,pnl:p.realizedPnl+p.unrealPnl,mark:p.mark,quote:'USDT',riskCash:p.riskCash,fees:p.fees,funding:0,stop:p.sl,target:p.tp2,fills:p.fills,reason:p.closeReason,note:'ALFA BOT · Kraken Spot Bulut (sanal)',market:MARKET,source:'ai_sim',botTag:'ALFA BOT',testExchange:'kraken',cloudPaper:true}));
 return {...safe,history,policy:r.config.wallet.cardPolicy,cash:ledger.cash,equity:P.equity(ledger),fees:ledger.fees,drawdown:ledger.maxDdPct,events:ledger.events.slice(-30),pending:Object.values(ledger.pendingLimits||{}).map(p=>({symbol:p.symbol,tf:p.tf,limit:p.limit,side:p.side,expiry:p.expiry})),lastClosedAt:r.lastBoundary,unrealized:P.equity(ledger)-ledger.cash};
}
// Read a batch of exchange timestamps, then one fresh Ticker response for the
// requested markets. No fabricated quote timestamp or stale per-pair fallback.
export async function quotesFor(symbols,pairs,fetcher=fetch,clock=Date.now){
 const seen={},queue=[...new Set(symbols)];await Promise.all(Array.from({length:Math.min(5,queue.length)},async()=>{while(queue.length){const s=queue.shift();try{const r=only(await get('Trades',{pair:pairs[s],count:'1'},fetcher),pairs[s]);const t=Math.floor(+r[0]?.[2]*1000);if(Number.isSafeInteger(t))seen[s]=t;}catch(_){}}}));const wanted=Object.keys(seen);if(!wanted.length)return {};
 const result=await get('Ticker',{pair:wanted.map(s=>pairs[s]).join(',')},fetcher),now=clock(),out={};
 for(const s of wanted){let q=result[pairs[s]];if(!q)continue;const bid=Number(q.b?.[0]),ask=Number(q.a?.[0]),v={symbol:s,source:MARKET,bid,ask,exchangeAt:seen[s],receivedAt:now};if(P.quote(v,now,MARKET))out[s]=v;}return out;
}

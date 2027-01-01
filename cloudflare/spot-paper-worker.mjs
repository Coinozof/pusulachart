/* Isolated account-scoped spot-reference simulation, first REV-CZF daily pilot. */
import {spotCandles,spotTrade,seedServer,serverStep,summarize,pauseServer,failure,MARKET,frameStep,closeServerMarket} from './spot-paper-runtime.mjs';
import * as ALFA from './alfa-cloud-runtime.mjs';
import * as AV from './avwap-cloud-runtime.mjs';
const origin='https://coinozof.github.io';
const response=(x,status=200)=>Response.json(x,{status});
const wait=60000;
async function account(env,request,input){
 const bearer=request.headers.get('Authorization');
 if(!/^Bearer [a-f0-9]{64}$/.test(bearer||'')||! /^[a-z][a-z0-9_]{3,29}$/.test(input?.handle||''))return null;
 try{
  const res=await env.ACCOUNT_AUTH.fetch('https://pusula-hesap.coinozof.workers.dev/v1/account',{method:'POST',headers:{Origin:origin,Authorization:bearer,'Content-Type':'application/json'},body:JSON.stringify({action:'session',handle:input.handle}),signal:AbortSignal.timeout(8000)});
  if(!res.ok)return null;
  const x=await res.json();
  return x.account?.handle===input.handle&&/^[a-f0-9]{32}$/.test(x.account.id)?x.account.id:null;
 }catch{return null}
}
function validPolicy(p){
 if(!p||!Number.isFinite(p.cash)||p.cash<10||p.cash>100000||!Number.isFinite(p.available)||p.available<0||p.available>p.cash||p.leverage!==1||!['fixed','percent'].includes(p.allocation)||!Number.isFinite(p.amount)||p.amount<=0||p.allocation==='fixed'&&p.amount>p.available||p.allocation==='percent'&&p.amount>100||!['rev25','rev50','rev75'].includes(p.strategy))throw Error('İlk sunucu pilotu: günlük, tek parite ve 1× sanal işlem.');
 // Only accepted settings passed to shared engine. No hidden strategy change.
 const out={cash:p.cash,available:p.available,leverage:1,allocation:p.allocation,amount:p.amount,strategy:p.strategy,maxOpen:1,target:p.target||'reverse'};
 if(p.stopPct!=null){if(!Number.isFinite(p.stopPct)||p.stopPct<=0||p.stopPct>100)throw Error('Stop oranı geçersiz.');out.stopPct=p.stopPct;}
 if(p.tp1Stop!=null)out.tp1Stop=p.tp1Stop;
 return out;
}
// Only newly created archives get the original cash anchors. Never use the
// next session's wallet to price an older, potentially overlapping history.
function paperArchive(id,summary,initialCash){
 const {market,strategy,cash,fees,history}=summary;
 return {id,at:Date.now(),market,strategy,initialCash,cash,fees,history};
}
async function bounded(request){
 const rd=request.body?.getReader();if(!rd)throw Error('Boş istek');let n=0;const chunks=[];
 for(;;){const {done,value}=await rd.read();if(done)break;n+=value.length;if(n>4096){await rd.cancel();throw Error('İstek çok büyük.')}chunks.push(value)}
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export default{async fetch(req,env){
 const path=new URL(req.url).pathname,alfa=path==='/v1/alfa-paper',avwap=path==='/v1/avwap-paper';
 if(path!=='/v1/spot-paper'&&!alfa&&!avwap)return response({error:'Bulunamadı.'},404);
 if(req.headers.get('Origin')!==origin)return response({error:'Geçersiz kaynak.'},403);
 let r;
 if(req.method==='OPTIONS')r=new Response(null,{status:204});
 else if(req.method!=='POST')r=response({error:'Geçersiz yöntem.'},405);
 else{
  try{
   const input=await bounded(req);
   if(!(alfa?['start','status','stop','close','archive']:['start','status','stop','close']).includes(input.action)||input.market!==MARKET)r=response({error:'Geçersiz işlem.'},400);
   else{
    const id=await account(env,req,input);
    if(!id)r=response({error:'Hesap doğrulanamadı.'},401);
    else r=await env.SPOT_PAPER.get(env.SPOT_PAPER.idFromName((alfa?'kraken:alfa:':avwap?'kraken:avwap:':'kraken:')+id)).fetch('https://internal/'+(alfa?'alfa/':avwap?'avwap/':'')+input.action,{method:'POST',body:JSON.stringify(alfa||avwap?input.config??{}:{symbol:input.symbol,policy:input.policy,frame:input.frame})});
   }
  }catch{r=response({error:'Sunucu isteği geçersiz veya erişilemedi.'},400)}
 }
 const h=new Headers(r.headers);h.set('Access-Control-Allow-Origin',origin);h.set('Access-Control-Allow-Methods','POST, OPTIONS');h.set('Access-Control-Allow-Headers','Content-Type, Authorization');h.set('Cache-Control','no-store');return new Response(r.body,{status:r.status,headers:h});
}};
export class SpotPaperStore{
 constructor(ctx){this.ctx=ctx;this.running=null;}
 read(){return this.ctx.storage.get('session')}
 async fetch(req){
  const action=new URL(req.url).pathname;
  if(action.startsWith('/alfa/'))return this.alfaFetch(action.slice(6),req);
  if(action.startsWith('/avwap/'))return this.avwapFetch(action.slice(7),req);
  if(action==='/status')return response({mode:'PAPER_ONLY',session:summarize(await this.read())});
  if(action==='/stop'){
   // Preserves open positions and ledger. No implicit liquidation.
   await this.ctx.storage.transaction(async tx=>{await tx.put('stopEpoch',Date.now());const old=await tx.get('session');if(old)await tx.put('session',pauseServer(old,Date.now()));});await this.ctx.storage.deleteAlarm();
   return response({session:summarize(await this.read())});
  }
  if(action==='/close'){if(this.running)return response({error:'Başka bot işlemi sürüyor.'},409);this.running=this.marketClose().finally(()=>{this.running=null});return this.running;}
  if(action!=='/start')return response({error:'Bulunamadı.'},404);
  if(this.running)return response({error:'Başka başlatma işlemi sürüyor.'},409);
  this.running=this.start(req).finally(()=>{this.running=null});
  return this.running;
 }
 async start(req){
  try{
   const input=await req.json(),policy=validPolicy(input.policy),frame=input.frame||'1d',now=Date.now(),old=await this.read();frameStep(frame);
   if(old?.state==='blocked')return response({error:'Pilot güvenlik nedeniyle durdu; kayıtlar korunuyor.'},409);
   if(old?.state==='running')return response({session:summarize(old)},409);
   if(old){
    const previous={...old.ledger.policy};delete previous.market;
    if(old.symbol!==input.symbol||(old.frame||'1d')!==frame||JSON.stringify(previous)!==JSON.stringify(policy))return response({error:'Önce mevcut sanal oturumun geçmişi korunmalı; ayarlar değiştirilemez.'},409);
    await this.ctx.storage.setAlarm(now+wait);
    const resumed=await this.ctx.storage.transaction(async tx=>{const stop=await tx.get('stopEpoch'),current=await tx.get('session');
      if(Number(stop)>now||current?.state==='running')return false;
      await tx.put('session',{...old,state:'running',error:null,nextAt:null,runId:crypto.randomUUID()});return true;});
    if(!resumed)return response({error:'Başlatma durduruldu.'},409);
    return response({session:summarize(await this.read())});
   }
   const candles=await spotCandles(input.symbol,now,fetch,720,frame);let quote=null,stale=null;
   try{quote=await spotTrade(input.symbol)}catch(e){if(!e.stale)throw e;stale=e.message}
   const record=seedServer({symbol:input.symbol,policy,candles,now:Date.now(),frame});record.runId=crypto.randomUUID();record.lastQuote=quote;record.error=stale;
   // A stop while starting is authoritative; never quietly create a running
   // session after a stop was accepted.
   await this.ctx.storage.setAlarm(Date.now()+wait);
   const started=await this.ctx.storage.transaction(async tx=>{const stopEpoch=await tx.get('stopEpoch'),existing=await tx.get('session');
     if(Number(stopEpoch)>now||existing)return false;await tx.put('session',record);return true;});
   if(!started)return response({error:'Başlatma durduruldu.'},409);
   return response({session:summarize(record)});
  }catch(e){return response({error:String(e.message).slice(0,200)},400)}
 }
 async marketClose(){
  try{
   const now=Date.now();
   await this.ctx.storage.transaction(async tx=>{await tx.put('stopEpoch',now);const old=await tx.get('session');if(old)await tx.put('session',pauseServer(old,now));});
   await this.ctx.storage.deleteAlarm();const prior=await this.read();
   if(!prior||!Object.keys(prior.ledger.positions).length)return response({session:summarize(prior)});
   const quote=await spotTrade(prior.symbol);
   const committed=await this.ctx.storage.transaction(async tx=>{const cur=await tx.get('session');if(!cur||cur.runId!==prior.runId||cur.state!=='paused')return false;await tx.put('session',closeServerMarket(cur,quote,Date.now()));return true;});
   if(!committed)return response({error:'Oturum değişti; kayıtlar korundu.'},409);
   return response({session:summarize(await this.read())});
  }catch(e){return response({error:'Bot durduruldu; açık işlemler korundu. '+String(e.message).slice(0,120)},400);}
 }
 async alfaState(){
  const r=await this.read(),session=ALFA.summary(r),archives=await this.ctx.storage.get('alfa:archives')||[];
  // Archive rows are read-only, current metrics separate from historical accounts.
  return {mode:'PAPER_ONLY',session,archives};
 }
 async alfaFetch(action,req){
  if(action==='status')return response(await this.alfaState());
  if(action==='stop'){await this.ctx.storage.transaction(async tx=>{await tx.put('stopEpoch',Date.now());const old=await tx.get('session');if(old)await tx.put('session',ALFA.pause(old,Date.now()));});await this.ctx.storage.deleteAlarm();return response(await this.alfaState());}
  if(!['start','close','archive'].includes(action))return response({error:'Bulunamadı.'},404);
  if(this.running)return response({error:'Başka Alfa işlemi sürüyor.'},409);
  const task=action==='start'?this.alfaStart(req):action==='close'?this.alfaClose():this.alfaArchive();
  this.running=task.finally(()=>{this.running=null});return this.running;
 }
 async alfaStart(req){
  try{const input=await req.json(),config=ALFA.validate(input),now=Date.now(),old=await this.read();
   if(old?.state==='blocked'||old?.state==='running')return response({error:'Önce mevcut Alfa oturumu durdurulmalı; kayıtlar korundu.',...(await this.alfaState())},409);
   let record;if(old){if(JSON.stringify(old.config)!==JSON.stringify(config))throw Error('Önce mevcut Alfa oturumunu arşivleyin. Ayarlar değiştirilemez.');record={...old,state:'running',scan:null,error:null,nextAt:null,resumeFloor:now,runId:crypto.randomUUID()};}
   else {const pairs=await ALFA.resolvePairs(config.symbols);record=ALFA.create(input,pairs,now);}
   await this.ctx.storage.setAlarm(Date.now()+1000);
   const started=await this.ctx.storage.transaction(async tx=>{const stop=await tx.get('stopEpoch'),cur=await tx.get('session');if(Number(stop)>now||cur?.state==='running'||cur&&!old)return false;await tx.put('session',record);return true;});
   if(!started)return response({error:'Başlatma durduruldu.'},409);return response(await this.alfaState());
  }catch(e){return response({error:String(e.message).slice(0,200)},400);}
 }
 async alfaArchive(){
  try{await this.ctx.storage.transaction(async tx=>{const old=await tx.get('session');if(!old||old.state==='running'||Object.keys(old.ledger.positions).length||Object.keys(old.ledger.pendingLimits||{}).length)throw Error('Arşivlemeden önce bot durmalı, açık ve bekleyen işlemler tamamlanmalı.');
    const archives=await tx.get('alfa:archives')||[];if(archives.length>=20)throw Error('Arşiv sınırı dolu; eski kayıtlar korunuyor.');
    await tx.put('alfa:archives',[...archives,paperArchive(old.ledger.id,ALFA.summary(old),old.ledger.cfg.initial)]);await tx.delete('session');});
   await this.ctx.storage.deleteAlarm();return response(await this.alfaState());
  }catch(e){return response({error:String(e.message).slice(0,200)},400);}
 }
 async alfaClose(){
  try{const now=Date.now();await this.ctx.storage.transaction(async tx=>{await tx.put('stopEpoch',now);const old=await tx.get('session');if(old)await tx.put('session',ALFA.pause(old,now));});await this.ctx.storage.deleteAlarm();
   const prior=await this.read();if(!prior)return response(await this.alfaState());
   const symbols=[...new Set(Object.values(prior.ledger.positions).map(p=>p.sym))],quotes=await ALFA.quotesFor(symbols,prior.pairs);
   const committed=await this.ctx.storage.transaction(async tx=>{const cur=await tx.get('session');if(!cur||cur.runId!==prior.runId||cur.state!=='paused')return false;await tx.put('session',ALFA.closeMarket(cur,quotes,Date.now()));return true;});
   if(!committed)return response({error:'Oturum değişti; kayıtlar korundu.'},409);return response(await this.alfaState());
  }catch(e){return response({error:'Bot durduruldu; işlemler korunuyor. '+String(e.message).slice(0,120)},400);}
 }
 async alfaTape(r,symbol,boundary){
  const pair=r.pairs[symbol],entries=await Promise.all([5,60,1440].map(async interval=>{const key='alfa:ohlc:'+symbol+':'+interval,old=await this.ctx.storage.get(key)||[];
    let rows;try{rows=await ALFA.candles(pair,interval,boundary,old);}catch(e){if(e.status||!old.length)throw e;rows=await ALFA.candles(pair,interval,boundary,[]);}
    await this.ctx.storage.put(key,rows);return rows;}));return {raw:entries[0],hours:entries[1],days:entries[2]};
 }
 async alfaAlarm(old){
  if(old.state!=='running')return;const now=Date.now();await this.ctx.storage.setAlarm(now+wait);if(old.nextAt&&now<old.nextAt)return;
  let next,schedule=wait;
  try{
   const guardSymbols=[...new Set([...Object.values(old.ledger.positions).map(p=>p.sym),...Object.values(old.ledger.pendingLimits||{}).map(p=>p.symbol)])],guard=await ALFA.quotesFor(guardSymbols,old.pairs);
   next=ALFA.advance(old,{now:Date.now(),quotes:guard,structures:old.lastStructures||{}});
   const boundary=Math.floor(Date.now()/ALFA.FIVE)*ALFA.FIVE;
   if(next.state==='running'){
    if(!next.scan&&next.lastBoundary!==boundary)next.scan={boundary,remaining:[...next.config.symbols],plans:[],structures:{},coverage:[]};
    if(next.scan&&(next.scan.boundary!==boundary||next.warmReady&&Date.now()-next.scan.boundary>90000)){
      next.lastBoundary=next.scan.boundary;next.scan=null;next.error='Tarama güncelliğini kaybetti; geçmişe giriş yok.';
    }
    if(next.scan){
      const scan=next.scan;
      // Small batches stay within request limits and stop/resume checks;
      // risk quotes are processed every invocation, even during warmup.
      const batch=scan.remaining.splice(0,5),warming=!next.warmReady;
      for(const s of batch){try{const t=await this.alfaTape(next,s,scan.boundary);
        if(!warming){const x=ALFA.scanPlans(next.config,s,t.raw,t.hours,t.days,scan.boundary,Math.max(next.startedAt,next.resumeFloor||0));scan.plans.push(...x.candidates);Object.assign(scan.structures,ALFA.structures(next,t.raw,t.hours,t.days,scan.boundary,s));}
        // First scan validates availability without opening old setups.
        else ALFA.scanPlans(next.config,s,t.raw,t.hours,t.days,scan.boundary,Math.max(next.startedAt,scan.boundary));
        scan.coverage.push(s);next.warm[s]=true;
      }catch(e){if(e.status===429||e.status===418)throw e;next.error=String(e.message).slice(0,150);}}
      if(scan.remaining.length)schedule=1000;
      else if(warming){next.warmReady=next.config.symbols.every(s=>next.warm[s]);next.lastBoundary=scan.boundary;next.scan=null;}
      else if(scan.coverage.length!==next.config.symbols.length||Date.now()-scan.boundary>90000){next.lastBoundary=scan.boundary;next.scan=null;next.error='Eksik/geç veri: yeni işlem yok.';}
      else if(batch.length){scan.ready=true;schedule=1000;}
      else {
       const qSymbols=[...new Set([...guardSymbols,...scan.plans.map(p=>p.symbol)])],quotes=await ALFA.quotesFor(qSymbols,next.pairs);
       next=ALFA.advance(next,{now:Date.now(),quotes,plans:scan.plans,structures:scan.structures,scanBoundary:scan.boundary,resumeFloor:next.resumeFloor||0});next.lastStructures=scan.structures;next.scan=null;
      }
    }
   }
  }catch(e){next={...(next||old),error:String(e.message).slice(0,180),lastCheckedAt:now,nextAt:now+Math.max(e.status===429||e.status===418?120000:60000,Number(e.retryAfter||0)*1000||0),...([403,451].includes(e.status)?{state:'blocked'}:{})};}
  const saved=await this.ctx.storage.transaction(async tx=>{const cur=await tx.get('session');if(!cur||cur.state!=='running'||cur.runId!==old.runId)return false;await tx.put('session',next);return true;});
  if(saved&&next.state!=='running')await this.ctx.storage.deleteAlarm();else if(saved)await this.ctx.storage.setAlarm(Math.max(Date.now()+schedule,next.nextAt||0));
 }
 async avwapState(){return {mode:'PAPER_ONLY',session:AV.summarize(await this.read()),archives:await this.ctx.storage.get('avwap:archives')||[]};}
 async avwapFetch(action,req){
  if(action==='status')return response(await this.avwapState());
  if(action==='stop'){await this.ctx.storage.transaction(async tx=>{await tx.put('stopEpoch',Date.now());const old=await tx.get('session');if(old)await tx.put('session',AV.pause(old,Date.now()));});await this.ctx.storage.deleteAlarm();return response(await this.avwapState());}
  if(!['start','close'].includes(action))return response({error:'Bulunamadı.'},404);
  if(this.running)return response({error:'Başka bot işlemi sürüyor.'},409);
  this.running=(action==='start'?this.avwapStart(req):this.avwapClose()).finally(()=>{this.running=null});return this.running;
 }
 async avwapStart(req){
  try{const input=await req.json(),config=AV.validate(input),now=Date.now(),old=await this.read();
   if(old?.state==='blocked'||old?.state==='running')return response({error:'Önce mevcut bulut oturumu durdurulmalı; kayıtlar korundu.',session:AV.summarize(old)},409);
   let record;const changed=!!old&&JSON.stringify(old.config)!==JSON.stringify(config);
   if(changed&&Object.keys(old.positions).length)throw Error('Önceki açık AVWAP işlemleri korunuyor; önce kapatın.');
   if(old&&!changed)record={...old,state:'running',error:null,nextAt:null,resumeFloor:now,runId:crypto.randomUUID()};
   else{const pairs=await AV.resolvePairs(config.symbols),events=await AV.collect(config,pairs,null,now);record=AV.seed(input,pairs,events,now);}
   await this.ctx.storage.setAlarm(Date.now()+wait);
   const started=await this.ctx.storage.transaction(async tx=>{const stop=await tx.get('stopEpoch'),cur=await tx.get('session');if(Number(stop)>now||cur?.state==='running'||cur&&!old)return false;
    if(changed){if(cur?.runId!==old.runId||Object.keys(cur.positions).length)return false;const archives=await tx.get('avwap:archives')||[];if(archives.length>=20)throw Error('Arşiv sınırı dolu; önceki kayıtlar korunur.');await tx.put('avwap:archives',[...archives,paperArchive(old.runId,AV.summarize(old),old.config.policy.cash)]);}
    await tx.put('session',record);return true;});
   if(!started)return response({error:'Başlatma durduruldu.'},409);return response(await this.avwapState());
  }catch(e){return response({error:String(e.message).slice(0,200)},400);}
 }
 async avwapClose(){
  try{const now=Date.now();await this.ctx.storage.transaction(async tx=>{await tx.put('stopEpoch',now);const old=await tx.get('session');if(old)await tx.put('session',AV.pause(old,now));});await this.ctx.storage.deleteAlarm();
   const prior=await this.read();if(!prior||!Object.keys(prior.positions).length)return response({session:AV.summarize(prior)});
   const quotes=Object.fromEntries(await Promise.all(Object.keys(prior.positions).map(async s=>[s,await AV.readQuote(s,prior.pairs[s])])));
   const committed=await this.ctx.storage.transaction(async tx=>{const cur=await tx.get('session');if(!cur||cur.runId!==prior.runId||cur.state!=='paused')return false;await tx.put('session',AV.closeMarket(cur,quotes,Date.now()));return true;});
   if(!committed)return response({error:'Oturum değişti; kayıtlar korundu.'},409);return response(await this.avwapState());
  }catch(e){return response({error:'Bot durduruldu; işlemler korunuyor. '+String(e.message).slice(0,120)},400);}
 }
 async avwapAlarm(old){
  if(old.state!=='running')return;const now=Date.now();await this.ctx.storage.setAlarm(now+wait);if(old.nextAt&&now<old.nextAt)return;
  let next;try{const events=await AV.collect(old.config,old.pairs,old.boundaries,now),symbols=[...new Set([...Object.keys(old.positions),...Object.entries(events).filter(([k,e])=>e.side&&e.line>0).map(([k])=>k.split('|')[0])])];
   // Quote at the end of the scan; no stale or invented price.
   const quotes=Object.fromEntries(await Promise.all(symbols.map(async s=>[s,await AV.readQuote(s,old.pairs[s])])));
   next=AV.step(old,{events,quotes,now:Date.now()});next.error=null;next.nextAt=null;
  }catch(e){next={...old,error:String(e.message).slice(0,180),lastCheckedAt:now,nextAt:now+Math.max(60000,Number(e.retryAfter||0)*1000||0),...([403,451].includes(e.status)?{state:'blocked'}:{})};}
  const saved=await this.ctx.storage.transaction(async tx=>{const cur=await tx.get('session');if(!cur||cur.state!=='running'||cur.runId!==old.runId)return false;await tx.put('session',next);return true;});
  if(saved&&next.state!=='running')await this.ctx.storage.deleteAlarm();else if(saved&&next.nextAt>now+wait)await this.ctx.storage.setAlarm(next.nextAt);
 }
 async alarm(){
  const old=await this.read();if(old?.strategy===ALFA.BOT)return this.alfaAlarm(old);if(old?.strategy===AV.BOT)return this.avwapAlarm(old);if(!old||old.market!==MARKET||old.state!=='running')return;
  const now=Date.now();
  await this.ctx.storage.setAlarm(now+wait);
  let next;
  try{
   if(old.nextAt&&now<old.nextAt)return;
   const frame=old.frame||'1d',step=frameStep(frame),edge=Math.floor(now/step)*step;
   let candles=[];
   if(edge>old.candles.at(-1).closeTime){
    const missing=Math.floor((edge-old.candles.at(-1).closeTime)/step);
    if(missing>500)throw Object.assign(Error('Mum boşluğu sınırı aşıldı; kayıtlar korunuyor.'),{capacity:true});
    candles=await spotCandles(old.symbol,now,fetch,missing,frame);
   }
   const quote=await spotTrade(old.symbol);
   next=serverStep(old,{candles,quote,now:Date.now()});
  }catch(error){next=failure(old,error,Date.now());}
  const committed=await this.ctx.storage.transaction(async tx=>{const current=await tx.get('session');
   if(!current||current.state!=='running'||current.runId!==old.runId)return false;
   await tx.put('session',next);return true;});
  if(!committed)return;
  if(next.state==='blocked')await this.ctx.storage.deleteAlarm();
  else if(next.nextAt&&next.nextAt>now+wait)await this.ctx.storage.setAlarm(next.nextAt);
 }
}

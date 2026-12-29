/* Isolated account-scoped spot-reference simulation, first REV-CZF daily pilot. */
import {spotCandles,spotTrade,seedServer,serverStep,summarize,pauseServer,failure,MARKET,frameStep,closeServerMarket} from './spot-paper-runtime.mjs';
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
async function bounded(request){
 const rd=request.body?.getReader();if(!rd)throw Error('Boş istek');let n=0;const chunks=[];
 for(;;){const {done,value}=await rd.read();if(done)break;n+=value.length;if(n>4096){await rd.cancel();throw Error('İstek çok büyük.')}chunks.push(value)}
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export default{async fetch(req,env){
 if(new URL(req.url).pathname!=='/v1/spot-paper')return response({error:'Bulunamadı.'},404);
 if(req.headers.get('Origin')!==origin)return response({error:'Geçersiz kaynak.'},403);
 let r;
 if(req.method==='OPTIONS')r=new Response(null,{status:204});
 else if(req.method!=='POST')r=response({error:'Geçersiz yöntem.'},405);
 else{
  try{
   const input=await bounded(req);
   if(!['start','status','stop','close'].includes(input.action)||input.market!==MARKET)r=response({error:'Geçersiz işlem.'},400);
   else{
    const id=await account(env,req,input);
    if(!id)r=response({error:'Hesap doğrulanamadı.'},401);
    else r=await env.SPOT_PAPER.get(env.SPOT_PAPER.idFromName('kraken:'+id)).fetch('https://internal/'+input.action,{method:'POST',body:JSON.stringify({symbol:input.symbol,policy:input.policy,frame:input.frame})});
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
 async alarm(){
  const old=await this.read();if(!old||old.market!==MARKET||old.state!=='running')return;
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

/* One favorite-list resolver, timeframe plan combiner and shared read-only request cache. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaBotScope=api;})(globalThis,function(){'use strict';
const MAX=50,M=900000,H=3600000,D=24*H,W=7*D;
const ALL_FRAMES=Object.freeze(['15m','30m','1h','2h','4h','6h','12h','1d']);
const frameMs=tf=>({ '5m':300000,'15m':M,'30m':2*M,'1h':H,'2h':2*H,'4h':4*H,'6h':6*H,'12h':12*H,'1d':D,'1w':W })[tf];
function dueFrames(t){if(!Number.isSafeInteger(t)||t%M)return [];return ALL_FRAMES.filter(tf=>t%frameMs(tf)===0);}
function lastClosedWeek(rows,at,unit=M){const end=Math.floor((at+3*D)/W)*W-3*D,start=end-W;if(!Number.isInteger(W/unit))return null;const closed=rows.filter(r=>+r[0]>=start&&+r[0]<end);if(closed.length!==W/unit||closed.some((r,i)=>+r[0]!==start+i*unit||![1,2,3,4].every(k=>Number.isFinite(+r[k]))||r.length>6&&+r[6]!==+r[0]+unit-1))return null;const open=+closed[0][1],close=+closed.at(-1)[4];return {start,end,open,close,high:Math.max(...closed.map(x=>+x[2])),low:Math.min(...closed.map(x=>+x[3])),direction:Math.sign(close-open)};}

const FIVE=300000,FRAMES_V2=Object.freeze(['15m','30m','1h','2h','4h','6h','1d','1w']);
const labels={'all':'Tüm zamanlar','5m':'5 dakika','15m':'15 dakika','30m':'30 dakika','1h':'1 saat','2h':'2 saat','4h':'4 saat','6h':'6 saat','1d':'1 gün','1w':'1 hafta'};
const isStandard=v=>v==='all'||v==='5m'||v==='card:all'||v==='card:12h'||FRAMES_V2.includes(v); // retired 5m legacy execution state
function frameList(v){if(v==='card:all')return [...ALL_FRAMES];if(v==='card:12h')return ['12h'];if(v==='all')return [...FRAMES_V2];if(v==='5m')return [];if(FRAMES_V2.includes(v))return [v];throw Error('Geçersiz zaman seçimi.');}
const frameOptions=()=>['all',...FRAMES_V2].map(k=>'<option value="'+k+'"'+(k==='all'?' selected':'')+'>'+labels[k]+'</option>').join('');
const periodStart=(t,ms)=>{const shift=ms%W===0?3*D:0;return Math.floor((t+shift)/ms)*ms-shift;};
const isDue=(t,tf)=>periodStart(t,frameMs(tf))===t;
const modes={star:[['breakout','Kırılım'],['pullback','Geri çekilme'],['flag','Bayrak'],['reversal','Dönüş'],['fakeout','Sahte kırılım'],['range_fade','Bant dönüşü']],sniper:[['day','Perfect OB'],['swing','Perfect OB + üst zaman teyidi']],darula:[['reclaim','Hafta açılışı geri alımı']],bakome:[['fvg','Sweep + FVG + EMA']],fractal:[['tspot','C2 Sweep + CISD + T-Spot']],apex:[['sweep','Seans süpürmesi'],['fvg','Üst zaman FVG teması']]};
function modelOptions(key){const a=modes[key];return (a.length>1?[['all','Hepsi'],...a]:a).map(([k,v],i)=>'<option value="'+k+'"'+(!i?' selected':'')+'>'+v+'</option>').join('');}
function allowedModel(key,m,p){if(m==='all'||!m)return true;if(key==='star')return p.scenario?.toLowerCase().replace(/_(long|short)$/,'')===m;return true;}
// Use short 5-minute tapes for execution and native hourly/daily exchange bars for long lookbacks.
// Neither upsampling nor invented bars are permitted. Every coarse candle is closed before use.
const waitData=message=>Object.assign(Error(message),{status:503,dataWait:true});
async function readTape(h,symbol,start,end,signal,old,opts={}){
 const types=[[FIVE,'5m',start-3*D],[H,'1h',start-75*D],[D,'1d',start-1280*D]];if(opts.deepQuarter)types.push([M,'15m',start-36*D]);
 async function fetchRange(unit,interval,from,prior){
  const stop=periodStart(end,unit),begin=periodStart(from,unit),out=prior?[...prior]:[],next=out.length?+out.at(-1)[0]+unit:begin;
  for(let p=next;p<stop;){const askEnd=Math.min(stop,p+1500*unit),a=await read(h,'/klines',{symbol,interval,startTime:p,endTime:askEnd-1,limit:1500},signal);if(!Array.isArray(a))throw waitData(symbol+' '+interval+' mum verisi yok.');
   if(!a.length){if(!out.length&&askEnd<stop){p=askEnd;continue;}if(!out.length&&unit!==FIVE)return [];throw waitData(symbol+' '+interval+' kapanmış mum eksik.');}
   for(const r of a){const t=+r[0],o=+r[1],hi=+r[2],lo=+r[3],c=+r[4];if(!Number.isSafeInteger(t)||t%unit||t<p||t>=askEnd||+r[6]!==t+unit-1||!([o,hi,lo,c,+r[5]].every(Number.isFinite)&&lo>0&&lo<=Math.min(o,c)&&hi>=Math.max(o,c)&&+r[5]>=0)||out.length&&t!==+out.at(-1)[0]+unit)throw waitData(symbol+' '+interval+' eksik/geçersiz mum.');out.push(r);}
   p=+out.at(-1)[0]+unit;
  }return out;
 }
 const [bars,hours,days,quarters]=await Promise.all(types.map(([ms,tf,from],i)=>fetchRange(ms,tf,from,i===0?old?.bars:i===1?old?.hours:i===2?old?.days:old?.quarters)));
 if(!bars.length||+bars.at(-1)[0]+FIVE!==end)throw waitData(symbol+' son kapanış alınamadı.');
 let funding=[...(old?.funding||[])];for(let t=old?.end??start-3*D;t<end;){const a=await read(h,'/fundingRate',{symbol,startTime:t,endTime:end-1,limit:1000},signal);if(!Array.isArray(a))throw waitData(symbol+' fonlama alınamadı.');funding.push(...a);if(a.length<1000)break;const n=+a.at(-1).fundingTime+1;if(!(n>t))throw Error('Fonlama sayfası ilerlemiyor');t=n;}
 return {bars,hours,days,quarters,funding,end};
}
// Use the established Senior pulse basket for as-of 4h market context. Read
// only when the user enables the AI gate. No short-lived dashboard score is
// reused for history; a missing peer is excluded (the pulse engine checks coverage).
const PULSE_BASKET=Object.freeze(['AAVEUSDT','ADAUSDT','ATOMUSDT','AVAXUSDT','BCHUSDT','BNBUSDT','BTCUSDT','DOGEUSDT','DOTUSDT','ETCUSDT','ETHUSDT','FILUSDT','LINKUSDT','LTCUSDT','NEARUSDT','SOLUSDT','TRXUSDT','UNIUSDT','XLMUSDT','XRPUSDT']);
async function readPulseTape(h,symbols,start,end,signal,prior={}){
 const unit=4*H,stop=periodStart(end,unit),begin=periodStart(start,unit)-74*unit,universe=[...new Set([...PULSE_BASKET,...symbols.map(norm).filter(Boolean)])],pulseBars={},missing=[],queue=[...universe];let limited=false;
 async function one(s){let out=(prior[s]||[]).filter(r=>+r[0]>=begin&&+r[0]+unit<=stop);if(out.length&&+out[0][0]>begin)out=[];let at=out.length?+out.at(-1)[0]+unit:begin;
  try{while(at<stop){if(signal?.aborted)throw Error('Durduruldu.');if(limited)throw Error('Piyasa Nabzı veri sınırı');const e=Math.min(stop,at+1500*unit),rows=await read(h,'/klines',{symbol:s,interval:'4h',startTime:at,endTime:e-1,limit:1500},signal);if(!Array.isArray(rows))throw waitData(s+' Piyasa Nabzı eksik.');if(!rows.length){at=e;continue;}let prev=out.at(-1)?.[0];for(const r of rows){const t=+r[0];if(!Number.isSafeInteger(t)||t<at||t>=e||t%unit||+r[6]!==t+unit-1||prev!==undefined&&t<=+prev)throw waitData(s+' Piyasa Nabzı mum doğrulanamadı.');out.push(r);prev=t;}at=+out.at(-1)[0]+unit;}pulseBars[s]=out;
  }catch(err){if(signal?.aborted)throw err;if([418,429].includes(Number(err.status)))limited=true;missing.push(s);pulseBars[s]=out;}}
 await Promise.all(Array.from({length:Math.min(3,queue.length)},async()=>{while(queue.length){const s=queue.shift();if(limited){missing.push(s);pulseBars[s]=prior[s]||[];continue;}await one(s);}}));
 return {pulseBars,pulseUniverse:universe,pulseMissing:missing};
}
function series(x,s){const raw=x.bars[s].map(r=>r.slice(0,6).map(Number)),seed=x.seeds?.[s];if(seed)Object.defineProperty(raw,'seeds',{value:{quarters:(seed.quarters||[]).map(r=>r.slice(0,6).map(Number)),hours:(seed.hours||[]).map(r=>r.slice(0,6).map(Number)),days:(seed.days||[]).map(r=>r.slice(0,6).map(Number))}});return raw;}
function standardPlans(key,value,raw,s,cfg,engine){
 const frames=frameList(value),chosen=cfg.strategy||'all',set=modes[key];if(!set||chosen!=='all'&&!set.some(([id])=>id===chosen))throw Error('Geçersiz model.');
 const weeklyCache=new Map(),weeklyAt=t=>{const close=periodStart(t,W);if(!weeklyCache.has(close))weeklyCache.set(close,lastClosedWeek(raw.seeds?.days||[],close,D));return weeklyCache.get(close);};
 return frames.flatMap(tf=>{if(Number.isSafeInteger(cfg.onlyAt)&&['star','sniper','darula'].includes(key)&&!isDue(cfg.onlyAt,tf))return [];
 const ms=frameMs(tf),models=['sniper','apex'].includes(key)?(chosen==='all'?set.map(x=>x[0]):[chosen]):[chosen];return models.flatMap(model=>engine.candidates(raw,s,{...cfg,model,standard:true,unit:FIVE,signalMinutes:ms/60000,signalHours:ms/H,hours:ms/H,all8:true}).filter(p=>allowedModel(key,chosen,p)).map(p=>({...p,id:p.id+'|'+tf+'|'+(p.model||model),model:p.model||(key==='star'?p.scenario:model==='all'&&set.length===1?set[0][0]:model),signalTf:p.signalTf||tf,setupTf:tf,weekly:weeklyAt(p.signalAt),maxHoldMs:Math.max(D,Math.min(14*D,6*ms))})));});
}

function norm(x){const v=String(typeof x==='string'?x:x?.s||x?.sym||x?.symbol||'').trim().toUpperCase().replace(/^BINANCE:/,'').replace(/\.P$/,'');return /^[A-Z0-9]{2,25}USDT$/.test(v)?v:null;}
function rawList(x){return x?.pairs||x?.syms||x?.items||[];}
function options(h,{validated=false}={}){const a=[['current','Grafikteki parite'],['radar','Radar seçili favori listesi'],['all_favs','Tüm Favoriler']];if(validated)a.unshift(['validated','Araştırma kapsamı (20 parite)']);for(const l of h?.favLists||[])a.push(['fl:'+l.id,String(l.name||l.id)]);return a;}
function cardFrame(frame){if(frame==='all')return 'card:all';if(frame==='12h')return 'card:12h';if(ALL_FRAMES.includes(frame))return frame;throw Error('Ortak kart zaman seçimi geçersiz.');}
function cardSymbols(h){return [...new Set((h?.syms||[]).filter(x=>String(x?.s||x?.sym||x?.symbol||x).endsWith('.P')||['bnf','BINANCE_USDM'].includes(x?.ex||x?.exchange)).map(norm).filter(Boolean))].sort();}
function cardOptions(h,{validated=false}={}){return [...options(h,{validated}),...cardSymbols(h).map(x=>['pair:'+x,x+'.P'])];}
function resolve(h,scope,{radar='',defaults=[],max=MAX}={}){if(!h)throw Error('Parite listeleri hazır değil.');let raw;const lists=h.favLists||[];
 if(scope==='validated')raw=defaults;
 else if(scope==='current')raw=[h.curSym?.s];
 else if(scope?.startsWith('pair:')){const s=norm(scope.slice(5));if(!s||!cardSymbols(h).includes(s))throw Error('Seçili USD-M paritesi bulunamadı.');raw=[s];}
 else if(scope==='all_favs')raw=[...lists.flatMap(rawList),...(Array.isArray(h.favs)?h.favs:[])];
 else if(scope==='radar'){if(!radar||radar==='all')throw Error('Radar’da belirli favori listeyi seç.');const l=lists.find(x=>String(x.id)===String(radar)||String(x.name)===String(radar));if(!l)throw Error('Radar listesi bulunamadı.');raw=rawList(l);}
 else if(scope?.startsWith('fl:')){const l=lists.find(x=>'fl:'+x.id===scope);if(!l)throw Error('Favori liste bulunamadı.');raw=rawList(l);}
 else throw Error('Favori liste seç.');
 const a=[...new Set(raw.map(norm).filter(Boolean))];if(!a.length)throw Error('Seçilen listede USD-M USDT paritesi yok.');if(a.length>max)throw Error(a.length+' parite seçildi. Bu sanal motor '+max+' parite/oturum destekliyor; listeyi böl. Hiçbir parite sessizce atlanmadı.');return a;}
function fill(select,h,opts={}){if(!select)return;const value=select.value||opts.preferred||'',entries=options(h,opts);select.replaceChildren(...entries.map(([k,v])=>new Option(v,k)));if(entries.some(([k])=>k===value))select.value=value;}
const specs={star:{multi:[1,2,4],def:1,label:'h'},bakome:{multi:[15,30,60],def:15,label:'m'},darula:{multi:[1,2,4],def:1,label:'h'},apex:{multi:[15,30],def:15,label:'m'},fractal:{multi:[1,2,4,6],def:4,label:'h'}};
function frames(key,value){if(isStandard(value))return frameList(value);if(value==='all8'&&['star','sniper','bakome','darula','fractal','apex'].includes(key))return [...ALL_FRAMES];if(key==='sniper')return value==='day'?['15m']:value==='swing'?['4h']:['15m','4h'];const s=specs[key];if(!s)throw Error('Bot zaman seti tanımsız.');const v=value===undefined||value===''?s.def:value;if(v==='multi')return s.multi.map(x=>x+s.label);if(!s.multi.includes(+v))throw Error('Geçersiz zaman dilimi.');return [+v+s.label];}
function combine(key,value,raw,symbol,cfg,engine){if(isStandard(value))return standardPlans(key,value,raw,symbol,cfg,engine);if(value==='all8'&&['star','sniper','bakome','darula','fractal','apex'].includes(key)){const weekCache=new Map(),weeklyAt=t=>{const end=Math.floor((t+3*D)/W)*W-3*D;if(!weekCache.has(end))weekCache.set(end,lastClosedWeek(raw,end));return weekCache.get(end);};const framesToRun=Number.isSafeInteger(cfg.onlyAt)&&['star','sniper','darula'].includes(key)?dueFrames(cfg.onlyAt):ALL_FRAMES;return framesToRun.flatMap(tf=>engine.candidates(raw,symbol,{...cfg,signalMinutes:frameMs(tf)/60000,signalHours:frameMs(tf)/H,hours:frameMs(tf)/H,all8:true}).map(p=>({...p,id:p.id+'|'+tf,signalTf:p.signalTf||tf,setupTf:tf,weekly:weeklyAt(p.signalAt),maxHoldMs:Math.max(D,Math.min(14*D,6*frameMs(tf)))})));}if(key==='sniper')return engine.candidates(raw,symbol,cfg);const f=frames(key,value),s=specs[key];return f.flatMap(tf=>{const n=+tf.slice(0,-1),x=key==='star'||key==='fractal'?{hours:n}:key==='bakome'?{signalMinutes:n}:key==='darula'?{signalHours:n}:{signalMinutes:n};const a=engine.candidates(raw,symbol,{...cfg,...x});return f.length===1&&n===s.def?a:a.map(p=>({...p,id:p.id+'|'+tf,signalTf:key==='fractal'?'15m':tf,htf:key==='fractal'?tf:p.htf}));});}
// Inspection only: levels actually used by each strategy, not synthetic orders or trade signals.
function observations(key,bySymbol,at,engine,aggregator,value,x){const v2=isStandard(value),u=v2?FIVE:M;
 if(!Number.isFinite(at)||!aggregator?.aggregate)return [];
 const out=[];for(const [symbol,raw0]of Object.entries(bySymbol||{})){
  const raw=v2?series(x,symbol):raw0.filter(r=>+r[0]+M<=at).map(r=>r.slice(0,6).map(Number));
  const week=v2?lastClosedWeek(raw.seeds?.days||[],at,D):lastClosedWeek(raw,at),bakBias=key==='bakome'?engine.emaContext(raw,u):null,ltf=key==='apex'?aggregator.aggregate(raw.slice(-6),M,u).at(-1):null;
  for(const tf of (v2?frameList(value):ALL_FRAMES)){const ms=frameMs(tf),bars=aggregator.aggregate(raw,ms,u),b=bars.at(-1),i=bars.length-1;if(!b||b.t+ms>at||at-b.t-ms>=ms||i<2)continue;
   const emit=(side,limit,scenario,extra={})=>{if(Number.isFinite(limit)&&limit>0)out.push({symbol,tf,setupTf:tf,side,limit,scenario,observed:true,signalAt:b.t+ms,expiry:b.t+2*ms,weekly:week,...extra});};
   if(key==='star'){const q=engine.classify?.(bars,i);if(q&&(!v2||allowedModel(key,x.strategy,{scenario:q.kind})))emit(q.side,q.level,'STAR · '+q.kind,{score:q.score,model:q.kind});}
   else if(key==='sniper'&&i>=20){const pre=bars.slice(i-20,i),hi=Math.max(...pre.map(x=>x.h)),lo=Math.min(...pre.map(x=>x.l));emit(0,hi,'Sniper BOS üst referansı');emit(0,lo,'Sniper BOS alt referansı');if(aggregator.sweepAt(bars,i,1))emit(1,b.l,'Likidite süpürmesi (OB teyidi bekleniyor)');if(aggregator.sweepAt(bars,i,-1))emit(-1,b.h,'Likidite süpürmesi (OB teyidi bekleniyor)');}
   else if(key==='darula'){const q=engine.contexts(raw,u,ms).rows.at(-1);if(q?.weekOpen)emit(q.bias,q.weekOpen,'Darula sabit hafta açılışı',{checks:{trend:!!q.bias,pressure:engine.pressureAllowed(q)}});}
   else if(key==='bakome'){const side=bakBias(b.t+ms,b.c),a=bars[i-2],mid=bars[i-1],atr=aggregator.priorAtr(bars,i);if(side&&atr>0){const lo=side===1?a.h:b.h,hi=side===1?b.l:a.l;if(hi-lo>=.5*atr&&side*(mid.c-mid.o)>=.8*atr)emit(side,(lo+hi)/2,'BAKOME FVG · sweep/seans teyidi bekleniyor',{zoneLo:lo,zoneHi:hi});}}
   else if(key==='fractal'){const prev=bars[i-1],up=b.l<prev.l&&b.c>prev.l&&b.c<prev.h,dn=b.h>prev.h&&b.c<prev.h&&b.c>prev.l;if(up!==dn)emit(up?1:-1,(b.h+b.l)/2,'Fractal C2 Sweep · CISD / T-Spot bekleniyor',{zoneLo:b.l,zoneHi:b.h});}
   else if(key==='apex'){if(v2&&x.strategy!=='fvg'&&ms<=2*M){const ctx=engine.sessionTracker(ms);let active;for(const z of bars.slice(-Math.ceil(3*D/ms)))active=ctx(z);if(active)for(const [session,zone] of [['Asya',active.asia],['Londra',active.london]]){emit(-1,zone.hi,session+' teyitli seans tepesi (süpürme bekleniyor)',{model:'sweep'});emit(1,zone.lo,session+' teyitli seans dibi (süpürme bekleniyor)',{model:'sweep'});}}if(ltf&&(!v2||x.strategy!=='sweep'||ms>2*M)){const touched=engine.gapTracker(bars,ms)(ltf);for(const z of touched.slice(-2))emit(z.side,(z.lo+z.hi)/2,'APEX FVG teması · Kill Zone/CISD onayı bekleniyor',{zoneLo:z.lo,zoneHi:z.hi});}}
  }
  if(week&&(!v2||value==='all'||value==='1w'))out.push({symbol,tf:'1w',side:0,limit:week.open,zoneLo:week.low,zoneHi:week.high,scenario:'Son kapanmış haftalık bağlam',observed:true,signalAt:week.end,expiry:week.end+W,weekly:week});
 }
 return out;
}
function report(key,value,symbols,plans,observed=[]){const f=frames(key,value);return {frames:f,tracked:symbols.length,observations:observed,plans:plans.map(p=>({id:p.id,decisionAt:p.decisionAt,observedAt:p.observedAt,obAt:p.obAt,sweepAt:p.sweepAt,bosAt:p.bosAt,bosLevel:p.bosLevel,mss:p.mss,cisd:p.cisd,entryKind:p.entryKind,triggerLevel:p.triggerLevel,signalCandle:p.signalCandle,model:p.model,signalTf:p.signalTf,symbol:p.symbol,tf:p.setupTf||p.signalTf||(key==='sniper'?(p.mode==='swing'?'4h':'15m'):f[0]),side:p.side,score:p.score,limit:p.limit,stop:p.stop,target:p.target,signalAt:p.signalAt,expiry:p.expiry,scenario:p.scenario||p.model||p.mode||'',htf:p.htf,setupTf:p.setupTf,zoneLo:p.zoneLo,zoneHi:p.zoneHi,checks:p.checks||p.reasons||p.quality||null,weekly:p.weekly||null})).sort((a,b)=>b.score-a.score||a.symbol.localeCompare(b.symbol))};}
const cache=new Map(),active=new Map(),pending=[];let inFlight=0;function schedule(fn){return new Promise((resolve,reject)=>{pending.push({fn,resolve,reject});drain();});}function drain(){while(inFlight<6&&pending.length){const x=pending.shift();inFlight++;Promise.resolve().then(x.fn).then(x.resolve,x.reject).finally(()=>{inFlight--;drain();});}}function boundedParams(route,p){if(route!=='/klines'||!p)return p;const u=frameMs(p.interval),a=Number(p.startTime),b=Number(p.endTime),n=Number(p.limit);if(!u||p.startTime==null||p.endTime==null||!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||b<a||!Number.isSafeInteger(n)||n<1)return p;const count=Math.floor((b-periodStart(a+u-1,u))/u)+1;return count>0&&count<n?{...p,limit:count}:p;}
function read(h,route,params,signal){params=boundedParams(route,params);if(!h?.request)return Promise.reject(Error('USD-M bağlantısı hazır değil.'));if(h.centralFuturesData===true)return signal?.aborted?Promise.reject(Error('İptal')):h.request(route,params,signal);const cacheable=['/klines','/fundingRate'].includes(route)&&Number.isFinite(+params?.endTime)&&+params.endTime<Date.now();if(!cacheable)return h.request(route,params,signal);const key=route+'?'+Object.keys(params).sort().map(k=>k+'='+params[k]).join('&'),now=Date.now(),hit=cache.get(key);if(signal?.aborted)return Promise.reject(Error('İptal'));if(hit&&now-hit.at<120000)return Promise.resolve(hit.value);
 // Shared requests use their own lifetime. A caller cancellation must not cancel another bot's identical request.
 let job=active.get(key);if(!job){job=schedule(()=>h.request(route,params,undefined)).then(value=>{if(Array.isArray(value)){if(cache.size>=120)cache.delete(cache.keys().next().value);cache.set(key,{value,at:Date.now()});}return value;}).finally(()=>active.delete(key));active.set(key,job);}
 if(!signal)return job;return new Promise((resolve,reject)=>{const abort=()=>reject(Error('İptal'));signal.addEventListener('abort',abort,{once:true});job.then(v=>{signal.removeEventListener('abort',abort);signal.aborted?reject(Error('İptal')):resolve(v)},e=>{signal.removeEventListener('abort',abort);reject(e)});});}
function describe(p){const checks=Array.isArray(p.checks)?p.checks.join(' · '):p.checks&&typeof p.checks==='object'?Object.entries(p.checks).filter(([,v])=>v===true).map(([k])=>k).join(' · '):'';return [p.scenario,checks,p.weekly?'Hafta: '+(p.weekly.direction>0?'yükseliş':p.weekly.direction<0?'düşüş':'yatay'):''].filter(Boolean).join(' · ')||'Kapanışla doğrulanan kurulum';}
function drawWatch(root,x){if(!root||!x)return;const box=document.createElement('div'),title=document.createElement('p');title.className='sc-ai-perf-sub';title.textContent=x.tracked+' parite · '+x.frames.join(' / ')+' · '+x.plans.length+' yeni kurulum · '+(x.observations?.length||0)+' yapı seviyesi';box.append(title);if(x.plans.length){const t=document.createElement('table');t.className='sc-ai-perf-table';for(const r of [['Parite','Zaman','Yön','Puan','Giriş','Kural / kurulum'],...x.plans.slice(0,50).map(p=>[p.symbol,p.tf,p.side===1?'LONG':'SHORT',p.score,p.limit,describe(p)])]){const tr=t.insertRow();for(const v of r)tr.insertCell().textContent=String(v);}box.append(t);}root.replaceChildren(box);}
return {cardFrame,cardSymbols,cardOptions,readPulseTape,FIVE,FRAMES_V2,frameOptions,frameList,isStandard,periodStart,isDue,modelOptions,readTape,series,MAX,M,H,ALL_FRAMES,frameMs,dueFrames,lastClosedWeek,norm,options,resolve,fill,frames,combine,observations,report,read,drawWatch,describe};
});

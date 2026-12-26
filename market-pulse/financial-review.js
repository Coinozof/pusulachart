/* PusulaChart Financial Review — original, read-only implementation.
 * Reference workflow: anthropics/financial-services (Apache-2.0), GL Reconciler,
 * audit-xls, morning-note, catalyst-calendar. No Claude/API key or paid provider.
 */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.PusulaFinancialReview=a;})(globalThis,function(){'use strict';
 const finite=n=>typeof n==='number'&&Number.isFinite(n),positive=n=>finite(n)&&n>0,nonnegative=n=>finite(n)&&n>=0;
 const validTs=(n,at)=>Number.isSafeInteger(n)&&n>0&&n<=at;
 const clean=(s,n=160)=>typeof s==='string'?s.trim().slice(0,n):'';
 const label=r=>clean(r.botTag,80)||'Bot adı eksik';
 const parity=r=>clean(r.sym,80).toUpperCase();
 const money=n=>Math.round(n*100)/100;
 const pairKey=r=>[clean(r.testExchange,20)||'kaynak-belirsiz',parity(r)].join('|');
 function actualScope(r){
   const bot=label(r),quote=clean(r.quote,12)||'Birim yok',engine=clean(r.engineVersion,40)||(r.researchPaper?'RESEARCH':'LEGACY_OR_UNKNOWN'),device=clean(r.runDevice,20)||r.source;let start=r.paperSessionStart,owner=r.paperRunOwner||r.mobileOwner;
   if(r.researchPaper&&typeof r.id==='string'){const m=r.id.match(/^research:[^:]+:([^:]+):(\d+):/);if(m){owner=owner||m[1];start=Number(m[2]);}}
   // Never assume a global shared wallet from identical account size.
   const known=typeof owner==='string'&&owner.length>0&&Number.isSafeInteger(start)&&start>0;
   const pa=r.engineVersion==='ALFA_PA2'&&typeof r.id==='string'?r.id.match(/^alfa_pa2-(\d{10,16})\|/):null;
   const session=known?start:pa?Number(pa[1]):null;
   return {key:JSON.stringify([bot,quote,engine,device,known?owner:'?',session,positive(r.account)?r.account:null]),bot,quote,known,engine,session};
 }
 function fillTimeline(r,at){
   if(!Array.isArray(r.realizedFills)||!r.realizedFills.length)return null;
   const fs=r.realizedFills.slice().sort((a,b)=>a.at-b.at);
   if(fs.some(f=>!f||!['ENTRY','STOP','TP1','TP2'].includes(f.kind)||!validTs(f.at,at)||f.at<r.entryAt||r.status==='closed'&&f.at>r.t||!positive(f.qty)||!positive(f.price)||!nonnegative(f.fee)))return null;
   let qty=0,entryQty=0,ev=[];
   for(const f of fs){if(f.kind==='ENTRY'){qty+=f.qty;entryQty+=f.qty;}else qty-=f.qty;if(qty< -1e-7)return null;ev.push({at:f.at,delta:(f.kind==='ENTRY'?1:-1)*f.qty*r.entry});}
   if(!(entryQty>0)||r.status==='closed'&&Math.abs(qty)>Math.max(1e-8,entryQty*1e-6)||r.status==='open'&&qty<=0)return null;
   return {events:ev,remaining:Math.max(0,qty)};
 }
 function closedFillCheck(r){
   if(!Array.isArray(r.realizedFills)||!finite(r.funding)||!finite(r.pnl))return {status:'MISSING'};
   const fills=r.realizedFills;
   if(fills.length<2||!fillTimeline(r,r.t))return {status:'INVALID'};
   const entry=fills.filter(f=>f.kind==='ENTRY'),exit=fills.filter(f=>f.kind!=='ENTRY');
   if(!entry.length||!exit.length)return {status:'MISSING'};
   const q=entry.reduce((s,f)=>s+f.qty,0),closedQty=exit.reduce((s,f)=>s+f.qty,0),entryValue=entry.reduce((s,f)=>s+f.price*f.qty,0),exitValue=exit.reduce((s,f)=>s+f.price*f.qty,0);
   const first=Math.min(...entry.map(f=>f.at));if(exit.some(f=>f.at<first)||Math.abs(q-closedQty)>Math.max(1e-8,q*1e-6))return {status:'INVALID'};
   const fees=fills.reduce((s,f)=>s+f.fee,0),net=(r.side==='LONG'?1:-1)*(exitValue-entryValue)-fees+r.funding,tolerance=.03+entryValue*1e-8;
   return {status:Math.abs(net-r.pnl)<=tolerance?'MATCH':'DIFFERENCE',net:money(net),difference:money(r.pnl-net)};
 }
 function audit(input,at=Date.now()){
   if(!Array.isArray(input))return {status:'UNAVAILABLE',rows:0,groups:[],findings:[],checkedAt:at};
   const rows=input.filter(r=>r&&['ai_sim','ai_sim_mobile'].includes(r.source)),seen=new Set(),groups=new Map(),findings=[],counts={invalid:0,duplicate:0,missingCosts:0,legacy:0,fillMatch:0,fillDiff:0,fillUnknown:0};
   const add=(kind,r,detail)=>{if(findings.length<100)findings.push({kind,bot:label(r),symbol:parity(r)||'—',detail});};
   for(const r of rows){
     const id=clean(r.id,512);
     if(id&&seen.has(id)){counts.duplicate++;add('DUPLICATE',r,'Tekrarlanan kayıt kimliği; toplam dışında.');continue;}if(id)seen.add(id);
     if(!id||!parity(r)||!['LONG','SHORT'].includes(r.side)||!['open','closed'].includes(r.status)||!positive(r.entry)||!validTs(r.entryAt,at)||r.status==='closed'&&(!validTs(r.t,at)||r.t<r.entryAt||!positive(r.exit)||!finite(r.pnl))){counts.invalid++;add('INVALID',r,'Kimlik, yön, fiyat veya zaman geçersiz; hesap dışında.');continue;}
     const s=actualScope(r),g=groups.get(s.key)||{bot:s.bot,quote:s.quote,sessionKnown:s.known,engine:s.engine,session:s.session,account:positive(r.account)?r.account:null,closed:0,open:0,wins:0,losses:0,reportedNet:0,rows:[],lossStreak:0,lossDirection:'',peakConcurrent:0,peakNotional:0,peakStoredRisk:0,overlapSamePair:0,notionalCoverage:0,riskCoverage:0,fillCoverage:0,fillBasisPeak:0,openStopRisk:0,openStopRiskCoverage:0};groups.set(s.key,g);
     if(r.status==='closed'){g.closed++;g.reportedNet+=r.pnl;if(r.pnl>0)g.wins++;else if(r.pnl<0)g.losses++;
       if(!nonnegative(r.fees)&&!nonnegative(r.entryFee)){counts.missingCosts++;add('COST_UNKNOWN',r,'Komisyon alanı yok, sıfır kabul edilmedi.');}
       const check=closedFillCheck(r);if(check.status==='MATCH')counts.fillMatch++;else if(check.status==='DIFFERENCE'){counts.fillDiff++;add('PNL_DIFF',r,'Dolumlar ve fonlamayla bildirilen net farkı: '+check.difference+' '+s.quote);}else if(check.status==='INVALID'){counts.fillUnknown++;add('FILL_INVALID',r,'Dolum/çıkış miktarı veya zaman bilgisi eksik/tutarsız.');}else counts.fillUnknown++;
       if(r.botTag==='ALFA BOT'&&r.engineVersion!=='ALFA_PA2')counts.legacy++;
     }else g.open++;
     // Original notional/risk are conservative interval estimates; partial execution and
     // independent sessions may differ. Only use stored fields when finite.
     const qty=positive(r.initialQty)?r.initialQty:positive(r.qty)?r.qty:null;
     const notional=positive(r.value)?r.value:qty?qty*r.entry:null;
     const risk=nonnegative(r.riskCash)?r.riskCash:null;
     if(notional!==null)g.notionalCoverage++;if(risk!==null)g.riskCoverage++;
     const timeline=fillTimeline(r,at);
     if(timeline){g.fillCoverage++;if(r.status==='open'&&positive(r.stop)){g.openStopRiskCoverage++;g.openStopRisk+=timeline.remaining*Math.max(0,(r.side==='LONG'?1:-1)*(r.entry-r.stop));}}
     g.rows.push({symbol:pairKey(r),side:r.side,start:r.entryAt,end:r.status==='closed'?r.t:at,pnl:r.status==='closed'?r.pnl:null,notional,risk,fillEvents:timeline?.events||[]});
   }
   const result=[];
   for(const g of groups.values()){
     const ev=[],closed=g.rows.filter(x=>finite(x.pnl)).sort((a,b)=>a.end-b.end||a.start-b.start);let streak=0,long=0,short=0;
     for(const r of closed){if(r.pnl<0){streak++;if(r.side==='LONG')long++;else short++;if(streak>g.lossStreak){g.lossStreak=streak;g.lossDirection=long===streak?'LONG':short===streak?'SHORT':'KARIŞIK';}}else streak=long=short=0;}
     for(const r of g.rows){if(r.end<=r.start)continue;ev.push({at:r.start,d:1,r},{at:r.end,d:-1,r});}
     ev.sort((a,b)=>a.at-b.at||a.d-b.d);let active=0,n=0,risk=0;const pairs=new Map();
     for(const x of ev){const k=x.r.symbol+'|'+x.r.side,prev=pairs.get(k)||0;if(x.d>0&&prev>0)g.overlapSamePair++;pairs.set(k,prev+x.d);active+=x.d;n+=x.d*(x.r.notional??0);risk+=x.d*(x.r.risk??0);g.peakConcurrent=Math.max(g.peakConcurrent,active);g.peakNotional=Math.max(g.peakNotional,n);g.peakStoredRisk=Math.max(g.peakStoredRisk,risk);}
     const exact=g.rows.flatMap(x=>x.fillEvents).sort((a,b)=>a.at-b.at||a.delta-b.delta);let basis=0;
     // Group same timestamp before evaluating. Partial fills release original entry basis.
     for(let i=0;i<exact.length;){const t=exact[i].at;let delta=0;while(i<exact.length&&exact[i].at===t)delta+=exact[i++].delta;basis+=delta;g.fillBasisPeak=Math.max(g.fillBasisPeak,basis);}
     g.reportedNet=money(g.reportedNet);g.peakNotional=money(g.peakNotional);g.peakStoredRisk=money(g.peakStoredRisk);g.fillBasisPeak=money(g.fillBasisPeak);g.openStopRisk=money(g.openStopRisk);
     g.notionalRatio=g.account&&g.notionalCoverage===g.rows.length?g.peakNotional/g.account:null;
     g.riskRatio=g.account&&g.riskCoverage===g.rows.length?g.peakStoredRisk/g.account:null;
     g.records=g.rows.length;delete g.rows;result.push(g);
   }
   result.sort((a,b)=>b.records-a.records||a.bot.localeCompare(b.bot));
   return {status:rows.length?'READY':'EMPTY',rows:rows.length,counts,groups:result,findings,checkedAt:at};
 }
 function httpUrl(v){try{const x=new URL(v);return ['http:','https:'].includes(x.protocol)?x.href:null;}catch{return null;}}
 function brief({news=[],events=[],calendarSource='',metrics={},now=Date.now()}={}){
   const H=3600000,uniq=new Set(),selected=[];
   for(const n of [...(Array.isArray(news)?news:[])].sort((a,b)=>(b?.ts||0)-(a?.ts||0))){
     const title=clean(n?.tr||n?.orig,240),url=httpUrl(n?.url),source=clean(n?.src,80);
     if(!title||!url||!source||!validTs(n.ts,now)||now-n.ts>24*H||uniq.has(title.toLowerCase()))continue;
     uniq.add(title.toLowerCase());selected.push({title,source,url,ts:n.ts,priority:n.priority==='high'?'Yüksek':n.cat==='macro'?'Makro':'Haber'});if(selected.length===5)break;
   }
   const calendar=(Array.isArray(events)?events:[]).filter(e=>e&&Number.isSafeInteger(e.ts)&&e.ts>=now&&e.ts<=now+7*24*H&&!e.dynamicFallback&&['high','med'].includes(e.imp)&&clean(e.title)).sort((a,b)=>a.ts-b.ts).slice(0,5).map(e=>({title:clean(e.title),cur:clean(e.cur,10),ts:e.ts,importance:e.imp,forecast:clean(e.fc,50),previous:clean(e.prev,50),source:clean(calendarSource,80)}));
   const macro=['fearGreed','btcDominance','vix','dxy','us10y','gold'].flatMap(key=>{const x=metrics[key];return x?.status==='READY'&&finite(x.value)&&validTs(x.eventAt,now)&&clean(x.source)?[{key,value:x.value,eventAt:x.eventAt,source:clean(x.source,80)}]:[];});
   return {news:selected,events:calendar,macro,checkedAt:now};
 }
 function sectors(snapshot){if(!snapshot||!Array.isArray(snapshot.rows))return null;const a=snapshot.rows.filter(r=>r?.group==='sector'&&finite(r.change)&&positive(r.price)&&finite(r.time));const sorted=a.slice().sort((a,b)=>b.change-a.change);return {count:a.length,total:11,up:a.filter(x=>x.change>0).length,down:a.filter(x=>x.change<0).length,flat:a.filter(x=>x.change===0).length,best:sorted.slice(0,3),worst:sorted.slice(-3).reverse(),at:snapshot.at};}
 return {audit,brief,sectors,closedFillCheck};
});

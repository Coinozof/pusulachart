(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./core.js'),require('../engine/portfolio.cjs'));else root.PusulaSeniorForward=factory(root.PusulaSeniorLive,root.PusulaSeniorPortfolio);})(typeof globalThis!=='undefined'?globalThis:this,function(Core,P){'use strict';
const VERSION=1;
function effectiveManifest(manifest,state){if(state?.settings?.mode!=='all')return manifest;return {...manifest,executionUnit:300000,config:{...manifest.config,tfs:[5/60,.25,.5,1,2,4,6,12,24,168],allFrames:true,models:['2022'],variant:['ipda','htf','myict'],coMode:'adaptive'}};}
function create(manifest,start){if(!Number.isSafeInteger(start)||start%manifest.executionUnit)throw Error('UTC oturum sınırı gerekli');return {version:VERSION,modelId:manifest.modelId,start,lastBoundary:null,plans:[],inactive:[],reconnect:{},checkpoint:null};}
function digest(r){return r?JSON.stringify([r.final,r.dd,r.entries,r.ledger,r.openPositions,r.pendingOrders]):null;}
function prepare(input,manifest){const bars={},funding={};for(const s of manifest.symbols){const raw=input.lower[s];if(!raw?.length)throw Error(s+' verisi eksik');bars[s]=raw;funding[s]=input.funding[s]||[];}return P.prepare(bars,funding,manifest.executionUnit);}
function settings(s){const x=s.settings;if(x==null)return {};const {initial,risk,maxPositions,maxRisk,minScore,mode}=x;if(mode!=null&&!['all','validated'].includes(mode))throw Error('Oturum modu geçersiz.');if(![initial,risk,maxPositions,maxRisk,minScore].every(Number.isFinite)||initial<100||initial>1000000||risk<.001||risk>.01||!Number.isInteger(maxPositions)||maxPositions<1||maxPositions>3||maxRisk<risk||maxRisk>.03||minScore<0||minScore>100)throw Error('Sanal oturum ayarları geçersiz.');return {initial,risk,maxPositions,maxRisk,minScore};}
function replay(d,state,manifest,end){if(end<=state.start)return null;return P.simulate(d,state.plans,state.start,end,{...manifest.config,...settings(state),inactive:state.inactive,reconnect:state.reconnect});}
function advance(input,state,manifest){manifest=effectiveManifest(manifest,state);const t=input.boundary,u=manifest.executionUnit,now=input.observedAt;
 if(state.version!==VERSION||state.modelId!==manifest.modelId||input.lowerUnit!==u||!Number.isFinite(t)||t%u||now<t||now>=t+u||t<state.start||state.lastBoundary!==null&&t<=state.lastBoundary)throw Error('Eski veya geçersiz oturum/kapanış');
 settings(state);const d=prepare(input,manifest),s=JSON.parse(JSON.stringify(state)),prev=s.lastBoundary??s.start;
 const old=replay(d,s,manifest,prev);if(s.checkpoint!==null&&digest(old)!==s.checkpoint)throw Error('Önceki kayıt değişti; mevcut sonuç korunarak durduruldu.');
 if(s.lastBoundary!==null&&(input.paused||t>prev+u)){const quotes=input.reconnectQuotes||{},open=old?.openPositions||[];for(const p of open){const q=quotes[p.symbol];if(!q||q.source!=='BINANCE_USDM'||!Number.isFinite(q.price)||q.price<=0||!Number.isFinite(q.observedAt)||q.observedAt<t||q.observedAt>now)throw Error('Yeniden bağlantıda gerçek açık işlem fiyatı eksik.');}
  if(t>prev)s.inactive.push({from:prev,to:t});s.plans=s.plans.filter(p=>p.signalAt<prev);s.reconnect[t]=quotes;
 }
 const result=replay(d,s,manifest,t),scan=Core.scan(input,manifest);s.checkpoint=digest(result);s.plans.push(...scan.plans);s.lastBoundary=t;return {state:s,result,watch:scan.watch,blocked:scan.blocked,pulse:scan.pulse,newPlans:scan.plans.length,asOf:t,paperOnly:true};
}
return {VERSION,create,advance,digest,effectiveManifest};
});

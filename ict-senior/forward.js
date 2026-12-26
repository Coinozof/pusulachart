(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./core.js'),require('../engine/portfolio.cjs'));else root.PusulaSeniorForward=factory(root.PusulaSeniorLive,root.PusulaSeniorPortfolio);})(typeof globalThis!=='undefined'?globalThis:this,function(Core,P){'use strict';
const VERSION=1;
function effectiveManifest(manifest,state){if(!state?.settings?.symbols&&state?.settings?.mode!=='all')return manifest;const symbols=state?.settings?.symbols||manifest.symbols;if(!Array.isArray(symbols)||!symbols.length||symbols.length>50||new Set(symbols).size!==symbols.length||symbols.some(s=>!/^([A-Z0-9]{2,25})USDT$/.test(s)))throw Error('Geçersiz favori kapsamı');const m={...manifest,symbols,pulseUniverse:[...new Set([...manifest.pulseUniverse,...symbols])],fiveWatch:manifest.fiveWatch.filter(s=>symbols.includes(s))};if(state?.settings?.gridV2){
 const hours={'5m':1/12,'15m':.25,'30m':.5,'1h':1,'2h':2,'4h':4,'6h':6,'12h':12,'1d':24,'1w':168},mode=state.settings.mode,model=state.settings.model||'2022';
 const tfs=mode==='card:all'?[.25,.5,1,2,4,6,12,24]:mode==='card:12h'?[12]:mode==='all'?[.25,.5,1,2,4,6,24,168]:mode==='5m'?[]:[hours[mode]];if(tfs.some(x=>!x))throw Error('Geçersiz zaman');
 if(!['2022','ob','ote','silver','breaker','all'].includes(model))throw Error('Geçersiz model');
 return {...m,executionUnit:300000,config:{...manifest.config,tfs,allFrames:true,selectedOnly:true,models:model==='all'?['2022','ob','ote','silver','breaker']:[model],variant:['ipda','htf','myict'],coMode:'adaptive'}};
 }if(state?.settings?.mode==='all8')return {...m,executionUnit:900000,config:{...manifest.config,tfs:[.25,.5,1,2,4,6,12,24],allFrames:true,weeklyContextOnly:true,models:['2022'],variant:['ipda','htf','myict'],coMode:'adaptive'}};if(state?.settings?.mode!=='all')return m;return {...m,executionUnit:300000,config:{...manifest.config,tfs:[.25,.5,1,2,4,6,12,24,168],allFrames:true,models:['2022'],variant:['ipda','htf','myict'],coMode:'adaptive'}};}
function create(manifest,start){if(!Number.isSafeInteger(start)||start%manifest.executionUnit)throw Error('UTC oturum sınırı gerekli');return {version:VERSION,modelId:manifest.modelId,start,lastBoundary:null,plans:[],inactive:[],reconnect:{},checkpoint:null};}
function digest(r){return r?JSON.stringify([r.final,r.dd,r.entries,r.ledger,r.openPositions,r.pendingOrders]):null;}
function prepare(input,manifest){const bars={},funding={};for(const s of manifest.symbols){const raw=input.lower[s];if(!raw?.length)throw Error(s+' verisi eksik');bars[s]=raw;funding[s]=input.funding[s]||[];}const data=P.prepare(bars,funding,manifest.executionUnit);data.seeds=Object.fromEntries(manifest.symbols.map(s=>[s,{twoHours:input.upper[s]}]));return data;}
function settings(s){const x=s.settings;if(x==null)return {};const {initial,risk,maxPositions,maxRisk,minScore,mode}=x;if(mode!=null&&!['all','all8','validated',...(x.gridV2?['5m','15m','30m','1h','2h','4h','6h','12h','1d','1w','card:all','card:12h']:[])].includes(mode))throw Error('Oturum modu geçersiz.');if(![initial,risk,maxPositions,maxRisk,minScore].every(Number.isFinite)||initial<100||initial>1000000||risk<.001||risk>.01||!Number.isInteger(maxPositions)||maxPositions<1||maxPositions>3||maxRisk<risk||maxRisk>.03||minScore<0||minScore>100)throw Error('Sanal oturum ayarları geçersiz.');return {initial,risk,maxPositions,maxRisk,minScore,...(x.cardPolicy?{cardPolicy:x.cardPolicy}: {})};}
function replay(d,state,manifest,end){if(end<=state.start)return null;return P.simulate(d,state.plans,state.start,end,{...manifest.config,...settings(state),inactive:state.inactive,reconnect:state.reconnect});}
function advance(input,state,manifest){manifest=effectiveManifest(manifest,state);const t=input.boundary,u=manifest.executionUnit,now=input.observedAt;
 if(state.version!==VERSION||state.modelId!==manifest.modelId||input.lowerUnit!==u||!Number.isFinite(t)||t%u||now<t||now>=t+u||t<state.start||state.lastBoundary!==null&&t<=state.lastBoundary)throw Error('Eski veya geçersiz oturum/kapanış');
 settings(state);const d=prepare(input,manifest),s=JSON.parse(JSON.stringify(state)),prev=s.lastBoundary??s.start;
 const old=replay(d,s,manifest,prev);if(s.checkpoint!==null&&digest(old)!==s.checkpoint)throw Error('Önceki kayıt değişti; mevcut sonuç korunarak durduruldu.');
 if(s.lastBoundary!==null&&(input.paused||t>prev+u)){const quotes=input.reconnectQuotes||{},open=old?.openPositions||[];for(const p of open){const q=quotes[p.symbol];if(!q||q.source!=='BINANCE_USDM'||!Number.isFinite(q.price)||q.price<=0||!Number.isFinite(q.observedAt)||q.observedAt<t||q.observedAt>now)throw Error('Yeniden bağlantıda gerçek açık işlem fiyatı eksik.');}
  if(t>prev)s.inactive.push({from:prev,to:t});s.plans=s.plans.filter(p=>p.signalAt<prev);s.reconnect[t]=quotes;
 }
 const result=replay(d,s,manifest,t),scan=Core.scan(input,manifest);s.checkpoint=digest(result);s.plans.push(...scan.plans);s.lastBoundary=t;const watchPlans=s.plans.filter(p=>p.originalSignalAt<=t&&p.signalAt>=t&&p.expiry>now).map(p=>({...p,decisionAt:p.originalSignalAt,executionAt:p.signalAt}));return {state:s,result,watchPlans,watch:scan.watch,structures:scan.structures||[],blocked:scan.blocked,pulse:scan.pulse,newPlans:scan.plans.length,asOf:t,paperOnly:true};
}
// Historical paper replay uses exactly the original closed-candle Core.scan
// at each selected signal boundary, then the same portfolio executor. Never
// use today's pulse or future rows in a candidate. Does not create an account session.
function historical(input,manifest,progress=()=>{}){
 const state={settings:input.settings},m=effectiveManifest(manifest,state),u=m.executionUnit,H=3600000,D=24*H,{start,end}=input;
 if(!(Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start%u===0&&end%u===0&&start<end&&end-start<=180*D))throw Error('En fazla 180 günlük kapanmış tarih aralığı seçin.');
 const data=prepare(input,m);
 // Full range contiguous, actual warm-up available separately per symbol.
 for(const s of m.symbols)for(let t=start;t<end;t+=u)if(!data.maps.get(s).get(t))throw Error(s+' geçmiş veri eksik');
 const plans=[],blocked=[],lowerWindow=15*D,upperWindow=245*D,peers=new Set([...m.symbols,'BTCUSDT','ETHUSDT']);
 function slice(raw,unit,t,window){const end=Math.floor(t/unit)*unit,from=Math.floor((start-window)/unit)*unit;let lo=0,hi=raw.length;while(lo<hi){const mid=(lo+hi)>>1;if(raw[mid][0]<from)lo=mid+1;else hi=mid;}const a=lo;hi=raw.length;while(lo<hi){const mid=(lo+hi)>>1;if(raw[mid][0]<end)lo=mid+1;else hi=mid;}return raw.slice(a,lo);}
 const stride=Math.min(...m.config.tfs)*H;
 for(let t=Math.ceil(start/stride)*stride;t+u<end;t+=stride){
  if(!m.config.tfs.some(tf=>t%(tf*H)===0))continue;
  const lower=Object.fromEntries(Object.entries(input.lower).map(([s,r])=>[s,slice(r,u,t,lowerWindow)])),upper=Object.fromEntries(Object.entries(input.upper).map(([s,r])=>[s,slice(r,2*H,t,peers.has(s)?upperWindow:lowerWindow)]));
  const x=Core.scan({market:'BINANCE_USDM',boundary:t,observedAt:t,lowerUnit:u,lower,upper,funding:input.funding,pulseUniverse:m.pulseUniverse,observations:[]},m);plans.push(...x.plans);blocked.push(...x.blocked);
  if(t%D===0)progress({at:t,plans:plans.length});
 }
 return {...P.simulate(data,plans,start,end,{...m.config,...settings(state)}),blockedCount:blocked.length,precision:'CANDLE',paperOnly:true};
}
return {VERSION,create,advance,digest,effectiveManifest,historical};

});

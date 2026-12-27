/* Shared, deterministic PAPER-only settings contract. No market or account I/O.
 * Blank ("Seçiniz") is a genuine opt-out, not zero or an engine override.
 * Values are percent points; time intervals are closed-candle identifiers.
 */
(function(root,make){const api=make();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaBotSettingsPolicy=api;})(globalThis,()=>{'use strict';
const FRAMES=Object.freeze(['all','15m','30m','1h','2h','4h','6h','12h','1d']);
const SCORE=Object.freeze([50,70,80,90,95]), LEVERAGE=Object.freeze(Array.from({length:10},(_,i)=>i+1));
const MAX_OPEN=Object.freeze([1,2,3,4,5,6]), MAX_FRAME=MAX_OPEN, MAX_PAIR=Object.freeze([1,2,3,4,5,6,8]), STOP=Object.freeze([1,2,3,5,10]);
const TARGETS=Object.freeze(['r:1','r:2','r:3','r:4','pct:1','pct:2','pct:3','pct:4','reverse','ltf','htf']);
const TP_STOPS=Object.freeze([['entry','entry+1','ltf','htf'],['entry','tp1','ltf','htf'],['tp2','ltf','htf']].map(Object.freeze));
const blank=x=>x===null||x===undefined||String(x).trim()==='';
const opt=(v,options,key)=>{if(blank(v))return null;const n=typeof options[0]==='number'?Number(v):String(v);if(!options.includes(n))throw Error(key+' geçersiz.');return n;};
function positive(v,key,allowZero=false){if(blank(v))return null;const n=Number(v);if(!Number.isFinite(n)||n<0||(!allowZero&&n===0))throw Error(key+' geçersiz.');return n;}
function normalize(raw={}){
 const cfg={
   scope:blank(raw.scope)?null:String(raw.scope),frame:opt(raw.frame,FRAMES,'Zaman'),strategy:blank(raw.strategy)?null:String(raw.strategy),
   aiScore:opt(raw.aiScore,SCORE,'AI puanı'),leverage:opt(raw.leverage,LEVERAGE,'Kaldıraç'),allocation:opt(raw.allocation,['fixed','percent'],'Bakiye payı'),amount:positive(raw.amount,'Miktar'),
   maxOpen:opt(raw.maxOpen,MAX_OPEN,'Aynı anda işlem'),maxFrame:opt(raw.maxFrame,MAX_FRAME,'Zaman dilimi işlemleri'),maxPair:opt(raw.maxPair,MAX_PAIR,'Parite işlemleri'),target:opt(raw.target,TARGETS,'Hedef'),
   cash:positive(raw.cash,'Kasa bakiyesi',true),available:positive(raw.available,'Kullanılabilir bakiye',true),
   stopPct:opt(raw.stopPct,STOP,'Stop'),tp1Stop:opt(raw.tp1Stop,TP_STOPS[0],'TP1 sonrası stop'),tp2Stop:opt(raw.tp2Stop,TP_STOPS[1],'TP2 sonrası stop'),tp3Stop:opt(raw.tp3Stop,TP_STOPS[2],'TP3 sonrası stop'),
 };
 if(cfg.available!==null&&cfg.cash!==null&&cfg.available>cfg.cash)throw Error('Kullanılabilir bakiye kasadan büyük olamaz.');
 if(cfg.allocation==='percent'&&cfg.amount!==null&&(cfg.amount<1||cfg.amount>100))throw Error('Yüzdesel miktar 1–100 arası olmalı.');
 if(cfg.allocation===null&&cfg.amount!==null)throw Error('Önce bakiye payını seçiniz.');
 return Object.freeze(cfg);
}
// Ex-ante calculation only: stop rule may be unknown until setup. Do not present
// undefined risk, fees/funding or missing capital as zero. No leverage >10.
function estimate(raw,context={}){
 const cfg=normalize(raw), lev=cfg.leverage??context.leverage??null;
 const margin=cfg.allocation==='fixed'?cfg.amount:cfg.allocation==='percent'&&cfg.amount!==null&&cfg.available!==null?cfg.amount*cfg.available/100:null;
 const size=Number.isFinite(lev)&&margin!==null?margin*lev:null;
 const tradeLoss=size!==null&&cfg.stopPct!==null?size*cfg.stopPct/100:null;
 const cap=cfg.maxOpen??context.maxOpen??null;
 // Limit counts conservatively: pending entries also reserve margin; actual number
 // can be smaller for a restricted universe/timeframe. Never claim that caps multiply.
 let slots=Number.isInteger(cap)?cap:null;
 if(slots!==null&&Number.isInteger(context.frameCount)&&cfg.maxFrame!==null)slots=Math.min(slots,context.frameCount*cfg.maxFrame);
 if(slots!==null&&Number.isInteger(context.pairCount)&&cfg.maxPair!==null)slots=Math.min(slots,context.pairCount*cfg.maxPair);
 if(slots!==null&&margin>0&&cfg.available!==null)slots=Math.min(slots,Math.floor(cfg.available/margin));
 const totalLoss=slots!==null&&tradeLoss!==null?slots*tradeLoss:null;
 return Object.freeze({margin,size,tradeLoss,tradeRiskPct:tradeLoss!==null&&cfg.cash>0?100*tradeLoss/cfg.cash:null,slots,totalLoss,walletRiskPct:totalLoss!==null&&cfg.cash>0?100*totalLoss/cfg.cash:null,insufficient:margin!==null&&cfg.available!==null&&margin>cfg.available});
}
function combinedScore(botScore,marketScore){
 // No synthetic confidence numbers. Both measures must be real 0–100 scores.
 if(![botScore,marketScore].every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=100))return null;
 return (botScore+marketScore)/2;
}
function scoreGate(raw,{botScore,marketScore}={}){
 const cfg=normalize(raw);if(cfg.aiScore===null)return {allowed:true,score:null,reason:null};
 const score=combinedScore(botScore,marketScore);
 return {allowed:score!==null&&score>=cfg.aiScore,score,reason:score===null?'AI puanı için gerçek veri eksik.':score<cfg.aiScore?'AI puanı seçili sınırın altında.':null};
}
// live/backtest adapters supply open positions and reserved pending orders;
// enforce caps for this bot/session, not global across other bot wallets.
function slotGate(raw,positions,candidate){
 const cfg=normalize(raw),list=(positions||[]).filter(x=>x&&x.status!=='closed'&&x.status!=='cancelled');
 const tf=String(candidate?.frame??''),pair=String(candidate?.symbol??'').replace(/\.P$/i,'').toUpperCase();
 const f=x=>String(x.frame??x.tf??''),s=x=>String(x.symbol??x.sym??'').replace(/\.P$/i,'').toUpperCase();
 if(cfg.maxOpen!==null&&list.length>=cfg.maxOpen)return {allowed:false,reason:'Aynı anda açılabilecek işlem sınırı.'};
 if(cfg.maxFrame!==null&&(!tf||list.some(x=>!f(x))))return {allowed:false,reason:'Zaman dilimi bilgisi eksik.'};
 if(cfg.maxFrame!==null&&list.filter(x=>f(x)===tf).length>=cfg.maxFrame)return {allowed:false,reason:'Zaman dilimi işlem sınırı.'};
 if(cfg.maxPair!==null&&(!pair||list.some(x=>!s(x))))return {allowed:false,reason:'Parite bilgisi eksik.'};
 if(cfg.maxPair!==null&&list.filter(x=>s(x)===pair).length>=cfg.maxPair)return {allowed:false,reason:'Parite işlem sınırı.'};
 return {allowed:true,reason:null};
}
function pricePlan(raw,{entry,side,stop,target}={}){
 const cfg=normalize(raw);
 if(!Number.isFinite(entry)||entry<=0||![1,-1].includes(side))throw Error('Giriş veya yön geçersiz.');
 const nextStop=cfg.stopPct===null?stop:entry*(1-side*cfg.stopPct/100);
 const risk=side*(entry-nextStop);
 if(!Number.isFinite(nextStop)||nextStop<=0||risk<=0)throw Error('Stop geçersiz.');
 let nextTarget=target,exitRule=null;
 if(cfg.target?.startsWith('r:'))nextTarget=entry+side*risk*Number(cfg.target.slice(2));
 else if(cfg.target?.startsWith('pct:'))nextTarget=entry*(1+side*Number(cfg.target.slice(4))/100);
 else if(cfg.target)exitRule=cfg.target; // caller must implement this rule, do not fabricate a numeric target
 if(!exitRule&&(!Number.isFinite(nextTarget)||nextTarget<=0||side*(nextTarget-entry)<=0))throw Error('Hedef geçersiz.');
 return {stop:nextStop,target:exitRule?null:nextTarget,exitRule};
}
function postTpStop(raw,stage,{entry,side,currentStop,tp1,tp2,ltf,htf}={}){
 const cfg=normalize(raw);const selected=cfg['tp'+stage+'Stop'];if(!selected)return currentStop;
 const value=({entry,'entry+1':entry*(1+side*.01),tp1,tp2,ltf,htf})[selected];
 if(!Number.isFinite(value)||value<=0||!Number.isFinite(currentStop)||![1,-1].includes(side))return currentStop;
 return side===1?Math.max(currentStop,value):Math.min(currentStop,value);
}
const exported={FRAMES,SCORE,LEVERAGE,MAX_OPEN,MAX_FRAME,MAX_PAIR,STOP,TARGETS,TP_STOPS,normalize,estimate,combinedScore,scoreGate,slotGate,pricePlan,postTpStop};
return Object.freeze(exported);
});

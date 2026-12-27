/* ICT Card V3: original ICT signal generator, shared PAPER allocation and
 * actual selected exits. Old fixedGrid/allocate and archived sessions remain
 * unmodified. This path only exists for explicit new card configurations. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./ict-portfolio.js'):root.PusulaICTPortfolio,typeof module==='object'&&module.exports?require('./hybrid-bot/engine.cjs'):root.PusulaCardPortfolio,typeof module==='object'&&module.exports?require('./bot-settings-market.js'):root.PusulaBotSettingsMarket);if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaIctCard=api;})(globalThis,(P,E,M)=>{'use strict';
function frame(hours){return hours<1?Math.round(hours*60)+'m':hours===24?'1d':hours===168?'1w':hours+'h';}
function rows(result,bySym,cap){const adapt=p=>{const partial=(p.fills||[]).filter(f=>/^ICT_TP[12]$/.test(f.kind)),last=p.fills?.at(-1);return {...p,sym:p.symbol,hours:p.hours??p.tf,entryTime:p.entryAt,exit:p.exitAt??null,exitPrice:p.exitAt!=null?last?.price:null,remaining:p.rem,net:p.realized,commission:p.fees,fee:p.fills?.[0]?.fee??0,fund:p.funding,reason:p.exitReason||'AÇIK',tp1:partial[0]?.price??null,partialDone:partial.length>0,partialExit:partial[0]?.at,partialPrice:partial[0]?.price,stageFills:partial.map(f=>({t:f.at,price:f.price,fraction:f.q/p.qty,stage:Number(f.kind.at(-1))})),timePrecision:'CANDLE'};};
 const ledger=result.ledger.map(adapt),open=result.openPositions.map(adapt);
 for(const [sym,r]of bySym){r.cfg.notional=100;r.ledger=ledger.filter(p=>p.sym===sym);r.net=r.ledger.reduce((a,p)=>a+p.net,0);r.opens=open.filter(p=>p.sym===sym);r.open=r.opens[0]||null;r.pendings=result.pendingOrders.filter(p=>p.symbol===sym);if(Number.isFinite(cap)){r.pendings.push(...r.events.filter(e=>e.type==='FVG_ORDER'&&e.signal===cap).map(e=>({...e,observed:true,executionAt:cap+r.cfg.baseMs})));}r.pending=r.pendings[0]||null;}
 return {snapshots:bySym,portfolio:{closed:ledger,open,marked:result.final,initial:result.initial,balance:result.final,net:result.net,dd:result.maxDd,skip:result.stats.skipRisk+result.stats.skipScore+result.stats.skipSymbol+result.stats.skipGeometry,fees:result.stats.fee,fund:result.stats.funding,months:result.monthly,cardPolicy:true},cardResult:result};
}
function execute(data,bySym,cfg){
 const u=cfg.baseMs,start=Math.ceil(cfg.start/u)*u,end=Math.floor(cfg.end/u)*u;if(start>=end){return rows({ledger:[],openPositions:[],pendingOrders:[],final:cfg.balance,initial:cfg.balance,net:0,maxDd:0,stats:{skipRisk:0,skipScore:0,skipSymbol:0,skipGeometry:0,fee:0,funding:0},monthly:[]},bySym,cfg.observedGrid?.captureAt);}
 const plans=[],barsBySymbol={},fundingBySymbol={},contextSeeds={};for(const [sym,d]of data){barsBySymbol[sym]=d.rows.map(([t,o,h,l,c])=>({t,o,h,l,c}));if(!Array.isArray(d.fundingRows))throw Error(sym+' gerçek fonlama kaydı eksik.');fundingBySymbol[sym]=d.fundingRows;if(d.sources)contextSeeds[sym]=d.sources;
  for(const e of bySym.get(sym)?.events||[]){if(e.type!=='FVG_ORDER'||!Number.isFinite(e.signal)||!Number.isFinite(e.hours))continue;
   const captured=cfg.observedGrid?e.executableFrom:e.signal+u;if(!Number.isFinite(captured)||captured<start||captured>=end||!(e.expiry>captured))continue;
   const nativeScore=Number.isFinite(e.quality)&&e.quality>=0&&e.quality<=3?e.quality/3*100:Number.isFinite(e.snScore)&&e.snScore>=0&&e.snScore<=6?e.snScore/6*100:null;
   plans.push({...e,engine:'ICT',symbol:sym,tf:e.hours,setupTf:frame(e.hours),signalAt:e.signal,decisionAt:captured,originalDecisionAt:e.signal,nativeScore,id:[sym,e.hours,e.model,e.signal,e.side,e.limit].join(':'),nativePartial:cfg.cardNativeMode==='fixed'?cfg.partial:0,nativeBE:cfg.cardNativeMode==='fixed'&&cfg.moveBE});
  }}
 // Score from real data known at native signal observation, not the later fill.
 const scored=M.attachScores(plans.map(p=>({...p,cardExecutionAt:p.decisionAt,decisionAt:p.originalDecisionAt})),{config:{cardPolicy:cfg.cardPolicy},pulseBars:cfg.pulseBars,pulseUniverse:cfg.pulseUniverse}).map(p=>({...p,decisionAt:p.cardExecutionAt,pulseSnapshot:Number.isFinite(p.marketScore)&&Number.isFinite(p.marketScoreAt)?{status:'READY',score:p.side*(p.marketScore-50)/50,asOf:p.marketScoreAt}:null}));
 const policy=cfg.cardNativeMode==='fixed'&&cfg.cardPolicy.allocation==null?{...cfg.cardPolicy,allocation:'fixed',amount:cfg.notional/(cfg.cardPolicy.leverage??1)}:cfg.cardPolicy;const result=E.run({barsBySymbol,candidates:scored,fundingBySymbol,contextSeeds,start,end,unit:u,inactiveWindows:cfg.inactiveWindows||[],recoveryQuotes:cfg.recoveryQuotes||[],config:{initial:cfg.balance,risk:cfg.risk,maxRisk:3*cfg.risk,maxPositions:3,maxExposure:1,fee:cfg.fee,slip:cfg.slip,dailyLoss:Infinity,mode:'ICT',technicalWeight:0,pulseWeight:0,agreementWeight:0,calibrationWeight:0,nativeScoreMode:'ict-quality',ictNative:true,ictTimeFirst:cfg.cardNativeMode==='auto',cardPolicy:policy}});
 return rows(result,bySym,cfg.observedGrid?.captureAt);
}
function run(data,btc,cfg){const original=P.candidates(data,btc,cfg);return execute(data,original.bySym,cfg);}
return {run,execute};
});

// Deterministically generate paper-only entries, TP1, stops and TP2 using the actual Alfa engine.
import assert from 'node:assert/strict'
import p from '../../alfa-pa-v2/paper-session.js'
import {summary,MARKET} from '../../cloudflare/alfa-cloud-runtime.mjs'
const cases=[], assertNear=(x,y)=>assert(Math.abs(x-y)<1e-7,JSON.stringify([x,y]))
const modes=['entry','tp1','stop','tp1exit','tp2']
for(const side of [1,-1]){
for(const [i,mode] of modes.entries()){
 const s=['XRPUSDT','BTCUSDT','SOLUSDT','ETHUSDT','AVAXUSDT'][i], at=Date.UTC(2025,10,13+(side===1?0:1),6+2*i,14,8),base=[2,64000,180,3300,30][i]
 let b=p.create('synthetic-'+mode+side,at-1000,{initial:1000,leverage:1,tp1Pct:75},MARKET)
 const plan={id:'syn-'+mode,symbol:s,side,tf:i%2?'1h':'30m',entryAt:at,signalAt:at-900,confidence:90,stop:base*(1-.03*side),tp1:base*(1+.025*side),tp2:base*(1+.09*side)}
 const advance=(now,move,order=false)=>{const price=base*(1+move*side);b=p.advance(b,{now,market:MARKET,quotes:{[s]:{source:MARKET,ask:price,bid:price,exchangeAt:now,receivedAt:now}},candidates:order?[plan]:[],fundingReady:true})}
 advance(at,0,true)
 if(mode!=='entry')advance(at+600000,mode==='stop'?-.035:.026)
 if(['tp1exit','tp2'].includes(mode))advance(at+1200000,mode==='tp1exit'?-.017:.094)
 const raw=summary({ledger:b,config:{wallet:{cardPolicy:{}}},lastBoundary:b.lastAt}).history[0]
 const [buy,...legs]=raw.fills
 const net=leg=>side*(leg.price-buy.price)*leg.qty-leg.fee-buy.fee*leg.qty/buy.qty, tp=legs.filter(a=>a.kind.startsWith("TP")).reduce((s,x)=>s+net(x),0)
 const total=legs.reduce((s,x)=>s+net(x),0)+(side*(raw.mark-raw.entry)-buy.fee/buy.qty)*raw.remainingQty
 const last=legs.length?net(legs.at(-1)):null,lastPct=last===null?null:last*100/(raw.entry*legs.at(-1).qty)
 assertNear(raw.pnl,total);assertNear(total,p.equity(b)-1000)
 cases.push({row:raw,mode,total,last,lastPct,totalPct:100*total/raw.value,tp})

}}
console.log(JSON.stringify(cases))

import test from 'node:test';
import assert from 'node:assert/strict';
import ict from '../ict-model.js';
const H=3600000,D=24*H,T=Date.UTC(2024,0,1);
test('ADR compares prior closed day with five preceding consecutive days',()=>{
 const d=Array.from({length:6},(_,i)=>({t:T+i*D,h:i===5?25:15,l:10}));
 assert.equal(ict.adr5Exhaustion(d,5),3);assert.equal(ict.adr5Exhaustion(d,4),null);
 d[3].t+=D;assert.equal(ict.adr5Exhaustion(d,5),null);
});
test('anchored IPDA uses previous calendar month anchor and excludes later-taken levels',()=>{
 const start=Date.UTC(2023,10,1),days=Array.from({length:130},(_,i)=>({t:start+i*D,h:120,l:80}));
 days[45].h=140;days[45].l=60;
 const j=days.findIndex(z=>z.t===Date.UTC(2024,2,1)); // anchor February 1
 const levels=ict.anchoredIpda(days,j);assert.ok(levels.some(z=>z.price===140));assert.ok(levels.some(z=>z.price===60));
 days[j].h=141;assert.ok(!ict.anchoredIpda(days,j).some(z=>z.price===140));
 days[j+1].l=59;assert.ok(ict.anchoredIpda(days,j).some(z=>z.price===60)); // future excluded
});
test('all research switches off remains exact original output and prefix causality',async()=>{
 const rows=Array.from({length:24*110},(_,i)=>{const m=100+12*Math.sin(i/31)+2*Math.sin(i/3);return [T+i*H,m,m+2,m-2,m+.5*Math.sin(i),100];});
 const cfg={start:T+90*D,end:T+110*D,barsPerSignal:2,gate:false};
 assert.deepEqual(ict.run(rows,{},cfg),ict.run(rows,{},{...cfg,smc:{klAdr:false,klWeek:false,klIpda:false}}));
 for(const flag of ['klAdr','klIpda','klWeek']){
  const cutoff=T+105*D,opts={...cfg,smc:{[flag]:true}},part=ict.run(rows.filter(r=>r[0]<cutoff),{},{...opts,end:cutoff}),full=ict.run(rows,{},opts);
  assert.deepEqual(part.events.filter(x=>x.t<cutoff),full.events.filter(x=>x.t<cutoff),flag);
 }
});

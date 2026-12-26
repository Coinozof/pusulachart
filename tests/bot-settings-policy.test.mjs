import {createRequire} from 'node:module';
import test from 'node:test';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url), P=require('../bot-settings-policy.js');
test('Seçiniz is an opt-out, no fabricated default or risk',()=>{
 const x=P.normalize({});assert.equal(x.leverage,null);assert.equal(x.aiScore,null);assert.equal(x.stopPct,null);assert.equal(P.estimate({}).walletRiskPct,null);assert.equal(P.scoreGate({}).allowed,true);
});
test('manual balances, dollar margin, leverage and stop risk',()=>{
 const a=P.estimate({cash:1000,available:600,leverage:3,allocation:'fixed',amount:100,maxOpen:6,maxFrame:2,maxPair:2,stopPct:2},{frameCount:1,pairCount:2});
 assert.deepEqual(a,{margin:100,size:300,tradeLoss:6,tradeRiskPct:.6,slots:2,totalLoss:12,walletRiskPct:1.2,insufficient:false});
 const b=P.estimate({cash:1000,available:200,leverage:10,allocation:'percent',amount:50,maxOpen:5,stopPct:1});
 assert.equal(b.margin,100);assert.equal(b.size,1000);assert.equal(b.slots,2);assert.equal(b.tradeLoss,10);assert.equal(b.walletRiskPct,2);
});
test('invalid inputs rejected without silently replacing values',()=>{
 for(const cfg of [{frame:'5m'},{frame:'1w'},{cash:100,available:101},{leverage:11},{allocation:'percent',amount:101},{amount:10},{aiScore:55},{stopPct:4}])assert.throws(()=>P.normalize(cfg));
});
test('combined AI confidence has equal weights and missing measurement blocks only enabled gate',()=>{
 assert.deepEqual(P.scoreGate({aiScore:80},{botScore:90,marketScore:70}),{allowed:true,score:80,reason:null});assert.equal(P.scoreGate({aiScore:80},{botScore:80}).allowed,false);assert.equal(P.scoreGate({aiScore:80},{botScore:90,marketScore:60}).allowed,false);
});
test('separate slot caps include pending orders and ignore closed',()=>{
 const ps=[{symbol:'BTCUSDT.P',frame:'1h',status:'open'},{symbol:'ETHUSDT',frame:'1h',status:'pending'},{symbol:'BTCUSDT',frame:'2h',status:'open'},{symbol:'BTCUSDT',frame:'1h',status:'closed'}];
 assert.equal(P.slotGate({maxOpen:3},ps,{symbol:'SOLUSDT',frame:'4h'}).allowed,false);
 assert.equal(P.slotGate({maxFrame:2},ps,{symbol:'SOLUSDT',frame:'1h'}).allowed,false);
 assert.equal(P.slotGate({maxPair:2},ps,{symbol:'BTCUSDT',frame:'4h'}).allowed,false);
 assert.equal(P.slotGate({maxOpen:4,maxFrame:2,maxPair:2},ps,{symbol:'SOLUSDT',frame:'4h'}).allowed,true);
});
test('RR and percent preserve direction and separation, explicit dynamic exit rule',()=>{
 assert.deepEqual(P.pricePlan({stopPct:2,target:'r:3'},{entry:100,side:1,stop:99,target:105}),{stop:98,target:106,exitRule:null});
 assert.deepEqual(P.pricePlan({stopPct:2,target:'pct:3'},{entry:100,side:-1,stop:101,target:95}),{stop:102,target:97,exitRule:null});
 assert.equal(P.pricePlan({target:'ltf'},{entry:100,side:1,stop:98,target:105}).exitRule,'ltf');
});
test('post-TP stop only moves to reduce risk',()=>{
 assert.equal(P.postTpStop({tp1Stop:'entry+1'},1,{entry:100,side:1,currentStop:98}),101);
 assert.equal(P.postTpStop({tp2Stop:'tp1'},2,{entry:100,side:-1,currentStop:98,tp1:99}),98);
 assert.equal(P.postTpStop({tp1Stop:'ltf'},1,{entry:100,side:1,currentStop:98}),98);
});

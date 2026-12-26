import test from 'node:test';import assert from 'node:assert/strict';import M from '../bot-settings-market.js';
const F=4*3600000,S=Date.UTC(2024,0,1),at=S+80*F;
const symbols=['BTCUSDT','ETHUSDT','SOLUSDT',...Array.from({length:10},(_,i)=>'ALT'+i+'USDT')];
const bars=()=>Array.from({length:84},(_,i)=>{const t=S+i*F,c=100+i*.12;return [t,c,c+1,c-1,c,100,t+F-1,10000,50,55,5600]});
const by=Object.fromEntries(symbols.map(s=>[s,bars()]));
const cfg={config:{cardPolicy:{aiScore:70}},pulseUniverse:symbols,pulseBars:by};
test('existing pulse produces causal directional score at decision boundary; long/short complement',()=>{
 const p=[{symbol:'BTCUSDT',side:1,decisionAt:at+100},{symbol:'BTCUSDT',side:-1,decisionAt:at+100}];
 const a=M.attachScores(p,cfg);assert.ok(a[0].marketScore>50);assert.ok(a[1].marketScore<50);assert.equal(a[0].marketScore+a[1].marketScore,100);assert.equal(a[0].marketScoreAt,at);
 const poisoned=Object.fromEntries(symbols.map(s=>[s,by[s].map((r,i)=>i>=80?[...r.slice(0,7),1e9,100,1,0]:r)]));
 assert.deepEqual(M.attachScores(p,{...cfg,pulseBars:poisoned}),a);
});
test('not enough benchmark coverage or missing selected tape leaves no score',()=>{
 const p=[{symbol:'BTCUSDT',side:1,decisionAt:at}];assert.deepEqual(M.attachScores(p,{...cfg,pulseBars:{BTCUSDT:by.BTCUSDT}}),p);
 assert.deepEqual(M.attachScores([{symbol:'NOPEUSDT',side:1,decisionAt:at}],cfg),[{symbol:'NOPEUSDT',side:1,decisionAt:at}]);
 assert.equal(M.attachScores(p,{...cfg,config:{cardPolicy:{aiScore:null}}}),p);
});

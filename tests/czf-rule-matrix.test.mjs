import test from 'node:test';
import assert from 'node:assert/strict';
import M from '../czf-rule-matrix.js';

const pair='ETHUSDT', chart=30, upper=240, W=chart*60000;
const a={key:'s',id:'p_sqzmom_lb'}, b={key:'c',id:'p_czf_vwap_mtf'};
const src=[a,b,{key:'q',id:'unknown'}], times=[30,240,720];
test('rule matrix includes independent entry, exit, upper settings and no unsupported studies',()=>{
 const v=[...M.plans(src,times)];
 assert.equal(v.length,1080);
 assert.equal(new Set(v.map(p=>JSON.stringify(p))).size,v.length);
 assert(v.every(p=>M.valid(p,src,times)));
 assert(v.some(p=>p.chart===720&&!p.upperStudy&&p.entry==='birth3'&&p.exit==='off3'));
 assert(v.some(p=>p.chart===30&&p.upper===240&&p.entry==='signal'&&p.exit==='opposite'&&p.condition==='visible3'));
 assert(v.every(p=>!Object.values(p).includes('q')));
});
test('AVWAP gate uses only confirmed higher candle; reverse exit survives a closed gate',()=>{
 const raw=Array.from({length:14},(_,i)=>[i*W,100+i,101+i,99+i,100+i,1,i*W+W-1]);
 const h=M.aggregate(M.checked(raw,0,14*W,W),30);
 assert.equal(h.length,14);assert.equal(M.aggregate(raw,240).length,1);
 const now=h.map((t,i)=>({at:t.closeTime,buy:i===2||i===8,sell:i===10,dir:0,low:[],high:[]}));
 const hi=[{at:8*W,buy:false,sell:false,dir:0,low:[false,false,true],high:[false,false,false]}];
 const set={pair,bars:new Map([[30,h]]),series:new Map([['s|30',now],['c|240',hi]])};
 const p={study:'s',chart,entry:'signal',exit:'opposite',upperStudy:'c',upper,condition:'visible3'};
 const t=M.replay([set],p,{from:W,to:14*W});
 assert.equal(t.n,1);assert.equal(t.trades[0].at,9*W);assert.equal(t.trades[0].exitAt,11*W);
 assert.equal(t.trades[0].reason,'Ters sinyal');assert.equal(t.openCount,0);
 assert.throws(()=>M.checked(raw.slice(0,-1),0,14*W,W),/Kesintisiz/);
});
test('CZF and squeeze adapters use real named output types, not a hidden fallback',()=>{
 const bar=[{closeTime:1},{closeTime:2},{closeTime:3}];
 const czf={plots:['Lowest','Highest'].flatMap(k=>[1,2,3].map(n=>({title:'#'+n+' '+k+' AVWAP',v:[NaN,1,NaN]}))),
  shapes:[{barIndex:1,title:'Ek gösterge · Long flip işareti',text:'AL'}]};
 const z=M.classify(czf,b.id,bar);
 assert(z[1].buy);assert(z[1].low[2]);assert(!z[2].low[2]);
 const k=M.classify({plots:[{v:[-1,1,-1]}]},a.id,bar);
 assert(k[1].buy);assert(k[2].sell);
 assert.throws(()=>M.classify({plots:[]},b.id,bar),/çıktısı/);
});

test('an explicit off rule neither falls back nor disables other rules',()=>{
 const raw=Array.from({length:10},(_,i)=>[i*W,100,101,99,100,1,i*W+W-1]);
 const bars=M.aggregate(raw,chart);
 const seq=bars.map((x,i)=>({at:x.closeTime,buy:i===2,sell:i===4,dir:0,low:[],high:[]}));
 const hi=[{at:8*W,dir:0,low:[],high:[]}];
 const set={pair,bars:new Map([[chart,bars]]),series:new Map([['s|30',seq],['c|240',hi]])};
 const base={study:'s',chart,entry:'signal',exit:'none',upperStudy:'c',upper,condition:'none'};
 assert(M.valid(base,src,times));
 const replay=(mods)=>M.replay([set],{...base,...mods},{from:W,to:10*W});
 assert.equal(replay({}).openCount,1);
 assert.equal(replay({}).n,0);
 assert.equal(replay({exit:'opposite'}).n,1);
 assert.equal(replay({entry:'none'}).openCount,0);
 assert.equal(replay({condition:'visible3'}).openCount,0);
 assert(!M.valid({...base,study:''},src,times));
 assert(!M.valid({...base,chart:0},src,times));
});

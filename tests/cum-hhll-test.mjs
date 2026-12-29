import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createContext,runInContext} from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ctx=createContext({});runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],ctx);
const source=readFileSync(new URL('../cum-hhll-test.pine',import.meta.url),'utf8');
const item=ctx.PINE_CATALOG.find(x=>x.id==='p_cum_hhll_test');
const real=JSON.parse(readFileSync(new URL('./rev-czf-btc-usdm-daily-2022-2026.json',import.meta.url),'utf8'));
const bars=real.map(([t,o,h,l,c,v])=>({t,o,h,l,c,v,closeTime:t+86400000}));
function run(rows,confirmed=true){let out=ctx.PusulaPine.run(source,rows,{tf:'D',lastConfirmed:confirmed});assert.equal(out.err,null);return Object.fromEntries(out.plots.map(p=>[p.title,p.v]));}
test('CUM is independent library source, unchanged REV-CZF',()=>{assert.ok(item);assert.equal(item.code,source);assert.equal(item.group,'priceaction');assert.ok(ctx.PINE_CATALOG.find(x=>x.id==='p_czf_liq_next'));});
test('real closed daily BTC: 3-lines originate six bars after HH/LL; 2-lines require only the same-side 3-line and correct boundaries',()=>{
 const p=run(bars);let h,l,counts=[0,0,0,0];const types=new Map();
 for(let k=10;k<bars.length;k++){const i=k-5,around=bars.slice(i-5,i+6),a=bars[i];let ht=null,lt=null;if(around.every((v,j)=>j===5||a.h>v.h)){ht=h==null?'H':a.h>h?'HH':a.h<h?'LH':'EQH';h=a.h;}if(around.every((v,j)=>j===5||a.l<v.l)){lt=l==null?'L':a.l<l?'LL':a.l>l?'HL':'EQL';l=a.l;}types.set(i,[ht,lt]);}
 for(let i=6;i<bars.length;i++)for(const [j,side,n,allow,index] of [[0,'SHORT',2,['HH','LH'],0],[1,'LONG',2,['LL','HL'],1],[2,'SHORT',3,['HH'],0],[3,'LONG',3,['LL'],1]]){
  const title=side+(n===3?' 3':'')+' başlangıcı';if(p[title][i]!==1)continue;counts[j]++;
  if(n===3){assert.ok(allow.includes(types.get(i-6)?.[index]),title+' index '+i);assert.ok(side==='SHORT'?bars[i].c<=bars[i-6].h:bars[i].c>=bars[i-6].l);}else{assert.ok(Number.isFinite(p[side+' takip 3'][i]));assert.equal(p[side+' giriş şartı'][i],1);}
  const previous=bars.slice(i-n,i);const value=side==='SHORT'?Math.max(...previous.map(x=>x.h)):Math.min(...previous.map(x=>x.l));
  assert.equal(p[side+' takip'+(n===3?' 3':'')][i],value);
 }
 assert.ok(counts.every(x=>x>0),counts);
});
test('prefix and live candle parity; no half/full/add entry on incomplete candle',()=>{
 const full=run(bars);
 for(const i of [100,300,500,900,bars.length-2]){const p=run(bars.slice(0,i+1));for(const k in p)assert.equal(p[k][i],full[k][i],k);}
 const partial=run(bars,false);for(const k of ['Giriş olayı','Yarım çıkış olayı','Tam çıkış olayı','Ekleme olayı','SHORT başlangıcı','LONG başlangıcı','SHORT 3 başlangıcı','LONG 3 başlangıcı'])assert.equal(partial[k].at(-1),0,k);
});
test('every add requires new two-candle line after half, remaining close follows half',()=>{
 const p=run(bars);let side=0,half=false,adds=0;for(let i=0;i<bars.length;i++){
  if(p['Yarım çıkış olayı'][i]){assert.equal(p['Yarım çıkış olayı'][i],side);assert.equal(half,false);half=true;}
  if(p['Tam çıkış olayı'][i]){assert.equal(p['Tam çıkış olayı'][i],side);assert.equal(half,true);side=0;half=false;}
  if(p['Ekleme olayı'][i]){assert.equal(p['Ekleme olayı'][i],side);assert.equal(half,true);assert.equal(p[(side===1?'LONG':'SHORT')+' başlangıcı'][i],1);half=false;adds++;}
  if(p['Giriş olayı'][i]){assert.equal(side,0);side=p['Giriş olayı'][i];assert.equal(p[(side===1?'LONG':'SHORT')+' giriş şartı'][i],1);half=false;}
 }assert.ok(adds>0);
});

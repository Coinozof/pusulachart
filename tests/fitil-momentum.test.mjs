import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createContext,runInContext} from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ctx=createContext({});
runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],ctx);
const source=readFileSync(new URL('../fitil-momentum.pine',import.meta.url),'utf8');
const item=ctx.PINE_CATALOG.find(x=>x.id==='p_fitil_momentum');
const raw=JSON.parse(readFileSync(new URL('./rev-czf-btc-usdm-daily-2022-2026.json',import.meta.url),'utf8'));
const bars=raw.map(([t,o,h,l,c,v])=>({t,o,h,l,c,v,closeTime:t+86400000}));
function expected(rows,p=5,closed=true){
 const labels=new Map(); let lastH,lastL,lastHH,lastLL,phase,start;
 const rate=(i,j,side)=>{let sum=0,n=0;for(let x=i;x<=j;x++){const {o,h,l,c}=rows[x];if(h>l){sum+=(side===1?h-Math.max(o,c):Math.min(o,c)-l)/(h-l);n++}}return n-sum>1e-8?100*sum/(n-sum):NaN};
 const put=(i,start,side,ref=false)=>{const r=rate(start,i,side);labels.delete(i);if(Number.isFinite(r))labels.set(i,{r,side,ref})};
 const completed=closed?rows.length:rows.length-1;
 for(let k=0;k<completed;k++){
   const i=k-p;let hh=false,ll=false;
   if(i>=p){const a=rows.slice(i-p,i+p+1),h=a.every((x,j)=>j===p||rows[i].h>x.h),l=a.every((x,j)=>j===p||rows[i].l<x.l);
    if(h){hh=lastH!=null&&rows[i].h>lastH;lastH=rows[i].h}
    if(l){ll=lastL!=null&&rows[i].l<lastL;lastL=rows[i].l}}
   if(hh&&!ll){phase=1;start=i;lastHH=i;if(lastLL!=null&&lastLL<i)put(i-1,lastLL,1,true);for(let j=i;j<=k;j++)put(j,i,1)}
   else if(ll&&!hh){phase=-1;start=i;lastLL=i;if(lastHH!=null&&lastHH<i)put(i-1,lastHH,-1,true);for(let j=i;j<=k;j++)put(j,i,-1)}
   else if(phase)put(k,start,phase);
 }
 if(!closed&&phase)put(rows.length-1,start,phase)
 return labels;
}
function run(rows,closed=true){
 const out=ctx.PusulaPine.run(item.code,rows,{tf:'D',lastConfirmed:closed});
 assert.equal(out.err,null);assert.equal(out.alerts.length,0);assert.equal(out.sigs.length,0);
 const live=out.labels.filter(l=>!l.d);const got=new Map(live.map(l=>[l.x,l]));
 assert.equal(got.size,live.length,'one displayed label per candle');return {got,out}
}
function compare(rows,closed=true){
 const {got}=run(rows,closed);const want=expected(rows,5,closed);
 for(const [i,l] of got){const w=want.get(i);assert.ok(w,'unexpected label at '+i);assert.equal(l.yloc,w.side===1?'abovebar':'belowbar','side '+i);assert.equal(l.text.startsWith('R '),w.ref,'ref '+i);assert.ok(Math.abs(Number(l.text.replace('R ','').replace('%',''))-w.r)<=.051,'ratio '+i+' '+l.text+' expected '+w.r)}
 // Runtime is permitted to cap old labels; newest labels must all be available.
 for(const [i,w] of want)if(i>rows.length-100)assert.ok(got.has(i),'missing recent label '+i);
 return got;
}
test('catalog has independent indicator source with no order or alert effects',()=>{assert.ok(item);assert.equal(item.code,source);assert.equal(item.group,'priceaction')});
test('actual Bitcoin futures daily bars: correct reference, correct cumulative rates, unique labels',()=>{const z=compare(bars.slice(-300));assert.ok([...z.values()].some(a=>a.text.startsWith('R ')));assert.ok([...z.values()].some(a=>a.yloc==='belowbar'));assert.ok([...z.values()].some(a=>a.yloc==='abovebar'))});
test('not-yet-confirmed candle updates the preview without committing a new pivot',()=>{const b=bars.slice(-220);const a=compare(b,false);const c=structuredClone(b);c.at(-1).h+=5000;c.at(-1).c+=100;const d=compare(c,false);for(const [i,l] of a)if(i<b.length-1)assert.equal(d.get(i).text,l.text);compare(c,true)});
test('canvas draws the rates outside candle wicks, with transparent running labels and distinct reference badges',()=>{
 const rows=bars.slice(-220);const {got,out}=run(rows);const i0=rows.length-15,i1=rows.length-1;const marks=[];const xOf=i=>40+(i-i0)*30,y=v=>450-v/200;
 const canvas=new Proxy({measureText:s=>({width:String(s).length*5}),fillText:(text,x,y)=>marks.push({text,x,y})},{get(t,k){return k in t?t[k]:()=>{}},set(t,k,v){t[k]=v;return true}});
 ctx.PinePaint(canvas,out,{bars:rows,xOf,y,i0,i1,bw:30,pw:500,top:0,bottom:650,mode:'main'});
 let checked=0;for(const [i,l] of got){if(i<i0)continue;const mark=marks.find(x=>x.text===l.text&&x.x===xOf(i));assert.ok(mark,l.text);assert.ok(l.yloc==='abovebar'?mark.y<y(l.y):mark.y>y(l.y));assert.ok(l.text.startsWith('R ')||(l.color==='rgba(255,255,255,0)'||l.color==='rgba(255,255,255,0.000)')||l.color==='#ffffff00',l.color);checked++}
 assert.ok(checked>5)
});

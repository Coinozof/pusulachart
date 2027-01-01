import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import vm from 'node:vm';
const html=read(new URL('../index.html',import.meta.url),'utf8');
const ctx=vm.createContext({setTimeout,performance,isOriginalRevBotStudy:()=>false,isRange2Study:()=>false,isOriginalArsi:()=>false});
vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],ctx);
const item=ctx.PINE_CATALOG.find(s=>s.id==='s_gerar_range');
ctx.libraryDefaultById=new Map([[item.id,item]]);
vm.runInContext(html.slice(html.indexOf('function labelPineOutput('),html.indexOf('function pineRunInst(')),ctx);
test('GERAR-CZF: translated chart captions do not change source, signals or other strategies',()=>{
 const tape=JSON.parse(read(new URL('./rev-czf-btc-usdm-daily-2022-2026.json',import.meta.url))).map(([t,o,h,l,c,v])=>({t,o,h,l,c,v,confirmed:true}));
 const out=ctx.PusulaPine.run(item.code,tape,{tf:'1D',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true});
 assert.equal(out.err,null);
 const text=out.shapes,orders=structuredClone(out.sigs),alerts=structuredClone(out.alertConds);
 assert.ok(text.length>10);
 const original=item.code;
 const originalColors=Array.from(out.bc),plots=structuredClone(out.plots);
 const view=ctx.labelPineOutput(out,item);
 assert.equal(view.bc.length,0);
 assert.deepEqual(structuredClone(view.plots.map(p=>p.v)),plots.map(p=>p.v));
 assert.equal(Object.keys(view.gerarSizes).length,orders.filter(x=>x.k==='entry').length);
 assert.ok(Object.values(view.gerarSizes).every(x=>x==='100$'));
 const sample=ctx.labelPineOutput({shapes:[],strat:{trades:[{q:2.35,ep:100,e:25}],open:{qty:-4.7,avg:50,e:50}}},item);
 assert.equal(sample.gerarSizes['25:1'],'235$');assert.equal(sample.gerarSizes['50:-1'],'235$');
 const flips=ctx.labelPineOutput({shapes:[],strat:{trades:[
  {e:1,x:2,q:1,ep:100,pnl:-3},{e:2,x:3,q:-2.35,ep:100,pnl:5},
  {e:3,x:4,q:1,ep:100,pnl:0},{e:4,x:5,q:-1,ep:100,pnl:null}
 ]}},item);
 assert.deepEqual(structuredClone(flips.gerarClosed),{'2:-1':{text:'-3$',color:'#c42735'},'3:1':{text:'+5$',color:'#087d45'}});
 assert.equal(flips.gerarSizes['1:1'],'100$');assert.equal(flips.gerarSizes['2:-1'],'235$');
 assert.equal(view.gerarClosed[orders[0].i+':'+orders[0].dir],undefined);
 for(const t of view.strat.trades){
  const d=-Math.sign(t.q),mark=view.gerarClosed[t.x+':'+d];if(Math.abs(t.pnl)<.005)continue;
  assert.equal(mark.color,t.pnl>0?'#087d45':'#c42735');
  assert.equal(view.gerarClosed[t.x+':'+(-d)],undefined);
 }
 const filter=view.plots.find(p=>p.title==='Range Filter');
 for(const mark of view.shapes)assert.equal(filter.c[mark.i],mark.color);
 assert.ok(view.plots[1].c.every(c=>c==='#26a69a'));
 assert.ok(view.plots[2].c.every(c=>c==='#ef5350'));
 assert.ok(originalColors.length>100);
 const barKey=view.styles.find(v=>v.kind==='bar').key;
 vm.runInContext(html.slice(html.indexOf('const indicatorViews = new WeakMap();'),html.indexOf('function indicatorPrecision(')),ctx);
 assert.deepEqual(Array.from(ctx.pineChartOutput(view,{series:{[barKey]:{enabled:true}}}).bc),originalColors);
 assert.equal(ctx.pineChartOutput(view,{series:{[barKey]:{colors:{}}}}).bc.length,0);
 assert.equal(ctx.pineChartOutput(view,{series:{[barKey]:{enabled:false}}}).bc.length,0);
 assert.deepEqual(structuredClone(view.shapes),Array.from(text,s=>({...s,size:'normal',...(s.text==='Buy'?{text:'AL',color:'#26a69a',tc:'#041c19'}:{text:'SAT',style:'labeldown',loc:'abovebar',color:'#ef5350',tc:'#230605'})})));
 assert.equal(item.code,original);assert.deepEqual(structuredClone(view.sigs),orders);assert.deepEqual(structuredClone(view.alertConds),alerts);
 for(const other of [{...item,id:'copy'},{...item,code:item.code+'\n// edited'}]){
  const data={shapes:text};ctx.labelPineOutput(data,other);assert.equal(data.shapes,text);
 }
});
test('GERAR chart keeps the signed exit by the candle and the new size outside; absent exits leave no row',()=>{
 const bars=Array.from({length:7},(_,i)=>({t:i*1000,o:100,h:110,l:90,c:100,v:1}));
 const visible=[1,-1,1,-1,1,-1].map((d,i)=>({i,style:d===1?'labelup':'labeldown',loc:d===1?'belowbar':'abovebar',title:d===1?'Buy Signal':'Sell Signal',text:d===1?'Buy':'Sell',size:'small'}));
 const trades=[{e:1,x:2,q:1,ep:100,pnl:-3},{e:2,x:3,q:-2.35,ep:100,pnl:5},{e:3,x:4,q:1,ep:100,pnl:0},{e:4,x:5,q:-1,ep:100,pnl:NaN}];
 const out=ctx.labelPineOutput({shapes:visible,plots:[],styles:[],sigs:trades.map(t=>({k:'entry',dir:Math.sign(t.q),i:t.e,p:t.ep})),strat:{trades},fills:[],hl:[],bg:[],candles:[],lines:[],boxes:[],labels:[],arrows:[],linefills:[],tables:[]},item);
 const texts=[];
 const canvas=new Proxy({measureText:s=>({width:s.length*6}),fillText(text,x,y){texts.push({text,x,y,ink:this.fillStyle});}},{get:(o,k)=>o[k]??(()=>{})});
 const points=[];
 ctx.PusulaBotEntryLabel={drawPrice:(_ctx,_e,i,p)=>points.push([i,p])};
 ctx.PinePaint(canvas,out,{bars,xOf:i=>50+100*i,y:v=>250-v,i0:0,i1:6,bw:10,pw:700,top:0,bottom:350,mode:'main',tradeSlots:new Map()});
 const at=i=>texts.filter(x=>x.x===50+100*i).sort((a,b)=>a.y-b.y);
 assert.deepEqual(at(0).map(x=>x.text),['AL','100$']);
 assert.deepEqual(at(1).map(x=>x.text),['235$','SAT','-3$']);
 assert.deepEqual(at(2).map(x=>x.text),['+5$','AL','100$']);
 assert.deepEqual(at(3).map(x=>x.text),['100$','SAT']);
 assert.deepEqual(at(4).map(x=>x.text),['AL']);
 assert.deepEqual(at(5).map(x=>x.text),['SAT']);
 assert.equal(at(0)[0].y,at(4)[0].y);
 assert.equal(at(3)[1].y,at(5)[0].y);
 assert.equal(at(1)[2].ink,'#c42735');assert.equal(at(2)[0].ink,'#087d45');
 assert.deepEqual(points,[[1,100],[2,100],[3,100],[4,100]]);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const src=fs.readFileSync(new URL('../bot-chart-tools.js',import.meta.url),'utf8');
const ctx=vm.createContext({});
vm.runInContext(src.slice(src.indexOf('function norm('),src.indexOf('// Display only recorded entry capital;')),ctx);
const f=ctx.rangeRecordedSpan,H=3600000,trade={market:'BINANCE_USDM',testExchange:'bnf',symbol:'ETHUSDT',sym:'ETHUSDT.P',frame:'4h',tf:'4h'};
test('GERAR requires a supported recorded frame and rejects ambiguous or missing metadata',()=>{
 for(const n of [2,4,6,8,12]){
  assert.equal(f({...trade,frame:n+'h',tf:n+'h'}),n*H);
  assert.equal(f({...trade,frame:n+'h',tf:n+'s'}),n*H);
 }
 for(const x of [{frame:null,tf:null},{frame:'1h',tf:'1h'},{frame:'30m',tf:'30m'},{frame:'4hrubbish',tf:'4hrubbish'},{frame:'4h',tf:'2h'},{frame:4,tf:4}])
   assert.equal(f({...trade,...x}),0,JSON.stringify(x));
 assert.equal(f({...trade,signalTf:'2h',setupTf:'2h',htf:'8h'}),4*H);
});
test('GERAR never treats another venue or ambiguous symbol as the correct execution venue',()=>{
 assert.equal(f(trade),4*H);
 assert.equal(f({...trade,market:null}),4*H); // valid normalized journal venue
 assert.equal(f({...trade,testExchange:null}),4*H); // valid lane venue
 for(const x of [{market:null,testExchange:null},{market:'BINANCE_SPOT'},{testExchange:'bn'},{testExchange:'okx'},{market:'KRAKEN'},{symbol:'BTCUSDT'},{sym:'ETHUSDT-OKX-F'}])
   assert.equal(f({...trade,...x}),0,JSON.stringify(x));
});
test('GERAR reversal identity is exact installed profile and session, not only parite and time',()=>{
 const p={...trade,id:'BINANCE_USDM|liste1|ETHUSDT|1000|2000|1',sessionStart:1000,signalAt:2000,side:1};
 assert.equal(ctx.rangeExecutionIdentity(p),'BINANCE_USDM|liste1|ETHUSDT|1000');
 assert.equal(ctx.rangeExecutionIdentity({...p,id:'BINANCE_USDM|liste2|ETHUSDT|1000|2000|1'}),'BINANCE_USDM|liste2|ETHUSDT|1000');
 for(const bad of [{id:'missing'},{sessionStart:1001},{signalAt:2001},{side:-1},{symbol:'BTCUSDT',sym:'BTCUSDT.P'}])assert.equal(ctx.rangeExecutionIdentity({...p,...bad}),null);
});
const renderer=vm.createContext({});
vm.runInContext(src.slice(src.indexOf('const TRADE_PRICE_ORANGE='),src.indexOf('function closePnlText(')),renderer);
vm.runInContext(src.slice(src.indexOf('const gerarCashText='),src.indexOf('window.__pcPaintOtherBots=')),renderer);
const setup=()=>{
 const ms=4*H,start=20*ms,bars=Array.from({length:8},(_,i)=>({t:start+i*ms,h:102,l:98})),e={bars,i0:0,i1:7,pw:640,mainH:500,bw:20,curTf:{ms},xOf:i=>40+65*i,y:v=>350-v};
 const label=(i,side,amount,opts={})=>({t:bars[i].t+1,entry:100,side,money:amount==null?null:{amount,kind:'cash'},rangeLane:'lane',closes:[],...opts});
 const close=(i,net,kind='Ters sinyal')=>({t:bars[i].t+1,price:101,net,kind});
 const paint=rows=>{const text=[],rect=[],paths=[];let path=[];const c={save(){},restore(){},beginPath(){path=[]},moveTo(x,y){path.push([x,y])},lineTo(x,y){path.push([x,y])},closePath(){},fill(){paths.push({color:this.fillStyle,path})},fillRect(x,y,w,h){rect.push({x,y,w,h,color:this.fillStyle})},measureText(t){return{width:t.length*6}},fillText(t,x,y){text.push({t,x,y,ink:this.fillStyle})}};
 renderer.drawGerarLabels(c,e,rows,t=>Math.floor((t-start)/ms),new Map());return{text,rect,paths};};
 return{e,label,close,paint};
};
test('GERAR first entry, positive SAT reversal and negative AL reversal have glued size, signed P/L closest to wick',()=>{
 const {e,label,close,paint}=setup(),out=paint([label(0,1,100,{closes:[close(2,5)]}),label(2,-1,235,{closes:[close(4,-3)]}),label(4,1,175.25)]);
 assert.deepEqual(out.text.map(x=>x.t),['AL','100$','+5$','SAT','235$','-3$','AL','175,25$']);
 const [a,aSize,p,b,bSize,n,c,cSize]=out.text;
 assert.equal(a.x,e.xOf(0));assert.equal(a.y,e.y(98)+11);assert.equal(aSize.y,a.y+11);
 assert.equal(p.x,e.xOf(2));assert.equal(p.ink,'#087d45');assert.equal(p.y,e.y(102)-17);assert.equal(bSize.y,b.y-11);assert.ok(b.y<p.y&&p.y<e.y(102));
 assert.equal(n.x,e.xOf(4));assert.equal(n.ink,'#c42735');assert.equal(n.y,e.y(98)+5);assert.equal(cSize.y,c.y+11);assert.ok(n.y<c.y);
 assert.equal(out.paths.filter(p=>p.color==='#ff7900').length,3);
 assert.equal(out.paths.filter(p=>p.color==='#26a69a').length,2);assert.equal(out.paths.filter(p=>p.color==='#ef5350').length,1);
 assert.deepEqual(out.rect.filter(r=>r.h===22).map(r=>r.color),['#26a69a','#ef5350','#26a69a']);assert.equal(out.rect.filter(r=>r.color==='#f7faf9').length,2);
});
test('GERAR suppresses net-zero reversal rows and no fake quantity on absent fills; standalone exits remain',()=>{
 const {e,label,close,paint}=setup(),out=paint([label(0,-1,120,{closes:[close(2,0)]}),label(2,1,1234.50,{closes:[close(4,1.25,'Favoriden çıkarıldı')]}),label(5,-1,null)]);
 assert.deepEqual(out.text.map(x=>x.t),['SAT','120$','AL','1.234,5$','ÇIKIŞ','+1,25$','SAT']);
 assert.equal(out.text.find(x=>x.x===e.xOf(2)&&x.t==='AL').y,e.y(98)+11);
 assert.equal(out.paths.filter(p=>p.color==='#ff7900').length,4);
});
test('GERAR does not combine separate cash lanes, non-reversal exits or different timestamps even in the same candle',()=>{
 const {e,label,close,paint}=setup();
 for(const [exit,other] of [
   [close(2,5),{rangeLane:'other'}],
   [close(2,5,'Market kapatma'),{}],
   [{...close(2,5),t:close(2,5).t+1},{}],
   [close(2,5),{rangeLane:null}]
 ]){
  const out=paint([label(0,1,100,{closes:[exit]}),label(2,-1,235,other)]),sat=out.text.find(x=>x.t==='SAT');
  assert.equal(out.text.filter(x=>x.t==='ÇIKIŞ').length,1);
  assert.equal(out.text.filter(x=>x.t==='+5$').length,1);
  assert.equal(sat.y,e.y(102)-22); // first entry on this side: no reserved P/L row
 }
});

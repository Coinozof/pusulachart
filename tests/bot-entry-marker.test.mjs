import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../bot-chart-tools.js',import.meta.url),'utf8');
const ctx=vm.createContext({window:{}});
vm.runInContext(src.slice(src.indexOf('const entryMoney='),src.indexOf('const trade=')),ctx);
const {money,draw}=ctx.window.PusulaBotEntryLabel;
const plain=o=>JSON.parse(JSON.stringify(o));
test('entry amount uses initial cash, not remaining quantity after TP',()=>{
 assert.deepEqual(plain(money({initialMargin:100,marginRemaining:25,qty:.25},400)),{amount:100,kind:'cash'});
 assert.deepEqual(plain(money({avwap3xMargin:100,avwap3xMarginRemaining:25},400)),{amount:100,kind:'cash'});
 assert.deepEqual(plain(money({cardInitialQty:4,qty:1,value:100,cardPolicy:{leverage:2}},100)),{amount:200,kind:'cash'});
});
test('unknown cash shows recorded notional only; absent trade amount not guessed',()=>{
 assert.deepEqual(plain(money({qty:2},50)),{amount:100,kind:'position'});
 assert.equal(money({},50),null);
 assert.equal(money({qty:0},50),null);
});
test('amount is below both LONG and SHORT candle',()=>{
 const labels=[],g={save(){},restore(){},measureText(){return {width:42}},fillText(text,x,y){labels.push({text,x,y});}};
 const env={pw:300,mainH:200};
 draw(g,env,100,80,{amount:100,kind:'cash'},1);
 draw(g,env,100,80,{amount:200,kind:'cash'},-1);
 assert.deepEqual(labels,[{text:'100$',x:100,y:104},{text:'200$',x:100,y:88}]);
});
const {closes,drawCloses}=ctx.window.PusulaBotEntryLabel;
test('REV TP75 and final 25 use original quantity, actual fills and reconciled net',()=>{
 const p={entry:100,side:1,initialQty:10,qty:0,exitAt:2000,exitPrice:130,net:222.45,fills:[{kind:'TP1',at:1000,price:120,qty:7.5,net:149.55},{kind:'REV_EXIT',at:2000,price:130,qty:2.5,net:74.5}]};
 const c=plain(closes(p,p.entry,p.side));
 assert.deepEqual(c[0],{t:1000,price:120,pct:75,net:149.55,kind:'TP1'});
 assert.equal(c[1].pct,25);assert.equal(c[1].price,130);assert.ok(Math.abs(c[1].net-72.9)<1e-8);
});
test('native partial uses known actual percent and not remaining balance',()=>{
 const p={entry:100,cardInitialQty:10,qty:5,realizedPartialPnl:50,czfLiqPartialFill:{at:1000,price:110,pct:50},status:'closed',t:2000,exit:90,pnl:-2};
 const c=plain(closes(p,p.entry,1));
 assert.equal(c[0].pct,50);assert.equal(c[0].net,50);assert.equal(c[1].pct,50);assert.equal(c[1].net,-52);
});
test('exit label is stacked, whole dollars, loss red, and exact price triangle',()=>{
 const env={bars:[{t:0,h:120,l:80}],curTf:{ms:10000},xOf:()=>50,y:v=>200-v,i0:0,i1:0,pw:200,mainH:200,bw:20};
 const texts=[],points=[],g={save(){},restore(){},beginPath(){},moveTo(x,y){points.push([x,y])},lineTo(){},closePath(){},fill(){},measureText(){return {width:40}},fillText(text,x,y){texts.push([text,y,this.fillStyle])}};
 drawCloses(g,env,[{t:1,price:95,pct:75,net:-545.5,kind:'TP1'}],()=>0,1);
 assert.deepEqual(texts.map(x=>x[0]),['(%75)','(-545$)','TP1']);assert.equal(texts[1][2],'#dc2626');assert.equal(points[0][1],105);assert.ok(texts[0][1]<texts[1][1]&&texts[1][1]<texts[2][1]);
});
test('REV card documents four LONG and four SHORT rules and separate execution confirmation',()=>{
 const panel=fs.readFileSync(new URL('../rev-czf-bot-panel.mjs',import.meta.url),'utf8');
 for(const side of ['LONG','SHORT'])for(let i=1;i<=4;i++)assert.ok(panel.includes(side+' GİRİŞ '+i+' ·'));
 assert.ok(panel.includes('Sadece sonraki tek kapanmış mum'));
});

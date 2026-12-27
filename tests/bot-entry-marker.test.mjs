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
 assert.deepEqual(labels,[{text:'100 USDT',x:100,y:104},{text:'200 USDT',x:100,y:88}]);
});

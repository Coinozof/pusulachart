import test from 'node:test';import assert from 'node:assert/strict';import J from '../research-journal.js';import E from '../bot-settings-events.js';
test('new policy records simultaneous same-parity setup timeframes by true plan identity and keeps old id',()=>{
 const p={symbol:'BTCUSDT',side:1,entry:100,entryAt:101,qty:1,exitAt:200,exitPrice:104,net:4,reason:'TARGET',stop:98,target:104,fees:.1,fund:0};
 const a=J.rows('sniper',{ledger:[p]},100,'fixture',false);assert.equal(a[0].id,'research:sniper:fixture:100:BTCUSDT:101:1');assert.equal(a[0].stop,undefined);
 const q=[{...p,id:'A',cardPolicy:true,setupTf:'30m',signalTf:'5m'},{...p,id:'B',cardPolicy:true,setupTf:'1h',signalTf:'5m'}];
 const b=J.rows('sniper',{ledger:q},100,'fixture',false);assert.equal(b.length,2);assert.notEqual(b[0].id,b[1].id);assert.deepEqual(b.map(x=>x.tf),['30d','1s']);assert.equal(b[0].stop,98);assert.equal(b[0].fees,.1);
 const ev=J.events('sniper',{ledger:q},100,'fixture');const exits=ev.filter(x=>x.kind==='exit');assert.equal(exits.length,2);assert.equal(exits[0].net,4);
 E.record('sniper',ev);const got=E.last('sniper',201);assert.equal(got.body,E.format(exits.at(-1)).body);assert.match(got.body,/Net K\/Z \+4 USDT/);assert.equal(E.last('sniper',3600201),null);
});
test('RBB events display AL/SAT, without changing dedup IDs, positions, or other bots',()=>{
 const x={id:'research:rev:same',time:50,kind:'exit',detail:'SHORT',side:1,bot:'REV-CZF',sym:'BTCUSDT.P',tf:'30d',price:100};
 const before=structuredClone(x);
 E.record('rev',[x,x]);const shown=E.last('rev',55);
 assert.equal(shown.title,'RBB · İşlem kapandı');
 assert.equal(shown.body,'BTCUSDT.P AL · 30d · 100 · SAT · Sanal');
 assert.equal(shown.id,x.id);assert.deepEqual(x,before);
 assert.match(E.format({...x,side:-1,bot:'RBB'}).body,/BTCUSDT.P SAT ·/);
 for(const bot of ['RBB · VWAP','ICT BOT','ALFA BOT','MAK-CZF'])assert.match(E.format({...x,bot}).body,/BTCUSDT.P LONG ·/);
});

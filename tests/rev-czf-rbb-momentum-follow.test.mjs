import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {revCzfSignals as compiledRevCzfSignals} from '../cloudflare/rev-czf-generated.mjs';
const revCzfSignals=(candles,inputs,tf,symbol)=>compiledRevCzfSignals(candles,{'REV · sonraki tek mum renk teyidi':false,'İzleme kırılımında ara kâr %':50,...inputs},tf,symbol);
// Original execution mode exercises the retained raw-signal contract.
const legacyRun=(code,bars,opts={})=>cx.PusulaPine.run(code,bars,{...opts,inputs:{'REV · sonraki tek mum renk teyidi':false,'İzleme kırılımında ara kâr %':50,...opts.inputs}});
const cx=vm.createContext({performance,setTimeout});vm.runInContext(fs.readFileSync(new URL('../index.html',import.meta.url),'utf8').match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const src=cx.PINE_CATALOG.find(x=>x.id==='p_czf_liq_next').code,raw=JSON.parse(fs.readFileSync(new URL('rev-czf-btc-usdm-daily-20261225.json',import.meta.url),'utf8'));
const bars=raw.map(([t,o,h,l,c,v])=>({t,closeTime:t+86400000,o,h,l,c,v,confirmed:true})),at=(m,d)=>bars.findIndex(x=>x.t===Date.UTC(2026,m-1,d));
const run=(b,inputs={})=>{const r=legacyRun(src+'\nplot(revMainShortSignal?1:0,title="RBB short direct")\nplot(revMacdLongCandidate?1:0,title="MACD long support")',b,{tf:'D',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true,inputs:{"NU/GU · iki mum kırılımıyla üç mum teyit":false,...inputs}});assert.equal(r.err,null);return r;};
const label=(r,i,side)=>r.shapes.some(x=>x.i===i&&x.text===side);
test('RBB Aug 28 is direct; does not require the two prior candle lows; MACD alone remains support',()=>{const r=run(bars);
assert.ok(label(r,at(8,28),'SHORT'));assert.equal(r.plots.find(p=>p.title==='RBB short direct').v[at(8,28)],1);
assert.ok(bars[at(8,28)].c>=Math.min(bars[at(8,28)-1].l,bars[at(8,28)-2].l));
assert.ok(!label(r,at(9,4),'SHORT'));assert.ok(label(r,at(12,6),'LONG'));
assert.equal(r.plots.find(p=>p.title==='REV trend başlangıcı long').v[at(12,25)],46103.8);
});
test('MACD-only Oct and Nov longs and descendant shorts removed, all visible entries match server',()=>{const r=run(bars),p=r.plots.find(x=>x.title==='MACD long support').v;
for(const [m,d] of [[10,25],[10,31],[11,7],[11,11]]){assert.equal(p[at(m,d)],1);assert.equal(label(r,at(m,d),'LONG'),false);}
for(const [m,d] of [[11,5],[11,10],[11,12]])assert.equal(label(r,at(m,d),'SHORT'),false);
for(const b of [bars,bars.map(x=>({...x,o:200000-x.o,h:200000-x.l,l:200000-x.h,c:200000-x.c}))]){const q=run(b),masks=revCzfSignals(b.map(x=>({openTime:x.t,closeTime:x.closeTime,open:x.o,high:x.h,low:x.l,close:x.c,volume:x.v})),{"NU/GU · iki mum kırılımıyla üç mum teyit":false},'D','BTCUSDT.P');for(let i=0;i<b.length;i++)assert.equal(masks[i],(label(q,i,'LONG')?1:0)|(label(q,i,'SHORT')?2:0));}
});

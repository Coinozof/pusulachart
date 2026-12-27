import {createRequire} from 'node:module';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const require=createRequire(import.meta.url), api=require('../macro-early-warning/panel.js');
const d=JSON.parse(fs.readFileSync(new URL('../macro-early-warning/snapshot.json',import.meta.url)));
test('real research summary, all horizons and no probability claim',()=>{assert.deepEqual(d.horizons.map(h=>h.horizon),[7,30,90]);assert.equal(d.mode,'SHADOW_RESEARCH');assert.equal(d.pointInTime,false);assert.equal(d.validation.length,6);assert.equal(api.available(d,Date.parse(d.generatedAt)+1000),true);assert.ok(d.horizons.every(h=>h.coverage>=0&&h.coverage<=100));});
test('stale or future snapshot cannot emit score',()=>{const t=Date.parse(d.generatedAt);assert.equal(api.available(d,t+72*3600000),false);assert.equal(api.available(d,t-60001),false);assert.equal(api.available(null,t),false);});
test('direction bands and unknown',()=>{assert.equal(api.classify(20),'RISK_ON');assert.equal(api.classify(-20),'RISK_OFF');assert.equal(api.classify(19.9),'KARISIK');assert.equal(api.classify(null),'VERI_YOK');assert.equal(api.classify(101),'VERI_YOK');});

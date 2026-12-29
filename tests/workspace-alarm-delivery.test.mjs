import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const source=html.slice(html.indexOf('const workspaceAlarmSessionAt='),html.indexOf('window.pcLogAlarmCenterEvent ='));
function device(){let now=1000;const sounds=[],popups=[];const c=vm.createContext({Date:{now:()=>now},state:{alarmHistory:[]},document:{hidden:false},alarmToneDefault:'double',alarmDurationDefault:5,playAlarmSound:(...x)=>sounds.push(x),showAlertPop:x=>popups.push(x),esc:s=>s,unreadAl:0,updateAlBadge(){}});vm.runInContext(source,c);return {c,sounds,popups,time:t=>now=t};}
const event=(id,at,sound=true)=>({eventId:id,sym:'BTCUSDT.P',price:100,notice:{at,sound,pop:true,tone:'double',duration:5}});
test('fresh account events sound once in either foreground device, preserving mute and stale/hidden protection',()=>{
 const web=device(),phone=device();web.time(2000);phone.time(2000);
 for(const [origin,recipient,id] of [[web,phone,'price'],[phone,web,'indicator'],[web,phone,'czf-entry'],[phone,web,'avwap-exit']]){
  const row=event(id,2000);origin.c.state.alarmHistory.push(row);recipient.c.announceWorkspaceAlarmEvents([row]);recipient.c.announceWorkspaceAlarmEvents([row]);
 }
 assert.equal(web.sounds.length,2);assert.equal(phone.sounds.length,2);
 phone.c.announceWorkspaceAlarmEvents([event('muted',2000,false),event('old',999)]);assert.equal(phone.sounds.length,2);
 phone.c.document.hidden=true;phone.c.announceWorkspaceAlarmEvents([event('hidden',2000)]);assert.equal(phone.sounds.length,2);
});
test('retired bots are absent from renderer and executable entry points; stable CZF IDs are kept',()=>{
 assert.match(html,/const radarBotPanels = \[\['AVWAP-3X','Avwap3x'\],\['CZF MTF','CzfMtf'\]\]/);
 assert.ok(!html.includes('function scanBootstrapPaper('));assert.ok(!html.includes('function runAvwapCzfCore('));assert.ok(!html.includes('function runFvg4sCore('));assert.ok(!html.includes('function runAvwap2xCore('));
 const ctx=vm.createContext({performance,setTimeout});vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],ctx);
 for(const item of ctx.PINE_CATALOG.filter(i=>i.id.includes('czf'))){
  if(item.id==='p_czf_makine_rbb_vwap'){assert.equal(item.name,'RBB-CZF · VWAP');assert.equal(item.shortName,'RBB-VWAP');}
  else if(item.id==='p_czf_liq_next'){assert.equal(item.name,'RBB-CZF');assert.equal(item.shortName,'REV-CZF');assert.match(html,/if\(id==='p_czf_liq_next'\)return \{\.\.\.item,name:'RBB-CZF',shortName:'RBB-CZF'/);}
  else {assert.match(item.name,/^[A-Z]{3}-CZF$/);assert.equal(item.name,item.shortName);}
 }
 assert.equal(ctx.PINE_CATALOG.find(i=>i.id==='p_czf_liq_next').name,'RBB-CZF');
 assert.equal(ctx.PINE_CATALOG.filter(i=>i.name==='RBB-CZF').length,1);
});

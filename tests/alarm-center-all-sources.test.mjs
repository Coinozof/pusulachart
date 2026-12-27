import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),html=read('index.html');
const part=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
test('research bot sound-only alarm is written before audio; external notification remains disabled; stable ID dedup',()=>{
 const calls=[],seen=new Set();const c=vm.createContext({window:{pcLogAlarmCenterEvent:r=>{if(seen.has(r.eventId))return false;seen.add(r.eventId);calls.push(['record',r]);return true;}},fmt:x=>String(x),workspaceAlarmNotice:x=>x,workspaceAlarmPlayed:()=>false,playAlarmSound:()=>calls.push(['sound']),deliverIndicatorAlarm:()=>calls.push(['deliver']),Date});
 vm.runInContext(part(html,'window.__pcRelayResearchBotEvent=(x,prefs)=>{','window.__pcIctHost ='),c);
 const x={id:'actual-ict',kind:'entry',bot:'ICT BOT',sym:'BTCUSDT.P',tf:'1G',side:1,price:123,time:1000};
 c.window.__pcRelayResearchBotEvent(x,{notification:false,sound:true});c.window.__pcRelayResearchBotEvent(x,{notification:false,sound:true});
 assert.deepEqual(calls.map(x=>x[0]),['record','sound']);assert.equal(calls[0][1].notice.pop,false);assert.equal(calls[0][1].t,1000);
 c.window.__pcRelayResearchBotEvent({...x,id:'mute'},{notification:false,sound:false});assert.equal(calls.length,2);
 c.window.__pcRelayResearchBotEvent({...x,id:'notify'},{notification:true,sound:false});assert.deepEqual(calls.map(x=>x[0]),['record','sound','record','deliver']);
});
test('ICT, legacy fallback and Alfa V2 real alerts explicitly use central record path rather than bypassing it',()=>{
 const ict=part(read('ict-panel.js'),'function fireAlarms(cfg){','function syncOrb()');assert.equal((ict.match(/alarmPrefs.notification\|\|alarmPrefs.sound/g)||[]).length,2);assert.doesNotMatch(ict,/soundBot/);
 for(const [file,begin,end] of [['alfa-pa-v2/panel.js','function relayFills(){','\nfunction '],['bot-chart-tools.js','if(!backtest&&result){','redraw();']]){const source=part(read(file),begin,end);assert.ok(source.indexOf('pcLogAlarmCenterEvent')>=0);assert.ok(source.indexOf('pcLogAlarmCenterEvent')<source.indexOf('soundBot'));}
 const old=part(html,'function recordAlarm(evt, announce = true, preview = false)','function fmtPrice');assert.match(old,/if\(!preview\).*pcLogAlarmCenterEvent/);assert.match(html,/detail: 'Test bildirimi[^']*'\s+\}, true, true\)/);
});
test('relay forwards original event identity and group to server and excludes preview sounds',()=>{
 const calls=[];const c=vm.createContext({alarmDeviceKind:()=> 'desktop',state:{set:{}},pushToken:'fixture',pushConfig:{routedAlarms:true},sharedGroup:'test',pushApi:(a,b)=>{calls.push(b);return Promise.resolve({});},showPushStatus(){}});
 vm.runInContext(part(html,'function radarRelayId(','function syncTvaOpRows('),c);
 c.deliverIndicatorAlarm({id:'raw:event:ID',name:'Bot',sym:'BTCUSDT.P',tf:'1G',notify:{routes:['phone']}},'test',123,Date.now(),{radarRelay:true});
 assert.equal(calls[0].eventId,'raw:event:ID');assert.equal(calls[0].group,'bot');assert.match(calls[0].alarmId,/^al_radar_/);
 const worker=read('cloudflare/worker.mjs');assert.match(worker,/eventId=typeof payload\.eventId/);assert.match(worker,/eventTime,tf,eventId,group:groupName/);
 const calendar=part(html,'function scheduleChartCalendar()','function scheduleChartNews()');assert.ok(calendar.indexOf('pcLogAlarmCenterEvent')<calendar.indexOf('playAlarmSound'));assert.doesNotMatch(part(html,"$('#chartCalendarToneTest').onclick",'\n'),/pcLogAlarmCenterEvent/);
});

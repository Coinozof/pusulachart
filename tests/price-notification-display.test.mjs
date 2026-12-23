import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
function part(start,end){
  const i=html.indexOf(start), j=html.indexOf(end,i+1);
  assert.ok(i>=0 && j>i,start);
  return html.slice(i,j);
}
const source=[
  part('const priceFormatters =','function tightenPriceSeparators'),
  part('const alarmChannelOps =','function hitPriceAlarm'),
  part('function priceAlarmMessage(','async function sendWebhookPayload'),
  part('function fireTvAlarm(', '  let posOrderMeta = null;')+'}',
  part('function renderAlarmHistory()', 'window.pcLogAlarmCenterEvent ='),
  part('function rememberAlarmTrigger(', 'const backgroundAlarmCache')
].join('\n');

const at=Date.parse('2026-01-03T21:12:43Z');
function fixture(){
  const sounds=[],popups=[],nodes={};
  const item={id:'example',sym:'DEMO',src:'price',tf:'30d',op:'crossing',status:'active',
    name:'DEMO · 46.765,0',val1:47060.7,price:47060.7,trigger:'every',notify:{sound:true},
    message:'DEMO · 46.765,0 — DEMO · {{ticker}} ({{interval}}) · Fiyat {{close}} seviyesinde alarm tetiklendi ({{time}})'};
  let now=at+2500;
  const noop=()=>{};
  const context=vm.createContext({
    Date:class extends Date {static now(){return now}},
    state:{set:{prec:-1},alarms:[item],alarmHistory:[]},curSym:{s:'DEMO'},curTf:{k:'30d'},drag:null,
    resolveSym:s=>({s,d:1}),fmtK:String,bars:[],priceAlarmPrevTick:new Map(),saveState:()=>true,
    fAxisCalendar:new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}),
    fHMS:new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit',second:'2-digit'}),
    getAlarmGroupKey:()=> 'price', ALARM_GROUP_META:{price:{label:'Fiyat'}},alarmDeliveryText:()=>'',esc:String,
    $:key=>nodes[key]??={},alarmToneDefault:'double',alarmDurationDefault:5,
    notifyNativeHost:noop,deliverIndicatorAlarm:noop,renderAlarms:noop,sched:noop,
    alarmCenter:{open:false},document:{hidden:false},showAlertPop:p=>popups.push(p),playAlarmSound:t=>sounds.push(t)
  });
  vm.runInContext(source,context);
  const show=(id,time,price=47061.9)=>context.fireTvAlarm(context.state.alarms[0],price,{eventTime:time,deliveryPrice:price,eventId:id});
  return {context,item,sounds,popups,nodes,show,advance:ms=>now+=ms};
}

test('legacy automatic label, event price and timestamp stay distinct, including past local midnight',()=>{
  const {context,item,show,popups,nodes}=fixture();
  show('event-1',at);
  assert.equal(popups[0].title,'Alarm seviyesi · DEMO · 47.060,7');
  assert.equal(popups[0].sub,'DEMO (30d) · Fiyat 47.061,9 seviyesinde alarm tetiklendi (00:12:43)');
  context.renderAlarmHistory();
  const history=nodes['#alarmCenterHistory'].innerHTML;
  assert.match(history,/04.01 00:12:43/);
  assert.match(history,/Seviye 47.060,7 · Olay fiyatı 47.061,9/);
  assert.doesNotMatch(history,/46.765,0/);
  assert.equal(item.name,'DEMO · 46.765,0');
});

test('drag is only a preview until release, canceled and failed edits preserve the stored record',()=>{
  const {context:c,item}=fixture();
  c.drag={id:item.id,mode:'alarm',vi:0,previewPrice:100.2};
  assert.equal(c.priceAlarmLevels(item)[0],100.2);
  c.drag=null;
  assert.equal(c.priceAlarmLevels(item)[0],47060.7);
  c.saveState=()=>false;
  c.saveAlarmLinePosition(item,0,100.2);
  assert.equal(c.state.alarms[0],item);
  c.saveState=()=>true;
  c.saveAlarmLinePosition(item,0,100.2);
  const updated=c.state.alarms[0];
  assert.equal(updated.val1,100.2);
  assert.equal(updated.name,'DEMO · 100,2');
  assert.doesNotMatch(updated.message,/46.765,0/);
});

test('custom label and description survive a change',()=>{
  const {context:c,item}=fixture();
  item.name='Aylık kontrol';
  item.message='Özel not {{close}}';
  c.saveAlarmLinePosition(item,0,100);
  assert.equal(c.state.alarms[0].name,item.name);
  assert.equal(c.state.alarms[0].message,item.message);
});

test('duplicate notice does not replay, independent events stay in history, stale events are silent',()=>{
  const {context:c,show,advance,sounds,popups}=fixture();
  show('one',at);
  show('one',at);
  advance(3000);
  show('two',at+3000);
  assert.equal(sounds.length,1);
  assert.equal(popups.length,2);
  assert.equal(c.state.alarmHistory.length,2);
  advance(2500);
  show('three',at+5500);
  assert.equal(sounds.length,2);
  advance(100000);
  show('late',at+6000);
  assert.equal(sounds.length,2);
  assert.equal(popups.length,3);
  assert.equal(c.state.alarmHistory.length,4);
  assert.equal(c.priceNoticeFresh({priceEditedAt:at+1},at,at+2),false);
});

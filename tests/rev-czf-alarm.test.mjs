import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cx=vm.createContext({performance,setTimeout});
vm.runInContext(html.match(/<script id="pineEngineSource">([\s\S]*?)<\/script>/)[1],cx);
const src=cx.PINE_CATALOG.find(x=>x.id==='p_czf_liq_next').code;
const x=JSON.parse(fs.readFileSync(new URL('./czf-btc-30m-dec20.json',import.meta.url),'utf8'));
const bars=x.bars.map(([o,h,l,c,v],i)=>({t:x.start+i*x.step,o,h,l,c,v,closeTime:x.start+(i+1)*x.step,confirmed:true}));
const run=(inputs={},b=bars,lastConfirmed=true)=>cx.PusulaPine.run(src,b,{tf:'30',sym:'BTCUSDT.P',compatV6:true,lastConfirmed,inputs});
test('default pivot five; explicit saved three preserved; alert condition matches every visible label',()=>{
  const old=run({'RBB pivot sağ/sol mum':3}),def=run(),five=run({'RBB pivot sağ/sol mum':5}),six=run({'RBB pivot sağ/sol mum':6});
  for(const r of [old,def,five,six]){
    assert.equal(r.err,null);
    for(const name of ['LONG','SHORT']){
      const cond=r.alertConds.find(a=>a.title.toUpperCase()===name);
      assert.ok(cond);assert.ok(cond.bars.length>0);
      assert.deepEqual(Array.from(cond.bars),Array.from(r.shapes.filter(s=>s.text===(name==='LONG'?'LO':'SH')),s=>s.i));
      assert.ok(cond.message.startsWith(name));
    }
  }
  assert.equal(def.inputs.find(i=>i.title==='RBB pivot sağ/sol mum').def,5);
  assert.deepEqual(JSON.stringify(def.shapes),JSON.stringify(five.shapes));
  assert.notEqual(JSON.stringify(old.shapes),JSON.stringify(six.shapes));
});
const extract=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
test('actual monitor hits closed REV tags once, either direction, and describes matching label',()=>{
  let now=100, hits=[];
  const uid='u',sym={s:'BTCUSDT.P',d:2},frame={k:'30d',ms:10};
  const alarm={src:'pine_sig:u:either',id:'test',sym:sym.s,tf:frame.k,status:'active',trigger:'bar',openEnded:true,createdAt:0,message:'{{signal}} | {{ticker}}'};
  const v=vm.createContext({Date:class extends Date { static now(){return now;} },state:{alarms:[alarm],lib:{act:[{uid,id:'p_czf_liq_next'}]}},replay:{active:false},curSym:sym,curTf:frame,bars:[],T:{},isLoading:false,marketFeedOnline:true,
   FLOW_TREND_ID:'flow',pineAlarmResumeAt:0,latestConfirmedBarIndex:r=>r.findLastIndex(b=>b.confirmed),pineBarCloseTime:r=>r.end,
   localPineAlarm:()=>true,serverMonitorsAlarm:()=>false,priceCloseMonitor:()=>false,isPineEventSrc:()=>true,
   normTr:s=>String(s||'').toUpperCase(),resolveSym:()=>sym,fmt:(n)=>String(n),fmtK:(n)=>String(n),fHMS:{format:()=>''},saveState:()=>{},renderAlarms:()=>{},
   indicatorAlarmOutput:()=>({alertConds:[{id:'l',title:'Long',message:'LONG',bars:[0,2]},{id:'s',title:'Short',message:'SHORT',bars:[1]}]}),
   fireTvAlarm:(a,p,m,b)=>hits.push({msg:v.formatAlertMsg(a,p,m,b),id:m.eventId})
  });
  vm.runInContext(extract('function alarmPineInstance(uid)', 'function indicatorAlarmOutput(')+extract('function indicatorAlarmHit(','function nativeIndicatorAlarmHit(')+extract('function runIndicatorAlarms(','async function pollIndicatorAlarms(')+extract('function formatAlertMsg(','async function sendWebhookPayload('),v);
  const candle=(t,confirmed)=>({t,confirmed,end:t+10,c:100,o:100,h:101,l:99,v:10});
  v.runIndicatorAlarms(sym,frame,[candle(10,false)]);
  assert.equal(hits.length,0);
  v.runIndicatorAlarms(sym,frame,[candle(10,true),candle(20,false)]);
  v.runIndicatorAlarms(sym,frame,[candle(10,true),candle(20,false)]);
  assert.equal(hits.length,1);assert.equal(hits[0].msg,'LONG | BTCUSDT.P');
  v.runIndicatorAlarms(sym,frame,[candle(10,true),candle(20,true),candle(30,false)]);
  assert.equal(hits.length,2);assert.equal(hits[1].msg,'SHORT | BTCUSDT.P');
  assert.notEqual(hits[0].id,hits[1].id);
});

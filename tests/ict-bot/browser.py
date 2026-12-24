import os,datetime,json
from playwright.sync_api import sync_playwright
URL=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8876/')
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM') or None)
 for width in (1366,390):
  page=b.new_page(viewport={'width':width,'height':820},locale='tr-TR')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
  page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL,wait_until='load')
  page.wait_for_function('typeof window.PusulaICT?.run === "function" && document.querySelector("#scIctBotBtn").onclick !== null')
  page.evaluate('''()=>{window.__pcIctHost=()=>({curSym:{s:'BTCUSDT.P'},favLists:[{id:'twenty',name:'20 Parite',pairs:Array.from({length:20},(_,i)=>'COIN'+i+'USDT.P')}],request:async(route,params)=>{if(route==='/fundingRate')return [{fundingTime:Number(params.startTime)+3600000,fundingRate:'0.0001'}];const st=Number(params.startTime),en=Number(params.endTime),step=3600000;const n=Math.min(1500,Math.floor((en-st)/step)+1);return Array.from({length:n},(_,i)=>{let t=st+i*step,px=100+Math.sin(t/step/7)*5;return [t,px,px+1,px-1,px+.1,100]});},sched:()=>{}});document.querySelector('#scIctBotBtn').click();}''')
  assert not page.locator('#scIctBotPanel').evaluate('e=>e.hidden')
  assert page.locator('#scAlfaBotBtn').count()==1
  page.evaluate('''()=>{const f=document.querySelector('#ictFrom'),t=document.querySelector('#ictTo');f.value='2026-11-01';t.value='2026-11-03';document.querySelector('#ictList').value='fl:twenty';document.querySelector('#ictBacktest').click();}''')
  page.wait_for_function('document.querySelector("#ictStatus").textContent.includes("20/20 parite")',timeout=30000)
  assert page.locator('#ictPairsBody tr').count()==20
  assert page.locator('#ictTradesBody').count()==1
  assert page.locator('#ictMonthsBody').count()==1
  print('PASS 20-pair ICT panel with deterministic data',width,flush=True)
  page.close()
 b.close()
# Both controls independently render their own simulated fill at the containing candle.
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM') or None)
 for width in (1366,390):
  page=b.new_page(viewport={'width':width,'height':820},locale='tr-TR')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
  page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL,wait_until='load')
  page.wait_for_function('typeof window.PusulaICTRegime?.run==="function" && document.querySelector("#scIctRegimeBotBtn").onclick!==null')
  page.evaluate("""()=>{const H=3600000;window.__fixtureT=Date.UTC(2026,10,1,1);window.__pcIctHost=()=>({curSym:{s:'BTCUSDT.P'},favLists:[{id:'two',name:'2 Parite',pairs:['BTCUSDT.P','ETHUSDT.P']}],request:async(route,params)=>{if(route==='/fundingRate')return [{fundingTime:Number(params.startTime)+H,fundingRate:'0.0001',markPrice:'100'}];const st=+params.startTime,en=+params.endTime,n=Math.min(1500,Math.floor((en-st)/H)+1);return Array.from({length:n},(_,i)=>{const t=st+i*H,px=100+Math.sin(t/H/7)*5;return [t,px,px+1,px-1,px+.1,100]});},sched:()=>{}});
  for(const id of ['scIctBotBtn','scIctRegimeBotBtn'])document.getElementById(id).click();for(const prefix of ['ict','ictRegime']){document.getElementById(prefix+'From').value='2026-11-01';document.getElementById(prefix+'To').value='2026-11-03';document.getElementById(prefix+'List').value='fl:two';}
  document.querySelector('#ictRegimeBacktest').click();}""")
  page.wait_for_function('document.querySelector("#ictRegimeStatus").textContent.includes("2/2 parite")',timeout=30000)
  assert 'ORTAK KASA' in page.locator('#ictRegimeSummary').inner_text()
  assert page.locator('#ictRegimePairsBody tr').count()==2
  # Stub known engine output, solely to verify the UI/renderer geometry and eye toggles.
  page.evaluate("""()=>{const t=window.__fixtureT,p={side:1,entry:101.25,entryTime:t,signal:t-3600000,initialStop:98,stop:98,target:110,limit:101,model:'2022',net:0,commission:0,fund:0};const result=(sym,cfg,side)=>({sym,cfg:{...cfg,notional:100},tf:'2h',events:[{type:'FVG_ORDER',zoneKind:'FVG',side,signal:t-3600000,expiry:t+7200000,gapLow:99,gapHigh:102,sweep:98,mss:105}],zones:[],ledger:[],open:{...p,side,entry:side===1?101.25:99.75},net:0});
 window.PusulaICT.run=(raw,f,cfg)=>result('BTCUSDT',cfg,1);
 window.PusulaICTRegime.run=(data,btc,cfg)=>({snapshots:new Map([...data.keys()].map(sym=>[sym,result(sym,cfg,-1)])),portfolio:{initial:1000,months:[],net:0,marked:1000,dd:0,skip:0}});
 for(const prefix of ['ict','ictRegime'])document.getElementById(prefix+'Backtest').click();
 }""")
  page.wait_for_function('document.querySelector("#ictTradesBody").textContent.includes("101,25") && document.querySelector("#ictRegimeTradesBody").textContent.includes("99,75")',timeout=30000)
  page.evaluate("()=>{document.querySelector('#ictShowChart').click();document.querySelector('#ictRegimeShowChart').click();document.querySelector('#ictOrb .ict-ball').click();document.querySelector('#ictRegimeOrb .ict-ball').click();}")
  assert not page.locator('#ictOrb').evaluate('e=>e.hidden') and not page.locator('#ictRegimeOrb').evaluate('e=>e.hidden')
  assert page.locator('#ictOrb .ict-ball').get_attribute('aria-expanded')=='true'
  page.wait_for_timeout(350)
  pos=page.evaluate("()=>{const a=document.querySelector('#ictOrb .ict-ball').getBoundingClientRect(),b=document.querySelector('#ictRegimeOrb .ict-ball').getBoundingClientRect(),d=document.querySelector('#ictOrb .ict-drawer').getBoundingClientRect();return {ax:a.x,ay:a.y,bx:b.x,by:b.y,dh:d.height,dy:d.y,ab:a.bottom,parent:document.querySelector('#ictChartBots').parentElement.id,chartTop:document.querySelector('#cw').getBoundingClientRect().top}}")
  assert pos['parent']=='cw' and abs(pos['ay']-pos['chartTop'])<5 and abs(pos['ay']-pos['by'])<2 and pos['bx']>pos['ax'] and pos['dy']>=pos['ab'] and pos['dh']>60,pos

  page.evaluate("()=>document.querySelector('#ictChartSettings').click()")
  assert page.locator('#ictSettingsCard #ictStart').count()==1
  assert page.locator('#ictSettingsCard #ictStop').count()==1
  page.evaluate("()=>document.querySelector('#ictSettingsCard header button').click()")
  assert page.locator('#scIctBotPanel #ictStart').count()==1
  page.evaluate("()=>document.querySelector('#ictRegimeChartAlarm').click()")
  assert page.locator('#ictRegimeAlarmCard #ictRegimeAlarm_enabled').count()==1
  assert not page.locator('#ictRegimeAlarm_enabled').is_checked()
  page.evaluate("()=>{document.querySelector('#ictRegimeAlarm_enabled').checked=true;document.querySelector('#ictRegimeAlarm_sound').checked=false;document.querySelector('#ictRegimeAlarm_notification').checked=false;document.querySelector('#ictRegimeAlarmCard button[title=\"Alarmı kaydet\"]').click();document.querySelector('#ictRegimeAlarmCard header button').click()}")
  assert page.locator('#ictRegimeAlarm_enabled').is_checked()
  assert not page.locator('#ictAlarm_enabled').is_checked()
  out=page.evaluate("""()=>{const t=window.__fixtureT,H=3600000,env={bars:[{t:t-H,h:104,l:97},{t:t+H,h:105,l:96}],xOf:i=>30+i*50,y:p=>200-p,i0:0,i1:1,pw:100,mainH:200,bw:50,curSym:{s:'BTCUSDT.P'},curTf:{k:'2h'}};let paths=[],current=[];const ctx={save(){},restore(){},beginPath(){current=[]},rect(){},clip(){},setLineDash(){},fillRect(){},fillText(){},moveTo(x,y){current.push([x,y])},lineTo(x,y){current.push([x,y])},closePath(){},fill(){paths.push(current)},stroke(){}};const draw=()=>{paths=[];window.__pcPaintIctBot(ctx,env);return paths.slice()};const both=draw();document.querySelector('#ictEye').click();const second=draw();document.querySelector('#ictRegimeEye').click();const neither=draw();document.querySelector('#ictEye').click();const first=draw();return {both,first,second,neither}}""")
  assert len(out['both'])==4 and len(out['first'])==2 and len(out['second'])==2 and not out['neither'],out
  assert out['first'][0][0]==[30,108] and out['first'][1][0]==[49,98.75],out
  assert out['second'][0][0]==[30,78] and out['second'][1][0]==[59,100.25],out
  assert page.locator('#ictEye').get_attribute('aria-pressed')=='true'
  assert page.locator('#ictRegimeEye').get_attribute('aria-pressed')=='false'
  page.evaluate("()=>{document.querySelector('#ictRegimeStart').click()}")
  page.wait_for_function("document.querySelector('#ictRegimeStart').disabled && !document.querySelector('#ictRegimeStop').disabled")
  page.evaluate("()=>document.querySelector('#ictRegimeChartRemove').click()")
  assert page.locator('#ictRegimeOrb').evaluate('e=>e.hidden')
  assert page.locator('#ictRegimeStart').is_disabled() and page.locator('#ictRegimeStop').is_enabled()
  page.evaluate("()=>document.querySelector('#ictRegimeStop').click()")
  assert page.locator('#ictRegimeStart').is_enabled()
  print('PASS independent ICT eyes / direction + exact price triangles / containing candle',width,flush=True)
  page.close()
 b.close()

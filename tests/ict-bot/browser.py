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
  page.evaluate('''()=>{window.__ictIntervals=new Set();window.__pcIctHost=()=>({curSym:{s:'BTCUSDT.P'},favLists:[{id:'twenty',name:'20 Parite',pairs:Array.from({length:20},(_,i)=>'COIN'+i+'USDT.P')},{id:'one',name:'Tek Test Paritesi',pairs:['BTCUSDT.P']}],request:async(route,params)=>{if(route==='/fundingRate')return [{fundingTime:Number(params.startTime)+3600000,fundingRate:'0.0001'}];window.__ictIntervals.add(params.interval);const st=Number(params.startTime),en=Number(params.endTime),step=({'5m':300000,'15m':900000,'30m':1800000,'1h':3600000,'1d':86400000})[params.interval];const n=Math.min(1500,Math.floor((en-st)/step)+1);return Array.from({length:n},(_,i)=>{let t=st+i*step,px=100+Math.sin(t/step/7)*5;return [t,px,px+1,px-1,px+.1,100,t+step-1]});},sched:()=>{}});document.querySelector('#scIctBotBtn').click();}''')
  assert not page.locator('#scIctBotPanel').evaluate('e=>e.hidden')
  assert page.locator('#scAlfaBotBtn').count()==1
  page.evaluate('''()=>{const f=document.querySelector('#ictFrom'),t=document.querySelector('#ictTo');f.value='2026-11-01';t.value='2026-11-03';document.querySelector('#ictList').value='fl:twenty';document.querySelector('#ictTf').value='2h';document.querySelector('#ictModel').value='2022';const m=document.querySelector('#ictMode');m.value='fixed';m.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#ictBacktest').click();}''')
  page.wait_for_function('document.querySelector("#ictStatus").textContent.includes("20/20 parite")',timeout=30000)
  assert page.locator('#ictPairsBody tr').count()==20
  assert page.locator('#ictTradesBody').count()==1
  assert page.locator('#ictMonthsBody').count()==1
  print('PASS 20-pair ICT panel with deterministic data',width,flush=True)
  # Exercise the independent nine-frame portfolio with contiguous 5-minute source data.
  page.evaluate("""()=>{const m=document.querySelector('#ictMode');m.value='shared';document.querySelector('#ictTf').value='all';document.querySelector('#ictModel').value='all';m.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#ictList').value='fl:one';document.querySelector('#ictBacktest').click()}""")
  page.wait_for_function('document.querySelector("#ictStatus").textContent.includes("1/1 parite")',timeout=90000)
  assert 'ORTAK KASA' in page.locator('#ictSummary').inner_text()
  assert page.locator('#ictPairsBody tr').count()==1
  assert page.evaluate("window.__ictIntervals.has('5m')")
  print('PASS nine-frame ICT portfolio with contiguous 5m source',width,flush=True)
  page.close()
 b.close()
# One ICT runtime, manual and portfolio modes execute sequentially in the same panel.
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM') or None)
 for width in (1366,390):
  page=b.new_page(viewport={'width':width,'height':820},locale='tr-TR')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
  page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL,wait_until='load')
  page.wait_for_function('typeof window.PusulaICTPortfolio?.run==="function" && document.querySelector("#scIctBotBtn").onclick!==null')
  assert page.locator('#scIctRegimeBotBtn,#scIctRegimeBotPanel,#ictRegimeOrb').count()==0
  page.evaluate("""()=>{const H=3600000;window.__fixtureT=Date.UTC(2026,10,1,1);window.__pcIctHost=()=>({curSym:{s:'BTCUSDT.P'},favLists:[{id:'two',name:'2 Parite',pairs:['BTCUSDT.P','ETHUSDT.P']}],request:async(route,params)=>{if(route==='/fundingRate')return [{fundingTime:Number(params.startTime)+H,fundingRate:'0.0001',markPrice:'100'}];const st=+params.startTime,en=+params.endTime,n=Math.min(1500,Math.floor((en-st)/H)+1);return Array.from({length:n},(_,i)=>{const t=st+i*H,px=100+Math.sin(t/H/7)*5;return [t,px,px+1,px-1,px+.1,100]});},sched:()=>{}});
  document.getElementById('scIctBotBtn').click();document.getElementById('ictFrom').value='2026-11-01';document.getElementById('ictTo').value='2026-11-03';document.getElementById('ictList').value='fl:two';
  document.querySelector('#ictTf').value='2h';document.querySelector('#ictModel').value='all';const mode=document.querySelector('#ictMode');mode.value='auto';mode.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#ictBacktest').click();}""")
  page.wait_for_function('document.querySelector("#ictStatus").textContent.includes("2/2 parite")',timeout=30000)
  assert 'ORTAK KASA' in page.locator('#ictSummary').inner_text()
  assert page.locator('#ictPairsBody tr').count()==2
  # Actual manual shared execution also uses the same portfolio, through selected model.
  page.evaluate("""()=>{const mode=document.querySelector('#ictMode');mode.value='shared';mode.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#ictModel').value='ob';document.querySelector('#ictBacktest').click()}""")
  page.wait_for_function('document.querySelector("#ictStatus").textContent.includes("2/2 parite")',timeout=30000)
  assert 'ORTAK KASA' in page.locator('#ictSummary').inner_text()
  # Stub known engine output only for exact chart marker and eye geometry.
  page.evaluate("""()=>{const t=window.__fixtureT,p={side:1,entry:101.25,entryTime:t,signal:t-3600000,initialStop:98,stop:98,target:110,limit:101,model:'2022',net:0,commission:0,fund:0};const result=(sym,cfg,side)=>({sym,cfg:{...cfg,notional:100},tf:'2h',events:[{type:'FVG_ORDER',zoneKind:'FVG',side,signal:t-3600000,expiry:t+7200000,gapLow:99,gapHigh:102,sweep:98,mss:105}],zones:[],ledger:[],open:{...p,side,entry:side===1?101.25:99.75},net:0});
 window.PusulaICTPortfolio.fixedGrid=(data,btc,cfg)=>({snapshots:new Map([...data.keys()].map(sym=>[sym,result(sym,cfg,1)])),portfolio:null});
 window.PusulaICTPortfolio.run=(data,btc,cfg)=>({snapshots:new Map([...data.keys()].map(sym=>[sym,result(sym,cfg,-1)])),portfolio:{initial:1000,months:[],net:0,marked:1000,dd:0,skip:0}});
 const mode=document.querySelector('#ictMode');mode.value='fixed';mode.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#ictBacktest').click();
 }""")
  page.wait_for_function('document.querySelector("#ictTradesBody").textContent.includes("101,25")',timeout=30000)
  page.evaluate("()=>{document.querySelector('#ictShowChart').click();document.querySelector('#ictOrb .ict-ball').click()}")
  assert not page.locator('#ictOrb').evaluate('e=>e.hidden')
  assert page.locator('#ictOrb .ict-ball').get_attribute('aria-expanded')=='true'
  page.wait_for_timeout(350)
  pos=page.evaluate("()=>{const a=document.querySelector('#ictOrb .ict-ball').getBoundingClientRect(),d=document.querySelector('#ictOrb .ict-drawer').getBoundingClientRect();return {ay:a.y,dh:d.height,dy:d.y,ab:a.bottom,parent:document.querySelector('#ictChartBots').parentElement.id,chartTop:document.querySelector('#cw').getBoundingClientRect().top}}")
  assert pos['parent']=='cw' and abs(pos['ay']-pos['chartTop'])<5 and pos['dy']>=pos['ab'] and pos['dh']>60,pos
  page.evaluate("()=>document.querySelector('#ictChartSettings').click()")
  assert page.locator('#ictSettingsCard #ictStart').count()==1 and page.locator('#ictSettingsCard #ictMode').count()==1
  page.evaluate("()=>document.querySelector('#ictSettingsCard header button').click()")
  assert page.locator('#scIctBotPanel #ictStart').count()==1
  page.evaluate("()=>document.querySelector('#ictChartAlarm').click()")
  assert page.locator('#ictAlarmCard #ictAlarm_enabled').count()==1
  assert not page.locator('#ictAlarm_enabled').is_checked()
  page.evaluate("""()=>{document.querySelector('#ictAlarm_enabled').checked=true;document.querySelector('#ictAlarm_sound').checked=false;document.querySelector('#ictAlarm_notification').checked=false;document.querySelector('#ictAlarmCard button[title="Alarmı kaydet"]').click();document.querySelector('#ictAlarmCard header button').click()}""")
  assert page.locator('#ictAlarm_enabled').is_checked()
  draw="""()=>{const t=window.__fixtureT,H=3600000,env={bars:[{t:t-H,h:104,l:97},{t:t+H,h:105,l:96}],xOf:i=>30+i*50,y:p=>200-p,i0:0,i1:1,pw:100,mainH:200,bw:50,curSym:{s:'BTCUSDT.P'},curTf:{k:'2h'}};let paths=[],current=[];const ctx={save(){},restore(){},beginPath(){current=[]},rect(){},clip(){},setLineDash(){},fillRect(){},fillText(){},moveTo(x,y){current.push([x,y])},lineTo(x,y){current.push([x,y])},closePath(){},fill(){paths.push({points:current,color:this.fillStyle})},stroke(){}};window.__pcPaintIctBot(ctx,env);return paths}"""
  out=page.evaluate(draw);assert out==[{'points':[[49,98.75],[57,94.75],[57,102.75]],'color':'#ff7900'}],out
  page.evaluate("document.querySelector('#ictEye').click()");assert page.evaluate(draw)==[]
  page.evaluate("document.querySelector('#ictEye').click()")
  page.evaluate("""()=>{const m=document.querySelector('#ictMode');m.value='auto';m.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#ictBacktest').click()}""")
  page.wait_for_function('document.querySelector("#ictTradesBody").textContent.includes("99,75")',timeout=30000)
  out=page.evaluate(draw);assert out==[{'points':[[49,100.25],[57,96.25],[57,104.25]],'color':'#ff7900'}],out
  page.evaluate("()=>document.querySelector('#ictStart').click()")
  page.wait_for_function("document.querySelector('#ictStart').disabled && !document.querySelector('#ictStop').disabled")
  page.evaluate("()=>document.querySelector('#ictChartRemove').click()")
  assert page.locator('#ictOrb').evaluate('e=>e.hidden')
  assert page.locator('#ictStart').is_disabled() and page.locator('#ictStop').is_enabled()
  page.evaluate("()=>document.querySelector('#ictStop').click()")
  assert page.locator('#ictStart').is_enabled()
  print('PASS single ICT runtime, shared and automatic portfolio, exact entry and eye toggles',width,flush=True)
  page.close()
 b.close()

# Verify the old saved spread session through the live Radar panel.
import runpy
runpy.run_path(os.path.join(os.path.dirname(__file__),"resume-browser.py"),run_name="__main__")

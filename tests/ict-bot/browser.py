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

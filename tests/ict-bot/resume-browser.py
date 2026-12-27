"""ICT user-facing restart: old spread session resumes; preserved records, genuine quote check."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8876/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in (1366,390):
  page=b.new_page(viewport={'width':width,'height':850},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
  page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL,wait_until='load')
  page.wait_for_function('typeof window.PusulaICTPortfolio?.run==="function" && document.querySelector("#scIctBotBtn").onclick!==null')
  page.evaluate("""()=>{const H=3600000,t=Math.floor(Date.now()/H)*H,st=t-20*H,sym='BTCUSDT', pos={model:'2022',hours:2,side:1,signal:st-H,entryTime:st,entry:100,qty:1,remaining:1,stop:98,target:110,initialStop:98,net:0,fee:0,fund:0};const cfg={gridV2:true,portfolioMode:'shared',tf:'2h',baseMs:H,interval:'1h',barsPerSignal:2,smc:{ynSpread:true},spreadObservationGate:true,start:st,end:t,balance:1000,risk:.01,model:'2022',entry:'edge',target:'fixed',gate:false,pivot:3,rrMin:2,notional:100,partial:0,moveBE:false,fee:.0005,slip:.0002};const old={sym,tf:'2h',cfg:{...cfg,notional:100},ledger:[],open:pos,pending:null,pendings:[],zones:[],events:[],net:0};const snap={startLive:st,liveConfig:cfg,livePairs:[sym],lastObservedBoundary:t-4*H,lastGoodEnd:t-4*H,observedLanes:{},snapshots:[[sym,old]],portfolio:{months:[],initial:1000,net:0,marked:1000,dd:0,skip:0},sent:[]};
  window.__resumeQuoteCalls=0;window.__resumeCapture=null;window.__pcIctHost=()=>({curSym:{s:'BTCUSDT.P'},favLists:[],request:async(route,params)=>{if(route==='/ticker/bookTicker'){window.__resumeQuoteCalls++;return [{symbol:sym,bidPrice:'97',askPrice:'97.1',time:Date.now()}]};if(route==='/fundingRate')return [{fundingTime:+params.startTime+H,fundingRate:'0.0001',markPrice:'100'}];const from=+params.startTime,to=+params.endTime,n=Math.min(1500,Math.floor((to-from)/H)+1);return Array.from({length:n},(_,i)=>{let time=from+i*H;return [time,100,101,99,100,100,time+H-1]});},sched:()=>{}});
  window.PusulaICTPortfolio.run=(data,btc,cfg)=>{window.__resumeCapture={inactiveWindows:cfg.inactiveWindows,recoveryQuotes:cfg.recoveryQuotes};const q=cfg.recoveryQuotes.at(-1),close={...pos,exit:q.at,exitPrice:q.prices[sym].bid,net:-3,reason:'GAP_STOP'};return {snapshots:new Map([[sym,{...old,ledger:[close],open:null,net:-3}]]),portfolio:{months:[],initial:1000,net:-3,marked:997,dd:.003,skip:0}}};
  sessionStorage.setItem('pc-paper-runtime-v1:ict',JSON.stringify({version:1,value:snap}));sessionStorage.removeItem('pc-paper-runtime-v1:ict:active');document.querySelector('#scIctBotBtn').click();document.querySelector('#ictStart').click();
  }""")
  page.wait_for_function('window.__resumeCapture && document.querySelector("#ictStatus").textContent.includes("1/1 parite")',timeout=60000)
  q=page.evaluate('window.__resumeCapture');assert len(q['inactiveWindows'])==1 and len(q['recoveryQuotes'])==1 and q['recoveryQuotes'][0]['prices']['BTCUSDT']['bid']==97
  expect(page.locator('[data-research-bot="ict"] .pc-summary-state')).to_have_text('Açık')
  saved=page.evaluate("JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:ict')).value")
  assert saved['snapshots'][0][1]['ledger'][0]['reason']=='GAP_STOP'
  assert saved['snapshots'][0][1]['open'] is None
  assert saved['recoveryQuotes'][0]['prices']['BTCUSDT']['ask']==97.1
  page.evaluate("document.querySelector('#ictStop').click()")
  expect(page.locator('[data-research-bot="ict"] .pc-summary-state')).to_have_text('Kapalı')
  assert page.evaluate("JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:ict')).value.snapshots[0][1].ledger.length")==1
  print('PASS ICT recovered spread session; no data reset and verified quote',width,flush=True)
  page.close()
 b.close()

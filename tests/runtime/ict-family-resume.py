"""Synthetic ICT-family account/clock fixture: real panels and durable runtime,
not an account authentication test or market/backtest accuracy test.
The verified-owner hook is replaced only in loopback HTML returned to Playwright.
No external URLs or actual trading services are accessed.
"""
import os,re
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/').rstrip('/')+'/'
address=urlsplit(URL)
assert address.scheme in ('http','https') and address.hostname in ('127.0.0.1','localhost','::1'), 'Fixture must run against a local loopback test server'
def route_local(route):
 req=route.request
 target=urlsplit(req.url)
 if (target.scheme,target.netloc)!=(address.scheme,address.netloc):
  route.abort();return
 if req.resource_type=='document' and req.url==URL:
  response=route.fetch()
  html,count=re.subn(r'^window\.__pcPaperContext=.*;$',
   'window.__pcPaperContext=()=>({owner:window.fixtureOwner,pending:false,mobile:innerWidth<768});',
   response.text(),count=1,flags=re.MULTILINE)
  assert count==1,'Account context hook not found in actual local integration document'
  route.fulfill(response=response,body=html);return
 route.continue_()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox','--disable-background-networking'])
 for width,empty in ((1366,False),(390,False),(1366,True),(390,True)):
  c=b.new_context(viewport={'width':width,'height':830},locale='tr-TR',service_workers='block')
  c.route('**/*',route_local)
  c.route_web_socket('**/*',lambda ws:None)
  c.add_init_script("""(()=>{window.fixtureOwner=localStorage.getItem('fixture-owner')||'acctA';Date.now=()=>Date.UTC(2024,5,1,12,1);window.fixtureKey=k=>'pc-paper-device-v2:acctA:runtime:'+k;if(window.fixtureOwner==='acctA'&&!localStorage.getItem('fixture-init')){const old=Date.UTC(2024,5,1,11,0),cfg={gridV2:true,tf:EMPTY?'15m':'5m',interval:EMPTY?'15m':'5m',model:'ob',baseMs:EMPTY?900000:300000,portfolioMode:'fixed',smc:{}};localStorage.setItem(window.fixtureKey('ict'),JSON.stringify({version:2,owner:'acctA',id:'ict',stamp:'initial',active:true,value:{startLive:old-cfg.baseMs,liveConfig:cfg,livePairs:['BTCUSDT'],lastObservedBoundary:old,lastGoodEnd:old,observedLanes:EMPTY?{}:{'BTCUSDT|0.08333333333333333|ob':{'1717239600000':{from:1717239900000,side:1,limit:100,stop:95,target:110}}},snapshots:[],portfolio:null,sent:[]}}));localStorage.setItem('fixture-init','1');}})()""".replace("EMPTY","true" if empty else "false"))
  def new():
   q=c.new_page();q.set_default_timeout(15000);q.goto(URL,wait_until='load');expect(q.locator('#seniorBotCard')).to_have_count(1);expect(q.locator('#hybridBotCard')).to_have_count(1);return q
  def record(q,k):return q.evaluate("k=>JSON.parse(localStorage.getItem(fixtureKey(k)))",k)
  q=new()
  expect(q.locator('#ictBadge')).to_have_text('Bekliyor');expect(q.locator('#ictStop')).to_be_enabled()
  if not empty:
   assert record(q,'ict')['active'];expect(q.locator('[data-research-bot=ict] .pc-summary-state')).to_have_text('Bekliyor')
  initial=record(q,'ict')['value']
  assert bool(initial['observedLanes']) != empty and initial['snapshots']==[]
  if empty:
   # Empty session may safely rebase to actual restart; blocked network cannot create orders.
   assert initial['lastObservedBoundary']==0 and initial['lastGoodEnd']==0 and initial['startLive']==1717243260000
  else:
   # Accepted prior order/checkpoint is retained when live quotes are blocked.
   assert initial['lastObservedBoundary']==1717239600000 and initial['lastGoodEnd']==1717239600000

  q.evaluate("""()=>{document.getElementById('seniorStart').click();document.getElementById('hybridForward').click()}""")
  expect(q.locator('#seniorBadge')).to_have_text('Açık');expect(q.locator('#hybridBadge')).to_have_text('Açık')
  senior=record(q,'senior')['value'];hybrid=record(q,'hybrid')['value']
  assert senior['state']['settings']['mode']=='all' and hybrid['settings']['alphaFrame']=='all'
  q.evaluate("window.dispatchEvent(new Event('pagehide'))")
  expect(q.locator('#seniorBadge')).to_have_text('Bekliyor');expect(q.locator('#hybridBadge')).to_have_text('Bekliyor')
  for k in ('ict','senior','hybrid'):assert record(q,k)['active']
  q.close();q=new()
  assert q.evaluate("['ict','senior','hybrid'].every(k=>sessionStorage.getItem('pc-paper-runtime-v1:'+k)===null)")
  expect(q.locator('#seniorBadge')).to_have_text('Açık');expect(q.locator('#hybridBadge')).to_have_text('Açık');expect(q.locator('#ictBadge')).to_have_text('Bekliyor')
  assert record(q,'senior')['value']['state']['start']==senior['state']['start'];assert record(q,'hybrid')['value']['state']['start']==hybrid['state']['start']
  assert record(q,'ict')['value']['startLive']==initial['startLive'] and record(q,'ict')['value']['observedLanes']==initial['observedLanes'] and record(q,'ict')['value']['snapshots']==initial['snapshots'] and record(q,'ict')['value']['lastObservedBoundary']==initial['lastObservedBoundary']
  assert record(q,'ict')['active'] and record(q,'ict')['value']['portfolio'] is None
  q.evaluate("""()=>{document.getElementById('ictStop').click();document.getElementById('seniorStop').click();document.getElementById('hybridStop').click()}""")
  for k in ('ict','senior','hybrid'):assert not record(q,k)['active'],k
  q.close();q=new();expect(q.locator('#seniorBadge')).to_have_text('Kapalı');expect(q.locator('#hybridBadge')).to_have_text('Kapalı');expect(q.locator('#ictBadge')).to_have_text('Kapalı')
  q.evaluate("localStorage.setItem('fixture-owner','acctB')");q.close();q=new()
  for k in ('ict','senior','hybrid'):assert not q.evaluate("k=>localStorage.getItem('pc-paper-device-v2:acctB:runtime:'+k)",k)
  expect(q.locator('#seniorBadge')).to_have_text('Kapalı');expect(q.locator('#hybridBadge')).to_have_text('Kapalı');expect(q.locator('#ictBadge')).to_have_text('Kapalı')
  print('PASS account owner, ICT safe waiting + manual stop, Senior/Hybrid pagehide close/reopen same checkpoint, no account leakage',width,'empty' if empty else 'accepted order',flush=True)
  c.close()
 b.close()

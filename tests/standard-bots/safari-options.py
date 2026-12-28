"""Inspect every actual native option, including any formerly hidden Safari options.
Can also run in real WebKit via PUSULA_TEST_BROWSER=webkit.
"""
import os
from playwright.sync_api import sync_playwright,expect
url=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8789/')
ids=['starHours','sniperMode','bakomeFrame','fractalFrame','darulaFrame','apexFrame','alfaPa2Frame','ictTf','hybridAlphaFrame','seniorMode','scAvwap3xgFrames','czfMultiWatchMode']
frames=['all','15m','30m','1h','2h','4h','6h','1d','1w']
labels=['Tüm zamanlar','15 dakika','30 dakika','1 saat','2 saat','4 saat','6 saat','1 gün','1 hafta']
legacy={'starHours':'all8','sniperMode':'both','bakomeFrame':'60','fractalFrame':'6','darulaFrame':'multi','apexFrame':'30','alfaPa2Frame':'12','ictTf':'12h','hybridAlphaFrame':'12h','seniorMode':'validated','scAvwap3xgFrames':'single','czfMultiWatchMode':'all8'}
seed="""if(!sessionStorage.getItem('safari-test-seeded')){
 sessionStorage.setItem('safari-test-seeded','1');
 for(const [k,id,v] of [['star','starHours','all8'],['sniper','sniperMode','both'],['bakome','bakomeFrame','60'],['fractal','fractalFrame','6'],['darula','darulaFrame','multi'],['apex','apexFrame','30'],['alfa-v2','alfaPa2Frame','12'],['hybrid','hybridAlphaFrame','12']])sessionStorage.setItem('pc-paper-runtime-v1:'+k+':form',JSON.stringify({[id]:v}));
 localStorage.setItem('pusula_ict_research_settings_v1',JSON.stringify({ictTf:'12h'}));
 localStorage.setItem('pc-ict-senior-paper-ICT-SENIOR-20261225-V1-settings',JSON.stringify({mode:'validated',minScore:0}));
 localStorage.setItem('pusulachart_desktop_bot_row_prefs_v1',JSON.stringify({'AVWAP-3X':{strategy:{scAvwap3xgFrames:'single'}},'CZF MTF':{strategy:{czfMultiWatchMode:'all8'}}}));
}"""
def exact(page):
 for id in ids:
  e=page.locator('#'+id)
  expect(e).to_have_count(1)
  assert e.evaluate("e=>[...e.options].map(o=>[o.value,o.textContent.trim(),o.hidden])")==[[v,l,False] for v,l in zip(frames,labels)],id

with sync_playwright() as p:
 engine=os.getenv('PUSULA_TEST_BROWSER','chromium')
 browser=getattr(p,engine)
 b=browser.launch(**({'executable_path':os.getenv('CHROMIUM') or None,'args':['--no-sandbox']} if engine=='chromium' else {}))
 for old in (False,True):
  page=b.new_page(**p.devices['iPhone 13'],locale='tr-TR',service_workers='block')
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def offline_route(r):
   if r.request.url.startswith(url):return r.continue_()
   if '/api/v3/klines?' in r.request.url and 'binance.' in r.request.url:
    return r.fulfill(status=503,headers={'access-control-allow-origin':'*','content-type':'application/json'},body='{"error":"test offline"}')
   return r.abort()
  page.route('**/*',offline_route)
  if engine=='chromium':page.route_web_socket('**/*',lambda ws:None)
  if old:page.add_init_script(seed)
  page.goto(url);page.wait_for_function("!!window.PusulaBotTime && !!document.querySelector('#alfaPa2Frame') && !!document.querySelector('#seniorMode')")
  exact(page)
  page.locator('#pcMobRadarBtn').tap()
  page.locator('#apexSettings').tap()
  field=page.locator('#apexFrame')
  expect(field).to_be_visible()
  if old:
   for id,v in legacy.items():
    e=page.locator('#'+id)
    assert e.evaluate('e=>PusulaBotTime.get(e)')==v,(id,e.evaluate('e=>PusulaBotTime.get(e)'))
    expect(e).to_have_value('')
    assert e.evaluate('e=>e.nextElementSibling?.textContent.startsWith("Kayıtlı eski zaman: ")'),id
   page.locator('#apexRisk').fill('0.5')
   assert page.evaluate("JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:apex:form')).apexFrame")=='30'
  else:
   for id in ids:expect(page.locator('#'+id)).to_have_value('all')
  field.evaluate("e=>PusulaBotTime.set(e,'5m')")
  assert field.evaluate("e=>PusulaBotTime.get(e)")=='5m'
  assert field.evaluate("e=>PusulaBotTime.newChoice(e)")=='15m'
  expect(field).to_have_value('15m')
  field.select_option('1w')
  expect(field).to_have_value('1w')
  assert field.evaluate('e=>PusulaBotTime.get(e)')=='1w'
  assert page.evaluate("JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:apex:form')).apexFrame")=='1w'
  page.reload();page.wait_for_function("!!window.PusulaBotTime && !!document.querySelector('#alfaPa2Frame') && !!document.querySelector('#seniorMode')")
  exact(page)
  expect(field).to_have_value('1w')
  assert not errors,errors
  print(engine,'PASS iPhone 12 exact native pickers;', 'restored legacy values and changed only selected new field' if old else 'fresh defaults',flush=True)
  page.close()
 b.close()

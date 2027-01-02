"""Retired DÖN-CZF: no card or orb, no autostart; saved session and backtest remain."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in [1366,390]:
  page=browser.new_page(viewport={'width':w,'height':900},is_mobile=w<768,has_touch=w<768,locale='tr-TR',service_workers='block')
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith((URL,'blob:')) else r.abort());page.route_web_socket('**/*',lambda ws:None)
  page.add_init_script("""(()=>{sessionStorage.setItem('pc-paper-runtime-v1:don-czf',JSON.stringify({version:1,value:{state:{cash:123,positions:{},ledger:[{id:'old-trade'}]}}}));sessionStorage.setItem('pc-paper-runtime-v1:don-czf:active','1');localStorage.setItem('pc-don-czf-backtest-v1','saved-test');sessionStorage.setItem('other-bot-fixture','untouched')})()""")
  page.goto(URL+'?botCardV3=preview',wait_until='domcontentloaded')
  page.wait_for_function("document.querySelectorAll('#scBotRows .pc-premium-card').length===15",timeout=30000)
  page.wait_for_function("sessionStorage.getItem('pc-paper-runtime-v1:don-czf:active')===null",timeout=30000)
  expect(page.locator('#donBotCard')).to_have_count(0);expect(page.locator('#chartBotOrb-don')).to_have_count(0)
  assert page.evaluate("JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:don-czf')).value.state.ledger[0].id")== 'old-trade'
  assert page.evaluate("localStorage.getItem('pc-don-czf-backtest-v1')")=='saved-test'
  assert page.evaluate("sessionStorage.getItem('other-bot-fixture')")=='untouched'
  expect(page.locator('#revBotCard')).to_have_count(1)
  assert not errors,errors
  print(w,'DÖN-CZF retired; records preserved; REV intact PASS',flush=True)
  page.close()
 browser.close()

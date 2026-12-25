import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
KEYS=['sniper','star','bakome','darula','apex','hybrid','senior']
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':1366,'height':850},service_workers='block')
 page.add_init_script("Date.now=()=>Date.UTC(2026,5,1,12,0,10)")
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
 page.route_web_socket('**/*',lambda ws:None)
 page.goto(URL,wait_until='domcontentloaded')
 page.wait_for_function('!!window.PusulaPaperRuntime&&!!document.getElementById("seniorStart")')
 def reveal(key):
  radar=page.locator('#workspaceRail [data-dock=scan]')
  card=page.locator('#'+key+'BotCard')
  if not card.is_visible():radar.click()
  body=page.locator('#'+key+'Body')
  if not body.is_visible():page.locator('#'+key+'Settings').click()
 for k in KEYS:
  reveal(k)
  page.locator('#'+k+'Cash').fill('1500')
  page.locator('#'+k+'Cash').dispatch_event('change')
  start=page.locator('#'+k+('Start' if k=='senior' else 'Forward'))
  start.click()
  expect(page.locator('#'+k+'Stop')).to_be_enabled()
 before=page.evaluate("keys=>Object.fromEntries(keys.map(k=>[k,JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:'+k))]))",KEYS)
 assert all(before[k] and before[k]['value'] for k in KEYS)
 page.reload(wait_until='domcontentloaded')
 page.wait_for_function('!!window.PusulaPaperRuntime&&!!document.getElementById("seniorStart")')
 for k in KEYS:
  reveal(k)
  expect(page.locator('#'+k+'Stop')).to_be_enabled(timeout=10000)
  assert page.locator('#'+k+'Cash').input_value()=='1500'
  page.locator('#'+k+'Stop').click()
  expect(page.locator('#'+k+'Stop')).to_be_disabled()
 assert page.evaluate("keys=>keys.every(k=>sessionStorage.getItem('pc-paper-runtime-v1:'+k+':active')===null)",KEYS)
 page.reload(wait_until='domcontentloaded')
 page.wait_for_function('!!window.PusulaPaperRuntime&&!!document.getElementById("seniorStart")')
 for k in KEYS:
  reveal(k)
  expect(page.locator('#'+k+'Stop')).to_be_disabled()
  assert page.locator('#'+k+'Cash').input_value()=='1500'
 page.close();browser.close()
print('PASS explicit paper session reload, settings and explicit stops')

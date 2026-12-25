"""Actual local account + iPhone profile cold page restore, no external market traffic."""
import os,runpy,secrets,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[2]
account=runpy.run_path(str(root/'tests/accounts/browser.py'))
URL=account['URL']
keys=['star','sniper','bakome','darula','apex','fractal','alfa-v2']
with sync_playwright() as p:
 engine=os.getenv('PUSULA_TEST_BROWSER','chromium')
 options={'executable_path':os.getenv('CHROMIUM') or None,'args':['--no-sandbox','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']} if engine=='chromium' else {}
 b=getattr(p,engine).launch(**options)
 def setup(page):
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
  if engine=='chromium':page.route_web_socket('**/*',lambda ws:None)
  page.set_default_timeout(20000)
 desktop=b.new_page(viewport={'width':1366,'height':850},locale='tr-TR',service_workers='block')
 setup(desktop);desktop.on('dialog',lambda dialog:dialog.accept());desktop.goto(URL);account['open_profile'](desktop)
 handle,password='restorepaper_'+secrets.token_hex(4),secrets.token_urlsafe(24)
 account['authenticate'](desktop,handle,password,register=True)
 with desktop.expect_navigation(wait_until='domcontentloaded'):desktop.click('[data-cloud-sync=seed]')
 desktop.wait_for_function('accountWorkspace.signedWorkspace()')
 ctx=b.new_context(**p.devices['iPhone 13'],locale='tr-TR',service_workers='block')
 clock=int(time.time()*1000)//300000*300000+61000
 ctx.add_init_script(f'Date.now=()=>{clock}')
 def new_page():
  page=ctx.new_page();setup(page);return page
 phone=new_page();phone.goto(URL+'?hesap=giris')
 phone.fill('[data-account-form=login] [name=handle]',handle);phone.fill('#accountLoginPassword',password)
 with phone.expect_navigation(wait_until='domcontentloaded'):phone.tap('[data-account-form=login] button[type=submit]')
 def ready(page):
  page.wait_for_function("typeof accountWorkspace!=='undefined'&&typeof __pcPaperContext==='function'&&accountWorkspace.signedWorkspace()&&__pcPaperContext().owner&&!!document.getElementById('fractalForward')&&!!document.getElementById('alfaPa2Start')",timeout=40000)
 def radar(page):
  page.keyboard.press('Escape')
  page.locator('#pcMobRadarBtn').tap()
 def reveal(page,key):
  if key=='alfa-v2':
   if not page.locator('#alfaPa2Frame').is_visible():page.locator('#scAlfaBotBtn').tap()
   return '#scAlfaStartBtn','#scAlfaStopBtn','#alfaPa2Badge'
  if not page.locator('#'+key+'Body').is_visible():page.locator('#'+key+'Settings').tap()
  return '#'+key+'Forward','#'+key+'Stop','#'+key+'Badge'
 def records(page):
  return page.evaluate("""keys=>{const owner=__pcPaperContext().owner;return Object.fromEntries(keys.map(k=>[k,JSON.parse(localStorage.getItem('pc-paper-device-v2:'+owner+':runtime:'+k))]))}""",keys)
 ready(phone);radar(phone)
 for k in keys:
  start,stop,badge=reveal(phone,k)
  phone.locator(start).click()
  expect(phone.locator(stop)).to_be_enabled(timeout=10000)
  expect(phone.locator(badge)).to_have_text('Açık')
 original=records(phone);assert all(x and x['active'] and x['owner']==phone.evaluate('__pcPaperContext().owner') for x in original.values())
 # A new page in the same browser profile has no previous tab sessionStorage.
 phone.close()
 reopened=new_page();reopened.goto(URL);ready(reopened);radar(reopened)
 assert reopened.evaluate("keys=>keys.every(k=>sessionStorage.getItem('pc-paper-runtime-v1:'+k)===null)",keys)
 for k in keys:
  _,stop,badge=reveal(reopened,k);expect(reopened.locator(stop)).to_be_enabled(timeout=10000);expect(reopened.locator(badge)).to_have_text('Açık')
 restored=records(reopened)
 for k in keys:
  assert restored[k]['active'] and restored[k]['owner']==original[k]['owner']
  if k=='alfa-v2':assert restored[k]['value']['id']==original[k]['value']['id']
  else:
   assert restored[k]['value']['settings']==original[k]['value']['settings'],k
   assert restored[k]['value']['state']['start']==original[k]['value']['state']['start'],k
 for k in keys:
  _,stop,_=reveal(reopened,k);reopened.locator(stop).click();expect(reopened.locator(stop)).to_be_disabled()
 assert all(not x['active'] for x in records(reopened).values())
 reopened.close();again=new_page();again.goto(URL);ready(again);radar(again)
 for k in keys:
  _,stop,badge=reveal(again,k);expect(again.locator(stop)).to_be_disabled();expect(again.locator(badge)).to_have_text('Kapalı')
 assert all(not x['active'] for x in records(again).values())
 print(engine,'PASS real local account iPhone cold page reopen: 7 same-owner checkpoints and explicit stop stays off',flush=True)
 ctx.close();desktop.context.close();b.close()

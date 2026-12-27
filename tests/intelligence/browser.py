import os
from playwright.sync_api import sync_playwright
URL=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8876/')
with sync_playwright() as p:
 for browser_name in ('chromium',):
  browser=getattr(p,browser_name).launch(headless=True,executable_path=os.environ.get('CHROMIUM') or None)
  for width in (1366,390,320):
   page=browser.new_page(viewport={'width':width,'height':820},locale='tr-TR')
   page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
   page.route_web_socket('**/*',lambda ws:None)
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(URL,wait_until='load')
   ai=page.locator('#pcTradingAgentsBtn');world=page.locator('#pcWorldMonitorBtn')
   ai.wait_for(state='visible');world.wait_for(state='visible')
   assert ai.evaluate('e=>e.parentElement.id')==('workspaceRail' if width>767 else 'pcMobTopRight')
   assert world.evaluate('e=>e.parentElement.id')==('workspaceRail' if width>767 else 'pcMobTopRight')
   page.evaluate("()=>{window.__chartNode=document.querySelector('#cv');window.__localSentinel='unchanged'}")
   ai.click();d=page.locator('#pcIntel-agents')
   assert d.evaluate('e=>e.open')
   d.get_by_text('Parite kataloğu',exact=True).wait_for()
   assert d.locator('tbody tr').count()<=25
   page.wait_for_function("()=>{const e=document.querySelector('#pcIntel-agents');const b=e.getBoundingClientRect();return Math.abs(b.width-innerWidth)<3 && Math.abs(b.height-innerHeight)<3}")
   shape=d.evaluate('e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,ww:innerWidth,wh:innerHeight})')
   assert abs(shape['w']-shape['ww'])<3 and abs(shape['h']-shape['wh'])<3,shape
   d.get_by_role('searchbox',name='Parite ara').fill('BTCUSDT')
   assert d.locator('tbody tr').count()>0
   d.get_by_role('button',name='BTCUSDT',exact=True).first.click()
   assert d.get_by_text('Ajan bekleniyor',exact=True).count()==1
   d.get_by_role('button',name='Dünya İstihbaratını Aç').click()
   w=page.locator('#pcIntel-world');assert w.evaluate('e=>e.open') and not d.evaluate('e=>e.open')
   w.locator('svg path').first.wait_for();assert w.locator('svg path').count()>150
   w.get_by_role('combobox',name='Harita göstergesi').select_option('inflation')
   w.get_by_role('button',name='← Grafiğe Dön').click()
   assert not w.evaluate('e=>e.open') and page.evaluate("window.__chartNode===document.querySelector('#cv')&&window.__localSentinel==='unchanged'")
   world.click();assert w.evaluate('e=>e.open');page.keyboard.press('Escape');assert not w.evaluate('e=>e.open')
   print('PASS full-screen research desks, source-backed map, pair filter, chart state return',width,flush=True)
   page.close()
  browser.close()

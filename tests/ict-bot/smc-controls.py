import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in (1366,390):
  page=b.new_page(viewport={'width':width,'height':850},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
  page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL)
  page.locator('#pcMobRadarBtn' if width<768 else '#workspaceRail [data-dock=scan]').click()
  for pref in ('ict','ictRegime'):
   btn=page.locator('#sc'+pref[0].upper()+pref[1:]+'BotBtn')
   panel=page.locator('#sc'+pref[0].upper()+pref[1:]+'BotPanel')
   if not panel.is_visible():btn.click()
   for name in ('Clusters','Structure','Sessions','Quality'):
    control=page.locator('#'+pref+'Smc'+name)
    expect(control).to_be_visible();expect(control).not_to_be_checked()
   for name in ('Fractal','Dual','Cisd','Smt','Range'):
    control=page.locator('#'+pref+'Htf'+name)
    expect(control).to_be_visible();expect(control).not_to_be_checked()
   page.locator('#'+pref+'HtfCisd').check()
   page.locator('#'+pref+'SmcSessions').check()
   if pref=='ictRegime':page.locator('#ictRegimeRegimeHorizon').select_option('6')
   else:page.locator('#ictTf').select_option('6h')
   btn.click()
  page.reload();page.wait_for_function('!!document.querySelector("#ictSmcSessions")')
  if not page.locator('#scIctBotBtn').is_visible():page.locator('#pcMobRadarBtn' if width<768 else '#workspaceRail [data-dock=scan]').click()
  for pref in ('ict','ictRegime'):
   btn=page.locator('#sc'+pref[0].upper()+pref[1:]+'BotBtn')
   panel=page.locator('#sc'+pref[0].upper()+pref[1:]+'BotPanel')
   if not panel.is_visible():btn.click()
   expect(page.locator('#'+pref+'SmcSessions')).to_be_checked()
   expect(page.locator('#'+pref+'SmcQuality')).not_to_be_checked()
   expect(page.locator('#'+pref+'HtfCisd')).to_be_checked()
   expect(page.locator('#'+pref+'HtfSmt')).not_to_be_checked()
   if pref=='ictRegime':expect(page.locator('#ictRegimeRegimeHorizon')).to_have_value('6')
   else:expect(page.locator('#ictTf')).to_have_value('6h')
   btn.click()
  print('PASS independent ICT SMC settings, defaults, 6h and persistence',width,flush=True)
  page.close()
 b.close()

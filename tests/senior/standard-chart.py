import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in (1366,390):
  page=b.new_page(viewport={'width':w,'height':850},is_mobile=w<768,has_touch=w<768,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort());page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL,wait_until='domcontentloaded')
  radar=page.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]')
  radar.click()
  for key in ['hybrid','sniper','star','bakome','darula','apex','senior','fractal']:
   settings=page.locator('#'+key+'Settings')
   settings.click()
   body=page.locator('#'+key+'Body')
   expect(body).to_be_visible()
   show=body.locator('.bot-chart-show')
   expect(show).to_be_visible()
   expect(body.locator('#'+key+('Start' if key=='senior' else 'Forward'))).to_be_enabled()
   expect(body.locator('#'+key+'Stop')).to_be_disabled()
   expect(body.locator('input:not([type=hidden])').first).to_be_visible()
   show.click()
   expect(page.locator('#chartBotOrb-'+key)).not_to_have_attribute('hidden','')
   settings.click()
  # Read-only UI adapters: pending limits are distinct from candidates and chart structures.
  for k in ['hybrid','sniper','star','bakome','darula','apex','senior','fractal']:
   expect(page.locator('#'+k+'BotCard [data-setup-summary]')).to_contain_text('Bekleyen')
  page.evaluate('''()=>{let t=Date.now(),p={id:'pending-fixture',symbol:'BTCUSDT',side:1,tf:'4h',limit:100,stop:95,target:110,signalAt:t-1000,expiry:t+3600000};document.getElementById('seniorStop').disabled=false;window.__pcResearchBotResult('senior',{ledger:[],openPositions:[],pendingOrders:[p]},false);window.__pcResearchWatch('senior',{plans:[{...p,id:'candidate-fixture',symbol:'ETHUSDT',observedAt:t-500,decisionAt:t+300000}],observations:[{...p,id:'structure-fixture',observed:true}]});}''')
  expect(page.locator('#seniorBotCard [data-setup-summary]')).to_have_text('Bekleyen 1 · Aday 1 · İzlenen 1')
  page.evaluate("document.getElementById('seniorStop').disabled=true")
  # Close the Radar before exercising chart controls.
  radar.click()
  orb=page.locator('#chartBotOrb-senior')
  orb.locator('.ict-ball').click()
  orb.locator('.ict-drawer button').first.click()
  card=page.locator('#chartBotCard-senior')
  expect(card).to_be_visible()
  expect(card.locator('input[type=number]').first).to_be_visible()
  card.locator('input[type=number]').first.fill('1700')
  card.locator('input[type=number]').first.dispatch_event('change')
  assert page.locator('#seniorCash').input_value()=='1700'
  card.locator('header button').click()
  expect(orb.locator('.ict-ball')).to_have_attribute('aria-expanded','false')
  orb.locator('.ict-ball').click()
  orb.locator('.ict-drawer button').last.click()
  expect(orb).to_be_hidden()
  expect(page.locator('#seniorBadge')).to_have_text('Kapalı')
  print('PASS all research chart tools and genuine linked settings',w,flush=True)
  page.close()
 b.close()


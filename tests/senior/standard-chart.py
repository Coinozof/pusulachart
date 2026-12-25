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
  orb.locator('.ict-drawer button').last.click()
  expect(orb).to_be_hidden()
  expect(page.locator('#seniorBadge')).to_have_text('Kapalı')
  print('PASS all research chart tools and genuine linked settings',w,flush=True)
  page.close()
 b.close()


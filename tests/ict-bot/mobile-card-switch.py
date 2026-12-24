"""Mobile: old group closes before the next visible group opens."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in (390,320):
  page=b.new_page(viewport={'width':width,'height':850},is_mobile=True,has_touch=True,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
  page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL);page.wait_for_function('!!document.querySelector("#ictOrb")')
  page.evaluate("document.querySelector('#ictShowChart').click()")
  orb=page.locator('#ictOrb');card=page.locator('#ictSettingsCard')
  def tap(sel):
   loc=page.locator(sel);expect(loc).to_be_visible();box=loc.bounding_box();page.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2);page.wait_for_timeout(400)
  def open_bot():
   if orb.locator('.ict-ball').get_attribute('aria-expanded')!='true':tap('#ictOrb .ict-ball')
   tap('#ictChartSettings');expect(card).to_be_visible()
  open_bot();card.locator('#ictMode').select_option('auto');card.locator('#ictBalance').fill('1100');expect(card).to_be_visible()
  tap('#pcMobNewsHubBtn');expect(card).not_to_be_visible();expect(orb.locator('.ict-ball')).to_have_attribute('aria-expanded','false');expect(page.locator('#pcMobNewsStack')).to_have_class('open')
  tap('#pcMobToolsMidBtn');expect(page.locator('#pcMobNewsStack')).not_to_have_class('open');expect(page.locator('#pcMobToolsStack')).to_have_class('open')
  tap('#pcMobToolsMidBtn');expect(page.locator('#pcMobToolsStack')).not_to_have_class('open')
  tap('#pcMobRadarBtn');expect(page.locator('#dock')).to_have_class(__import__('re').compile('scan-open'));tap('#pcMobSettingsBtn');expect(page.locator('#dock')).to_have_class(__import__('re').compile('collapsed'));expect(page.locator('#pcMobSheet')).to_have_class(__import__('re').compile('open'))
  # Outside the sheet, the visible Haber button is under the sheet backdrop.
  tap('#pcMobNewsHubBtn');expect(page.locator('#pcMobSheet')).not_to_be_visible();expect(page.locator('#pcMobNewsStack')).to_have_class('open')
  tap('#pcMobNewsHubBtn');expect(page.locator('#pcMobNewsStack')).not_to_have_class('open')
  open_bot();rect=card.bounding_box();chart=page.locator('#cw').bounding_box();x=int(chart['x']+chart['width']*.55);y=int(min(chart['y']+chart['height']-35,rect['y']+rect['height']+40));page.touchscreen.tap(x,y);expect(card).not_to_be_visible();expect(orb.locator('.ict-ball')).to_have_attribute('aria-expanded','false')
  # Expanded research controls remain scrollable and leave a genuine chart dismissal area.
  open_bot();summary=page.locator('#ictAdvanced summary');summary.scroll_into_view_if_needed();summary.tap();expect(page.locator('#ictAdvanced')).to_have_attribute('open','');control=page.locator('#ictMqPo3');expect(control).to_be_visible();control.scroll_into_view_if_needed();expect(control).to_be_in_viewport()
  rect=card.bounding_box();chart=page.locator('#cw').bounding_box()
  assert rect['y']+rect['height']<=chart['y']+chart['height']-45,(rect,chart)
  x=int(chart['x']+chart['width']*.55);y=int(min(chart['y']+chart['height']-35,rect['y']+rect['height']+40));page.touchscreen.tap(x,y);expect(card).not_to_be_visible()
  print('PASS mobile single card + bot drawer, actual touch group switching',width,flush=True)
  page.close()
 b.close()

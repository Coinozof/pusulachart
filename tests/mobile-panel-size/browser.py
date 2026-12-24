"""Actual mobile Radar/Settings controls, drag + saved heights, unchanged drawings/trade."""
import os
from playwright.sync_api import sync_playwright, expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8894/')

def run(browser,width):
 page=browser.new_page(viewport={'width':width,'height':820},is_mobile=True,has_touch=True,device_scale_factor=3,locale='tr-TR',service_workers='block',user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 Safari/605.1.15')
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
 page.route_web_socket('**/*',lambda ws:None)
 page.add_init_script("""if(!localStorage.getItem('pusula.mobile.panel.heights'))localStorage.setItem('pusula.mobile.panel.heights',JSON.stringify({scan:20,settings:96}));""")
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(URL)
 try:page.wait_for_function('!!window.__pcMobBridge && !!document.querySelector("#pcMobSheet > .panel-height-grip")',timeout=10000)
 except Exception as exc:raise AssertionError(f'Mobile startup errors: {errors}') from exc
 radar=page.locator('#dock')
 settings=page.locator('#pcMobSheet')
 def height(panel):return panel.evaluate('(e)=>e.getBoundingClientRect().height/innerHeight')
 def half(panel,key):
  expect(panel).to_have_attribute('data-mobile-height',key)
  page.wait_for_function("(sel)=>{const p=document.querySelector(sel);return Math.abs(p.getBoundingClientRect().height/innerHeight-.5)<.035}",arg='#'+panel.get_attribute('id'))
  expect(panel.locator(':scope > .panel-height-grip')).to_be_visible()
 def restored(panel,value):
  key=panel.get_attribute('id')
  try:page.wait_for_function("([id,v])=>{const p=document.getElementById(id);return Math.abs(p.getBoundingClientRect().height/innerHeight-v)<.04 && !p.classList.contains('collapsed') && (id!=='pcMobSheet'||p.classList.contains('open'))}",arg=[key,value])
  except Exception as exc:raise AssertionError(f'{key} restored: expected={value},actual={height(panel)},class={panel.get_attribute("class")},style={panel.get_attribute("style")},errors={errors},prefs='+str(page.evaluate("JSON.parse(localStorage.getItem('pusula_terminal_v5'))?.mobilePanelSizes"))) from exc
 def close_settings():
  page.evaluate("""()=>{window.closeTrace=[];for(const type of ['pointerdown','pointerup','touchstart','touchend','click'])document.addEventListener(type,e=>{if(window.closeTrace)window.closeTrace.push([e.type,e.target.id,e.target.className?.baseVal||e.target.className,e.defaultPrevented])},{capture:true,once:true})}""")
  page.locator('#pcMobSheetClose').tap()
  try:expect(settings).not_to_have_class(__import__('re').compile('(^| )open( |$)'))
  except Exception as exc:raise AssertionError(f'Close events: {page.evaluate("window.closeTrace")}; JS errors: {errors}; close button: {page.locator("#pcMobSheetClose").bounding_box()}') from exc
 def drag(panel,dy):
  grip=panel.locator(':scope > .panel-height-grip')
  box=grip.bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
  cdp=page.context.new_cdp_session(page)
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
  for i in range(1,13):cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':max(2,min(818,y+dy*i/12))}]})
  cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  cdp.detach()
  page.wait_for_timeout(200)
 page.locator('#pcMobRadarBtn').tap()
 try:half(radar,'scan')
 except Exception as exc:raise AssertionError(f'Radar startup: {errors}; state='+str(page.evaluate("({width:innerWidth,media:matchMedia(\"(max-width: 767px)\").matches,button:document.querySelector(\"#pcMobRadarBtn\").className,dock:document.querySelector(\"#dock\").className,tab:document.querySelector(\"#dock\").dataset.dockKind})"))) from exc
 drag(radar,-290);assert height(radar)>.80,height(radar)
 radar.locator(':scope > .panel-height-grip').press('End')
 page.wait_for_function("document.querySelector('#dock').getBoundingClientRect().height / innerHeight > .84")
 old=height(radar)
 page.locator('#pcMobRadarBtn').tap();expect(radar).to_have_class(__import__('re').compile('collapsed'))
 page.locator('#pcMobRadarBtn').tap();restored(radar,old)
 # Drag down and save a distinct, non-default Radar height.
 drag(radar,195);rh=height(radar);assert .48<rh<.80,rh
 page.locator('#pcMobRadarBtn').tap()
 page.locator('#pcMobSettingsBtn').tap();half(settings,'quick-settings')
 drag(settings,-165);sh=height(settings);assert .65<sh<.86,sh
 close_settings()
 page.locator('#pcMobSettingsBtn').tap();restored(settings,sh)
 close_settings()
 # Both saved values reside in the synchronized terminal profile, not stale panel cache.
 prefs=page.evaluate("JSON.parse(localStorage.getItem('pusula_terminal_v5')).mobilePanelSizes")
 assert abs(prefs['scan']/100-rh)<.03 and abs(prefs['quick-settings']/100-sh)<.03,prefs
 page.reload();page.locator('#pcMobRadarBtn').tap()
 expect(radar).to_have_attribute('data-mobile-height','scan')
 restored(radar,rh)
 page.locator('#pcMobRadarBtn').tap()
 page.locator('#pcMobSettingsBtn').tap();expect(settings).to_have_attribute('data-mobile-height','quick-settings')
 restored(settings,sh)
 close_settings()
 page.locator('#pcMobDrawOpen').tap()
 expect(settings).to_have_class(__import__('re').compile('draw-mode'))
 assert settings.get_attribute('data-mobile-height') is None and .25<height(settings)<.40
 expect(settings.locator(':scope > .panel-height-grip')).not_to_be_visible()
 page.wait_for_timeout(350)
 page.locator('#pcMobSheetClose').tap()
 page.wait_for_timeout(350)
 page.locator('#pcMobTradeFab').tap()
 trade=page.locator('#pcMobTradeDrawer');expect(trade).to_have_class(__import__('re').compile('open'))
 assert trade.get_attribute('data-mobile-height') is None and .23<height(trade)<.38
 print(f'PASS {width}px Radar/Settings half, touch drag/full, independent profile heights/reload; drawing and trade unchanged',flush=True)
 page.close()
if __name__=='__main__':
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
  for w in (320,390,430):run(b,w)
  b.close()

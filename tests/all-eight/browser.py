"""Eight-timeframe controls, selected favorite scope, native chart settings and paper persistence."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in (1366,390):
  page=b.new_page(viewport={'width':width,'height':850},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort());page.route_web_socket('**/*',lambda ws:None)
  page.add_init_script("Date.now=()=>Date.UTC(2026,5,1,12,0,10)")
  page.goto(URL);page.wait_for_function("!!document.getElementById('fractalSettings')&&!!window.PusulaPaperRuntime")
  page.evaluate("""()=>{const old=window.__pcIctHost;window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},favLists:[{id:'all8test',name:'8 zaman test listesi',pairs:[{sym:'BTCUSDT.P'},'ETHUSDT.P']}],request:async()=>{throw Error('No market request before selected next close');}});}""")
  page.locator('#pcMobRadarBtn' if width<768 else '#workspaceRail [data-dock=scan]').click()
  for key,field in [('sniper','Mode'),('star','Hours'),('bakome','Frame'),('darula','Frame'),('apex','Frame'),('fractal','Frame'),('hybrid','AlphaFrame'),('senior','Mode')]:
   page.locator('#'+key+'Settings').click()
   mode=page.locator('#'+key+field);expect(mode.locator('option[value="all8"]')).to_have_count(1)
   page.locator('#'+key+'List').select_option('fl:all8test');mode.select_option('all8')
   page.locator('#'+key+('Start' if key=='senior' else 'Forward')).click();expect(page.locator('#'+key+'Stop')).to_be_enabled()
   saved=page.evaluate("k=>JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:'+k))?.value",key)
   assert saved is not None,key
   if key!='senior':
    cfg=saved['settings'];assert (cfg.get('hours') or cfg.get('frame') or cfg.get('mode') or cfg.get('alphaFrame'))=='all8',key
    assert (cfg.get('symbols') or cfg.get('tradeSymbols'))==['BTCUSDT','ETHUSDT'],key
   page.locator('#'+key+'Stop').click();expect(page.locator('#'+key+'Stop')).to_be_disabled()
   page.locator('#'+key+'Settings').click()
  expect(page.locator('#scAvwap3xgFrames option[value="all8"]')).to_have_count(1)
  expect(page.locator('#czfMultiWatchMode option[value="all8"]')).to_have_count(1)
  expect(page.locator('#alfaPa2Frame option[value="all8"]')).to_have_count(1)
  expect(page.locator('#ictMode option[value="all8"]')).to_have_count(1)
  page.close()
 b.close()
print('PASS exact 8-frame settings and real paper start/stop persistence on desktop/mobile')

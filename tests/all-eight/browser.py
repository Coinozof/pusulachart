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
  page.add_init_script("""for(const [k,id] of Object.entries({sniper:'sniperMode',star:'starHours',bakome:'bakomeFrame',darula:'darulaFrame',apex:'apexFrame',fractal:'fractalFrame'})){const key='pc-paper-runtime-v1:'+k+':form';if(!sessionStorage.getItem(key))sessionStorage.setItem(key,JSON.stringify({[id]:'all8'}));}""")
  page.goto(URL);page.wait_for_function("!!document.getElementById('fractalSettings')&&!!window.PusulaPaperRuntime")
  page.evaluate("""()=>{const old=window.__pcIctHost;window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},favLists:[{id:'all8test',name:'8 zaman test listesi',pairs:[{sym:'BTCUSDT.P'},'ETHUSDT.P']}],request:async()=>{throw Error('No market request before selected next close');}});}""")
  page.locator('#pcMobRadarBtn' if width<768 else '#workspaceRail [data-dock=scan]').click()
  for key,field in [('sniper','Mode'),('star','Hours'),('bakome','Frame'),('darula','Frame'),('apex','Frame'),('fractal','Frame'),('hybrid','AlphaFrame'),('senior','Mode')]:
   page.locator('#'+key+'Settings').click()
   mode=page.locator('#'+key+field)
   visible=mode.evaluate("e=>[...e.options].map(o=>o.value)")
   assert visible==['all','5m','15m','30m','1h','2h','4h','6h','1d','1w'],(key,visible)
   expected='all' if key in ('hybrid','senior') else 'all8'
   # Standalone restored eight-frame accounts still use the original 15m execution clock.
   expect(mode.locator('option[value="'+expected+'"]')).to_have_count(0 if expected=='all8' else 1)
   if expected=='all8':
    expect(mode).to_have_value('')
    assert mode.evaluate('e=>PusulaBotTime.get(e)')=='all8'
    expect(mode.locator('+ small.pc-legacy-bot-time')).to_contain_text('8 zaman')
   page.locator('#'+key+'List').select_option('fl:all8test')
   page.locator('#'+key+('Start' if key=='senior' else 'Forward')).click();expect(page.locator('#'+key+'Stop')).to_be_enabled()
   saved=page.evaluate("k=>JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:'+k))?.value",key)
   assert saved is not None,key
   if key!='senior':
    cfg=saved['settings'];assert (cfg.get('hours') or cfg.get('frame') or cfg.get('mode') or cfg.get('alphaFrame'))==expected,key
    assert (cfg.get('symbols') or cfg.get('tradeSymbols'))==['BTCUSDT','ETHUSDT'],key
   page.locator('#'+key+'Stop').click();expect(page.locator('#'+key+'Stop')).to_be_disabled()
   if expected=='all8':
    stored=page.evaluate("k=>JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:'+k)).value",key)
    assert stored['settings']==cfg and mode.evaluate("e=>PusulaBotTime.get(e)")=='all8'
    page.locator('#'+key+'New').click()
    expect(mode).to_have_value('all')
    mode.select_option('1w')
    assert mode.evaluate("e=>PusulaBotTime.get(e)")=='1w'
    assert page.evaluate("k=>JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:'+k+':form'))",key)[key+field]=='1w'
    assert page.evaluate("k=>Object.keys(localStorage).some(x=>x.startsWith('pc-'+k+'-archive-'))",key)
   page.locator('#'+key+'Settings').click()
  expect(page.locator('#scAvwap3xgFrames option[value="all8"]')).to_have_count(0)
  expect(page.locator('#czfMultiWatchMode option[value="all8"]')).to_have_count(0)
  expect(page.locator('#alfaPa2Frame option[value="all8"]')).to_have_count(0)
  for sel in ['#scAvwap3xgFrames','#czfMultiWatchMode','#alfaPa2Frame','#ictTf']:
   assert page.locator(sel).evaluate("e=>[...e.options].map(o=>o.value)")==['all','5m','15m','30m','1h','2h','4h','6h','1d','1w'],sel
  page.close()
 b.close()
print('PASS exact standard frame selectors, legacy 8-frame sessions and real paper start/stop persistence on desktop/mobile')

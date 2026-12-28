"""Real ICT native start/stop and frozen card config in development preview."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8796/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in (1366,390,320):
  pg=b.new_page(viewport={'width':w,'height':880},has_touch=w<768,is_mobile=w<768,locale='tr-TR',service_workers='block')
  pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort());pg.route_web_socket('**/*',lambda ws:None)
  pg.route('https://fapi.binance.com/fapi/v1/exchangeInfo',lambda r:r.fulfill(json={'symbols':[{'symbol':'BTCUSDT','baseAsset':'BTC','quoteAsset':'USDT','status':'TRADING','contractType':'PERPETUAL','pricePrecision':2}]},headers={'Access-Control-Allow-Origin':'*'}))
  pg.add_init_script('Date.now=()=>Date.UTC(2026,5,1,12,1,1)')
  pg.goto(URL+'?botCardV3=preview')
  pg.wait_for_function("!!document.querySelector('[data-unified-bot=ict]')")
  pg.evaluate("""()=>{const old=window.__pcIctHost;window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},syms:[{s:'BTCUSDT.P',ex:'bnf'}],favLists:[{id:'runtime-list',name:'Zaman testi',pairs:['BTCUSDT.P']}],request:async()=>{throw Error('No call before next close');}});}""")
  pg.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]').click();pg.locator('#scIctBotBtn').click()
  card=pg.locator('[data-unified-bot=ict]');expect(card).to_be_visible()
  pg.wait_for_function("()=>[...document.querySelector('[data-unified-bot=ict] [data-field=scope]').options].some(o=>o.value==='__pair_search')")
  card.locator('[data-field=scope]').select_option('__pair_search');card.locator('[data-bot-pair-search]').fill('BTCUSDT');card.locator('.pc-bot-pair-results [data-symbol-option]').filter(has_text='BTCUSDT.P').first.click();expect(card.locator('[data-field=scope]')).to_have_value('pair:BTCUSDT');card.locator('[data-field=frame]').select_option('12h')
  card.locator('[data-field=leverage]').select_option('2');card.locator('[data-field=allocation]').select_option('fixed')
  card.locator('[data-field=amount]').fill('50');card.locator('[data-field=amount]').press('Tab')
  card.locator('[data-field=stopPct]').select_option('2');card.locator('[data-field=target]').select_option('r:2')
  expect(card.locator('[data-field=size]')).to_have_text('100 $');expect(card.locator('[data-field=tp2Stop]')).to_be_disabled()
  expect(card.get_by_role('button',name='BOTU BAŞLAT')).to_be_disabled()
  card.get_by_role('button',name='KAYDET',exact=True).click()
  card.get_by_role('button',name='BOTU BAŞLAT').click();expect(card.get_by_role('button',name='BOTU DURDUR')).to_be_enabled()
  record=pg.evaluate("window.PusulaPaperRuntime.create('ict').load()")
  assert record['liveConfig']['tf']=='card:12h' and record['livePairs']==['BTCUSDT'] and record['liveConfig']['cardPolicy']['amount']==50 and record['liveConfig']['cardPolicy']['target']=='r:2',record
  card.get_by_role('button',name='BOTU DURDUR').click();expect(card.get_by_role('button',name='BOTU DURDUR')).to_be_disabled()
  expect(card.locator('[data-field=scope]')).to_be_enabled()
  expect(card.get_by_role('button',name='BOTU BAŞLAT')).to_be_disabled()
  card.get_by_role('button',name='BOTU BAŞLAT').click(force=True)
  expect(card.locator('.pc-unified-status')).to_contain_text('ÖNCE AYARLARI DÜZENLEYEREK KAYDETE BASINIZ')
  expect(card.locator('[data-field=amount]')).to_be_enabled()
  expect(card.locator('[data-field=cash]')).to_be_enabled()
  expect(card.locator('[data-field=available]')).to_be_enabled()
  assert pg.evaluate("window.PusulaPaperRuntime.create('ict').load().liveConfig")==record['liveConfig']
  card.locator('[data-field=amount]').fill('60');card.locator('[data-field=amount]').press('Tab')
  expect(card.get_by_role('button',name='BOTU BAŞLAT')).to_be_disabled();card.get_by_role('button',name='KAYDET',exact=True).click()
  assert pg.evaluate("window.PusulaPaperRuntime.create('ict').load().liveConfig")==record['liveConfig']
  card.get_by_role('button',name='BOTU BAŞLAT').click();expect(card.get_by_role('button',name='BOTU DURDUR')).to_be_enabled()
  updated=pg.evaluate("window.PusulaPaperRuntime.create('ict').load()")
  assert updated['liveConfig']['cardPolicy']['amount']==60,updated
  card.get_by_role('button',name='BOTU DURDUR').click();expect(card.get_by_role('button',name='BOTU DURDUR')).to_be_disabled()
  assert card.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
  print('ICT native card',w,'PASS',flush=True);pg.close()
 b.close()

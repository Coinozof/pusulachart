"""New independent REV-CZF motor and card; no remote traffic or real orders."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in [1366,390]:
  page=browser.new_page(viewport={'width':w,'height':900},is_mobile=w<768,has_touch=w<768,locale='tr-TR',service_workers='block',accept_downloads=True); errors=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith((URL,'blob:')) else r.abort());page.route_web_socket('**/*',lambda ws:None)
  page.add_init_script('Date.now=()=>Date.UTC(2026,5,1,12,1,1)')
  page.goto(URL+'?botCardV3=preview',wait_until='domcontentloaded')
  page.wait_for_function("document.querySelectorAll('#scBotRows .pc-premium-card').length===13",timeout=30000)
  page.evaluate("""()=>{const old=window.__pcIctHost;window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},syms:[{s:'BTCUSDT.P',ex:'bnf'}],favLists:[],request:async(route,q)=>{if(route==='/fundingRate'){await new Promise(r=>setTimeout(r,250));return [{symbol:q.symbol,fundingTime:q.startTime,fundingRate:'0.0001',markPrice:''}];}if(route==='/markPriceKlines'){const u=q.interval==='8h'?8*3600000:q.interval==='1m'?60000:window.PusulaBotScope.frameMs(q.interval);return [[q.startTime,100,101,99,100,0,q.startTime+u-1]];}if(route==='/klines'){const u=window.PusulaBotScope.frameMs(q.interval),n=Math.min(q.limit,Math.floor((q.endTime-q.startTime)/u)+1);return Array.from({length:n},(_,i)=>{const t=q.startTime+i*u,x=100+Math.sin(t/u/13)*4;return [t,x,x+1,x-1,x+.1,100,t+u-1,10000,10,50,5000,0]});}throw Error('Unexpected route '+route);}})}""")
  page.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]').click();page.locator('#revSettings').click()
  card=page.locator('[data-unified-bot=rev]');expect(card).to_be_visible()
  panel=page.locator('#revBotCard');expect(panel.locator('[data-summary-action=market-close]')).to_have_count(1)
  assert panel.locator('[data-summary-action=market-close]').evaluate("e=>e.nextElementSibling.dataset.summaryAction==='pairs'")
  page.wait_for_function("!!document.querySelector('#chartBotOrb-rev')")
  assert card.locator('[data-field=cash]').input_value()=='1000'
  assert card.locator('[data-field=strategy] option').evaluate_all('els=>els.map(x=>x.value)')==['rev25','rev50','rev75']
  for strategy in ['rev25','rev50','rev75']:
   card.locator('[data-field=strategy]').select_option(strategy)
   assert card.locator('[data-field=strategy]').input_value()==strategy
  card.get_by_role('button',name='BOTU BAŞLAT').click(force=True);expect(card.locator('.pc-unified-status')).to_contain_text('ÖNCE AYARLARI DÜZENLEYEREK KAYDETE BASINIZ')
  card.locator('[data-field=scope]').select_option('current')
  card.locator('[data-field=leverage]').select_option('1')
  card.locator('[data-field=allocation]').select_option('percent')
  card.locator('[data-field=amount]').fill('100')
  card.get_by_role('button',name='KAYDET',exact=True).click()
  expect(card.get_by_role('button',name='BOTU BAŞLAT')).to_have_attribute('aria-disabled','false')
  card.locator('[data-field=from]').fill('2026-05-01');card.locator('[data-field=to]').fill('2026-05-31');card.locator('[data-field=test]').click()
  expect(card.locator('.pc-unified-status')).to_contain_text('Test başlatıldı')
  expect(card.locator('.pc-unified-status')).to_contain_text('BTCUSDT')
  expect(card.locator('[data-field=test]')).to_have_text('Durdur')
  expect(card.locator('[data-field=test]')).to_be_enabled()
  card.locator('[data-field=test]').click()
  expect(card.locator('.pc-unified-status')).to_contain_text('Geçmiş test durduruldu')
  card.locator('[data-field=test]').click()
  expect(card.locator('.pc-unified-status')).to_contain_text('Geçmiş test tamamlandı · %100',timeout=60000)
  expect(card.locator('[data-field=excel]')).to_be_enabled(timeout=60000)
  with page.expect_download() as d:card.locator('[data-field=excel]').click()
  assert d.value.suggested_filename.endswith('.xlsx')
  card.get_by_role('button',name='BOTU BAŞLAT').click();expect(card.get_by_role('button',name='BOTU DURDUR')).to_be_enabled(timeout=30000)
  assert page.evaluate("!!window.PusulaPaperRuntime.create('rev-czf').load()")
  assert not page.evaluate("window.PusulaPaperRuntime.create('czf').load()")
  page.on('dialog',lambda d:d.accept());panel.locator('[data-summary-action=market-close]').click()
  expect(card.get_by_role('button',name='BOTU BAŞLAT')).to_have_attribute('aria-disabled','true')
  assert page.evaluate("!window.PusulaPaperRuntime.create('rev-czf').wasActive()")
  stored=page.evaluate("JSON.parse(window.PusulaPaperRuntime.create('rev-czf').dataStorage.getItem('pc-rev-czf-backtest-v1'))")
  assert stored and isinstance(stored['rows'],list) and stored['message'].startswith('Geçmiş test tamamlandı')
  # The chart callback must receive the same fills after browser reload, not rerun or fabricate trades.
  page.add_init_script("""let value;Object.defineProperty(window,'__pcOtherBotBacktest',{configurable:true,get:()=>value,set:fn=>{value=(key,rows,...args)=>{if(key==='rev')window.__revRestoredRows=structuredClone(rows);return fn(key,rows,...args)}}});""")
  page.reload(wait_until='domcontentloaded')
  page.wait_for_function("Array.isArray(window.__revRestoredRows)",timeout=30000)
  assert page.evaluate("window.__revRestoredRows")==stored['rows']
  if not page.locator('#revSettings').is_visible():
   page.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]').click()
  if page.locator('#revBody').evaluate('e=>e.hidden'):
   page.locator('#revSettings').click()
  expect(page.locator('[data-unified-bot=rev] [data-field=excel]')).to_be_enabled()
  assert not errors,errors
  print(w,'REV-CZF card, backtest, XLSX, independent lease, save/stop + market confirmation PASS',flush=True)
  page.close()
 browser.close()

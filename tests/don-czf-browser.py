"""DÖN-CZF independent card, synthetic network fixture and fail-closed coverage."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in [1366,390]:
  page=browser.new_page(viewport={'width':w,'height':900},is_mobile=w<768,has_touch=w<768,locale='tr-TR',service_workers='block');errors=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith((URL,'blob:')) else r.abort());page.route_web_socket('**/*',lambda ws:None)
  page.add_init_script('Date.now=()=>Date.UTC(2026,5,1,12,1,1)')
  page.goto(URL+'?botCardV3=preview',wait_until='domcontentloaded')
  page.wait_for_function("document.querySelectorAll('#scBotRows .pc-premium-card').length===14",timeout=30000)
  page.evaluate("""()=>{const old=window.__pcIctHost;window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},syms:[{s:'BTCUSDT.P',ex:'bnf'}],favLists:[],request:async(route,q)=>{if(route==='/fundingRate')return [{symbol:q.symbol,fundingTime:q.startTime,fundingRate:'0.0001',markPrice:'100'}];if(route==='/klines'){const u=window.PusulaBotScope.frameMs(q.interval),n=Math.min(q.limit,Math.floor((q.endTime-q.startTime)/u)+1);return Array.from({length:n},(_,i)=>{const t=q.startTime+i*u,x=100+Math.sin(t/u/13)*4;return [t,x,x+1,x-1,x+.1,100,t+u-1,10000,10,50,5000,0]});}throw Error('Unexpected route '+route);}});window.__pcDonSpotRequest=async()=>{throw Error('veri eksik')};window.__pcDonMarketRequest=async()=>{throw Error('veri eksik')};}""")
  page.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]').click();page.locator('#donSettings').click()
  card=page.locator('[data-unified-bot=don]');expect(card).to_be_visible()
  expect(page.locator('#donBotCard [data-summary-action=market-close]')).to_have_count(1)
  page.wait_for_function("!!document.querySelector('#chartBotOrb-don')")
  card.locator('[data-field=scope]').select_option('current');card.locator('[data-field=leverage]').select_option('1');card.locator('[data-field=allocation]').select_option('percent');card.locator('[data-field=amount]').fill('100')
  card.get_by_role('button',name='KAYDET',exact=True).click()
  expect(card.get_by_role('button',name='BOTU BAŞLAT')).to_have_attribute('aria-disabled','false')
  assert not page.evaluate("window.__pcRevBotChartPolicy().saved")
  card.locator('[data-field=from]').fill('2026-05-01');card.locator('[data-field=to]').fill('2026-05-31');card.locator('[data-field=test]').click()
  expect(card.locator('.pc-unified-status')).to_contain_text('Geçmiş test tamamlandı · %100 · KISMİ VERİ KAPSAMI',timeout=60000)
  result=page.evaluate("JSON.parse(window.PusulaPaperRuntime.create('don-czf').dataStorage.getItem('pc-don-czf-backtest-v1'))")
  assert result['rows']==[],result
  assert result['strategyVersion']=='don-v2-2of9-rev202612280050',result
  assert 'En az 2 veri mevcut' in result['message'],result
  assert not page.evaluate("window.PusulaPaperRuntime.create('rev-czf').dataStorage.getItem('pc-rev-czf-backtest-v1')")
  card.get_by_role('button',name='BOTU BAŞLAT').click();expect(card.get_by_role('button',name='BOTU DURDUR')).to_be_enabled(timeout=30000)
  assert page.evaluate("!!window.PusulaPaperRuntime.create('don-czf').load()")
  assert not page.evaluate("window.PusulaPaperRuntime.create('rev-czf').load()")
  card.get_by_role('button',name='BOTU DURDUR').click();expect(card.get_by_role('button',name='BOTU BAŞLAT')).to_have_attribute('aria-disabled','true')
  assert not errors,errors
  print(w,'DÖN-CZF independent layout, partial data refusal, backtest/ledger separation PASS',flush=True)
  page.close()
 browser.close()

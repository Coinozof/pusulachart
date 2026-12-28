"""Senior date test uses the actual worker, independent of live state; exchange data fixture only."""
import os,zipfile
from playwright.sync_api import sync_playwright,expect
URL=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8796/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':880},has_touch=True,is_mobile=True,locale='tr-TR',service_workers='block',accept_downloads=True)
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith((URL, "blob:")) else r.abort());page.route_web_socket('**/*',lambda ws:None)
 page.route('https://fapi.binance.com/fapi/v1/exchangeInfo',lambda r:r.fulfill(json={'symbols':[{'symbol':'BTCUSDT','baseAsset':'BTC','quoteAsset':'USDT','status':'TRADING','contractType':'PERPETUAL','pricePrecision':2}]},headers={'Access-Control-Allow-Origin':'*'}))
 page.add_init_script('Date.now=()=>Date.UTC(2026,5,1,12,1,1)')
 page.goto(URL+'?botCardV3=preview');page.wait_for_function("!!document.querySelector('[data-unified-bot=senior]')")
 page.evaluate("""()=>{const old=window.__pcIctHost;window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},syms:[{s:'BTCUSDT.P',ex:'bnf'}],favLists:[],request:async(route,q)=>{if(route==='/fundingRate')return [{fundingTime:q.endTime-1,fundingRate:'0.0001',markPrice:'100'}];const u=window.PusulaBotScope.frameMs(q.interval),count=Math.min(q.limit,Math.floor((q.endTime-q.startTime)/u)+1);return Array.from({length:count},(_,i)=>{const t=q.startTime+i*u,x=100+Math.sin(t/u/13)*4;return [t,x,x+1,x-1,x+.1,100,t+u-1,10000,10,50,5000,0];});}});}""")
 page.locator('#pcMobRadarBtn').click();page.locator('#seniorSettings').click();card=page.locator('[data-unified-bot=senior]');expect(card).to_be_visible()
 page.wait_for_function("()=>[...document.querySelector('[data-unified-bot=senior] [data-field=scope]').options].some(o=>o.value==='__pair_search')")
 card.locator('[data-field=scope]').select_option('__pair_search');card.locator('[data-bot-pair-search]').fill('BTCUSDT');card.locator('.pc-bot-pair-results [data-symbol-option]').filter(has_text='BTCUSDT.P').first.click();expect(card.locator('[data-field=scope]')).to_have_value('pair:BTCUSDT');card.locator('[data-field=frame]').select_option('12h')
 card.locator('[data-field=strategy]').select_option('2022')
 card.locator('[data-field=leverage]').select_option('1');card.locator('[data-field=allocation]').select_option('fixed');card.locator('[data-field=amount]').fill('50');card.locator('[data-field=amount]').press('Tab');card.get_by_role('button',name='KAYDET',exact=True).click()
 card.locator('[data-field=from]').fill('2026-05-31');card.locator('[data-field=to]').fill('2026-05-31')
 card.locator('[data-field=test]').click()
 try:
  page.wait_for_function("document.querySelector('#seniorStatus').textContent.includes('Mum bazlı geçmiş test')",timeout=20000)
 except Exception:
  print("STATUS:",page.locator("#seniorStatus").text_content(),flush=True);raise
 assert page.evaluate("localStorage.getItem('pc-ict-senior-paper-ICT-SENIOR-20261225-V1')===null")
 print("XLSX builder",page.evaluate("typeof window.__pcBuildXlsxBlob"),flush=True)
 with page.expect_download(timeout=10000) as d:card.locator('[data-field=excel]').click()
 download=d.value;assert download.suggested_filename.endswith('.xlsx')
 with zipfile.ZipFile(download.path()) as z: assert 'xl/worksheets/sheet1.xml' in z.namelist()
 print('Senior actual date worker + genuine XLSX; no live session created PASS',flush=True)
 b.close()

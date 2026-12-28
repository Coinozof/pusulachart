import os,zipfile
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8796/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 pg=b.new_page(viewport={'width':1366,'height':880},locale='tr-TR',service_workers='block',accept_downloads=True)
 pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith((URL,'blob:')) else r.abort());pg.route_web_socket('**/*',lambda ws:None)
 pg.route('https://fapi.binance.com/fapi/v1/exchangeInfo',lambda r:r.fulfill(json={'symbols':[{'symbol':'BTCUSDT','baseAsset':'BTC','quoteAsset':'USDT','status':'TRADING','contractType':'PERPETUAL','pricePrecision':2}]},headers={'Access-Control-Allow-Origin':'*'}))
 pg.add_init_script('Date.now=()=>Date.UTC(2026,5,1,12,1,1)')
 pg.goto(URL+'?botCardV3=preview');pg.wait_for_function("!!document.querySelector('[data-unified-bot=avwap]')&&!!document.querySelector('[data-unified-bot=czf]')")
 pg.evaluate("""()=>{const old=window.__pcIctHost;window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},syms:[{s:'BTCUSDT.P',ex:'bnf'}],favLists:[],request:async(route,q)=>{if(route==='/fundingRate')return [{fundingTime:q.endTime-1,fundingRate:'0.0001',markPrice:'100'}];const u=window.PusulaBotScope.frameMs(q.interval),count=Math.min(q.limit,Math.floor((q.endTime-q.startTime)/u)+1);return Array.from({length:count},(_,i)=>{const t=q.startTime+i*u,x=100+Math.sin(t/u/13)*4;return [t,x,x+1,x-1,x+.1,100,t+u-1,10000,10,50,5000,0];});}});}""")
 pg.locator('#workspaceRail [data-dock=scan]').click()
 for kind,gear,mode in [('avwap','#scAvwap3xPerfBtn','protected'),('czf','#scCzfMtfPerfBtn','signal'),('czf','#scCzfMtfPerfBtn','rev50')]:
  pg.locator(gear).click();c=pg.locator('[data-unified-bot='+kind+']');expect(c).to_be_visible()
  pg.wait_for_function(f"()=>[...document.querySelector('[data-unified-bot={kind}] [data-field=scope]').options].some(o=>o.value==='__pair_search')")
  c.locator('[data-field=scope]').select_option('__pair_search');c.locator('[data-bot-pair-search]').fill('BTCUSDT');c.locator('.pc-bot-pair-results [data-symbol-option]').filter(has_text='BTCUSDT.P').first.click();expect(c.locator('[data-field=scope]')).to_have_value('pair:BTCUSDT');c.locator('[data-field=frame]').select_option('12h');c.locator('[data-field=strategy]').select_option(mode)
  c.locator('[data-field=leverage]').select_option('1');c.locator('[data-field=allocation]').select_option('fixed');c.locator('[data-field=amount]').fill('50');c.locator('[data-field=amount]').press('Tab');c.get_by_role('button',name='KAYDET',exact=True).click()
  c.locator('[data-field=from]').fill('2026-05-31');c.locator('[data-field=to]').fill('2026-05-31')
  c.locator('[data-field=test]').click()
  try: pg.wait_for_function(f"document.querySelector('[data-unified-bot={kind}] .pc-unified-status').textContent.includes('Mum bazlı geçmiş test')",timeout=60000)
  except Exception: print(kind,'STATUS:',c.locator('.pc-unified-status').text_content(),flush=True);raise
  assert not pg.evaluate(f"__pcNativeBotCardBridge.session('{kind}').active")
  with pg.expect_download(timeout=15000) as d:c.locator('[data-field=excel]').click()
  download=d.value;assert download.suggested_filename.endswith('.xlsx')
  with zipfile.ZipFile(download.path()) as z:assert 'xl/worksheets/sheet1.xml' in z.namelist()
  print(kind,mode,'actual native date worker + XLSX PASS',flush=True);pg.locator(gear).click()
 b.close()

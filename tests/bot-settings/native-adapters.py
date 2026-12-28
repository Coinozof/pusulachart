import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8796/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in (1366,390,320):
  pg=b.new_page(viewport={'width':w,'height':880},has_touch=w<768,is_mobile=w<768,locale='tr-TR',service_workers='block')
  pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith((URL,'blob:')) else r.abort());pg.route_web_socket('**/*',lambda ws:None)
  pg.route('https://fapi.binance.com/fapi/v1/exchangeInfo',lambda r:r.fulfill(json={'symbols':[{'symbol':'BTCUSDT','baseAsset':'BTC','quoteAsset':'USDT','status':'TRADING','contractType':'PERPETUAL','pricePrecision':2}]},headers={'Access-Control-Allow-Origin':'*'}))
  pg.add_init_script('Date.now=()=>Date.UTC(2026,5,1,12,1,1)')
  pg.goto(URL+'?botCardV3=preview');pg.wait_for_function("!!document.querySelector('[data-unified-bot=avwap]')&&!!document.querySelector('[data-unified-bot=czf]')")
  pg.evaluate("""()=>{const old=window.__pcIctHost;window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},syms:[{s:'BTCUSDT.P',ex:'bnf'}],favLists:[{id:'runtime-list',name:'Zaman testi',pairs:['BTCUSDT.P']}],request:async()=>{throw Error('Isolated synthetic no exchange request');}});}""")
  pg.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]').click()
  for kind,gear,tag,mode in [('avwap','#scAvwap3xPerfBtn','AVWAP-3X','protected'),('czf','#scCzfMtfPerfBtn','CZF MTF','signal'),('czf','#scCzfMtfPerfBtn','CZF MTF','rev50')]:
   pg.locator(gear).click();c=pg.locator('[data-unified-bot='+kind+']');expect(c).to_be_visible()
   pg.wait_for_function(f"()=>[...document.querySelector('[data-unified-bot={kind}] [data-field=scope]').options].some(o=>o.value==='__pair_search')")
   c.locator('[data-field=scope]').select_option('__pair_search');expect(c.locator('[data-bot-pair-search]')).to_have_value('');expect(c.locator('.pc-bot-pair-results [data-symbol-option]')).to_have_count(0);c.locator('[data-bot-pair-search]').fill('BT');expect(c.locator('.pc-bot-pair-results [data-symbol-option]')).to_have_count(0);expect(c.get_by_role('button',name='Test',exact=True)).to_be_disabled();c.locator('[data-bot-pair-search]').fill('XAU');expect(c.locator('.pc-bot-pair-results [data-symbol-option]').filter(has_text='XAUUSD').first).to_be_disabled();c.locator('[data-bot-pair-search]').fill('BTCUSDT');c.locator('.pc-bot-pair-results [data-symbol-option]').filter(has_text='BTCUSDT.P').first.click();expect(c.locator('[data-field=scope]')).to_have_value('pair:BTCUSDT');c.locator('[data-field=frame]').select_option('12h')
   c.locator('[data-field=strategy]').select_option(mode)
   c.locator('[data-field=leverage]').select_option('2');c.locator('[data-field=allocation]').select_option('fixed');c.locator('[data-field=amount]').fill('50');c.locator('[data-field=amount]').press('Tab');c.locator('[data-field=stopPct]').select_option('2');c.locator('[data-field=target]').select_option('reverse' if mode=='rev50' else 'r:2')
   expect(c.locator('[data-field=size]')).to_have_text('100 $')
   assert c.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
   expect(c.get_by_role('button',name='BOTU BAŞLAT')).to_be_disabled()
   c.get_by_role('button',name='KAYDET',exact=True).click()
   if c.get_by_role('button',name='BOTU BAŞLAT').is_enabled():
    c.get_by_role('button',name='BOTU BAŞLAT').click();expect(c.get_by_role('button',name='BOTU DURDUR')).to_be_enabled(timeout=5000)
    expect(c.locator('[data-field=scope]')).to_be_disabled();expect(c.locator('.pc-unified-status')).to_contain_text('BOTU DURDUR')
    v=pg.evaluate(f"__pcNativeBotCardBridge.session('{kind}')")
    assert v['session']['frame']=='12h' and v['session']['amount']==50,v
    al=pg.evaluate(f"pcRadarAlarmBridge.list().find(a=>a.bot==='{tag}')")
    assert (al['botSetupRisk'] if kind=='avwap' else al['botSetupStrategy'])['cardSymbols']==['BTCUSDT'],al
    if mode=='rev50': assert al['botSetupStrategy']['indicator']=='p_czf_liq_next' and al['botSetupStrategy']['revPartialPct']==50 and al['botSetupStrategy']['upperOff'] is True,al
    c.get_by_role('button',name='BOTU DURDUR').click();expect(c.get_by_role('button',name='BOTU DURDUR')).to_be_disabled(timeout=5000);expect(c.locator('[data-field=scope]')).to_be_enabled(timeout=5000)
   else:
    # No authenticated mobile account: real native guard must remain disabled.
    expect(c.get_by_role('button',name='BOTU BAŞLAT')).to_be_disabled()
   print(kind,mode,w,'PASS',flush=True);pg.locator(gear).click()
  pg.close()
 b.close()

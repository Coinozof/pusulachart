"""Mobile/desktop market search against real-shaped public catalogue responses, no external calls."""
import os, re, secrets, importlib.util
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
engine=os.getenv('PUSULA_SEARCH_ENGINE','chromium')

def setup(page):
    headers={'access-control-allow-origin':'*'}
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort());page.route_web_socket('**/*',lambda ws:None)
    spot={'symbol':'FETUSDT','baseAsset':'FET','quoteAsset':'USDT','status':'TRADING','isSpotTradingAllowed':True,'baseAssetName':'Artificial Superintelligence Alliance','filters':[{'filterType':'PRICE_FILTER','tickSize':'0.00010000'}]}
    future={**spot,'contractType':'PERPETUAL','underlyingType':'COIN'}
    coin={'symbol':'BTCUSD_PERP','baseAsset':'BTC','quoteAsset':'USD','contractStatus':'TRADING','contractType':'PERPETUAL'}
    page.route(re.compile(r'https://(?:data-api\.binance\.vision|api\.binance\.com)/api/v3/exchangeInfo(?:\?.*)?$'),lambda r:r.fulfill(json={'symbols':[spot]},headers=headers))
    page.route(re.compile(r'https://(?:fapi\.binance\.com|www\.binance\.com)/fapi/v1/exchangeInfo(?:\?.*)?$'),lambda r:r.fulfill(json={'symbols':[future]},headers=headers))
    page.route(re.compile(r'https://dapi\.binance\.com/dapi/v1/exchangeInfo(?:\?.*)?$'),lambda r:r.fulfill(json={'symbols':[coin]},headers=headers))
    return page

def mobile_add(page,pick_chart=True):
    page.locator('#pcMobSymBtn').tap();expect(page.locator('#pcMobHome')).to_be_visible()
    expect(page.locator('#pcMobAllRailBtn')).to_have_attribute('title','Kripto')
    list_id=page.locator('#pcMobHomeCats .on').get_attribute('data-mhcat')[3:]
    before=page.evaluate('(id)=>__pcMobBridge.getWatchlistPairs(id,"").map(x=>x.s)',list_id)
    assert 'FETUSDT' not in before
    # Rapid actual touch actions: explicit BIST stays selected, then Kripto shows actual catalog rows.
    page.locator('#pcMobAllRailBtn').tap();page.locator('[data-mmkt=bist]').tap()
    page.locator('#pcMobHomeSearch').fill('FET');expect(page.locator('#pcMobAllRailBtn')).to_have_attribute('title','BIST')
    expect(page.locator('#pcMobSymbolSearchResults')).to_contain_text('Bu piyasada eşleşme yok',timeout=10000)
    page.locator('#pcMobAllRailBtn').tap();page.locator('[data-mmkt=kripto]').tap()
    expect(page.locator('#pcMobAllRailBtn')).to_have_attribute('title','Kripto')
    spot=page.locator('#pcMobSymbolSearchResults .mh-search-result').filter(has=page.get_by_text('FETUSDT',exact=True))
    future=page.locator('#pcMobSymbolSearchResults .mh-search-result').filter(has=page.get_by_text('FETUSDT.P',exact=True))
    expect(spot).to_be_visible(timeout=20000);expect(future).to_be_visible(timeout=20000)
    expect(spot).to_contain_text('Spot');expect(future).to_contain_text('USDⓈ-M')
    add=spot.locator('.mh-search-add');add.tap();expect(add).to_be_disabled();expect(add).to_have_text('✓')
    assert page.evaluate('(id)=>__pcMobBridge.getWatchlistPairs(id,"").map(x=>x.s)',list_id)==before+['FETUSDT']
    # Explicit category is only sticky during this opening; no stale BIST filter or old query after returning.
    page.locator('#pcMobAllRailBtn').tap();page.locator('[data-mmkt=bist]').tap();page.locator('#pcMobMiniBar').tap()
    page.locator('#pcMobSymBtn').tap();expect(page.locator('#pcMobAllRailBtn')).to_have_attribute('title','Kripto');expect(page.locator('#pcMobHomeSearch')).to_have_value('')
    expect(page.locator('#pcMobHomeBody [data-mhsym="FETUSDT"]')).to_be_visible()
    page.locator('#pcMobHomeSearch').fill('Fetch.ai');expect(page.locator('#pcMobSymbolSearchResults').get_by_text('FETUSDT',exact=True)).to_be_visible(timeout=10000)
    page.locator('#pcMobHomeSearch').fill('FET');expect(spot).to_be_visible();expect(spot.locator('.mh-search-add')).to_be_disabled()
    if pick_chart:spot.locator('[data-symbol-option]').tap();expect(page.locator('#pcMobSymBtn')).to_have_text('FETUSDT')
    return list_id,before

with sync_playwright() as p:
    browser=p.webkit.launch() if engine=='webkit' else p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
    mobile=setup(browser.new_page(**p.devices['iPhone 13'],locale='tr-TR',service_workers='block'));mobile.goto(URL);mobile.wait_for_function('window.__pcMobBridge && window.__pcPaperContext')
    list_id,before=mobile_add(mobile)
    mobile.reload();mobile.wait_for_function('window.__pcMobBridge');assert mobile.evaluate('(id)=>__pcMobBridge.getWatchlistPairs(id,"").map(x=>x.s)',list_id)==before+['FETUSDT']
    mobile.context.close();print('PASS mobile FET actual spot/futures catalog, market filter taps, alias, add, duplicate prevention, chart and reload',engine,flush=True)
    desktop=setup(browser.new_page(viewport={'width':1366,'height':900},locale='tr-TR',service_workers='block'));desktop.goto(URL);desktop.wait_for_function('window.__pcMobBridge')
    desktop.locator('#symq').fill('FET');expect(desktop.locator('#symCats [data-sc=kripto]')).to_have_attribute('aria-pressed','true')
    expect(desktop.locator('#symResults').get_by_text('FETUSDT',exact=True)).to_be_visible(timeout=20000);expect(desktop.locator('#symResults').get_by_text('FETUSDT.P',exact=True)).to_be_visible(timeout=20000)
    desktop.locator('#symCats [data-sc=bist]').click();expect(desktop.locator('#symCats [data-sc=bist]')).to_have_attribute('aria-pressed','true');expect(desktop.locator('#symResults').get_by_text('FETUSDT',exact=True)).to_have_count(0)
    desktop.locator('#symPopCloseBtn').click()
    if not desktop.locator('#card-watch').is_visible():desktop.locator('#btnWatch').click()
    if desktop.locator('#wlAddBtn').is_visible():desktop.locator('#wlAddBtn').click()
    else:desktop.locator('#wlColsBtn').click();desktop.locator('#wlDD [data-watch-menu=add]').click()
    target=desktop.locator('#wlRefTarget').input_value();before=desktop.evaluate('(id)=>__pcMobBridge.getWatchlistPairs(id,"").map(x=>x.s)',target)
    desktop.locator('#wlRefSearch').fill('FET');desktop.locator('#wlRefSug').get_by_text('FETUSDT',exact=True).click(timeout=20000)
    assert desktop.evaluate('(id)=>__pcMobBridge.getWatchlistPairs(id,"").map(x=>x.s)',target)==before+['FETUSDT']
    desktop.context.close();print('PASS desktop chart default market/category and explicit favorite add',engine,flush=True)
    if os.getenv('PUSULA_SEARCH_ACCOUNT_TEST')=='1':
        spec=importlib.util.spec_from_file_location('accounts_browser',Path(__file__).resolve().parents[1]/'accounts/browser.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);m.URL=URL
        handle,password='search_'+secrets.token_hex(5),secrets.token_urlsafe(24)
        desk=setup(browser.new_page(viewport={'width':1366,'height':900},locale='tr-TR',service_workers='block'));desk.on('dialog',lambda d:d.accept());m.instrument_chart(desk);desk.goto(URL);m.open_profile(desk);m.authenticate(desk,handle,password,register=True)
        with desk.expect_navigation(wait_until='domcontentloaded'):desk.locator('[data-cloud-sync=seed]').click()
        desk.wait_for_function('window.PusulaAccountWorkspace?.signedWorkspace()')
        phone=setup(browser.new_page(**p.devices['iPhone 13'],locale='tr-TR',service_workers='block'));phone.goto(URL+'?hesap=giris');phone.fill('[name=handle]',handle);phone.fill('#accountLoginPassword',password)
        with phone.expect_navigation(wait_until='domcontentloaded'):phone.tap('[data-account-form=login] button[type=submit]')
        phone.wait_for_function('window.PusulaAccountWorkspace?.signedWorkspace()');assert phone.evaluate('PusulaAccountWorkspace.viewer()')
        list_id,old=mobile_add(phone,pick_chart=False);phone.wait_for_function('!PusulaAccountWorkspace.dirty()',timeout=30000)
        desk.wait_for_function('id=>workspaceTest.state.favLists.find(l=>l.id===id)?.pairs.includes("FETUSDT")',arg=list_id,timeout=30000)
        assert desk.evaluate('id=>workspaceTest.state.favLists.find(l=>l.id===id).pairs',list_id)==old+['FETUSDT']
        # A real phone gesture can remove that same row from this signed cloud list, never by swipe alone.
        phone.locator('#pcMobHomeSearch').fill('')
        row=phone.locator('.mh-swipe-row[data-mhpair="FETUSDT"]');expect(row).to_be_visible()
        row.scroll_into_view_if_needed();box=row.bounding_box();x=box['x']+box['width']*.48;y=box['y']+box['height']/2
        cdp=phone.context.new_cdp_session(phone)
        try:
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
            for f in (.2,.4,.6,.8,1):cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x-85*f,'y':y}]})
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        finally:cdp.detach()
        expect(row).to_have_attribute('data-swipe-open','true')
        assert phone.evaluate('(id)=>__pcMobBridge.getWatchlistPairs(id,"").map(x=>x.s)',list_id)==old+['FETUSDT']
        row.locator('[data-mhremove]').tap();expect(row).to_have_count(0)
        phone.wait_for_function('!PusulaAccountWorkspace.dirty()',timeout=30000)
        desk.wait_for_function('id=>!workspaceTest.state.favLists.find(l=>l.id===id)?.pairs.includes("FETUSDT")',arg=list_id,timeout=30000)
        assert desk.evaluate('id=>workspaceTest.state.favLists.find(l=>l.id===id).pairs',list_id)==old
        phone.context.close();desk.context.close();print('PASS authenticated mobile favorite add and explicit swipe-delete sync exactly one pair to desktop',engine,flush=True)
    browser.close()

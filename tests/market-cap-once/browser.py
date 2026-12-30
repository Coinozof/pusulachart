"""One explicit ranked snapshot, ordinary editable favorites, no autonomous refresh."""
import os,re,secrets,importlib.util
from urllib.parse import urlparse,parse_qs
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
ENGINE=os.getenv('PUSULA_TEST_BROWSER','chromium')
ID='fl_usdm_ilk50_once_v1'
keys=['BTC','ETH','USDT','XRP','USDC','MISSING','FET','SOL','DUP','PC10']+['PC'+str(i) for i in range(11,251)]+['DUP']+['PC'+str(i) for i in range(252,261)]
ranks=[{'id':'cap-'+str(i),'symbol':s.lower(),'name':s,'market_cap_rank':i,'market_cap':100000000-i} for i,s in enumerate(keys,1)]
eligible={1,2,4,7,8,*range(11,51),*range(252,257)}
expected=[s+'USDT.P' for i,s in enumerate(keys,1) if i in eligible]
assert len(expected)==50

def configure(page,counter,fail_first=False):
    h={'access-control-allow-origin':'*'}
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort());page.route_web_socket('**/*',lambda ws:None)
    def entry(s,future=True,**overrides):
        row={'symbol':s+'USDT','baseAsset':s,'quoteAsset':'USDT','status':'TRADING','isSpotTradingAllowed':True,'baseAssetName':s}
        if future:row.update(contractType='PERPETUAL',underlyingType='COIN')
        return {**row,**overrides}
    futures=[entry(s) for i,s in enumerate(keys,1) if i in eligible or 257<=i<=260]+[entry('DUP'),entry('1000MISSING'),entry('PC10',contractType='CURRENT_QUARTER'),entry('PC51',underlyingType='EQUITY'),entry('PC52',status='PENDING_TRADING'),entry('PC53',quoteAsset='USDC',symbol='PC53USDC'),entry('AFTER')]
    spot=[entry('BTC',False),entry('USDC',False),entry('PC10',False)]
    page.route(re.compile(r'https://(?:data-api\.binance\.vision|api\.binance\.com)/api/v3/exchangeInfo.*'),lambda r:r.fulfill(json={'symbols':spot},headers=h))
    page.route(re.compile(r'https://(?:fapi\.binance\.com|www\.binance\.com)/fapi/v1/exchangeInfo.*'),lambda r:r.fulfill(json={'symbols':futures},headers=h))
    page.route(re.compile(r'https://dapi\.binance\.com/dapi/v1/exchangeInfo.*'),lambda r:r.fulfill(json={'symbols':[{'symbol':'BTCUSD_PERP','baseAsset':'BTC','quoteAsset':'USD','contractStatus':'TRADING','contractType':'PERPETUAL'}]},headers=h))
    def cap(route):
        n=int(parse_qs(urlparse(route.request.url).query)['page'][0]);counter.append(n)
        # Invalid complete-looking rank prefix must not burn the one-time action.
        data=ranks[0:48]+ranks[49:250] if fail_first and len(counter)==1 else ranks[(n-1)*250:n*250]
        route.fulfill(json=data,headers=h)
    page.route('https://api.coingecko.com/api/v3/coins/markets?**',cap)
    return page

def start(page):page.goto(URL);page.wait_for_function('window.__pcMobBridge && typeof window.__pcReadMarketCapRanking==="function"')
def lists(page):return page.evaluate('()=>Object.fromEntries(__pcIctHost().favLists.map(l=>[l.id,{name:l.name,pairs:l.pairs}]))')
def report(page):
    box=page.locator('#marketCapSeedReport');expect(box).to_be_visible(timeout=30000)
    expect(box).to_contain_text('İlk 50 oluşturuldu');expect(box).to_contain_text('50 Binance USDⓈ-M USDT perpetual');expect(box).to_contain_text('küresel sırası #256')
    for rank,sym in [(3,'USDT'),(5,'USDC'),(6,'MISSING'),(9,'DUP'),(10,'PC10'),(51,'PC51'),(52,'PC52'),(53,'PC53'),(251,'DUP')]:expect(box.locator('li').filter(has_text=f'#{rank} {sym}')).to_have_count(1)
    box.locator('#marketCapSeedDone').click();expect(box).to_have_count(0)
def desktop_menu(page):
    if not page.locator('#card-watch').is_visible():page.locator('#btnWatch').click()
    if page.locator('#wlBtnLists').is_visible():page.locator('#wlBtnLists').click()
    elif page.locator('#wlFavorites').is_visible():page.locator('#wlFavorites').click()
    else:page.locator('#wlColsBtn').click();page.locator('#wlDD [data-watch-menu=lists]').click()
    expect(page.locator('#wlDD')).to_be_visible()
def check(page,before,pairs=expected):
    now=lists(page);assert now.pop(ID)=={'name':'İlk 50','pairs':pairs},now
    assert now==before,now

def bot_selectors(page,mobile=False):
    page.locator('#pcMobRadarBtn' if mobile else '#workspaceRail [data-dock=scan]').click()
    for trigger,selector,value in [('scAlfaBotBtn','#alfaPa2List','fl:'+ID),('scIctBotBtn','#ictList','fl:'+ID),('starSettings','#starList','fl:'+ID),('scAvwap3xPerfBtn','#scAvwap3xgList',ID),('scCzfMtfPerfBtn','#czfMtfRadarRow .radar-row-list',ID)]:
        page.locator('#'+trigger).click();select=page.locator(selector);expect(select).to_be_visible();select.select_option(value);expect(select).to_have_value(value);page.locator('#'+trigger).click()
    if mobile:page.locator('#pcMobRadarBtn').click()

def swipe_remove(page,pair):
    row=page.locator('.mh-swipe-row[data-mhpair="'+pair+'"]');expect(row).to_be_visible();row.scroll_into_view_if_needed();box=row.bounding_box();x=box['x']+box['width']*.48;y=box['y']+box['height']/2
    if ENGINE=='chromium':
        cdp=page.context.new_cdp_session(page)
        try:
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
            for f in (.2,.4,.6,.8,1):cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x-85*f,'y':y}]})
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        finally:cdp.detach()
    else:
        row.evaluate('''(row,[x,y])=>{const emit=(type,px)=>row.querySelector('.mh-row').dispatchEvent(new PointerEvent(type,{pointerId:51,pointerType:'touch',isPrimary:true,bubbles:true,cancelable:true,clientX:px,clientY:y,button:0}));emit('pointerdown',x);for(const f of [.2,.4,.6,.8,1])emit('pointermove',x-85*f);emit('pointerup',x-85);}''',[x,y])
    expect(row).to_have_attribute('data-swipe-open','true');row.locator('[data-mhremove]').tap();expect(row).to_have_count(0)

def mobile_menu(page):
    if not page.locator('#pcMobHome').is_visible():page.locator('#pcMobSymBtn').tap()
    expect(page.locator('#pcMobHome')).to_be_visible()
    page.locator('#pcMobHome #wlColsBtn').tap();expect(page.locator('#wlDD')).to_be_visible()
def mobile_seed(page,counter):
    before=lists(page);assert ID not in before and counter==[]
    mobile_menu(page)
    page.locator('#wlCap50Once').tap();report(page);check(page,before)
    page.wait_for_function('id=>__pcMobBridge.activeWatchlist()===id',arg=ID)
    expect(page.locator('.mh-swipe-row[data-mhlist="'+ID+'"]')).to_have_count(50)
    page.locator('#pcMobHome #wlBtnLists').tap()
    page.locator('#wlDD [data-watch-action="pick"][data-watch-id="'+ID+'"]').tap()
    expect(page.locator('#wlFavorites')).to_have_attribute('data-bound-favorite',ID)
    # Ordinary list, not a rule-managed collection: remove via real swipe and add a lower-ranked pair explicitly.
    swipe_remove(page,'BTCUSDT.P');pairs=expected[1:];check(page,before,pairs)
    page.locator('#pcMobHomeSearch').fill('AFTER');row=page.locator('#pcMobSymbolSearchResults .mh-search-result').filter(has=page.get_by_text('AFTERUSDT.P',exact=True));expect(row).to_be_visible(timeout=20000);row.locator('.mh-search-add').tap();expect(row.locator('.mh-search-add')).to_be_disabled()
    pairs=[*pairs,'AFTERUSDT.P'];check(page,before,pairs)
    page.locator('#pcMobHomeSearch').fill('');assert counter==[1,2]
    page.locator('#pcMobMiniBar').tap();bot_selectors(page,True)
    return before,pairs

with sync_playwright() as p:
    b=p.webkit.launch() if ENGINE=='webkit' else p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
    counter=[];desktop=configure(b.new_page(viewport={'width':1366,'height':900},locale='tr-TR',service_workers='block'),counter,True);start(desktop)
    before=lists(desktop);desktop_menu(desktop);assert counter==[]
    desktop.locator('#wlCap50Once').click();expect(desktop.locator('#wlCap50Once')).to_be_enabled(timeout=30000);assert lists(desktop)==before and counter==[1]
    desktop.locator('#wlCap50Once').click();report(desktop);check(desktop,before);assert counter==[1,1,2];bot_selectors(desktop)
    desktop.reload();desktop.wait_for_function('window.__pcMobBridge');check(desktop,before);assert counter==[1,1,2]
    desktop_menu(desktop);expect(desktop.locator('#wlCap50Once')).to_have_count(0)
    # Deleting the normal list never causes automatic re-creation.
    desktop.locator(f'#wlDD [data-watch-action="delete"][data-watch-id="{ID}"]').click()
    desktop.locator('#wlDeletePopup [data-watch-action="confirm"]').click();expect(desktop.locator(f'#wlDD [data-watch-id="{ID}"]')).to_have_count(0)
    desktop.reload();desktop.wait_for_function('window.__pcMobBridge');assert lists(desktop)==before and counter==[1,1,2]
    desktop_menu(desktop);expect(desktop.locator('#wlCap50Once')).to_have_count(0)
    desktop.context.close();print('PASS desktop explicit once, invalid ranking retry, rank ordering, untouched favorites, delete and reload without reseed',ENGINE,flush=True)
    if os.getenv('PUSULA_CAP_DESKTOP_ONLY')=='1':b.close();raise SystemExit(0)
    counter=[];mobile=configure(b.new_page(**p.devices['iPhone 13'],locale='tr-TR',service_workers='block'),counter);start(mobile);before,pairs=mobile_seed(mobile,counter)
    mobile.reload();mobile.wait_for_function('window.__pcMobBridge');check(mobile,before,pairs);assert counter==[1,2]
    mobile_menu(mobile);expect(mobile.locator('#wlCap50Once')).to_have_count(0)
    mobile.context.close();print('PASS mobile one-click ordinary list, manual swipe-delete, manual add, reload without rank refresh',ENGINE,flush=True)
    if os.getenv('PUSULA_CAP_ACCOUNT_TEST')=='1':
        spec=importlib.util.spec_from_file_location('accounts_browser',Path(__file__).resolve().parents[1]/'accounts/browser.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);m.URL=URL
        handle,password='cap_'+secrets.token_hex(5),secrets.token_urlsafe(24);desk_count=[];phone_count=[]
        desk=configure(b.new_page(viewport={'width':1366,'height':900},locale='tr-TR',service_workers='block'),desk_count);desk.on('dialog',lambda d:d.accept());m.instrument_chart(desk);desk.goto(URL);m.open_profile(desk);m.authenticate(desk,handle,password,register=True)
        with desk.expect_navigation(wait_until='domcontentloaded'):desk.locator('[data-cloud-sync=seed]').click()
        desk.wait_for_function('window.PusulaAccountWorkspace?.signedWorkspace()');original=lists(desk)
        phone=configure(b.new_page(**p.devices['iPhone 13'],locale='tr-TR',service_workers='block'),phone_count);phone.goto(URL+'?hesap=giris');phone.fill('[name=handle]',handle);phone.fill('#accountLoginPassword',password)
        with phone.expect_navigation(wait_until='domcontentloaded'):phone.tap('[data-account-form=login] button[type=submit]')
        phone.wait_for_function('window.PusulaAccountWorkspace?.signedWorkspace()');phone.wait_for_function('window.__pcMobBridge?.canEditWatchlist()')
        mobile_menu(phone)
        phone.locator('[data-watch-action=mobile-font-plus]').tap();expect(phone.locator('#wlMobileFontValue')).to_have_text('14')
        phone.locator('[data-watch-action=mobile-height-plus]').tap();expect(phone.locator('#wlMobileRowHeightValue')).to_have_text('44')
        phone.locator('#wlMobileTrendToggle').tap();expect(phone.locator('#wlMobileTrendToggle')).not_to_be_checked()
        phone.locator('#wlDD [data-watch-action=close]').tap()
        phone.wait_for_function('!PusulaAccountWorkspace.dirty()',timeout=30000)
        desk.wait_for_function('workspaceTest.state.mobileWatchFontOffset===1 && workspaceTest.state.mobileWatchRowHeight===44 && workspaceTest.state.mobileWatchDayTrend===false',timeout=30000)
        before,pairs=mobile_seed(phone,phone_count);assert before==original
        phone.wait_for_function('!PusulaAccountWorkspace.dirty()',timeout=30000)
        desk.wait_for_function('([id,pairs])=>workspaceTest.state.mobileWatchFavoriteId===id && JSON.stringify(workspaceTest.state.favLists.find(l=>l.id===id)?.pairs)===JSON.stringify(pairs)',arg=[ID,pairs],timeout=30000)
        check(desk,original,pairs);assert desk_count==[] and phone_count==[1,2]
        desk.reload();desk.wait_for_function('window.PusulaAccountWorkspace?.signedWorkspace()');check(desk,original,pairs);assert desk_count==[]
        bot_selectors(desk);phone.context.close();desk.context.close();print('PASS signed mobile one-off creation and manual changes sync to desktop without any desktop rank fetch',ENGINE,flush=True)
    b.close()

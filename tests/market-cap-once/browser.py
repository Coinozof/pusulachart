"""One explicit ranked snapshot, ordinary editable favorites, no autonomous refresh."""
import os,re,secrets,importlib.util
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
ENGINE=os.getenv('PUSULA_TEST_BROWSER','chromium')
ID='fl_market_cap_ilk50_once_v1'
keys=['BTC','ETH','USDT','XRP','USDC','MISSING','FET','SOL','DUP','PC10']+['PC'+str(i) for i in range(11,50)]+['DUP','AFTER']
ranks=[{'id':'cap-'+str(i),'symbol':s.lower(),'name':s,'market_cap_rank':i,'market_cap':100000000-i} for i,s in enumerate(keys,1)]
excluded={3,6,9,50};spot_only={5,10}
expected=[s+'USDT'+('' if i in spot_only else '.P') for i,s in enumerate(keys,1) if i<=50 and i not in excluded]

def configure(page,counter,fail_first=False):
    h={'access-control-allow-origin':'*'}
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort());page.route_web_socket('**/*',lambda ws:None)
    def entry(s,future):
        row={'symbol':s+'USDT','baseAsset':s,'quoteAsset':'USDT','status':'TRADING','isSpotTradingAllowed':True,'baseAssetName':s}
        if future:row.update(contractType='PERPETUAL',underlyingType='COIN')
        return row
    futures=[entry(s,True) for i,s in enumerate(keys,1) if i not in {3,5,6,10,50}]+[entry('1000PC10',True)]
    spot=[entry('BTC',False),entry('USDC',False),entry('PC10',False)]
    page.route(re.compile(r'https://(?:data-api\.binance\.vision|api\.binance\.com)/api/v3/exchangeInfo.*'),lambda r:r.fulfill(json={'symbols':spot},headers=h))
    page.route(re.compile(r'https://(?:fapi\.binance\.com|www\.binance\.com)/fapi/v1/exchangeInfo.*'),lambda r:r.fulfill(json={'symbols':futures},headers=h))
    page.route(re.compile(r'https://dapi\.binance\.com/dapi/v1/exchangeInfo.*'),lambda r:r.fulfill(json={'symbols':[{'symbol':'BTCUSD_PERP','baseAsset':'BTC','quoteAsset':'USD','contractStatus':'TRADING','contractType':'PERPETUAL'}]},headers=h))
    def cap(route):
        counter[0]+=1
        # First simulated incomplete ranking must not burn the one-time action.
        data=ranks[:49] if fail_first and counter[0]==1 else ranks
        route.fulfill(json=data,headers=h)
    page.route('https://api.coingecko.com/api/v3/coins/markets?**',cap)
    return page

def start(page):page.goto(URL);page.wait_for_function('window.__pcMobBridge && typeof window.__pcReadMarketCapRanking==="function"')
def lists(page):return page.evaluate('()=>Object.fromEntries(__pcMobBridge.getWatchlists().map(l=>[l.id,{name:l.name,pairs:__pcMobBridge.getWatchlistPairs(l.id,"").map(x=>x.pair||x.s)}]))')
def report(page):
    box=page.locator('#marketCapSeedReport');expect(box).to_be_visible(timeout=30000)
    expect(box).to_contain_text('44 USDⓈ-M vadeli + 2 Spot = 46 doğrulanmış parite');expect(box.locator('li')).to_have_count(4)
    for rank,sym in [(3,'USDT'),(6,'MISSING'),(9,'DUP'),(50,'DUP')]:expect(box.locator('li').filter(has_text=f'#{rank} {sym}')).to_have_count(1)
    box.locator('#marketCapSeedDone').click();expect(box).to_have_count(0)
def desktop_menu(page):
    if not page.locator('#card-watch').is_visible():page.locator('#btnWatch').click()
    if page.locator('#wlBtnLists').is_visible():page.locator('#wlBtnLists').click()
    elif page.locator('#wlFavorites').is_visible():page.locator('#wlFavorites').click()
    else:page.locator('#wlColsBtn').click();page.locator('#wlDD [data-watch-menu=lists]').click()
    expect(page.locator('#wlDD')).to_be_visible()
def check(page,before,pairs=expected):
    now=lists(page);assert now.pop(ID)=={'name':'Market Cap İlk 50','pairs':pairs},now
    assert now==before,now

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

def mobile_seed(page,counter):
    before=lists(page);assert ID not in before and counter[0]==0
    page.locator('#pcMobSymBtn').tap();expect(page.locator('#pcMobHome')).to_be_visible()
    page.locator('[data-mh-cap50]').tap();report(page);check(page,before)
    expect(page.locator('#pcMobHomeCats [data-mhcat="fl:'+ID+'"]')).to_have_class(re.compile(r'\bon\b'))
    expect(page.locator('[data-mh-cap50]')).to_have_count(0)
    # Ordinary list, not a rule-managed collection: remove via real swipe and add a rank>50 pair explicitly.
    swipe_remove(page,'BTCUSDT.P');pairs=expected[1:];check(page,before,pairs)
    page.locator('#pcMobHomeSearch').fill('AFTER');row=page.locator('#pcMobSymbolSearchResults .mh-search-result').filter(has=page.get_by_text('AFTERUSDT.P',exact=True));expect(row).to_be_visible(timeout=20000);row.locator('.mh-search-add').tap();expect(row.locator('.mh-search-add')).to_be_disabled()
    pairs=[*pairs,'AFTERUSDT.P'];check(page,before,pairs)
    page.locator('#pcMobHomeSearch').fill('');assert counter[0]==1
    return before,pairs

with sync_playwright() as p:
    b=p.webkit.launch() if ENGINE=='webkit' else p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
    counter=[0];desktop=configure(b.new_page(viewport={'width':1366,'height':900},locale='tr-TR',service_workers='block'),counter,True);start(desktop)
    before=lists(desktop);desktop_menu(desktop);assert counter[0]==0
    desktop.locator('#wlCap50Once').click();expect(desktop.locator('#wlCap50Once')).to_be_enabled(timeout=30000);assert lists(desktop)==before and counter[0]==1
    desktop.locator('#wlCap50Once').click();report(desktop);check(desktop,before);assert counter[0]==2
    desktop.reload();desktop.wait_for_function('window.__pcMobBridge');check(desktop,before);assert counter[0]==2
    desktop_menu(desktop);expect(desktop.locator('#wlCap50Once')).to_have_count(0)
    # Deleting the normal list never causes automatic re-creation.
    desktop.locator(f'#wlDD [data-watch-action="delete"][data-watch-id="{ID}"]').click()
    desktop.locator('#wlDeletePopup [data-watch-action="confirm"]').click();expect(desktop.locator(f'#wlDD [data-watch-id="{ID}"]')).to_have_count(0)
    desktop.reload();desktop.wait_for_function('window.__pcMobBridge');assert lists(desktop)==before and counter[0]==2
    desktop_menu(desktop);expect(desktop.locator('#wlCap50Once')).to_have_count(0)
    desktop.context.close();print('PASS desktop explicit once, invalid ranking retry, rank ordering, untouched favorites, delete and reload without reseed',ENGINE,flush=True)
    counter=[0];mobile=configure(b.new_page(**p.devices['iPhone 13'],locale='tr-TR',service_workers='block'),counter);start(mobile);before,pairs=mobile_seed(mobile,counter)
    mobile.reload();mobile.wait_for_function('window.__pcMobBridge');check(mobile,before,pairs);assert counter[0]==1
    mobile.locator('#pcMobSymBtn').tap();expect(mobile.locator('[data-mh-cap50]')).to_have_count(0)
    mobile.context.close();print('PASS mobile one-click ordinary list, manual swipe-delete, manual add, reload without rank refresh',ENGINE,flush=True)
    if os.getenv('PUSULA_CAP_ACCOUNT_TEST')=='1':
        spec=importlib.util.spec_from_file_location('accounts_browser',Path(__file__).resolve().parents[1]/'accounts/browser.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);m.URL=URL
        handle,password='cap_'+secrets.token_hex(5),secrets.token_urlsafe(24);desk_count=[0];phone_count=[0]
        desk=configure(b.new_page(viewport={'width':1366,'height':900},locale='tr-TR',service_workers='block'),desk_count);desk.on('dialog',lambda d:d.accept());m.instrument_chart(desk);desk.goto(URL);m.open_profile(desk);m.authenticate(desk,handle,password,register=True)
        with desk.expect_navigation(wait_until='domcontentloaded'):desk.locator('[data-cloud-sync=seed]').click()
        desk.wait_for_function('window.PusulaAccountWorkspace?.signedWorkspace()');original=lists(desk)
        phone=configure(b.new_page(**p.devices['iPhone 13'],locale='tr-TR',service_workers='block'),phone_count);phone.goto(URL+'?hesap=giris');phone.fill('[name=handle]',handle);phone.fill('#accountLoginPassword',password)
        with phone.expect_navigation(wait_until='domcontentloaded'):phone.tap('[data-account-form=login] button[type=submit]')
        phone.wait_for_function('window.PusulaAccountWorkspace?.signedWorkspace()');before,pairs=mobile_seed(phone,phone_count);assert before==original
        phone.wait_for_function('!PusulaAccountWorkspace.dirty()',timeout=30000)
        desk.wait_for_function('([id,pairs])=>JSON.stringify(workspaceTest.state.favLists.find(l=>l.id===id)?.pairs)===JSON.stringify(pairs)',arg=[ID,pairs],timeout=30000)
        check(desk,original,pairs);assert desk_count[0]==0 and phone_count[0]==1
        desk.reload();desk.wait_for_function('window.PusulaAccountWorkspace?.signedWorkspace()');check(desk,original,pairs);assert desk_count[0]==0
        phone.context.close();desk.context.close();print('PASS signed mobile one-off creation and manual changes sync to desktop without any desktop rank fetch',ENGINE,flush=True)
    b.close()

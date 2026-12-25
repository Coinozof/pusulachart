"""One explicit ranked snapshot, ordinary editable favorites, no autonomous refresh."""
import os,re,secrets,importlib.util,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
ENGINE=os.getenv('PUSULA_TEST_BROWSER','chromium')
DEFAULT_ID='fl_kripto'
CLASSIC_ID='fl_classic'
OLD=['OLD'+str(i).zfill(2) for i in range(1,30)]
CLASSIC=[{'id':'fl_unrelated','name':'Diğer Liste','pairs':['ASELS.IS']},{'id':CLASSIC_ID,'name':'Favoriler','pairs':['BTCUSDT','BTCUSDT.P','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','HUMAUSDT']+[s+'USDT.P' for s in OLD]}]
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
    futures=[entry(s,True) for i,s in enumerate(keys,1) if i not in {3,5,6,10,50}]+[entry('1000PC10',True)]+[entry(s,True) for s in OLD]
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
def lists(page):return page.evaluate('()=>Object.fromEntries(__pcIctHost().favLists.map(l=>[l.id,{name:l.name,pairs:l.pairs}]))')
def fixture(page,rows,active=None):
    state={'favLists':rows,'watchActiveId':active,'watchSections':{CLASSIC_ID:[{'id':'sec_seed','name':'Korunan bölüm','offset':2}]}}
    page.add_init_script("if(!localStorage.getItem('pusula_terminal_v5'))localStorage.setItem('pusula_terminal_v5',"+json.dumps(json.dumps(state))+");")
def persisted(page):return page.evaluate("()=>JSON.parse(localStorage.getItem('pusula_terminal_v5'))")
def report(page,target,added,already):
    box=page.locator('#marketCapSeedReport');expect(box).to_be_visible(timeout=30000)
    expect(box).to_contain_text('44 USDⓈ-M vadeli + 2 Spot = 46 doğrulanmış parite');expect(box).to_contain_text(target+' · İlk 50 eklendi');expect(box).to_contain_text(f'{added} yeni parite eklendi, {already} parite zaten listede');expect(box).to_contain_text('Alfa V2 ve toplu bot başlatma 20');expect(box.locator('li')).to_have_count(4)
    for rank,sym in [(3,'USDT'),(6,'MISSING'),(9,'DUP'),(50,'DUP')]:expect(box.locator('li').filter(has_text=f'#{rank} {sym}')).to_have_count(1)
    box.locator('#marketCapSeedDone').click();expect(box).to_have_count(0)
def desktop_menu(page):
    if not page.locator('#card-watch').is_visible():page.locator('#btnWatch').click()
    if page.locator('#wlBtnLists').is_visible():page.locator('#wlBtnLists').click()
    elif page.locator('#wlFavorites').is_visible():page.locator('#wlFavorites').click()
    else:page.locator('#wlColsBtn').click();page.locator('#wlDD [data-watch-menu=lists]').click()
    expect(page.locator('#wlDD')).to_be_visible()
def appended(before,target):
    old=before.get(target,{'pairs':[]})['pairs']
    return old+[x for x in expected if x not in old]

def check(page,before,target,pairs=None):
    now=lists(page);wanted={**before,target:{'name':before.get(target,{'name':'Favoriler'})['name'],'pairs':appended(before,target) if pairs is None else pairs}}
    assert now==wanted,(now,wanted)
    assert not any(x['name']=='Market Cap İlk 50' for x in now.values())
def check_bot_lists(page,target,mobile=False):
    page.locator('#pcMobRadarBtn' if mobile else '#workspaceRail [data-dock=scan]').click()
    page.locator('#scAlfaBotBtn').click()
    select=page.locator('#alfaPa2List');expect(select).to_be_visible()
    select.select_option('fl:'+target)
    expect(select).to_have_value('fl:'+target)
    page.locator('#scAlfaBotBtn').click()
    page.locator('#scIctBotBtn').click()
    select=page.locator('#ictList');expect(select).to_be_visible();select.select_option('fl:'+target)
    expect(select).to_have_value('fl:'+target);page.locator('#scIctBotBtn').click()
    page.locator('#starSettings').click()
    select=page.locator('#starList');expect(select).to_be_visible();select.select_option('fl:'+target);expect(select).to_have_value('fl:'+target)
    page.locator('#starSettings').click()
    page.locator('#scAvwap3xPerfBtn').click()
    select=page.locator('#scAvwap3xgList');expect(select).to_be_visible();select.select_option(target);expect(select).to_have_value(target)
    page.locator('#scAvwap3xPerfBtn').click()
    page.locator('#scCzfMtfPerfBtn').click()
    select=page.locator('#czfMtfRadarRow .radar-row-list');expect(select).to_be_visible();select.select_option(target);expect(select).to_have_value(target)
    page.locator('#scCzfMtfPerfBtn').click()
    # Existing source is the actual selected list, and bot limit remains explicit.
    size=page.evaluate("""id=>{const h=__pcIctHost();try{return PusulaBotScope.resolve(h,'fl:'+id,{max:20}).length;}catch(e){return e.message;}}""",target)
    assert '20 parite/oturum' in size,size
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

def mobile_seed(page,counter,target=DEFAULT_ID):
    before=lists(page);assert counter[0]==0
    page.locator('#pcMobSymBtn').tap();expect(page.locator('#pcMobHome')).to_be_visible()
    page.locator('#pcMobHomeCats [data-mhcat="fl:'+target+'"]').tap()
    action=page.locator('[data-mh-cap50]');expect(action).to_contain_text(before[target]['name']);expect(action).to_have_attribute('data-cap-target',target)
    action.tap();pairs=appended(before,target);add=len(pairs)-len(before[target]['pairs']);report(page,before[target]['name'],add,len(expected)-add);check(page,before,target,pairs)
    assert len(pairs)>50,len(pairs)
    expect(page.locator('.mh-swipe-row')).to_have_count(len(pairs))
    assert page.locator('.mh-swipe-row').last.get_attribute('data-mhpair')==pairs[-1]
    expect(page.locator('#pcMobHomeCats [data-mhcat="fl:'+target+'"]')).to_have_class(re.compile(r'\bon\b'))
    expect(page.locator('[data-mh-cap50]')).to_have_count(0)
    # A selected ordinary list remains editable above the historical 50-member cap.
    swipe_remove(page,'BTCUSDT.P');pairs=[x for x in pairs if x!='BTCUSDT.P'];check(page,before,target,pairs)
    if len(pairs)>60:
        tail=pairs[-1];swipe_remove(page,tail);pairs=pairs[:-1];check(page,before,target,pairs)
    page.locator('#pcMobHomeSearch').fill('AFTER');row=page.locator('#pcMobSymbolSearchResults .mh-search-result').filter(has=page.get_by_text('AFTERUSDT.P',exact=True));expect(row).to_be_visible(timeout=20000);row.locator('.mh-search-add').tap();expect(row.locator('.mh-search-add')).to_be_disabled()
    pairs=[*pairs,'AFTERUSDT.P'];check(page,before,target,pairs)
    page.locator('#pcMobHomeSearch').fill('');assert counter[0]==1
    page.locator('#pcMobMiniBar').tap();check_bot_lists(page,target,True)
    return before,pairs

with sync_playwright() as p:
    b=p.webkit.launch() if ENGINE=='webkit' else p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
    counter=[0];desktop=configure(b.new_page(viewport={'width':1366,'height':900},locale='tr-TR',service_workers='block'),counter,True);fixture(desktop,CLASSIC);start(desktop)
    before=lists(desktop);desktop_menu(desktop);assert counter[0]==0
    action=desktop.locator('#wlCap50Once');expect(action).to_contain_text('Favoriler');expect(action).to_have_attribute('data-cap-target',CLASSIC_ID)
    action.click();expect(action).to_be_enabled(timeout=30000);assert lists(desktop)==before and counter[0]==1
    action.click();report(desktop,'Favoriler',45,1);check(desktop,before,CLASSIC_ID);assert counter[0]==2
    assert len(lists(desktop)[CLASSIC_ID]['pairs'])==81
    assert persisted(desktop)['watchActiveId'] is None and persisted(desktop)['watchSections'][CLASSIC_ID]==[{'id':'sec_seed','name':'Korunan bölüm','offset':2}]
    check_bot_lists(desktop,CLASSIC_ID)
    desktop.reload();desktop.wait_for_function('window.__pcMobBridge');check(desktop,before,CLASSIC_ID);assert counter[0]==2
    desktop_menu(desktop);expect(desktop.locator('#wlCap50Once')).to_have_count(0)
    # Removing the edited ordinary list never creates a separate replacement or runs the seed again.
    desktop.locator(f'#wlDD [data-watch-action="delete"][data-watch-id="{CLASSIC_ID}"]').click()
    desktop.locator('#wlDeletePopup [data-watch-action="confirm"]').click();expect(desktop.locator(f'#wlDD [data-watch-id="{CLASSIC_ID}"]')).to_have_count(0)
    desktop.reload();desktop.wait_for_function('window.__pcMobBridge');assert lists(desktop)=={k:v for k,v in before.items() if k!=CLASSIC_ID} and counter[0]==2
    desktop_menu(desktop);expect(desktop.locator('#wlCap50Once')).to_have_count(0)
    desktop.context.close();print('PASS desktop explicit once, target existing classic list, dedupe, >50 capacity, preserved order/sections/selection, actual bot selectors, deletion and reload',ENGINE,flush=True)
    counter=[0];empty=configure(b.new_page(viewport={'width':1366,'height':900},locale='tr-TR',service_workers='block'),counter);fixture(empty,[]);start(empty);assert lists(empty)=={};desktop_menu(empty)
    empty.locator('#wlCap50Once').click();report(empty,'Favoriler',46,0)
    found=lists(empty);assert len(found)==1 and next(iter(found.values()))=={'name':'Favoriler','pairs':expected},found
    check_bot_lists(empty,next(iter(found)))
    empty.context.close();print('PASS no existing favorites creates only ordinary Favoriler',ENGINE,flush=True)
    counter=[0];mobile=configure(b.new_page(**p.devices['iPhone 13'],locale='tr-TR',service_workers='block'),counter);fixture(mobile,CLASSIC,'fl_unrelated');start(mobile);before,pairs=mobile_seed(mobile,counter,CLASSIC_ID)
    mobile.reload();mobile.wait_for_function('window.__pcMobBridge');check(mobile,before,CLASSIC_ID,pairs);assert counter[0]==1
    mobile.locator('#pcMobSymBtn').tap();expect(mobile.locator('[data-mh-cap50]')).to_have_count(0)
    mobile.context.close();print('PASS mobile existing explicitly selected classic list, manual swipe-delete and manual add above 50, bot list options, reload without rank refresh',ENGINE,flush=True)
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
        desk.wait_for_function('([id,pairs])=>JSON.stringify(workspaceTest.state.favLists.find(l=>l.id===id)?.pairs)===JSON.stringify(pairs)',arg=[DEFAULT_ID,pairs],timeout=30000)
        check(desk,original,DEFAULT_ID,pairs);assert desk_count[0]==0 and phone_count[0]==1
        desk.reload();desk.wait_for_function('window.PusulaAccountWorkspace?.signedWorkspace()');check(desk,original,DEFAULT_ID,pairs);assert desk_count[0]==0
        check_bot_lists(desk,DEFAULT_ID)
        phone.context.close();desk.context.close();print('PASS signed mobile one-off append and manual changes sync to desktop existing list and bot selectors without re-fetch',ENGINE,flush=True)
    b.close()

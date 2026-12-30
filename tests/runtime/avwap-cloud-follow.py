"""Two real local account sessions: existing AVWAP card, phone shared server status and remote stop.
Market data is blocked; no real orders or production account records are used.
"""
import os,runpy,secrets
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[2]
a=runpy.run_path(str(root/'tests/accounts/browser.py'));URL=a['URL']
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
    # Deterministic UI fixture; the real service is separately tested with
    # Miniflare and two authenticated tokens, including duplicate start rejection.
    pilot={'session':None,'starts':0}
    def spot_fixture(route):
        x=route.request.post_data_json
        assert route.request.headers.get('authorization','').startswith('Bearer ')
        assert x['market']=='KRAKEN_SPOT_PAPER'
        if x['action']=='start':
            assert x['config']['symbols']==['BTCUSDT'] and x['config']['policy']['leverage']==1 and x['config']['policy']['frame']=='30m'
            pilot['starts']+=1
            pilot['session']={'state':'running','market':'KRAKEN_SPOT_PAPER','config':x['config'],'startedAt':1234,'policy':x['config']['policy'],'frame':'30m','polls':1,'lastClosedAt':1234,'history':[
              {'id':'cl1','status':'open','side':'LONG','symbol':'BTCUSDT','frame':'30m','entryAt':1,'entry':100,'qty':1,'sym':'BTCUSDT','tf':'30m','quote':'USDT','source':'ai_sim','botTag':'AVWAP-3XG','testExchange':'kraken','cloudPaper':True,'pnl':0},
              {'id':'cl2','status':'closed','side':'SHORT','symbol':'BTCUSDT','frame':'30m','entryAt':1,'exitAt':2,'t':2,'entry':100,'exit':88,'qty':1,'sym':'BTCUSDT','tf':'30m','quote':'USDT','source':'ai_sim','botTag':'AVWAP-3XG','testExchange':'kraken','cloudPaper':True,'pnl':12}],
              'cash':1012,'equity':1014,'polls':2,'lastCheckedAt':1,'lastClosedAt':1}
        elif x['action'] in ('stop','close'):
            assert pilot['session'] is not None
            pilot['session']['state']='paused'
        route.fulfill(json={'session':pilot['session'],'archives':[]})
    def setup(page):
        # The localhost fixture uses the opt-in flag for the production bot cards.
        # Keep the genuine URL mode across account navigation/reload.
        page.add_init_script("""(()=>{const u=new URL(location.href);if(u.searchParams.get('botCardV3')!=='preview'){u.searchParams.set('botCardV3','preview');}u.searchParams.set('avwapCloudV1','preview');history.replaceState(history.state,'',u.href);})()""")
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket('**/*',lambda ws:None)
        page.route('**/v1/avwap-paper',spot_fixture)
        page.set_default_timeout(30000)
    desktop=browser.new_page(viewport={'width':1366,'height':850},locale='tr-TR',service_workers='block')
    setup(desktop);desktop.goto(URL+'?botCardV3=preview');a['open_profile'](desktop)
    handle,password='avwapfollow_'+secrets.token_hex(4),secrets.token_urlsafe(24)
    a['authenticate'](desktop,handle,password,register=True)
    with desktop.expect_navigation(wait_until='domcontentloaded'):
        desktop.locator('[data-cloud-sync=follow]').click()
    desktop.wait_for_function('accountWorkspace.signedWorkspace()')
    owner=desktop.evaluate('__pcPaperContext().owner')
    assert desktop.evaluate("(id)=>localStorage.getItem('pusula.account.cloud-follow.v1.'+id)",owner)=='1'
    ctx=browser.new_context(**p.devices['iPhone 13'],locale='tr-TR',service_workers='block')
    phone=ctx.new_page();setup(phone);phone.goto(URL+'?hesap=giris&botCardV3=preview')
    phone.fill('[data-account-form=login] [name=handle]',handle);phone.fill('#accountLoginPassword',password)
    with phone.expect_navigation(wait_until='domcontentloaded'):
        phone.tap('[data-account-form=login] button[type=submit]')
    phone.wait_for_function("accountWorkspace.signedWorkspace()&&__pcPaperContext().owner",timeout=60000)
    a['open_profile'](phone)
    phone.locator('[data-cloud-sync=follow]').tap()
    expect(phone.locator('[data-cloud-sync=follow]')).to_have_text('Buluta bağlı · otomatik')
    assert phone.evaluate("(id)=>localStorage.getItem('pusula.account.cloud-follow.v1.'+id)",owner)=='1'
    # Profile hides the footer by design; use its visible header close action.
    if phone.locator('#chartSetModal').evaluate('(el)=>el.open'):
        phone.locator('#chartSetClose').tap()
    expect(phone.locator('#chartSetModal')).not_to_be_visible()
    # Real standard RBB card, one cloud session, no second card or local runner.
    desktop.bring_to_front()
    if desktop.locator('#chartSetModal').evaluate('(el)=>el.open'):
        desktop.locator('#chartSetClose').click()
    desktop.locator('#workspaceRail [data-dock=scan]').click()
    desktop.wait_for_function("!!document.getElementById('scAvwap3xPerfPanel')")
    desktop.evaluate("()=>{const old=window.__pcIctHost;window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},syms:[{s:'BTCUSDT.P',ex:'bnf'}],favLists:[]})}")
    assert desktop.locator('[data-radar-bot="AVWAP-3X"]').count()==1
    expect(desktop.locator('[data-radar-bot="AVWAP-3X"] .radar-bot-name')).to_contain_text('AVWAP-3XG')
    desktop.locator('[data-radar-bot="AVWAP-3X"] .research-bot-settings').click()
    card=desktop.locator('[data-unified-bot=avwap]');expect(card).to_be_visible()
    card.locator('[data-field=scope]').select_option('current')
    card.locator('[data-field=frame]').select_option('30m')
    card.locator('[data-field=strategy]').select_option('protected')
    card.locator('[data-field=leverage]').select_option('1')
    card.locator('[data-field=allocation]').select_option('percent')
    card.locator('[data-field=amount]').fill('10')
    card.get_by_role('button',name='KAYDET',exact=True).click()
    card.get_by_role('button',name='BOTU BAŞLAT').click()
    expect(desktop.locator('[data-avwap-cloud-status]')).to_contain_text('Bulut Botu: Çalışıyor',timeout=40000)
    phone.bring_to_front();phone.locator('#pcMobRadarBtn').tap()
    expect(phone.locator('[data-avwap-cloud-status]')).to_contain_text('Bulut Botu: Çalışıyor',timeout=40000)
    assert phone.locator('[data-radar-bot="AVWAP-3X"]').count()==1
    expect(phone.locator('[data-radar-bot="AVWAP-3X"] [data-summary-action=radar]')).to_have_attribute('data-phase','active')
    assert pilot['starts']==1
    assert not desktop.evaluate("!!window.__pcNativeBotCardBridge.session('avwap').legacy")
    assert not phone.evaluate("!!window.__pcNativeBotCardBridge.session('avwap').legacy")
    phone.locator('[data-radar-bot="AVWAP-3X"] .research-bot-settings').tap()
    q=phone.locator('[data-unified-bot=avwap]')
    expect(q.locator('[data-field=frame]')).to_have_value('30m')
    expect(q.get_by_role('button',name='BOTU BAŞLAT')).to_be_disabled()
    expect(q.get_by_role('button',name='BOTU DURDUR')).to_be_enabled()
    expect(phone.locator('[data-radar-bot="AVWAP-3X"] .pc-premium-long .pc-premium-val')).to_have_text('1')
    phone.close();phone=ctx.new_page();setup(phone);phone.goto(URL+'?botCardV3=preview')
    phone.wait_for_function("typeof __pcPaperContext==='function'&&accountWorkspace.signedWorkspace()&&!!document.getElementById('scAvwap3xPerfPanel')",timeout=60000)
    phone.locator('#pcMobRadarBtn').tap();phone.locator('[data-radar-bot="AVWAP-3X"] .research-bot-settings').tap()
    q=phone.locator('[data-unified-bot=avwap]')
    expect(q.get_by_role('button',name='BOTU DURDUR')).to_be_enabled(timeout=30000)
    q.get_by_role('button',name='BOTU DURDUR').click()
    expect(phone.locator('[data-avwap-cloud-status]')).to_contain_text('Bulut Botu: Durdu',timeout=45000)
    desktop.bring_to_front()
    expect(desktop.locator('[data-avwap-cloud-status]')).to_contain_text('Bulut Botu: Durdu',timeout=45000)
    assert pilot['starts']==1
    desktop.locator('#btnJournal').click();desktop.locator('[data-j-view=backtest]').click()
    expect(desktop.locator('#j-list')).to_contain_text('Bulut Botu · Kraken Spot')
    desktop.locator('#j-test-device').select_option('cloud')
    expect(desktop.locator('#j-list tbody tr').filter(has_text='BTCUSDT')).to_have_count(2)
    assert desktop.locator('#j-list [data-jdel]').count()==0
    print('PASS existing AVWAP card; mobile cold restart, shared stop and read-only journal',flush=True)
    ctx.close();desktop.context.close();browser.close()

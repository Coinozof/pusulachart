"""Two real local account sessions: one-click cloud follow, phone REV status,
automatic conflict resolution, and cold mobile restart without a second runner.
Market data is blocked; no real orders or production account records are used.
"""
import os,runpy,secrets,zipfile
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
            assert x['symbol']=='BTCUSDT' and x['policy']['leverage']==1 and x['frame']=='30m'
            pilot['starts']+=1
            pilot['session']={'state':'running','market':'KRAKEN_SPOT_PAPER','symbol':'BTCUSDT','frame':x['frame'],'startedAt':1234,'policy':x['policy'],'history':[
              {'id':'cl1','status':'open','side':'LONG','symbol':'BTCUSDT','frame':'30m','entryAt':1,'entry':100,'qty':1,'initialQty':1,'pnl':0,'t':1,'botTag':'REV-CZF'},
              {'id':'cl2','status':'closed','side':'SHORT','symbol':'BTCUSDT','frame':'30m','entryAt':1,'exitAt':2,'t':2,'entry':100,'exit':88,'qty':0,'initialQty':1,'pnl':12,'botTag':'REV-CZF'}],
              'cash':1012,'equity':1014,'unrealized':2,'lastQuote':{'price':102},'polls':2,'lastCheckedAt':1,'lastClosedAt':1}
        elif x['action'] in ('stop','close'):
            assert pilot['session'] is not None
            pilot['session']['state']='paused'
        route.fulfill(json={'session':pilot['session']})
    def setup(page):
        # The localhost fixture uses the opt-in flag for the production bot cards.
        # Keep the genuine URL mode across account navigation/reload.
        page.add_init_script("""(()=>{const u=new URL(location.href);if(u.searchParams.get('botCardV3')!=='preview'){u.searchParams.set('botCardV3','preview');history.replaceState(history.state,'',u.href);}})()""")
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket('**/*',lambda ws:None)
        page.route('**/v1/spot-paper',spot_fixture)
        page.set_default_timeout(30000)
    desktop=browser.new_page(viewport={'width':1366,'height':850},locale='tr-TR',service_workers='block')
    setup(desktop);desktop.goto(URL+'?botCardV3=preview');a['open_profile'](desktop)
    handle,password='revfollow_'+secrets.token_hex(4),secrets.token_urlsafe(24)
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
    desktop.wait_for_function("!!document.getElementById('revBotCard')")
    desktop.evaluate("()=>{const old=window.__pcIctHost;window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},syms:[{s:'BTCUSDT.P',ex:'bnf'}],favLists:[]})}")
    assert desktop.locator('#revCloudBotCard').count()==0
    expect(desktop.locator('#revBotCard .radar-bot-name')).to_have_text('RBB Bot')
    desktop.locator('#revSettings').click()
    card=desktop.locator('[data-unified-bot=rev]');expect(card).to_be_visible()
    card.locator('[data-field=scope]').select_option('current')
    card.locator('[data-field=frame]').select_option('30m')
    card.locator('[data-field=strategy]').select_option('rev75')
    card.locator('[data-field=leverage]').select_option('1')
    card.locator('[data-field=allocation]').select_option('percent')
    card.locator('[data-field=amount]').fill('100')
    card.get_by_role('button',name='KAYDET',exact=True).click()
    card.get_by_role('button',name='BOTU BAŞLAT').click()
    expect(desktop.locator('#revDeviceStatus')).to_contain_text('Bulut Botu: Çalışıyor',timeout=40000)
    # Test Et and Excel read the existing Kraken session, not a local trade copy.
    def journal(page, export=False):
        page.locator('#j-test-device').select_option('cloud')
        scan=page.locator('#j-list [data-jflt=scan]')
        expect(scan.locator('option[value="REV-CZF"],option[value="RBB-CZF"]')).to_have_count(0)
        expect(scan.locator('option[value=RBB]')).to_have_count(1)
        scan.select_option('RBB')
        rows=page.locator('#j-list tbody tr')
        expect(rows).to_have_count(2)
        expect(rows.first).to_contain_text('RBB · Bulut Botu · Kraken Spot')
        expect(rows.first.locator('td').nth(3)).to_have_text('AL')
        expect(rows.last.locator('td').nth(3)).to_have_text('SAT')
        expect(page.locator('#jMcOpen .j-mc-val')).to_have_text('1')
        expect(page.locator('#jMcClosed .j-mc-val')).to_have_text('1')
        expect(page.locator('#jMcPnl .j-mc-val')).to_have_text('+$14.00')
        expect(page.locator('#j-list [data-jdel]')).to_have_count(0)
        page.locator('#j-list [data-jflt=side]').select_option(label='SAT')
        expect(rows).to_have_count(1)
        if export:
            with page.expect_download() as saved:
                page.locator('#j-export-xlsx').click()
            with zipfile.ZipFile(saved.value.path()) as sheet:
                xml=sheet.read('xl/worksheets/sheet1.xml').decode()
                assert 'Test Et · RBB · Bulut Botu · Kraken Spot' in xml and '>SAT<' in xml
                assert 'LONG' not in xml and 'SHORT' not in xml and '>AL<' not in xml and 'REV-CZF' not in xml and 'RBB-CZF' not in xml
        page.locator('#j-list [data-jflt=side]').select_option('')
        expect(rows).to_have_count(2)
        assert page.evaluate("!(accountWorkspace.readTestJournal()||[]).some(r=>r.cloudPaper)")
        print('PASS RBB journal / cloud filters / read-only'+(' / filtered XLSX' if export else ''),flush=True)
    desktop.locator('#btnJournal').click()
    desktop.locator('[data-j-view=backtest]').click()
    journal(desktop,True)
    desktop.locator('#workspaceRail [data-dock=scan]').click()
    phone.bring_to_front();phone.locator('#pcMobRadarBtn').tap()
    expect(phone.locator('#revDeviceStatus')).to_contain_text('Bulut Botu: Çalışıyor',timeout=40000)
    assert phone.locator('#revCloudBotCard').count()==0
    expect(phone.locator('#revBotCard [data-summary-action=radar]')).to_have_attribute('data-phase','active')
    assert pilot['starts']==1
    assert not desktop.evaluate("PusulaPaperRuntime.create('rev-czf').wasActive()")
    assert not phone.evaluate("PusulaPaperRuntime.create('rev-czf').wasActive()")
    phone.locator('#revSettings').tap()
    q=phone.locator('[data-unified-bot=rev]')
    expect(q.locator('[data-field=frame]')).to_have_value('30m')
    expect(q.get_by_role('button',name='BOTU BAŞLAT')).to_be_disabled()
    expect(q.get_by_role('button',name='BOTU DURDUR')).to_be_enabled()
    expect(phone.locator('#revBotCard .pc-premium-long .pc-premium-val')).to_have_text('1')
    # A third signed browser must read the same server bot even while chart sync fails.
    retry=browser.new_page(viewport={'width':1366,'height':850},locale='tr-TR',service_workers='block')
    setup(retry);blocked_get={'value':True}
    def block_profile(route):
        v=route.request.post_data_json
        if blocked_get['value'] and v.get('action')=='workspaceGet':route.abort()
        else:route.continue_()
    retry.route('**/v1/account/workspace',block_profile)
    retry.goto(URL+'?hesap=giris&botCardV3=preview')
    retry.fill('[data-account-form=login] [name=handle]',handle);retry.fill('#accountLoginPassword',password)
    retry.click('[data-account-form=login] button[type=submit]')
    retry.wait_for_function("typeof accountWorkspace!=='undefined'&&!!accountWorkspace.paperOwner()&&accountWorkspace.readTestJournal()!==null",timeout=60000)
    assert not retry.evaluate('accountWorkspace.signedWorkspace()')
    if retry.locator('#chartSetModal').evaluate('(el)=>el.open'):retry.locator('#chartSetClose').click()
    retry.locator('#workspaceRail [data-dock=scan]').click()
    expect(retry.locator('#revDeviceStatus')).to_contain_text('Bulut Botu: Çalışıyor',timeout=45000)
    assert not retry.evaluate("PusulaPaperRuntime.create('rev-czf').wasActive()")
    blocked_get['value']=False
    retry.wait_for_function("typeof accountWorkspace!=='undefined'&&accountWorkspace.signedWorkspace()",timeout=65000)
    retry.context.close()
    # On a fresh phone page use the visible production ring before opening Radar.
    phone.close();phone=ctx.new_page();setup(phone);phone.goto(URL+'?botCardV3=preview&mobile-ring=1')
    phone.wait_for_function("typeof accountWorkspace!=='undefined'&&accountWorkspace.signedWorkspace()")
    phone.locator('#pcMobRingLaunch').tap()
    phone.locator('[data-ring-group=trade]').tap()
    phone.locator('[data-ring-action=trade-journal]').tap()
    journal(phone)
    # Cold iPhone page, cloud not second local copy.
    phone.close();phone=ctx.new_page();setup(phone);phone.goto(URL+'?botCardV3=preview')
    phone.wait_for_function("typeof __pcPaperContext==='function'&&accountWorkspace.signedWorkspace()&&!!document.getElementById('revBotCard')",timeout=60000)
    assert phone.evaluate("(id)=>localStorage.getItem('pusula.account.cloud-follow.v1.'+id)",owner)=='1'
    phone.locator('#pcMobRadarBtn').tap();phone.locator('#revSettings').tap()
    q=phone.locator('[data-unified-bot=rev]')
    expect(q.get_by_role('button',name='BOTU DURDUR')).to_be_enabled(timeout=30000)
    q.get_by_role('button',name='BOTU DURDUR').click()
    expect(phone.locator('#revDeviceStatus')).to_contain_text('Bulut Botu: Durdu',timeout=45000)
    desktop.bring_to_front()
    expect(desktop.locator('#revDeviceStatus')).to_contain_text('Bulut Botu: Durdu',timeout=45000)
    assert pilot['starts']==1
    print('PASS one standard RBB card; desktop start, cold mobile status, remote stop, no local duplicate',flush=True)
    # Simultaneous edits: separate fields survive and a directly conflicting
    # field follows the confirmed cloud version, preserving the local alternative.
    key='pusulachart_scan_col_widths_v2'
    desktop.evaluate("(k)=>accountWorkspace.storage.setItem(k,JSON.stringify({shared:0}))",key)
    # Workspace changes may legitimately trigger a full navigation. Wait for
    # the new authenticated workspace, rather than throwing while its JS loads.
    phone.wait_for_function("(k)=>typeof accountWorkspace!=='undefined'&&accountWorkspace.signedWorkspace()&&JSON.parse(accountWorkspace.storage.getItem(k)||'{}').shared===0",arg=key,timeout=60000)
    blocked={'value':True}
    def desktop_route(route):
        if blocked['value'] and route.request.method=='POST' and route.request.post_data_json.get('action')=='workspaceSave':
            route.abort()
        else:route.continue_()
    desktop.route('**/v1/account/workspace',desktop_route)
    desktop.evaluate("(k)=>accountWorkspace.storage.setItem(k,JSON.stringify({shared:11,desktopOnly:9}))",key)
    phone.evaluate("(k)=>accountWorkspace.storage.setItem(k,JSON.stringify({shared:22,phoneOnly:7}))",key)
    phone.wait_for_function("(k)=>typeof accountWorkspace!=='undefined'&&accountWorkspace.signedWorkspace()&&JSON.parse(accountWorkspace.storage.getItem(k)||'{}').shared===22&&accountWorkspace.dirty()===false",arg=key,timeout=40000)
    blocked['value']=False
    desktop.wait_for_function("(k)=>{if(typeof accountWorkspace==='undefined'||!accountWorkspace.signedWorkspace())return false;const x=JSON.parse(accountWorkspace.storage.getItem(k)||'{}');return x.shared===22&&x.phoneOnly===7&&x.desktopOnly===9}",arg=key,timeout=90000)
    phone.wait_for_function("(k)=>typeof accountWorkspace!=='undefined'&&accountWorkspace.signedWorkspace()&&JSON.parse(accountWorkspace.storage.getItem(k)||'{}').desktopOnly===9",arg=key,timeout=90000)
    assert desktop.evaluate("(id)=>Object.keys(localStorage).some(k=>k.startsWith('pusula.account.cloud-recovery.v1.'+id+'.'))",owner)
    print('PASS automatic cloud conflict reconciliation, nonconflicting changes and recovery copy preserved',flush=True)
    ctx.close();desktop.context.close();browser.close()

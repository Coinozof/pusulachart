"""Two real local account sessions: one-click cloud follow, phone REV status,
automatic conflict resolution, and cold mobile restart without a second runner.
Market data is blocked; no real orders or production account records are used.
"""
import os,runpy,secrets
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[2]
a=runpy.run_path(str(root/'tests/accounts/browser.py'));URL=a['URL']
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
    def setup(page):
        # The localhost fixture uses the opt-in flag for the production bot cards.
        # Keep the genuine URL mode across account navigation/reload.
        page.add_init_script("""(()=>{const u=new URL(location.href);if(u.searchParams.get('botCardV3')!=='preview'){u.searchParams.set('botCardV3','preview');history.replaceState(history.state,'',u.href);}})()""")
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket('**/*',lambda ws:None)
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
    # Run the actual normal REV motor from iPhone, with only its public market host
    # fixture constrained to a single pair; no simulated order or candle is forced.
    phone.wait_for_function("!!document.getElementById('revBotCard')")
    phone.evaluate("""()=>{const old=window.__pcIctHost;window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},syms:[{s:'BTCUSDT.P',ex:'bnf'}],favLists:[]})}""")
    phone.locator('#pcMobRadarBtn').tap();phone.locator('#revSettings').tap()
    card=phone.locator('[data-unified-bot=rev]');expect(card).to_be_visible()
    card.locator('[data-field=scope]').select_option('current')
    card.locator('[data-field=frame]').select_option('1d')
    card.locator('[data-field=strategy]').select_option('rev75')
    card.locator('[data-field=leverage]').select_option('1')
    card.locator('[data-field=allocation]').select_option('percent')
    card.locator('[data-field=amount]').fill('100')
    card.get_by_role('button',name='KAYDET',exact=True).click()
    card.get_by_role('button',name='BOTU BAŞLAT').click()
    expect(card.get_by_role('button',name='BOTU DURDUR')).to_be_enabled()
    desktop.locator('#workspaceRail [data-dock=scan]').click()
    expect(desktop.locator('#revDeviceStatus [data-rev-device=mobile]')).to_be_visible(timeout=40000)
    expect(desktop.locator('#revDeviceStatus [data-rev-device=mobile]')).to_contain_text('Çalışıyor',timeout=40000)
    expect(desktop.locator('#revDeviceStatus [data-rev-device=mobile]')).to_contain_text('BTCUSDT')
    assert not desktop.evaluate("window.PusulaPaperRuntime.create('rev-czf').wasActive()")
    expect(desktop.locator('#revBotCard [data-summary-action=radar]')).to_have_attribute('data-phase','active')
    print('PASS phone REV visible on desktop without a second engine',flush=True)
    # A separate desktop logs in while the full profile endpoint is failing.
    # The independent REV status and confirmed journal must still work.
    retry=browser.new_page(viewport={'width':1366,'height':850},locale='tr-TR',service_workers='block')
    setup(retry);blocked_get={'value':True}
    def block_profile(route):
        v=route.request.post_data_json
        if blocked_get['value'] and v.get('action')=='workspaceGet':route.abort()
        else:route.continue_()
    retry.route('**/v1/account/workspace',block_profile)
    retry.goto(URL+'?hesap=giris&botCardV3=preview')
    retry.fill('[data-account-form=login] [name=handle]',handle);retry.fill('#accountLoginPassword',password)
    # The full profile request is deliberately blocked, so successful authentication
    # need not navigate. Wait for the verified account and cloud journal instead.
    retry.click('[data-account-form=login] button[type=submit]')
    retry.wait_for_function("typeof accountWorkspace!=='undefined'&&!!accountWorkspace.paperOwner()&&accountWorkspace.readTestJournal()!==null",timeout=60000)
    assert not retry.evaluate('accountWorkspace.signedWorkspace()')
    if retry.locator('#chartSetModal').evaluate('(el)=>el.open'):
        retry.locator('#chartSetClose').click()
    expect(retry.locator('#chartSetModal')).not_to_be_visible()
    retry.locator('#workspaceRail [data-dock=scan]').click()
    expect(retry.locator('#revBotCard')).to_be_visible(timeout=45000)
    expect(retry.locator('#revBotCard [data-summary-action=radar]')).to_have_attribute('data-phase','active',timeout=45000)
    expect(retry.locator('#revDeviceStatus [data-rev-device=mobile]')).to_contain_text('Çalışıyor')
    assert not retry.evaluate("PusulaPaperRuntime.create('rev-czf').wasActive()")
    blocked_get['value']=False
    retry.wait_for_function("typeof accountWorkspace!=='undefined'&&accountWorkspace.signedWorkspace()",timeout=65000)
    print('PASS full-profile fallback reads independent phone REV radar and retries automatically',flush=True)
    retry.context.close()
    # A new phone page has no copied sessionStorage. The same account and
    # cloud-follow preference must reopen automatically.
    phone.close()
    phone=ctx.new_page();setup(phone);phone.goto(URL+'?botCardV3=preview')
    phone.wait_for_function("typeof __pcPaperContext==='function'&&accountWorkspace.signedWorkspace()&&!!document.getElementById('revBotCard')",timeout=60000)
    assert phone.evaluate("(id)=>localStorage.getItem('pusula.account.cloud-follow.v1.'+id)",owner)=='1'
    phone.locator('#pcMobRadarBtn').tap();phone.locator('#revSettings').tap()
    expect(phone.locator('[data-unified-bot=rev]').get_by_role('button',name='BOTU DURDUR')).to_be_enabled(timeout=30000)
    expect(desktop.locator('#revDeviceStatus [data-rev-device=mobile]')).to_contain_text('Çalışıyor',timeout=45000)
    phone.locator('[data-unified-bot=rev]').get_by_role('button',name='BOTU DURDUR').click()
    expect(desktop.locator('#revDeviceStatus [data-rev-device=mobile]')).to_contain_text('Durdu',timeout=45000)
    print('PASS cold phone reopen preserves cloud follow and REV intent; stop reflected on desktop',flush=True)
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

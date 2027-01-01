"""Run against npm run dev:accounts with Python Playwright and Chromium."""
import os
import csv
import json
from pathlib import Path
import re
import secrets
import shutil
from playwright.sync_api import sync_playwright, expect

URL = "http://127.0.0.1:" + str(int(os.getenv("PORT", "8789"))) + "/"


def open_profile(page):
    if page.viewport_size["width"] < 768:
        page.click("#pcMobSettingsBtn")
        page.click("[data-mact=profile]")
    else:
        page.click("#studioProfile")
        page.click("[data-pqm=profileSettings]")
    page.wait_for_selector("#profStudioRoot")


def check_fit(page):
    assert page.evaluate("""() => {
      const pane = document.querySelector('#csScroller');
      return pane.scrollWidth <= pane.clientWidth + 1;
    }""")


def authenticate(page, handle, password, register=False):
    page.wait_for_selector("[data-account-tab=register]")
    if register:
        page.click("[data-account-tab=register]")
        page.fill("[data-account-form] [name=name]", "Deniz")
        page.fill("[data-account-form] [name=confirm]", password)
    page.fill("[data-account-form] [name=handle]", handle)
    page.fill("[data-account-form] [name=password]", password)
    check_fit(page)
    page.click("[data-account-form] button[type=submit]")
    page.wait_for_selector("#accountDevices")
    check_fit(page)
    assert not page.evaluate("""() => localStorage.getItem('pusula_account_session_v1')
        || localStorage.getItem('pusulachart_accounts_v1')""")


def instrument_chart(page, alarm_fixture=False, mtf_fixture=False, radar_visual_fixture=False, native_intent_fixture=False):
    source = (Path(__file__).resolve().parents[2] / "index.html").read_text()
    marker = "accountWorkspace.canApplyAutomatically(()=>"
    index = source.index(marker)
    helpers = """window.workspaceTest={state,account:()=>accountProfile,saveState,rememberDrawingDefaults,makeDrawStyle,
      openRadarControls(){
        setDockPanel('scan',true);
        const side=document.querySelector('#sideWorkspace');
        if (side.contains(document.querySelector('#dock'))) side.querySelector('#sideScanFilters[aria-expanded=false]')?.click();
        for (const button of document.querySelectorAll('#scBotRows .side-bot-toggle[aria-expanded=false]')) button.click();
      },
      binanceEntry,regSym,renderWatchlist,loadMarketSeries,resolveSym,openTvAlarmModal,
      writeChartPreset,chartPresetKey,capturePreset,readChartPresets,CHART_STATE_STORAGE,
      archiveBacktest,sealBacktestReport,readBacktestArchive,backtestReportFormat,backtestEngineVersion,setDockPanel,sharedDashboardRows,activeTimeframe:()=>curTf.k,
      pickSym,setTimeframe,applyTheme,applyDrawings,drawingsOf,readLayoutStore};
"""
    if mtf_fixture:
        helpers += "window.mtfTest={state,pineChartResults,openIndicatorSettings,indicatorSessionActive:()=>!!indicatorSession,openTvAlarmModal};"
    html = source[:index] + helpers + source[index:]
    # Diagnostic names only, no account data, to explain any legacy full reload.
    marker_adapter="accountWorkspace.setLiveAdapter({"
    assert html.count(marker_adapter)==1
    html=html.replace(marker_adapter,"""(()=>{const install=accountWorkspace.setLiveAdapter.bind(accountWorkspace);accountWorkspace.setLiveAdapter=adapter=>install({...adapter,plan(next,current){const result=adapter.plan(next,current);const keys=[...new Set([...Object.keys(next),...Object.keys(current)])].filter(k=>next[k]!==current[k]);const old=JSON.parse(current[CHART_STATE_STORAGE]||'{}'), newer=JSON.parse(next[CHART_STATE_STORAGE]||'{}');const fields=[...new Set([...Object.keys(old),...Object.keys(newer)])].filter(k=>JSON.stringify(old[k])!==JSON.stringify(newer[k]));console.log('PANEL_SYNC_DIAG plan '+JSON.stringify({keys,fields,ok:!!result,snapshot:!!csSnap,drag:!!drag,draft:!!draft,dialogs:[...document.querySelectorAll('dialog[open]')].map(x=>x.id),active:document.activeElement?.id}));return result;},apply(patch){try{return adapter.apply(patch);}catch(err){console.log('PANEL_SYNC_DIAG apply error '+err.message);throw err;}}});})();
accountWorkspace.setLiveAdapter({""",1)
    if radar_visual_fixture:
        visual = """window.testRadarVisual=(key,scanning)=>{
          const row=[...document.querySelectorAll('#scBotRows [data-radar-bot]')].find(e=>e.dataset.radarBot===key);
          const al={id:'visual-fixture',bot:key,active:true};
          const inFlight=key==='CZF MTF'?czfMtfScanning:radarInFlight;
          if(scanning){if(key==='CZF MTF')inFlight.add(al.id);else inFlight.set(al.id,Date.now());}
          else inFlight.delete(al.id);
          reflectBotRadar(row,[al]);
        };"""
        marker = "  function reflectBotRadar(row,alarms) {"
        assert html.count(marker) == 1
        html = html.replace(marker, visual + "\n" + marker)
    if native_intent_fixture:
        marker = "  window.pcSyncDesktopBotRows=syncDesktopBotRows;"
        assert html.count(marker)==1
        html=html.replace(marker,marker+"""window.__nativeAccount='native-resume-fixture';
        accountWorkspace.paperOwner=()=>window.__nativeAccount||null;
        accountWorkspace.signedWorkspace=()=>!!window.__nativeAccount&&window.__nativeWorkspaceReady!==false;
        accountWorkspace.viewer=()=>accountWorkspace.signedWorkspace()&&isPhoneUI();
        window.nativeIntentTest={
          auth(id){window.__nativeAccount=id;window.dispatchEvent(new Event('pusula-paper-account-ready'));},
          workspace(ready){window.__nativeWorkspaceReady=ready;window.dispatchEvent(new Event('pusula-paper-account-ready'));},
          snap(){const snap=r=>r?{id:r.id,createdAt:r.createdAt,entryAfter:r.entryAfter||null,draining:!!r.botDraining,
             account:r.accountId,settings:r.mobileSettings||r.botSetupStrategy,strategy:r.avwap3xCfg||null}:null;
            return {avwap:snap(mobileAvwap),czf:snap(mobileCzf),owner:phoneKey()};},
          stored(){return ['avwap','czf'].map(kind=>readNativeIntent(kind)?.phase||null);},
          visibility(hidden){window.__nativeHidden=hidden;document.dispatchEvent(new Event('visibilitychange'));},
          pick(){return nativePhoneAccount();}
        };""")
    if alarm_fixture:
        marker = "  // Two-Stage Parallel Scanner"
        assert html.count(marker) == 1
        html = html.replace(marker, "  window.testApplyRadarAlarmHits=applyRadarAlarmHits;\n" + marker)
    page.route(re.compile(r"^" + re.escape(URL) + r"(?:\?.*)?$"),
               lambda route: route.fulfill(status=200, content_type="text/html; charset=utf-8", body=html))


def device(browser, width, instrument=False):
    page = browser.new_page(viewport={"width": width, "height": 820}, locale="tr-TR")
    page.set_default_timeout(10000)
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket("**/*", lambda ws: None)
    if instrument:
        instrument_chart(page)
    page.goto(URL)
    open_profile(page)
    return page


def mobile_login(browser, devices, handle, password):
    for name in ("iPhone 13", "Pixel 5"):
        phone = browser.new_page(**devices[name], locale="tr-TR")
        phone.set_default_timeout(10000)
        phone.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
        phone.route_web_socket("**/*", lambda ws: None)
        # A signed-in local profile must never block the cross-device login link.
        phone.add_init_script("""localStorage.setItem('pusulachart_session_v1','local@example.invalid');
            localStorage.setItem('pusulachart_accounts_v1',JSON.stringify([{email:'local@example.invalid',name:'Yerel'}]));""")
        if name == "iPhone 13":
            phone.goto(URL + "?hesap=giris")
        else:
            phone.goto(URL)
            phone.tap("#pcMobSettingsBtn")
            phone.tap("[data-mact=profile]")
            phone.tap("[data-account-tab=login]")
        phone.wait_for_selector("[data-account-form=login]")
        check_fit(phone)
        field = "[data-account-form=login] [name=handle]"
        submit = "[data-account-form=login] [type=submit]"
        phone.fill(field, "local@example.invalid")
        phone.tap(submit)
        phone.wait_for_selector('#accountStatus:has-text("E-posta")')
        phone.fill(field, "  @" + handle.replace("i", "İ" if name == "iPhone 13" else "ı") + " ")
        phone.fill("#accountLoginPassword", password)
        phone.tap("[data-password-toggle]")
        assert phone.get_attribute("#accountLoginPassword", "type") == "text"
        phone.tap(submit)
        phone.wait_for_selector("#accountDevices")
        assert phone.inner_text("#profStudioRoot .prof-hero-sub") == "@" + handle
        assert "local@example.invalid" in phone.evaluate("localStorage.getItem('pusulachart_accounts_v1')")
        phone.tap("[data-account=logout]")
        phone.wait_for_selector("[data-account-form=login]")
        phone.context.close()
    print("PASS touch login, legacy profile, email guidance, password visibility, @, whitespace and Turkish I")


def local_to_cloud(browser):
    handle = "DemoCase_" + secrets.token_hex(5)
    password = secrets.token_urlsafe(20)
    legacy = dict(handle=handle, name="Deniz", color="#344455", email="local@example.invalid",
                  passHash="local-only", salt="do-not-upload", autoSync=False,
                  chartProfile={"savedAt": 1}, layouts=[{"id": "local-only", "name": "Layout"}])
    desktop = device(browser, 1366)
    desktop.evaluate("""account => {
        localStorage.setItem('pusulachart_session_v1', account.email);
        localStorage.setItem('pusulachart_accounts_v1', JSON.stringify([account]));
    }""", legacy)
    sent = []
    desktop.on("request", lambda r: sent.append(r.post_data_json) if r.url == URL+"v1/account" else None)
    desktop.goto(URL + "?hesap=bulut")
    form = desktop.locator("[data-account-form=register]")
    assert form.locator("[name=handle]").input_value() == handle
    assert form.locator("[name=name]").input_value() == legacy["name"]
    assert not form.locator("[name=password]").input_value()
    desktop.click("[data-account-tab=legacy]")
    desktop.wait_for_selector("#profLogoutBtn")
    desktop.click("[data-account-tab=register]")
    assert not sent
    for key in ("password", "confirm"):
        form.locator(f"[name={key}]").fill(password)
    form.locator("button[type=submit]").click()
    desktop.wait_for_selector("#accountDevices")
    assert len(sent) == 1
    assert set(sent[0]) == {"action", "handle", "name", "color", "password", "device"}
    assert sent[0]["color"] == legacy["color"] and sent[0]["password"] == password
    original = json.loads(desktop.evaluate("localStorage.getItem('pusulachart_accounts_v1')"))[0]
    for key in ("passHash", "salt", "email", "layouts", "chartProfile"):
        assert original[key] == legacy[key]
    phone = device(browser, 390)
    phone.fill("[data-account-form=login] [name=handle]", handle)
    phone.fill("#accountLoginPassword", password + "X")
    phone.click("[data-account-form=login] button[type=submit]")
    phone.wait_for_selector('#accountStatus:has-text("yerel profil")')
    assert phone.input_value("[data-account-form=login] [name=handle]") == handle
    phone.fill("#accountLoginPassword", password)
    phone.click("[data-account-form=login] button[type=submit]")
    phone.wait_for_selector("#accountDevices")
    assert phone.locator("#accountDevices .account-device").count() == 2
    assert phone.inner_text("#profStudioRoot .prof-hero-sub") == "@" + handle.lower()
    phone.context.close()
    desktop.context.close()
    print("PASS local profile preservation, registration privacy and mixed-case mobile retry")



def cloud_workspace(browser, devices):
    handle, password = "sync_" + secrets.token_hex(5), secrets.token_urlsafe(24)
    desktop = device(browser, 1366, instrument=True)
    desktop.on("dialog", lambda dialog: dialog.accept())
    desktop.on("console",lambda msg:print(msg.text,flush=True) if msg.text.startswith("PANEL_SYNC_DIAG") else None)
    desktop.on("pageerror",lambda err:print("PANEL_SYNC_DIAG JS error",err,flush=True))
    desktop.evaluate('''() => {
        const {state,saveState,writeChartPreset,chartPresetKey,capturePreset}=workspaceTest;
        state.favLists=[{id:'fl_cross',name:'ORTAK LİSTE',pairs:['ETHUSDT']}];
        state.watchActiveId='fl_cross';
        state.profile={name:'Local',email:'private@example.invalid'};
        workspaceTest.rememberDrawingDefaults({type:'hline',style:{...workspaceTest.makeDrawStyle('hline'),width:4,color:'#123abc'}});
        saveState();
        writeChartPreset(chartPresetKey({kind:'layout',name:'Masaüstü düzeni'}),
          {kind:'layout',name:'Masaüstü düzeni',snapshot:capturePreset('layout')});
        localStorage.setItem('pusula.push.token','device-only-test');
    }''')
    large_key='pusula.chart-preset.v1.large_seed_fixture'
    desktop.evaluate('''key => localStorage.setItem(key, JSON.stringify({
        kind:'layout', name:'Büyük deneme', retained:'ü'.repeat(560*1024)
    }))''',large_key)
    authenticate(desktop, handle, password, register=True)
    expect(desktop.locator("#accountWorkspaceStatus")).to_contain_text("Önce ana bilgisayar")
    outgoing = []
    desktop.on("request", lambda r: outgoing.append(r.post_data or "") if r.url.endswith("/v1/account/workspace") else None)
    with desktop.expect_navigation(wait_until="domcontentloaded"):
        desktop.click("[data-cloud-sync=seed]")
    desktop.wait_for_function("accountWorkspace.active() && workspaceTest.account()")
    assert any(len(body.encode('utf-8')) > 768*1024 and 'ORTAK LİSTE' in body for body in outgoing if body)
    assert not any('device-only-test' in body or 'private@example.invalid' in body for body in outgoing)

    phone = browser.new_page(**devices["iPhone 13"], locale="tr-TR")
    phone.set_default_timeout(15000)
    phone.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    phone.route_web_socket("**/*", lambda ws: None)
    instrument_chart(phone)
    phone.goto(URL + "?hesap=giris")
    phone.wait_for_selector("[data-account-form=login]")
    phone.fill("[name=handle]", handle)
    phone.fill("#accountLoginPassword", password)
    with phone.expect_navigation(wait_until="domcontentloaded"):
        phone.tap("[data-account-form=login] button[type=submit]")
    phone.wait_for_function("accountWorkspace.active() && workspaceTest.account()")
    assert phone.evaluate("workspaceTest.state.favLists[0].name") == "ORTAK LİSTE"
    assert phone.evaluate("workspaceTest.makeDrawStyle('hline').width") == 4
    assert phone.evaluate("workspaceTest.makeDrawStyle('hline').color") == '#123abc'
    assert phone.evaluate("key => JSON.parse(PusulaAccountWorkspace.storage.getItem(key)).retained.length",large_key)==560*1024
    assert desktop.evaluate("key => JSON.parse(localStorage.getItem(key)).retained.length",large_key)==560*1024
    expect(phone.locator("#sideTitle-watch")).to_have_text("ORTAK LİSTE")
    assert phone.evaluate("workspaceTest.readChartPresets().some(record=>record.name==='Masaüstü düzeni')")
    assert not phone.evaluate("localStorage.getItem(workspaceTest.CHART_STATE_STORAGE)?.includes('ORTAK LİSTE')")
    phone.locator('#pcMobRadarBtn').tap()
    radar_grip=phone.locator('#dock > .panel-height-grip')
    expect(radar_grip).to_be_visible()
    radar_grip.press('End')
    assert phone.evaluate("workspaceTest.state.mobilePanelSizes.scan")==100
    phone.locator('#pcMobRadarBtn').tap()
    phone.locator('#pcMobSettingsBtn').tap()
    settings_grip=phone.locator('#pcMobSheet > .panel-height-grip')
    expect(settings_grip).to_be_visible()
    settings_grip.press('ArrowUp')
    assert phone.evaluate("workspaceTest.state.mobilePanelSizes['quick-settings']")>=54
    phone.locator('#pcMobSheetClose').tap()
    open_profile(phone)
    check_fit(phone)
    phone.evaluate("workspaceTest.state.favLists[0].name='TELEFONDAN';workspaceTest.rememberDrawingDefaults({type:'rect',style:{...workspaceTest.makeDrawStyle('rect'),fill:true,color:'#ab1234'}});workspaceTest.saveState()")
    phone.tap("[data-cloud-sync=apply]")
    expect(phone.locator("#accountWorkspaceStatus")).to_contain_text("eşitlendi")
    desktop.evaluate("window.sameOpenScreen=true")
    desktop.wait_for_function("window.workspaceTest && workspaceTest.state.favLists[0].name==='TELEFONDAN'",timeout=24000)
    assert desktop.evaluate("window.sameOpenScreen") is True
    assert desktop.evaluate("workspaceTest.makeDrawStyle('hline').width") == 4
    assert desktop.evaluate("workspaceTest.makeDrawStyle('rect').fill") is True
    assert desktop.evaluate("workspaceTest.makeDrawStyle('rect').color") == '#ab1234'
    assert desktop.evaluate("workspaceTest.state.mobilePanelSizes.scan")==100
    assert desktop.evaluate("workspaceTest.state.mobilePanelSizes['quick-settings']")>=54

    expect(desktop.locator("#sideTitle-watch")).to_have_text("TELEFONDAN")
    assert desktop.evaluate("JSON.parse(localStorage.getItem(workspaceTest.CHART_STATE_STORAGE)).favLists[0].name") == "ORTAK LİSTE"

    # Recover a desktop-local Test Et history into an already-existing cloud workspace.
    desktop.evaluate('''() => {
      const now=Date.now(), row=(id,sym,status,botTag)=>({
        id,sym,status,botTag,source:'ai_sim',quote:'USD',side:'LONG',tf:'4s',
        entry:100,stop:90,target:110,qty:1,value:100,entryAt:now-60000,
        t:status==='closed'?now:null,pnl:status==='closed'?5:0,mark:100
      });
      workspaceTest.state.journal=[row('fixture_shared','ETHUSDT','closed','AI')];
      workspaceTest.saveState();
      const key=workspaceTest.CHART_STATE_STORAGE, original=JSON.parse(localStorage.getItem(key));
      original.journal=[row('fixture_shared','ETHUSDT','open','AVWAP-3X'),
        row('fixture_avwap_open','LINKUSDT','open','AVWAP 3X'),
        row('fixture_avwap_closed','SOLUSDT','closed','AVWAP-3X')];
      localStorage.setItem(key,JSON.stringify(original));
    }''')
    open_profile(desktop)
    desktop.click('[data-cloud-sync=apply]')
    expect(desktop.locator('#accountWorkspaceStatus')).to_contain_text('eşitlendi')
    desktop.click('[data-cloud-sync=import-test]')
    expect(desktop.locator('#accountTestImportStatus')).to_contain_text('2 Test Et kaydı',timeout=15000)
    desktop.click('[data-cloud-sync=import-test]')
    expect(desktop.locator('#accountTestImportStatus')).to_contain_text('Eklenecek yeni')
    assert desktop.evaluate("JSON.parse(localStorage.getItem(workspaceTest.CHART_STATE_STORAGE)).journal.length")==3
    desktop.keyboard.press("Escape")
    phone.bring_to_front()
    phone.keyboard.press('Escape')
    phone.evaluate("workspaceTest.setDockPanel('journal',true)")
    phone.locator('[data-j-view=backtest]').click()
    picker=phone.locator('select[data-jflt=scan]')
    expect(picker.locator('option[value="AVWAP-3XG"]')).to_have_count(1,timeout=25000)
    picker.select_option('AVWAP-3XG')
    link=phone.locator('#j-list [data-jsym="LINKUSDT"]').locator('xpath=ancestor::tr')
    sol=phone.locator('#j-list [data-jsym="SOLUSDT"]').locator('xpath=ancestor::tr')
    expect(link).to_contain_text('Açık')
    expect(sol).to_contain_text('Kapandı')
    expect(phone.locator('#j-list [data-jsym="ETHUSDT"]')).to_have_count(0)
    expect(phone.locator('#j-list [data-jdel]')).to_have_count(0)
    assert phone.evaluate("PusulaAccountWorkspace.readTestJournal().find(r=>r.id==='fixture_shared').botTag")=='AI'

    print('PASS desktop Test Et migration, idempotency and mobile AVWAP-3XG open/closed filter')

    # A sealed report is stored separately from the snapshot and can be opened on the second device.
    report_id = desktop.evaluate('''async () => {
        const {backtestReportFormat,backtestEngineVersion,sealBacktestReport,archiveBacktest}=workspaceTest;
        const t=Date.UTC(2026,0,1), bar={t,o:100,h:110,l:90,c:105,v:1000};
        const p={format:backtestReportFormat,engine:backtestEngineVersion,study:{id:'fixture',name:'Ortak strateji'},
          market:{symbol:'ETHUSDT',frame:'1G',label:'Günlük',feed:'fixture',quote:'USDT'},
          range:{from:t,until:t+86400000,first:0},settings:{tf:'1G',sym:'ETHUSDT',nowMs:t+86400000,config:{executionModel:'ohlc'}},
          data:{candles:[bar],external:[],intrabars:[]}};
        await sealBacktestReport(p,'fixture strategy',{trades:[]});
        const report={package:p,trades:[]};
        await archiveBacktest(report);
        if (!report.inCloud) throw Error(report.cloudArchiveError||'not uploaded');
        return p.runId;
    }''')
    assert phone.evaluate("async id => (await workspaceTest.readBacktestArchive('reports','get',id)).package.study.name",report_id) == "Ortak strateji"
    assert phone.evaluate("async id => (await workspaceTest.readBacktestArchive('summaries','all')).some(r=>r.runId===id)",report_id)
    phone.locator("[data-j-view=archive]").click()
    expect(phone.locator("#j-bt-run")).to_have_value(report_id)
    expect(phone.locator("#j-archive-status")).to_contain_text("0 kapalı işlem")
    open_profile(phone)

    phone.context.set_offline(True)
    phone.evaluate("workspaceTest.state.favLists[0].name='ÇEVRİMDIŞI TELEFON';workspaceTest.saveState()")
    # This leg represents switching from the offline phone to the desktop.
    desktop.bring_to_front()
    desktop.wait_for_function("!document.hidden")
    open_profile(desktop)
    # Resolve the previous journal import before making the conflicting edit.
    # The profile dialog deliberately blocks automatic application of a pending cloud revision.
    # Applying may hot-update or navigate. Wait for the sync to finish, not merely
    # for dirty() to be false (it can already be false while the request is running).
    desktop.locator('[data-cloud-sync=apply]').click()
    desktop.wait_for_function("""() => {
        if (!window.workspaceTest || !accountWorkspace.signedWorkspace() || accountWorkspace.dirty()) return false;
        const status=document.querySelector('#accountWorkspaceStatus');
        const apply=document.querySelector('[data-cloud-sync=apply]');
        return (!status || status.textContent.includes('eşitlendi')) && (!apply || !apply.disabled);
    }""",timeout=25000)
    if not desktop.locator('#accountWorkspaceStatus').is_visible():
        open_profile(desktop)
    expect(desktop.locator('#accountWorkspaceStatus')).to_contain_text('eşitlendi',timeout=25000)
    assert desktop.evaluate("workspaceTest.state.favLists[0].name") == "TELEFONDAN"
    # Arm before the edit: the automatic save may finish ahead of the manual click.
    with desktop.expect_response(lambda r: r.url.endswith('/v1/account/workspace')
            and r.request.post_data_json.get('action')=='workspaceSave'
            and 'İKİNCİ MASAÜSTÜ' in (r.request.post_data or '') and r.ok,timeout=25000):
        desktop.evaluate("workspaceTest.state.favLists[0].name='İKİNCİ MASAÜSTÜ';workspaceTest.saveState()")
        desktop.locator('[data-cloud-sync=apply]').click()
    desktop.wait_for_function("window.workspaceTest && accountWorkspace.active() && !accountWorkspace.dirty()")
    if not desktop.locator('#accountWorkspaceStatus').is_visible():
        open_profile(desktop)
    phone.bring_to_front()
    phone.wait_for_function("!document.hidden")
    phone.context.set_offline(False)
    phone.tap("[data-cloud-sync=apply]")
    expect(phone.locator("[data-cloud-sync=use-cloud]")).to_be_visible()
    assert phone.evaluate("workspaceTest.state.favLists[0].name") == "ÇEVRİMDIŞI TELEFON"
    phone.on("dialog",lambda dialog:dialog.accept())
    with phone.expect_navigation(wait_until="domcontentloaded"):
        phone.tap("[data-cloud-sync=use-cloud]")
    phone.wait_for_function("accountWorkspace.active() && workspaceTest.account()")
    assert phone.evaluate("workspaceTest.state.favLists[0].name") == "İKİNCİ MASAÜSTÜ"

    # A different record is in conflict; publishing Test Et must not choose either workspace.
    desktop.context.set_offline(True)
    desktop.evaluate("workspaceTest.state.favLists[0].name='SAKLI MASAÜSTÜ';workspaceTest.saveState()")
    open_profile(phone)
    with phone.expect_response(lambda r: r.url.endswith('/v1/account/workspace')
            and r.request.post_data_json.get('action')=='workspaceSave'
            and 'BULUTTA TELEFON' in (r.request.post_data or '') and r.ok,timeout=25000):
        phone.evaluate("workspaceTest.state.favLists[0].name='BULUTTA TELEFON';workspaceTest.saveState()")
    phone.wait_for_function("window.workspaceTest && accountWorkspace.active() && !accountWorkspace.dirty()")
    desktop.context.set_offline(False)
    expect(desktop.locator('[data-cloud-sync=use-cloud]')).to_be_visible(timeout=23000)
    # Hold a real automatic workspace read before it reaches the network. The
    # shared workspace lock must visibly disable manual actions while busy.
    desktop.bring_to_front()
    desktop.evaluate("""() => {
      const read=window.fetch.bind(window);
      window.fetch=async (url,opts)=>{
        if(String(url).endsWith('/v1/account/workspace') && JSON.parse(opts?.body||'{}').action==='workspaceGet'){
          window.fetch=read;
          await new Promise(resolve=>window.releaseImportSync=resolve);
        }
        return read(url,opts);
      };
      window.dispatchEvent(new Event('online'));
    }""")
    desktop.wait_for_function("typeof window.releaseImportSync==='function'",timeout=20000)
    importer=desktop.locator('[data-cloud-sync=import-test]')
    expect(importer).to_be_disabled()
    desktop.evaluate("window.releaseImportSync()")
    expect(importer).to_be_enabled(timeout=20000)
    # Seed native storage independently of a one-shot capture listener. Account
    # autosave uses its own storage and must not consume or replace this row.
    desktop.evaluate("""() => {
      const key=workspaceTest.CHART_STATE_STORAGE, raw=JSON.parse(localStorage.getItem(key)||'{}');
      const now=Date.now();
      raw.journal=[...(raw.journal||[]),{id:'conflict_import',sym:'BNBUSDT',status:'closed',
        botTag:'AVWAP-3X',source:'ai_sim',quote:'USD',side:'LONG',tf:'4s',
        entry:100,exit:105,qty:1,value:100,entryAt:now-60000,t:now,pnl:5}];
      localStorage.setItem(key,JSON.stringify(raw));
    }""")
    assert desktop.evaluate("JSON.parse(localStorage.getItem(workspaceTest.CHART_STATE_STORAGE)).journal.some(r=>r.id==='conflict_import') && !accountWorkspace.readJournalReport().rows.some(r=>r.id==='conflict_import')")
    # Observe the actual new server revision, not the status left by the earlier
    # idempotent import. The transferred row and both conflicting edits are checked below.
    with desktop.expect_response(lambda r:r.url.endswith('/v1/account/workspace') and r.request.post_data_json.get('action')=='workspaceSave' and 'conflict_import' in (r.request.post_data or '') and r.ok,timeout=25000):
        importer.click()
    expect(desktop.locator('#accountTestImportStatus')).to_contain_text('1 Test Et kaydı',timeout=15000)
    expect(desktop.locator('[data-cloud-sync=use-cloud]')).to_be_visible()
    assert desktop.evaluate("workspaceTest.state.favLists[0].name")=='SAKLI MASAÜSTÜ'
    desktop.bring_to_front()
    with desktop.expect_response(lambda r: r.url.endswith('/v1/account/workspace')
            and 'conflict_live' in (r.request.post_data or '') and r.ok,timeout=24000):
        desktop.evaluate("""() => {
          const row=workspaceTest.state.journal.find(row=>row.id==='fixture_avwap_open');
          if (!row) throw Error('missing existing simulated row');
          Object.assign(row,{status:'closed',t:Date.now(),pnl:8});
          workspaceTest.state.journal.push({...row,id:'conflict_live',sym:'ADAUSDT',status:'open',t:null,pnl:0});
          workspaceTest.saveState();
        }""")
    phone.bring_to_front()
    phone.wait_for_function("""() => {
      const journal=PusulaAccountWorkspace.readTestJournal()||[];
      return journal.some(row=>row.id==='conflict_import') &&
        journal.some(row=>row.id==='conflict_live' && row.status==='open') &&
        journal.some(row=>row.id==='fixture_avwap_open' && row.status==='closed' && row.pnl===8);
    }""",timeout=30000)
    assert phone.evaluate("workspaceTest.state.favLists[0].name")=='BULUTTA TELEFON'
    assert desktop.evaluate("workspaceTest.state.favLists[0].name")=='SAKLI MASAÜSTÜ'
    print('PASS importing and forwarding Test Et rows while preserving both conflicting workspace edits')

    rejected=[]
    phone.on('response',lambda r: rejected.append(r.status)
             if r.url in (URL+'v1/account',URL+'v1/account/workspace') and r.status==401 else None)
    desktop.click("[data-revoke]")
    expect(desktop.locator("[data-revoke]")).to_have_count(0)
    phone.goto(URL + "?hesap=giris")
    # Wait for the actual server decision and cleanup, not the initially
    # painted login form while IndexedDB and account validation are pending.
    phone.wait_for_function("typeof accountWorkspace !== 'undefined' && !accountWorkspace.active() && !sessionStorage.getItem('pusula_account_workspace_v1')")
    phone.wait_for_selector("[data-account-form=login]")
    assert rejected
    phone.context.close()
    desktop.context.close()
    print("PASS desktop import, iPhone viewport, in-place sync, shared report archive, local preservation, offline conflict and revocation")


def alarm_profile_durable_restart(browser, devices):
    handle,password="durable_"+secrets.token_hex(5),secrets.token_urlsafe(24)
    desktop=device(browser,1366,instrument=True)
    desktop.on("dialog",lambda dialog: dialog.accept())
    authenticate(desktop,handle,password,register=True)
    with desktop.expect_navigation(wait_until="domcontentloaded"):
        desktop.click("[data-cloud-sync=seed]")
    desktop.wait_for_function("accountWorkspace.signedWorkspace()")
    desktop.evaluate("""() => {
      workspaceTest.state.alarms=[{id:'al_durable',sym:'BTCUSDT.P',tf:'30d',src:'price',name:'Before',message:'Before',op:'greater',val1:50000,val2:50000,trigger:'once',targetMode:'value',openEnded:true,status:'paused',createdAt:Date.now(),notify:{sound:true,pop:true,desktop:false}}];
      if(!workspaceTest.saveState())throw Error('initial save failed');
    }""")
    desktop.wait_for_function("!accountWorkspace.dirty()",timeout=25000)
    desktop.keyboard.press("Escape")
    # An explicit context survives closure of its last page (browser.new_page owns its context).
    ctx=browser.new_context(viewport={"width":390,"height":820},locale="tr-TR")
    phone=ctx.new_page()
    phone.set_default_timeout(15000)
    phone.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    phone.route_web_socket("**/*",lambda ws:None)
    instrument_chart(phone)
    phone.on("dialog",lambda dialog: dialog.accept())
    phone.goto(URL+"?hesap=giris")
    phone.wait_for_selector("[data-account-form=login]")
    phone.fill("[name=handle]",handle)
    phone.fill("#accountLoginPassword",password)
    with phone.expect_navigation(wait_until="domcontentloaded"):
        phone.click("[data-account-form=login] button[type=submit]")
    phone.wait_for_function("accountWorkspace.signedWorkspace() && workspaceTest.state.alarms.some(a=>a.id==='al_durable')",timeout=30000)
    phone.keyboard.press("Escape")
    phone.context.set_offline(True)
    # Existing alarm dialog updates the same ID, and saving creates a durable account draft.
    phone.evaluate("workspaceTest.openTvAlarmModal({editId:'al_durable'})")
    phone.locator('[data-tvatab=message]').click()
    phone.locator('#tvaNameIn').fill('After offline edit')
    phone.locator('[data-tvatab=settings]').click()
    phone.locator('#tvaDescIn').fill('My edited alarm')
    phone.locator('#tvaVal1').fill('51000')
    phone.locator('#tvaSaveBtn').click()
    phone.wait_for_function("workspaceTest.state.alarms.some(a=>a.id==='al_durable'&&a.name==='After offline edit')")
    assert phone.evaluate("""() => Object.keys(localStorage).some(k=>k.startsWith('pusula.account.pending-settings.v1.')&&localStorage.getItem(k).includes('After offline edit'))""")
    # Close the offline page before network is restored, so no late sync can save it.
    # Reuse only the test account's session token, not the tab workspace cache.
    session=phone.evaluate("sessionStorage.getItem('pusula_account_session_v1')")
    ctx=phone.context
    phone.close()
    ctx.set_offline(False)
    phone=ctx.new_page()
    phone.set_default_timeout(15000)
    phone.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    phone.route_web_socket("**/*",lambda ws:None)
    instrument_chart(phone)
    phone.add_init_script("sessionStorage.setItem('pusula_account_session_v1',"+json.dumps(session)+")")
    assert session, "Test account did not have a session token"
    phone.goto(URL,wait_until="load")
    phone.wait_for_function("typeof accountWorkspace !== 'undefined' && !!window.workspaceTest && accountWorkspace.signedWorkspace() && workspaceTest.state.alarms.some(a=>a.id==='al_durable'&&a.name==='After offline edit')",timeout=45000)
    phone.wait_for_function("!accountWorkspace.dirty()",timeout=30000)
    assert phone.evaluate("workspaceTest.state.alarms.find(a=>a.id==='al_durable').val1")==51000
    desktop.bring_to_front()
    desktop.wait_for_function("!document.hidden")
    desktop.wait_for_function("workspaceTest.state.alarms.some(a=>a.id==='al_durable'&&a.name==='After offline edit')",timeout=30000)
    assert desktop.evaluate("workspaceTest.state.alarms.find(a=>a.id==='al_durable').val1")==51000
    assert phone.evaluate("workspaceTest.state.alarms.filter(a=>a.id==='al_durable').length")==1
    phone.context.close();desktop.context.close()
    print("PASS offline edit / lost tab cache / same alarm and value on other device",flush=True)


def desktop_bot_view(browser, devices):
    handle, password = "bot_" + secrets.token_hex(5), secrets.token_urlsafe(24)
    desktop = device(browser, 1366)
    desktop.evaluate('''() => localStorage.setItem('pusulachart_radar_alarms_v3',JSON.stringify([{
      id:'rad_desktop',name:'Masaüstü AVWAP',bot:'AVWAP-3X',active:true,openEnded:true,
      lastCheckAt:Date.now(),triggeredCount:1,hits:[{sym:'ETHUSDT'}],
      notify:{hook:true,hookUrl:'https://only-this-device.invalid/secret'}
    }]))''')
    desktop.goto(URL + "?hesap=giris")
    authenticate(desktop, handle, password, register=True)
    expect(desktop.locator("#accountBotSharingState")).to_contain_text("kapalı")
    report = []
    desktop.on("request",lambda r: report.append(r.post_data or "") if r.url.endswith("/v1/account/workspace") else None)
    desktop.click("[data-cloud-bot=toggle]")
    expect(desktop.locator("#accountBotSharingState")).to_contain_text("Son gönderim")
    assert any("Masaüstü AVWAP" in data for data in report)
    assert not any("only-this-device.invalid" in data for data in report)

    phone = browser.new_page(**devices["iPhone 13"], locale="tr-TR")
    phone.set_default_timeout(15000)
    phone.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    phone.route_web_socket("**/*", lambda ws: None)
    phone.goto(URL + "?hesap=giris")
    authenticate(phone, handle, password)
    assert not phone.evaluate("accountWorkspace.active()")
    bot_panel = phone.locator("#accountBotPanel")
    expect(bot_panel).to_be_visible()
    expect(bot_panel.locator("[data-bot-info]")).not_to_be_visible()
    bot_panel.locator("summary").tap()
    expect(bot_panel.locator("[data-bot-list]")).to_contain_text("Masaüstü AVWAP")
    expect(bot_panel).to_contain_text("ETHUSDT")
    assert phone.evaluate("window.pcRadarAlarmBridge.list().length") == 0
    assert not phone.evaluate("localStorage.getItem('pusulachart_radar_alarms_v3')")
    assert phone.evaluate("() => {const p=document.getElementById('accountBotPanel');return p.scrollWidth<=p.clientWidth+1}")
    with desktop.expect_response(lambda r: r.url.endswith("/v1/account/workspace") and (r.request.post_data_json or {}).get("action") == "workspaceBotStop") as stopped:
        desktop.click("[data-cloud-bot=toggle]")
    assert stopped.value.ok
    expect(desktop.locator("#accountBotSharingState")).to_contain_text("kapalı")
    bot_panel.locator("summary").tap()
    expect(bot_panel.locator("[data-bot-info]")).not_to_be_visible()
    with phone.expect_response(lambda r: r.url.endswith("/v1/account/workspace") and (r.request.post_data_json or {}).get("action") == "workspaceBotStatus") as refreshed:
        bot_panel.locator("summary").tap()
    assert refreshed.value.json() == {"at": None, "fresh": False, "bots": []}
    expect(bot_panel).to_contain_text("Henüz masaüstünden bot durumu gelmedi")
    phone.context.close()
    desktop.context.close()
    print("PASS existing desktop bot status opens in iPhone profile without creating a mobile bot or exporting its webhook")


def cloud_exit_pilot(browser, devices):
    handle,password="pilot_example",secrets.token_urlsafe(24)
    desktop=device(browser,1366,instrument=True)
    desktop.on("dialog",lambda d:d.accept())
    desktop.evaluate("""() => {
      const t=Date.now()-120000;
      workspaceTest.state.journal=[{id:'aisim_pilot_1',source:'ai_sim',botTag:'AVWAP-3X',
        sym:'BTCUSDT.P',side:'LONG',status:'open',entryAt:t,entry:100,qty:1,value:100,stop:90,target:102,pnl:0,mark:100}];
      workspaceTest.saveState();
    }""")
    authenticate(desktop,handle,password,register=True)
    with desktop.expect_navigation(wait_until="domcontentloaded"):
        desktop.click("[data-cloud-sync=seed]")
    desktop.wait_for_function("accountWorkspace.active() && workspaceTest.account()")
    open_profile(desktop)
    desk_panel=desktop.locator("#accountExitPilot")
    desk_panel.locator("summary").click()
    expect(desk_panel.locator("#accountPilotStatus")).to_contain_text("Henüz")
    with desktop.expect_response(lambda r:r.url.endswith("/v1/account/workspace")
            and (r.request.post_data_json or {}).get("action")=="workspacePilotStart") as start:
        desk_panel.locator("[data-cloud-pilot=start]").click()
    assert start.value.ok
    desktop.context.close()

    phone=browser.new_page(**devices["iPhone 13"],locale="tr-TR",service_workers="block")
    phone.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    phone.route_web_socket("**/*",lambda ws:None)
    instrument_chart(phone)
    phone.goto(URL+"?hesap=giris")
    phone.fill("[name=handle]",handle)
    phone.fill("#accountLoginPassword",password)
    with phone.expect_navigation(wait_until="domcontentloaded"):
        phone.tap("[data-account-form=login] button[type=submit]")
    phone.wait_for_function("accountWorkspace.active() && workspaceTest.account()")
    open_profile(phone)
    panel=phone.locator("#accountExitPilot")
    panel.locator("summary").tap()
    expect(panel.locator("#accountPilotRows")).to_contain_text("Hedef eşiği @ 103")
    expect(panel.locator("#accountPilotRows")).to_contain_text("ilk geçerli fiyatta")
    panel.locator("[data-cloud-pilot=compare]").tap()
    expect(panel.locator("#accountPilotRows")).to_contain_text("Günlük: açık")
    assert phone.evaluate("workspaceTest.state.journal[0].status")== "open"
    assert phone.evaluate("workspaceTest.state.journal[0].pnl")==0
    phone.context.close()
    print("PASS account-only cloud pilot continues with desktop closed; first observation compared without a journal write")


def avwap_price_watch(browser, devices):
    from time import time
    desktop=device(browser,1366,instrument=True)
    phone_fixture=devices["iPhone 13"]
    handle,password="pxwatch_"+secrets.token_hex(5),secrets.token_urlsafe(24)
    authenticate(desktop,handle,password,register=True)
    desktop.keyboard.press("Escape")
    desktop.evaluate("""() => {
      const t=Date.now()-120000;
      workspaceTest.state.journal=['BTCUSDT.P','ETHUSDT.P'].map((sym,i)=>({id:'price_watch_'+i,
        source:'ai_sim',botTag:'AVWAP-3X',sym,side:'LONG',status:'open',entryAt:t,
        entry:100,qty:1,value:100,stop:90,target:110,pnl:0,mark:100}));
      workspaceTest.setDockPanel('scan',true);
    }""")
    watch=desktop.locator("#avwapPriceWatch")
    expect(watch).to_contain_text("Fiyat kontrolü bekleniyor")
    mode=["ok"]
    def book(route):
        t=int(time()*1000)
        if mode[0]=="off":
            return route.fulfill(status=503,body="down",headers={"access-control-allow-origin":"*"})
        rows=[{"symbol":"BTCUSDT","bidPrice":"100","askPrice":"100.1","time":t-25},
              {"symbol":"ETHUSDT","bidPrice":"100","askPrice":"100.1","time":t-(10000 if mode[0]=="partial" else 25)}]
        route.fulfill(json=rows,headers={"access-control-allow-origin":"*"})
    desktop.route("https://fapi.binance.com/fapi/v1/ticker/bookTicker",book)
    expect(watch).to_contain_text("Takip güncel",timeout=11000)
    expect(watch).to_contain_text("Son geçerli fiyat kontrolü")
    mode[0]="partial"
    expect(watch).to_contain_text("1/2 parite takipsiz",timeout=18000)
    expect(watch).to_have_attribute("data-state","gap")
    mode[0]="off"
    expect(watch).to_contain_text("2/2 parite takipsiz",timeout=18000)
    assert desktop.evaluate("workspaceTest.state.journal.every(r=>r.status==='open' && r.pnl===0)")
    mode[0]="ok"
    expect(watch).to_contain_text("Takip güncel",timeout=11000)

    open_profile(desktop)
    desktop.click("[data-cloud-bot=toggle]")
    expect(desktop.locator("#accountBotSharingState")).to_contain_text("Son gönderim")
    phone=browser.new_page(**phone_fixture,locale="tr-TR")
    phone.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    phone.route_web_socket("**/*",lambda ws:None)
    instrument_chart(phone)
    phone.goto(URL+"?hesap=giris")
    authenticate(phone,handle,password)
    phone.keyboard.press("Escape")
    phone.evaluate("workspaceTest.setDockPanel('scan',true)")
    remote=phone.locator("#avwapPriceWatch")
    expect(remote).to_contain_text("Son raporda takip güncel",timeout=18000)
    expect(remote).to_contain_text("Son geçerli fiyat kontrolü")
    assert phone.evaluate("""() => {
      const now=Date.now;
      Date.now=()=>now()+47000;
      try {
        pcRenderAvwapPriceWatch();
        return document.querySelector('#avwapPriceWatch [data-price-state]').textContent==='Takip doğrulanamıyor';
      } finally { Date.now=now; }
    }""")
    assert phone.evaluate("workspaceTest.state.journal.length") == 0
    phone.context.close()
    desktop.context.close()
    print("PASS actual price watcher: partial stale quotes, outage, recovery, private mobile report and desktop freshness")

def mobile_radar_open_counts(browser, devices):
    handle, password = "radar_" + secrets.token_hex(5), secrets.token_urlsafe(24)
    desktop = device(browser, 1366, instrument=True)
    desktop.on("dialog", lambda dialog: dialog.accept())
    authenticate(desktop, handle, password, register=True)
    expect(desktop.locator("#accountWorkspaceStatus")).to_contain_text("Önce ana bilgisayar")
    desktop.evaluate('''() => {
      const bots=['ARSI','FVG 4S','AVWAP-CZF','AVWAP-CZF 2','AVWAP-CZF 3','AVWAP 3X','AVWAP-3X S','AVWAP-2X','CZF MTF','BOOTSTRAP 4S'];
      const row=(botTag, id, status='open', source='ai_sim')=>({
        botTag, id, status, source, sym:'ETHUSDT', side:'LONG', entry:100,
        stop:90, target:110, qty:1, value:100, mark:100, entryAt:Date.now()
      });
      workspaceTest.state.avwap3xgRisk={leverage:6,balance:1000,margin:25,maxOpen:9,maxPerScan:4,scoreFloor:95,exchange:'bn',volumeTop:50};
      workspaceTest.state.journal=bots.map((tag,i)=>row(tag,'open_'+i));
      workspaceTest.state.journal.push(row('AVWAP-3X','open_extra'), row('AVWAP-3X','closed','closed'),
        row('AVWAP-3X','other','open','manual'));
      workspaceTest.saveState();
    }''')
    with desktop.expect_navigation(wait_until="domcontentloaded"):
        desktop.click("[data-cloud-sync=seed]")
    desktop.wait_for_function("accountWorkspace.active() && workspaceTest.account()")

    phone = browser.new_page(**devices["iPhone 13"], locale="tr-TR")
    phone.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    phone.route_web_socket("**/*", lambda ws: None)
    phone.goto(URL)
    phone.tap("#pcMobRadarBtn")
    expect(phone.locator("#marketScanner #accountBotPanel, #marketScanner [data-bot-refresh]")).to_have_count(0)
    expect(phone.locator("#scAvwap3xPerfCnt")).to_have_text("—")

    phone.goto(URL+"?hesap=giris")
    phone.wait_for_selector("[data-account-form=login]")
    phone.fill("[data-account-form=login] [name=handle]", handle)
    phone.fill("#accountLoginPassword", password)
    with phone.expect_navigation(wait_until="domcontentloaded"):
        phone.tap("[data-account-form=login] button[type=submit]")
    phone.wait_for_function("accountWorkspace.active() && PusulaAccountWorkspace.readTestJournal() !== null")
    avwap_gear=phone.locator('[data-radar-bot="AVWAP-3X"] .radar-gear')
    if not avwap_gear.is_visible():
        phone.tap("#pcMobRadarBtn")
    avwap_gear.scroll_into_view_if_needed()
    expect(avwap_gear).to_be_in_viewport()
    expect(phone.locator("#scAvwap3xPerfCnt")).not_to_be_visible()
    avwap_gear.tap()
    expect(phone.locator("#scAvwap3xPerfCnt")).to_be_visible()
    expect(phone.locator("#scAvwap3xgLeverage")).to_have_value("6")
    expect(phone.locator("#scAvwap3xgBalance")).to_have_value("1000")
    expect(phone.locator("#scAvwap3xgScoreFloor")).to_have_count(0)
    expect(phone.locator("#scAvwap3xgExchange")).to_have_count(0)
    expect(phone.locator("#scAvwap3xgVolumeTop")).to_have_value("50")
    expect(phone.locator("#scAvwap3xgTotal")).to_have_text("1.350 USDT")
    expect(phone.locator("#scAvwap3xgMargin")).to_have_value("25")
    expect(phone.locator("#scAvwap3xgMaxOpen")).to_have_value("9")
    expect(phone.locator("#scAvwap3xgMaxScan")).to_have_value("4")
    avwap_gear.tap()
    expect(phone.locator("#scAvwap3xPerfCnt")).not_to_be_visible()
    expect(phone.locator("#marketScanner #accountBotPanel, #marketScanner [data-bot-refresh]")).to_have_count(0)
    for page in (desktop, phone):
        expect(page.locator("[data-radar-open-count]")).to_have_text(["2","1"])
    desktop.bring_to_front()
    open_profile(desktop)
    expect(desktop.locator("#accountBotSharingState")).to_contain_text("kapalı")
    desktop.evaluate('''() => {
      for (const row of workspaceTest.state.journal) {
        if (['open_5','open_extra','open_8','open_9'].includes(row.id)) Object.assign(row,{status:'closed',t:Date.now()});
      }
      workspaceTest.saveState();
    }''')
    expect(desktop.locator("#scAvwap3xPerfCnt")).to_have_text("0")
    desktop.click("[data-cloud-sync=apply]")
    expect(desktop.locator("#accountWorkspaceStatus")).to_contain_text("eşitlendi")
    phone.bring_to_front()
    expect(phone.locator("#scAvwap3xPerfCnt")).to_have_text("0", timeout=22000)
    expect(phone.locator("#scAvwap3xsPerfCnt")).to_have_count(0)
    expect(phone.locator("#czfMtfRadarRow [data-radar-open-count]")).to_have_text("0", timeout=22000)
    expect(phone.locator('[data-radar-bot="BOOTSTRAP 4S"]')).to_have_count(0)
    phone.context.close()
    desktop.context.close()
    print("PASS two desktop and iPhone radar open-position counters, alias matching, no duplicate bot, automatic close update")


def premium_radar_device_metrics(browser, devices):
    # Separate signed test account: no pre-existing journal rows, not a mock summary.
    handle,password="premium_sync_"+secrets.token_hex(5),secrets.token_urlsafe(24)
    desktop=device(browser,1366,instrument=True)
    desktop.on("dialog",lambda dialog:dialog.accept())
    authenticate(desktop,handle,password,register=True)
    expect(desktop.locator("#accountWorkspaceStatus")).to_contain_text("Önce ana bilgisayar")
    desktop.evaluate("""() => {
      const t=Date.now(), make=(id,botTag,side,status,pnl)=>({id,botTag,side,status,pnl,source:'ai_sim',sym:'BTCUSDT.P',tf:'1G',entry:100,qty:1,value:100,mark:101,entryAt:t-1000,t:status==='closed'?t:null,testExchange:'bnf'});
      workspaceTest.state.journal=[make('premium_l','AVWAP 3X','LONG','open',2),make('premium_s','AVWAP-3XG','SHORT','open',-1),make('premium_c','AVWAP-3X','LONG','closed',7)];
      workspaceTest.saveState();
    }""")
    with desktop.expect_navigation(wait_until="domcontentloaded"):
        desktop.click("[data-cloud-sync=seed]")
    desktop.wait_for_function("accountWorkspace.active() && workspaceTest.account()")
    phone=browser.new_page(**devices["iPhone 13"],locale="tr-TR")
    phone.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    phone.route_web_socket("**/*",lambda ws:None)
    phone.add_init_script("""const real=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(this===sessionStorage&&k==='pusula_account_workspace_v1'&&!String(v).startsWith('PCW1:'))throw new DOMException('fixture quota','QuotaExceededError');return real.call(this,k,v)};""")
    phone.goto(URL+"?hesap=giris")
    phone.wait_for_selector("[data-account-form=login]")
    phone.fill("[data-account-form=login] [name=handle]",handle)
    phone.fill("#accountLoginPassword",password)
    with phone.expect_navigation(wait_until="domcontentloaded"):
        phone.tap("[data-account-form=login] button[type=submit]")
    phone.wait_for_function("accountWorkspace.active() && accountWorkspace.readTestJournal()?.some(r=>r.id==='premium_c')",timeout=25000)
    def metrics(page,mobile):
        # Production enables premium by default; localhost preview explicitly enables
        # the identical application feature even when account restore reloads.
        page.add_init_script("Object.defineProperty(window,'__pcUnifiedSettingsEnabled',{get:()=>true,set:()=>{}})")
        page.goto(URL+'?botCardV3=preview',wait_until="domcontentloaded")
        page.wait_for_function("accountWorkspace.active() && accountWorkspace.readTestJournal()?.some(r=>r.id==='premium_c')",timeout=25000)
        page.wait_for_function("window.PusulaBotJournalDisplay && window.PusulaPremiumBotSummary && document.querySelector('[data-radar-bot=\"AVWAP-3X\"].pc-premium-card .pc-premium-metrics')",timeout=25000)
        card=page.locator('[data-radar-bot="AVWAP-3X"].pc-premium-card')
        if not card.is_visible():
            page.locator('#pcMobRadarBtn' if mobile else '#workspaceRail [data-dock=scan]').click()
        expect(card.locator('.pc-premium-long .pc-premium-val')).to_have_text("1",timeout=15000)
        expect(card.locator('.pc-premium-short .pc-premium-val')).to_have_text("1")
        vals=card.locator('.pc-premium-metrics .pc-premium-val').all_text_contents()
        assert '7' in vals[2] and '100' in vals[3],vals
        return vals
    desktop_values=metrics(desktop,False)
    phone_values=metrics(phone,True)
    assert desktop_values==phone_values,(desktop_values,phone_values)
    assert phone.evaluate("sessionStorage.getItem('pusula_account_workspace_v1').startsWith('PCW1:')")
    print("PASS phone workspace opens under raw cache quota via packed snapshot")
    # Even if all writes to the workspace cache fail, the verified phone must
    # still show the confirmed cloud journal, with no profile or local overwrite.
    hard=browser.new_page(**devices["iPhone 13"],locale="tr-TR")
    hard.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    hard.route_web_socket("**/*",lambda ws:None)
    session=phone.evaluate("sessionStorage.getItem('pusula_account_session_v1')")
    hard.add_init_script("sessionStorage.setItem('pusula_account_session_v1',"+json.dumps(session)+");")
    hard.add_init_script("""const real=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(this===sessionStorage&&k==='pusula_account_workspace_v1')throw new DOMException('fixture hard quota','QuotaExceededError');return real.call(this,k,v)};Object.defineProperty(window,'__pcUnifiedSettingsEnabled',{get:()=>true,set:()=>{}});""")
    hard.goto(URL+'?botCardV3=preview',wait_until="domcontentloaded")
    hard.wait_for_function("!accountWorkspace.active() && accountWorkspace.readTestJournal()?.some(r=>r.id==='premium_c')",timeout=25000)
    card=hard.locator('[data-radar-bot="AVWAP-3X"].pc-premium-card')
    if not card.is_visible():hard.locator('#pcMobRadarBtn').click()
    expect(card.locator('.pc-premium-long .pc-premium-val')).to_have_text("1",timeout=15000)
    expect(card.locator('.pc-premium-short .pc-premium-val')).to_have_text("1")
    assert hard.evaluate("accountWorkspace.journalSyncStatus().includes('okunuyor')")
    hard.context.close()
    print("PASS signed phone with hard storage quota shows confirmed cloud bot rows without overwrite")
    fallback_reads=[]
    def fail_full_get(route):
        action=(route.request.post_data_json or {}).get("action") if route.request.method=="POST" else None
        if action=="workspaceGet":
            route.abort("failed")
        else:
            if action=="workspaceJournalGet":fallback_reads.append(action)
            route.fallback()
    pattern="**/v1/account/workspace"
    phone.route(pattern,fail_full_get)
    desktop.bring_to_front()
    desktop.evaluate("""() => {
      Object.assign(workspaceTest.state.journal.find(r=>r.id==='premium_l'),{status:'closed',t:Date.now(),pnl:-2});workspaceTest.saveState();
    }""")
    phone.bring_to_front()
    expect(phone.locator('[data-radar-bot="AVWAP-3X"] .pc-premium-long .pc-premium-val')).to_have_text("0",timeout=35000)
    expect(phone.locator('[data-radar-bot="AVWAP-3X"] .pc-premium-closed .pc-premium-val')).to_contain_text("5")
    assert fallback_reads
    print("PASS signed phone reads confirmed cloud journal when full workspace fetch fails")
    phone.unroute(pattern,fail_full_get)
    # A rejected unrelated profile edit must not block a new paper fill.
    desktop.bring_to_front()
    desktop.wait_for_function("!accountWorkspace.dirty()",timeout=35000)
    prior_tz=desktop.evaluate("workspaceTest.state.set.tz")
    rejected_tz='UTC' if prior_tz!='UTC' else 'Europe/Istanbul'
    attempts={'full':0,'journal':0}
    def reject_profile(route):
        try:
            body=route.request.post_data_json
            if body.get('action')=='workspaceSave':
                chart=json.loads(body['data']['pusula_terminal_v5'])
                if chart.get('set',{}).get('tz')==rejected_tz:
                    attempts['full']+=1
                    return route.fulfill(status=413,json={'error':'fixture rejected profile edit'})
                if any(r.get('id')=='premium_recovery' for r in chart.get('journal',[])):
                    attempts['journal']+=1
        except (ValueError,KeyError,AttributeError,TypeError):
            pass
        return route.continue_()
    desktop.route('**/v1/account/workspace',reject_profile)
    desktop.evaluate("""(tz) => {
      workspaceTest.state.set.tz=tz;
      const t=Date.now();
      workspaceTest.state.journal.push({id:'premium_recovery',botTag:'AVWAP-3X',side:'LONG',status:'open',pnl:3,source:'ai_sim',sym:'BTCUSDT.P',tf:'1G',entry:100,qty:1,value:100,mark:103,entryAt:t,t:null,testExchange:'bnf'});
      workspaceTest.saveState();
    }""",rejected_tz)
    # The phone must receive the real row even though the full save was rejected.
    phone.bring_to_front()
    # Restoring the full workspace can reload the phone between polls.
    # Wait for the app binding in the new document, then require the same row.
    phone.wait_for_function("typeof accountWorkspace !== 'undefined' && accountWorkspace.readTestJournal()?.some(r=>r.id==='premium_recovery')",timeout=35000)
    expect(phone.locator('[data-radar-bot="AVWAP-3X"] .pc-premium-long .pc-premium-val')).to_have_text("1")
    assert attempts['full']>0 and attempts['journal']>0,attempts
    assert desktop.evaluate("workspaceTest.state.set.tz")==rejected_tz
    assert phone.evaluate("JSON.parse(localStorage.getItem('pusula_terminal_v5')||'{}').set?.tz")==prior_tz
    desktop.unroute('**/v1/account/workspace',reject_profile)
    print("PASS rejected full profile save still publishes independent same-account paper fill")
    print("PASS signed premium two-device AVWAP alias, long/short, closed P&L, WR and automatic closure")
    # UI contract only: actual alarm/account isolation is tested by Miniflare.
    pilot={'session':None}
    def spot_fixture(route):
        x=route.request.post_data_json
        assert route.request.headers.get('authorization','').startswith('Bearer ')
        assert x['market']=='KRAKEN_SPOT_PAPER'
        if x['action']=='start':
            assert x['policy']['leverage']==1 and x['symbol']=='BTCUSDT'
            pilot['session']={'state':'running','market':'KRAKEN_SPOT_PAPER','symbol':'BTCUSDT','policy':x['policy'],'history':[],'cash':1000,'equity':1000,'polls':2,'lastCheckedAt':1,'lastClosedAt':1}
        elif x['action']=='stop':
            pilot['session']['state']='paused'
        route.fulfill(json={'session':pilot['session']})
    desktop.route('**/v1/spot-paper',spot_fixture)
    phone.route('**/v1/spot-paper',spot_fixture)
    desktop.bring_to_front()
    open_profile(desktop)
    d=desktop.locator('#accountSpotPaper')
    d.locator(':scope > summary').click()
    expect(d.locator('[data-cloud-spot=start]')).to_be_disabled()
    d.locator('[data-cloud-spot=save]').click()
    expect(d.locator('[data-cloud-spot=start]')).to_be_enabled()
    d.locator('[data-cloud-spot=start]').click()
    expect(d.locator('#accountSpotStatus')).to_contain_text('Sunucuda açık')
    phone.bring_to_front()
    open_profile(phone)
    q=phone.locator('#accountSpotPaper')
    q.locator(':scope > summary').click()
    expect(q.locator('#accountSpotStatus')).to_contain_text('Sunucuda açık')
    q.locator('[data-cloud-spot=stop]').click()
    expect(q.locator('#accountSpotStatus')).to_contain_text('Sunucuda durduruldu')
    print("PASS account-scoped cloud spot pilot save/start, phone status and stop UI")
    phone.context.close()
    desktop.context.close()


def market_connection_recovers(browser, devices):
    from urllib.parse import urlsplit, parse_qs
    from time import time
    for mode in ("desktop", "iPhone 13"):
        opts={"viewport":{"width":1366,"height":820}} if mode=="desktop" else devices[mode]
        page=browser.new_page(**opts,locale="tr-TR")
        page.set_default_timeout(18000)
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*",lambda ws:None)
        page.add_init_script("""localStorage.setItem('pusula_terminal_v5',JSON.stringify({symKey:'BTCUSDT.P',tfKey:'30d'}));
          localStorage.setItem('pusulachart_avwap3x_weekly_tf_v1',JSON.stringify({lastRunAt:Date.now(),pairs:{}}));""")
        requests=[]
        online=False
        def market(route):
            query=parse_qs(urlsplit(route.request.url).query)
            if query.get("symbol")!=["BTCUSDT"] or query.get("interval")!=["30m"]:
                return route.abort()
            requests.append(int(query["limit"][0]))
            if not online:
                return route.fulfill(status=503,json={"error":"fixture timeout"},headers={"access-control-allow-origin":"*"})
            ms=1800000
            latest=int(time()*1000)//ms*ms
            prices=[[latest-(59-i)*ms,"44000","44100","43900","44000","10",latest-(58-i)*ms-1,
                     "440000","20","5","220000","0"] for i in range(60)]
            return route.fulfill(json=prices,headers={"access-control-allow-origin":"*"})
        page.route("https://fapi.binance.com/fapi/v1/klines?**",market)
        page.goto(URL,wait_until="domcontentloaded")
        expect(page.locator("#chartConnectionNotice")).to_be_visible()
        expect(page.locator("#chartConnectionText")).to_contain_text("yeniden deneniyor")
        assert page.title()=="BTCUSDT.P · PusulaChart",page.title()
        assert not page.locator("#liveDot").evaluate("(el)=>el.classList.contains('ok')")
        page.evaluate("document.fonts.dispatchEvent(new Event('loadingdone'))")
        if mode=="desktop":
            page.wait_for_function("""() => document.querySelector('#chartConnectionNotice').checkVisibility()""")
            online=True
        else:
            online=True
            page.tap("#chartConnectionRetry")
        expect(page.locator("#chartConnectionNotice")).not_to_be_visible(timeout=16000)
        page.wait_for_function("document.querySelector('#liveDot').classList.contains('ok')",timeout=16000)
        assert "44.000" in page.title(),page.title()
        assert requests[0]==1000
        if mode=="desktop":
            assert 240 in requests,requests
        assert not errors,errors
        page.context.close()
    print("PASS Binance chart failure: no fabricated quote, automatic refresh on desktop, manual retry on iPhone and clean font event")



def binance_usdm_chart_backup(browser):
    from urllib.parse import urlsplit, parse_qs
    from time import time
    for primary_status in (503, 429):
        page=browser.new_page(viewport={"width":1366,"height":820},locale="tr-TR")
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*",lambda ws:None)
        page.add_init_script("""localStorage.setItem('pusula_terminal_v5',JSON.stringify({symKey:'BTCUSDT.P',tfKey:'30d'}));
          localStorage.setItem('pusulachart_avwap3x_weekly_tf_v1',JSON.stringify({lastRunAt:Date.now(),pairs:{}}));""")
        attempts=[]
        def market(route):
            url=urlsplit(route.request.url)
            query=parse_qs(url.query)
            if query.get("symbol")!=["BTCUSDT"] or query.get("interval")!=["30m"]:
                return route.abort()
            attempts.append((url.hostname,int(query["limit"][0])))
            headers={"access-control-allow-origin":"*"}
            if url.hostname=="fapi.binance.com":
                return route.fulfill(status=primary_status,json={"error":"fixture"},headers={**headers,"retry-after":"120"} if primary_status==429 else headers)
            ms=1800000
            latest=int(time()*1000)//ms*ms
            prices=[[latest-(59-i)*ms,"44000","44100","43900","44000","10",latest-(58-i)*ms-1,
                     "440000","20","5","220000","0"] for i in range(60)]
            return route.fulfill(json=prices,headers=headers)
        page.route("https://fapi.binance.com/fapi/v1/klines?**",market)
        page.route("https://www.binance.com/fapi/v1/klines?**",market)
        page.goto(URL,wait_until="domcontentloaded")
        if primary_status==503:
            page.wait_for_function("document.querySelector('#liveDot').classList.contains('ok')")
            assert "44.000" in page.title(),page.title()
            expect(page.locator("#chartConnectionNotice")).not_to_be_visible()
            assert attempts[:2]==[("fapi.binance.com",1000),("www.binance.com",1000)],attempts
        else:
            expect(page.locator("#chartConnectionText")).to_contain_text("Binance geçici istek sınırı")
            expect(page.locator("#chartConnectionText")).to_contain_text("sonrası yeniden denenecek")
            assert attempts and all(host=="fapi.binance.com" for host,_ in attempts),attempts
            assert page.title()=="BTCUSDT.P · PusulaChart",page.title()
            assert page.evaluate("Number(localStorage.getItem('pc.futures.rest.cooldown.bnf')) > Date.now()")
            request_count=len(attempts)
            page.click("#chartConnectionRetry")
            page.wait_for_timeout(6500) # automatic polling must not send new calls during Retry-After
            expect(page.locator("#chartConnectionText")).to_contain_text("Binance geçici istek sınırı")
            assert len(attempts)==request_count,attempts
        page.context.close()
    print("PASS BTCUSDT.P 30m: Binance backup restores chart on 503; 429 respects cooldown without retries or host switch")


def compact_avwap_controls(browser):
    page=browser.new_page(viewport={"width":1366,"height":820},locale="tr-TR")
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket("**/*",lambda ws:None)
    instrument_chart(page)
    page.goto(URL)
    page.evaluate("workspaceTest.openRadarControls()")
    page.click("#scAvwap3xPerfBtn")
    expect(page.locator("#scAvwap3xgRisk")).not_to_be_visible()
    expect(page.locator("#scAvwap3xOptSymSel")).not_to_be_visible()
    row=page.locator('[data-radar-bot="AVWAP-3X"]')
    expect(row.locator('.radar-bot-kur')).to_be_visible()
    expect(page.locator("#scAvwap3xgMobileStart")).not_to_be_visible()
    expect(page.locator("#scAvwapMobileJournal")).to_be_visible()
    page.click("#scAvwap3xOptBox > summary")
    expect(page.locator("#scAvwap3xOptSymSel")).to_be_visible()
    page.click("#scAvwap3xOptBox > summary")
    page.click("#scAvwap3xgSettings > summary")
    expect(page.locator("#scAvwap3xgRisk input[type=range]")).to_have_count(1)
    page.locator("#scAvwap3xgLeverage").press("End")
    page.fill("#scAvwap3xgBalance","1000")
    page.fill("#scAvwap3xgMargin","20")
    page.fill("#scAvwap3xgMaxOpen","5")
    page.fill("#scAvwap3xgMaxScan","2")
    expect(page.locator("#scAvwap3xgScoreFloor")).to_have_count(0)
    expect(page.locator("#scAvwap3xgSize")).to_have_text("200 USDT")
    expect(page.locator("#scAvwap3xgTotal")).to_have_text("1.000 USDT")
    expect(page.locator("#scAvwap3xgRiskPct")).to_have_text("%10")
    expect(page.locator("#scAvwap3xgStop")).to_be_disabled()
    assert page.locator("#scAvwap3xgVolumeTop option").evaluate_all("(els)=>els.map(el=>el.value)")==["25","50","75","100"]
    expect(page.locator("#scAvwap3xgExchange")).to_have_count(0)
    page.select_option("#scAvwap3xgVolumeTop","25")
    page.click("#scAvwap3xgSave")
    assert page.evaluate("workspaceTest.state.avwap3xgRisk.exchange")== "bnf"
    assert page.evaluate("workspaceTest.state.avwap3xgRisk.volumeTop")==25
    page.click("#scAvwap3xgSettings > summary")
    expect(page.locator("#scAvwap3xgRisk")).not_to_be_visible()
    assert page.locator(".avwap3xg-test-row").evaluate("(el)=>getComputedStyle(el).flexWrap")=="nowrap"
    expect(row.locator(".radar-row-ex")).to_have_value("bnf")
    row.locator(".radar-bot-kur").click()
    expect(row.locator(".radar-bot-state")).to_have_text("Çalışıyor")
    assert page.evaluate("pcRadarAlarmBridge.list().filter(a=>a.bot==='AVWAP-3X'&&a.active).length")==1
    assert page.evaluate("pcRadarAlarmBridge.list().find(a=>a.bot==='AVWAP-3X').exchange") == "bnf"
    row.locator(".radar-bot-stop").click()
    expect(row.locator(".radar-bot-state")).to_have_text("Durdu")
    assert page.evaluate("pcRadarAlarmBridge.list().find(a=>a.bot==='AVWAP-3X').active") is False
    assert page.evaluate("""() => {
      const n=Date.now(), quote={venue:'usd-m',bid:100,ask:101,receivedAt:n,exchangeAt:n-40};
      return pcOpenAiSimTrade({sym:'BTCUSDT.P',signalClose:100},{decision:'AL',confidence:95,score:100},
        {bot:'AVWAP-3X'},quote) === null;
    }""")
    expect(row.locator(".radar-row-ex")).to_have_value("bnf")
    row.locator(".radar-bot-kur").click()
    expect(row.locator(".radar-bot-state")).to_have_text("Çalışıyor")
    assert page.evaluate("pcRadarAlarmBridge.list().filter(a=>a.bot==='AVWAP-3X').length")==1
    page.context.close()
    print("PASS compact AVWAP-3XG sizing, risk, ranking without score floor, functional Start/Stop and no duplicate alarms")



def avwap_live_scan_uses_usdm_backup(browser, strategy_error=False):
    from urllib.parse import urlsplit,parse_qs
    from time import time,sleep
    page=browser.new_page(viewport={"width":1366,"height":820},locale="tr-TR")
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket("**/*",lambda ws:None)
    page.add_init_script("""localStorage.setItem('pusulachart_avwap3x_weekly_tf_v1',JSON.stringify({
        lastRunAt:0,pairs:{'AVXTESTUSDT.P':{tf:'1s',marketType:'USDM'}},runs:{}}));""")
    instrument_chart(page)
    headers={"access-control-allow-origin":"*"}
    entries=[{"symbol":"AVXTESTUSDT","baseAsset":"AVXTEST","quoteAsset":"USDT",
              "status":"TRADING","contractType":"PERPETUAL"}]
    funding_calls=[]
    def primary(route):
        if "fundingRate?symbol=AVXTESTUSDT" in route.request.url:
            funding_calls.append(route.request.url)
        route.fulfill(status=503,json={"error":"fixture"},headers=headers)
    page.route("https://fapi.binance.com/**",primary)
    page.route("https://www.binance.com/fapi/v1/exchangeInfo",lambda r:r.fulfill(json={"symbols":entries},headers=headers))
    seen=[]
    steps={"5m":300000,"15m":900000,"30m":1800000,"1h":3600000,"4h":14400000,"1d":86400000,"1w":604800000}
    def candles(route):
        u=urlsplit(route.request.url)
        q=parse_qs(u.query)
        interval=q["interval"][0]; limit=int(q["limit"][0]); ms=steps.get(interval,14400000)
        if q.get("symbol")!=["AVXTESTUSDT"] and not (limit==360 and q.get("symbol")==["BTCUSDT"]):
            return route.abort()
        seen.append((u.hostname,limit,interval))
        if limit==150:
            sleep(.5)
            if strategy_error:
                return route.fulfill(status=503,json={"error":"fixture"},headers=headers)
        end=int(q["endTime"][0]) if "endTime" in q else int(time()*1000)//ms*ms-1
        rows=[]
        for i in range(limit):
            ct=end-(limit-1-i)*ms
            c=100+i/100
            taker_buy = "3" if limit == 150 and limit-6 <= i < limit-3 else "7"
            rows.append([ct-ms+1,str(c),str(c+1),str(c-1),str(c),"10",ct,"1000","20",taker_buy,"500","0"])
        return route.fulfill(json=rows,headers=headers)
    page.route("https://www.binance.com/fapi/v1/klines?**",candles)
    books=[]
    def book(route):
        books.append(route.request.url)
        route.fulfill(json=[{"symbol":"AVXTESTUSDT","askPrice":"101.50","bidPrice":"101.49","time":int(time()*1000)}],headers=headers)
    page.route("https://www.binance.com/fapi/v1/ticker/bookTicker",book)
    page.goto(URL)
    page.evaluate("workspaceTest.openRadarControls()")
    page.click("#scAvwap3xPerfBtn")
    page.click("#scAvwap3xgSettings > summary")
    page.select_option("#scAvwap3xgVolumeTop","25")
    # Exercise the historical fixed 30m configuration and its USD-M backup
    # contract; the new nine-frame scanner is tested separately.
    expect(page.locator("#scAvwap3xgFrames")).to_have_value("all")
    page.evaluate("""()=>{workspaceTest.state.avwap3xgRisk={...(workspaceTest.state.avwap3xgRisk||{}),frames:'single'};pcRenderAvwap3xgRisk()}""")
    assert page.locator("#scAvwap3xgFrames").evaluate("el=>PusulaBotTime.get(el)")=="single"
    expect(page.locator("#scAvwap3xgFrames option[value=single]")).to_have_count(0)
    page.click("#scAvwap3xgSave")
    assert page.evaluate("workspaceTest.state.avwap3xgRisk.frames")== "single"
    page.click("#scAvwap3xgSettings > summary")
    card=page.locator('[data-radar-bot="AVWAP-3X"]')
    expect(card.locator(".radar-row-ex")).to_have_value("bnf")
    expect(card.locator(".radar-row-tf")).to_be_disabled()
    expect(card.locator(".radar-row-tf")).to_have_value("30d")
    expect(page.locator("#scAvwap3xWeeklyRunBtn")).to_have_count(0)
    expect(page.locator("#scAvwap3xOptRunBtn")).to_have_count(0)
    page.evaluate("""() => {
      const el=document.querySelector('#scAvwapRadarStatus .avwap-radar-state');
      window.sawRadarRunning=false;
      new MutationObserver(()=>{if(el.dataset.state==='running') window.sawRadarRunning=true;})
        .observe(el,{attributes:true,attributeFilter:['data-state']});
    }""")
    card.locator(".radar-bot-kur").click()
    radar=page.locator("#scAvwapRadarStatus .avwap-radar-state")
    card.locator(".radar-bot-admin > summary").click()
    row=card.locator(".radar-bot-admin .avwap-radar-state")
    page.wait_for_function("window.sawRadarRunning")
    if strategy_error:
        expect(row).to_have_text("Bot durdu",timeout=15000)
        expect(radar).to_have_css("color","rgb(220, 38, 38)")
        expect(radar.locator(".avwap-radar-sweep")).to_have_css("animation-name","none")
        expect(page.locator("#scAvwap3xgScanStatus")).to_contain_text("Strateji mumları alınamadı")
        assert not books, books
        page.context.close()
        print("PASS KUR shows green radar during scan; strategy data error gives static red Bot durdu")
        return
    page.wait_for_function("""() => pcRadarAlarmBridge.list().some(a =>
        a.bot==='AVWAP-3X' && a.allBotHits?.some(h=>h.sym==='AVXTESTUSDT.P'))""",timeout=35000)
    assert {(n,tf) for _,n,tf in seen} == {(500,"4h"), (150,"30m")},seen
    assert not funding_calls,funding_calls
    assert books,books
    assert page.evaluate("""() => {
      const alarm=pcRadarAlarmBridge.list().find(a=>a.bot==='AVWAP-3X');
      const h=alarm.allBotHits.find(h=>h.sym==='AVXTESTUSDT.P');
      return alarm.tf==='30d' && h.autoTfK==='30d' && Math.abs(h.avwap3xgFlow.pressure-.8)<1e-9 &&
        !Object.hasOwn(h.avwap3xgFlow,'fundingChange') &&
        JSON.parse(localStorage.getItem('pusulachart_avwap3x_weekly_tf_v1')).pairs['AVXTESTUSDT.P'].tf==='1s';
    }""")
    # A legacy saved time frame must not override the fixed strategy.
    page.evaluate("""() => {
      const a=pcRadarAlarmBridge.list().find(a=>a.bot==='AVWAP-3X');
      a.tf='4s'; a.allBotHits=[];
    }""")
    card.locator("[data-al-act=check]").click()
    page.wait_for_function("""() => pcRadarAlarmBridge.list().some(a=>a.bot==='AVWAP-3X' &&
      a.tf==='4s' && a.allBotHits?.some(h=>h.autoTfK==='30d'))""")
    assert {(n,tf) for _,n,tf in seen} == {(500,"4h"), (150,"30m")},seen
    assert not funding_calls,funding_calls
    expect(page.locator("#scAvwap3xgScanStatus")).to_contain_text("Bot taraması: 1/1 parite değerlendirildi")
    expect(page.locator("#scAvwap3xPerfBody")).to_contain_text("AVXTESTUSDT.P")
    expect(row).to_have_text("Tarama bekleniyor")
    expect(radar.locator(".avwap-radar-sweep")).to_have_css("animation-name","none")
    card.locator(".radar-bot-stop").click()
    expect(row).to_have_text(re.compile("Bot durdu|Açık işlemler izleniyor"))
    page.click("#scAvwap3xOptBox > summary")
    page.select_option("#scAvwap3xOptSymSel","BTCUSDT.P")
    page.click("#scAvwap3xBtRunBtn")
    expect(page.locator("#scAvwap3xBtSummary")).to_contain_text("BTCUSDT.P · 30 dk geçmiş mum testi")
    assert ("www.binance.com",360,"30m") in seen,seen
    page.context.close()
    print("PASS fixed 30m scans and manual history, legacy overrides ignored, pressure only, UI and USD-M backup")


def journal_filtered_clear(browser, devices):
    handle, password = "clear_" + secrets.token_hex(5), secrets.token_urlsafe(24)
    desktop = device(browser, 1366, instrument=True)
    desktop.evaluate('''() => {
      const {state,saveState}=workspaceTest;
      const row=(id,source,t,quote='USD',status='closed')=>({id,source,t,quote,status,sym:'BTCUSDT.P',
        pnl:5,entryAt:Date.UTC(2026,11,12),entry:100,qty:1,value:100,side:'LONG',botTag:'AVWAP-3X'});
      state.journal=[row('remove','ai_sim',Date.UTC(2026,11,13)),
        row('older','ai_sim',Date.UTC(2026,10,15)),row('other','paper',Date.UTC(2026,11,14)),
        row('other_unit','ai_sim',Date.UTC(2026,11,15),'EUR'),row('open','ai_sim',null,'USD','open')];
      saveState();
    }''')
    authenticate(desktop, handle, password, register=True)
    desktop.on("dialog", lambda dialog: dialog.accept())
    with desktop.expect_navigation(wait_until="domcontentloaded"):
        desktop.click("[data-cloud-sync=seed]")
    desktop.wait_for_function("PusulaAccountWorkspace.readJournalReport()?.rows.length===5")
    phone = browser.new_page(**devices["iPhone 13"], locale="tr-TR")
    phone.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    phone.route_web_socket("**/*",lambda ws:None)
    instrument_chart(phone)
    phone.goto(URL+"?hesap=giris")
    phone.fill("[data-account-form=login] [name=handle]",handle)
    phone.fill("#accountLoginPassword",password)
    with phone.expect_navigation(wait_until="domcontentloaded"):
        phone.tap("[data-account-form=login] button[type=submit]")
    phone.wait_for_function("PusulaAccountWorkspace.readJournalReport()?.rows.length===5")
    phone.evaluate("workspaceTest.setDockPanel('journal',true)")
    phone.select_option("#j-dash-source","backtest")
    phone.select_option("#j-month","2026-12")
    phone.select_option("#j-unit","USD")
    clear=phone.locator("#j-clear-all-btn")
    expect(clear).to_be_visible()
    clear.tap()
    expect(phone.locator("#jClearConfirmModal")).to_be_visible()
    expect(phone.locator("#jClearConfirmDesc")).to_contain_text("1 işlem silinecek")
    phone.tap("#jClearCancelBtn")
    expect(phone.locator("#jClearConfirmModal")).not_to_be_visible()
    assert phone.evaluate("PusulaAccountWorkspace.readJournalReport().rows.length")==5
    clear.tap()
    phone.tap("#jClearConfirmBtn")
    phone.wait_for_function("PusulaAccountWorkspace.readJournalReport()?.rows.length===4")
    assert set(phone.evaluate("PusulaAccountWorkspace.readJournalReport().rows.map(r=>r.id)"))=={"older","other","other_unit","open"}
    desktop.bring_to_front()
    desktop.wait_for_function("PusulaAccountWorkspace.readJournalReport()?.rows.length===4",timeout=30000)
    phone.context.close()
    desktop.context.close()
    print("PASS mobile Panel confirmation, cancellation and cloud deletion limited to the displayed month, source and currency")


def shared_journal_daily_profit(browser, devices):
    handle, password = "journal_" + secrets.token_hex(5), secrets.token_urlsafe(24)
    desktop = device(browser, 1366, instrument=True)
    desktop.on("dialog", lambda dialog: dialog.accept())
    desktop.evaluate('''() => {
      const {state,saveState}=workspaceTest;
      state.set.tz='Europe/Istanbul';
      const t=Date.UTC(2026,11,15,22,10);
      const row=(id,source,pnl,quote='USD')=>({id,source,pnl,quote,sym:'LINKUSDT',side:'LONG',
        status:'closed',t,entryAt:t-60000,entry:100,stop:90,target:150,qty:1,value:100,botTag:'AVWAP-3X'});
      state.journal=[row('calendar_sim','ai_sim',106),row('calendar_paper','paper',44),
        row('calendar_other_currency','projection',80,'EUR'),{...row('calendar_open','ai_sim',700),status:'open',t:null}];
      saveState();
    }''')
    authenticate(desktop, handle, password, register=True)
    expect(desktop.locator("#accountWorkspaceStatus")).to_contain_text("Önce ana bilgisayar")
    with desktop.expect_navigation(wait_until="domcontentloaded"):
        desktop.click("[data-cloud-sync=seed]")
    desktop.wait_for_function("PusulaAccountWorkspace.readJournalReport()?.rows.length===4")

    phone=browser.new_page(**devices["iPhone 13"],locale="tr-TR")
    phone.route("**/*",lambda route: route.continue_() if route.request.url.startswith(URL) else route.abort())
    phone.route_web_socket("**/*",lambda ws: None)
    instrument_chart(phone)
    phone.goto(URL+"?hesap=giris")
    phone.fill("[data-account-form=login] [name=handle]",handle)
    phone.fill("#accountLoginPassword",password)
    with phone.expect_navigation(wait_until="domcontentloaded"):
        phone.tap("[data-account-form=login] button[type=submit]")
    phone.wait_for_function("PusulaAccountWorkspace.readJournalReport()?.rows.length===4")
    open_profile(phone)
    expect(phone.locator("#accountWorkspaceStatus")).to_contain_text("eşitlendi")
    phone.tap("[data-cloud-sync=history]")
    expect(phone.locator("#accountWorkspaceHistory button").first).to_contain_text("Sürüm")
    expect(phone.locator("#accountWorkspaceStatus")).to_contain_text("eşitlendi")
    phone.keyboard.press("Escape")

    selector='[data-j-day="2026-12-16"]'
    for page in (phone,desktop):
        page.evaluate("workspaceTest.setDockPanel('journal',true)")
        row=page.locator(selector)
        expect(row).to_have_attribute("data-j-net","+150,00")
        expect(row).to_have_attribute("data-j-count","2")
        expect(page.locator('[data-j-day="2026-12-15"]')).to_have_attribute("data-j-net","0,00")
        expect(page.locator("#j-unit")).to_have_value("USD")

    # Simulate stale in-memory data only during the render, not during a real
    # workspace save; otherwise a later test may upload fixture deletions.
    phone.evaluate("""() => {
      const {state}=workspaceTest, journal=state.journal, tz=state.set.tz;
      try {
        state.journal=journal.filter(row=>row.id==='calendar_sim');
        state.set.tz='UTC';
        dispatchEvent(new Event('pusula-cloud-test-journal'));
      } finally {
        state.journal=journal;
        state.set.tz=tz;
      }
    }""")
    expect(phone.locator(selector)).to_have_attribute("data-j-net","+150,00")
    desktop.bring_to_front()
    open_profile(desktop)
    desktop.evaluate('''() => {
      const {state,saveState}=workspaceTest;
      const open=state.journal.find(row=>row.id==='calendar_open');
      if (!open || open.status!=='open') throw Error('fixture must still be open');
      Object.assign(open,{status:'closed',t:Date.UTC(2026,11,16,12),pnl:25});
      saveState();
    }''')
    desktop.click("[data-cloud-sync=apply]")
    expect(desktop.locator("#accountWorkspaceStatus")).to_contain_text("eşitlendi")
    expect(desktop.locator(selector)).to_have_attribute("data-j-net","+175,00")
    phone.bring_to_front()
    expect(phone.locator(selector)).to_have_attribute("data-j-net","+175,00",timeout=25000)
    expect(phone.locator(selector)).to_have_attribute("data-j-count","3")
    phone.locator("#j-dash-source").evaluate("(el)=>{el.value='backtest';el.dispatchEvent(new Event('change'));}")
    expect(phone.locator(selector)).to_have_attribute("data-j-net","+131,00")
    phone.locator("#j-dash-source").evaluate("(el)=>{el.value='all';el.dispatchEvent(new Event('change'));}")

    # Publish a new open row while an unrelated workspace conflict is parked.
    # The desktop's old base never contains the row, so closing it later must
    # advance the already-published open row independently, without a reload.
    desktop.context.set_offline(True)
    desktop.evaluate("workspaceTest.state.favLists[0].name='MASAÜSTÜ TASLAK';workspaceTest.saveState()")
    open_profile(phone)
    phone.evaluate("""() => {
      const {state,saveState}=workspaceTest;
      const report=accountWorkspace.readJournalReport();
      state.journal=structuredClone(report.rows);
      state.set.tz='Europe/Istanbul';
      state.favLists[0].name='TELEFON BULUT';
      saveState();
    }""")
    with phone.expect_response(lambda r:r.url.endswith('/v1/account/workspace')
            and 'TELEFON BULUT' in (r.request.post_data or '') and r.ok,timeout=22000):
        phone.tap("[data-cloud-sync=apply]")
    phone.wait_for_function("window.workspaceTest && !accountWorkspace.dirty()")
    desktop.context.set_offline(False)
    expect(desktop.locator("[data-cloud-sync=use-cloud]")).to_be_visible(timeout=24000)
    desktop.bring_to_front()
    desktop.evaluate("""() => {
      const {state,saveState}=workspaceTest;
      state.journal.push({...state.journal[0],id:'partial_calendar_open',sym:'ADAUSDT',
        status:'open',entryAt:Date.UTC(2026,11,16,12),t:null,pnl:0});
      saveState();
    }""")
    phone.bring_to_front()
    phone.wait_for_function("""accountWorkspace.readJournalReport()?.rows.some(
      r=>r.id==='partial_calendar_open' && r.status==='open')""",timeout=25000)
    desktop.bring_to_front()
    desktop.evaluate("""() => {
      const {state,saveState}=workspaceTest;
      Object.assign(state.journal.find(r=>r.id==='partial_calendar_open'),
        {status:'closed',t:Date.UTC(2026,11,16,13),pnl:3});
      saveState();
    }""")
    expect(desktop.locator(selector)).to_have_attribute("data-j-net","+178,00",timeout=23000)
    assert desktop.evaluate("workspaceTest.state.favLists[0].name")=="MASAÜSTÜ TASLAK"
    expect(desktop.locator("[data-cloud-sync=use-cloud]")).to_be_visible()
    phone.bring_to_front()
    phone.evaluate("workspaceTest.setDockPanel('journal',true)")
    expect(phone.locator(selector)).to_have_attribute("data-j-net","+178,00",timeout=25000)
    expect(phone.locator(selector)).to_have_attribute("data-j-count","4")
    assert phone.evaluate("workspaceTest.state.favLists[0].name")=="TELEFON BULUT"
    phone.context.close()
    desktop.context.close()
    print("PASS common calendar P&L across desktop/iPhone, stale local data, midnight, other currency, and closure while a workspace conflict remains")


def mobile_journal_shortcut(browser, devices):
    phone = browser.new_page(**devices['iPhone 13'], locale='tr-TR')
    phone.route('**/*', lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    phone.route_web_socket('**/*', lambda ws: None)
    phone.goto(URL)
    tools = phone.locator('#pcMobToolsMidBtn')
    stack = phone.locator('#pcMobToolsStack')
    tools.tap()
    expect(stack).to_have_css('opacity', '1')
    expect(stack.locator('button').nth(4)).to_have_text('STRATEJİ TESTET')
    expect(stack.locator('button').nth(5)).to_have_text('İşlem Günlüğü')
    journal = stack.locator('[data-mtool5=journal]')
    strategy = stack.locator('[data-mtool5=strat]')
    assert journal.bounding_box()['y'] > strategy.bounding_box()['y']
    journal.tap()
    expect(phone.locator('#dock')).to_have_attribute('data-dock-kind', 'journal')
    expect(phone.locator('[data-j-view=backtest]')).to_have_attribute('aria-pressed', 'true')
    expect(stack).to_have_css('opacity', '0')
    phone.reload()
    tools.tap()
    expect(stack).to_have_css('opacity', '1')
    strategy.tap()
    expect(phone.locator('#dock')).to_have_attribute('data-dock-kind', 'strat')
    phone.context.close()
    print('PASS mobile Göstergeler: İşlem Günlüğü below Test Et; both shortcuts open distinct views')


def profile_immediate_close_recovery(browser, devices):
    """Actual account transport, an iPhone-like cold start, and a suspended paint queue."""
    def prepare(page):
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket('**/*',lambda ws:None)
        instrument_chart(page)
        page.on('dialog',lambda d:d.accept())
        return page
    change_chart="""()=>{
      const h=workspaceTest,raf=window.requestAnimationFrame;
      try { window.requestAnimationFrame=()=>0; h.pickSym(h.resolveSym('ETHUSDT'));h.setTimeframe('5d'); }
      finally {window.requestAnimationFrame=raf;}
      const current=JSON.parse(accountWorkspace.storage.getItem(h.CHART_STATE_STORAGE));
      return [current.symKey,current.tfKey];
    }"""
    local_context=browser.new_context(**devices['iPhone 13'],locale='tr-TR',service_workers='block')
    local=prepare(local_context.new_page());local.goto(URL)
    assert local.evaluate(change_chart)==['ETHUSDT','5d']
    local.evaluate("workspaceTest.applyTheme('auto')")
    local.evaluate("""()=>{workspaceTest.applyDrawings([{id:'local-durable-line',type:'hline',pts:[{t:Date.now()-1000,p:100}],style:workspaceTest.makeDrawStyle('hline')}]);workspaceTest.state.favLists[0].name='ANLIK YEREL';workspaceTest.saveState()}""")
    assert local.evaluate("JSON.parse(localStorage.getItem('pusulachart_guest_layouts_v1')).layouts[0].sym")=="ETHUSDT"
    local.close();local=prepare(local_context.new_page());local.goto(URL)
    assert local.evaluate("[workspaceTest.state.symKey,workspaceTest.activeTimeframe(),workspaceTest.state.theme,workspaceTest.state.favLists[0].name,workspaceTest.drawingsOf().some(x=>x.id==='local-durable-line')]")==['ETHUSDT','5d','auto','ANLIK YEREL',True]
    local_context.close()
    print('PASS immediate local symbol/frame/theme/drawing/watchlist and profile layout across new tab, no manual save',flush=True)

    handle,password='liveprofile_'+secrets.token_hex(5),secrets.token_urlsafe(24)
    desktop=device(browser,1366,instrument=True);desktop.on('dialog',lambda d:d.accept())
    desktop.evaluate("""()=>{const h=workspaceTest,t=Date.now()-60000,
      row=(id,sym,status='open')=>({id,sym,status,botTag:'AVWAP-3X',source:'ai_sim',tf:'4s',side:'LONG',entry:100,qty:1,value:100,entryAt:t,mark:100,pnl:status==='closed'?1:0,...(status==='closed'?{t:t+1000,exit:101}:{})});
      h.state.journal=[row('old-closed-profile','BTCUSDT','closed'),row('remote-closure-profile','ETHUSDT'),row('remote-deleted-profile','LINKUSDT')];
      h.state.favLists=[{id:'liveprofile-list',name:'ESKI LISTE',pairs:['BTCUSDT']}];h.state.watchActiveId='liveprofile-list';h.saveState();
      const store=h.readLayoutStore().holder;store.autoSync=false;localStorage.setItem('pusulachart_guest_layouts_v1',JSON.stringify(store));
    }""")
    authenticate(desktop,handle,password,register=True)
    desktop.wait_for_function("accountWorkspace.paperOwner() && !accountWorkspace.active()")
    verified_owner=desktop.evaluate('accountWorkspace.paperOwner()')
    with desktop.expect_navigation(wait_until='domcontentloaded'):desktop.click('[data-cloud-sync=seed]')
    desktop.wait_for_function("accountWorkspace.paperOwner()")
    assert desktop.evaluate('accountWorkspace.paperOwner()')==verified_owner
    saved_layout=desktop.evaluate("accountWorkspace.storage.getItem(accountWorkspace.layoutsKey)")
    assert saved_layout and json.loads(saved_layout)['autoSync'] is False
    owner=desktop.evaluate('accountWorkspace.paperOwner()')
    # A normal online edit persists without waiting for a manual save button.
    with desktop.expect_response(lambda r:r.url.endswith('/v1/account/workspace') and r.request.post_data_json.get('action')=='workspaceSave' and 'AKTIF LISTE' in (r.request.post_data or '') and r.ok,timeout=25000):
        desktop.evaluate("workspaceTest.state.favLists[0].name='AKTIF LISTE';workspaceTest.saveState()")
    desktop.wait_for_function('!accountWorkspace.dirty()')
    context=browser.new_context(**devices['iPhone 13'],locale='tr-TR',service_workers='block')
    phone=prepare(context.new_page());phone.goto(URL+'?hesap=giris')
    phone.fill('[name=handle]',handle);phone.fill('#accountLoginPassword',password)
    with phone.expect_navigation(wait_until='domcontentloaded'):phone.tap('[data-account-form=login] button[type=submit]')
    phone.wait_for_function('accountWorkspace.paperOwner()')
    phone.wait_for_function("async()=>Boolean(await accountWorkspace.mobileSession.read())")
    assert phone.evaluate('accountWorkspace.paperOwner()')==owner
    context.set_offline(True)
    assert phone.evaluate(change_chart)==['ETHUSDT','5d']
    # Real theme entry point; profile write is on even when an old named-layout toggle is false.
    phone.evaluate("openChartSetModal('themes')")
    phone.get_by_role('button',name='Tam Şeffaf',exact=True).tap()
    phone.locator('#chartSetDone').tap()
    expect(phone.locator('html')).to_have_attribute('data-pc-neutral','clear')
    phone.evaluate("""()=>{const h=workspaceTest,t=Date.now()-1000;
      h.applyDrawings([{id:'profile-durable-line',type:'hline',pts:[{t,p:103}],style:h.makeDrawStyle('hline')}]);
      h.state.favLists[0].name='TELEFON ANLIK';h.state.favLists[0].pairs.push('ETHUSDT');
      const draft=h.state.journal.find(r=>r.id==='remote-closure-profile');draft.mark=102;draft.pnl=2;draft.tp1Taken=true;
      const deleted=h.state.journal.find(r=>r.id==='remote-deleted-profile');Object.assign(deleted,{status:'closed',t:Date.now(),exit:102,pnl:2});
      h.state.journal.push({id:'new-durable-paper-profile',sym:'ADAUSDT.P',status:'open',botTag:'STAR BOT',source:'ai_sim_mobile',researchPaper:true,mobileOwner:'profile-test-device',tf:'5m',side:'LONG',entry:100,qty:1,initialQty:1,value:100,entryAt:t,mark:100,pnl:0});
      if(!h.saveState())throw Error('profile fixture commit failed');
    }""")
    phone.tap('#pcMobRadarBtn');phone.locator('#starSettings').tap();phone.locator('.bot-chart-show[data-chart-bot=star]').tap()
    expect(phone.locator('#chartBotOrb-star')).not_to_have_attribute('hidden','')
    open_profile(phone)
    expect(phone.locator('#accountWorkspaceCard [data-profile-live-save]')).to_contain_text('bağlantı bekleniyor')
    # Simulate background suspension and then a genuinely new tab/browser storage restore.
    phone.evaluate("""()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new PageTransitionEvent('pagehide'));}""")
    assert phone.evaluate("""()=>{const d=JSON.parse(localStorage.getItem('pusula.account.pending-settings.v1.'+accountWorkspace.paperOwner())||'{}'),c=d.changes?.[workspaceTest.CHART_STATE_STORAGE];return c?.fields?.favLists?.after?.[0]?.name==='TELEFON ANLIK' && c.paperRows.some(x=>x.after.id==='new-durable-paper-profile')}""")
    persisted=context.storage_state(indexed_db=True)
    context.close()
    desktop.bring_to_front()
    with desktop.expect_response(lambda r:r.url.endswith('/v1/account/workspace') and r.request.post_data_json.get('action')=='workspaceSave' and 'desktop-remote-added' in (r.request.post_data or '') and r.ok,timeout=25000):
        desktop.evaluate("""()=>{const h=workspaceTest,r=h.state.journal.find(x=>x.id==='remote-closure-profile');Object.assign(r,{status:'closed',t:Date.now(),exit:107,pnl:7});h.state.journal=h.state.journal.filter(r=>r.id!=='remote-deleted-profile');h.state.favLists.push({id:'desktop-remote-added',name:'MASAÜSTÜ EKİ',pairs:['SOLUSDT']});h.saveState()}""")
    desktop.wait_for_function('!accountWorkspace.dirty()')
    reopened_context=browser.new_context(**devices['iPhone 13'],locale='tr-TR',service_workers='block',storage_state=persisted)
    second=prepare(reopened_context.new_page())
    second.add_init_script("if(!sessionStorage.getItem('profile-test-first-tab'))sessionStorage.setItem('profile-test-first-tab',String(!sessionStorage.getItem('pusula_account_workspace_v1')))")
    second.goto(URL)
    second.wait_for_function("window.PusulaAccountWorkspace?.paperOwner() && window.workspaceTest?.state.favLists[0].name==='TELEFON ANLIK'",timeout=30000)
    assert second.evaluate("sessionStorage.getItem('profile-test-first-tab')")=="true"
    assert second.evaluate("[workspaceTest.state.symKey,workspaceTest.activeTimeframe(),workspaceTest.state.favLists[0].pairs.includes('ETHUSDT'),workspaceTest.drawingsOf().some(x=>x.id==='profile-durable-line'),workspaceTest.state.favLists.some(x=>x.id==='desktop-remote-added')]")==['ETHUSDT','5d',True,True,True]
    expect(second.locator('html')).to_have_attribute('data-pc-neutral','clear')
    assert second.evaluate('accountWorkspace.storage.getItem(accountWorkspace.layoutsKey)')==saved_layout
    second.wait_for_function("!document.getElementById('chartBotOrb-star').hidden")
    assert second.evaluate("""()=>{const rows=workspaceTest.state.journal,r=rows.find(x=>x.id==='remote-closure-profile');return rows.filter(x=>x.id==='new-durable-paper-profile').length===1&&r.status==='closed'&&r.pnl===7&&!rows.some(x=>x.id==='remote-deleted-profile')&&rows.find(x=>x.id==='old-closed-profile').pnl===1}""")
    second.wait_for_function('!accountWorkspace.dirty()',timeout=30000)
    open_profile(second)
    expect(second.locator('#accountWorkspaceCard [data-profile-live-save]')).to_contain_text('bulut profili güncel')
    desktop.wait_for_function("accountWorkspace.readJournalReport()?.rows.some(x=>x.id==='new-durable-paper-profile')",timeout=30000)
    reopened_context.close();desktop.context.close()
    print('PASS immediate online cloud save, offline iPhone cold restore, exact chart, bot overlay, independent layout, preserved remote closure/deletion and new paper row',flush=True)


def account_reopen_session(browser, devices, mobile):
    handle, password = 'restore_' + secrets.token_hex(5), secrets.token_urlsafe(24)
    desktop = device(browser, 1366, instrument=True)
    desktop.on('dialog', lambda d: d.accept())
    desktop.evaluate('''() => {
      workspaceTest.state.favLists=[{id:'restore_fav',name:'KALICI OTURUM',pairs:['ETHUSDT']}];
      workspaceTest.state.watchActiveId='restore_fav';
      workspaceTest.saveState();
    }''')
    authenticate(desktop, handle, password, register=True)
    with desktop.expect_navigation(wait_until='domcontentloaded'):
        desktop.click('[data-cloud-sync=seed]')
    desktop.wait_for_function('accountWorkspace.active()')
    api = URL + 'v1/account'

    def reopened_device(storage=None):
        config = devices['iPhone 13'] if mobile else {'viewport':{'width':1366,'height':900}}
        ctx = browser.new_context(**config, locale='tr-TR', storage_state=storage)
        page = ctx.new_page()
        page.set_default_timeout(18000)
        page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket('**/*', lambda ws: None)
        page.on('dialog', lambda d: d.accept())
        return page

    def login(page):
        page.goto(URL+'?hesap=giris')
        page.fill('[name=handle]', handle)
        page.fill('#accountLoginPassword', password)
        with page.expect_navigation(wait_until='domcontentloaded'):
            page.click('[data-account-form=login] button[type=submit]')
        page.wait_for_function("window.PusulaAccountWorkspace?.active() && document.querySelector('#studioProfile')?.classList.contains('has-account')")

    first = reopened_device()
    login(first)
    token = first.evaluate("JSON.parse(sessionStorage.getItem('pusula_account_session_v1')).token")
    # A superseded tab may discover its own session was revoked, but must not
    # suppress the newer login stored in the same browser.
    first.evaluate("PusulaAccountWorkspace.deviceSession.forget({token:'f'.repeat(64)})")
    assert first.evaluate("PusulaAccountWorkspace.deviceSession.read()")["token"]==token
    persisted = first.context.storage_state(indexed_db=True)
    assert token in json.dumps(persisted)
    assert password not in json.dumps(persisted)
    assert first.evaluate("!localStorage.getItem('pusula_account_session_v1')")
    first.context.close()

    # A fresh browser context reuses only durable storage, never sessionStorage.
    second = reopened_device(persisted)
    initial=[]
    second.add_init_script("window.sessionAtStart=Boolean(sessionStorage.getItem('pusula_account_session_v1'))")
    second.on('request', lambda req: initial.append(req.post_data_json.get('action')) if req.url==api and req.method=='POST' else None)
    def offline_account(route):
        route.abort()
    second.route(api,offline_account)
    with second.expect_event('requestfailed',lambda req:req.url==api and req.method=='POST'):
        second.goto(URL,wait_until='domcontentloaded')
    expect(second.locator('#profStudioRoot')).not_to_have_attribute('aria-busy','true')
    assert second.evaluate('window.sessionAtStart') is False
    assert not second.evaluate("document.querySelector('#studioProfile').classList.contains('has-account')")
    assert token in json.dumps(second.context.storage_state(indexed_db=True))
    second.unroute(api,offline_account)
    second.evaluate("window.dispatchEvent(new Event('online'))")
    second.wait_for_function("window.PusulaAccountWorkspace?.active() && document.querySelector('#studioProfile')?.classList.contains('has-account')")
    assert initial and set(initial)=={'session'}
    expect(second.locator('#sideTitle-watch')).to_have_text('KALICI OTURUM')
    open_profile(second)
    assert second.locator('#accountDevices .account-device').count()==2
    second.click('[data-account=logout]')
    second.wait_for_selector('[data-account-form=login]')
    second.wait_for_function("window.PusulaAccountWorkspace && !window.PusulaAccountWorkspace.paperOwner()")
    signed_out = second.context.storage_state(indexed_db=True)
    assert token not in json.dumps(signed_out)
    second.context.close()

    third = reopened_device(signed_out)
    login(third)
    stale = third.context.storage_state(indexed_db=True)
    new_token=third.evaluate("JSON.parse(sessionStorage.getItem('pusula_account_session_v1')).token")
    assert new_token != token
    third.context.close()
    open_profile(desktop)
    desktop.click('[data-account=session]')
    desktop.wait_for_selector('[data-revoke]')
    desktop.click('[data-revoke]')
    expect(desktop.locator('[data-revoke]')).to_have_count(0)

    revoked = reopened_device(stale)
    with revoked.expect_response(lambda r:r.url==api and r.status==401):
        revoked.goto(URL+'?hesap=giris',wait_until='domcontentloaded')
    revoked.wait_for_selector('[data-account-form=login]')
    revoked.wait_for_function("!sessionStorage.getItem('pusula_account_session_v1')")
    assert not revoked.evaluate("document.querySelector('#studioProfile').classList.contains('has-account')")
    revoked.context.close()
    desktop.context.close()
    label='mobile' if mobile else 'desktop'
    print(f'PASS {label} session survives a cold restart, retries offline, restores the workspace, and respects logout/revocation')


def mobile_app_update_preserves_profile(browser, devices):
    handle, password = "appupd_" + secrets.token_hex(5), secrets.token_urlsafe(24)
    desktop = device(browser, 1366, instrument=True)
    desktop.on("dialog", lambda dialog: dialog.accept())
    desktop.evaluate("workspaceTest.state.favLists[0].name='KORUNAN LİSTE'; workspaceTest.saveState()")
    authenticate(desktop, handle, password, register=True)
    desktop.fill("[data-account-form=profile] [name=name]", "Korunan Profil")
    desktop.locator("[data-account-form=profile] [name=color]").evaluate(
        "(field) => { field.value='#125abc'; field.dispatchEvent(new Event('input', {bubbles:true})); }")
    desktop.click("[data-account-form=profile] button")
    expect(desktop.locator(".prof-hero-name")).to_have_text("Korunan Profil")
    with desktop.expect_navigation(wait_until="domcontentloaded"):
        desktop.click("[data-cloud-sync=seed]")
    desktop.wait_for_function("accountWorkspace.active()")

    phone = browser.new_page(**devices["iPhone 13"], locale="tr-TR")
    phone.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    phone.route_web_socket("**/*", lambda ws: None)
    phone.goto(URL+"?hesap=giris")
    phone.fill("[data-account-form=login] [name=handle]", handle)
    phone.fill("#accountLoginPassword", password)
    with phone.expect_navigation(wait_until="domcontentloaded"):
        phone.tap("[data-account-form=login] button[type=submit]")
    phone.wait_for_function("accountWorkspace.active()")
    expect(phone.locator("#sideTitle-watch")).to_have_text("KORUNAN LİSTE")
    phone.evaluate("localStorage.setItem('update_regression_local', 'koru')")
    token=phone.evaluate("JSON.parse(sessionStorage.getItem('pusula_account_session_v1')).token")
    phone.wait_for_function("async () => (await PusulaAccountWorkspace.mobileSession.read())?.token === JSON.parse(sessionStorage.getItem('pusula_account_session_v1')).token")

    html = (Path(__file__).resolve().parents[2] / "index.html").read_text()
    previous, replacements = re.subn(r'(<meta name="pusula-release" content=")[0-9]{12}(">)',r'\g<1>200001010000\2',html, count=1)
    assert replacements == 1
    phone.route(URL+"?old_release_fixture=1", lambda route: route.fulfill(status=200,content_type="text/html",body=previous))
    phone.goto(URL+"?old_release_fixture=1")
    update=phone.locator("#appReleaseBtn")
    expect(update).to_be_visible()
    phone.wait_for_function("accountWorkspace.active() && document.querySelector('#studioProfile').classList.contains('has-account')")
    key='pusula.chart-preset.v1.upgrade_pending'
    # Keep the edit pending even if a periodic cloud sync runs during the tap.
    workspace_url=URL+"v1/account/workspace"
    phone.route(workspace_url, lambda route: route.abort())
    phone.evaluate("key => accountWorkspace.storage.setItem(key, '{}')",key)
    phone.wait_for_function("accountWorkspace.dirty()")
    update.tap()
    expect(update).to_contain_text("eşitleme bitince")
    assert "old_release_fixture=1" in phone.url and "_pc_release=" not in phone.url
    phone.evaluate("key => accountWorkspace.storage.removeItem(key)",key)
    phone.wait_for_function("!accountWorkspace.dirty()")
    phone.unroute(workspace_url)
    expect(update).to_have_text("Uygulamayı güncelle")
    with phone.expect_navigation(wait_until="domcontentloaded"):
        update.tap()
    assert "_pc_release=" in phone.url
    expect(update).not_to_be_visible()
    phone.wait_for_function("accountWorkspace.active()")
    assert phone.evaluate("localStorage.getItem('update_regression_local')")=="koru"
    assert phone.evaluate("JSON.parse(sessionStorage.getItem('pusula_account_session_v1')).token")==token
    assert phone.evaluate("async () => (await PusulaAccountWorkspace.mobileSession.read()).token")==token
    expect(phone.locator("#sideTitle-watch")).to_have_text("KORUNAN LİSTE")
    open_profile(phone)
    expect(phone.locator(".prof-hero-name")).to_have_text("Korunan Profil")
    expect(phone.locator("[data-account-form=profile] [name=color]")).to_have_value("#125abc")
    phone.context.close()
    desktop.context.close()
    print("PASS mobile release upgrade preserves signed-in token, device data, cloud workspace and profile name/color")


def instrument_news_and_drawings(page):
    source = (Path(__file__).resolve().parents[2] / "index.html").read_text()
    marker = "accountWorkspace.canApplyAutomatically(()=>"
    helpers = """window.chartUiTest={showAlertPop,drawingsOf,makeDrawStyle,
      ready:()=>bars.length>0 && L.pw>100,
      selected:()=>selectedDrawId, select:id=>{ selectedDrawId=id; renderFloatBar(); },
      hlinePoint:()=>{
        setTool('hline');
        const r=cv.getBoundingClientRect();
        return [r.left+L.pw*.48,r.top+L.mainH*.45];
      },
      plot:()=>{
        const r=cv.getBoundingClientRect();
        return [r.left+(L.ox||0),r.top,L.pw,L.mainH,view.bw];
      },
      rectGrips:()=>{
        const o=drawingsOf().find(d=>d.type==='rect'),r=cv.getBoundingClientRect();
        return drawingHandles(o,getDrawEnv()).map(([x,y])=>[r.left+(L.ox||0)+x,r.top+y]);
      },
      cornerFixture:()=>{
        const a=snapPoint({x:L.pw*.22,y:L.mainH*.28}),b=snapPoint({x:L.pw*.52,y:L.mainH*.58});
        finishDraft({id:'fixture-four-corners',type:'rect',pts:[a,b],style:makeDrawStyle('rect'),locked:false,hidden:false});
        return drawingHandles(drawingsOf().find(d=>d.id==='fixture-four-corners'),getDrawEnv());
      },
      cornerWidthBars:()=>{const o=drawingsOf().find(d=>d.id==='fixture-four-corners');return Math.abs(tToI(o.pts[1].t)-tToI(o.pts[0].t));},
      cornerExpectedBars:()=>chartIndexAtX(L.pw*.52)-chartIndexAtX(L.pw*.22),
      cornerViewport:()=>{
        const r=cv.getBoundingClientRect(),o=drawingsOf().find(d=>d.id==='fixture-four-corners');
        return drawingHandles(o,getDrawEnv()).map(h=>[r.left+(L.ox||0)+h[0],r.top+h[1]]);
      },
      lockedLinePoint:()=>{
        const r=cv.getBoundingClientRect();
        const x=L.pw*.52, y=scale.y(drawingsOf().find(d=>d.id===selectedDrawId).pts[0].p);
        return [r.left+(L.ox||0)+x,r.top+y,hitDrawingAt(x,y).id];
      },
      addFixtures:()=>{
        const t=bars.at(-8).t, p=44000;
        const row=(id,type,pts)=>({id,type,pts,style:makeDrawStyle(type)});
        applyDrawings([...drawingsOf(),
          row('fixture-text','text',[{t,p}]),
          row('fixture-rect','rect',[{t,p},{t:t+curTf.ms*4,p:p+50}]),
          row('fixture-vline','vline',[{t,p}])]);
      }};
"""
    html = source.replace(marker, helpers + marker, 1)
    page.route(URL, lambda route: route.fulfill(status=200, content_type="text/html; charset=utf-8", body=html))


def news_popup_holds_on_hover(browser, devices):
    page = browser.new_page(viewport={"width": 1366, "height": 820}, locale="tr-TR", service_workers="block")
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket("**/*", lambda ws: None)
    instrument_news_and_drawings(page)
    page.goto(URL, wait_until="domcontentloaded")
    pop = page.locator("#alertPop")
    page.evaluate("""() => chartUiTest.showAlertPop({mode:'news', title:'İlk haber',
        badge:'Haber', badgeCol:'#f00', durationMs:1200})""")
    pop.hover()
    expect(page.locator("#apTimerLbl")).to_have_text("Duraklatıldı")
    expect(page.locator("#apBar")).to_have_css("animation-play-state", "paused")
    page.evaluate("""() => chartUiTest.showAlertPop({mode:'cal-release', title:'Takvim',
        badge:'Takvim', badgeCol:'#f00', durationMs:1200})""")
    page.wait_for_timeout(1350)
    expect(page.locator("#apTitle")).to_have_text("İlk haber")
    page.mouse.move(6, 6)
    expect(page.locator("#apBar")).to_have_css("animation-play-state", "running")
    expect(page.locator("#apTitle")).to_have_text("Takvim")
    pop.hover()
    expect(pop).not_to_be_visible()
    page.mouse.move(6, 6)
    page.evaluate("""() => chartUiTest.showAlertPop({mode:'news', title:'İkinci haber',
        badge:'Haber', badgeCol:'#f00', durationMs:1200})""")
    pop.hover()
    page.click("#apCloseBtn")
    expect(pop).not_to_be_visible()
    # Preview is opened from a control outside the popup, then hovered.
    page.mouse.move(6, 6)
    page.evaluate("document.querySelector('#newsTestBtn').click()")
    pop.hover()
    expect(page.locator("#apTimerLbl")).to_have_text("Duraklatıldı")
    page.click("#apCloseBtn")
    expect(pop).not_to_be_visible()
    page.context.close()
    phone = browser.new_page(**devices["iPhone 13"], service_workers="block")
    phone.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    phone.route_web_socket("**/*", lambda ws: None)
    instrument_news_and_drawings(phone)
    phone.goto(URL, wait_until="domcontentloaded")
    phone.evaluate("""() => chartUiTest.showAlertPop({mode:'news', title:'Mobil haber',
        badge:'Haber', badgeCol:'#f00', durationMs:1000})""")
    phone.locator("#apBadge").tap()
    expect(phone.locator("#alertPop")).not_to_be_visible()
    phone.context.close()
    print("PASS news hover pauses the timer and progress beyond expiration, queues alerts, resumes, and allows manual/touch dismissal")


def rectangle_style(page):
    """The active profile should immediately remember only confirmed style."""
    def profile():
        return page.evaluate("""() => {
          const store=JSON.parse(localStorage.getItem('pusulachart_guest_layouts_v1'));
          return store.layouts.find(l=>l.id===store.activeLayoutId).snapshot.state.savedDrawDef.rect;
        }""")
    page.locator('[data-fdsel="width"]').select_option("4")
    page.locator('[data-fdsel="dash"]').select_option("dashed")
    assert profile()["width"]==4 and profile()["dash"]=="dashed"
    assert "pts" not in profile() and "text" not in profile()
    page.click('[data-fd="settings"]')
    page.locator('#drawSetBody [data-ds="width"]').select_option("8")
    page.click('#drawSetOk')
    committed=profile()
    assert committed["width"]==8
    page.click('[data-fd="settings"]')
    page.click('#drawSetResetDef')
    page.click('#drawSetCancel')
    assert profile()==committed
    page.click('[data-fd="more"]')
    page.click('[data-fm="tpl"]')
    page.once("dialog",lambda d:d.accept("Dikdörtgen 8"))
    page.click('[data-tpl-act="save"]')
    page.locator('[data-fdsel="width"]').select_option("3")
    assert profile()["width"]==3
    page.click('[data-fd="settings"]')
    page.click('#drawSetTplBtn')
    page.click('[data-tpl-apply="0"]')
    page.click('#drawSetCancel')
    assert profile()["width"]==3
    page.click('[data-fd="more"]')
    page.click('[data-fm="tpl"]')
    page.click('[data-tpl-apply="0"]')
    assert profile()==committed
    print("PASS profile quick edits, confirmation, cancelled reset/template, applied template",flush=True)


def desktop_rectangle(page):
    """Start at the real left toolbar; only read geometry through the test bridge."""
    page.evaluate("openChartSetModal('themes')")
    page.get_by_role("button", name="Tam Şeffaf", exact=True).click()
    page.locator("#chartSetDone").click()
    expect(page.locator("html")).to_have_attribute("data-pc-neutral", "clear")
    x, y, width, height, bw = page.evaluate("chartUiTest.plot()")
    left, right, top, bottom = round(x+width*.52), round(x+width*.73), round(y+height*.26), round(y+height*.55)
    hint = page.locator("#drawHint")
    mouse = page.mouse

    def choose():
        page.click('#drawTools [data-fly="shapes"]')
        page.click('#drawFlyout [data-ftool="rect"]')
        expect(hint).to_contain_text("1/2: Sol üst")

    def rows():
        return page.evaluate("chartUiTest.drawingsOf()")

    def grips():
        return page.evaluate("chartUiTest.rectGrips()")

    def drag_rect(point, dx, dy):
        x0,y0 = point
        mouse.move(x0,y0)
        mouse.down()
        mouse.move(x0+dx,y0+dy,steps=5)
        mouse.up()

    choose()
    drag_rect((left,top), 8, 50)
    expect(hint).to_contain_text("2/2: Karşı")
    mouse.move(right,bottom)
    assert not rows()  # A drag or a preview must not finish the drawing.
    page.keyboard.press("Escape")
    expect(hint).to_be_hidden()
    assert not rows()
    choose()
    mouse.click(right,bottom)
    mouse.click(left,top)
    expect(hint).to_be_hidden()
    reverse = rows()
    assert len(reverse)==1 and reverse[0]["pts"][0]["t"]>reverse[0]["pts"][1]["t"]
    page.keyboard.press("Control+z")
    assert not rows()
    choose()
    mouse.click(left,top)
    mouse.move(right,bottom)
    assert not rows()
    mouse.click(right,bottom)
    expect(hint).to_be_hidden()
    saved = rows()
    assert len(saved)==1 and saved[0]["type"]=="rect" and len(saved[0]["pts"])==2
    assert saved[0]["pts"]==reverse[0]["pts"][::-1]
    start = grips()
    assert len(start)==8
    assert abs(start[0][0]-left)<=bw/2 and abs(start[3][0]-right)<=bw/2
    assert abs(start[0][1]-top)<1 and abs(start[3][1]-bottom)<1
    page.keyboard.press("Control+z")
    assert not rows()
    page.keyboard.press("Control+Shift+z")
    assert rows()==saved
    for i in range(8):
        dx = -3*bw if i%2==0 else 3*bw
        dy = -18 if i in (0,1,4,6) else 18
        drag_rect(start[i],dx,dy)
        moved = grips()
        for j in range(4):
            mx = dx if i>=6 or j%2==i%2 else 0
            my = dy if i in (4,5) or (j<2)==(i in (0,1,6)) else 0
            assert abs(moved[j][0]-start[j][0]-mx)<.1 and abs(moved[j][1]-start[j][1]-my)<.1, (i,j,start,moved)
        for k,(a,b) in enumerate(((0,2),(1,3),(0,1),(2,3)),4):
            assert all(abs(moved[k][z]-(moved[a][z]+moved[b][z])/2)<.01 for z in (0,1))
        page.keyboard.press("Control+z")
        assert rows()==saved
    # Crossing the opposite edge and returning during the same drag must not
    # swap the anchored time or accumulate the vertical translation.
    gx,gy = start[5]
    mouse.move(gx,gy)
    mouse.down()
    mouse.move(start[4][0]-4*bw,gy+21,steps=4)
    assert abs(grips()[5][0]-start[4][0])<.1 and abs(grips()[4][1]-gy-21)<.1
    mouse.move(gx+2*bw,gy-12,steps=4)
    assert abs(grips()[5][0]-gx-2*bw)<.1 and abs(grips()[5][1]-gy+12)<.1
    page.keyboard.press("Escape")
    mouse.up()
    assert rows()==saved
    drag_rect((start[6][0],start[4][1]),2*bw,17)
    assert all(abs(x1-x0-2*bw)<.1 and abs(y1-y0-17)<.1 for (x0,y0),(x1,y1) in zip(start,grips()))
    rectangle_style(page)
    final = rows()
    page.reload(wait_until="domcontentloaded")
    page.wait_for_function("window.chartUiTest?.ready()")
    assert rows()==final and len(grips())==8
    choose()
    mouse.click(left,top+26)
    mouse.click(right,bottom-24)
    assert len(rows())==2 and rows()[1]["style"]["width"]==8 and rows()[1]["style"]["dash"]=="dashed"
    assert rows()[1]["pts"]!=rows()[0]["pts"] and rows()[1]["id"]!=rows()[0]["id"]
    page.click('[data-fd="del"]')
    mouse.click(*grips()[3])
    page.click('[data-fd="del"]')
    assert not rows()
    print("PASS desktop two-click rectangle in both directions, eight grips, crossing, Esc, undo/redo, translation and reload")


def floating_drawing_toolbar(browser, devices):
    from time import time
    for mode in ("desktop", "iPhone 13"):
        opts = {"viewport": {"width": 1366, "height": 820}} if mode == "desktop" else devices[mode]
        page = browser.new_page(**opts, locale="tr-TR", service_workers="block")
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*", lambda ws: None)
        page.add_init_script("""if (!localStorage.getItem('pusula_terminal_v5')) localStorage.setItem('pusula_terminal_v5',
            JSON.stringify({symKey:'BTCUSDT.P',tfKey:'30d'}));""")
        now = int(time() * 1000) // 1800000 * 1800000
        prices = [[now-(59-i)*1800000,"44000","44100","43900","44000","10",now-(58-i)*1800000-1,
                   "440000","20","5","220000","0"] for i in range(60)]
        page.route("https://fapi.binance.com/fapi/v1/klines?**", lambda r:
                   r.fulfill(json=prices, headers={"access-control-allow-origin":"*"}))
        instrument_news_and_drawings(page)
        page.goto(URL, wait_until="domcontentloaded")
        page.wait_for_function("window.chartUiTest?.ready()")
        if mode == "desktop":
            desktop_rectangle(page)
        point = page.evaluate("chartUiTest.hlinePoint()")
        click = lambda selector: page.locator(selector).click() if mode=="desktop" else page.locator(selector).tap()
        if mode == "desktop":
            page.mouse.click(*point)
        else:
            page.touchscreen.tap(*point)
        bar = page.locator("#floatDrawBar")
        expect(bar).to_be_visible()
        row_id = page.evaluate("chartUiTest.selected()")
        selected = "chartUiTest.drawingsOf().find(d=>d.id===chartUiTest.selected())"
        click('[data-fd="lock"]')
        expect(bar.locator('[data-fd="lock"]')).to_have_attribute("aria-pressed", "true")
        expect(bar.locator('[data-fd="del"]')).to_be_disabled()
        assert page.evaluate(selected+"?.locked")
        if mode == "desktop":
            x, y, hit = page.evaluate("chartUiTest.lockedLinePoint()")
            assert hit == row_id
            before = page.evaluate(selected+".pts")
            page.mouse.move(x,y)
            page.mouse.down()
            page.mouse.move(x+25,y+30,steps=4)
            page.mouse.up()
            assert page.evaluate("id => chartUiTest.drawingsOf().find(d=>d.id===id).pts",row_id)==before
            page.evaluate("id => chartUiTest.select(id)",row_id)
        click('[data-fd="lock"]')
        click('[data-fd="hide"]')
        assert page.evaluate(selected+"?.hidden")
        click('[data-fd="hide"]')
        assert not page.evaluate(selected+"?.hidden")
        bar.locator('[data-fdsel="width"]').select_option("4")
        assert page.evaluate(selected+".style.width")==4
        click('[data-fd="settings"]')
        expect(page.locator('#drawSetModal')).to_be_visible()
        page.locator('#drawSetBody [data-ds="width"]').select_option("5")
        click('#drawSetOk')
        assert page.evaluate("chartUiTest.makeDrawStyle('hline').width")==5
        assert page.evaluate("chartUiTest.makeDrawStyle('rect').width") != 5
        # Re-select the actual tool; the new drawing inherits only its own last confirmed style.
        point = page.evaluate("chartUiTest.hlinePoint()")
        if mode=="desktop":
            page.mouse.click(point[0],point[1]+32)
        else:
            page.touchscreen.tap(point[0],point[1]+32)
        assert page.evaluate("chartUiTest.drawingsOf().length")==2
        assert page.evaluate(selected+".style.width")==5
        assert page.evaluate("chartUiTest.selected()") != row_id
        click('[data-fd="settings"]')
        page.locator('#drawSetBody [data-ds="width"]').select_option("8")
        click('#drawSetCancel')
        assert page.evaluate("chartUiTest.makeDrawStyle('hline').width")==5
        assert page.evaluate(selected+".style.width")==5
        click('[data-fd="del"]')
        page.evaluate("id => chartUiTest.select(id)",row_id)
        click('[data-fd="more"]')
        click('[data-fm="clone"]')
        assert page.evaluate("chartUiTest.drawingsOf().length")==2
        assert page.evaluate("chartUiTest.selected()") != row_id
        click('[data-fd="del"]')
        assert page.evaluate("chartUiTest.drawingsOf().length")==1

        page.evaluate("chartUiTest.addFixtures(); chartUiTest.select('fixture-text')")
        expect(bar.locator('[data-fdsel="width"]')).to_have_count(0)
        expect(bar.locator('[data-fdcol="textColor"]')).to_be_visible()
        click('[data-fd="lock"]')
        click('[data-fd="settings"]')
        expect(page.locator('#drawSetModal')).to_be_visible()
        click('#drawSetCancel')
        assert page.evaluate(selected+"?.locked")
        page.evaluate("chartUiTest.select('fixture-vline')")
        expect(bar.locator('[data-fd="alarm"]')).to_have_count(0)
        click('[data-fd="lock"]')
        assert page.evaluate(selected+"?.locked")
        page.evaluate("chartUiTest.select('fixture-rect')")
        click('[data-fd="more"]')
        page.locator('[data-fmcol="fillColor"]').dispatch_event("change")
        assert page.evaluate(selected+".style.fill")
        click('[data-fm="back"]')
        page.wait_for_function("chartUiTest.drawingsOf()[0].id==='fixture-rect'")
        handles=page.evaluate("chartUiTest.cornerFixture()")
        assert len(handles)==8 and len({tuple(h) for h in handles})==8
        assert page.evaluate('chartUiTest.cornerWidthBars()===chartUiTest.cornerExpectedBars()')
        before=page.evaluate("chartUiTest.drawingsOf().find(d=>d.id==='fixture-four-corners').pts")
        x,y=page.evaluate("chartUiTest.cornerViewport()[3]")
        if mode=="desktop":
            page.mouse.move(x,y); page.mouse.down(); page.mouse.move(x+35,y-20,steps=5); page.mouse.up()
        else:
            session=page.context.new_cdp_session(page)
            session.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x,"y":y}]})
            session.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":x+20,"y":y-10}]})
            session.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":x+35,"y":y-20}]})
            session.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
            session.detach()
        after=page.evaluate("chartUiTest.drawingsOf().find(d=>d.id==='fixture-four-corners').pts")
        assert len(after)==2
        assert after[0]==before[0] and after[1]['p']>before[1]['p']
        assert max(p['t'] for p in after)>max(p['t'] for p in before)
        click('[data-fd="del"]')
        page.reload(wait_until="domcontentloaded")
        assert page.evaluate("chartUiTest.drawingsOf().find(d=>d.id==='fixture-vline').locked")
        assert page.evaluate("chartUiTest.makeDrawStyle('hline').width")==5
        page.context.close()
    print("PASS floating drawing toolbar on desktop and iPhone viewport; saved lock, drag protection, styles, visibility, clone, layer order and delete")


def radar_alarm_cards_save_and_apply(browser, devices):
    from time import time
    from urllib.parse import urlsplit, parse_qs
    headers={"access-control-allow-origin":"*"}
    for mode in ("desktop",):
        opts={"viewport":{"width":1366,"height":880}} if mode=="desktop" else devices[mode]
        page=browser.new_page(**opts,locale="tr-TR",service_workers="block")
        page.set_default_timeout(10000)
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*",lambda ws:None)
        instrument_chart(page, alarm_fixture=True)
        ms30=1800000
        boundary=(int(time()*1000)//ms30+1)*ms30
        clock=[boundary-6*60*1000]
        page.add_init_script(f"window.__alarmFixtureNow={clock[0]};Date.now=()=>window.__alarmFixtureNow;")
        markets=[{"symbol":"ALARMCARDUSDT","baseAsset":"ALARMCARD","quoteAsset":"USDT",
                  "status":"TRADING","contractType":"PERPETUAL"}]
        page.route("https://fapi.binance.com/fapi/v1/exchangeInfo",lambda r:r.fulfill(json={"symbols":markets},headers=headers))
        def klines(route):
            q=parse_qs(urlsplit(route.request.url).query)
            if q.get("symbol") != ["ALARMCARDUSDT"]: return route.abort()
            n=int(q["limit"][0]);ms={"30m":ms30,"4h":14400000,"1w":604800000}.get(q["interval"][0])
            if not ms:return route.abort()
            latest=((clock[0]+3*86400000)//ms*ms-3*86400000 if ms==604800000 else clock[0]//ms*ms)-1
            end=min(latest,int(q.get("endTime",[latest])[0]))
            rows=[]
            for i in range(n):
                ct=end-(n-1-i)*ms
                rows.append([ct-ms+1,"100",("101.5" if i==n-75 else "101.1" if i==n-25 else "100.4" if i==n-5 else "100.1"),("90" if i==n-1 else "99"),
                             "100","10",ct,"1000","20","5","500","0"])
            route.fulfill(json=rows,headers=headers)
        page.route("https://fapi.binance.com/fapi/v1/klines?**",klines)
        # Scan real fixture candles first; inject one simultaneous quote at the
        # execution boundary so real runner timing cannot age it out.
        page.route("https://fapi.binance.com/fapi/v1/ticker/bookTicker",
                   lambda r:r.fulfill(json=[],headers=headers))
        page.goto(URL)
        page.evaluate("workspaceTest.openRadarControls()")
        bot='[data-radar-bot="AVWAP-3X"]'
        tap=lambda selector: page.locator(selector).click() if mode=="desktop" else page.locator(selector).tap()
        # The native setting is independent of the chart; explicitly test its 30m mode.
        tap("#scAvwap3xPerfBtn")
        if not page.locator("#scAvwap3xgRisk").is_visible():tap("#scAvwap3xgSettings > summary")
        page.select_option("#scAvwap3xgFrames","30m")
        tap("#scAvwap3xgSave")
        tap("#scAvwap3xPerfBtn")
        tap(bot+" .radar-bot-notify")
        expect(page.locator("#scanAlarmNameModal")).to_be_visible()
        page.fill("#scanAlarmNameInput","İlk bağımsız alarm")
        page.fill("#scNmAv3Len1","8")
        expect(page.locator("#scNmAv3Len1")).to_have_value("8")
        page.fill("#scNmAv3Fee","0")
        page.select_option("#scNmAv3TpMode","pure")
        tap('[data-scnm-tab="ayarlar"]')
        page.uncheck("#scNmSound")
        page.uncheck("#scNmDesk")
        page.check("#scNmPop")
        expect(page.locator("#scNmHook")).not_to_be_visible()
        tap("#scanAlarmNameSave")
        expect(page.locator("#scanAlarmNameModal")).not_to_be_visible()
        assert page.evaluate("pcRadarAlarmBridge.list().length") == 0
        tap(bot+" .radar-bot-kur")
        page.wait_for_function("""() => pcRadarAlarmBridge.list()[0]?.allBotHits?.[0]?.sym==='ALARMCARDUSDT.P'""")
        assert page.evaluate("""() => {
          const a=pcRadarAlarmBridge.list()[0],h=a.allBotHits[0];
          return a.avwap3xCfg.len1===8 && a.avwap3xCfg.feePct===0 && a.avwap3xCfg.tpMode==='pure' &&
            a.botSetupRisk.frames==='30m' && a.notify.sound===false && a.notify.pop===true && h.avwap3xEval.shortReady===true &&
            h.autoTfK==='30d' && h.avwapSignalCloseAt<a.createdAt && !h.volumeEntryEligible;
        }"""),mode
        page.evaluate("""() => {
          const a=pcRadarAlarmBridge.list()[0],now=Date.now();
          const quote={venue:'usd-m',bid:100,ask:100.1,receivedAt:now,exchangeAt:now-10};
          testApplyRadarAlarmHits(a,a.allBotHits,new Map([['ALARMCARDUSDT.P',quote]]));
        }""")
        # Old setup is visible, but even a fresh quote must not open a historical candle.
        assert page.evaluate("!workspaceTest.state.journal.some(t=>t.sym==='ALARMCARDUSDT.P')")
        clock[0]=boundary+2000
        page.evaluate("t=>window.__alarmFixtureNow=t",clock[0])
        # Let the actual scheduled radar scan run again against the first new closed candle.
        page.wait_for_function("t=>pcRadarAlarmBridge.list()[0]?.allBotHits?.[0]?.avwapSignalCloseAt===t && pcRadarAlarmBridge.list()[0]?.allBotHits?.[0]?.volumeEntryEligible===true",arg=boundary,timeout=20000)
        page.evaluate("""() => {
          const a=pcRadarAlarmBridge.list()[0],now=Date.now();
          const quote={venue:'usd-m',bid:100,ask:100.1,receivedAt:now,exchangeAt:now-10};
          testApplyRadarAlarmHits(a,a.allBotHits,new Map([['ALARMCARDUSDT.P',quote]]));
        }""")
        page.wait_for_function("""() => {
          const a=pcRadarAlarmBridge.list()[0], t=workspaceTest.state.journal.find(t=>t.sym==='ALARMCARDUSDT.P');
          return a?.avwap3xCfg.len1===8 && a.avwap3xCfg.feePct===0 && a.botSetupRisk.frames==='30m' && t?.tf==='30d' && t.avwap3xSignalAt>a.createdAt &&
            t?.radarAlarmId===a.id && t.avwap3xStrategy.len1===8 &&
            t.tp1===null && t.tp2===null && t.avwapFeeFrac===0;
        }""",timeout=20000)
        expect(page.locator("#alertPop")).to_contain_text("AVWAP-3XG Test Et")
        tap("#apCloseBtn")
        tap(bot+" .radar-bot-admin > summary")
        tap(bot+" [data-al-act=edit]")
        expect(page.locator("#pcRadarAlarmEditDlg")).to_be_visible()
        expect(page.locator("#pcRaeAv3Len1")).to_have_value("8")
        expect(page.locator("#pcRaeAv3Fee")).to_have_value("0")
        expect(page.locator("#pcRaeSound")).not_to_be_checked()
        expect(page.locator("#pcRaeDesk")).not_to_be_checked()
        page.fill("#pcRaeName","Düzenlenen bot")
        page.fill("#pcRaeAv3Len1","2")
        page.fill("#pcRaeAv3Fee","0.24")
        page.select_option("#pcRaeAv3TpMode","net_2")
        page.uncheck("#pcRaePop")
        page.select_option("#pcRaeTone","chime")
        page.select_option("#pcRaeDur","10")
        tap("#pcRaeSaveBtn")
        expect(page.locator("#pcRadarAlarmEditDlg")).not_to_be_visible()
        expect(page.locator(bot+" .radar-bot-admin")).to_contain_text("Düzenlenen bot")
        page.wait_for_function("""() => pcRadarAlarmBridge.list()[0].allBotHits?.[0]?.avwap3xEval?.h1Vis===false""",timeout=25000)
        assert page.evaluate("""() => {
          const a=pcRadarAlarmBridge.list()[0],t=workspaceTest.state.journal.find(t=>t.sym==='ALARMCARDUSDT.P');
          return a.avwap3xCfg.len1===2 && a.avwap3xCfg.feePct===.24 && a.avwap3xCfg.tpMode==='net_2' &&
            a.notify.pop===false && a.notify.tone==='chime' && a.notify.dur===10 && t.avwap3xStrategy.len1===8 && t.tp1===null && t.status==='open' && a.allBotHits[0].avwap3xExitEval.h1Vis===true && workspaceTest.state.journal.filter(t=>t.sym==='ALARMCARDUSDT.P').length===1;
        }"""),mode
        tap(bot+" .radar-bot-notify")
        expect(page.locator("#scNmAv3Len1")).to_have_value("8")
        expect(page.locator("#scNmAv3Fee")).to_have_value("0")
        tap("#scanAlarmNameCancel")
        tap(bot+" .radar-bot-stop")
        assert page.evaluate("pcRadarAlarmBridge.list()[0].botDraining") is True
        page.reload(wait_until="domcontentloaded")
        assert page.evaluate("""() => {const a=pcRadarAlarmBridge.list()[0];
            return a.name==='Düzenlenen bot' && a.botDraining && a.avwap3xCfg.tpMode==='net_2' && !a.notify.pop}"""),mode
        assert not errors,errors
        page.context.close()
    print("PASS desktop draft/apply/edit/rescan/reopen, own exit settings, alarm routing preferences and preserved open trade")


def czf_mtf_library(browser, devices):
    from math import cos, sin
    from time import time
    from urllib.parse import urlsplit, parse_qs
    day=86400000
    epoch=int(time()*1000)//day*day-299*day
    chart=[]
    for i in range(1800):
        c=100+14*sin(i/23)+8*cos(i/61)
        chart.append([epoch+i*day//6,c+.2,c+1+(i%6)/3,c-1,c,80+i%17])
    daily=[[group[0][0],group[0][1],max(r[2] for r in group),min(r[3] for r in group),
            group[-1][4],sum(r[5] for r in group)] for group in [chart[i:i+6] for i in range(0,len(chart),6)]]
    def market(route):
        query=parse_qs(urlsplit(route.request.url).query)
        step, rows = {"4h":(day//6,chart),"1d":(day,daily)}.get(query.get("interval",[""])[0],(0,[]))
        end=int(query.get("endTime",[str(2**53-1)])[0])
        limit=int(query.get("limit",["1000"])[0])
        data=[[t,str(o),str(h),str(l),str(c),str(v),t+step-1,str(c*v),20,"40","4000","0"]
              for t,o,h,l,c,v in rows if t<=end][-limit:]
        route.fulfill(json=data,headers={"access-control-allow-origin":"*"})
    selector='#libMain [data-id="p_czf_vwap_mtf"] .lib-nm'
    for opts in ({"viewport":{"width":1366,"height":820}},devices["iPhone 13"]):
        mobile=opts.get("is_mobile",False)
        page=browser.new_page(**opts,locale="tr-TR",service_workers="block")
        page.set_default_timeout(18000)
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route("https://fapi.binance.com/fapi/v1/klines?**",market)
        page.route_web_socket("**/*",lambda ws:None)
        page.add_init_script("""if(!localStorage.getItem('pusula_terminal_v5')){
          localStorage.setItem('pusula_terminal_v5',JSON.stringify({symKey:'BTCUSDT.P',tfKey:'4s'}));
        }""")
        instrument_chart(page,mtf_fixture=True)
        page.goto(URL,wait_until="domcontentloaded")
        def open_library():
            if mobile:
                page.tap("#pcMobToolsMidBtn")
                page.tap('[data-mtool5="ind"]')
            else:
                page.click("#openIndModalBtn")
        open_library()
        page.fill("#libQ","MTF-CZF")
        indicator=page.locator(selector)
        expect(indicator).to_have_count(1)
        expect(indicator).to_contain_text("MTF-CZF")
        expect(indicator).to_have_attribute("aria-pressed","false")
        indicator.tap() if mobile else indicator.click()
        expect(indicator).to_have_attribute("aria-pressed","true")
        page.click("#libClose")
        page.wait_for_function("""() => {
          const inst=mtfTest.state.lib.act.find(i=>i.id==='p_czf_vwap_mtf');
          const out=inst && mtfTest.pineChartResults.get(inst.uid)?.out;
          return ['Highest','Lowest'].every(side=>out?.plots.find(p=>p.title==='Üst TF · #3 '+side+' AVWAP')?.v.some(Number.isFinite));
        }""",timeout=30000)
        for frame, label in (("60","1 Saat"),("240","4 Saat")):
            page.evaluate("""() => mtfTest.openIndicatorSettings('pine:'+mtfTest.state.lib.act.find(i=>i.id==='p_czf_vwap_mtf').uid)""")
            tf=page.locator('#indPanelInputs select[aria-label="Üst zaman dilimi"]')
            expect(tf).to_have_value("1D" if frame=="60" else "60")
            expect(tf.locator('option[value="'+frame+'"]')).to_have_text(label)
            tf.select_option(label=label)
            page.click(".indicator-confirm")
            page.wait_for_function("""frame => {
              const inst=mtfTest.state.lib.act.find(i=>i.id==='p_czf_vwap_mtf');
              const record=mtfTest.pineChartResults.get(inst.uid);
              const plots=record?.out?.plots.filter(p=>p.title.startsWith('Üst TF · #3'));
              return inst.inputs['VWAP · Üst Zaman Dilimi / Üst zaman dilimi']===frame &&
                plots?.length===2 && plots.every(p=>!p.v.some(Number.isFinite));
            }""",arg=frame)
        page.reload(wait_until="domcontentloaded")
        open_library()
        page.fill("#libQ","MTF-CZF")
        expect(indicator).to_have_attribute("aria-pressed","true")
        page.fill("#libQ","")
        page.click('#libCats [data-g="gostergeler"]')
        expect(indicator).to_have_count(1)
        expect(page.locator('#libMain [data-id="p_czf_makine_rbb_vwap"]')).to_have_count(1)
        fib=page.locator('#libMain [data-id="p_czf_vwap_fib"] .lib-nm')
        expect(fib).to_have_attribute("title","FIB-CZF")
        page.fill("#libQ","FIB-CZF")
        expect(fib).to_have_attribute("aria-pressed","false")
        fib.tap() if mobile else fib.click()
        expect(fib).to_have_attribute("aria-pressed","true")
        page.click("#libClose")
        page.wait_for_function("""() => {
          const instances=mtfTest.state.lib.act;
          const fib=instances.find(i=>i.id==='p_czf_vwap_fib');
          const out=mtfTest.pineChartResults.get(fib?.uid)?.out;
          if(!out || out.err || !instances.some(i=>i.id==='p_czf_vwap_mtf')) return false;
          const plotted=out.plots.filter(p=>/^#[0-9] (Highest|Lowest) AVWAP$/.test(p.title));
          return plotted.length===6 && plotted.every(p=>p.v.some(Number.isFinite)) &&
            [21,55,89].every((n,i)=>out.inputs.some(f=>f.title==='#'+(i+1)+' Length' && f.def===n));
        }""",timeout=30000)
        page.reload(wait_until="domcontentloaded")
        open_library()
        page.fill("#libQ","FIB-CZF")
        expect(fib).to_have_attribute("aria-pressed","true")
        page.context.close()
    print("PASS CZF MTF and FIB on desktop and iPhone: menu, MTF hours, FIB 21/55/89, coexistence and reload")


def phone_avwap_test_runner(browser, devices):
    from time import time
    from urllib.parse import urlsplit, parse_qs
    handle,password="mobav_"+secrets.token_hex(5),secrets.token_urlsafe(24)
    desktop=device(browser,1366,instrument=True)
    desktop.on("dialog",lambda dialog:dialog.accept())
    authenticate(desktop,handle,password,register=True)
    desktop.evaluate("""() => {
      const now=Date.now();
      workspaceTest.state.journal=[{id:'desktop_guard',source:'ai_sim',botTag:'AVWAP-3X',runDevice:'desktop',
        sym:'MOBILETESTUSDT.P',status:'open',side:'SHORT',tf:'30d',
        entry:100,qty:1,value:100,stop:102,entryAt:now-90000,mark:100,pnl:0,quote:'USD'}];
      workspaceTest.saveState();
    }""")
    with desktop.expect_navigation(wait_until="domcontentloaded"):
        desktop.click("[data-cloud-sync=seed]")
    desktop.wait_for_function("accountWorkspace.signedWorkspace()")

    phone=browser.new_page(**devices["iPhone 13"],locale="tr-TR",service_workers="block")
    phone.set_default_timeout(12000)
    errors=[]
    phone.on("pageerror",lambda error:errors.append(str(error)))
    phone.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    phone.route_web_socket("**/*",lambda ws:None)
    instrument_chart(phone)
    headers={"access-control-allow-origin":"*"}
    markets=[{"symbol":"MOBILETESTUSDT","baseAsset":"MOBILETEST","quoteAsset":"USDT",
              "status":"TRADING","contractType":"PERPETUAL"}]
    phone.route("https://fapi.binance.com/fapi/v1/exchangeInfo",lambda r:r.fulfill(json={"symbols":markets},headers=headers))
    requests=[]
    # Start just before a deterministic 30-minute closing boundary. The
    # browser and the exchange fixtures share that clock; no real waiting
    # for the next bar or historical fills are allowed.
    boundary=(int(time()*1000)//1800000+1)*1800000
    clock={"frozen":boundary-60000,"offset":0}
    def exchange_now():
        return clock["frozen"] if clock["frozen"] is not None else int(time()*1000)+clock["offset"]
    def candles(route):
        q=parse_qs(urlsplit(route.request.url).query)
        if q.get("symbol") != ["MOBILETESTUSDT"]: return route.abort()
        n=int(q["limit"][0]); minutes={"30m":30,"4h":240,"1w":10080}[q["interval"][0]]
        ms=60000*minutes
        now=exchange_now()
        offset=3*86400000 if minutes==10080 else 0
        end=int(q.get("endTime",[(now+offset)//ms*ms-offset-1])[0])
        requests.append(minutes)
        rows=[]
        for i in range(n):
            ct=end-(n-1-i)*ms
            rows.append([ct-ms+1,"100",("101.5" if i==n-75 else "101.1" if i==n-25 else "100.4" if i==n-5 else "100.1"),
                         ("90" if i==n-1 else "99"),"100","10",ct,"1000","20","5","500","0"])
        route.fulfill(json=rows,headers=headers)
    phone.route("https://fapi.binance.com/fapi/v1/klines?**",candles)
    price=[100]
    quotes=[0]
    entry_quotes=[0]
    def book(route):
        from time import sleep
        quotes[0]+=1
        if exchange_now()>=boundary:
            entry_quotes[0]+=1
            if entry_quotes[0]==1:
                # A response past the old 2.5s deadline with a fresh exchange time must still fill.
                sleep(3.2)
        route.fulfill(json=[{"symbol":"MOBILETESTUSDT","bidPrice":str(price[0]),
          "askPrice":str(price[0]+0.1),"time":exchange_now()}],headers=headers)
    phone.route("https://fapi.binance.com/fapi/v1/ticker/bookTicker",book)
    phone.goto(URL+"?hesap=giris")
    phone.fill("[data-account-form=login] [name=handle]",handle)
    phone.fill("#accountLoginPassword",password)
    with phone.expect_navigation(wait_until="domcontentloaded"):
        phone.tap("[data-account-form=login] button[type=submit]")
    phone.wait_for_function("accountWorkspace.signedWorkspace()")
    phone.keyboard.press("Escape")
    phone.tap("#pcMobRadarBtn")
    expect(phone.locator("#scAvwap3xgRisk")).not_to_be_visible()
    phone.tap("#scAvwap3xPerfBtn")
    mobile_start=phone.locator('[data-radar-bot="AVWAP-3X"] .radar-bot-kur')
    expect(mobile_start).to_be_visible()
    expect(mobile_start).to_be_disabled()
    expect(phone.locator("#scAvwap3xgStart")).not_to_be_visible()
    expect(phone.locator("#scAvwap3xgMobileStart")).not_to_be_visible()
    # Unified Ayarlar opens the existing risk disclosure automatically.
    expect(phone.locator("#scAvwap3xgRisk")).to_be_visible()
    phone.select_option("#scAvwap3xgVolumeTop","25")
    expect(phone.locator("#scAvwap3xgFrames")).to_have_value("all")
    phone.select_option("#scAvwap3xgFrames","30m")
    phone.fill("#scAvwap3xgMargin","20")
    phone.tap("#scAvwap3xgSave")
    phone.tap("#scAvwap3xgSettings > summary")
    assert phone.evaluate("workspaceTest.state.avwap3xgMobileRisk.margin") == 20
    assert phone.evaluate("workspaceTest.state.avwap3xgMobileRisk.frames") == "30m"
    assert phone.evaluate("workspaceTest.state.avwap3xgRisk") is None
    phone.evaluate("""() => new Promise(ready => navigator.locks.request('pusula.avwap3xg.mobile',
      () => new Promise(done => {window.releaseTestLock=done; ready();})))""")
    phone.evaluate("document.querySelector('#scAvwap3xgMobileStart').click()")
    expect(phone.locator("#scAvwap3xgStatus")).to_contain_text("başka bir sekme")
    assert not requests
    phone.evaluate("window.releaseTestLock()")
    phone.evaluate("""at=>{window.avwapFixtureRealNow=Date.now.bind(Date);Date.now=()=>at}""",clock["frozen"])
    phone.evaluate("document.querySelector('#scAvwap3xgMobileStart').click()")
    expect(phone.locator("#scAvwap3xgStatus")).to_contain_text("Bu telefonda çalışıyor")
    expect(phone.locator("#scAvwap3xgScanStatus")).to_contain_text("1/1 parite değerlendirildi",timeout=30000)
    open_test="workspaceTest.state.journal.find(r=>r.source==='ai_sim_mobile')"
    # The last close was before the new bot existed. Scan it, but do not
    # enter. Advance beyond the next close, past the series cache TTL.
    assert phone.evaluate(open_test) is None
    assert not entry_quotes[0]
    clock["offset"]=boundary+2000-int(time()*1000)
    clock["frozen"]=None
    phone.evaluate("offset=>{Date.now=()=>window.avwapFixtureRealNow()+offset}",clock["offset"])
    phone.tap("#scAvwapMobileScan")
    phone.wait_for_function(open_test+"?.status==='open'",timeout=30000)
    assert phone.evaluate(open_test+"?.entry")==100, phone.locator("#scAvwap3xPerfBody").inner_text()
    assert phone.evaluate(open_test+"?.tf")=="30d"
    assert phone.evaluate(open_test+"?.avwap3xSignalAt")==boundary
    assert entry_quotes[0]>0
    assert phone.evaluate(open_test+"?.side")=="SHORT"
    assert phone.evaluate(open_test+"?.avwap3xMargin")==20
    phone.tap("#scAvwap3xDiagnostics > summary")
    expect(phone.locator("#scAvwap3xPairTable")).to_be_visible()
    phone.select_option("#scAvwap3xPairFilter","open")
    expect(phone.locator("#scAvwap3xPerfBody tr:visible")).to_have_count(1)
    expect(phone.locator("#scAvwap3xPerfBody tr:visible")).to_contain_text("MOBILETESTUSDT.P")
    phone.select_option("#scAvwap3xPairFilter","all")
    original=phone.viewport_size
    for width in (320,390,430):
        phone.set_viewport_size({"width":width,"height":original["height"]})
        layout=phone.evaluate("""() => {
          const sc=document.querySelector('#scanProWrap');
          const table=document.querySelector('#scAvwap3xPairTable');
          const row=table.querySelector('#scAvwap3xPerfBody tr');
          const rect=row.getBoundingClientRect();
          return {view:sc.clientWidth,scroll:sc.scrollWidth,left:rect.left,right:rect.right,
            cols:row.querySelectorAll('td').length,display:getComputedStyle(row).display,
            labels:[...row.querySelectorAll('.avwap3x-cell-label')].filter(x=>getComputedStyle(x).display!=='none').length,
            cells:[...row.cells].every(c=>c.scrollWidth<=c.clientWidth+1)};
        }""")
        assert layout["display"]=="grid" and layout["cols"]==8 and layout["labels"]==5, layout
        assert layout["left"]>=0 and layout["right"]<=width+.5 and layout["scroll"]<=layout["view"]+1 and layout["cells"], layout
    phone.set_viewport_size(original)
    assert 240 in requests and 30 in requests and quotes[0]>0
    expect(desktop.locator("#scAvwapMobileSync")).to_have_text(re.compile("Mobil: (Taranıyor|Çalışıyor)"),timeout=18000)
    phone.tap("#scAvwapMobileScan")
    phone.wait_for_function("workspaceTest.state.journal.filter(r=>r.source==='ai_sim_mobile').length===1")
    phone.tap("#scAvwapMobileJournal")
    expect(phone.locator("#j-list")).to_contain_text("· Mobil")
    expect(phone.locator("#j-list")).to_contain_text("· Bilgisayar")
    phone.select_option("#j-test-device","mobile")
    expect(phone.locator("#j-list")).not_to_contain_text("· Bilgisayar")
    phone.select_option("#j-test-device","desktop")
    expect(phone.locator("#j-list")).not_to_contain_text("· Mobil")
    phone.select_option("#j-test-device","mobile")
    expect(phone.locator("#j-list")).to_contain_text("MOBILETESTUSDT.P")
    phone.wait_for_function(open_test+".entryAt < Date.now()-5200")
    phone.context.set_offline(True)
    phone.wait_for_function("navigator.onLine===false")
    price[0]=130
    assert phone.evaluate(open_test+".status")=="open"
    phone.context.set_offline(False)
    phone.wait_for_function(open_test+".status==='closed' && "+open_test+".reason==='stop'",timeout=12000)
    assert phone.evaluate(open_test+".exit")==130.1
    assert phone.evaluate(open_test+".avwap3xRecovery.action")=="stop"
    assert phone.evaluate("workspaceTest.state.journal.find(r=>r.id==='desktop_guard').status")=="open"
    desktop.wait_for_function("""() => {
      const rows=accountWorkspace.readJournalReport()?.rows || [];
      return rows.find(r=>r.id==='desktop_guard')?.status==='open' &&
        rows.some(r=>r.source==='ai_sim_mobile' && r.status==='closed' && r.exit===130.1);
    }""",timeout=30000)
    phone.locator('[data-j-view=dashboard]').click()
    phone.select_option("#j-dash-source","backtest-mobile")
    expect(phone.locator("#j-list")).to_contain_text("-")
    phone.select_option("#j-dash-source","backtest-desktop")
    assert phone.evaluate("workspaceTest.sharedDashboardRows(accountWorkspace.readJournalReport()).map(r=>r.id)") == ["desktop_guard"]
    phone.evaluate("workspaceTest.setDockPanel('scan',true)")
    if not phone.locator("#scAvwap3xPerfPanel").is_visible():
        phone.tap("#scAvwap3xPerfBtn")
    phone.evaluate("document.querySelector('#scAvwap3xgStop').click()")
    expect(phone.locator("#scAvwap3xgStatus")).to_contain_text("Telefon taraması durdu")
    expect(phone.locator("#scAvwapMobileScan")).to_be_disabled()
    if not phone.locator("#scAvwap3xgRisk").is_visible():
        phone.tap("#scAvwap3xgSettings > summary")
    phone.tap("#scAvwap3xgSettings > summary")
    phone.evaluate("document.querySelector('#scAvwap3xgMobileStart').click()")
    expect(phone.locator("#scAvwap3xgStatus")).to_contain_text("Bu telefonda çalışıyor")
    phone.context.set_offline(True)
    expect(phone.locator("#scAvwap3xgStatus")).to_contain_text("Bağlantı kesildi")
    expect(phone.locator("#scAvwapMobileScan")).to_be_disabled()
    phone.context.set_offline(False)
    expect(phone.locator("#scAvwapMobileScan")).to_be_enabled()
    phone.evaluate("document.querySelector('#scAvwap3xgStop').click()")
    expect(desktop.locator("#scAvwapMobileSync")).to_have_text("Mobil: Durdu",timeout=18000)
    desktop.evaluate("workspaceTest.openRadarControls()")
    desktop.click("#scAvwap3xPerfBtn")
    expect(desktop.locator("#scAvwap3xgMobileStart")).to_be_disabled()
    desktop.click("#scAvwap3xDiagnostics > summary")
    expect(desktop.locator("#scAvwap3xPairTable thead")).to_be_visible()
    expect(desktop.locator("#scAvwap3xPerfBody tr").first).to_have_css("display","table-row")
    expect(desktop.locator("#scAvwap3xPerfBody .avwap3x-cell-label").first).not_to_be_visible()
    desktop.click("#scAvwap3xgSettings > summary")
    desktop.click("#scAvwap3xgSettings > summary")
    expect(desktop.locator('[data-radar-bot="AVWAP-3X"] .radar-row-ex')).to_have_value("bnf")
    desktop.click('[data-radar-bot="AVWAP-3X"] .radar-bot-kur')
    # Opening the desktop sidebar can safely reload the synced phone workspace.
    # Check the foreground view after account restoration and the status polls.
    phone.bring_to_front()
    expect(phone.locator("#scAvwapDesktopSync")).to_have_text(re.compile("Bilgisayar: (Taranıyor|Çalışıyor|Tarama başarısız)"),timeout=36000)
    assert phone.evaluate("accountWorkspace.signedWorkspace()")
    desktop.click('[data-radar-bot="AVWAP-3X"] .radar-bot-stop')
    assert desktop.evaluate("pcRadarAlarmBridge.list().find(a=>a.bot==='AVWAP-3X').botDraining")
    desk_price=[100]
    desktop.route("https://fapi.binance.com/fapi/v1/ticker/bookTicker",lambda route:route.fulfill(
        json=[{"symbol":"MOBILETESTUSDT","bidPrice":str(desk_price[0]),"askPrice":str(desk_price[0]+.1),"time":int(time()*1000)}],headers=headers))
    desk_row="workspaceTest.state.journal.find(r=>r.id==='desktop_guard')"
    desktop.wait_for_function(desk_row+"?.avwap3xRecovery?.action==='hold'")
    desktop.context.set_offline(True)
    desktop.wait_for_function("navigator.onLine===false")
    desk_price[0]=101
    desktop.context.set_offline(False)
    desktop.wait_for_function(desk_row+"?.avwap3xRecovery?.price===101.1")
    assert desktop.evaluate(desk_row+".status")=="open"
    desktop.context.set_offline(True)
    desktop.wait_for_function("navigator.onLine===false")
    desk_price[0]=130
    desktop.context.set_offline(False)
    desktop.wait_for_function(desk_row+"?.avwap3xRecovery?.action==='stop' && "+desk_row+".exit===130.1")
    errors=[error for error in errors if "Abort" not in error and "due to access control checks" not in error]
    assert not errors, errors
    phone.context.close(); desktop.context.close()
    print("PASS signed-in iPhone: foreground start, volume and strategy scan, quote fill, stop, shared journal, desktop isolation and offline pause")


def native_mobile_runs_resume(browser, devices):
    """Isolated phone identity fixture, local-only intent, actual locks and paper recovery.
    Real account authentication itself is exercised by phone_avwap_test_runner.
    """
    from time import time
    context=browser.new_context(**devices['iPhone 13'],locale='tr-TR',service_workers='block')
    context.add_init_script("Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__nativeHidden===true})")
    fresh=[False]
    headers={'access-control-allow-origin':'*'}
    def prepare(workspace_ready=True):
        page=context.new_page();page.set_default_timeout(15000)
        if not workspace_ready:page.add_init_script("window.__nativeWorkspaceReady=false")
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket('**/*',lambda ws:None)
        instrument_chart(page,native_intent_fixture=True)
        def book(r):
            now=int(time()*1000)
            r.fulfill(json=[{'symbol':sym,'bidPrice':str(px),'askPrice':str(px+.1),'time':now}
                         for sym,px in [('RESUMEUSDT',95),('CZFDRAINUSDT',101)]] if fresh[0] else [],headers=headers)
        page.route('https://fapi.binance.com/fapi/v1/ticker/bookTicker',book)
        return page
    phone=prepare();phone.goto(URL)
    phone.wait_for_function('nativeIntentTest.pick()')
    assert phone.evaluate('nativeIntentTest.stored()')==[None,None]
    phone.evaluate("workspaceTest.openRadarControls()")
    phone.evaluate("""() => {const a=document.querySelector('#scAvwap3xgFrames'),c=document.querySelector('#czfMultiWatchMode');
      a.value='15m';a.dispatchEvent(new Event('change',{bubbles:true}));
      document.querySelector('#scAvwap3xgMargin').value='23';c.value='2h';c.dispatchEvent(new Event('change',{bubbles:true}));
      document.querySelector('.radar-czf-position-limit').value='7';
      document.querySelector('#scAvwap3xgMobileStart').click();
      document.querySelector('#czfMtfRadarRow .radar-bot-kur').click();}""")
    phone.wait_for_function('nativeIntentTest.snap().avwap && nativeIntentTest.snap().czf')
    initial=phone.evaluate('nativeIntentTest.snap()')
    assert initial['avwap']['settings']['frames']=='15m' and initial['avwap']['settings']['margin']==23
    assert initial['czf']['settings']['timeMode']=='2h' and initial['czf']['settings']['positionLimit']==7
    assert phone.evaluate('nativeIntentTest.stored()')==['active','active']
    # A second same-device tab is not another runner despite reading the same intents.
    peer=prepare();peer.goto(URL);peer.wait_for_function('nativeIntentTest.pick()')
    assert peer.evaluate('nativeIntentTest.stored()')==['active','active']
    assert peer.evaluate("""async()=>await Promise.all(['pusula.avwap3xg.mobile','pusula.czfmtf.mobile'].map(k=>navigator.locks.request(k,{ifAvailable:true},lock=>!!lock)))""")==[False,False]
    assert peer.evaluate('nativeIntentTest.snap().avwap===null && nativeIntentTest.snap().czf===null')
    peer.evaluate("workspaceTest.openRadarControls()")
    peer.wait_for_function("!document.querySelector('[data-radar-bot=\"AVWAP-3X\"] .radar-bot-stop').disabled && !document.querySelector('#czfMtfRadarRow .radar-bot-stop').disabled")
    expect(peer.locator('[data-radar-bot="AVWAP-3X"] .radar-bot-stop')).to_be_visible()
    expect(peer.locator('#czfMtfRadarRow .radar-bot-stop')).to_be_visible()
    peer.evaluate("document.querySelector('[data-radar-bot=\"AVWAP-3X\"] .radar-bot-stop').click();document.querySelector('#czfMtfRadarRow .radar-bot-stop').click()")
    peer.wait_for_function("document.querySelector('#scAvwap3xgStatus').textContent.includes('Diğer sekme') && document.querySelector('#czfMtfRadarRow .radar-bot-state').textContent.includes('Diğer sekme')")
    assert peer.evaluate('nativeIntentTest.stored()')==['active','active']
    assert phone.evaluate('nativeIntentTest.snap().avwap!==null && nativeIntentTest.snap().czf!==null')
    peer.close()
    # Another authenticated identity on the same device cannot read or run these intents.
    phone.evaluate("nativeIntentTest.auth('different-account-fixture')")
    phone.wait_for_function('nativeIntentTest.snap().avwap===null && nativeIntentTest.snap().czf===null')
    assert phone.evaluate('nativeIntentTest.stored()')==[None,None]
    phone.evaluate("nativeIntentTest.auth('native-resume-fixture')")
    phone.wait_for_function('nativeIntentTest.snap().avwap && nativeIntentTest.snap().czf')
    # Foreground closure releases both native locks but not the intent. Resume does not use changed controls.
    phone.evaluate('nativeIntentTest.visibility(true)')
    phone.wait_for_function('nativeIntentTest.snap().avwap===null && nativeIntentTest.snap().czf===null')
    assert phone.evaluate('nativeIntentTest.stored()')==['active','active']
    phone.evaluate("document.querySelector('#scAvwap3xgMargin').value='99';nativeIntentTest.visibility(false)")
    phone.wait_for_function('nativeIntentTest.snap().avwap?.entryAfter && nativeIntentTest.snap().czf?.entryAfter')
    for bot in ('avwap','czf'):
        resumed=phone.evaluate('nativeIntentTest.snap()')[bot]
        assert resumed['id']==initial[bot]['id'] and resumed['createdAt']==initial[bot]['createdAt'] and resumed['settings']==initial[bot]['settings'] and resumed['entryAfter']>=resumed['createdAt']
    # Persist two own open paper records and independent desktop / other phone rows.
    phone.evaluate("""() => {const {avwap,czf,owner}=nativeIntentTest.snap(),n=Date.now();
      const row=(id,tag,sym,source='ai_sim_mobile',mobileOwner=owner)=>({id,botTag:tag,sym,source,mobileOwner,status:'open',runDevice:source==='ai_sim'?'desktop':'mobile',testExchange:'bnf',side:'LONG',entry:100,entryAt:n-60000,qty:1,value:100,stop:98,tp1:103,tp2:105,target:105,tf:tag==='AVWAP-3X'?'5d':'2s',pnl:0});
      workspaceTest.state.journal=[{...row('resume-av','AVWAP-3X','RESUMEUSDT.P'),avwap3xAlarmId:avwap.id,radarAlarmId:avwap.id},
        {...row('resume-czf','CZF MTF','CZFDRAINUSDT.P'),radarAlarmId:czf.id,czfMtfChart:2,czfMtfUpper:12},
        row('resume-desktop','AVWAP-3X','RESUMEUSDT.P','ai_sim',''),row('resume-other','CZF MTF','CZFDRAINUSDT.P','ai_sim_mobile','foreign')];workspaceTest.saveState();}
      """)
    phone.evaluate("workspaceTest.openRadarControls();document.querySelector('#czfMtfRadarRow .radar-bot-stop').click()")
    phone.wait_for_function('nativeIntentTest.snap().czf?.draining')
    assert phone.evaluate('nativeIntentTest.stored()')==['active','draining']
    phone.close()
    fresh[0]=True
    phone=prepare(workspace_ready=False);phone.goto(URL)
    phone.wait_for_function("typeof nativeIntentTest!=='undefined' && accountWorkspace.paperOwner()==='native-resume-fixture'")
    # A remembered identity is not a loaded account workspace. Neither native
    # run may read the old intent or manage local/stale journal rows yet.
    assert not phone.evaluate('accountWorkspace.signedWorkspace()')
    assert not phone.evaluate('nativeIntentTest.pick()')
    assert phone.evaluate('nativeIntentTest.stored()')==[None,None]
    assert phone.evaluate('nativeIntentTest.snap().avwap===null && nativeIntentTest.snap().czf===null')
    assert phone.evaluate("""()=>Object.keys(localStorage).filter(k=>k.startsWith('pusula.native.mobile.run.v1:')).map(k=>JSON.parse(localStorage.getItem(k)).phase).sort()""")==['active','draining']
    assert phone.evaluate("""()=>workspaceTest.state.journal.filter(r=>r.id.startsWith('resume-')).every(r=>r.status==='open')""")
    phone.evaluate("nativeIntentTest.workspace(true)")
    phone.wait_for_function('nativeIntentTest.pick()')
    phone.wait_for_function('nativeIntentTest.snap().avwap?.entryAfter && nativeIntentTest.snap().czf?.draining',timeout=30000)
    resumed=phone.evaluate('nativeIntentTest.snap()')
    assert resumed['avwap']['id']==initial['avwap']['id'] and resumed['avwap']['settings']==initial['avwap']['settings']
    assert resumed['czf']['id']==initial['czf']['id'] and resumed['czf']['settings']==initial['czf']['settings']
    assert resumed['czf']['entryAfter']>resumed['czf']['createdAt']
    phone.wait_for_function("workspaceTest.state.journal.find(r=>r.id==='resume-av')?.status==='closed'",timeout=30000)
    assert phone.evaluate("workspaceTest.state.journal.find(r=>r.id==='resume-av').avwap3xRecovery.action")=='stop'
    assert phone.evaluate("workspaceTest.state.journal.find(r=>r.id==='resume-av').exit")==95
    phone.evaluate("workspaceTest.openRadarControls()")
    phone.on('dialog',lambda dialog:dialog.accept())
    phone.evaluate("document.querySelector('#czfMtfRadarRow .radar-bot-clear').click()")
    phone.wait_for_function("workspaceTest.state.journal.find(r=>r.id==='resume-czf')?.status==='closed' && nativeIntentTest.snap().czf===null")
    assert phone.evaluate("workspaceTest.state.journal.filter(r=>['resume-desktop','resume-other'].includes(r.id)).every(r=>r.status==='open')")
    assert phone.evaluate('nativeIntentTest.stored()')==['active',None]
    phone.evaluate("document.querySelector('#scAvwap3xgStop').click()")
    phone.wait_for_function('nativeIntentTest.snap().avwap===null')
    assert phone.evaluate('nativeIntentTest.stored()')==[None,None]
    phone.close();phone=prepare();phone.goto(URL);phone.wait_for_function('nativeIntentTest.pick()')
    phone.wait_for_function("workspaceTest.state.journal.filter(r=>r.id.startsWith('resume-')).length===4")
    assert phone.evaluate('nativeIntentTest.stored()')==[None,None]
    assert phone.evaluate('nativeIntentTest.snap().avwap===null && nativeIntentTest.snap().czf===null')
    # Offline awaiting intent: explicit stop works without a live runtime; CZF keeps draining its existing paper position.
    fresh[0]=False
    phone.evaluate("workspaceTest.openRadarControls();document.querySelector('#scAvwap3xgMobileStart').click();document.querySelector('#czfMtfRadarRow .radar-bot-kur').click()")
    phone.wait_for_function('nativeIntentTest.snap().avwap && nativeIntentTest.snap().czf')
    phone.evaluate("""() => {const {czf,owner}=nativeIntentTest.snap();workspaceTest.state.journal.push({id:'pending-stop-czf',botTag:'CZF MTF',sym:'CZFDRAINUSDT.P',source:'ai_sim_mobile',mobileOwner:owner,status:'open',runDevice:'mobile',testExchange:'bnf',side:'LONG',entry:100,entryAt:Date.now()-60000,qty:1,value:100,tf:'2s',radarAlarmId:czf.id,czfMtfChart:2,czfMtfUpper:12,pnl:0});workspaceTest.saveState();nativeIntentTest.visibility(true);}""")
    phone.wait_for_function('nativeIntentTest.snap().avwap===null && nativeIntentTest.snap().czf===null')
    context.set_offline(True);phone.wait_for_function('navigator.onLine===false')
    phone.evaluate('nativeIntentTest.visibility(false)')
    phone.wait_for_function("!document.querySelector('[data-radar-bot=\"AVWAP-3X\"] .radar-bot-stop').disabled && !document.querySelector('#czfMtfRadarRow .radar-bot-stop').disabled")
    expect(phone.locator('[data-radar-bot="AVWAP-3X"] .radar-bot-stop')).to_be_visible()
    expect(phone.locator('#czfMtfRadarRow .radar-bot-stop')).to_be_visible()
    phone.evaluate("document.querySelector('[data-radar-bot=\"AVWAP-3X\"] .radar-bot-stop').click();document.querySelector('#czfMtfRadarRow .radar-bot-stop').click()")
    phone.wait_for_function("nativeIntentTest.stored()[0]===null && nativeIntentTest.stored()[1]==='draining'")
    assert phone.evaluate('nativeIntentTest.snap().avwap===null && nativeIntentTest.snap().czf===null')
    context.set_offline(False)
    phone.wait_for_function('nativeIntentTest.snap().czf?.draining')
    assert phone.evaluate('nativeIntentTest.snap().avwap===null')
    fresh[0]=True
    phone.on('dialog',lambda dialog:dialog.accept())
    phone.evaluate("document.querySelector('#czfMtfRadarRow .radar-bot-clear').click()")
    phone.wait_for_function("workspaceTest.state.journal.find(r=>r.id==='pending-stop-czf')?.status==='closed' && nativeIntentTest.snap().czf===null")
    assert phone.evaluate('nativeIntentTest.stored()')==[None,None]
    context.close()
    print('PASS native phone active intent: foreground/close/reopen, exact configs, own locks, recovery, durable CZF drain, stopped remains stopped, separate journal')


def radar_scan_and_bot_rows_are_separate(browser, devices):
    for width in (1366, 390, 320):
        page=browser.new_page(viewport={"width":width,"height":820}, locale="tr-TR")
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*",lambda ws:None)
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        instrument_chart(page)
        page.goto(URL)
        page.evaluate("""() => {
          workspaceTest.state.journal=[
            {id:'long_demo',sym:'BTCUSDT.P',tf:'30d',side:'LONG',source:'ai_sim',botTag:'AVWAP-3X',status:'open',entry:100,entryAt:1},
            {id:'short_demo',sym:'ETHUSDT.P',tf:'30d',side:'SHORT',source:'ai_sim',botTag:'AVWAP-3X',status:'closed',entry:120,exit:110,entryAt:2},
            {id:'other_demo',sym:'UNIUSDT.P',tf:'4s',side:'SHORT',source:'ai_sim',botTag:'FVG 4S',status:'open',entry:55,entryAt:3}
          ];
          workspaceTest.saveState();
          workspaceTest.openRadarControls();
        }""")
        expect(page.locator("#scBotRows [data-radar-bot]")).to_have_count(2)
        expect(page.locator("#scan-bar-bot")).not_to_be_visible()
        page.select_option("#scan-bar-exchange","bnf")
        page.click("#scanAlarmCreateBtn")
        expect(page.locator("#scNmTitle")).to_have_text("Koşul taraması kur")
        expect(page.locator("#scBotSetupMarkets")).not_to_be_visible()
        page.fill("#scanAlarmNameInput","Bağımsız tarama")
        page.click("#scanAlarmNameSave")
        expect(page.locator("#scanAlarmsGrid")).to_contain_text("Bağımsız tarama")
        assert page.evaluate("pcRadarAlarmBridge.list().length===1 && !pcRadarAlarmBridge.list()[0].bot && !pcRadarAlarmBridge.list()[0].aiEnabled")
        scan=page.locator("#scanAlarmsGrid .condition-scan")
        expand=scan.locator('[data-condition-act="expand"]')
        expect(expand).to_have_attribute("aria-expanded","false")
        page.evaluate("""() => {
          const id=pcRadarAlarmBridge.list()[0].id;
          pcNotifyRadarAlarmHits(id,[{sym:'SCANFIXTUREUSDT.P',autoTfK:'30d',priceStr:'123.45'}]);
        }""")
        expand.click()
        expect(expand).to_have_attribute("aria-expanded","true")
        expect(scan.locator(".condition-scan-results")).to_contain_text("SCANFIXTUREUSDT.P")
        expand.click()
        expect(scan.locator(".condition-scan-results")).not_to_be_visible()
        scan.locator('[data-condition-act="stop"]').click()
        expect(scan.locator(".condition-scan-state")).to_contain_text("Durdu")
        page.evaluate("""() => {
          const id=pcRadarAlarmBridge.list()[0].id;
          pcNotifyRadarAlarmHits(id,[{sym:'LATEUSDT.P'}]);
        }""")
        expand.click()
        expect(scan.locator(".condition-scan-results")).not_to_contain_text("LATEUSDT.P")
        bot=page.locator('[data-radar-bot="AVWAP-3X"]')
        bot.locator(".radar-bot-results > summary").click()
        rows=bot.locator(".radar-bot-table tbody tr")
        expect(rows).to_have_count(2)
        expect(rows.first).to_contain_text("Açık")
        expect(rows.first).to_contain_text("Long")
        expect(rows.nth(1)).to_contain_text("Kapalı")
        expect(rows.nth(1)).to_contain_text("110")
        expect(bot.locator(".radar-bot-table")).not_to_contain_text("UNIUSDT.P")
        expect(bot.locator(".radar-bot-table th")).to_have_text(["Parite","Zaman","Durum","Yön","Giriş","Çıkış"])
        assert bot.evaluate("(e)=>e.scrollWidth<=e.clientWidth+1")
        if width >= 1080:
            expect(bot.locator(".radar-row-ex")).to_have_value("bnf")
            bot.locator(".radar-bot-kur").click()
            assert page.evaluate("pcRadarAlarmBridge.list().filter(a=>a.bot==='AVWAP-3X'&&a.active).length") == 1
            assert page.evaluate("pcRadarAlarmBridge.list().some(a=>a.scanOnly && !a.bot)")
            expect(page.locator("#scanAlarmNameModal")).not_to_be_visible()
            assert bot.locator(".radar-bot-results").evaluate("(e)=>e.open")
        else:
            # Narrow panels open settings in place; the scan toolbar never starts a bot.
            expect(bot.locator(".radar-row-ex")).not_to_be_visible()
            bot.locator(".radar-gear").click()
            expect(bot.locator(".radar-gear")).to_have_attribute("aria-expanded","true")
            assert page.evaluate("pcRadarAlarmBridge.list().every(a=>!a.bot)")
        scan.locator('[data-condition-act="remove"]').click()
        expect(scan).to_have_count(0)
        assert page.evaluate("pcRadarAlarmBridge.list().every(a=>a.bot==='AVWAP-3X')")
        assert page.evaluate("pcRadarAlarmBridge.list().length") == (1 if width >= 1080 else 0)
        assert page.evaluate("workspaceTest.state.journal.length") == 3
        assert not errors,errors
        page.context.close()
    print("PASS independent Radar scans and bot settings, compact open/closed trade details at 320/390/1366px")


def radar_stop_and_clear_safety(browser):
    from time import time
    page=browser.new_page(viewport={"width":1366,"height":900},locale="tr-TR")
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket("**/*",lambda ws:None)
    instrument_chart(page)
    entries=[{"symbol":base+"USDT","baseAsset":base,"quoteAsset":"USDT","status":"TRADING","contractType":"PERPETUAL"}
             for base in ["BTC","BTCA","BTCB","BTCC","BTCD","BTCE","ETH"]]
    page.route(re.compile(r"https://(fapi|www)\.binance\.com/fapi/v1/exchangeInfo"),lambda r:r.fulfill(json={"symbols":entries},headers={"access-control-allow-origin":"*"}))
    page.goto(URL)
    page.evaluate("workspaceTest.openRadarControls()")
    bot=page.locator('[data-radar-bot="AVWAP-3X"]')
    expect(bot.locator(".radar-row-ex")).to_have_value("bnf")
    bot.locator(".radar-bot-kur").click()
    assert page.evaluate("pcRadarAlarmBridge.list().some(a=>a.bot==='AVWAP-3X'&&a.botSetupRisk?.frames==='all'&&!a.tf)")
    assert page.evaluate("pcRadarAlarmBridge.timeLabel(pcRadarAlarmBridge.list()[0])")=="Tüm zamanlar"
    page.evaluate("window.pcOpenRadarAlarmEditor(pcRadarAlarmBridge.list()[0].id)")
    expect(page.locator("#pcRaeTf")).to_be_disabled()
    expect(page.locator("#pcRaeTf option")).to_have_text("Tüm zamanlar")
    page.locator("#pcRaeCancelBtn").click()
    page.evaluate("""() => {
      const alarm=pcRadarAlarmBridge.list().find(a=>a.bot==='AVWAP-3X');
      const row=(id,side,tag,source='ai_sim')=>({id,sym:id+'USDT.P',side,botTag:tag,source,testExchange:'bnf',
        status:'open',entry:100,qty:1,entryAt:Date.now()-20000,tf:'30d',radarAlarmId:alarm.id,
        stop:side==='LONG'?50:150,target:side==='LONG'?150:50});
      workspaceTest.state.journal=[
        row('FRESHLONG','LONG','AVWAP-3X'),row('FRESHSHORT','SHORT','AVWAP-3X'),
        row('STALE','LONG','AVWAP-3X'),row('OTHER','LONG','FVG 4S'),row('PHONE','LONG','AVWAP-3X','ai_sim_mobile'),
        {...row('PAST','LONG','AVWAP-3X'),status:'closed',exit:123}
      ];
      workspaceTest.saveState();
    }""")
    bot.locator(".radar-bot-stop").click()
    expect(bot.locator(".radar-bot-state")).to_contain_text("Yeni giriş kapalı")
    assert page.evaluate("pcRadarAlarmBridge.list().find(a=>a.bot==='AVWAP-3X').active")
    assert page.evaluate("workspaceTest.state.journal.filter(r=>r.status==='open').length") == 5
    assert page.evaluate("""() => {
      const a=pcRadarAlarmBridge.list().find(a=>a.bot==='AVWAP-3X'), n=Date.now();
      return pcOpenAiSimTrade({sym:'NOENTRYUSDT.P',signalClose:100},{decision:'AL',confidence:95,score:100},a,
        {venue:'usd-m',bid:100,ask:101,receivedAt:n,exchangeAt:n-40})===null;
    }""")
    include_stale=[False]
    def books(route):
        now=int(time()*1000)
        route.fulfill(json=[
            {"symbol":"FRESHLONGUSDT","bidPrice":"101","askPrice":"101.1","time":now},
            {"symbol":"FRESHSHORTUSDT","bidPrice":"101","askPrice":"101.1","time":now},
            {"symbol":"STALEUSDT","bidPrice":"101","askPrice":"101.1","time":now if include_stale[0] else now-20000}
        ],headers={"access-control-allow-origin":"*"})
    page.route("https://fapi.binance.com/fapi/v1/ticker/bookTicker",books)
    page.once("dialog",lambda dialog:dialog.dismiss())
    bot.locator(".radar-bot-clear").click()
    assert page.evaluate("workspaceTest.state.journal.filter(r=>r.status==='open').length") == 5
    page.on("dialog",lambda dialog:dialog.accept())
    bot.locator(".radar-bot-clear").click()
    expect(bot.locator(".radar-bot-state")).to_contain_text("2 işlem kapandı. 1 açık işlem")
    assert page.evaluate("""() => {
      const rows=Object.fromEntries(workspaceTest.state.journal.map(r=>[r.id,r]));
      return rows.FRESHLONG.exit===101 && rows.FRESHSHORT.exit===101.1 &&
        rows.STALE.status==='open' && rows.OTHER.status==='open' && rows.PHONE.status==='open' && rows.PAST.exit===123;
    }""")
    include_stale[0]=True
    bot.locator(".radar-bot-clear").click()
    expect(bot.locator(".radar-bot-state")).to_have_text("Kurulum ve parite listesi temizlendi; işlem geçmişi korundu.")
    assert page.evaluate("!pcRadarAlarmBridge.list().some(a=>a.bot==='AVWAP-3X')")
    assert page.evaluate("""() => {
      const rows=Object.fromEntries(workspaceTest.state.journal.map(r=>[r.id,r]));
      return Object.keys(rows).length===6 && rows.FRESHLONG.exit===101 && rows.FRESHSHORT.exit===101.1 &&
        rows.STALE.exit===101 && rows.OTHER.status==='open' && rows.PHONE.status==='open' && rows.PAST.exit===123;
    }""")
    expect(bot.locator(".radar-bot-clear")).to_be_disabled()
    # A separately stopped setup remains removable with zero open desktop trades.
    bot.locator(".radar-bot-kur").click()
    bot.locator(".radar-bot-stop").click()
    expect(bot.locator(".radar-bot-clear")).to_be_enabled()
    bot.locator(".radar-bot-clear").click()
    assert page.evaluate("!pcRadarAlarmBridge.list().some(a=>a.bot==='AVWAP-3X')")
    assert page.evaluate("workspaceTest.state.journal.length") == 6
    assert page.locator("#scBotRows .radar-bot-backtest").count() == 2
    mtf=page.locator('#scBotRows [data-radar-bot="CZF MTF"]')
    expect(mtf.locator(".radar-bot-action")).to_have_count(5)
    assert mtf.locator(".czf-actions-top .radar-bot-action").evaluate_all("(els)=>els.map(el=>['backtest','kur','stop','export','clear'].find(x=>el.classList.contains('radar-bot-'+x)))")==["backtest","kur","stop","export","clear"]
    expect(mtf.locator('.radar-bot-rules-btn')).to_be_hidden()
    expect(mtf.locator('.legacy-bot-info')).to_be_hidden()
    assert mtf.locator(".czf-actions-top .radar-bot-backtest").bounding_box()["height"]<38
    expect(mtf.locator(".radar-row-ex")).to_have_value("bnf")
    zaman = mtf.locator("#czfMultiWatchMode")
    expect(zaman).to_be_visible()
    expect(zaman).to_have_value("all")
    assert zaman.evaluate("e=>Array.from(e.options).map(o=>o.value)")==["all","15m","30m","1h","2h","4h","6h","1d","1w"]
    expect(zaman.locator("option").first).to_have_text("Tüm zamanlar")
    expect(mtf.locator(".radar-row-tf")).to_be_hidden()
    expect(mtf.locator(".radar-row-tf")).to_have_value("4h")
    assert mtf.locator('.radar-row-tf option[value="12h"]').count()==1, "Saved 12h legacy runs still have their original field"
    expect(mtf.locator(".radar-row-ex")).to_be_disabled()
    expect(mtf.locator(".radar-row-list")).to_have_value("")
    expect(mtf.locator(".radar-row-upper")).to_have_value("12")
    if mtf.evaluate("(el)=>Boolean(el.closest('#sideWorkspace'))"):
        # The resizable sidebar uses full-width controls in constrained grid cells.
        for selector in ("#czfMultiWatchMode", ".radar-row-upper", ".radar-czf-scan-limit"):
            control = mtf.locator(selector)
            expect(control).to_be_visible()
            assert control.evaluate("""(el)=>{
              const field=el.getBoundingClientRect(), cell=el.parentElement.getBoundingClientRect();
              return field.width>0 && Math.abs(field.width-cell.width)<=2 &&
                     field.left>=cell.left-1 && field.right<=cell.right+1;
            }"""), selector
    else:
        assert zaman.evaluate("(el)=>el.clientWidth/el.parentElement.clientWidth")<=1.0
        assert mtf.locator(".radar-czf-scan-limit").evaluate("(el)=>el.clientWidth/el.parentElement.clientWidth")<=0.54
    zaman.select_option("30m")
    expect(mtf.locator(".radar-row-upper")).to_have_value("12")
    zaman.select_option("4h")
    mtf.locator(".radar-gear").click()
    expect(mtf.locator("#czfMtfRuleQuality")).to_have_value("0")
    mtf.locator("#czfMtfRuleQuality").select_option("75")
    expect(mtf.locator("[data-czf-score-max]")).to_have_text("Açık ölçütlerle puan tavanı: %75")
    mtf.locator(".radar-gear").click()
    mtf.locator(".radar-gear").click()
    expect(mtf.locator(".legacy-bot-info")).to_be_visible()
    bell=mtf.get_by_role("button",name="CZF MTF Bildirimleri")
    bell.click()
    expect(mtf.locator("#czfMtfAlerts")).to_be_visible()
    mtf.locator('#czfMtfAlerts [name="entry"]').check()
    mtf.locator('#czfMtfAlerts [name="exit"]').check()
    mtf.locator("[data-czf-save-alerts]").click()
    expect(mtf.locator("[data-czf-alert-status]")).to_have_text("CZF MTF bildirimleri kaydedildi.")
    bell.click()
    bell.click()
    expect(mtf.locator('#czfMtfAlerts [name="entry"]')).to_be_checked()
    expect(mtf.locator('#czfMtfAlerts [name="exit"]')).to_be_checked()
    bell.click()
    mtf.locator(".radar-gear").click()
    expect(mtf.locator(".legacy-bot-info")).to_be_hidden()
    mtf.locator(".radar-czf-pair").fill("btc")
    expect(mtf.locator(".radar-czf-suggestions button")).to_have_count(5)
    expect(mtf.locator(".radar-czf-suggestions button").first).to_have_text("BTCUSDT")
    mtf.get_by_role("button",name="BTCUSDT",exact=True).click()
    expect(mtf.locator(".radar-czf-pair")).to_have_value("BTCUSDT")
    mtf.locator(".radar-row-upper").select_option("12")
    expect(zaman).to_have_value("4h")
    mtf.locator(".radar-row-upper").select_option("8")
    expect(zaman).to_have_value("4h")
    zaman.select_option("2h")
    expect(mtf.locator(".radar-row-upper")).to_have_value("8")
    expect(mtf.locator("[data-czf-filter=cvd]")).to_have_value("0")
    expect(mtf.locator("[data-czf-filter=volume]")).to_have_value("0")
    expect(mtf.locator(".radar-czf-market-cap")).to_have_value("0")
    mtf.locator(".radar-czf-position-limit").fill("4")
    rules=mtf.locator(".radar-gear")
    expect(rules).to_have_text("Ayarlar")
    expect(mtf.locator('.radar-bot-rules-btn')).to_be_hidden()
    expect(mtf.locator("#czfMtfRules")).not_to_be_visible()
    rules.click()
    expect(mtf.locator("#czfMtfRuleIndicator")).to_have_value("p_czf_vwap_mtf")
    expect(mtf.locator("#czfMtfRuleLine")).to_have_value("2")
    mtf.locator("#czfMtfRuleMode").select_option("signal")
    expect(mtf.locator("#czfMtfRuleLine")).to_be_enabled()
    mtf.locator("#czfMtfRuleLine").select_option("1")
    expect(mtf.locator("#czfMtfRuleMode")).to_have_value("signal")
    mtf.locator("#czfMtfRuleMode").select_option("line")
    expect(mtf.locator("#czfMtfRuleLine")).to_have_value("1")
    for name,value in (("czfStartStop","0"),("czfPartialPct","0"),("czfRemainderStop","2"),("czfAvwapStop","off")):
        expect(mtf.locator(f'input[name="{name}"][value="{value}"]')).to_be_checked()
    for name,value in (("czfStartStop","10"),("czfPartialPct","75"),("czfRemainderStop","5"),("czfAvwapStop","upper10")):
        mtf.locator(f'input[name="{name}"][value="{value}"]').check()
    mtf.locator("[data-czf-rule-save]").click()
    expect(mtf.locator("[data-czf-rule-status]")).to_have_text("Ayarlar kaydedildi.")
    rules.click()
    rules.click()
    expect(mtf.locator("#czfMtfRuleLine")).to_have_value("1")
    expect(mtf.locator("#czfMtfRuleMode")).to_have_value("line")
    expect(mtf.locator('input[name="czfStartStop"][value="10"]')).to_be_checked()
    expect(mtf.locator('input[name="czfPartialPct"][value="75"]')).to_be_checked()
    expect(mtf.locator('input[name="czfRemainderStop"][value="5"]')).to_be_checked()
    expect(mtf.locator('input[name="czfAvwapStop"][value="upper10"]')).to_be_checked()
    rules.click()
    expect(mtf.locator("#czfMtfRules")).not_to_be_visible()
    expect(mtf.locator("[data-czf-panel]")).to_be_visible()
    assert mtf.locator('[data-czf-panel] input[name="pair"]').count()==0
    expect(mtf.locator("#czfMtfDateLabel")).to_have_text("Tarih Aralığı")
    expect(mtf.locator(".czf-date-range .czf-date-chip svg")).to_have_count(2)
    expect(mtf.get_by_label("Başlangıç tarihi (UTC)",exact=True)).to_be_enabled()
    assert mtf.locator('[data-czf-panel] button[type="submit"]').count()==0
    mtf.locator('[name="margin"]').fill("125")
    mtf.locator('[name="leverage"]').fill("3")
    expect(mtf.locator("[data-czf-size]")).to_have_text("$375")
    expect(mtf.locator("[data-czf-size]")).to_have_attribute("title","375,00 USDT")
    mtf.locator('[name="leverage"]').fill("0")
    expect(mtf.locator("[data-czf-size]")).to_have_text("$0")
    mtf.locator(".radar-bot-backtest").click()
    expect(mtf.locator("[data-czf-status]")).to_contain_text("0× işlem büyüklüğünü sıfırlar")
    # The historical fixture is only for the selected BTC 1h source; independent
    # background/chart candles can now request other intervals without using this fixture.
    from urllib.parse import urlsplit, parse_qs
    fixture_requests=[]
    def is_czf_history(url):
        parts=urlsplit(url)
        q=parse_qs(parts.query)
        return parts.hostname in ("fapi.binance.com","www.binance.com") and parts.path=="/fapi/v1/klines" and q.get("symbol")==["BTCUSDT"] and q.get("interval")==["1h"]
    def czf_fixture(route):
        q=parse_qs(urlsplit(route.request.url).query)
        assert q["symbol"]==["BTCUSDT"] and q["interval"]==["1h"]
        fixture_requests.append(q)
        route.fulfill(json=[0]*int(q["limit"][0]),headers={"access-control-allow-origin":"*"})
    page.route(is_czf_history,czf_fixture)
    page.evaluate("""() => {window.PusulaCzfMtf.backtest12=async (_rows,o)=>{
      if(o.rules.chart!==2||o.rules.upper!==8||o.size!==375||o.rules.startStop!==10||o.rules.partialPct!==75||o.rules.remainderStop!==5||o.rules.avwapStop!=='upper10')throw Error('Yanlış Backtest seçimi');
      return {n:1,wins:1,net:12.5,drawdown:3,worst:12.5,longestLoss:0,profitFactor:Infinity,
        trades:[{side:1,at:o.from,exitAt:o.from+7200000,price:100,exit:104,rule:'line',line:1,reason:'AVWAP kayboldu',net:12.5}],
        long:{n:1,net:12.5},short:{n:0,net:0},byRule:{signal:{n:0,net:0},line:{n:1,net:12.5}}};
    }}""")
    mtf.locator('[name="leverage"]').fill("3")
    mtf.locator(".radar-bot-backtest").click()
    expect(mtf.locator("[data-czf-metrics]")).to_contain_text("12,50 USDT")
    assert fixture_requests, "Selected BTC 1h history must be requested for the CZF backtest"
    expect(mtf.locator("#czfMtfBacktestDetail")).not_to_be_visible()
    mtf.get_by_role("button",name="Backtest Detayı").click()
    expect(mtf.locator("[data-czf-trades] tr")).to_have_count(1)
    expect(mtf.locator("[data-czf-trades] tr")).to_contain_text("AVWAP kayboldu")
    expect(mtf.locator("#czfMtfBacktestDetail")).to_be_visible()
    mtf.get_by_role("button",name="Backtest Detayı").click()
    expect(mtf.locator("#czfMtfBacktestDetail")).not_to_be_visible()
    mtf.locator(".radar-bot-kur").click()
    assert page.evaluate("pcRadarAlarmBridge.list().some(a=>a.bot==='CZF MTF' && a.exchange==='bnf' && a.tf==='2h' && a.active && a.botSetupStrategy?.timeMode==='2h' && a.botSetupStrategy?.chart===2 && a.botSetupStrategy?.upper===8 && a.botSetupStrategy?.pair==='BTCUSDT.P' && a.botSetupStrategy?.positionLimit===4 && a.botSetupStrategy?.quality===75 && a.botSetupStrategy?.scanLimit===100 && a.botSetupStrategy?.line===1 && a.botSetupStrategy?.mode==='line')")
    expect(mtf.locator(".radar-bot-stop")).to_be_enabled()
    assert page.evaluate("pcRadarAlarmBridge.timeLabel(pcRadarAlarmBridge.list().find(a=>a.bot==='CZF MTF'))")=="2 saat"
    page.evaluate("window.pcOpenRadarAlarmEditor(pcRadarAlarmBridge.list().find(a=>a.bot==='CZF MTF').id)")
    expect(page.locator("#pcRaeTf")).to_be_disabled()
    expect(page.locator("#pcRaeTf option")).to_have_text("2 saat")
    page.locator("#pcRaeCancelBtn").click()
    # Keep a snapshot only in this ephemeral browser to verify restoration of an older 12h run.
    old_run=page.evaluate("() => {const a=structuredClone(pcRadarAlarmBridge.list().find(a=>a.bot==='CZF MTF')); a.active=false;a.tf='12h';a.botSetupStrategy.chart=12;a.botSetupStrategy.upper=24;delete a.botSetupStrategy.timeMode;return a;}")
    assert page.evaluate("pcRadarAlarmBridge.list().filter(a=>a.bot==='CZF MTF').every(a=>!('startStop' in a.botSetupStrategy)&&!('partialPct' in a.botSetupStrategy)&&!('avwapStop' in a.botSetupStrategy))")
    mtf.get_by_role("button",name="Bot Detayı").click()
    expect(mtf.locator("#czfMtfBotDetail")).to_be_visible()
    expect(mtf.locator("#czfMtfBotDetail")).to_contain_text("Takip ettiği pariteler")
    expect(mtf.locator("#czfMtfBotDetail")).to_contain_text("Son taramada tespit edilen sinyaller")
    expect(mtf.locator("[data-czf-radar]")).to_have_attribute("data-scanning","false")
    mtf.get_by_role("button",name="Bot Detayı").click()
    expect(mtf.locator("#czfMtfBotDetail")).not_to_be_visible()
    mtf.locator(".radar-bot-stop").click()
    assert page.evaluate("pcRadarAlarmBridge.list().some(a=>a.bot==='CZF MTF' && !a.active)")
    expect(mtf.locator(".radar-bot-clear")).to_be_enabled()
    mtf.locator(".radar-bot-clear").click()
    assert page.evaluate("!pcRadarAlarmBridge.list().some(a=>a.bot==='CZF MTF')")
    rules.click()
    # LIQ-CZF is offered as a true bot source, rather than a history-only label.
    mtf.locator("#czfMtfRuleIndicator").select_option("p_czf_liq")
    expect(mtf.locator('[data-cfz-liq-rules]')).to_be_visible()
    expect(mtf.locator("#czfMtfRuleLine")).to_be_disabled()
    expect(mtf.locator("#czfLiqRule6 option").first).to_have_text("Seçiniz")
    mtf.locator("#czfLiqRule6").select_option("1")
    mtf.locator('input[name="czfPartialPct"][value="100"]').check()
    mtf.locator('input[name="czfAvwapStop"][value="off"]').check()
    mtf.locator("[data-czf-rule-save]").click()
    expect(mtf.locator("#czfMtfRuleIndicator")).to_have_value("p_czf_liq")
    expect(mtf.locator("#czfLiqRule6")).to_have_value("1")
    expect(mtf.locator('input[name="czfPartialPct"][value="100"]')).to_be_checked()
    mtf.locator("#czfLiqRule6").select_option("")
    expect(mtf.locator("#czfLiqRule6")).to_have_value("")
    mtf.locator("[data-czf-rule-reset]").click()
    expect(mtf.locator("#czfMtfRuleLine")).to_have_value("2")
    expect(mtf.locator("#czfMtfRuleMode")).to_have_value("both")
    for name,value in (("czfStartStop","0"),("czfPartialPct","0"),("czfRemainderStop","2"),("czfAvwapStop","off")):
        expect(mtf.locator(f'input[name="{name}"][value="{value}"]')).to_be_checked()
    expect(mtf.locator("[data-czf-rule-status]")).to_have_text("İlk varsayılan kurallara dönüldü.")
    rules.click()
    rules.click()
    expect(mtf.locator("#czfMtfRuleLine")).to_have_value("2")
    rules.click()
    page.set_viewport_size({"width":390,"height":844})
    expect(mtf.get_by_role("button",name="Filtreler")).to_be_visible()
    assert mtf.locator(".radar-bot-config").evaluate("(el)=>getComputedStyle(el).gridTemplateColumns.split(' ').length")==6
    assert mtf.locator(".czf-mtf-form").evaluate("(el)=>getComputedStyle(el).gridTemplateColumns.split(' ').length")==5
    expect(mtf.locator("#czfMtfMobileFilters")).not_to_be_visible()
    mtf.get_by_role("button",name="Filtreler").click()
    expect(mtf.locator("#czfMtfMobileFilters")).to_be_visible()
    mtf.get_by_role("button",name="Filtreler").click()
    mtf.get_by_role("button",name="Tarihler").click()
    expect(mtf.locator("#czfMtfMobileDates")).to_be_visible()
    mtf.get_by_role("button",name="Tarihler").click()
    assert mtf.evaluate("(r)=>r.scrollWidth<=r.clientWidth+1")
    page.set_viewport_size({"width":320,"height":750})
    assert mtf.evaluate("(r)=>r.scrollWidth<=r.clientWidth+1")
    page.set_viewport_size({"width":1366,"height":900})
    expect(page.locator('#scBotRows [data-radar-bot="BOOTSTRAP 4S"]')).to_have_count(0)
    row_export=bot.locator(".radar-bot-export")
    expect(row_export).to_be_enabled()
    with page.expect_download() as receipt:
        row_export.click()
    download=receipt.value
    assert download.suggested_filename.startswith("pusulachart-avwap-3x-test-et-")
    content=Path(download.path()).read_text(encoding="utf-8-sig")
    assert "PASTUSDT.P" in content and "FRESHLONGUSDT.P" in content
    assert "OTHERUSDT.P" not in content and "PHONEUSDT.P" not in content
    assert page.evaluate("!pcRadarAlarmBridge.list().some(a=>a.bot==='BOOTSTRAP 4S')")
    assert page.evaluate("workspaceTest.state.journal.length") == 6
    assert bot.locator(".radar-bot-kur").evaluate("(k) => k.previousElementSibling.matches('.radar-bot-backtest') && k.previousElementSibling.getBoundingClientRect().right <= k.getBoundingClientRect().left")
    # Reopen a saved legacy run in a fresh document: never reinterpret it as a new nine-frame run.
    page.evaluate("old => localStorage.setItem('pusulachart_radar_alarms_v3',JSON.stringify([old]))",old_run)
    page.reload()
    page.evaluate("workspaceTest.openRadarControls()")
    expect(zaman).to_have_value("")
    assert zaman.evaluate("el=>PusulaBotTime.get(el)")=="single"
    expect(zaman.locator("option[value=single]")).to_have_count(0)
    expect(mtf.locator(".radar-row-tf")).to_be_visible()
    expect(mtf.locator(".radar-row-tf")).to_have_value("12h")
    expect(mtf.locator(".radar-row-upper")).to_have_value("24")
    assert page.evaluate("workspaceTest.state.journal.length") == 6
    zaman.select_option("15m")
    expect(mtf.locator(".radar-row-tf")).to_be_hidden()
    mtf.locator(".radar-bot-kur").click()
    assert page.evaluate("pcRadarAlarmBridge.list().some(a=>a.bot==='CZF MTF'&&a.active&&a.tf==='15m'&&a.botSetupStrategy?.timeMode==='15m'&&a.botSetupStrategy?.chart===.25)")
    assert page.evaluate("workspaceTest.state.journal.length") == 6
    page.context.close()
    print("PASS bot drain, selected setup removal, fresh quote safety, journal preservation, and two backtest buttons")


def radar_saved_bot_settings(browser):
    page=browser.new_page(viewport={"width":1366,"height":900},locale="tr-TR")
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket("**/*",lambda ws:None)
    instrument_chart(page)
    page.goto(URL)
    page.evaluate("workspaceTest.openRadarControls()")
    bot=page.locator('[data-radar-bot="AVWAP-3X"]')
    expect(bot.locator(".radar-row-ex")).to_have_value("bnf")
    bot.locator("#scAvwap3xPerfBtn").click()
    page.click("#scAvwap3xgSettings > summary")
    page.fill("#scAvwap3xgMargin","37")
    bot.locator(".radar-bot-save").click()
    expect(bot.locator(".radar-bot-state")).to_have_text("Ayarlar kaydedildi.")
    assert page.evaluate("pcRadarAlarmBridge.list().length") == 0
    page.reload()
    page.evaluate("workspaceTest.openRadarControls()")
    expect(bot.locator(".radar-row-ex")).to_have_value("bnf")
    bot.locator("#scAvwap3xPerfBtn").click()
    page.click("#scAvwap3xgSettings > summary")
    expect(page.locator("#scAvwap3xgMargin")).to_have_value("37")
    expect(bot.locator(".radar-bot-reset")).to_have_count(0)
    expect(bot.locator(".radar-row-ex")).to_have_value("bnf")
    expect(page.locator("#scAvwap3xgMargin")).to_have_value("37")
    page.fill("#scAvwap3xgMargin","23")
    bot.locator(".radar-bot-kur").click()
    assert page.evaluate("pcRadarAlarmBridge.list().find(a=>a.bot==='AVWAP-3X').botSetupRisk.margin") == 23
    assert page.evaluate("workspaceTest.state.avwap3xgRisk.margin") == 37
    expect(bot.locator(".radar-bot-reset")).to_have_count(0)
    assert page.evaluate("pcRadarAlarmBridge.list().find(a=>a.bot==='AVWAP-3X').botSetupRisk.margin") == 23
    page.context.close()
    print("PASS per-bot settings save/reload, reset draft, run uses current unsaved settings without replacing saved defaults")


def mobile_radar_card_actions(browser, devices):
    for width in (320,390,430):
        options={**devices["iPhone 13"],"viewport":{"width":width,"height":844}}
        page=browser.new_page(**options,locale="tr-TR")
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*",lambda ws:None)
        instrument_chart(page)
        page.goto(URL)
        page.evaluate("workspaceTest.openRadarControls()")
        rows=page.locator('#scBotRows [data-radar-bot]')
        expect(rows).to_have_count(2)
        for row in rows.all():
            expect(row).to_have_attribute("data-readonly","true")
            buttons=row.locator(".radar-bot-action")
            expect(buttons).to_have_count(5)
            for action in buttons.all():
                expect(action).to_be_visible()
            for selector in (".radar-bot-kur",".radar-bot-stop",".radar-bot-clear"):
                expect(row.locator(selector)).to_be_disabled()
            assert row.evaluate("(e)=>e.scrollWidth<=e.clientWidth+1")

        czf=page.locator("#czfMtfRadarRow")
        expect(czf.locator(".radar-czf-position-limit")).to_have_value("50")
        for label,selector in (("Filtreler","#czfMtfMobileFilters"),("Tarihler","#czfMtfMobileDates")):
            fold=czf.get_by_role("button",name=label,exact=True)
            panel=czf.locator(selector)
            expect(panel).to_be_hidden()
            fold.tap()
            expect(fold).to_have_attribute("aria-expanded","true")
            expect(panel).to_be_visible()
            assert panel.evaluate("""p=>{
                const b=p.getBoundingClientRect(), r=p.closest('[data-radar-bot]').getBoundingClientRect();
                return b.bottom<=r.bottom && b.left>=r.left && b.right<=r.right &&
                    getComputedStyle(p).position==='static';
            }""")
            for control in panel.locator("select,input").all():
                control.scroll_into_view_if_needed()
                assert control.evaluate("""e=>{
                    const r=e.getBoundingClientRect();
                    return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e;
                }""")
            if label=="Filtreler":
                panel.locator('[data-czf-filter="volume"]').select_option("2")
                expect(panel.locator('[data-czf-filter="volume"]')).to_have_value("2")
            else:
                panel.locator('input[name="start"]').fill("2026-11-02")
                expect(panel.locator('input[name="start"]')).to_have_value("2026-11-02")
            fold.tap()
            expect(panel).to_be_hidden()
        gear=czf.locator(".radar-gear")
        gear.tap()
        expect(gear).to_have_attribute("aria-expanded","true")
        gear.tap()
        expect(gear).to_have_attribute("aria-expanded","false")
        avwap=rows.locator(':scope[data-radar-bot="AVWAP-3X"]')
        avwap.locator(".radar-bot-backtest").tap()
        expect(avwap.locator('[name="pair"]')).to_be_visible()
        assert page.evaluate("pcRadarAlarmBridge.list().length===0")
        page.close()
    print("PASS all mobile Radar actions, CZF in-flow controls and touch targets at 320/390/430px")




def desktop_timeframe_account(browser):
    handle, password = "tfs_" + secrets.token_hex(5), secrets.token_urlsafe(24)
    page = device(browser, 1366)
    page.on("dialog", lambda d:d.accept())
    authenticate(page,handle,password,register=True)
    with page.expect_navigation(wait_until='domcontentloaded'):
        page.click('[data-cloud-sync=seed]')
    page.wait_for_function("window.PusulaAccountWorkspace?.signedWorkspace()")
    trigger = "#tfs [data-tf-trigger]"
    row = '[data-tf-pick="17d"]'
    page.click(trigger)
    page.fill("#tfCustomVal","17")
    page.click("#tfCustomAddBtn")
    expect(page.locator(row)).to_be_visible()
    page.wait_for_function("!PusulaAccountWorkspace.dirty()")
    page.context.close()
    # No shared browser storage. The new session must load the account copy.
    second = device(browser,1366)
    second.fill("[data-account-form=login] [name=handle]",handle)
    second.fill("#accountLoginPassword",password)
    with second.expect_navigation(wait_until='domcontentloaded'):
        second.click('[data-account-form=login] button[type=submit]')
    second.wait_for_function("window.PusulaAccountWorkspace?.signedWorkspace()")
    second.click(trigger)
    expect(second.locator(row)).to_be_visible()
    second.fill('#tfCustomVal','17')
    second.click('#tfCustomRemoveBtn')
    expect(second.locator(row)).to_have_count(0)
    second.wait_for_function("!PusulaAccountWorkspace.dirty()")
    second.reload()
    second.wait_for_function("window.PusulaAccountWorkspace?.signedWorkspace()")
    second.click(trigger)
    expect(second.locator(row)).to_have_count(0)
    second.context.close()
    print("PASS desktop interval changes persist across independent account sessions")


def custom_timeframe_persistence(browser,devices):
    for legacy in (False,True):
        options=devices["iPhone 13"] if legacy else {"viewport":{"width":1366,"height":900}}
        page=browser.new_page(**options,locale="tr-TR",service_workers="block")
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*",lambda ws:None)
        instrument_chart(page)
        tf="9s" if legacy else "7s"
        stored={"tfKey":tf,"favTfs":["1G",tf],"hiddenTfs":["5d"]}
        if not legacy: stored["customTfs"]=[{"k":tf,"ms":17,"bi":"bad"}]
        page.add_init_script(f"""if(!localStorage.getItem('pusula_terminal_v5'))
            localStorage.setItem('pusula_terminal_v5',{json.dumps(json.dumps(stored))});""")
        page.goto(URL)
        for _ in range(2):
            page.wait_for_function("window.workspaceTest?.activeTimeframe")
            result=page.evaluate("""() => ({
                t:workspaceTest.activeTimeframe(),f:workspaceTest.state.favTfs,h:workspaceTest.state.hiddenTfs,
                c:workspaceTest.state.customTfs.map(t=>[t.k,t.ms,t.bi]),
                rendered:document.querySelector('#tfs').textContent
            })""")
            assert result["t"]==tf and tf in result["f"] and "5d" in result["h"]
            assert result["c"]==[[tf,int(tf[:-1])*3600000,"1h"]]
            assert tf in result["rendered"]
            page.reload()
        page.close()
    print("PASS custom and hidden timeframes, selected chart and favorites survive desktop/phone reloads")


def radar_card_visual_states(browser, devices):
    for width in (320, 1366):
        opts = {**devices["iPhone 13"], "viewport":{"width":width,"height":850}} if width < 768 else {"viewport":{"width":width,"height":850}}
        page = browser.new_page(**opts)
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*", lambda ws: None)
        instrument_chart(page, radar_visual_fixture=True)
        page.goto(URL)
        page.evaluate("workspaceTest.openRadarControls()")
        rows = page.locator('#scBotRows [data-radar-bot]')
        expect(rows).to_have_count(2)
        accents=rows.evaluate_all("els=>els.map(e=>getComputedStyle(e).getPropertyValue('--bot-accent').trim())")
        assert len(set(accents)) == 2
        assert rows.locator(':scope[data-radar-bot="CZF MTF"]').evaluate("e=>getComputedStyle(e).getPropertyValue('--bot-accent').trim()") == '#edf69d'
        assert rows.locator(':scope[data-radar-bot="AVWAP-3X"]').evaluate("e=>getComputedStyle(e).getPropertyValue('--bot-accent').trim()") == '#a9c8ff'
        assert all(row.evaluate("e=>getComputedStyle(e).backgroundImage.includes('gradient')") for row in rows.all())
        for row in rows.all():
            signal = row.locator('[data-czf-radar]')
            expect(signal).to_be_visible()
            expect(signal).to_have_css('color', 'rgb(255, 107, 119)')
            assert row.evaluate("(e)=>e.scrollWidth<=e.clientWidth+1")
            assert signal.evaluate("""e=>{
              const b=e.getBoundingClientRect(), g=e.querySelector('svg').getBoundingClientRect();
              return g.width>0&&g.width<=b.width&&g.height<=b.height&&
                Math.abs((g.left+g.right-b.left-b.right)/2)<1&&Math.abs((g.top+g.bottom-b.top-b.bottom)/2)<1;
            }""")
            key = row.get_attribute('data-radar-bot')
            page.evaluate('({key,active})=>testRadarVisual(key,active)',{'key':key,'active':True})
            expect(signal).to_have_css('color','rgb(66, 230, 149)')
            expect(signal.locator('.czf-radar-sweep')).to_have_css('animation-name','czf-scan-rotate')
            page.evaluate('({key,active})=>testRadarVisual(key,active)',{'key':key,'active':False})
            expect(signal).to_have_css('color','rgb(255, 107, 119)')
            expect(signal.locator('.czf-radar-sweep')).to_have_css('animation-name','none')
            button = row.locator('.radar-gear')
            button.click()
            expect(button).to_have_attribute('aria-expanded','true')
            expect(button).to_have_css("box-shadow", re.compile(r"2px inset"))
            button.click()
            expect(button).to_have_attribute('aria-expanded','false')
            expect(button).not_to_have_css("box-shadow", re.compile(r"2px inset"))
        czf=page.locator('#czfMtfRadarRow')
        czf.locator('.radar-gear').click()
        partial=czf.locator('input[name=czfPartialPct]')
        expect(partial.locator(':scope[value="0"]')).to_be_checked()
        remainder=czf.locator('input[name=czfRemainderStop][value="5"]')
        expect(remainder).to_be_enabled()
        remainder.check()
        expect(remainder).to_be_checked()
        partial.locator(':scope[value="75"]').check()
        expect(remainder).to_be_checked()
        czf.locator('.radar-gear').click()
        generic = rows.locator(':scope:not(#czfMtfRadarRow)').first.locator('.radar-bot-backtest')
        generic.click()
        expect(generic).to_have_attribute('aria-expanded','true')
        generic.click()
        expect(generic).to_have_attribute('aria-expanded','false')
        czf=page.locator('#czfMtfRadarRow')
        selectors=['.radar-gear','[data-czf-bot-detail]','.radar-bot-notify']
        if width < 768: selectors += ['[aria-controls="czfMtfMobileDates"]','[aria-controls="czfMtfMobileFilters"]']
        for selector in selectors:
            button=czf.locator(selector)
            button.click()
            expect(button).to_have_attribute('aria-expanded','true')
            expect(button).to_have_css("box-shadow", re.compile(r"2px inset"))
            button.click()
            expect(button).to_have_attribute('aria-expanded','false')
        page.close()
    print('PASS every bot: shared disclosure styling and centered live/idle radar on desktop and phone')


def czf_phone_management(browser, devices):
    phone=browser.new_page(**devices["iPhone 13"],locale="tr-TR")
    phone.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    phone.route_web_socket("**/*",lambda ws:None)
    script_paths=Path(__file__).resolve().parents[2]
    raw=(script_paths/"index.html").read_text()
    anchor="  window.pcSyncDesktopBotRows=syncDesktopBotRows;"
    assert raw.count(anchor)==1
    fixture=""";window.cfzPhoneFixture=()=>{
      accountProfile={id:'isolated-phone-fixture'};
      accountWorkspace.signedWorkspace=()=>true;
      accountWorkspace.paperOwner=()=>accountProfile.id;
      accountWorkspace.viewer=()=>true;
      const row=document.getElementById('czfMtfRadarRow');
      const make=(id,source,owner)=>({id,source,botTag:'CZF MTF',mobileOwner:owner,runDevice:source==='ai_sim_mobile'?'mobile':'desktop',
        sym:'BTCUSDT.P',side:'LONG',tf:'4s',status:'open',entryAt:Date.now()-60000,entry:100,qty:1,value:100,testExchange:'bnf'});
      window.phoneTest={running:()=>mobileCzf?.active===true,draining:()=>mobileCzf?.botDraining===true,
        seed:()=>{state.journal.unshift(make('pc-fixture-desktop','ai_sim'),make('pc-fixture-other','ai_sim_mobile','other-device'),
          make('pc-fixture-own','ai_sim_mobile',phoneKey()));
          renderRadarOpenCounts();},
        data:()=>state.journal.filter(r=>r.id?.startsWith('pc-fixture-')).map(r=>[r.id,r.status,r.exit]),
        prefs:()=>readMobileCzfPrefs()};
      syncDesktopBotRows();
    };"""
    html=raw.replace(anchor,anchor+fixture)
    hook="accountWorkspace.canApplyAutomatically(()=>"
    assert html.count(hook)==1
    html=html.replace(hook,"window.openPhoneFixtureRadar=()=>setDockPanel('scan',true);\n"+hook)
    phone.route(re.compile(r"^"+re.escape(URL)+r"(?:\?.*)?$"),lambda route:route.fulfill(status=200,content_type="text/html; charset=utf-8",body=html))
    phone.goto(URL)
    phone.evaluate("openPhoneFixtureRadar()")
    czf=phone.locator("#czfMtfRadarRow")
    czf.locator(".radar-gear").tap()
    expect(czf.locator(".radar-gear")).to_have_attribute("aria-expanded","true")
    expect(czf.locator('.radar-bot-kur')).to_be_visible()
    expect(czf.locator('.radar-bot-kur')).to_be_disabled()
    phone.evaluate('cfzPhoneFixture()')
    expect(czf.locator('.radar-bot-kur')).to_be_enabled()
    czf.locator('.radar-bot-kur').tap()
    phone.wait_for_function('phoneTest.running()')
    assert phone.evaluate('phoneTest.prefs().row.length')>4
    expect(czf.locator('.radar-bot-stop')).to_be_enabled()
    fresh=[False]
    def phone_czf_book(route):
        from time import time
        quotes=[{"symbol":"BTCUSDT","bidPrice":"99","askPrice":"100","time":int(time()*1000)}] if fresh[0] else []
        route.fulfill(json=quotes,headers={"access-control-allow-origin":"*"})
    phone.route(re.compile(r"https://(fapi|www)\.binance\.com/fapi/v1/ticker/bookTicker"),phone_czf_book)
    phone.evaluate('phoneTest.seed()')
    czf.locator('.radar-bot-stop').tap()
    phone.wait_for_function('phoneTest.draining()')
    phone.on('dialog',lambda dialog:dialog.accept())
    czf.locator('.radar-bot-clear').tap()
    expect(czf.locator('.radar-bot-state')).to_contain_text('eksik işlemler açık kaldı')
    assert all(r[1]=='open' for r in phone.evaluate('phoneTest.data()'))
    fresh[0]=True
    czf.locator('.radar-bot-clear').tap()
    expect(czf.locator('.radar-bot-state')).to_contain_text('Telefon işlemleri kapandı')
    assert phone.evaluate('phoneTest.data()')==[['pc-fixture-desktop','open',None],['pc-fixture-other','open',None],['pc-fixture-own','closed',99]]
    phone.close()
    print('PASS phone CZF controls: auth boundary, separate foreground run, drain, save, close only own with valid bid')


def czf_oto_test_manual_start(browser, devices):
    for width in (320, 1366):
        options = {**devices["iPhone 13"],"viewport":{"width":width,"height":850}} if width < 768 else {"viewport":{"width":width,"height":850}}
        page = browser.new_page(**options)
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*", lambda ws:None)
        page.goto(URL)
        page.evaluate("""()=>{
          const e=document.createElement('main');
          e.id='oto-fixture';e.innerHTML='<div class="radar-bot-head"><button class="radar-bot-backtest">Backtest</button></div><input class="radar-czf-position-limit" value="3" type="number" required>';
          document.body.replaceChildren(e);document.body.style.overflow='auto';
          const api=PusulaCzfMtf,H=api.H;
          window.otoProbe={calls:0,ordinary:0,auto:0};
          window.matrixKlines=[];
          const rules={chart:4,upper:12,pair:'BTCUSDT.P',mode:'signal',startStop:10,partialPct:75,remainderStop:5};
          const before=JSON.stringify(rules);
          window.otoUnchanged=()=>before===JSON.stringify(rules);
          window.chooseFixtureList=()=>{rules.list='fixture-list';};
          window.withoutRiskFixture=()=>{rules.startStop=0;rules.partialPct=0;};
          api.prepareBacktest=async(rows,opts)=>{
            const times=[-4,0,4,8].map(x=>opts.from+x*H);
            return {bars:rows.map(b=>({t:b[0],o:b[1],h:b[2],l:b[3],c:b[4]})),history:times.map((t,i)=>({t,c:100,lo3:true,buy:i===1,sell:i===2}))};
          };
          const normal=api.backtest12;
          api.backtest12=async(...args)=>{otoProbe.ordinary++;return normal(...args);};
          const auto=api.autoReplay;
          api.autoReplay=async(...args)=>{otoProbe.auto++;return auto(...args);};
          PusulaCzfMtfRow.mount(e,async(pair,from,to,signal,source)=>{
            otoProbe.calls++;
            matrixKlines.push(source.interval);
            return Array.from({length:(to-from)/source.step},(_,i)=>[from+i*source.step,100,103,97,i%2?102:98,8,from+(i+1)*source.step-1]);
          },()=>rules,{ruleUniverse:async({list})=>{
            if(list!=='fixture-list')throw Error('Wrong list');
            return {symbols:['BTCUSDT.P','ETHUSDT.P'],excluded:[{symbol:'SPOT',reason:'Vadeli değil.'}]};
          }});
          window.cfzDefaultStart=e.querySelector('input[name=start]').value;
          for(const i of e.querySelectorAll('input[type=date]'))i.value='2026-01-02';
        }""")
        row=page.locator('#oto-fixture')
        assert page.evaluate('cfzDefaultStart')=='2026-01-01'
        expect(row.locator('input[name=margin]')).to_have_value('100')
        expect(row.locator('input[name=leverage]')).to_have_value('1')
        row.locator('input[name=margin]').fill('120')
        page.evaluate('() => new Promise(r => requestAnimationFrame(()=>requestAnimationFrame(r)))')
        assert page.evaluate('otoProbe') == {'calls':0,'ordinary':0,'auto':0}
        row.get_by_role('button',name='Backtest',exact=True).click()
        expect(row.locator('.czf-mtf-summary')).to_be_visible(timeout=12000)
        assert page.evaluate('otoProbe') == {'calls':2,'ordinary':1,'auto':0}
        opener=row.get_by_role('button',name='Oto Test',exact=True)
        opener.click()
        expect(row.locator('[data-czf-status]')).to_contain_text('Kurallar kartında')
        assert page.evaluate('otoProbe') == {'calls':2,'ordinary':1,'auto':0}
        page.evaluate(r"""()=>{
          const row=document.getElementById('oto-fixture');
          const cfg=[{key:'one',id:'p_sqzmom_lb',name:'Squeeze',compatV6:true,code:'//@version=6\nindicator("Test")\nplot(close-open, "Momentum")'}];
          const wrap=document.createElement('div');
          wrap.innerHTML='<div class="radar-backtest-form"></div><small></small>';
          row.append(wrap);
          PusulaCzfRuleBuilder.mount(row,wrap,()=>cfg,()=>[30,240],wrap.querySelector('small'));
          window.matrixSame=()=>{const {plan}=row._czfMatrix.selections();return plan.study==='one'&&plan.upperStudy===''&&plan.upper===null;};
        }""")
        chart=row.get_by_role('combobox',name='Grafik zamanı',exact=True)
        expect(chart).to_be_enabled()
        expect(chart).to_have_value('')
        chart.select_option('30')
        top=row.get_by_role('combobox',name='Üst zaman',exact=True)
        expect(top).to_be_enabled()
        expect(top).to_have_value('')
        top.select_option('240')
        row.get_by_role('combobox',name='Grafik göstergesi').select_option('one')
        expect(chart).to_have_value('30')
        expect(top).to_have_value('240')
        assert page.evaluate('matrixSame()')
        page.evaluate('chooseFixtureList()')
        before_calls=page.evaluate('otoProbe.calls')
        page.evaluate('() => new Promise(r=>requestAnimationFrame(r))')
        assert page.evaluate('otoProbe.calls')==before_calls
        opener.click()
        result=row.locator('#czfRuleMatrixResults')
        expect(result).to_be_visible(timeout=12000)
        expect(result.locator('[data-m-summary] tr')).to_have_count(1)
        expect(result.locator('[data-m-summary] tr')).to_contain_text('Squeeze 30dk')
        expect(result.locator('[data-m-summary] tr')).to_contain_text('Üst yok')
        assert page.evaluate('matrixKlines.slice('+str(before_calls)+')')==['30m','30m']
        assert page.evaluate('otoProbe.auto')==0
        expect(result.locator('[data-m-stats]')).to_contain_text('Kazanma oranı')
        expect(result.locator('[data-m-stats]')).to_contain_text('En büyük zarar · tek işlem')
        expect(result.locator('[data-m-stats]')).to_contain_text('En yüksek kâr · tek işlem')
        expect(result.locator('[data-m-coverage] tr')).to_have_count(3)
        expect(result.locator('[data-m-coverage]')).to_contain_text('Vadeli değil.')
        expect(result.locator('[data-m-trades]')).to_contain_text('BTCUSDT')
        expect(result.locator('[data-m-trades]')).to_contain_text('ETHUSDT')
        with page.expect_download() as download_info:
            result.get_by_role('button',name='İşlemleri indir (CSV)').click()
        with open(download_info.value.path(),encoding='utf-8-sig',newline='') as export:
            rows=list(csv.DictReader(export,delimiter=';'))
        assert len(rows)>2 and {x['Parite'] for x in rows}=={'BTCUSDT','ETHUSDT'}
        assert [x['Giriş (UTC)'] for x in rows]==sorted(x['Giriş (UTC)'] for x in rows)
        assert any(x['Durum']=='Açık' for x in rows) and any(x['Durum']=='Kapandı' for x in rows)
        expect(opener).to_have_attribute('aria-expanded','true')
        assert page.evaluate('matrixSame()')
        count=page.evaluate('otoProbe.calls')
        result.get_by_role('button',name='Kapat',exact=True).click()
        expect(opener).to_have_attribute('aria-expanded','false')
        opener.click()
        expect(result).to_be_visible()
        assert page.evaluate('otoProbe.calls')==count
        chart.select_option('240')
        opener.click()
        expect(result.locator('[data-m-summary] tr')).to_contain_text('Squeeze 240dk',timeout=12000)
        assert page.evaluate('matrixKlines.slice('+str(count)+')')==['1h','1h']
        expect(result.locator('[data-m-note]')).to_contain_text('Başlangıç stopu %10')
        count=page.evaluate('otoProbe.calls')
        page.evaluate('withoutRiskFixture()')
        opener.click()
        expect(result.locator('[data-m-note]')).to_contain_text('Ek stop/kâr kuralı kapalı',timeout=12000)
        assert page.evaluate('matrixKlines.slice('+str(count)+')')==['4h','4h']
        page.close()
    print('PASS CZF per-pair coverage, trade-level Excel CSV and stable metrics with independent timeframes')


def watchlist_binance_pair_names(browser):
    page=browser.new_page(viewport={"width":1366,"height":900},locale="tr-TR",service_workers="block")
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket("**/*",lambda ws:None)
    page.route("https://www.binance.com/bapi/asset/v2/public/asset-service/product/get-products?**",lambda r:r.fulfill(
        json={"data":[{"st":"TRADING","b":"FIXCOIN","an":"Fixture Binance Coin","tags":["DeFi"]}]},
        headers={"access-control-allow-origin":"*"}))
    instrument_chart(page)
    page.goto(URL)
    page.evaluate("""() => {
      const {state,binanceEntry,regSym,renderWatchlist}=workspaceTest;
      const market=(base,underlyingType='COIN',extra={})=>regSym(binanceEntry({
        baseAsset:base,symbol:base+'USDT',quoteAsset:'USDT',contractType:'PERPETUAL',
        status:'TRADING',underlyingType,...extra},'bnf')).s;
      state.favLists=[{id:'names',name:'Ad kontrolü',pairs:[
        market('AAPL','EQUITY'),market('TEST','COIN',{baseAssetName:'Örnek Varlık'}),market('FIXCOIN'),market('NOEXACTNAME')
      ]}];state.watchActiveId='names';
      if(document.querySelector('#rightPanel').classList.contains('hidden')) document.querySelector('#btnWatch').click();
      renderWatchlist();
    }""")
    codes=page.locator("#wlBody .wl-pair-code")
    expect(codes.nth(0)).to_have_text("AAPLUSDT.P")
    tip=page.locator("#watchPairHint")
    page.clock.install()
    page.locator("#wlBody tr[data-wsym]").nth(0).hover()
    page.clock.run_for(900)
    expect(tip).to_be_hidden()
    page.clock.run_for(125)
    expect(tip).to_contain_text("Apple Inc.")
    page.locator("#wlBody tr[data-wsym]").nth(1).hover()
    expect(tip).to_be_hidden()
    page.clock.run_for(1025)
    expect(tip).to_contain_text("Örnek Varlık")
    codes.nth(2).hover()
    page.clock.run_for(1025)
    expect(tip).to_contain_text("Fixture Binance Coin")
    codes.nth(3).hover()
    page.clock.run_for(1050)
    expect(tip).to_be_hidden()
    page.close()
    print("PASS watchlist shows verified Binance underlying names without guessing unknown names")


def watchlist_delete_popup(browser,devices):
    for phone in (False, True):
        opts=devices["iPhone 13"] if phone else {"viewport":{"width":1366,"height":900}}
        page=browser.new_page(**opts,locale="tr-TR",service_workers="block")
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*",lambda ws:None)
        instrument_chart(page)
        page.goto(URL)
        page.evaluate("""() => {
          const st=workspaceTest.state;
          st.favLists=Array.from({length:17},(_,i)=>({id:'fixture_'+i,name:'Deneme '+i,pairs:[]}));
          st.watchActiveId='fixture_0';
          if(document.querySelector('#rightPanel').classList.contains('hidden')) document.querySelector('#btnWatch').click();
          document.querySelector('#wlBtnLists').click();
        }""")
        menu=page.locator("#wlDD")
        row=menu.locator('[data-watch-action=delete][data-watch-id=fixture_0]')
        menu.evaluate("(e)=>Promise.allSettled(e.getAnimations().map(a=>a.finished))")
        assert menu.evaluate("""e=>{
          const card=e.getBoundingClientRect(),row=e.querySelector('.wl-ref-row');
          const title=row.querySelector('[data-watch-action=pick]').getBoundingClientRect();
          const controls=[...row.querySelectorAll('button:not([data-watch-action=pick])')].map(b=>b.getBoundingClientRect());
          return Math.abs(card.width-Math.min(288,innerWidth-12))<=1&&card.left>=0&&card.right<=innerWidth&&title.width>=125&&
            row.getBoundingClientRect().right-controls.at(-1).right<=4&&controls.slice(1).every((b,i)=>b.left-controls[i].right<=3);
        }""")
        before=menu.evaluate("(e)=>e.scrollTop")
        rect=row.bounding_box()
        row.tap() if phone else row.click()
        box=menu.locator(".wl-ref-confirm")
        expect(box).to_contain_text("Deneme 0")
        expect(box).to_have_attribute("role","dialog")
        expect(row).to_have_attribute("aria-expanded","true")
        expect(box.get_by_role("button",name="Hayır")).to_be_focused()
        assert before==menu.evaluate("(e)=>e.scrollTop")
        assert all(abs(row.bounding_box()[key]-rect[key])<=1 for key in rect),(phone,rect,row.bounding_box())
        assert box.evaluate("(e)=>{const b=e.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight&&b.left>=0&&b.right<=innerWidth}")
        upper=menu.locator('[data-watch-action=delete][data-watch-id=fixture_4]')
        upper.click()
        expect(box).to_contain_text("Deneme 4")
        assert box.bounding_box()["y"]+box.bounding_box()["height"]<=upper.bounding_box()["y"]+1
        page.keyboard.press("Escape")
        expect(box).to_have_count(0)
        row.click()
        assert page.evaluate("workspaceTest.state.favLists.length")==17
        box.get_by_role("button",name="Hayır").click()
        expect(box).to_have_count(0)
        row.click()
        box.get_by_role("button",name="Evet").click()
        expect(row).to_have_count(0)
        assert page.evaluate("workspaceTest.state.favLists.length")==16
        assert page.evaluate("workspaceTest.state.watchActiveId")=="fixture_1"
        menu.get_by_role("button",name="Toplu liste silme").click()
        expect(menu.locator("[data-watch-bulk-id]")).to_have_count(16)
        expect(menu.locator("[data-watch-action=delete]")).to_have_count(0)
        bulk=menu.get_by_role("button",name="İşaretli listeleri sil")
        bulk.click()
        assert page.evaluate("workspaceTest.state.favLists.length")==16
        menu.locator('[data-watch-bulk-id="fixture_1"]').check()
        menu.locator('[data-watch-bulk-id="fixture_4"]').check()
        expect(menu.locator("#wlBulkCount")).to_have_text("2 seçili")
        menu.get_by_role("button",name="Vazgeç").click()
        assert page.evaluate("workspaceTest.state.favLists.length")==16
        menu.get_by_role("button",name="Toplu liste silme").click()
        expect(menu.locator("#wlBulkCount")).to_have_text("0 seçili")
        menu.locator('[data-watch-bulk-id="fixture_1"]').check()
        menu.locator('[data-watch-bulk-id="fixture_4"]').check()
        bulk.click()
        assert page.evaluate("workspaceTest.state.favLists.length")==14
        assert page.evaluate("workspaceTest.state.favLists.some(l=>['fixture_1','fixture_4'].includes(l.id))")==False
        page.reload()
        assert page.evaluate("workspaceTest.state.favLists.length")==14
        assert page.evaluate("workspaceTest.state.favLists[0].id")=="fixture_2"
        page.close()
    print("PASS single confirmation and exact bulk deletion, cancellation, and reload on desktop and phone")


def watchlist_provider_import(browser,devices):
    for mode in ("binance","cap","file"):
        phone=mode=="cap"
        opts=devices["iPhone 13"] if phone else {"viewport":{"width":1366,"height":900}}
        page=browser.new_page(**opts,locale="tr-TR")
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*",lambda ws:None)
        instrument_chart(page)
        headers={"access-control-allow-origin":"*"}
        symbols=[{"symbol":key+"USDT","baseAsset":key,"contractType":"PERPETUAL","quoteAsset":"USDT","status":"TRADING"} for key in ("BTC","ETH")]
        symbols.append({"symbol":"OLDUSDT","baseAsset":"OLD","contractType":"PERPETUAL","quoteAsset":"USDT","status":"BREAK"})
        page.route(re.compile(r"https://(fapi|www)\.binance\.com/fapi/v1/exchangeInfo"),lambda r:r.fulfill(json={"symbols":symbols},headers=headers))
        page.route(re.compile(r"https://(fapi|www)\.binance\.com/fapi/v1/ticker/24hr"),lambda r:r.fulfill(json=[{"symbol":"BTCUSDT","quoteVolume":"900"},{"symbol":"ETHUSDT","quoteVolume":"500"}],headers=headers))
        page.route("https://pro-api.coinmarketcap.com/public-api/v3/cryptocurrency/listings/latest?**",lambda r:r.fulfill(json={"data":[{"symbol":"ETH"},{"symbol":"NONE"},{"symbol":"BTC"}]},headers=headers))
        page.route("https://data.example.com/symbols.csv",lambda r:r.fulfill(body="symbol\nBINANCE:BTCUSDT.P\n",content_type="text/csv",headers=headers))
        page.goto(URL)
        page.evaluate("""() => {
          if(document.querySelector('#rightPanel').classList.contains('hidden')) document.querySelector('#btnWatch').click();
          document.querySelector('#wlBtnLists').click();
        }""")
        page.get_by_role("button",name="Liste ekle",exact=True).click()
        page.locator("#wlRefName").fill("Boş hedef")
        page.get_by_role("button",name="Oluştur",exact=True).click()
        target=page.evaluate("workspaceTest.state.watchActiveId")
        before=page.evaluate("workspaceTest.state.favLists.length")
        page.get_by_role("button",name="Listeyi Al",exact=True).click()
        expect(page.get_by_label("Liste paylaşım bağlantısı")).to_be_visible()
        expect(page.locator("#wlImportName")).to_have_value("Boş hedef")
        if mode=="file":
            page.get_by_label("Liste paylaşım bağlantısı").fill("https://data.example.com/symbols.csv")
            page.get_by_role("button",name="Bağlantıyı oku",exact=True).click()
        else:
            page.get_by_role("button",name="Binance" if mode=="binance" else "CoinMarketCap",exact=True).click()
            if mode=="binance":
                page.get_by_role("button",name="Crypto",exact=True).click()
                page.locator('[data-market="usdm"]').click()
                page.locator('#wlImportRead').click()
        expect(page.get_by_role("button",name="Seçili listeye ekle",exact=True)).to_be_enabled()
        assert page.evaluate("id=>workspaceTest.state.favLists.find(l=>l.id===id).pairs.length",target)==0
        page.get_by_role("button",name="Seçili listeye ekle",exact=True).click()
        assert page.evaluate("workspaceTest.state.favLists.length")==before
        actual=page.evaluate("id=>workspaceTest.state.favLists.find(l=>l.id===id)",target)
        expected={"binance":["BTCUSDT.P","ETHUSDT.P"],"cap":["ETHUSDT.P","BTCUSDT.P"],"file":["BTCUSDT.P"]}
        assert actual["name"]==("Kripto 1" if mode=="binance" else "Boş hedef") and actual["pairs"]==expected[mode]
        page.close()
    print("PASS Binance, CoinMarketCap and public CSV links preview and only fill the selected empty watchlist on approval")


def open_watch_lists(page):
    if page.locator("#pcMobHome #wlColsBtn").is_visible():
        page.click("#wlColsBtn")
    elif page.locator("#wlBtnLists").is_visible():
        page.click("#wlBtnLists")
    else:
        page.click("#wlColsBtn")
        page.click('[data-watch-menu="lists"]')


def watchlist_binance_market_families(browser,devices):
    import time
    for mobile in (False,True):
        page=browser.new_page(**(devices["iPhone 13"] if mobile else {"viewport":{"width":1366,"height":900}}),service_workers="block",locale="tr-TR")
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*",lambda ws:None)
        instrument_chart(page)
        headers={"access-control-allow-origin":"*"}
        def route(pattern,data):
            page.route(re.compile(pattern),lambda r:r.fulfill(json=data,headers=headers))
        def spot(code):
            return dict(symbol=code+"USDT",baseAsset=code,quoteAsset="USDT",status="TRADING",isSpotTradingAllowed=True)
        underlying=spot("AAPL")|dict(contractType="TRADIFI_PERPETUAL",underlyingType="EQUITY",underlyingSubType=["TradFi"])
        usd=spot("BTC")|dict(contractType="PERPETUAL",underlyingType="COIN")
        coin=spot("BTC")|dict(symbol="BTCUSD_PERP",quoteAsset="USD",contractStatus="TRADING",contractType="PERPETUAL")
        spot_categories=[
            ("bStocks","bStocks","AAPLB"),
            ("tCommodities","tCommodities","TSTCMD"),
            ("Solana","Solana","TSTSOL"),
            ("RWA","RWA","TSTRWA"),
            ("L1/L2","Layer1_Layer2","TSTL2"),
            ("AI","AI","TSTAI"),
            ("Meme","Meme","TSTMEME"),
            ("Monitoring","Monitoring","TSTMON"),
            ("Seed","Seed","TSTSEED"),
            ("DeFi","defi","TSTDEFI"),
            ("Storage","storage-zone","TSTSTORE"),
            ("NFT","NFT","TSTNFT"),
            ("Gaming","Gaming","TSTGAME"),
            ("Fan","fan_token","TSTFAN"),
            ("Launchpool","launchpool","TSTPOOL"),
            ("Megadrop","Megadrop","TSTMEGA"),
            ("Infrastructure","Infrastructure","TSTINFRA"),
            ("BSC","BSC","TSTBSC"),
            ("Payment","Payments","TSTPAY"),
            ("Launchpad","Launchpad","TSTPAD"),
        ]
        tagged=[(code,tag,quote) for _,tag,code in spot_categories for quote in ("USDT","USDC")]
        route(r"https://data-api.binance.vision/api/v3/exchangeInfo",{"symbols":[spot("BTC")]+[
            spot(code)|dict(symbol=code+quote,quoteAsset=quote) for code,_,quote in tagged]})
        route(r"https://www.binance.com/bapi/asset/v2/public/asset-service/product/get-products",{"data":[
            dict(s="BTCUSDT",b="BTC",q="USDT",st="TRADING",tags=[],an="Bitcoin")]+[
            dict(s=code+quote,b=code,q=quote,st="TRADING",tags=[tag],an=code) for code,tag,quote in tagged]})
        route(r"https://(fapi|www).binance.com/fapi/v1/exchangeInfo",{"symbols":[usd,underlying]})
        route(r"https://dapi.binance.com/dapi/v1/exchangeInfo",{"symbols":[coin]})
        route(r"https://www.binance.com/bapi/defi/v1/public/alpha-trade/get-exchange-info",{"data":{"symbols":[spot("ALPHA_42")]}})
        route(r"https://www.binance.com/bapi/defi/v1/public/wallet-direct/buw/wallet/cex/alpha/all/token/list",{"data":[dict(alphaId="ALPHA_42",name="Fixture Token",symbol="TOKEN",chainId="56",mulPoint=2)]})
        now=int(time.time()*1000)-3600000
        route(r"https://www.binance.com/bapi/defi/v1/public/alpha-trade/klines",{"success":True,"data":[[now,"1","2","1","2","10",now+3599999,"15",1,5,8]]})
        page.goto(URL)
        page.evaluate("""() => {
          workspaceTest.state.favLists=[];workspaceTest.state.watchActiveId=null;
          if(document.querySelector('#rightPanel').classList.contains('hidden'))document.querySelector('#btnWatch').click();
        }""")
        for market,pair,prefix in [
           ("spot","BTCUSDT","Kripto Spot"),("usdm","BTCUSDT.P","Kripto"),
           ("coinm","BTCUSD_PERP","Kripto COIN-M"),("tradSpot","AAPLBUSDT","TradFi Spot"),
           ("tradFutures","AAPLUSDT.P","TradFi Vadeli"),("alpha","ALPHA_42USDT","Binance Alpha BSC")
        ]:
            open_watch_lists(page)
            page.get_by_role("button",name="Listeyi Al",exact=True).click()
            page.get_by_role("button",name="Binance",exact=True).click()
            expect(page.locator("#wlBinanceMarkets [data-binance-panel]:visible")).to_have_count(0)
            name="Alpha" if market=="alpha" else "TradFi" if market.startswith("trad") else "Crypto"
            group=page.get_by_role("button",name=name,exact=True)
            group.click()
            expect(group).to_have_attribute("aria-expanded","true")
            expect(page.locator("#wlBinanceMarkets [data-binance-panel]:visible")).to_have_count(1)
            if market=="alpha":
                sub=page.get_by_role("group",name="Alpha Alpha alt türleri")
                expect(sub.get_by_role("button")).to_have_text(["Tümü","Points+","Tokenized Securities","BSC","Robinhood","Ethereum","Solana","Base","Arbitrum","Sonic","Sui","TRON"])
                sub.get_by_role("button",name="BSC",exact=True).click()
            else:
                expect(page.locator("#wlBinanceMarkets [data-market-types]:visible")).to_have_count(0)
                page.locator('[data-market="'+market+'"]').click()
            if market=="spot":
                sub=page.get_by_role("group",name="Kripto Spot alt türleri")
                expect(sub).to_be_visible()
                assert sub.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
                expect(sub.get_by_role("button",name="Tümü",exact=True)).to_have_attribute("aria-pressed","true")
                expect(page.locator("#wlSub-coinm")).to_be_hidden()
                expect(page.locator("#wlImportSave")).to_have_text("Yeni Ekle")
                assert page.locator(".wl-import-footer").evaluate("""e=>{
                  const b=[...e.querySelectorAll('button')]; const y=b[0].getBoundingClientRect().top;
                  return b.length===3&&b.every(x=>Math.abs(x.getBoundingClientRect().top-y)<1&&x.scrollWidth<=x.clientWidth+1);
                }""")
                info=page.get_by_role("button",name="Sıralama hakkında bilgi")
                order=page.locator("#wlImportOrder")
                assert info.evaluate("""e=>{ const a=e.getBoundingClientRect(), b=e.previousElementSibling.getBoundingClientRect(),
                    c=e.closest('.wl-rank-control').querySelector('.wl-rank-heading small').getBoundingClientRect();
                    return Math.abs(a.width-24)<1 && Math.abs(a.height-24)<1 &&
                      a.left-b.right>=0 && a.left-b.right<=8 && Math.abs(a.right-c.right)<1 &&
                      parseFloat(getComputedStyle(e).borderRadius)<=8; }""")
                before=order.bounding_box()
                info.click()
                pop=page.locator("#wlRankInfo")
                expect(pop).to_be_visible()
                expect(info).to_have_attribute("aria-expanded","true")
                assert pop.bounding_box()["y"]+pop.bounding_box()["height"]<=info.bounding_box()["y"]+1
                assert abs(order.bounding_box()["y"]-before["y"])<=1
                page.locator("#wlDD .wl-ref-head span").click()
                expect(pop).to_be_hidden()
                expect(info).to_have_attribute("aria-expanded","false")
            page.locator("#wlImportOrder").select_option("alphabet")
            page.locator("#wlImportRead").click()
            expected=(
                sorted([pair]+[code+"USDT" for label,_,code in spot_categories if label not in ("bStocks","tCommodities")])
                if market=="spot" else ["AAPLBUSDC","AAPLBUSDT","TSTCMDUSDC","TSTCMDUSDT"] if market=="tradSpot" else [pair]
            )
            expect(page.locator("#wlImportText")).to_have_value("\n".join("BINANCE:"+v for v in expected))
            expect(page.locator("#wlImportStatus")).to_contain_text(str(len(expected))+" sembol")
            page.locator("#wlImportSave").click()
            assert page.evaluate("(p)=>workspaceTest.state.favLists.some(l=>l.name===p[0]+' 1'&&JSON.stringify(l.pairs)===JSON.stringify(p[1]))",[prefix,expected])
        expect(page.locator("#wlBody .wl-pair-code")).to_have_text("TOKEN/USDT")
        open_watch_lists(page)
        page.get_by_role("button",name="Listeyi Al",exact=True).click()
        page.get_by_role("button",name="Binance",exact=True).click()
        page.get_by_role("button",name="Crypto",exact=True).click()
        page.locator('[data-market="options"]').click()
        options=page.get_by_role("group",name="Kripto Options alt türleri")
        expect(options.get_by_role("button")).to_have_text(["BTC","ETH","XAU","XAG","BNB","SOL","XRP","DOGE","CL","BZ"])
        options.get_by_role("button",name="BTC",exact=True).click()
        expect(page.locator("#wlImportRead")).to_be_disabled()
        expect(page.locator("#wlImportStatus")).to_contain_text("henüz bağlı değil")
        page.get_by_role("button",name="TradFi",exact=True).click()
        page.locator('[data-market="usStocks"]').click()
        expect(page.locator("#wlSub-usStocks button")).to_have_text(["Stocks","ETFs"])
        expect(page.locator("#wlImportRead")).to_be_disabled()
        page.get_by_role("button",name="Crypto",exact=True).click()
        page.locator('[data-market="spot"]').click()
        category=page.get_by_role("group",name="Kripto Spot alt türleri")
        expect(category.get_by_role("combobox")).to_have_count(0)
        expect(category.get_by_role("button")).to_have_text(["Tümü"]+[label for label,_,_ in spot_categories])
        for label,_,code in spot_categories:
            pick=category.get_by_role("button",name=label,exact=True)
            pick.click()
            expect(pick).to_have_attribute("aria-pressed","true")
            page.locator("#wlImportOrder").select_option("alphabet")
            page.locator("#wlImportRead").click()
            result=page.locator("#wlImportText")
            expect(result).to_have_value("BINANCE:"+code+"USDT")
            expect(result).to_be_in_viewport(ratio=0.85)
            assert page.locator("#wlImportStatus").evaluate("e=>e.previousElementSibling.id==='wlImportRead'")
        page.get_by_role("button",name="Vazgeç",exact=True).click()
        page.reload()
        market=page.evaluate("""async () => { const s=workspaceTest.resolveSym('ALPHA_42USDT');const data=await workspaceTest.loadMarketSeries(s,{bi:'1h'},2);return [s.src,s.display,data.feed,data.bars[0].c]; }""")
        assert market==["bna","TOKEN/USDT","bna",2]
        page.close()
    print("PASS Binance three-level menus, isolated catalogs, USDT-only Spot categories and safe list save")


def watchlist_all_usdm_roundtrip(browser):
    page=browser.new_page(viewport={"width":1366,"height":900},locale="tr-TR",service_workers="block")
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket("**/*",lambda ws:None)
    instrument_chart(page)
    headers={"access-control-allow-origin":"*"}
    symbols=[{"symbol":f"COIN{i}USDT","baseAsset":f"COIN{i}","contractType":"PERPETUAL","quoteAsset":"USDT",
              "status":"TRADING"} for i in range(552)]
    symbols[0].update(symbol="牛来USDT",baseAsset="牛来")
    symbols[1].update(symbol="BTCUSD1",baseAsset="BTC",quoteAsset="USD1")
    symbols[2].update(symbol="ETHUSDT_270629",baseAsset="ETH",contractType="NEXT_QUARTER")
    page.route(re.compile(r"https://(fapi|www)\.binance\.com/fapi/v1/exchangeInfo"),lambda r:r.fulfill(json={"symbols":symbols},headers=headers))
    ranked=[{"symbol":a["symbol"],"quoteVolume":str(1000-i)} for i,a in enumerate(symbols)]
    page.route(re.compile(r"https://(fapi|www)\.binance\.com/fapi/v1/ticker/24hr"),lambda r:r.fulfill(json=ranked,headers=headers))
    page.goto(URL)
    page.evaluate("""if(document.querySelector('#rightPanel').classList.contains('hidden')) document.querySelector('#btnWatch').click();
        document.querySelector('#wlBtnLists').click();""")
    previous=page.evaluate("workspaceTest.state.favLists.length")
    page.get_by_role("button",name="Listeyi Al",exact=True).click()
    picker=page.locator("#wlImportOrder")
    expect(picker).to_have_value("volume")
    expect(picker.locator("option")).to_have_count(7)
    page.get_by_role("button",name="Sıralama hakkında bilgi").click()
    picker.select_option("")
    expect(page.locator("#wlRankInfo")).to_have_text("Sıralama seçin.")
    picker.select_option("cvd")
    expect(page.locator("#wlRankInfo")).to_contain_text("UTC")
    page.get_by_role("button",name="Sıralama hakkında bilgi").click()
    expect(page.locator("#wlRankInfo")).to_be_hidden()
    picker.select_option("alphabet")
    page.get_by_role("button",name="Binance",exact=True).click()
    expect(page.locator("#wlBinanceMarkets [data-binance-group]")).to_have_count(3)
    expect(page.locator("#wlBinanceMarkets [data-binance-panel]:visible")).to_have_count(0)
    expect(page.locator('#wlBinance-Kripto [data-watch-action="import-binance-market"]')).to_have_text(["Spot","USD-M","COIN-M","Options"])
    expect(page.locator('#wlBinance-TradFi [data-watch-action="import-binance-market"]')).to_have_text(["US Stocks","HK Stocks","Spot","Futures"])
    page.get_by_role("button",name="TradFi",exact=True).click()
    page.locator('[data-market="hkStocks"]').click()
    expect(page.locator("#wlImportStatus")).to_contain_text("Hong Kong")
    expect(page.locator("#wlImportRead")).to_be_disabled()
    expect(page.locator("#wlImportSave")).to_be_disabled()
    page.get_by_role("button",name="Crypto",exact=True).click()
    expect(page.locator("#wlBinance-TradFi")).to_be_hidden()
    page.locator('[data-market="usdm"]').click()
    subtype=page.get_by_role("group",name="Kripto USD-M alt türleri")
    expect(subtype).to_be_visible()
    expect(page.locator("#wlSub-spot")).to_be_hidden()
    subtype.get_by_role("button",name="USD1",exact=True).click()
    expect(subtype.get_by_role("button",name="USD1",exact=True)).to_have_attribute("aria-pressed","true")
    page.locator('#wlImportRead').click()
    expect(page.locator("#wlImportText")).to_have_value("BINANCE:BTCUSD1.P")
    expect(page.locator("#wlImportStatus")).to_contain_text("1 sembol")
    subtype.get_by_role("button",name="Tümü",exact=True).click()
    expect(page.locator("#wlImportSave")).to_be_disabled()
    page.locator('#wlImportRead').click()
    expect(page.locator("#wlImportStatus")).to_contain_text("Alfabetik A–Z")
    alphabet=page.locator("#wlImportText").input_value().splitlines()
    assert alphabet[0]=="BINANCE:BTCUSD1.P"
    first=page.locator("#wlImportFirst")
    assert first.locator("option").all_text_contents()==["Seçiniz","İlk 25","İlk 50","İlk 100","İlk 200","İlk 500"]
    expect(first).to_have_value("")
    for cap,groups in ((25,1),(200,4)):
        first.select_option(str(cap))
        expect(page.locator("#wlImportSave")).to_be_disabled()
        expect(page.locator("#wlImportText")).to_have_value("")
        page.locator("#wlImportRead").click()
        expect(page.locator("#wlImportStatus")).to_contain_text(f"{cap} sembol · {groups} liste")
        assert page.locator("#wlImportText").input_value().splitlines()==alphabet[:cap]
        assert page.evaluate("workspaceTest.state.favLists.length")==previous
    first.select_option("")
    picker.select_option("volume")
    expect(page.locator("#wlImportSave")).to_be_disabled()
    page.locator('#wlImportRead').click()
    expect(page.locator("#wlImportStatus")).to_contain_text("552 sembol · 12 liste")
    expect(page.locator("#wlImportStatus")).to_contain_text("24 saatlik hacim")
    expect(page.locator("#wlImportSplit")).to_be_checked()
    assert page.evaluate("workspaceTest.state.favLists.length")==previous
    page.locator("#wlImportSave").click()
    after=page.evaluate(r"workspaceTest.state.favLists.filter(l=>/^Kripto \d+$/.test(l.name)).map(l=>[l.name,l.pairs])")
    assert len(after)==12 and [len(pairs) for _,pairs in after]==[50]*11+[2]
    all_pairs=[x for _,pairs in after for x in pairs]
    assert len(set(all_pairs))==552 and {'牛来USDT.P','BTCUSD1.P','ETHUSDT_270629'}.issubset(all_pairs)
    assert after[0][1][0]=='牛来USDT.P' and after[-1][1][-1]=='BTCUSD1.P'
    page.reload()
    assert page.evaluate(r"workspaceTest.state.favLists.filter(l=>/^Kripto \d+$/.test(l.name)).map(l=>[l.name,l.pairs])")==after
    assert page.evaluate("workspaceTest.state.binanceContracts['牛来USDT.P'].src")=="bnf"
    page.close()
    print("PASS all 552 simulated active USD-M contracts in 50-symbol lists, no list count cap, order survives reload")


def external_watchlist_import(browser,devices):
    for phone in (False,True):
        options=devices["iPhone 13"] if phone else {"viewport":{"width":1366,"height":900}}
        page=browser.new_page(**options,locale="tr-TR")
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*",lambda ws:None)
        instrument_chart(page)
        page.goto(URL)
        page.evaluate("() => { if(document.querySelector('#rightPanel').classList.contains('hidden')) document.querySelector('#btnWatch').click(); document.querySelector('#wlBtnLists').click(); }")
        page.get_by_role("button",name="Listeyi Al",exact=True).click()
        expect(page.locator("#wlImportForm")).to_be_visible()
        page.get_by_role("button",name="Binance",exact=True).click()
        expect(page.locator("#wlBinanceMarkets")).to_be_visible()
        page.get_by_role("button",name="Crypto",exact=True).click()
        page.locator('[data-market="spot"]').click()
        expect(page.locator("#wlImportLink")).to_have_value("https://data-api.binance.vision/api/v3/exchangeInfo")
        page.get_by_role("button",name="Sıralama hakkında bilgi").click()
        expect(page.locator("#wlRankInfo")).to_contain_text("USDT")
        page.get_by_role("button",name="Sıralama hakkında bilgi").click()
        page.get_by_role("button",name="Binance",exact=True).click()
        expect(page.locator("#wlBinanceMarkets")).to_be_hidden()

        assert page.locator("#wlDD").evaluate("(e)=>e.scrollWidth<=e.clientWidth+1")
        original=page.evaluate("workspaceTest.state.favLists.map(l=>l.id)")
        page.locator("#wlImportFile").set_input_files({"name":"TradingView Deneme.txt","mimeType":"text/plain",
              "buffer":"###Vadeli,BINANCE:LITUSDT.P,BINANCE:SENTUSDT.P,###Spot,BINANCE:BTCUSDT".encode()})
        expect(page.locator("#wlImportName")).to_have_value("TradingView Deneme")
        expect(page.locator("#wlImportStatus")).to_contain_text("3 sembol")
        page.locator("#wlImportSave").click()
        state=page.evaluate("""() => {
            const s=workspaceTest.state,id=s.watchActiveId, list=s.favLists.find(l=>l.id===id);
            return {ids:s.favLists.map(l=>l.id),list,sections:s.watchSections[id]};
        }""")
        assert state["ids"][:-1]==original
        assert state["list"]["pairs"]==["LITUSDT.P","SENTUSDT.P","BTCUSDT"]
        assert state["sections"]==[{"name":"Vadeli","offset":0},{"name":"Spot","offset":2}]
        page.close()
    page=browser.new_page(viewport={"width":1366,"height":900},locale="tr-TR")
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket("**/*",lambda ws:None)
    instrument_chart(page)
    page.goto(URL)
    page.evaluate("""() => {
       if(document.querySelector('#rightPanel').classList.contains('hidden')) document.querySelector('#btnWatch').click();
       document.querySelector('#wlBtnLists').click();
    }""")
    page.get_by_role("button",name="Listeyi Al",exact=True).click()
    page.locator("#wlImportLink").fill("https://tr.tradingview.com/watchlists/32145/")
    page.locator("#wlImportRead").click()
    expect(page.locator("#wlImportName")).to_have_value("Bağlantı testi")
    expect(page.locator("#wlImportStatus")).to_contain_text("INDEX:BTCUSD")
    expect(page.locator("#wlImportSave")).to_be_disabled()
    page.locator("#wlImportSkip").check()
    page.get_by_role("button",name="Önizle",exact=True).click()
    expect(page.locator("#wlImportSave")).to_be_enabled()
    page.locator("#wlImportSave").click()
    assert page.evaluate("workspaceTest.state.favLists.at(-1).pairs.join(',')")=="LITUSDT.P,SENTUSDT.P,BTCUSDT"
    page.close()
    print("PASS TradingView TXT and shared link import preserve type, order and sections without overwriting")

def neutral_workspace_themes(browser,devices):
    for mobile in (False,True):
        opts=devices["iPhone 13"] if mobile else {"viewport":{"width":1366,"height":900}}
        page=browser.new_page(**opts,locale="tr-TR",service_workers="block")
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*",lambda ws:None)
        instrument_chart(page)
        page.goto(URL)
        page.evaluate("openChartSetModal('themes')")
        clear=page.get_by_role("button",name="Tam Şeffaf",exact=True)
        clear.click()
        expect(page.locator("html")).to_have_attribute("data-pc-neutral","clear")
        expect(clear).to_have_attribute("aria-pressed","true")
        check_fit(page)
        assert page.locator("html").evaluate("e=>getComputedStyle(e).getPropertyValue('--chart').trim()")=="#f2f2f0"
        page.locator('[data-studio-color="outer"]').click()
        palette=page.locator("#settingsColorPalette")
        expect(palette).to_be_visible()
        for hexval,rgb in (("#ffffff","rgb(255, 255, 255)"),("#ff3b5c","rgb(255, 59, 92)"),("#00d084","rgb(0, 208, 132)")):
            sample=palette.locator('.color-grid [data-value="'+hexval+'"]')
            assert sample.evaluate("e=>getComputedStyle(e).backgroundColor")==rgb
        page.keyboard.press("Escape")
        expect(palette).to_be_hidden()
        page.locator("#chartSetDone").click()
        page.reload()
        expect(page.locator("html")).to_have_attribute("data-pc-neutral","clear")
        page.evaluate("""() => {
          if (document.querySelector('#rightPanel').classList.contains('hidden')) document.querySelector('#btnWatch').click();
          document.querySelector('#wlBtnLists').click();
        }""")
        menu=page.locator("#wlDD")
        expect(menu).to_be_visible()
        assert menu.evaluate("e=>{const c=getComputedStyle(e);const p=c.backgroundColor.match(/[0-9.]+/g).map(Number);return p.slice(0,3).every(x=>x>210)&&p[3]>.7&&p[3]<1&&c.backdropFilter.includes('blur')}")
        page.keyboard.press("Escape")
        page.evaluate("openChartSetModal('themes')")
        black=page.get_by_role("button",name="Tam Siyah",exact=True)
        black.click()
        expect(page.locator("html")).to_have_attribute("data-pc-neutral","black")
        assert page.locator("html").evaluate("e=>getComputedStyle(e).getPropertyValue('--chart').trim()")=="#000000"
        page.locator("#chartSetDone").click()
        page.evaluate("workspaceTest.openRadarControls()")
        bot=page.locator('[data-radar-bot="CZF MTF"]')
        expect(bot).to_be_visible()
        assert bot.evaluate("e=>{const c=getComputedStyle(e);return c.backgroundImage==='none'&&c.backgroundColor==='rgb(9, 9, 9)'}")
        page.evaluate("openChartSetModal('themes')")
        page.get_by_role("button",name="Şeffaf Cam: Limon",exact=True).click()
        expect(page.locator("html")).to_have_attribute("data-theme","glass-clear-lime")
        assert page.locator("html").get_attribute("data-pc-neutral") is None
        page.close()
    print("PASS neutral glass and black apply, persist, keep layout and switch back on desktop/phone")


def radar_glass_responsive_controls(browser, devices):
    for phone_mode in (False,True):
        options=devices.get("iPhone 15",devices["iPhone 13"]) if phone_mode else {"viewport":{"width":1366,"height":900}}
        page=browser.new_page(**options,locale="tr-TR")
        if phone_mode: page.set_viewport_size({"width":393,"height":852})
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*",lambda ws:None)
        instrument_chart(page)
        page.goto(URL)
        page.evaluate("openChartSetModal('themes')")
        page.get_by_role("button",name="Şeffaf Cam: Limon",exact=True).click()
        expect(page.locator("html")).to_have_attribute("data-theme","glass-clear-lime")
        check_fit(page)
        page.locator("#chartSetDone").click()
        page.reload()
        expect(page.locator("html")).to_have_attribute("data-pc-glass","clear")
        assert page.locator("html").evaluate("(el)=>getComputedStyle(el).getPropertyValue('--accent').trim()") == "#C0E600"
        page.evaluate("workspaceTest.openRadarControls()")
        expect(page.locator('[data-radar-bot="BOOTSTRAP 4S"]')).to_have_count(0)
        row=page.locator('[data-radar-bot="AVWAP-3X"]')
        gear=row.locator('.radar-gear')
        expect(gear).to_have_accessible_name("AVWAP-3XG ayarları")
        expect(gear).to_have_attribute("aria-expanded","false")
        if phone_mode:
            for selector in (".radar-bot-notify",".radar-bot-kur",".radar-bot-stop",".radar-bot-clear"):
                expect(row.locator(selector)).to_be_visible()
                expect(row.locator(selector)).to_be_disabled()
            expect(page.locator("#sc-btn-data")).not_to_be_visible()
            page.locator("#scRadarAdvanced").tap()
            expect(page.locator("#sc-btn-data")).to_be_visible()
            page.locator("#scRadarAdvanced").tap()
            expect(page.locator("#sc-btn-data")).not_to_be_visible()
            expect(page.locator("#sc-btn-metric")).to_be_visible()
            assert page.locator("#sc-dd-quote").evaluate(
                "(el)=>el.offsetTop===document.querySelector('#sc-dd-exchange').offsetTop"
            )
            assert page.locator("#dockScanBar").evaluate("(el)=>el.scrollWidth<=el.clientWidth+1")
        inline_margin=row.locator(".radar-bot-config #scAvwap3xgMargin")
        expanded_margin=row.locator(".radar-bot-body #scAvwap3xgMargin")
        wide_card=not phone_mode and row.evaluate("el=>el.clientWidth>=1080 && el.dataset.readonly!=='true'")
        if wide_card:
            expect(inline_margin).to_be_visible()
            inline_margin.fill("32")
        elif not phone_mode:
            expect(inline_margin).to_have_count(0)
        gear.click()
        expect(gear).to_have_attribute("aria-expanded","true")
        expect(row.locator(".radar-bot-body #scAvwap3xPerfPanel")).to_be_visible()
        assert row.evaluate("(e)=>e.scrollWidth<=e.clientWidth+1")
        if not phone_mode:
            expect(inline_margin).to_have_count(0)
            disclosure=row.locator("#scAvwap3xgSettings")
            if not disclosure.evaluate("el=>el.open"):
                disclosure.locator(":scope > summary").click()
            expect(expanded_margin).to_be_visible()
            if not wide_card:
                expanded_margin.fill("32")
            expect(expanded_margin).to_have_value("32")
        gear.click()
        expect(gear).to_have_attribute("aria-expanded","false")
        if wide_card:
            expect(inline_margin).to_have_value("32")
        elif not phone_mode:
            expect(inline_margin).to_have_count(0)
            gear.click()
            if not disclosure.evaluate("el=>el.open"):
                disclosure.locator(":scope > summary").click()
            expect(expanded_margin).to_be_visible()
            expect(expanded_margin).to_have_value("32")
        page.context.close()
    print("PASS glass Radar width, phone toolbar, in-place icon settings, desktop inline edits")


def binance_liquidation_settings(browser, devices):
    for mobile in (False, True):
        opts=devices["iPhone 13"] if mobile else {"viewport":{"width":1366,"height":900}}
        page=browser.new_page(**opts,locale="tr-TR",service_workers="block")
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*",lambda ws:None)
        instrument_chart(page,mtf_fixture=True)
        page.goto(URL)
        page.evaluate("() => {mtfTest.state.ind.hyperLiq=true;mtfTest.openIndicatorSettings('hyperLiq');}")
        src=page.locator("#liqLayerSources")
        for label in ("Hyperliquid · olası tasfiye seviyeleri","Binance · gerçekleşen tasfiyeler","Binance · seviye tahmini"):
            expect(src).to_contain_text(label)
        page.locator("#indModalTabs").get_by_role("tab").nth(1).click()
        for title in ("Long tasfiye rengi","Short tasfiye rengi","Binance gerçekleşen long","Binance gerçekleşen short","Binance tahmin"):
            control=page.locator('#indPanelStyle').get_by_role("button",name=title,exact=True)
            expect(control).to_have_attribute("data-style-kind","color")
        page.close()


def indicator_numeric_editing(browser, devices):
    for mobile in (False, True):
        opts=devices["iPhone 13"] if mobile else {"viewport":{"width":1366,"height":900}}
        page=browser.new_page(**opts,locale="tr-TR",service_workers="block")
        page.set_default_timeout(15000)
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*",lambda ws:None)
        instrument_chart(page,mtf_fixture=True)
        page.goto(URL,wait_until="domcontentloaded")
        def closed():
            expect(page.locator('#indModal')).not_to_be_visible()
            page.wait_for_function("!mtfTest.indicatorSessionActive()")
        def edit(locator, old, value):
            expect(locator).to_have_value(old)
            locator.focus()
            if mobile:
                locator.fill("")
            else:
                locator.press("ControlOrMeta+a")
                locator.press("Backspace")
            expect(locator).to_have_value("")
            locator.press_sequentially(value)
            expect(locator).to_have_value(value)
        # Native numeric field with minimum > a first typed digit.
        page.evaluate("() => {mtfTest.state.ind.tpo=true;mtfTest.openIndicatorSettings('tpo')}")
        rows=page.locator('#indPanelInputs input[aria-label="Fiyat satırı sayısı"]')
        edit(rows,"45","30")
        page.locator('.indicator-confirm').click()
        closed()
        expect(page.locator('#indModal')).not_to_be_visible()
        page.evaluate("() => mtfTest.openIndicatorSettings('tpo')")
        expect(rows).to_have_value("30")
        # Empty entry remains an editable draft, but blur restores last valid value.
        rows.fill("")
        expect(rows).to_have_value("")
        page.locator('#indTitle').click()
        expect(rows).to_have_value("30")
        edit(rows,"30","4")
        # Enter commits/clamps to the declared minimum (15).
        rows.press("Enter")
        closed()
        expect(page.locator('#indModal')).not_to_be_visible()
        page.evaluate("() => mtfTest.openIndicatorSettings('tpo')")
        expect(rows).to_have_value("15")
        edit(rows,"15","60")
        page.locator('#indCancelBtn').click()
        closed()
        page.evaluate("() => mtfTest.openIndicatorSettings('tpo')")
        expect(rows).to_have_value("15")
        page.locator('#indCancelBtn').click()
        closed()
        # Pine indicator via the same library entry as a user.
        if mobile:
            page.tap("#pcMobToolsMidBtn")
            page.tap('[data-mtool5="ind"]')
        else:
            page.click("#openIndModalBtn")
        page.fill("#libQ","REV-CZF")
        entry=page.locator('#libMain [data-id="p_czf_liq_next"] .lib-nm')
        expect(entry).to_have_count(1)
        if entry.get_attribute("aria-pressed")!="true":
            entry.click()
        page.click("#libClose")
        page.evaluate("() => mtfTest.openIndicatorSettings('pine:'+mtfTest.state.lib.act.find(i=>i.id==='p_czf_liq_next').uid)")
        pivot=page.locator('#indPanelInputs input[aria-label="RBB pivot sağ/sol mum"]')
        opacity=page.locator('#indPanelInputs input[aria-label="RBB AL dolgu opaklığı (%)"]')
        # REV-CZF signal settings now follow the bot; visual settings stay independently editable.
        expect(pivot).to_have_value("5")
        expect(pivot).to_be_disabled()
        edit(opacity,"30","15")
        page.locator('.indicator-confirm').click()
        closed()
        expect(page.locator('#indModal')).not_to_be_visible()
        page.reload(wait_until="domcontentloaded")
        page.wait_for_function("window.mtfTest && mtfTest.state.lib.act.some(i=>i.id==='p_czf_liq_next')")
        page.evaluate("() => mtfTest.openIndicatorSettings('pine:'+mtfTest.state.lib.act.find(i=>i.id==='p_czf_liq_next').uid)")
        expect(pivot).to_have_value("5")
        expect(pivot).to_be_disabled()
        expect(opacity).to_have_value("15")
        opacity.fill("")
        expect(opacity).to_have_value("")
        page.locator('#indTitle').click()
        expect(opacity).to_have_value("15")
        page.locator('#indCancelBtn').click()
        closed()
        # REV-CZF's actual alarm editor: one combined or direction-specific recurring alarm.
        uid=page.evaluate("mtfTest.state.lib.act.find(i=>i.id==='p_czf_liq_next').uid")
        base="pine_sig:"+uid+":"
        page.evaluate("(src)=>mtfTest.openTvAlarmModal({src})",base+"either")
        source=page.locator('#tvaSrcSel')
        desc=page.locator('#tvaDescIn')
        expect(source).to_have_value(base+"either")
        expect(desc).to_have_value("{{signal}} | {{ticker}} | {{interval}} | Kapanış: {{close}}")
        expect(page.locator('#tvaFrequency')).to_have_value("bar_close")
        source.select_option(base+"buy")
        expect(desc).to_have_value("AL | {{ticker}} | {{interval}} | Kapanış: {{close}}")
        source.select_option(base+"sell")
        expect(desc).to_have_value("SAT | {{ticker}} | {{interval}} | Kapanış: {{close}}")
        source.select_option(base+"either")
        page.locator('#tvaOpenEnded').check()
        page.locator('#tvaSaveBtn').click()
        page.wait_for_function("(src)=>mtfTest.state.alarms.some(a=>a.src===src && a.trigger==='bar_close' && a.message.startsWith('{{signal}}'))",arg=base+"either")
        # Float input and stepper (two separate styles of numeric controls).
        page.evaluate("() => {mtfTest.state.ind.cme=true;mtfTest.openIndicatorSettings('cme')}")
        gap=page.locator('#indPanelInputs input[aria-label="En küçük boşluk (%)"]')
        edit(gap,"0.03","0.25")
        page.locator('.indicator-confirm').click()
        closed()
        page.evaluate("() => mtfTest.openIndicatorSettings('cme')")
        expect(gap).to_have_value("0.25")
        page.locator('#indCancelBtn').click()
        closed()
        page.evaluate("() => {mtfTest.state.ind.depthHeatmap=true;mtfTest.openIndicatorSettings('depthHeatmap')}")
        band=page.locator('#indPanelInputs input[aria-label="Anlık görünüm · Bant genişliği"]')
        edit(band,"250","125")
        page.locator('#indTitle').click()
        expect(band).to_have_value("150")
        page.locator('#indPanelInputs [data-ind-step="-1"]').click()
        expect(band).to_have_value("100")
        page.locator('.indicator-confirm').click()
        closed()
        page.evaluate("() => mtfTest.openIndicatorSettings('depthHeatmap')")
        expect(band).to_have_value("100")
        page.locator('#indCancelBtn').click()
        closed()
        page.context.close()
        print("PASS indicator numbers clear/type, min clamp, Enter/cancel, reload, Pine alpha, float & stepper", "mobile" if mobile else "desktop",flush=True)


def run(browser, devices):
    profile_immediate_close_recovery(browser, devices)
    cloud_workspace(browser, devices)
    indicator_numeric_editing(browser, devices)
    alarm_profile_durable_restart(browser, devices)
    binance_liquidation_settings(browser, devices)
    neutral_workspace_themes(browser, devices)
    radar_glass_responsive_controls(browser, devices)
    mobile_radar_card_actions(browser, devices)
    radar_card_visual_states(browser, devices)
    czf_oto_test_manual_start(browser, devices)
    czf_phone_management(browser, devices)
    external_watchlist_import(browser, devices)
    watchlist_delete_popup(browser, devices)
    watchlist_binance_pair_names(browser)
    watchlist_provider_import(browser, devices)
    watchlist_binance_market_families(browser, devices)
    watchlist_all_usdm_roundtrip(browser)
    custom_timeframe_persistence(browser, devices)
    desktop_timeframe_account(browser)
    radar_saved_bot_settings(browser)
    radar_stop_and_clear_safety(browser)
    radar_scan_and_bot_rows_are_separate(browser, devices)
    phone_avwap_test_runner(browser, devices)
    native_mobile_runs_resume(browser, devices)
    czf_mtf_library(browser, devices)
    radar_alarm_cards_save_and_apply(browser, devices)
    news_popup_holds_on_hover(browser, devices)
    floating_drawing_toolbar(browser, devices)
    account_reopen_session(browser, devices, mobile=True)
    account_reopen_session(browser, devices, mobile=False)
    mobile_app_update_preserves_profile(browser, devices)
    mobile_journal_shortcut(browser, devices)
    local_to_cloud(browser)
    desktop_bot_view(browser, devices)
    cloud_exit_pilot(browser, devices)
    avwap_price_watch(browser, devices)
    mobile_radar_open_counts(browser, devices)
    premium_radar_device_metrics(browser, devices)
    shared_journal_daily_profit(browser, devices)
    journal_filtered_clear(browser, devices)
    compact_avwap_controls(browser)
    avwap_live_scan_uses_usdm_backup(browser)
    avwap_live_scan_uses_usdm_backup(browser,strategy_error=True)
    market_connection_recovers(browser, devices)
    binance_usdm_chart_backup(browser)
    handle, password = "istanbul_" + secrets.token_hex(5), " " + secrets.token_urlsafe(18) + " "
    desktop = device(browser, 1366)
    authenticate(desktop, handle, password, register=True)
    desktop.fill("[data-account-form=profile] [name=name]", "Ada Deniz")
    desktop.click("[data-account-form=profile] button")
    desktop.wait_for_selector('#profStudioRoot .prof-hero-name:has-text("Ada Deniz")')
    mobile_login(browser, devices, handle, password)
    phone = device(browser, 390)
    authenticate(phone, handle, password)
    assert phone.inner_text("#profStudioRoot .prof-hero-name") == "Ada Deniz"
    assert phone.locator("#accountDevices .account-device").count() == 2
    phone.set_viewport_size({"width": 320, "height": 640})
    phone.reload()
    open_profile(phone)
    phone.wait_for_selector("#accountDevices")
    check_fit(phone)
    phone.click("[data-revoke]")
    phone.wait_for_selector("[data-revoke]", state="hidden")
    desktop.click("[data-account=session]")
    desktop.wait_for_selector("[data-account-tab=login]")
    assert "Oturum" in desktop.inner_text("#accountStatus")
    phone.click("[data-account=logout]")
    phone.wait_for_selector("[data-account-tab=login]")
    phone.click("[data-account-tab=legacy]")
    phone.wait_for_selector("#profLoginForm")
    phone.click("[data-account-tab=login]")
    phone.wait_for_selector("[data-account-form=login]")
    # A service outage must never fall back to creating a local account.
    phone.route(URL + "v1/account", lambda r: r.abort())
    phone.click("[data-account-tab=register]")
    phone.fill("[data-account-form] [name=handle]", handle)
    phone.fill("[data-account-form] [name=name]", "Deniz")
    phone.fill("[data-account-form] [name=password]", password)
    phone.fill("[data-account-form] [name=confirm]", password)
    phone.click("[data-account-form] button[type=submit]")
    phone.wait_for_selector('#accountStatus:has-text("ulaşılamadı")')
    assert not phone.evaluate("()=>localStorage.getItem('pusulachart_accounts_v1')")
    print("PASS account registration, profile, phone login, session restore, revocation, local profiles and offline handling")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        chromium = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"))
        try:
            run(chromium, playwright.devices)
        finally:
            chromium.close()

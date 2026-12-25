"""Radar opens with AI/bots first; original independent condition scanner lives below all cards."""
import os
from playwright.sync_api import sync_playwright, expect

URL = os.getenv("PUSULA_TEST_URL", "http://127.0.0.1:8789/")
engine = os.getenv("PUSULA_BROWSER_ENGINE", "chromium")
with sync_playwright() as p:
    browser = getattr(p, engine).launch(**({"executable_path":os.getenv("CHROMIUM") or None,"args":["--no-sandbox"]} if engine=="chromium" else {}))
    for width in (1366, 390, 320):
        settings = {"viewport":{"width":width,"height":850},"locale":"tr-TR","service_workers":"block"}
        if width<768:
            settings.update(is_mobile=True,has_touch=True,user_agent=p.devices["iPhone 15"]["user_agent"])
        page = browser.new_page(**settings)
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*",lambda ws:None)
        page.goto(URL)
        page.wait_for_function("!!document.querySelector('#scIndependentScan')&&document.querySelectorAll('#scBotRows .radar-bot').length===12")
        page.locator("#pcMobRadarBtn" if width<768 else '#workspaceRail [data-dock="scan"]').click()
        section=page.locator("#scIndependentScan")
        expect(section).to_be_visible()
        expect(page.locator("#pcRadarAiCard")).to_be_in_viewport()
        assert page.evaluate("document.querySelector('#scAiStatusBar').firstElementChild.id==='pcRadarAiCard'")
        assert page.evaluate("""()=>{const s=document.querySelector('#scIndependentScan'),cards=document.querySelector('#scBotRows'),summary=document.querySelector('#scAiStatusBar');
            return s.parentElement.id==='scanProWrap' &&
            summary.compareDocumentPosition(s)&Node.DOCUMENT_POSITION_FOLLOWING &&
            cards.compareDocumentPosition(s)&Node.DOCUMENT_POSITION_FOLLOWING &&
            s.contains(document.querySelector('#dockScanBar')) && s.contains(document.querySelector('#scScanResults'))}""")
        expect(page.locator("#scScanResults")).not_to_be_visible()
        expect(page.locator("#scanAlarmsGrid .sc-empty-state")).to_have_count(0)
        if width>=768:
            expect(page.locator("#scIndependentScanBody")).not_to_be_visible()
            page.locator("#scIndependentScanToggle").click()
            expect(page.locator("#scIndependentScanBody")).to_be_visible()
            expect(page.locator("#sideScanFilters")).to_have_attribute("aria-expanded","true")
        else:
            expect(page.locator("#scIndependentScanBody")).to_be_visible()
        expect(page.locator("#scRadarAdvanced")).to_be_visible()
        expect(page.locator("#sc-btn-data")).not_to_be_visible()
        page.locator("#scRadarAdvanced").click()
        expect(page.locator("#sc-btn-data")).to_be_visible()
        page.locator("#scRadarAdvanced").click()
        expect(page.locator("#sc-btn-data")).not_to_be_visible()
        page.select_option("#scan-bar-exchange","bnf")
        page.locator("#scanAlarmCreateBtn").click()
        expect(page.locator("#scNmTitle")).to_have_text("Koşul taraması kur")
        page.fill("#scanAlarmNameInput","Bağımsız tarama")
        page.locator("#scanAlarmNameSave").click()
        expect(page.locator("#scScanResults")).to_be_visible()
        expect(page.locator("#scanAlarmsGrid")).to_contain_text("Bağımsız tarama")
        assert page.evaluate("pcRadarAlarmBridge.list().length===1 && !pcRadarAlarmBridge.list()[0].bot")
        assert page.locator("#dockScanBar").evaluate("e=>e.scrollWidth<=e.clientWidth+2"),(engine,width)
        if width>=768:
            page.locator("#sideScanFilters").click()
            expect(page.locator("#scIndependentScanBody")).not_to_be_visible()
            expect(page.locator("#scScanResults")).to_be_visible()
            page.locator("#sideScanFilters").click()
            expect(page.locator("#scIndependentScanBody")).to_be_visible()
        if width<768:
            page.locator("#pcMobRadarBtn").click()
            page.locator("#pcMobRadarBtn").click()
            expect(page.locator("#pcRadarAiCard")).to_be_in_viewport()
        print("PASS",engine,width,"bottom condition scanner, no empty card, create saved independent scan",flush=True)
        page.close()
    browser.close()

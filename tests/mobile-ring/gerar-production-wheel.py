"""Staged candidate, tested at the production URL's exact path/hostname without external requests.
Checks the live default feature flags, all 15 reachable Radar cards and GERAR navigation.
"""
import os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect

LIVE='https://coinozof.github.io/pusulachart/'
LOCAL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:18974/')
assert urlsplit(LOCAL).hostname in ('127.0.0.1','localhost','::1')
ENGINE=os.getenv('PUSULA_BROWSER_ENGINE','chromium')
WIDTHS=[int(w) for w in os.getenv('PUSULA_RING_BROWSER_WIDTHS','320,390,430').split(',')]
with sync_playwright() as p:
    browser=getattr(p,ENGINE).launch(executable_path=os.getenv('CHROMIUM') if ENGINE=='chromium' else None)
    for width in WIDTHS:
        page=browser.new_page(viewport={'width':width,'height':844},has_touch=width<768,is_mobile=width<768,locale='tr-TR',service_workers='block')
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        # Every document/script request for the production origin is fulfilled
        # from our loopback candidate. No production traffic or writes.
        def route(r):
            u=r.request.url
            if r.request.method=='GET' and u.startswith(LIVE):
                res=r.fetch(url=LOCAL+u[len(LIVE):]);return r.fulfill(response=res)
            return r.abort()
        page.route('**/*',route);page.route_web_socket('**/*',lambda ws:None)
        page.goto(LIVE,wait_until='domcontentloaded')
        page.wait_for_function("window.__pcUnifiedSettingsEnabled&&document.querySelectorAll('#scBotRows .pc-premium-card').length===15")
        if width<768:
            page.locator('#pcMobRingLaunch').tap()
            page.locator('#pcMobRingDialog [data-ring-group=radar]').tap()
            dial=page.locator('#pcMobRingDialog')
            sectors=dial.locator('[data-ring-action^=radar-bot-]')
            expect(sectors).to_have_count(15)
            names=sectors.evaluate_all("els=>els.map(e=>e.getAttribute('aria-label'))")
            assert len(set(names))==15 and 'GERAR-CZF Bot' in names,names
            colors=dial.locator('.ring-bot-path').evaluate_all("els=>els.map(e=>e.style.getPropertyValue('--ring-bot-tint'))")
            assert len(colors)==len(set(colors))==15,colors
            btn=dial.get_by_role('button',name='GERAR-CZF Bot',exact=True)
            expect(btn).to_be_visible();btn.tap()
            expect(dial).not_to_be_visible()
        else:
            page.locator('#workspaceRail [data-dock=scan]').click()
            page.locator('#rangeSettings').click()
        expect(page.locator('[data-unified-bot=range]')).to_be_visible()
        expect(page.locator('#rangeBotCard .radar-bot-name')).to_have_text('GERAR-CZF Bot')
        assert not errors,errors
        print(ENGINE,width,'production URL flags / GERAR navigation PASS',flush=True)
        page.close()
    browser.close()

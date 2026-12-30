"""Narrow secondary panels. Run only against a checkout served on loopback.
No external data, saved profiles, broker APIs or account writes.
"""
import os
import sys
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = os.getenv('PUSULA_TEST_URL', 'http://127.0.0.1:8731/').rstrip('/') + '/'
if urlsplit(BASE).hostname not in ('localhost', '127.0.0.1', '::1'):
    raise ValueError('Use the local test server')


def check(browser, device, width):
    page = browser.new_page(**{**device, 'viewport': {'width': width, 'height': 740},
                               'device_scale_factor': 1}, locale='tr-TR',
                            service_workers='block', reduced_motion='reduce')
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(BASE)
               and r.request.method == 'GET' else r.abort())
    page.route_web_socket('**/*', lambda s: None)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script("""localStorage.setItem('pusula_terminal_v5',
        JSON.stringify({symKey:'BTCUSDT.P',tfKey:'30d',theme:'neo-white'}))""")
    page.goto(BASE+'?mobile-ring=1&botCardV3=preview', wait_until='domcontentloaded')
    page.wait_for_selector('#revBotCard', state='attached')
    loc = page.locator

    def panel(selector):
        expect(loc(selector)).to_be_visible(timeout=12000)
        assert loc(selector).evaluate("""e=>{const r=e.getBoundingClientRect();
            return r.left>=-1 && r.right<=innerWidth+1 && r.height>0 &&
            e.scrollWidth<=e.clientWidth+2}"""), (width, selector)

    page.evaluate("document.getElementById('pcMarketAnalysisBtn').click()")
    panel('#pcMarketAnalysisPanel')
    for tab in ('flow', 'macro', 'evidence', 'finance', 'sources', 'overview'):
        button = loc('[data-pulse-tab='+tab+']')
        button.tap()
        expect(button).to_have_attribute('aria-pressed', 'true')
        expect(loc('[data-pulse-pane='+tab+']')).to_be_visible()
    loc('#pcMarketAnalysisClose').tap()
    expect(loc('#pcMarketAnalysisPanel')).to_be_hidden()
    print(width, '6 pulse tabs', flush=True)
    page.evaluate("document.getElementById('pcWorldMonitorBtn').click()")
    for f, t in [('world', 'agents'), ('agents', 'world')]:
        panel('#pcIntel-'+f)
        loc('#pcIntel-'+f+' .id-actions button').first.tap()
        expect(loc('#pcIntel-'+f)).to_be_hidden()
        panel('#pcIntel-'+t)
    loc('#pcIntel-world .id-return').tap()
    expect(loc('#pcIntel-world')).to_be_hidden()
    print(width, 'world ↔ research', flush=True)
    page.evaluate("__pcMobBridge.openDock('pine')")
    panel('#dock.pine-open')
    loc('#pineNew').tap()
    expect(loc('#pineName')).to_be_editable()
    expect(loc('#pinesrc')).to_be_editable()
    for name in ('pineRun', 'pineApply', 'pineAlarmBtn', 'pineCopy'):
        loc('#'+name).tap(trial=True, timeout=7000)
    loc('#dockToggle').tap()
    expect(loc('#dock.pine-open')).to_be_hidden()
    print(width, 'Pine editor and controls', flush=True)
    page.evaluate("__pcMobBridge.openDock('strat')")
    panel('#dock.backtest-open')
    loc('#bt-cap-pill').tap(timeout=9000)
    panel('#stratPropsModal')
    for item in ('signals','inputs','props'):
        tab = loc('[data-sp-tab='+item+']')
        tab.tap()
        expect(loc('[data-sp-tab='+item+'].on')).to_be_visible()
    loc('#spCancelBtn').tap()
    expect(loc('#stratPropsModal')).to_be_hidden()
    print(width, 'backtest toolbar and 3 property tabs', flush=True)
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        chrome = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
        for w in map(int, sys.argv[1:] or [320, 390, 430]):
            check(chrome, pw.devices['iPhone 13'], w)
        chrome.close()

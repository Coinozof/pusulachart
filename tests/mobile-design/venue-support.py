"""Profile → Veri Ayarları: read-only source support independent of indicator preferences."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect

BASE = os.getenv('PUSULA_TEST_URL', 'http://127.0.0.1:8789/').rstrip('/') + '/'
assert urlsplit(BASE).hostname in ('127.0.0.1', 'localhost', '::1')
SEED = """theme => {
  if (!localStorage.getItem('pusula_terminal_v5')) localStorage.setItem('pusula_terminal_v5',
    JSON.stringify({theme, symKey:'BTCUSDT', tfKey:'1s', flowVenues:['binance','bybit']}));
}"""
SOURCES = [
    dict(id='binance', spot=True, futures=True),
    dict(id='bybit', spot=False, futures=False),
    dict(id='kraken', spot=True, futures=False),
    dict(id='dydx', spot=False, futures=True),
]


def check(browser, width, theme):
    phone = width < 768
    p = browser.new_page(viewport={'width': width, 'height': 844},
                         is_mobile=phone, has_touch=phone, locale='tr-TR',
                         reduced_motion='reduce', service_workers='block')
    p.set_default_timeout(10000)
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.route('**/*', lambda r: r.continue_() if r.request.method == 'GET' and
            r.request.url.startswith(BASE) else r.abort())
    p.route_web_socket('**/*', lambda ws: None)
    p.add_init_script(f'({SEED})("{theme}")')
    loc = p.locator

    def hit(selector):
        e = loc(selector)
        e.tap() if phone else e.click()

    def open_settings():
        if phone:
            hit('#pcMobRingLaunch')
            hit('#pcMobRingDialog [data-ring-group=tools]')
            hit('#pcMobRingDialog [data-ring-action=data]')
        else:
            hit('#chartSetBtn')
            hit('#chartSetTabs [data-cstab=profile]')
            hit('#chartSetTabs [data-cstab=venues]')
        expect(loc('#csVenuePane')).to_be_visible()
        expect(loc('#csTabTitle')).to_have_text('Veri Ayarları')

    def fit():
        for selector in ['#csScroller', '#csMarketSupport', '.cs-market-table',
                         '.cs-market-name', '#csIndicatorVenues', '#csVenueList']:
            assert loc(selector).evaluate_all('(a)=>a.every(e=>e.scrollWidth<=e.clientWidth+1)'), (width,selector)

    def snapshot():
        return loc('tr[data-market-venue]').evaluate_all("""rows=>Object.fromEntries(rows.map(r=>
          [r.dataset.marketVenue,['spot','futures'].map(key=>
            !!r.querySelector('[data-market-kind='+key+'] [aria-label="Destekleniyor"] svg'))]))""")

    def supply(venues):
        p.evaluate('v=>window.PCVenues={...window.PCVenues,venues:()=>v}', venues)

    def saved():
        return p.evaluate("JSON.parse(localStorage.getItem('pusula_terminal_v5')).flowVenues")

    p.goto(BASE + '?mobile-ring=1&botCardV3=preview', wait_until='domcontentloaded')
    expect(loc('html')).to_have_attribute('data-theme', theme)
    open_settings()
    registry = p.evaluate("window.PCVenues.venues()")
    expected = {v['id']: [bool(v.get('spot')), bool(v.get('futures'))] for v in registry
                if v.get('spot') or v.get('futures')}
    assert expected and snapshot() == expected, (snapshot(), expected)
    expect(loc('.cs-market-table input')).to_have_count(0)
    if p.evaluate("typeof window.pcVenueIcon === 'function'"):
        expect(loc('.cs-market-name svg')).to_have_count(len(expected))
    fit()
    if os.getenv('PUSULA_CAPTURE_DIR'):
        p.screenshot(path=str(Path(os.getenv('PUSULA_CAPTURE_DIR')) / f'venue-support-{width}.png'))
    hit('#csIndicatorVenues summary')
    fit()
    hit('#csIndicatorVenues summary')
    hit('#chartSetCancel')

    supply(SOURCES)
    open_settings()
    original = {'binance': [True, True], 'kraken': [True, False], 'dydx': [False, True]}
    assert snapshot() == original
    expect(loc('#csVenuePane')).not_to_contain_text('Bybit')
    hit('#csIndicatorVenues summary')
    expect(loc('#csVenueList input[data-venue=binance]')).to_be_disabled()
    expect(loc('#csVenueList input[data-venue=kraken]')).not_to_be_checked()
    fit()
    hit('#csVenueList button[data-venue-action=all]')
    expect(loc('#csVenueList input[data-venue=dydx]')).to_be_checked()
    assert snapshot() == original
    hit('#chartSetCancel')
    assert saved() == ['binance', 'bybit']
    open_settings()
    if not loc('#csIndicatorVenues').evaluate('el=>el.open'):
        hit('#csIndicatorVenues summary')
    hit('#csVenueList button[data-venue-action=spot]')
    expect(loc('#csVenueList input[data-venue=kraken]')).to_be_checked()
    expect(loc('#csVenueList input[data-venue=dydx]')).not_to_be_checked()
    hit('#csVenueList button[data-venue-action=clear]')
    hit('#csVenueList input[data-venue=kraken] + i')
    hit('#chartSetDone')
    assert saved() == ['binance', 'bybit', 'kraken']
    p.reload(wait_until='domcontentloaded')
    supply(SOURCES)
    open_settings()
    assert snapshot() == original
    expect(loc('#csVenueList input[data-venue=kraken]')).to_be_checked()
    hit('#chartSetCancel')
    supply([])
    open_settings()
    expect(loc('#csMarketSupport')).to_contain_text('yüklenemedi')
    expect(loc('#csIndicatorVenues')).to_be_hidden()
    hit('#chartSetDone')
    assert saved() == ['binance', 'bybit', 'kraken']
    assert not errors, errors
    print('PASS', width, theme, len(expected), 'sources, permissions, preferences, save/reload/cancel')
    p.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        engine = getattr(pw, os.getenv('PUSULA_BROWSER_ENGINE', 'chromium'))
        browser = engine.launch(executable_path=os.getenv('CHROMIUM') or None)
        for case in [(320, 'neo-white'), (390, 'neo-black'), (430, 'glass-neutral-clear'), (1366, 'dark-basalt')]:
            check(browser, *case)
        browser.close()

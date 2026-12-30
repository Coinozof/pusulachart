"""Touch the real mobile settings, tools and scale destinations using an isolated chart.

Start a local checkout on 127.0.0.1:8716; run python tests/mobile-design/settings.py [320 390 430].
Each width uses fresh temporary browser storage; time series are synthetic and
all external HTTP and WebSocket traffic is blocked.
"""
import os
import sys
from pathlib import Path
from time import time
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

BASE = os.getenv('PUSULA_TEST_URL', 'http://127.0.0.1:8716/').rstrip('/')+'/'
origin = urlsplit(BASE)
if origin.scheme != 'http' or origin.hostname not in ('127.0.0.1', 'localhost', '::1'):
    raise ValueError('Supply a loopback HTTP URL')
CAPTURE = os.getenv('PUSULA_CAPTURE_DIR')
STEP = 30 * 60000
NOW = int(time()*1000)//STEP*STEP
BARS = [[NOW-i*STEP, str(1000+i%20), '1030', '985', str(1005+i%19), '100',
         NOW-i*STEP+STEP-1, '100000', 42, '50', '50000', '0'] for i in reversed(range(180))]


def check(browser, width):
    p = browser.new_page(viewport={'width':width, 'height':844}, is_mobile=True, has_touch=True,
                         locale='tr-TR', reduced_motion='reduce', service_workers='block')
    p.set_default_timeout(18000)
    p.route('**/*', lambda r:r.continue_() if r.request.method=='GET' and urlsplit(r.request.url).netloc==origin.netloc else r.abort())
    p.route('**/fapi/v1/klines?**',lambda r:r.fulfill(json=BARS,headers={'access-control-allow-origin':'*'}))
    p.route_web_socket('**/*',lambda ws: None)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(BASE+'?mobile-ring=1&botCardV3=preview&symbol=BTCUSDT.P&tf=30d&indicator=n_depth_heatmap',
           wait_until='domcontentloaded', timeout=45000)
    p.wait_for_selector('#revBotCard',state='attached',timeout=25000)
    loc=p.locator

    def capture(label):
        if CAPTURE:
            p.screenshot(path=str(Path(CAPTURE)/f'settings-{width}-{label}.png'), timeout=15000)

    def fits(selector):
        el=loc(selector)
        expect(el).to_be_visible()
        box=el.bounding_box()
        assert box['x']>=-1 and box['x']+box['width']<=width+1,(width,selector,box)
        assert el.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2'),(width,selector,'horizontal overflow')

    def ring(group,key):
        loc('#pcMobRingLaunch').tap()
        loc(f'[data-ring-group="{group}"]').tap()
        loc(f'[data-ring-action="{key}"]').tap()
        if group!='draw':
            expect(loc('#pcMobRingDialog')).not_to_be_visible()

    def tab(key):
        b=loc(f'#chartSetTabs [data-cstab="{key}"]')
        b.tap()
        expect(b).to_have_attribute('aria-current','true')
        fits('#csScroller')

    ring('settings','chart-settings')
    fits('#chartSetModal')
    assert not loc('#chartSetBody select:focus').count(), 'stray touch opened chart-type selector'
    capture('symbol')
    for key in ['symbol','status','scales','canvas','trade','alerts','events','venues','social','profile','themes']:
        tab(key)
        if key=='events':
            for dest in ['calendar','news']:
                loc(f'[data-chart-section="{dest}"]').tap()
                fits('#cs'+dest.title()+'Pane')
                loc('#csGraphBack').tap()
        if key=='symbol':
            loc('[data-cs="upCol"]').tap()
            fits('#settingsColorPalette')
            loc('#settingsColorPalette .color-choice').first.tap()
            expect(loc('#settingsColorPalette')).not_to_be_visible()
    print(width, 'settings tabs, calendar, news, color dialog')
    loc('#openThemeDesignerBtn').tap()
    fits('#themeDesignerCard')
    capture('designer')
    loc('#tdCancelBtn').tap()
    for theme in ['glass-neutral-clear','neo-white']:
        btn=loc(f'[data-theme-pick="{theme}"]')
        btn.tap()
        expect(btn).to_have_attribute('aria-pressed','true')
        fits('#chartSetModal')
        if theme=='glass-neutral-clear':
            assert loc('#chartSetTabs').evaluate("el=>getComputedStyle(el).backgroundColor==='rgba(0, 0, 0, 0)'")
    loc('#chartSetDone').tap()
    expect(loc('#chartSetModal')).not_to_be_visible()
    ring('settings','themes')
    expect(loc('[data-theme-pick="neo-white"]')).to_have_attribute('aria-pressed','true')
    capture('theme')
    loc('#chartSetCancel').tap()
    print(width, 'designer, clear glass, pearl theme, save/reopen/cancel')
    ring('scale','scale-settings')
    fits('#scaleMenu')
    for k in ('lbl','ln'):
        toggle=loc(f'#scaleMenu [data-m="open:{k}"]')
        toggle.tap()
        expect(loc('#scaleMenu .sm-sub')).to_be_visible()
        toggle.tap()
    capture('scale')
    loc('#scaleMenu [data-m=more]').tap()
    expect(loc('[data-cstab=scales]')).to_have_attribute('aria-current','true')
    loc('#chartSetClose').tap()
    ring('settings','split')
    fits('#splitMenu')
    capture('split')
    loc('#splitMenu [data-split][aria-pressed=true]').tap()
    expect(loc('#splitMenu')).not_to_be_visible()
    ring('settings','ctype')
    fits('#ctypePop')
    loc('#ctypePop [data-ct=candle]').tap()
    ring('settings','save')
    fits('#chartPresetDialog')
    loc('#chartPresetClose').tap()
    ring('tools','metrics')
    fits('#referenceMetrics')
    loc('#referenceMetricsClose').tap()
    ring('tools','data')
    expect(loc('[data-cstab=venues]')).to_have_attribute('aria-current','true')
    loc('#chartSetCancel').tap()
    print(width, 'scale labels/lines/more, layout, chart type, presets, metrics, data')
    ring('tools','indicator')
    fits('#libModal .lib-modal')
    loc('#libClose').tap()
    ring('tools','library')
    fits('#libMain')
    assert not loc('#libMain .lib-rename').count(), 'stray touch opened rename'
    capture('library')
    groups=loc('#libCats [data-g]').evaluate_all('a=>a.map(b=>b.dataset.g)')
    for group in groups:
        b=loc(f'#libCats [data-g="{group}"]')
        if not b.is_visible():
            loc('#libCats [data-g=gostergeler]').tap()
        b.tap()
        expect(b).to_have_attribute('aria-current','true')
    loc('#libQ').fill('NAT-CZF')
    fav=loc('#libMain [data-fav=n_czf]')
    old=fav.get_attribute('aria-pressed')
    fav.tap()
    expect(fav).not_to_have_attribute('aria-pressed',old)
    fav.tap()
    expect(fav).to_have_attribute('aria-pressed',old)
    loc('#libMain [data-rename=n_czf]').tap()
    loc('#libMain [data-cancel=n_czf]').tap()
    loc('#libClose').tap()
    print(width, len(groups), 'library categories, search, favorite on/off, rename cancel')
    toggle=loc('#chartIndicatorToggle')
    if toggle.is_visible() and toggle.get_attribute('aria-expanded')=='false':
        toggle.tap()
    layer=loc('[data-chart-indicator=depthHeatmap]')
    layer.locator('.ind-orb-ball').tap()
    layer.locator('[data-indicator-settings]').tap()
    fits('#indModal')
    capture('indicator')
    for tabname in ['style','visibility','inputs']:
        loc(f'[data-itab={tabname}]').tap()
        fits('#indPanel'+tabname.title())
    loc('#indCancelBtn').tap()
    expect(loc('#indModal')).not_to_be_visible()
    ring('draw','drawing-favorites')
    loc('[data-ring-action=draw-tool-text]').tap()
    p.touchscreen.tap(width//2,240)
    fits('#drawSetModal .modal')
    capture('drawing')
    loc('#drawSetCancel').tap()
    expect(loc('#drawSetModal')).not_to_be_visible()
    loc('#pcMobTfBtn').tap()
    loc('[data-ring-all-times]').tap()
    fits('#pcMobSheet')
    capture('times')
    star=loc('#pcMobSheet [data-mtf-star]').first
    original=star.inner_text()
    star.tap()
    expect(star).not_to_have_text(original)
    star.tap()
    expect(star).to_have_text(original)
    loc('#pcMobSheetClose').tap()
    print(width, 'indicator tabs, drawing dialog, timeframe favorites')
    assert not errors,errors
    p.close()


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=getattr(pw,os.getenv('PUSULA_BROWSER_ENGINE','chromium')).launch(
            executable_path=os.getenv('CHROMIUM') or None)
        for w in sys.argv[1:] or os.getenv('PUSULA_SETTINGS_WIDTHS','320,390,430').split(','):
            check(browser,int(w))
        browser.close()

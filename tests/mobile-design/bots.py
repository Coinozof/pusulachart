"""Mobile Radar controls, isolated preferences only. Serve the project locally first."""
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

URL = os.getenv('PUSULA_TEST_URL', 'http://127.0.0.1:8713/').rstrip('/') + '/'
assert urlparse(URL).hostname in {'localhost', '127.0.0.1'}
KEYS = 'avwap alfa rev czf ict star fractal darula apex senior sniper hybrid bakome obvx range'
SELECTED = os.getenv('PUSULA_BOT_KEYS', KEYS).split()
EDITORS = {'alfa': '#chartBotCard-alfa', 'czf': '#chartBotCard-czf', 'ict': '#ictAlarmCard'}
AVWAP = '#scanAlarmNameModal[data-avwap-delivery]'
SOUNDS = {'alfa': '#chartBotCard-alfa [data-original-id=scAlfaCfgSound]',
          'avwap': '#scNmPop', 'rev': '[data-research-alarm=rev] [data-alarm-option=sound]'}


def check_mobile(page):
    errors, saved = [], {}
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith((URL, 'blob:')) else r.abort())
    page.route_web_socket('**/*', lambda ws: None)
    page.set_default_timeout(30000)
    page.goto(URL + '?mobile-ring=1&botCardV3=preview', wait_until='domcontentloaded')
    L = page.locator

    def ready():
        page.wait_for_function("document.querySelectorAll('[data-unified-bot]').length===15", timeout=30000)
        assert L('html[data-mobile-ring]').count()
        assert L('link[href*=mobile-bots]').evaluate('e=>!!e.sheet')

    def radar():
        if not L('#scanProWrap').is_visible():
            L('#pcMobRingLaunch').tap()
            L('#pcMobRingDialog [data-ring-group=radar]').tap()
            L('#pcMobRingDialog .ring-center').tap()
        expect(L('#scanProWrap')).to_be_visible()

    def settings(key):
        radar()
        card = L('[data-unified-bot=' + key + ']')
        row = card.locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," radar-bot ")][1]')
        gear = row.locator('.research-bot-settings').first
        if not card.is_visible():
            gear.tap()
        expect(card).to_be_visible()
        page.wait_for_function("""k=>{
            const a=document.querySelector('[data-unified-bot='+k+']').closest('.radar-bot').getBoundingClientRect();
            const b=document.querySelector('#scanProWrap').getBoundingClientRect();
            return Math.abs(a.y-b.y)<10
        }""", arg=key)
        assert card.evaluate("e=>e.scrollWidth<=e.clientWidth+1"), key
        return card, row, gear

    def alarm(key, card, replay=False):
        trigger = card.get_by_role('button', name='ALARM', exact=True)
        trigger.tap()
        editor = L(AVWAP) if key == 'avwap' else L(EDITORS[key]) if key in EDITORS else card.locator('[data-research-alarm=' + key + ']')
        expect(editor).to_be_visible()
        expect(editor.locator('input:visible').first).to_be_visible()
        if key in SOUNDS:
            field = L(SOUNDS[key])
            if replay:
                assert field.is_checked() == saved[key], key
            else:
                saved[key] = not field.is_checked()
                field.tap()
                assert field.is_checked() == saved[key], key
        if key == 'avwap':
            expect(L('#scNmTabs')).to_be_hidden()
            L('#scanAlarmNameCancel' if replay else '#scanAlarmNameSave').tap()
        elif key in EDITORS:
            if key == 'alfa' and not replay:
                editor.get_by_role('button', name='Kaydet', exact=True).tap()
            if editor.is_visible():
                editor.locator('header button').first.tap()
            radar()
        else:
            trigger.tap()
        expect(editor).to_be_hidden()

    ready()
    for key in SELECTED:
        print('Checking Radar:', key, flush=True)
        card, row, gear = settings(key)
        for action in ('pairs', 'ai', 'radar'):
            button = row.locator('[data-summary-action=' + action + ']')
            button.tap()
            expect(L('#pcPremiumBotPopover')).to_be_visible()
            button.tap()
            expect(L('#pcPremiumBotPopover')).to_be_hidden()
        for name, selector in [('KURALLAR', '.pc-unified-extra li'), ('BİLGİ', '.pc-unified-extra p'),
                               ('GEÇMİŞ İŞL.', '.pc-unified-history-summary')]:
            card.get_by_role('button', name=name, exact=True).tap()
            expect(card.locator(selector).first).to_be_visible()
        alarm(key, card)
        if card.is_visible():
            gear.tap()
            expect(card).to_be_hidden()

    page.reload(wait_until='domcontentloaded')
    ready()
    for key in saved:
        print('Checking saved preference:', key, flush=True)
        card, row, gear = settings(key)
        alarm(key, card, replay=True)
        if card.is_visible():
            gear.tap()
    if 'avwap' in saved:
        print('Checking chart AVWAP bell', flush=True)
        radar()
        eye = L('.radar-bot:has([data-unified-bot=avwap]) [data-summary-action=eye]')
        if eye.get_attribute('aria-pressed') != 'true':
            eye.tap()
        expect(eye).to_have_attribute('aria-pressed', 'true')
        L('#dockToggle').tap()
        expect(L('#scanProWrap')).to_be_hidden()
        L('#chartBotOrb-avwap .ict-ball').tap()
        L('#chartBotOrb-avwap .ict-drawer button[aria-label$=" alarmı"]').tap()
        expect(L(AVWAP)).to_be_visible()
        expect(L('#scNmTabs')).to_be_hidden()
        assert L(SOUNDS['avwap']).is_checked() == saved['avwap']
        L('#scanAlarmNameCancel').tap()
        expect(L(AVWAP)).to_be_hidden()
    assert not errors, errors
    print('Passed', len(SELECTED), 'bot menus and', len(saved), 'alarm preference reloads.')


if __name__ == '__main__':
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None, args=['--no-sandbox'])
        mobile = {**p.devices['iPhone 13'], 'device_scale_factor': 1, 'viewport': {'width': 390, 'height': 844}}
        check_mobile(browser.new_page(**mobile, locale='tr-TR', service_workers='block'))
        browser.close()

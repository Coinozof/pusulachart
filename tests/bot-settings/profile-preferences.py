"""Exercise real Radar SAVE on 14 forms, plus GERAR preset hydration.
 Only synthetic preferences; no account, network, start, receipt or order."""
import json, os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

URL = os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8796/')
assert urlsplit(URL).hostname in ('127.0.0.1','localhost','::1')
keys = ['avwap','czf','alfa','ict','senior','hybrid','sniper','star','bakome','darula','apex','fractal','rev','obvx']
values = dict(symKey='BTCUSDT.P',tfKey='4s',favLists=[dict(id='qa',name='QA',pairs=['BTCUSDT.P']),dict(id='other',name='OTHER',pairs=['BTCUSDT.P'])])
engine=os.environ.get('PUSULA_BROWSER_ENGINE','chromium')
errors=[]
with sync_playwright() as p:
    browser=p.webkit.launch() if engine=='webkit' else p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
    def page(width,chart):
        pg=browser.new_page(viewport={'width':width,'height':900},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
        pg.route('**/*',lambda r:r.continue_() if r.request.method=='GET' and r.request.url.startswith(URL) else r.abort())
        pg.route_web_socket('**/*',lambda ws:None)
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.add_init_script("if(!localStorage.getItem('pusula_terminal_v5'))localStorage.setItem('pusula_terminal_v5',JSON.stringify("+json.dumps(chart)+"));")
        pg.goto(URL+'?botCardV3=preview',wait_until='domcontentloaded')
        pg.wait_for_function("document.querySelectorAll('[data-unified-bot]').length===15")
        pg.set_default_timeout(30000)
        pg.locator('#pcMobRadarBtn' if width<768 else '#workspaceRail [data-dock=scan]').click()
        return pg

    def open_card(pg,k):
        card=pg.locator('[data-unified-bot='+k+']')
        gear=card.locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," radar-bot ")][1]').locator('.research-bot-settings').first
        if not card.is_visible():gear.click()
        expect(card).to_be_visible()
        return card,gear

    pg=page(1366,values)
    for n,k in enumerate(keys):
        card,gear=open_card(pg,k)
        field=lambda key:card.locator('[data-field='+key+']')
        field('scope').select_option('fl:qa')
        if k!='obvx':
            field('frame').select_option('4h')
            field('leverage').select_option('1')
            field('allocation').select_option('fixed')
            field('amount').fill(str(20+n));field('amount').press('Tab')
            field('stopPct').select_option('2')
        else:
            field('cash').fill('310');field('cash').press('Tab')
        card.get_by_role('button',name='KAYDET',exact=True).click()
        data=pg.evaluate("JSON.parse(localStorage.getItem('pusula_terminal_v5')).botSettings?.cards")
        assert data and k in data,(k,card.locator('.pc-unified-status').inner_text(),data and list(data))
        assert data[k]['values']['scope']=='fl:qa'
        if k!='obvx':assert data[k]['values']['amount']==20+n
        print(k,'saved',flush=True)
        gear.click()
    for k in ('ict','range','rev'):
        pg.locator('[data-unified-bot='+k+']').locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," radar-bot ")][1]').locator('[data-summary-action=eye]').click()
    snap=pg.evaluate("JSON.parse(localStorage.getItem('pusula_terminal_v5')).botSettings")
    assert len(snap['cards'])==14
    for k in ('ict','range','rev'):assert snap['layers'][k]==dict(attached=True,visible=True)
    assert 'alarm' not in json.dumps(snap)
    pg.close()
    # A second browser has just the chart profile, no device-local approvals.
    snap['cards']['range']=dict(scope='fl:qa',frame='8h',cash=235,period=6,multiplier=2.1,
        parameters=[dict(symbol='BTCUSDT',frame='8h',period=6,multiplier=2.1)],**{'from':'2025-01-01','to':'2026-01-01'})
    snap['cards']['range']['groups']=[dict(scope='fl:other',frame='4h',cash=175,period=12,multiplier=1.5,
        parameters=[dict(symbol='BTCUSDT',frame='4h',period=12,multiplier=1.5)],**{'from':'2025-01-01','to':'2026-01-01'})]
    for w in map(int,os.getenv('PC_BOT_WIDTHS','1366 320 390 430').split()):
        pg=page(w,{**values,'botSettings':snap})
        for k,d in snap['cards'].items():
            c=pg.locator('[data-unified-bot='+k+']')
            expected=d.get('values',d)
            for name in ('scope','cash','frame') if k=='range' else ('scope','cash','frame','strategy','amount'):
                expect(c.locator('[data-field='+name+']')).to_have_value(str(expected[name]))
            if k!='range':assert c.locator('.pc-start').get_attribute('aria-disabled')=='true'
        for k in ('ict','range','rev'):
            orb=pg.locator('#ictOrb' if k=='ict' else '#chartBotOrb-'+k)
            expect(orb).to_have_attribute('data-visible','true')
            assert not orb.evaluate('e=>e.hidden')
        c,gear=open_card(pg,'range')
        c.locator('[data-field=strategy]').click()
        expect(c.locator('#gerarPeriod')).to_have_value('6')
        expect(c.locator('#gerarMultiplier')).to_have_value('2.1')
        expect(c.locator('#rangeProfiles')).to_contain_text('8h · 6/2.1')
        expect(c.locator('#rangeProfiles')).to_contain_text('test gerekli')
        expect(c.locator('.pc-save')).to_be_disabled()
        expect(pg.locator('#rangeBadge')).to_have_text('Kapalı')
        assert not pg.evaluate("sessionStorage.getItem('pc-paper-runtime-v1:range')")
        c.locator('[data-field=scope]').select_option('fl:other')
        expect(c.locator('#rangeProfiles')).to_contain_text('4h · 12/1.5')
        expect(c.locator('#rangeProfiles')).not_to_contain_text('8h · 6/2.1')
        expect(c.locator('#rangeProfiles')).to_contain_text('test gerekli')
        expect(c.locator('.pc-save')).to_be_disabled()
        # Verify full reload retains the settings without authorizing a bot.
        pg.reload(wait_until='domcontentloaded')
        pg.wait_for_function("document.querySelectorAll('[data-unified-bot]').length===15")
        expect(pg.locator('#gerarMultiplier')).to_have_value('2.1')
        assert not pg.evaluate("sessionStorage.getItem('pc-paper-runtime-v1:range')")
        print(engine,w,'profile-only restore and reload, 15 cards, no start',flush=True)
        pg.close()
    assert not errors,errors
    browser.close()

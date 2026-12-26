"""Responsive, isolated login design and real form event wiring. No production accounts."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, json
URL=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8792/')
root=Path(__file__).resolve().parents[2]
engine=os.environ.get('PUSULA_LOGIN_ENGINE','chromium')
with sync_playwright() as p:
    b=p.webkit.launch(headless=True) if engine=='webkit' else p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,args=['--no-sandbox'])
    for width,height in ((1366,900),(768,1024),(430,932),(390,844),(320,650)):
        page=b.new_page(viewport={'width':width,'height':height},has_touch=width<768,reduced_motion='reduce')
        sent=[]
        def intercept(route):
            if engine=='chromium' and route.request.url.startswith(URL) and route.request.url.endswith('/v1/account') and route.request.method=='POST':
                sent.append(route.request.post_data_json)
                route.fulfill(status=401,content_type='application/json',body=json.dumps({'error':'credentials'}))
            elif route.request.url.startswith(URL): route.continue_()
            else: route.abort()
        page.route('**/*',intercept)
        page.goto(URL+'?hesap=giris',wait_until='domcontentloaded')
        page.wait_for_selector('.pc-liquid-auth')
        assert page.evaluate('''() => {const h=document.querySelector('.pc-liquid-title'),r=h.getBoundingClientRect();return r.width>50&&r.height>15}''')
        if width>=390: assert page.evaluate('''()=>{const b=document.querySelector('.pc-liquid-form button[type=submit]').getBoundingClientRect(),p=document.querySelector('#csScroller').getBoundingClientRect();return b.bottom<=p.bottom+1}''')
        assert page.evaluate('''() => {let s=document.querySelector('#csScroller'),a=document.querySelector('.pc-liquid-auth'),i=document.querySelector('[name=handle]'),b=document.querySelector('[data-account-form] button[type=submit]');return s.scrollWidth<=s.clientWidth+1&&a.scrollWidth<=a.clientWidth+1&&i.getBoundingClientRect().height>=44&&b.getBoundingClientRect().height>=46&&getComputedStyle(i).backgroundImage.includes('gradient')&&getComputedStyle(i).color==='rgb(32, 42, 37)'}''')
        page.locator('[name=handle]').fill('local_fixture')
        pw=page.locator('#accountLoginPassword')
        pw.fill('fixture-password-only')
        page.locator('[data-password-toggle]').click(); assert pw.get_attribute('type')=='text'
        page.locator('[data-password-toggle]').click(); assert pw.get_attribute('type')=='password'
        if width==1366:
            page.locator('[data-account-form=login] button[type=submit]').click()
            page.wait_for_function('document.querySelector("#accountStatus")?.textContent.includes("doğrulanamadı")')
            if engine=='chromium': assert len(sent)==1 and sent[0]['action']=='login' and sent[0]['handle']=='local_fixture' and sent[0]['password']=='fixture-password-only'
        page.locator('[data-account-tab=register]').click()
        page.wait_for_selector('[data-account-form=register] [name=confirm]')
        assert page.evaluate('document.querySelector("#csScroller").scrollWidth <= document.querySelector("#csScroller").clientWidth+1')
        page.locator('[data-account-tab=login]').click()
        page.wait_for_selector('[data-account-form=login]')
        assert page.locator('[name=password]').input_value()==''
        if width in (1366,390) and os.getenv('PUSULA_LOGIN_SCREENSHOTS'):
            if width<768: page.screenshot(path=f'/tmp/murat-login-final-full-{engine}-{width}.png')
            page.locator('.pc-liquid-auth').screenshot(path=f'/tmp/murat-login-final-{engine}-{width}.png')
        page.locator('[data-account-tab=legacy]').click();page.wait_for_selector('#profLoginForm')
        page.locator('[data-account-tab=login]').click();page.wait_for_selector('.pc-liquid-auth')
        page.close()
        print(engine,width,'PASS',flush=True)
    b.close()

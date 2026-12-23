from playwright.sync_api import sync_playwright
import os
URL=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8789/')
ids=['ao','bias','brar','bbi','cr','dma','emv','psy','roc','trix','vr','pvt','kdj']
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for width in (1366,390):
        page=browser.new_page(viewport={'width':width,'height':820},locale='tr-TR')
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket('**/*',lambda ws:None)
        page.goto(URL,wait_until='load')
        page.evaluate("document.querySelector('#openIndModalBtn').click()")
        page.wait_for_selector('#libModal:not(.hidden)')
        page.locator('#libQ').fill('kline_')
        for id in ids:
            row=page.locator('[data-id="kline_'+id+'"]')
            assert row.count()==1,id
        for id in ('bbi','kdj'):
            row=page.locator('[data-id="kline_'+id+'"] .lib-nm')
            row.click()
            assert row.get_attribute('aria-pressed')=='true'
        page.locator('#libClose').click()
        page.reload(wait_until='load')
        page.evaluate("document.querySelector('#openIndModalBtn').click()")
        page.locator('#libQ').fill('kline_')
        for id in ('bbi','kdj'):
            assert page.locator('[data-id="kline_'+id+'"] .lib-nm').get_attribute('aria-pressed')=='true'
        print('PASS new KLineChart indicators in actual indicator library, add and reload',width)
        page.context.close()
    browser.close()

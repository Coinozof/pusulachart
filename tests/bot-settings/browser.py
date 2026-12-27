from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    browser=p.webkit.launch(headless=True)
    page=browser.new_page(viewport={"width":390,"height":844})
    page.goto(Path(__file__).with_name('view-fixture.html').as_uri())
    for width in (320,390,430,900,1366):
        page.set_viewport_size({"width":width,"height":844})
        for row in page.locator('.pc-unified-grid').all():
            boxes=[x.bounding_box() for x in row.locator('.pc-unified-field').all()]
            assert len(boxes)==4 and max(x['y'] for x in boxes)-min(x['y'] for x in boxes)<2, boxes
        assert page.evaluate('document.documentElement.scrollWidth')<=width
    page.set_viewport_size({"width":390,"height":844})
    assert page.locator('[data-field=size]').inner_text()=='200 $'
    assert page.locator('[data-field=tradeRisk]').inner_text()=='%0,4'
    assert page.locator('[data-field=walletRisk]').inner_text()=='%0,8'
    assert page.locator('[data-field=frame] option').all_text_contents()==['Tümü','15 dk','30 dk','1 saat','2 saat','4 saat','6 saat','12 saat','1 gün']
    page.locator('[data-field=leverage]').select_option('3')
    assert page.locator('[data-field=size]').inner_text()=='300 $'
    page.get_by_role('button',name='BOTU BAŞLAT').click()
    assert page.locator('[data-field=frame]').is_disabled()
    page.get_by_role('button',name='BOTU DURDUR').click()
    page.locator('[data-field=test]').click()
    assert 'tarihini seçiniz' in page.locator('.pc-unified-status').inner_text()
    page.locator('[data-field=from]').fill('2026-01-01')
    page.locator('[data-field=to]').fill('2026-02-01')
    page.locator('[data-field=test]').click()
    assert page.locator('[data-field=test]').inner_text()=='Durdur'
    page.locator('[data-field=test]').click()
    assert page.locator('[data-field=test]').inner_text()=='Test'
    page.get_by_role('button',name='KURALLAR').click()
    assert 'Önce teyit' in page.locator('.pc-unified-extra').inner_text()
    page.get_by_role('button',name='GEÇMİŞ İŞL.').click()
    assert 'Önce teyit' not in page.locator('.pc-unified-extra').inner_text()
    assert page.locator('.pc-unified-net-pnl').evaluate_all("els=>els.map(e=>e.dataset.pnlTone)")==['profit','loss','neutral','neutral']
    assert page.locator('[data-pnl-tone=profit]').evaluate('e=>getComputedStyle(e).color')=='rgb(22, 163, 74)'
    assert page.locator('[data-pnl-tone=loss]').evaluate('e=>getComputedStyle(e).color')=='rgb(248, 113, 113)'
    assert page.locator('.pc-unified-history-summary').first.locator('span').all_text_contents()==['Bot','Parite','Zaman','Giriş','Çıkış','Net K/Z']
    first=page.locator('.pc-unified-history-row summary').first
    assert first.locator('span').all_text_contents()==['ALFA BOT','BTCUSDT.P','4s','09.10.25 - 11.53','09.10.25 - 12.10','5 
    assert 'Giriş fiyatı: 100' in page.locator('.pc-unified-history-detail').first.inner_text()
    assert page.evaluate('document.documentElement.scrollWidth')<=390
    page.get_by_role('button',name='Excel İndir').click()
    assert page.evaluate('log.at(-1)[0]')=='history'
    page.get_by_role('button',name='ALARM').click()
    assert page.locator('.pc-unified-extra').is_hidden()
    assert page.evaluate('log.at(-1)')=='alarm'
    print('320–1366px 4 sütun, hesap, seçim, test/durdur, geçmiş, Excel ve alarm sözleşmesi geçti')
    browser.close()
]
    assert page.locator('.pc-history-bot').nth(1).inner_text()=='UZUN BOT A…'
    assert page.locator('.pc-history-bot').nth(1).get_attribute('title')=='UZUN BOT ADI TEST'
    assert first.locator('.pc-unified-net-pnl').evaluate('e=>getComputedStyle(e).textAlign')=='right'
    for width in (320,390,1366):
        page.set_viewport_size({'width':width,'height':844})
        assert first.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    page.set_viewport_size({'width':390,'height':844})
    page.locator('.pc-unified-history-row summary').first.click()
    assert 'Giriş fiyatı: 100' in page.locator('.pc-unified-history-detail').first.inner_text()
    assert page.evaluate('document.documentElement.scrollWidth')<=390
    page.get_by_role('button',name='Excel İndir').click()
    assert page.evaluate('log.at(-1)[0]')=='history'
    page.get_by_role('button',name='ALARM').click()
    assert page.locator('.pc-unified-extra').is_hidden()
    assert page.evaluate('log.at(-1)')=='alarm'
    print('320–1366px 4 sütun, hesap, seçim, test/durdur, geçmiş, Excel ve alarm sözleşmesi geçti')
    browser.close()

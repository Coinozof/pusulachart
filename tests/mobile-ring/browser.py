"""New mobile ring opt-in design: test actual app entry point in Chromium/WebKit."""
import os
from playwright.sync_api import sync_playwright, expect
base=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8789/')
url=base+('&' if '?' in base else '?')+'mobile-ring=1&botCardV3=preview'
with sync_playwright() as p:
    browser=getattr(p,os.environ.get('PUSULA_BROWSER_ENGINE','chromium')).launch(executable_path=os.getenv('CHROMIUM') or None)
    for width in (320,390,430,1366):
        page=browser.new_page(viewport={'width':width,'height':844},has_touch=width<768,is_mobile=width<768,service_workers='block')
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) or r.request.url.startswith('data:') else r.abort())
        page.goto(url,wait_until='domcontentloaded')
        launch=page.locator('#pcMobRingLaunch');dialog=page.locator('#pcMobRingDialog')
        if width>=768:
            expect(launch).not_to_be_visible()
            page.close();continue
        expect(launch).to_be_visible()
        page.wait_for_selector('#revBotCard',state='attached')
        expect(page.locator('#pcMobSymBtn')).to_be_visible()
        page.wait_for_function("document.querySelector('#pcMobRingLaunch')?.parentElement?.id==='pcMobChartBar'")
        assert launch.evaluate("el=>el.parentElement.id")=='pcMobChartBar'
        launchbox=launch.bounding_box();symbolbox=page.locator('#pcMobSymBtn').bounding_box()
        assert launchbox['x']<16 and launchbox['height']==44,(width,launchbox,symbolbox)
        for sel in ('#pcMobTopRight','#pcMobLeftStack','#pcScaleModeBtns','#scaleCorner'):
            expect(page.locator(sel)).not_to_be_visible()
        tf=page.locator('#pcMobTfBtn');expect(tf).to_be_visible();tfbox=tf.bounding_box();pillbox=page.locator('.mob-sym-pill').bounding_box()
        assert launchbox['x']+launchbox['width']<=tfbox['x'] and tfbox['x']+tfbox['width']<=pillbox['x'],(width,launchbox,tfbox,pillbox)
        assert abs(launchbox['y']-tfbox['y'])<1 and abs(tfbox['y']-pillbox['y'])<1 and tfbox['height']==pillbox['height']==44,(width,launchbox,tfbox,pillbox)
        assert launch.locator('.pc-compass-needle').count()==1
        assert page.locator('#pcMobChartBar').bounding_box()['height']<=48
        tf.tap();expect(page.locator('#pcMobFavTfStack')).to_have_class(__import__('re').compile('open'));tf.tap();expect(page.locator('#pcMobFavTfStack')).not_to_have_class(__import__('re').compile('open'))
        expect(page.locator('#pcMobSymBtn')).to_be_visible()
        launch.tap();expect(dialog).to_be_visible();expect(launch).not_to_be_visible();page.wait_for_timeout(400)
        assert 245<=dialog.locator('.ring-wheel').bounding_box()['width']<=247
        mainbox=dialog.bounding_box()
        assert abs(mainbox['width']-mainbox['height'])<1 and abs(mainbox['width']-246)<1 and mainbox['x']<=1
        assert not dialog.evaluate("e=>e.matches(':modal')")
        assert dialog.evaluate("e=>getComputedStyle(e).backgroundColor") in ('rgba(0, 0, 0, 0)','transparent')
        assert dialog.evaluate("e=>getComputedStyle(e).boxShadow")=='none'
        assert tf.bounding_box()['height']==44 and tf.bounding_box()['width']==66
        assert page.locator('.mob-sym-pill').bounding_box()['x']+page.locator('.mob-sym-pill').bounding_box()['width']>=width-5
        assert dialog.locator('[data-ring-group=time]').count()==0
        for group in ('tools','draw','radar','trade','flow','scale','settings'):
            page.locator('[data-ring-group='+group+']').tap()
            expect(dialog).to_have_class(__import__('re').compile('ring-submenu'));page.wait_for_timeout(300)
            assert dialog.locator('[data-ring-action]').count()>0
            if group=='radar':
                colors=dialog.locator('.ring-bot-path').evaluate_all("els=>els.map(e=>e.style.getPropertyValue('--ring-bot-tint'))")
                assert len(colors)==13 and len(set(colors))==13,colors
            assert dialog.locator('[data-ring-action]').first.evaluate('el=>el.parentElement.classList.contains("ring-wheel")')
            subbox=dialog.bounding_box(); assert abs(subbox['width']-mainbox['width'])<1 and abs(subbox['height']-mainbox['height'])<1
            wheelbox=dialog.locator('.ring-wheel').bounding_box();assert abs(wheelbox['width']-subbox['width'])<1 and abs(wheelbox['height']-subbox['height'])<1
            (page.locator('.ring-radar-back') if group=='radar' else page.locator('.ring-center')).tap();expect(dialog).not_to_have_class(__import__('re').compile('ring-submenu'))
            box=dialog.bounding_box();assert box['x']>=0 and box['x']+box['width']<=width+1
        # Confirm a circular drag rotates the categories without activating an action.
        wheel=dialog.locator('.ring-wheel');box=wheel.bounding_box()
        x,y=box['x']+box['width']/2,box['y']+box['height']/2
        before=page.locator('[data-ring-group=tools]').get_attribute('style')
        page.mouse.move(x,y-60);page.mouse.down();page.mouse.move(x+60,y,steps=6);page.mouse.up()
        page.wait_for_timeout(350)
        assert before!=page.locator('[data-ring-group=tools]').get_attribute('style')
        expect(dialog).not_to_have_class(__import__('re').compile('ring-submenu'))
        page.locator('.ring-center').tap();expect(dialog).not_to_be_visible()
        launch.tap();expect(dialog).to_be_visible();page.wait_for_timeout(400)
        page.mouse.click(width-10,260);expect(dialog).not_to_be_visible()
        # Idle action closes without choosing a tool.
        launch.tap();expect(dialog).to_be_visible();page.wait_for_timeout(7000);expect(dialog).to_be_visible();page.wait_for_timeout(1400);expect(dialog).not_to_be_visible()
        expect(launch).to_have_class(__import__('re').compile('ring-idle'))
        launch.tap();page.wait_for_timeout(400);page.locator('[data-ring-group=radar]').tap();expect(dialog.locator('[data-ring-action^=radar-bot-]')).to_have_count(13);page.locator('.ring-center').tap()
        expect(dialog).not_to_be_visible();expect(launch).to_have_class(__import__('re').compile('ring-idle'));expect(page.locator('#dock')).not_to_have_class(__import__('re').compile('collapsed'))
        launch.tap();page.wait_for_timeout(400);page.locator('[data-ring-group=radar]').tap()
        expect(dialog.get_by_role('button',name='Alfa Bot',exact=True)).to_be_visible()
        dialog.get_by_role('button',name='Alfa Bot',exact=True).tap();expect(dialog).not_to_be_visible()
        expect(page.locator('#scAlfaBotPanel')).to_be_visible()
        launch.tap();page.wait_for_timeout(400);page.locator('[data-ring-group=radar]').tap()
        expect(dialog.get_by_role('button',name='RBB-CZF Bot',exact=True)).to_be_visible()
        dialog.get_by_role('button',name='RBB-CZF Bot',exact=True).tap();expect(dialog).not_to_be_visible()
        expect(page.locator('[data-unified-bot=rev]')).to_be_visible()
        launch.tap();page.wait_for_timeout(400);page.locator('[data-ring-group=draw]').tap()
        expect(dialog.locator('[data-ring-action=drawing-favorites]')).to_be_visible()
        assert dialog.locator('.ring-favorite-path').count()==1
        page.locator('[data-ring-action=drawing-favorites]').tap();expect(dialog.locator('[data-ring-action=draw-tool-trendline]')).to_be_visible()
        page.locator('.ring-center').tap()
        page.locator('[data-ring-action=drawing]').tap()
        expect(dialog.locator('[data-ring-action^=draw-group-]')).to_have_count(13)
        page.locator('[data-ring-action=draw-group-lines]').tap()
        expected=page.evaluate("window.__pcMobBridge.getDrawCatalog().groups.find(x=>x.id==='lines').items.length")
        if expected<=13:expect(dialog.locator('[data-ring-action^=draw-tool-]')).to_have_count(expected)
        page.locator('[data-ring-action=draw-tool-trendline]').tap()
        expect(dialog).not_to_be_visible();expect(launch).to_have_class(__import__('re').compile('ring-idle'))
        assert page.evaluate("window.__pcMobBridge.getDrawState().tool")=='trendline'
        expect(page.locator('#pcMobSheet')).not_to_have_class(__import__('re').compile('draw-mode'))
        page.locator('#pcMobActiveToolExit').click()
        launch.tap();page.wait_for_timeout(400);page.locator('[data-ring-group=scale]').tap();page.locator('[data-ring-action=log]').tap()
        expect(page.locator('#pcScaleModeBtns [data-smode=log]')).to_have_class(__import__('re').compile('on'))
        page.locator('#pcMobSymBtn').tap();expect(page.locator('#pcMobHome')).to_have_class(__import__('re').compile('open'))
        page.close()
    browser.close()
print('Mobile ring navigation verified.')

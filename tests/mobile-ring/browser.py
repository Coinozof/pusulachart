"""New mobile ring opt-in design: test actual app entry point in Chromium/WebKit."""
import os, math
from playwright.sync_api import sync_playwright, expect
base=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8789/')
url=base+('&' if '?' in base else '?')+'mobile-ring=1&botCardV3=preview'
def bidirectional_drag(page, dialog):
    """Real touch on Chromium (implicit capture on the child), pointer on WebKit.
    Verify every intermediate frame in both directions, not only the final snap.
    """
    page.wait_for_timeout(260)
    # Compare like with like: v3's lens legitimately bends and restores the path.
    # Wait for the lens (not just the snap) to settle, including slow CI renderers.
    settled="document.querySelector('#pcMobRingDialog[open] .ring-center')?.style.getPropertyValue('--ring-intensity')==='0.000'"
    page.wait_for_function(settled,timeout=2300)
    w=dialog.locator('.ring-wheel')
    box=w.bounding_box();cx=box['x']+box['width']/2;cy=box['y']+box['height']/2
    btn=w.locator('.ring-sector').first;bb=btn.bounding_box();x=bb['x']+bb['width']/2;y=bb['y']+bb['height']/2
    start_angle=math.atan2(y-cy,x-cx);radius=math.hypot(x-cx,y-cy)
    angle=lambda: float(w.locator(".ring-rotor").evaluate("el=>parseFloat(el.style.transform.slice(7))"))
    path_before=w.locator('.ring-sector-path').evaluate_all("els=>els.map(e=>e.getAttribute('d'))")
    start=angle();count=w.locator('.ring-sector').count()
    cdp=page.context.new_cdp_session(page) if os.environ.get('PUSULA_BROWSER_ENGINE','chromium')=='chromium' else None
    def point(deg):
        a=start_angle+math.radians(deg);return (cx+radius*math.cos(a),cy+radius*math.sin(a))
    def event(kind,x,y):
        if cdp:
            cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if kind=='touchEnd' else [{'x':x,'y':y,'id':1}]})
        elif kind=='touchStart':page.mouse.move(x,y);page.mouse.down()
        elif kind=='touchMove':page.mouse.move(x,y)
        else:page.mouse.up()
    event('touchStart',x,y)
    # Cross several slices continuously, then reverse while the same finger is down.
    for offset in (15,30,45,60,75,90,75,60,45,30,15,0,-15,-30,-45,-60):
        x,y=point(offset);event('touchMove',x,y)
        page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        assert abs(angle()-start-offset)<6,(offset,start,angle(),count)
        assert w.locator('.ring-sector').count()==count
    event('touchEnd',x,y)
    if cdp:cdp.detach()
    page.wait_for_timeout(430)
    page.wait_for_function(settled,timeout=2300)
    assert dialog.is_visible() and w.locator('.ring-sector').count()==count
    assert path_before==w.locator('.ring-sector-path').evaluate_all("els=>els.map(e=>e.getAttribute('d'))"),"paths were rebuilt during drag"

with sync_playwright() as p:
    browser=getattr(p,os.environ.get('PUSULA_BROWSER_ENGINE','chromium')).launch(executable_path=os.getenv('CHROMIUM') or None)
    for width in map(int,os.environ.get('PUSULA_RING_BROWSER_WIDTHS','320,390,430,1366').split(',')):
        page=browser.new_page(viewport={'width':width,'height':844},has_touch=width<768,is_mobile=width<768,service_workers='block')
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) or r.request.url.startswith('data:') else r.abort())
        page.route_web_socket('**/*', lambda ws: None)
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
        assert launchbox['x']<16 and launchbox['width']==66 and launchbox['height']==44,(width,launchbox,symbolbox)
        for sel in ('#pcMobTopRight','#pcMobLeftStack','#pcScaleModeBtns','#scaleCorner'):
            expect(page.locator(sel)).not_to_be_visible()
        tf=page.locator('#pcMobTfBtn');expect(tf).to_be_visible();tfbox=tf.bounding_box();pillbox=page.locator('.mob-sym-pill').bounding_box()
        assert launchbox['x']+launchbox['width']<=tfbox['x'] and tfbox['x']+tfbox['width']<=pillbox['x'],(width,launchbox,tfbox,pillbox)
        assert abs(launchbox['y']-tfbox['y'])<1 and abs(tfbox['y']-pillbox['y'])<1 and tfbox['height']==pillbox['height']==44,(width,launchbox,tfbox,pillbox)
        assert launch.locator('.pc-compass-needle').count()==1
        assert page.locator('#pcMobChartBar').bounding_box()['height']<=48
        tf.tap();expect(page.locator('#pcMobFavTfStack')).to_have_class(__import__('re').compile('open'));tf.tap();expect(page.locator('#pcMobFavTfStack')).not_to_have_class(__import__('re').compile('open'))
        fav_keys=lambda:page.evaluate('window.__pcMobBridge.getFavTfs().map(t=>t.k)')
        favs=fav_keys()
        other=page.evaluate('window.__pcMobBridge.getTfs().find(t=>!t.fav&&!t.active)')
        tf.tap()
        stack=page.locator('#pcMobFavTfStack')
        all_times=stack.get_by_role('button',name='Tüm zaman dilimleri',exact=True)
        expect(all_times).to_be_visible();expect(stack.locator('[data-mfavtf]')).to_have_count(len(favs))
        page.wait_for_timeout(260)
        quick=stack.locator('.ring-quick-times')
        assert quick.evaluate('''el=>{const r=el.getBoundingClientRect(),a=el.previousElementSibling.getBoundingClientRect();
          const visible=[...el.children].filter(b=>{const z=b.getBoundingClientRect();return z.top>=r.top-1&&z.bottom<=r.bottom+1;});
          return visible.length===Math.min(4,el.childElementCount)&&visible.every(b=>b.getBoundingClientRect().bottom<=a.top+1)}'''),width
        assert all_times.bounding_box()['y']+all_times.bounding_box()['height']<=tfbox['y']+1
        all_times.tap();sheet=page.locator('#pcMobSheet');expect(sheet).to_have_class(__import__('re').compile('open'))
        expect(sheet.locator('[data-mtf-pick]')).to_have_count(page.evaluate('window.__pcMobBridge.getTfs().length'))
        sheet.locator('[data-mtf-pick="'+other['k']+'"]').tap()
        expect(sheet).not_to_have_class(__import__('re').compile('open'))
        page.wait_for_function('key=>window.__pcMobBridge.getTfs().some(t=>t.k===key&&t.active)',arg=other['k'])
        assert fav_keys()==favs
        tf.tap();expect(all_times).to_have_count(1)
        stack.locator('[data-mfavtf]').first.tap()
        page.wait_for_function('key=>window.__pcMobBridge.getTfs().some(t=>t.k===key&&t.active)',arg=favs[0])
        assert fav_keys()==favs
        tf.tap();expect(stack).to_have_class(__import__("re").compile("open"));tf.tap();expect(stack).not_to_have_class(__import__("re").compile("open"))
        expect(page.locator('#pcMobSymBtn')).to_be_visible()
        launch.tap();expect(dialog).to_be_visible();expect(launch).to_have_attribute("aria-expanded","true");expect(launch).to_be_visible();page.wait_for_timeout(400)
        assert 245<=dialog.locator('.ring-wheel').bounding_box()['width']<=247
        mainbox=dialog.bounding_box()
        assert abs(mainbox['width']-mainbox['height'])<1 and abs(mainbox['width']-246)<1 and mainbox['x']<=1
        assert not dialog.evaluate("e=>e.matches(':modal')")
        assert dialog.evaluate("e=>getComputedStyle(e).backgroundColor") in ('rgba(0, 0, 0, 0)','transparent')
        assert dialog.evaluate("e=>getComputedStyle(e).boxShadow")=='none'
        assert tf.bounding_box()['height']==44 and tf.bounding_box()['width']==66
        assert page.locator('.mob-sym-pill').bounding_box()['x']+page.locator('.mob-sym-pill').bounding_box()['width']>=width-5
        assert dialog.locator('[data-ring-group=time]').count()==0
        bidirectional_drag(page,dialog)
        for group in ('tools','draw','radar','trade','flow','scale','settings'):
            print('Rotation and navigation',width,group,flush=True)
            page.locator('[data-ring-group='+group+']').tap()
            nfan={'tools':6,'draw':7,'trade':2,'flow':7,'scale':3}.get(group)
            if nfan:
                expect(dialog).to_have_class(__import__('re').compile('ring-fanned'))
                expect(dialog.locator('.ring-satellite')).to_have_count(nfan)
                page.wait_for_timeout(610)
                assert dialog.locator('.ring-satellite').evaluate_all('''buttons=>buttons.every(b=>{
                  let r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,
                    parent=b.closest('.ring-wheel').getBoundingClientRect(),cx=parent.left+parent.width/2,cy=parent.top+parent.height/2;
                  return r.left>=0&&r.right<=innerWidth&&r.bottom<=document.getElementById('pcMobChartBar').getBoundingClientRect().top+1
                    &&Math.hypot(x-cx,y-cy)>parent.width/2&&(b.disabled?document.elementFromPoint(x,y)?.matches('.ring-fan-hit'):document.elementFromPoint(x,y)?.closest('button')===b);
                })'''),(width,group)
                assert dialog.locator('.ring-cell.ring-lit').count()==1
                assert dialog.locator('#pcRingEdge').count()==1
                assert dialog.locator('.ring-fan-hit').count()==nfan
                page.locator('.ring-center').tap()
                expect(dialog.locator('.ring-satellite')).to_have_count(0)
                page.wait_for_timeout(500)
                bidirectional_drag(page,dialog)
                continue
            expect(dialog).to_have_class(__import__('re').compile('ring-submenu'));page.wait_for_timeout(300)
            assert dialog.locator('[data-ring-action]').count()>0
            bidirectional_drag(page,dialog)
            if group=='radar':
                colors=dialog.locator('.ring-bot-path').evaluate_all("els=>els.map(e=>e.style.getPropertyValue('--ring-bot-tint'))")
                assert len(colors)==15 and len(set(colors))==15,colors
            assert dialog.locator('[data-ring-action]').first.evaluate('el=>el.parentElement.classList.contains("ring-wheel")')
            subbox=dialog.bounding_box(); assert abs(subbox['width']-mainbox['width'])<1 and abs(subbox['height']-mainbox['height'])<1
            wheelbox=dialog.locator('.ring-wheel').bounding_box();assert abs(wheelbox['width']-subbox['width'])<1 and abs(wheelbox['height']-subbox['height'])<1
            (page.locator('.ring-radar-back') if group=='radar' else page.locator('.ring-center')).tap();expect(dialog).not_to_have_class(__import__('re').compile('ring-submenu'))
            box=dialog.bounding_box();assert -13<=box['x']<=-11 and box['x']+box['width']<=width+1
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
        launch.tap();page.wait_for_timeout(400);page.locator('[data-ring-group=radar]').tap();expect(dialog.locator('[data-ring-action^=radar-bot-]')).to_have_count(15);page.locator('.ring-center').tap()
        expect(dialog).not_to_be_visible();expect(launch).to_have_class(__import__('re').compile('ring-idle'));expect(page.locator('#dock')).not_to_have_class(__import__('re').compile('collapsed'))
        launch.tap();page.wait_for_timeout(400);page.locator('[data-ring-group=radar]').tap()
        expect(dialog.get_by_role('button',name='Alfa Bot',exact=True)).to_be_visible()
        dialog.get_by_role('button',name='Alfa Bot',exact=True).tap();expect(dialog).not_to_be_visible()
        expect(page.locator('#scAlfaBotPanel')).to_be_visible()
        launch.tap();page.wait_for_timeout(400);page.locator('[data-ring-group=radar]').tap()
        expect(dialog.get_by_role('button',name='RBB Bot',exact=True)).to_be_visible()
        dialog.get_by_role('button',name='RBB Bot',exact=True).tap();expect(dialog).not_to_be_visible()
        expect(page.locator('[data-unified-bot=rev]')).to_be_visible()
        launch.tap();page.wait_for_timeout(400);page.locator('[data-ring-group=radar]').tap()
        expect(dialog.get_by_role('button',name='GERAR-CZF Bot',exact=True)).to_be_visible()
        dialog.get_by_role('button',name='GERAR-CZF Bot',exact=True).tap();expect(dialog).not_to_be_visible()
        expect(page.locator('[data-unified-bot=range]')).to_be_visible()
        launch.tap();page.wait_for_timeout(400);page.locator('[data-ring-group=draw]').tap()
        expect(dialog.locator('[data-ring-action=drawing-favorites]')).to_be_visible()
        assert dialog.locator('.ring-favorite-path').count()==1
        page.locator('[data-ring-action=drawing-favorites]').tap();expect(dialog.locator('[data-ring-action=draw-tool-trendline]')).to_be_visible()
        page.locator('.ring-center').tap()
        page.locator('[data-ring-action=drawing]').tap()
        expect(dialog.locator('[data-ring-action^=draw-group-]')).to_have_count(13)
        bidirectional_drag(page,dialog)
        page.locator('[data-ring-action=draw-group-lines]').tap()
        expected=page.evaluate("window.__pcMobBridge.getDrawCatalog().groups.find(x=>x.id==='lines').items.length")
        if expected<=13:expect(dialog.locator('[data-ring-action^=draw-tool-]')).to_have_count(expected)
        bidirectional_drag(page,dialog)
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

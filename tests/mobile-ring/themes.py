"""The island inherits every actual theme and custom palette, not static colors."""
import os
from playwright.sync_api import sync_playwright, expect
base=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8789/')
url=base+('&' if '?' in base else '?')+'mobile-ring=1'
engine=os.environ.get('PUSULA_BROWSER_ENGINE','chromium')
with sync_playwright() as p:
    browser=getattr(p,engine).launch(executable_path=os.getenv('CHROMIUM') or None)
    page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce',service_workers='block')
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) or r.request.url.startswith('data:') else r.abort())
    page.goto(url,wait_until='domcontentloaded')
    html=page.locator('html');launch=page.locator('#pcMobRingLaunch');modal=page.locator('#chartSetModal')
    expect(launch).to_be_visible()
    def open_themes():
        page.evaluate("openChartSetModal('themes')")
        expect(modal).to_be_visible()
    def check_palette():
        state=page.evaluate("""() => {
          const root=getComputedStyle(document.documentElement), ring=document.querySelector('#pcMobRingDialog');
          const css=e=>getComputedStyle(e),rgb=value=>{const el=document.createElement('span');el.style.color=value;document.body.append(el);const x=css(el).color;el.remove();return x};
          const value=k=>root.getPropertyValue(k).trim();
          return {theme:document.documentElement.dataset.theme,
            ink:css(ring.querySelector('.ring-sector')).color, expectedInk:rgb(value('--button-ink')),
            center:css(ring.querySelector('.ring-center')).color,expectedCenter:rgb(value('--pc-ui-fg')),
            sector:css(ring.querySelector('#pcRingSectorGradient stop:nth-child(2)')).stopColor,
            expectedSector:rgb(value('--pc-ui-btn-bg')),
            active:css(ring.querySelector('#pcRingActiveGradient stop:nth-child(2)')).stopColor,
            expectedActive:rgb(value('--active-button')),
            opacity:css(ring.querySelector('#pcRingSectorGradient stop:nth-child(2)')).stopOpacity,
            panel:document.documentElement.dataset.pcNeutral||'',tone:document.documentElement.dataset.tone};
        }""")
        if page.locator('#pcMobRingDialog').evaluate('e=>e.open'):
            info=page.evaluate("()=>{const d=document.querySelector('#pcMobRingDialog'),r=d.getBoundingClientRect(),w=d.querySelector('.ring-wheel').getBoundingClientRect(),cs=getComputedStyle(d),tf=getComputedStyle(document.querySelector('#pcMobTfBtn')),pill=getComputedStyle(document.querySelector('#pcMobChartBar .mob-sym-pill'));return {dw:r.width,dh:r.height,ww:w.width,wh:w.height,bg:cs.backgroundColor,shadow:cs.boxShadow,modal:d.matches(':modal'),tf:tf.borderTopColor,pill:pill.borderTopColor}}")
            assert abs(info['dw']-246)<1 and abs(info['dh']-246)<1 and abs(info['ww']-246)<1 and abs(info['wh']-246)<1 and not info['modal'] and info['bg'] in ('transparent','rgba(0, 0, 0, 0)'),info
            assert info['tf']==info['pill'] and info['shadow']=='none',info
        assert state['ink']==state['expectedInk'],state
        assert state['center']==state['expectedCenter'],state
        assert state['sector']==state['expectedSector'],state
        assert state['active']==state['expectedActive'],state
        if state['panel']=='clear':assert 0<float(state['opacity'])<=.58,state
        if state['panel']=='black':assert float(state['opacity'])==1,state
        return state
    open_themes()
    themes=page.locator('[data-theme-pick]').evaluate_all("els=>[...new Set(els.map(e=>e.dataset.themePick))].filter(x=>x!=='auto')")
    assert len(themes)>=30
    signatures=set()
    # Check real application theme-picker callbacks for every installed preset.
    for tid in themes:
        page.locator('[data-theme-pick="'+tid+'"]').first.evaluate('e=>e.click()')
        expect(html).to_have_attribute('data-theme',tid)
        current=check_palette();signatures.add((current['sector'],current['active'],current['ink'],current['opacity']))
    assert len(signatures)>=15,len(signatures)
    for tid in ['neo-white','neo-black','crystal-glass','glass-neutral-clear','glass-neutral-black','glass-neutral-frost']:
        page.locator('[data-theme-pick="'+tid+'"]').first.evaluate('e=>e.click()')
        expect(html).to_have_attribute('data-theme',tid)
        page.locator('#chartSetDone').click()
        launch.tap();expect(page.locator('#pcMobRingDialog')).to_be_visible()
        check_palette()
        page.locator('.ring-center').tap();expect(page.locator('#pcMobRingDialog')).not_to_be_visible()
        open_themes()
    page.locator('[data-theme-pick="neo-white"]').first.evaluate('e=>e.click()')
    page.locator('[data-studio-color=button]').fill('#4b5c6d')
    page.locator('[data-studio-color=activeBg]').fill('#23674b')
    page.locator('[data-studio-color=highlight]').fill('#a55277')
    state=check_palette();assert state['expectedSector']=='rgb(75, 92, 109)' and state['expectedActive']=='rgb(35, 103, 75)',state
    page.locator('#chartSetDone').click();launch.tap();check_palette()
    page.locator('.ring-center').tap();expect(page.locator('#pcMobRingDialog')).not_to_be_visible()
    print(f'PASS {engine}: {len(themes)} presets, visible light/dark/glass and customized palette',flush=True)
    browser.close()

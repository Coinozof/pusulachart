"""Verify both existing neutral skins and the new landscape finish on desktop and mobile."""
import os
from math import sin
from time import time
from playwright.sync_api import sync_playwright,expect

URL=os.environ.get("PUSULA_TEST_URL","http://127.0.0.1:8818/")
step=4*3600000
epoch=int(time()*1000)//step*step
bars=[]
for i in range(180):
    t=epoch-(180-i)*step
    c=100+5*sin(i/7)+i/25
    bars.append([t,str(c),str(c+1),str(c-1),str(c),'100',t+step-1,'10000',20,'40','4000','0'])

def check(browser,width):
    page=browser.new_page(viewport={"width":width,"height":850},is_mobile=width<768,has_touch=width<768,locale="tr-TR",service_workers="block")
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route("https://fapi.binance.com/fapi/v1/klines?**",lambda r:r.fulfill(json=bars,headers={"access-control-allow-origin":"*"}))
    page.route_web_socket("**/*",lambda ws:None)
    page.add_init_script("""if(!localStorage.getItem('pusula_terminal_v5'))
        localStorage.setItem('pusula_terminal_v5',JSON.stringify({symKey:'BTCUSDT.P',tfKey:'4s'}));""")
    page.goto(URL)
    html=page.locator("html")
    chart=page.locator("#cv")
    expect(chart).to_be_visible()
    old=chart.bounding_box()
    page.evaluate("openChartSetModal('themes')")
    clear=page.get_by_role("button",name="Tam Şeffaf",exact=True)
    black=page.get_by_role("button",name="Tam Siyah",exact=True)
    cam=page.get_by_role("button",name="Liquid Glass",exact=True)
    expect(clear).to_be_visible()
    expect(black).to_be_visible()
    expect(cam).to_be_visible()
    cam.click()
    expect(html).to_have_attribute("data-pc-neutral","frost")
    expect(cam).to_have_attribute("aria-pressed","true")
    assert cam.locator(".pc-neutral-swatch").evaluate("e=>getComputedStyle(e).backgroundImage").startswith("linear-gradient")
    assert page.locator("#csScroller").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    pop=page.locator("#chartSetModal")
    assert pop.evaluate("e=>getComputedStyle(e).backdropFilter")=="blur(17px)"
    page.locator("#chartSetDone").click()
    assert chart.bounding_box()==old
    colors="""() => {
      const cv=document.getElementById('cv'),ctx=cv.getContext('2d');
      const px=(x,y)=>Array.from(ctx.getImageData(Math.floor(cv.width*x),Math.floor(cv.height*y),1,1).data);
      const above=px(.68,.22), below=px(.83,.67);
      return [above,below].every(p=>p[3]===255 && Math.abs(p[0]-p[1])<=2 && Math.abs(p[1]-p[2])<=2 && p[0]>=38 && p[0]<=60);
    }"""
    page.wait_for_function(colors)
    if os.getenv("CAM_CAPTURE_DIR"):
        expect(pop).to_be_hidden()
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(os.environ["CAM_CAPTURE_DIR"],f"cam-{width}.png"))
    page.reload()
    expect(html).to_have_attribute("data-pc-neutral","frost")
    page.wait_for_function(colors)
    page.evaluate("openChartSetModal('themes')")
    clear.click()
    expect(html).to_have_attribute("data-pc-neutral","clear")
    assert html.evaluate("e=>getComputedStyle(e).getPropertyValue('--chart').trim()")=="#f2f2f0"
    assert html.evaluate("e=>getComputedStyle(e).getPropertyValue('--bg').trim()")=="#eff3f1"
    assert html.evaluate("e=>getComputedStyle(e).getPropertyValue('--chart-muted').trim()")=="#545b56"
    page.locator("#chartSetDone").click()
    page.wait_for_function("""() => {
      const c=document.getElementById('cv'),ctx=c.getContext('2d'),p=ctx.getImageData(Math.floor(c.width*.69),Math.floor(c.height*.22),1,1).data;
      return p[0]>225 && p[1]>225 && p[2]>225;
    }""")
    if width<768:
        page.locator('#pcMobDrawOpen').click()
        sheet=page.locator('#pcMobSheet')
        expect(sheet).to_be_visible()
        assert sheet.evaluate("""e=>{const c=getComputedStyle(e),canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');ctx.fillStyle=c.backgroundColor;ctx.fillRect(0,0,1,1);const p=ctx.getImageData(0,0,1,1).data;return p[3]===0&&c.backdropFilter==='none'}""")
        assert sheet.locator('.dm-tile').first.evaluate("""e=>{const c=getComputedStyle(e),p=c.color.match(/[0-9.]+/g).map(Number);return p.slice(0,3).every(x=>x<100)}""")
        page.locator('#pcMobSheetClose').click()
    page.evaluate("openChartSetModal('themes')")
    black.click()
    expect(html).to_have_attribute("data-pc-neutral","black")
    assert html.evaluate("e=>getComputedStyle(e).getPropertyValue('--chart').trim()")=="#000000"
    page.get_by_role('button',name='Liquid Glass',exact=True).click()
    box=page.locator('[data-studio-color="inner"]')
    create=page.get_by_role('button',name='Özel tema olarak kaydet',exact=True)
    expect(create).to_be_enabled()
    expect(box).to_have_value('#292929')
    box.fill('#e4e5e3')
    expect(create).to_be_enabled()
    assert html.evaluate("e=>getComputedStyle(e).getPropertyValue('--chart').trim()")=="#e4e5e3"
    page.locator('#chartSetDone').click()
    assert html.evaluate("e=>getComputedStyle(e).getPropertyValue('--chart').trim()")=="#e4e5e3"
    page.evaluate("openChartSetModal('themes')")
    expect(create).to_be_enabled()
    expect(box).to_have_value('#e4e5e3')
    expect(page.locator('#chartSetBody [data-theme-pick^="custom_"]')).to_have_count(0)
    box.fill('#e9e9e7')
    page.get_by_role('button',name='Tam Şeffaf',exact=True).click()
    expect(box).to_have_value('#f2f2f0')
    page.get_by_role('button',name='Liquid Glass',exact=True).click()
    expect(box).to_have_value('#e4e5e3')
    page.locator('[data-studio-select="inner"]').click()
    palette=page.locator('#settingsColorPalette')
    expect(palette).to_be_visible()
    palette.locator('[data-value="#ffffff"]').click()
    expect(box).to_have_value('#ffffff')
    page.locator('#studioThemeName').fill('Özel Temam 1')
    create.click()
    custom=page.get_by_role('button',name='Özel Temam 1',exact=True)
    expect(custom).to_have_attribute('aria-pressed','false')
    expect(html).to_have_attribute('data-pc-neutral','frost')
    expect(box).to_have_value('#292929')
    custom.click()
    expect(box).to_have_value('#ffffff')
    page.locator('#chartSetDone').click()
    page.reload()
    expect(html).to_have_attribute('data-theme',__import__('re').compile(r'^custom_'))
    page.evaluate("openChartSetModal('themes')")
    expect(custom).to_be_visible()
    expect(box).to_have_value('#ffffff')
    page.get_by_role('button',name='Liquid Glass',exact=True).click()
    expect(box).to_have_value('#292929')
    page.get_by_role('button',name='Tam Şeffaf',exact=True).click()
    expect(box).to_have_value('#f2f2f0')
    page.close()
    print(f"Liquid Glass neutral canvas and theme switching verified {width}px",flush=True)


def check_new_finishes(browser,width):
    page=browser.new_page(viewport={"width":width,"height":850},is_mobile=width<768,has_touch=width<768,locale="tr-TR",service_workers="block")
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route("https://fapi.binance.com/fapi/v1/klines?**",lambda r:r.fulfill(json=bars,headers={"access-control-allow-origin":"*"}))
    page.route_web_socket("**/*",lambda ws:None)
    page.goto(URL)
    html=page.locator("html")
    chart=page.locator("#cv")
    expect(chart).to_be_visible()
    initial=chart.bounding_box()
    def open_themes():
        if width<768:
            page.locator('#pcMobSettingsBtn').click()
            page.locator('[data-mobile-themes]').click()
        else:
            page.locator('#studioProfile').click()
            page.locator('[data-pqm=profileSettings]').click()
            page.locator('[data-cstab=themes]').click()
        expect(page.locator('#chartSetModal')).to_be_visible()
    def css(var): return html.evaluate("(e,v)=>getComputedStyle(e).getPropertyValue(v).trim()",var)
    open_themes()
    for ident,name,finish,chart_color in (('neo-white','Neumorfik Beyaz','neo','#F2F3F5'),('neo-black','Neumorfik Siyah','neo','#14161A'),('crystal-glass','Kristal Cam','crystal','#F4F2EE')):
        card=page.get_by_role('button',name=name,exact=True)
        expect(card).to_have_count(1)
        card.click()
        expect(card).to_have_attribute('aria-pressed','true')
        expect(html).to_have_attribute('data-theme',ident)
        expect(html).to_have_attribute('data-pc-finish',finish)
        assert css('--chart').lower()==chart_color.lower()
        assert page.locator('#csScroller').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        assert page.locator('#chartSetModal').evaluate('e=>getComputedStyle(e).boxShadow')!='none'
        assert page.locator('#chartViewport').evaluate('e=>getComputedStyle(e).backdropFilter')=='none'
        # All existing designer fields including the top control colors remain available.
        for field in ('outer','button','highlight','activeBg','inner','text','up','down'):
            expect(page.locator('[data-studio-color="'+field+'"]')).to_have_count(1)
        page.locator('[data-studio-color=inner]').fill('#e8e9e7')
        assert css('--chart')=='#e8e9e7'
        page.locator('[data-studio-color=button]').fill('#4b5c6d')
        assert css('--btn-bg')=='#4b5c6d'
        page.locator('[data-studio-color=activeBg]').fill('#23674b')
        assert css('--active-button')=='#23674b'
        page.locator('#chartSetDone').click()
        assert chart.bounding_box()==initial
        page.reload()
        expect(html).to_have_attribute('data-theme',ident)
        expect(html).to_have_attribute('data-pc-finish',finish)
        assert css('--btn-bg')=='#4b5c6d' and css('--chart')=='#e8e9e7'
        assert css('--active-button')=='#23674b'
        if os.getenv('CAM_CAPTURE_DIR'):
            page.screenshot(path=os.path.join(os.environ['CAM_CAPTURE_DIR'],f'{ident}-{width}.png'))
        open_themes()
    page.get_by_role('button',name='Tam Siyah',exact=True).click()
    expect(html).to_have_attribute('data-pc-neutral','black')
    assert html.get_attribute('data-pc-finish') is None
    page.locator('#chartSetDone').click()
    page.close()
    print(f'PASS three tactile finishes: existing menu, editable colors, reload, layout and rollback {width}px',flush=True)

def check_all_palette_contrast(browser,width):
    page=browser.new_page(viewport={"width":width,"height":850},is_mobile=width<768,has_touch=width<768,locale="tr-TR",service_workers="block")
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket("**/*",lambda ws:None)
    page.goto(URL)
    result=page.evaluate(r"""async () => {
      const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d',{willReadFrequently:true});const rgb=v=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=v;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data].slice(0,3);};
      const lum=v=>rgb(v).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((t,v,i)=>t+v*[.2126,.7152,.0722][i],0);
      const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
      const failures=[], seen=[];
      const check=(id,label,a,b)=>{if(!a||!b||contrast(a,b)<4.45)failures.push({id,label,a,b,ratio:contrast(a,b)});};
      const css=(el,k)=>getComputedStyle(el).getPropertyValue(k).trim();
      const root=document.documentElement;
      openChartSetModal('themes');
      const ids=[...new Set([...document.querySelectorAll('#chartSetBody [data-theme-pick]')].map(e=>e.dataset.themePick))].filter(id=>id!=='auto'&&!id.startsWith('custom_'));
      for(const id of ids) {
        openChartSetModal('themes');[...document.querySelectorAll('#chartSetBody [data-theme-pick]')].find(e=>e.dataset.themePick===id).click();openChartSetModal('symbol');const t={id};seen.push(id);await new Promise(r=>setTimeout(r,260));
        const dialog=document.querySelector('#chartSetModal'),hdr=dialog.querySelector('.cs-hdr'),ftr=dialog.querySelector('.cs-ftr'),row=dialog.querySelector('.cs-row'),label=dialog.querySelector('.cs-sec'),sel=dialog.querySelector('#chartSetBody select'),active=dialog.querySelector('#chartSetTabs button.on'), save=dialog.querySelector('#chartSetDone');
        const panel=css(root,'--pc-ui-panel'),panel2=css(root,'--pc-ui-panel2');
        check(t.id,'modal labels',css(row,'color'),panel);
        check(t.id,'section label',css(label,'color'),panel);
        check(t.id,'header',css(hdr,'color'),css(hdr,'background-color'));
        check(t.id,'footer',css(ftr,'color'),css(ftr,'background-color'));
        check(t.id,'select',css(sel,'color'),css(sel,'background-color'));
        if(active)check(t.id,'selected tab',css(active,'color'),css(active,'background-color'));
        check(t.id,'save',css(save,'color'),css(save,'background-color'));
        const radar=document.querySelector('#scanProWrap');
        check(t.id,'radar text',css(radar,'--fg'),panel);
        check(t.id,'radar mute',css(radar,'--muted'),panel2);
        for(const k of ['accent','up','down','warn'])check(t.id,k+' text',css(root,'--pc-ui-'+k+'-text'),panel);
        if(css(dialog,'--fg')!==css(root,'--pc-ui-fg'))failures.push({id:t.id,label:'nested palette mismatch'});
        if(css(radar,'--fg')!==css(root,'--pc-ui-fg'))failures.push({id:t.id,label:'radar palette mismatch'});
      }
      return {seen,failures};
    }""")
    assert len(result['seen'])==46,result
    assert {i for i in result['seen'] if i.startswith('palette-')}=={
        'palette-midnight-blue','palette-rosewood','palette-sage-sand','palette-mocha-earth',
        'palette-lavender-mist','palette-onyx-black','palette-slate-gray','palette-crimson-red',
        'palette-amber-gold','palette-deep-teal',
        'palette-teal-mint-luxury','palette-modern-neutral-luxury','palette-nordic-blue-luxury',
        'palette-crimson-rose-luxury','palette-royal-violet-luxury','palette-blush-pink-luxury'},result
    assert len([i for i in result['seen'] if not i.startswith('palette-')])==30,result
    assert not result['failures'],result['failures']
    # Switch back through the pictured light crystal modal, then verify color changes immediately.
    page.evaluate("openChartSetModal('themes');document.querySelector('[data-theme-pick=crystal-glass]').click();openChartSetModal('symbol')")
    assert page.locator('#chartSetModal').evaluate("e=>getComputedStyle(e).colorScheme")=='light'
    page.evaluate("openChartSetModal('themes');document.querySelector('[data-theme-pick=neo-black]').click();openChartSetModal('symbol')")
    assert page.locator('#chartSetModal').evaluate("e=>getComputedStyle(e).colorScheme")=='dark'
    page.evaluate("document.querySelector('#chartSetTabs [data-cstab=themes]').click()")
    page.locator('[data-studio-color=outer]').fill('#f2e9dd')
    page.locator('[data-studio-color=text]').fill('#ffffff')
    page.locator('[data-studio-color=button]').fill('#1e2832')
    custom=page.evaluate("()=>{const r=getComputedStyle(document.documentElement);return {fg:r.getPropertyValue('--fg').trim(),button:r.getPropertyValue('--button-ink').trim(),tone:document.documentElement.dataset.tone}}")
    assert custom['tone']=='light' and custom['fg'].lower()!='#ffffff' and custom['button'].lower() in ('#ffffff','#f3f4f6'),custom
    page.close()
    print(f'PASS all 40 theme menus, header/footer, labels, fields, selected controls and radar contrast {width}px',flush=True)

if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,args=["--no-sandbox"])
        for width in (1366,390):
            check(browser,width)
            check_new_finishes(browser,width)
            check_all_palette_contrast(browser,width)

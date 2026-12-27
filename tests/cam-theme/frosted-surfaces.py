"""Actual clear glass surroundings and integrated independent bot cards; no trade execution."""
import os, base64
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8894/')
ALPHA="""e=>{const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');x.fillStyle=getComputedStyle(e).backgroundColor;x.fillRect(0,0,1,1);return x.getImageData(0,0,1,1).data[3]}"""
STYLE="""e=>{const c=getComputedStyle(e);return [c.backgroundColor,c.backgroundImage,c.color,c.borderColor]}"""
def assert_frost(locator):
    expect(locator).to_be_visible()
    alpha=locator.evaluate(ALPHA); assert alpha==0,(alpha,locator.get_attribute('id'))
    assert locator.evaluate('e=>getComputedStyle(e).backdropFilter')=='none'

def assert_button_same(page,selector):
    loc=page.locator(selector).first;expect(loc).to_be_visible()
    new=loc.evaluate(STYLE)
    page.evaluate("document.querySelector('#pcClearDrawingFrost').sheet.disabled=true")
    old=loc.evaluate(STYLE)
    page.evaluate("document.querySelector('#pcClearDrawingFrost').sheet.disabled=false")
    assert new==old,(selector,new,old)

def visible_backdrop(page,locator,*,frost=True):
    # Synthetic chart-color fixture below the real menu; measure composited screenshots,
    # rather than assuming backdrop-filter CSS means the underlying picture actually shows.
    locator.evaluate("""e=>{const f=document.createElement('div');f.id='glassTestBackdrop';const z=Number(getComputedStyle(e).zIndex)||85;f.style='position:fixed;inset:0;pointer-events:auto;z-index:'+(z-1)+';background:rgb(190,50,50)';f.onclick=()=>window.__glassBehindClicks=(window.__glassBehindClicks||0)+1;window.__glassBehindClicks=0;e.before(f)}""")
    # Floating tool stacks animate upward; measure after their final layout.
    page.wait_for_timeout(400)
    box=locator.bounding_box()
    if locator.get_attribute('id')=='pcMobSheet':
      # Sample the empty gutter between the tool tiles, not the opaque header controls.
      tiles=locator.locator('.dm-tile')
      a=tiles.nth(0).bounding_box();b=tiles.nth(1).bounding_box()
      x=int((a['x']+a['width']+b['x'])/2);y=int(a['y']+a['height']/2)
    elif locator.get_attribute('id')=='pcMobToolsStack':
      buttons=locator.locator('button');a,b=sorted([buttons.nth(0).bounding_box(),buttons.nth(1).bounding_box()],key=lambda box:box['y'])
      x=int(a['x']+a['width']/2);y=int((a['y']+a['height']+b['y'])/2)
      assert locator.evaluate("(e,p)=>document.elementFromPoint(p.x,p.y)===e",{'x':x,'y':y}),'Stack sample was not in the actual empty gap'
    elif locator.get_attribute('id')=='dock':
      # Outer gutter, away from the Radar header and card bodies.
      x=int(box['x']+5);y=int(box['y']+min(90,box['height']/3))
    else:
      x=int(box['x']+box['width']/2);y=int(box['y']+min(8,box['height']/3))
    def sample(rgb):
      page.evaluate("v=>document.querySelector('#glassTestBackdrop').style.background=v",rgb)
      page.wait_for_timeout(300)
      png=base64.b64encode(page.screenshot(clip={'x':x-1,'y':y-1,'width':2,'height':2})).decode()
      return page.evaluate("""async b=>{const i=new Image();i.src='data:image/png;base64,'+b;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const d=g.getImageData(0,0,c.width,c.height).data;return [0,1,2].map(k=>Array.from({length:d.length/4},(_,n)=>d[4*n+k]).reduce((a,b)=>a+b,0)/(d.length/4))}""",png)
    try:
      a=sample('rgb(190,50,50)');b=sample('rgb(50,50,190)')
      # The Radar gutter also receives the existing card-edge shadow. Require at
      # least 30% of the underlying 140-point color change there; a solid surface
      # cannot pass. Drawing gaps retain the stronger 55-point requirement.
      threshold=42 if locator.get_attribute('id')=='dock' else 55
      assert max(abs(x-y) for x,y in zip(a,b))>threshold,(locator.get_attribute('id'),a,b)
      # Click an empty part of the clear panel. It must receive the hit, not the live target underneath.
      pt=locator.evaluate("""(e,p)=>{const hit=(x,y)=>{const z=document.elementFromPoint(x,y);return z&&e.contains(z)&&!z.closest('button,input,select,textarea,a,[role=button],[role=menuitem],label')};if(hit(p.x,p.y))return [p.x,p.y];const r=e.getBoundingClientRect();for(let y=r.top+5;y<r.bottom-5;y+=5)for(let x=r.left+5;x<r.right-5;x+=5)if(hit(x,y))return [x,y];return null}""",{'x':x,'y':y})
      assert pt,locator.get_attribute('id')
      if page.evaluate('navigator.maxTouchPoints>0'):page.touchscreen.tap(*pt)
      else:page.mouse.click(*pt)
      assert page.evaluate('window.__glassBehindClicks')==0,'Click passed through clear glass'
    finally:page.evaluate("document.querySelector('#glassTestBackdrop').remove()")

def check(browser,width):
    page=browser.new_page(viewport={'width':width,'height':850},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket('**/*',lambda ws:None)
    page.goto(URL);page.wait_for_function('!!window.__pcMobBridge && !!document.querySelector("[data-research-bot=ict]")')
    page.evaluate("openChartSetModal('themes')");page.get_by_role('button',name='Tam Şeffaf',exact=True).click();page.locator('#chartSetDone').click()
    expect(page.locator('html')).to_have_attribute('data-pc-neutral','clear')
    page.reload();expect(page.locator('html')).to_have_attribute('data-pc-neutral','clear')
    assert page.locator('#chartViewport').evaluate('e=>getComputedStyle(e).backdropFilter')=='none'
    # Check the visible glass lens rather than a flat fill; original semantics and sizing are unchanged.
    control=page.locator('#pcMobToolsMidBtn' if width<768 else '#workspaceRail [data-dock=scan]')
    glass=control.evaluate('e=>getComputedStyle(e).backgroundImage')
    assert glass.count('radial-gradient')>=3,glass
    assert 'inset' in control.evaluate('e=>getComputedStyle(e).boxShadow')
    assert page.locator('html').evaluate("e=>getComputedStyle(e).getPropertyValue('--pc-pbr-ior').trim()")=="1.50"
    assert page.locator('html').evaluate("e=>getComputedStyle(e).getPropertyValue('--pc-pbr-f0').trim()")==".04"
    assert page.locator('html').evaluate("e=>getComputedStyle(e).getPropertyValue('--pc-pbr-roughness').trim()")==".16"
    if width<768:
      page.locator('#pcMobDrawOpen').click();sheet=page.locator('#pcMobSheet.draw-mode');assert_frost(sheet)
      for sel in ('.ms-head','.ms-body','.dm-grid-wrap','.dm-grid'):
        assert sheet.locator(sel).first.evaluate(ALPHA)==0,sel
      assert_button_same(page,'#pcMobSheet .dm-tile:not(.on)');visible_backdrop(page,sheet)
      page.locator('#pcMobSheetClose').click()
      page.locator('#pcMobToolsMidBtn').click();stack=page.locator('#pcMobToolsStack.open');expect(stack).to_be_visible();assert stack.evaluate(ALPHA)==0
      for code in ('ind','metrics','data'):expect(stack.locator('[data-mtool5="'+code+'"]').first).to_be_visible()
      assert_button_same(page,'#pcMobToolsStack button');visible_backdrop(page,stack);page.locator('#pcMobToolsMidBtn').click()
      page.locator('#pcMobRadarBtn').click()
      radar=page.locator('#dock.scan-open');assert_frost(radar);visible_backdrop(page,radar)
    else:
      page.locator('#drawTools [data-fly=lines]').click();fly=page.locator('#drawFlyout');assert_frost(fly);visible_backdrop(page,fly)
      page.keyboard.press('Escape');page.locator('#workspaceRail [data-dock=scan]').click()
      radar=page.locator('#dock.scan-open');expect(radar).to_be_visible()
    for sel in ('#dock.scan-open .dockbody','#marketScanner','#scanProWrap','#scBotRows'):
      assert page.locator(sel).evaluate(ALPHA)==0,sel
    assert_button_same(page,'#scBotRows .radar-bot[data-radar-bot]')
    for key,button_id,panel_id in [('alfa','scAlfaBotBtn','scAlfaBotPanel'),('ict','scIctBotBtn','scIctBotPanel')]:
      card=page.locator('[data-research-bot="'+key+'"]');btn=card.locator('#'+button_id);panel=card.locator('#'+panel_id)
      expect(card).to_have_count(1);expect(panel).to_have_count(1);expect(panel).not_to_be_visible();expect(btn).to_have_attribute('aria-expanded','false')
      btn.scroll_into_view_if_needed();btn.click();expect(panel).to_be_visible();expect(btn).to_have_attribute('aria-expanded','true')
      for other in ('alfa','ict'):
        if other!=key:expect(page.locator('[data-research-bot="'+other+'"] .research-bot-settings')).to_have_attribute('aria-expanded','false')
      btn.click();expect(panel).not_to_be_visible();expect(btn).to_have_attribute('aria-expanded','false')
    print(f'PASS {width}px clear drawing material / floating tools / Radar backgrounds and 2 independent in-place bot cards',flush=True)
    page.close()
if __name__=='__main__':
    with sync_playwright() as p:
      b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
      for width in (1366,390):check(b,width)
      b.close()

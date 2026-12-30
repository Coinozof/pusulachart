"""Exhaustive mobile rotary drawing catalogue: all original drawing groups and leaves.
Use a clean, offline-feed test page. No trades, orders, or user records.
"""
from __future__ import annotations
import json, os, re
from playwright.sync_api import sync_playwright, expect
base=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8789/')
url=base+('&' if '?' in base else '?')+'mobile-ring=1'
default_favs=['trendline','hline','fibretr','parchannel','rect','longpos','shortpos','ray','arrowline','brush','text','pricerange']
engine=os.environ.get('PUSULA_BROWSER_ENGINE','chromium')
widths=[int(x) for x in os.environ.get('PUSULA_RING_TEST_WIDTHS','320,390,430').split(',')]
all_select=os.environ.get('PUSULA_RING_ALL_SELECT','1')=='1'
def inspect_wheel(page,expected):
    # Actual DOM positions at rendered viewport dimensions; all entries are in the circular wheel.
    result=page.evaluate("""() => {
      const w=document.querySelector('#pcMobRingDialog .ring-wheel'),r=w.getBoundingClientRect();
      const buttons=[...w.querySelectorAll('[data-ring-action]')], paths=w.querySelectorAll('.ring-sector-path');
      return {wheel:{left:r.left,right:r.right,top:r.top,bottom:r.bottom},viewport:{width:innerWidth,height:innerHeight},
        pathCount:paths.length,items:buttons.map(b=>{
          const br=b.getBoundingClientRect(),l=b.querySelector('span'),s=b.querySelector('svg'),row=getComputedStyle(b).flexDirection==='row';
          const center={x:br.left+br.width/2,y:br.top+br.height/2},hit=document.elementFromPoint(center.x,center.y)?.closest('[data-ring-action]');
          return {id:b.dataset.ringAction,inside:br.left>=r.left-2&&br.right<=r.right+2&&br.top>=r.top-2&&br.bottom<=r.bottom+2,
            hit:hit===b,labelFit:l.scrollWidth<=l.clientWidth+2&&(row?l.offsetHeight<=b.offsetHeight+2:l.offsetHeight+(s?.getBoundingClientRect().height||0)<=b.offsetHeight+3)};
        })};
    }""")
    w,v=result['wheel'],result['viewport']
    assert abs((w['right']-w['left'])-246)<1 and abs((w['bottom']-w['top'])-246)<1,result
    assert -13<=w['left']<=-11 and w['right']<=v['width']+1 and w['top']>=-1 and w['bottom']<=v['height']+1,result
    ids=[x['id'] for x in result['items']]
    assert ids==expected,(ids,expected)
    assert result['pathCount']==len(expected),result
    assert all(x['inside'] and x['hit'] and x['labelFit'] for x in result['items']),result
def tap(page,id):
    loc=page.locator(f'[data-ring-action="{id}"]')
    for _ in range(4):
        if loc.count():
            loc.tap();return
        more=page.locator('[data-ring-action=more]')
        assert more.count(),id
        more.tap()
    raise AssertionError('Missing item '+id)
def inspect_pages(page,ids):
    if len(ids)<=13:
        inspect_wheel(page,ids);return
    for start in range(0,len(ids),12):
        inspect_wheel(page,ids[start:start+12]+['more'])
        page.locator('[data-ring-action=more]').tap()

def open_drawing(page):
    page.locator('#pcMobRingLaunch').tap()
    page.locator('[data-ring-group=draw]').tap()
    tap(page,'drawing')
def back(page):
    expect(page.locator('.ring-center')).to_have_accessible_name('Ana kataloğa dön')
    page.locator('.ring-center').tap()
def get_catalog(page):
    return page.evaluate("""() => {const b=window.__pcMobBridge,c=b.getDrawCatalog(),d=b.getDrawState();
        return {favorites:d.favorites,groups:c.groups.map(g=>({id:g.id,label:g.label,items:(g.items||[]).map(x=>({id:x.id,label:x.label})),emojiGroups:g.emojiGroups||[]}))};}""")
with sync_playwright() as p:
    browser=getattr(p,engine).launch(executable_path=os.getenv('CHROMIUM') or None)
    for width in widths:
        page=browser.new_page(viewport={'width':width,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce',service_workers='block')
        page.set_default_timeout(10000)
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) or r.request.url.startswith('data:') else r.abort())
        page.route_web_socket('**/*', lambda ws: None)
        page.goto(url,wait_until='domcontentloaded')
        expect(page.locator('#pcMobRingLaunch')).to_be_visible()
        catalog=get_catalog(page)
        groups=catalog['groups'];assert len(groups)==13
        # Observe actual existing application functions AND call the original routines.
        page.evaluate("""() => {const b=window.__pcMobBridge;window.__ringDrawingCalls=[];
          for(const name of ['setTool','setEmoji','setMagnetMode','toggleVisibility']){const original=b[name];b[name]=function(...args){window.__ringDrawingCalls.push([name,...args]);return original.apply(this,args);};}}""")
        group_ids=['draw-group-'+g['id'] for g in groups]
        # Native touch: drawing projects seven real shortcuts, but every
        # third-level selection is internal, including the small submenus.
        page.locator('#pcMobRingLaunch').tap()
        page.locator('[data-ring-group=draw]').tap()
        fan=page.locator('#pcMobRingDialog .ring-satellite')
        expected=['drawing','drawing-favorites','undo','redo','magnet','visibility','measure']
        assert fan.evaluate_all("a=>a.map(x=>x.dataset.ringAction)") == expected
        for key,children in [('magnet',['magnet-strong','magnet-weak']),
                             ('visibility',['visibility-draw','visibility-ind','visibility-all'])]:
            tap(page,key)
            expect(fan).to_have_count(0)
            inspect_wheel(page,children)
            back(page)
            assert fan.evaluate_all("a=>a.map(x=>x.dataset.ringAction)") == expected
        tap(page,'drawing')
        expect(fan).to_have_count(0)
        inspect_wheel(page,group_ids)
        # Each nested card can be backed out of one level at a time; returning preserves the menu.
        for g in groups:
            gid='draw-group-'+g['id'];tap(page,gid)
            if g['id']=='emoji':
                assert len(g['emojiGroups'])==4
                inspect_wheel(page,['draw-emoji-group-'+str(i) for i in range(4)])
                for i,emg in enumerate(g['emojiGroups']):
                    tap(page,'draw-emoji-group-'+str(i))
                    assert len(emg['emojis'])==16
                    inspect_pages(page,[f'draw-emoji-{i}-{j}' for j in range(len(emg['emojis']))])
                    back(page);inspect_wheel(page,['draw-emoji-group-'+str(k) for k in range(4)])
            else:
                ids=(catalog['favorites'] or default_favs) if g['id']=='fav' else [x['id'] for x in g['items']]
                assert len(ids)<=20,(g['id'],len(ids))
                inspect_pages(page,['draw-tool-'+x for x in ids])
            back(page);inspect_wheel(page,group_ids)
            print('FIT/BACK',engine,width,g['id'],flush=True)
        # Go back through all parents including root.
        back(page);expect(page.locator('[data-ring-action=drawing]')).to_be_visible()
        back(page);expect(page.locator('[data-ring-group=draw]')).to_be_visible()
        page.locator('.ring-center').tap();expect(page.locator('#pcMobRingDialog')).not_to_be_visible()
        chosen=0
        if all_select:
            # Each leaf is actually tapped once, and the real bridge invocation is checked.
            for g in groups:
                if g['id']=='emoji':
                    tests=[([f'draw-emoji-group-{i}'],f'draw-emoji-{i}-{j}','setEmoji',em) for i,emg in enumerate(g['emojiGroups']) for j,em in enumerate(emg['emojis'])]
                else:
                    ids=(catalog['favorites'] or default_favs) if g['id']=='fav' else [x['id'] for x in g['items']]
                    tests=[([],f'draw-tool-{v}','setTool',v) for v in ids]
                for nested,leaf,method,value in tests:
                    open_drawing(page);tap(page,'draw-group-'+g['id'])
                    for n in nested:tap(page,n)
                    before=page.evaluate("window.__ringDrawingCalls.length")
                    tap(page,leaf)
                    expect(page.locator('#pcMobRingDialog')).not_to_be_visible()
                    expect(page.locator('#pcMobRingLaunch')).to_have_class(re.compile('ring-idle'))
                    calls=page.evaluate("window.__ringDrawingCalls")
                    assert len(calls)==before+1 and calls[-1]==[method,value],(width,g['id'],leaf,calls[-3:])
                    expect(page.locator('#pcMobSheet')).not_to_have_class(re.compile('draw-mode'))
                    chosen+=1
                print('SELECT',engine,width,g['id'],len(tests),flush=True)
        print(f'PASS {engine} {width}: 13 groups, every terminal catalogue, {chosen} real tool selections, correct back and fit',flush=True)
        page.close()
    browser.close()

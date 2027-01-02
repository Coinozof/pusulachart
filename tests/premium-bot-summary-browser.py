"""Premium summary: all 15 actual cards, compact grid, icon geometry, factual journal metrics and tooltips."""
import os
from playwright.sync_api import sync_playwright
URL=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8774/')
with sync_playwright() as p:
    engine=os.getenv('PUSULA_BROWSER_ENGINE','chromium')
    browser=p.webkit.launch() if engine=='webkit' else p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
    for width in ([390,320] if engine=='webkit' else [1366,768,430,390,320]):
        page=browser.new_page(viewport={'width':width,'height':900},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort());page.route_web_socket('**/*',lambda ws:None)
        page.goto(URL+"?botCardV3=preview",wait_until="domcontentloaded")
        page.wait_for_function("document.querySelectorAll('#scBotRows .pc-premium-card').length===15",timeout=30000)
        page.locator('#pcMobRadarBtn' if width<768 else '#workspaceRail [data-dock=scan]').click()
        page.wait_for_timeout(150)
        # UI test fixture only. No persisted data and no order or market request.
        page.evaluate("""()=>{const old=window.__pcIctHost;window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},favLists:[{id:'fixture',name:'Örnek liste',pairs:['BTCUSDT.P','ETHUSDT.P','SOLUSDT.P']} ]});const now=Date.now(),rows=[];for(let i=0;i<5;i++)rows.push({id:'l'+i,botTag:'FRACTAL ULTRA PRO BOT',status:'open',side:'LONG',pnl:25});for(let i=0;i<2;i++)rows.push({id:'s'+i,botTag:'FRACTAL ULTRA PRO BOT',status:'open',side:'SHORT',pnl:-25});for(let i=0;i<9;i++)rows.push({id:'c'+i,botTag:'FRACTAL ULTRA PRO BOT',status:'closed',side:'LONG',pnl:i<5?60.13:-12.50,t:now-30000});window.__pcRadarSummaryRows=()=>rows;window.PusulaPremiumBotSummary.refreshAll();}""")
        page.wait_for_timeout(200)
        info=page.evaluate("""()=>[...document.querySelectorAll('#scBotRows .pc-premium-card')].map(c=>{const head=c.querySelector('.radar-bot-head'),line=head.querySelector('.radar-bot-titleline'),grid=head.querySelector('.pc-premium-metrics'),icons=[...line.querySelectorAll('.radar-bot-emblem,.research-bot-settings,.pc-card-summary-tool')].map(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,y:e.getBoundingClientRect().top}));return {name:line.querySelector('.radar-bot-name').textContent,head:head.getBoundingClientRect().width,nameWidth:line.querySelector('.radar-bot-name').getBoundingClientRect().width,grid:grid.getBoundingClientRect().width,scroll:grid.scrollWidth,tiles:grid.children.length,icons,overflow:line.scrollWidth>line.clientWidth+1};})""")
        assert len(info)==15
        assert len(set(entry['name'].strip() for entry in info))==15
        assert any(entry['name'].strip()=='OBV-X Bot' for entry in info),info
        assert any(entry['name'].strip()=='GERAR-CZF Bot' for entry in info),info
        for d in info:
            assert d['tiles']==5 and len(d['icons'])==8 and d['nameWidth']>=65,d
            assert d['scroll']<=d['grid']+1 and not d['overflow'],d
            assert max(v['w'] for v in d['icons'])-min(v['w'] for v in d['icons'])<1,d
            assert max(v['h'] for v in d['icons'])-min(v['h'] for v in d['icons'])<1,d
            assert max(v['y'] for v in d['icons'])-min(v['y'] for v in d['icons'])<2,d
        card=page.locator('#fractalBotCard');card.scroll_into_view_if_needed()
        print(width,info[-1],flush=True)
        assert card.locator('.pc-premium-long .pc-premium-val').inner_text()=='5'
        assert card.locator('.pc-premium-short .pc-premium-val').inner_text()=='2'
        assert '125' in card.locator('.pc-premium-long .pc-premium-pl').inner_text()
        assert '-50' in card.locator('.pc-premium-short .pc-premium-pl').inner_text()
        if width>=768:
          icon=card.locator('[data-summary-action=radar]');icon.hover()
          page.wait_for_function("document.querySelector('#pcPremiumTooltip')&&!document.querySelector('#pcPremiumTooltip').hidden")
          assert 'Bot kapalı' in page.locator('#pcPremiumTooltip').inner_text()
          assert page.locator('#pcPremiumTooltip').bounding_box()['y']<icon.bounding_box()['y']
          page.mouse.move(0,0)
        card.locator('[data-summary-action=pairs]').click()
        assert page.locator('#pcPremiumBotPopover').is_visible()
        page.keyboard.press('Escape')
        page.mouse.move(0,0)
        page.locator('[data-summary-action=pairs]').first.evaluate('e=>e.blur()')
        assert not page.locator('#pcPremiumBotPopover').is_visible()
        if width==1366:
          radar_state=page.evaluate("""()=>{const original=document.querySelector('#fractalBotCard'),c=original.cloneNode(true);c.id='fixturePremium';c.querySelectorAll('.pc-premium-tool,.pc-premium-metrics').forEach(e=>e.remove());original.after(c);const gear=c.querySelector('.research-bot-settings'),eye=c.querySelector('[data-summary-action=eye]'),trash=c.querySelector('[data-summary-action=delete]')||c.querySelector('[data-summary-action=trash]');let active=true;const refresh=PusulaPremiumBotSummary.mount(c,{key:'fixture',current:()=>({}),summaryContext:()=>({active,symbols:['BTCUSDT']}),history:()=>[]},gear,eye,trash);const r=c.querySelector('[data-summary-action=radar]'),ray=r.querySelector('.pc-radar-ray'),a=[r.dataset.phase,getComputedStyle(ray).animationName];active=false;refresh();a.push(r.dataset.phase,getComputedStyle(ray).animationName);c.remove();return a;}""")
          assert radar_state==['active','pcPremiumSweep','idle','none'],radar_state
        if width in (1366,390) and os.getenv('PUSULA_SAVE_PREVIEWS'):card.screenshot(path='/tmp/premium-bots/preview-'+engine+'-'+str(width)+'.png')
        assert not errors,errors
        page.close()
    browser.close()

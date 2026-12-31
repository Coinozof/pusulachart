"""Real mobile compass entry points: mirror AI Modu without a new score/feed,
show cached signed P/L without order actions, keep desktop/navigation intact.
Synthetic in-memory data; no real accounts, requests, or trading.
"""
import os
from playwright.sync_api import sync_playwright,expect

BASE=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
URL=BASE+('&' if '?' in BASE else '?')+'mobile-ring=1&botCardV3=preview'
ENGINE=os.getenv('PUSULA_BROWSER_ENGINE','chromium')
WIDTHS=[int(w) for w in os.getenv('PUSULA_HUB_WIDTHS','320,390,430,1366').split(',')]

with sync_playwright() as p:
    browser=getattr(p,ENGINE).launch(executable_path=os.getenv('CHROMIUM') or None)
    for width in WIDTHS:
        mobile=width<768
        page=browser.new_page(viewport={'width':width,'height':844},has_touch=mobile,is_mobile=mobile,
                              locale='tr-TR',reduced_motion='reduce',service_workers='block')
        def route(r):
            if r.request.url==URL and r.request.is_navigation_request():
                # Quote state is private to the chart closure. Add only a
                # fixture setter to this local HTTP response, not application
                # code or the shared desktop/phone headline renderer.
                res=r.fetch();html=res.text()
                anchor='const BYS = {}, BYID = {}, T = {};'
                assert html.count(anchor)==1
                fixture=anchor+'''window.__seedHubTicker=({value,age})=>{
                  const t=T['BTCUSDT'],live=value!==null;
                  Object.assign(t,{live,ts:live?Date.now()-age:0,price:live?100*(1+value/100):100,
                    open:100,marketOpenValid:live,pc:value,pct:value,chg:value});
                  setUtc3RefOpen('BTCUSDT',100,getUtc3DayStartMs(),true);
                  document.getElementById('scBtcRegimePill').append(document.createTextNode(' '));
                };'''
                return r.fulfill(response=res,body=html.replace(anchor,fixture,1))
            return r.continue_() if r.request.url.startswith(BASE) or r.request.url.startswith('data:') else r.abort()
        page.route('**/*',route)
        page.route_web_socket('**/*',lambda ws:None)
        page.goto(URL,wait_until='domcontentloaded')
        el=page.locator
        launch,dialog,center=el('#pcMobRingLaunch'),el('#pcMobRingDialog'),el('#pcMobRingDialog .ring-center')
        btc=el('#pcRingBtcHub');pnl=el('#pcRingPnlHub')
        rate=btc.locator('[data-hub-btc-value]');note=btc.locator('[data-hub-btc-note]')
        desk=el('#pcRadarAiBtc')
        # Populate the very same in-memory ticker read by AI Modu and trigger its
        # existing shared status observer. Do not fabricate the headline.
        def seed(value,age=0):
            page.evaluate("fixture=>window.__seedHubTicker(fixture)",{'value':value,'age':age})
        seed(.62)
        expect(desk).to_have_text('BTC +0,62%')
        if not mobile:
            expect(launch).not_to_be_visible()
            el('#workspaceRail [data-dock=scan]').click()
            expect(el('#pcRadarAiCard')).to_be_visible();expect(desk).to_have_text('BTC +0,62%')
            assert not dialog.evaluate('e=>e.open')
            print('PASS desktop: original AI Modu BTC headline',width,flush=True);page.close();continue

        expect(launch).to_be_visible()
        page.wait_for_selector('#revBotCard',state='attached',timeout=20000)
        def tap(selector):el(selector).tap()
        def enter_radar():
            if not dialog.evaluate('e=>e.open'):launch.tap()
            tap('[data-ring-group=radar]')
            expect(dialog).to_have_attribute('data-hub','pnl')
            expect(center).to_have_accessible_name('Bot ana panelini aç')
            expect(el('[data-ring-action^=radar-bot-]')).to_have_count(13)
        def check_fit(selector):
            assert page.evaluate("""selector=>{
              const c=document.querySelector('#pcMobRingDialog .ring-center'),r=c.getBoundingClientRect();
              const items=[...document.querySelector(selector).querySelectorAll('strong,span:not(.ring-pnl-row)')];
              return items.filter(n=>!n.hidden).every(n=>{const b=n.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1
                &&b.top>=r.top-1&&b.bottom<=r.bottom+1&&n.scrollWidth<=n.clientWidth+1&&n.scrollHeight<=n.clientHeight+1;});
            }""",selector),(width,selector)
        launch.tap()
        expect(dialog).to_have_attribute('data-hub','btc')
        expect(center).to_have_accessible_name('Halka menüsünü kapat')
        expect(rate).to_have_text('+0,62%');expect(note).to_have_text('Dengeli')
        expect(rate).to_have_attribute('data-tone','up');check_fit('#pcRingBtcHub')
        assert desk.inner_text()=='BTC '+rate.inner_text()
        # Source changes while the compass is already open; stale and missing
        # values must never be silently painted as fresh or a synthetic zero.
        seed(-4.62,121000);expect(rate).to_have_text('-4,62%');expect(note).to_contain_text('Son veri')
        expect(rate).to_have_attribute('data-tone','');check_fit('#pcRingBtcHub')
        seed(None);expect(rate).to_have_text('—');expect(note).to_have_text('Veri bekleniyor')
        seed(0);expect(rate).to_have_text('0,00%');expect(note).to_have_text('Dengeli')
        center.tap();expect(dialog).not_to_be_visible()
        # The UI is tested against the separate data API's contract; its
        # accounting/deduplication and real snapshots have their own tests.
        page.evaluate("""()=>{
          window.__hubFixture={closed:123.45,open:-9.87,activeCount:4};
          window.__hubReads=0;window.PusulaWheelPnl={read(){window.__hubReads++;return {...window.__hubFixture}}};
          window.__spotStatusActions=[];
          const a=window.PusulaAccountWorkspace;
          a.paperOwner=()=>null;a.readSpotState=()=>null;a.spotControl=async x=>{window.__spotStatusActions.push(x);return true};
        }""")
        enter_radar()
        closed=pnl.locator('[data-hub-closed]');opened=pnl.locator('[data-hub-open]')
        expect(closed).to_have_text('+123,45');expect(opened).to_have_text('-9,87')
        expect(closed).to_have_attribute('data-tone','up');expect(opened).to_have_attribute('data-tone','down')
        expect(pnl.locator('[data-hub-pnl-context]')).to_have_text('03:00 · 4 aktif');check_fit('#pcRingPnlHub')
        assert page.evaluate('window.__spotStatusActions.length')==0
        # One authenticated read-only status refresh, de-duplicated while the
        # wheel is open. All services are mocked before the call.
        page.evaluate("""()=>{
          const a=window.PusulaAccountWorkspace;
          a.paperOwner=()=>'fixture';a.readSpotState=()=>({busy:false,checkedAt:Date.now()-60000});
          window.__hubFixture={closed:0,open:null,activeCount:null};
          window.dispatchEvent(new Event('pusula-spot-paper-state'));
        }""")
        expect(closed).to_have_text('0,00');expect(opened).to_have_text('—');expect(closed).to_have_attribute('data-tone','')
        expect(pnl.locator('[data-hub-pnl-context]')).to_have_text('03:00 · — aktif')
        page.wait_for_function("window.__spotStatusActions.length===1",timeout=3500)
        page.evaluate("""()=>{window.__hubFixture={closed:-12.50,open:234.56,activeCount:2}}""")
        expect(closed).to_have_text('-12,50',timeout=3500);expect(opened).to_have_text('+234,56')
        expect(closed).to_have_attribute('data-tone','down');expect(opened).to_have_attribute('data-tone','up');check_fit('#pcRingPnlHub')
        assert page.evaluate('window.__spotStatusActions')==['status']
        # Two independent native actions remain available, including the
        # original center (the data itself doesn't select/start a bot).
        tap('.ring-radar-back');expect(dialog).to_have_attribute('data-hub','btc')
        enter_radar();center.tap();expect(dialog).not_to_be_visible()
        expect(el('#scAiStatusBar')).to_be_visible()
        reads=page.evaluate('window.__hubReads');page.wait_for_timeout(2200)
        assert page.evaluate('window.__hubReads')==reads
        assert page.evaluate('window.__spotStatusActions')==['status']
        print('PASS compass BTC shared headline, stale/missing/zero; signed P/L, bounded reads and center navigation',width,flush=True)
        page.close()
    browser.close()

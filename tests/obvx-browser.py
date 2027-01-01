"""OBV-X: offline acceptance at actual Radar / wheel / journal controls.

Serve the source directory on localhost; pass PUSULA_TEST_URL, optional CHROMIUM,
PUSULA_BROWSER_ENGINE=chromium|webkit, PC_BOT_WIDTHS="1366 390". Only loopback
reads are allowed. Market responses are synthetic, not a profitability test.
"""
from datetime import datetime, timezone
import math
import os
from pathlib import Path
import re
from urllib.parse import parse_qs, urlsplit
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from playwright.sync_api import sync_playwright, expect

URL = os.getenv('PUSULA_TEST_URL', 'http://127.0.0.1:8789/').rstrip('/') + '/'
if urlsplit(URL).scheme != 'http' or urlsplit(URL).hostname not in {'127.0.0.1','localhost','::1'}:
    raise ValueError('OBV-X browser tests require a loopback HTTP server')
ENGINE = os.getenv('PUSULA_BROWSER_ENGINE', 'chromium')
SHOT = os.getenv('PUSULA_OBVX_QA_DIR')
STEP = 7200000
EDGE = int(datetime(2026,6,1,12,tzinfo=timezone.utc).timestamp() * 1000)


def tape(t):
    # Non-constant spreads and volume. The last 2h candle ending at EDGE
    # produces AL under TZLEMA 50/100; the prior month has both directions.
    def price(j):
        return 100 + math.sin((j+47)/8)*5 + math.sin(j/13)
    i = (t-EDGE)//STEP
    o, c, v = price(i), price(i+1), 100+20*math.cos(i/3)
    return [t, o, max(o,c)+.5, min(o,c)-.5, c, v, t+STEP-1, v*c, 100, v/2, c*v/2, 0]


class Market:
    def __init__(self):
        self.now = EDGE-3000
        self.quote = 'entry'
        self.writes = []
        self.requests = []

    def route(self, route):
        req = route.request
        if req.method != 'GET':
            if re.search(r'/(?:order|batchOrders|account)(?:[?/]|$)', req.url):
                self.writes.append(req.url)
            return route.abort()
        if req.url.startswith(URL):
            return route.continue_()
        path = urlsplit(req.url)
        if not path.path.startswith('/fapi/v1/'):
            return route.abort()
        q = {k:v[0] for k,v in parse_qs(path.query).items()}
        def send(data):
            return route.fulfill(json=data, headers={'Access-Control-Allow-Origin':'*'})
        if path.path.endswith('/exchangeInfo'):
            return send({'symbols':[{'symbol':'BTCUSDT', 'quoteAsset':'USDT', 'baseAsset':'BTC',
                                    'status':'TRADING', 'contractType':'PERPETUAL', 'pricePrecision':2}]})
        if path.path.endswith('/ticker/bookTicker'):
            bid = 98 if self.quote == 'entry' else 99
            return send([] if self.quote == 'missing' else [
                {'symbol':'BTCUSDT', 'bidPrice':str(bid), 'askPrice':str(bid+.01), 'time':self.now-100}])
        if q.get('symbol') != 'BTCUSDT':
            return route.abort()
        hi = min(int(q.get('endTime', self.now)), self.now)
        limit = int(q.get('limit', 500)) if 'startTime' in q else min(150,int(q.get('limit',500)))
        if path.path.endswith('/klines') and q.get('interval') == '2h':
            lo = int(q.get('startTime', (hi//STEP-limit+1)*STEP))
            self.requests.append((lo, hi))
            return send([tape(t) for t in range(lo, min(hi+1, lo+limit*STEP), STEP)])
        if path.path.endswith('/fundingRate'):
            interval = STEP*4
            lo = int(q.get('startTime', hi-interval))
            first = ((lo+interval-1)//interval)*interval
            return send([{'symbol':'BTCUSDT','fundingTime':t,'fundingRate':'0.0001','markPrice':'100'}
                         for t in range(first,min(hi+1,first+limit*interval),interval)])
        return route.abort()


def sheet(download):
    assert download.suggested_filename.endswith('.xlsx')
    with ZipFile(download.path()) as f:
        root = ET.fromstring(f.read('xl/worksheets/sheet1.xml'))
        return [[''.join(c.itertext()) for c in r] for r in root.findall('.//{*}row')]


def check(browser, width):
    phone = width < 768
    pg = browser.new_page(viewport={'width':width,'height':844 if phone else 910},
                          is_mobile=phone, has_touch=phone, locale='tr-TR', timezone_id='Europe/Istanbul',
                          reduced_motion='reduce', service_workers='block', accept_downloads=True)
    pg.set_default_timeout(10000)
    market = Market()
    errors, confirms, alerts = [], [], []
    accept_close = False
    def dialog(d):
        if d.type == 'confirm':
            confirms.append(d.message)
            d.accept() if accept_close else d.dismiss()
        else:
            alerts.append(d.message)
            d.dismiss()
    pg.on('dialog', dialog)
    pg.on('pageerror', lambda e:errors.append(str(e)))
    pg.context.route('**/*', market.route)
    pg.context.route_web_socket('**/*', lambda ws:None)
    def at(t):
        market.now = t
        pg.clock.set_fixed_time(datetime.fromtimestamp(t/1000,tz=timezone.utc))
    at(market.now)
    pg.add_init_script("""(() => {
        if(!localStorage.getItem('pusula_terminal_v5')){
            localStorage.setItem('pusula_terminal_v5',JSON.stringify({symKey:'BTCUSDT.P',tfKey:'2s',ind:{czf:false}}));
            localStorage.setItem('pc-don-czf-backtest-v1','retained-archive');
            sessionStorage.setItem('pc-paper-runtime-v1:don-czf',JSON.stringify({version:1,value:{state:{cash:123,positions:{},ledger:[{id:'fixture'}]}}}));
        }
    })()""")
    L = pg.locator
    panel = L('#obvxBotCard')
    card = panel.locator('[data-unified-bot=obvx]')
    gear, orb = L('#obvxSettings'), L('#chartBotOrb-obvx')
    status = card.locator('.pc-unified-status')
    field = lambda k:card.locator('[data-field='+k+']')
    button = lambda name:card.get_by_role('button', name=name, exact=True)
    def hit(x):
        el = L(x) if isinstance(x,str) else x
        (el.tap if phone else el.click)()
    def wheel(group, action):
        hit('#pcMobRingLaunch')
        hit('#pcMobRingDialog [data-ring-group='+group+']')
        hit('#pcMobRingDialog '+action)
    def radar():
        if not L('#scanProWrap').is_visible():
            if phone:
                wheel('radar','[data-ring-action^=radar-bot-][aria-label*="OBV-X"]')
            else:
                hit('#workspaceRail [data-dock=scan]')
        if not card.is_visible():
            hit(gear)
        expect(card).to_be_visible()
        expect(gear).to_have_attribute('aria-expanded','true')
    def shot(name):
        if SHOT:
            pg.screenshot(path=str(Path(SHOT)/f'{ENGINE}-{width}-obvx-{name}.png'))
    def saved():
        return pg.evaluate("PusulaPaperRuntime.create('obvx').load()?.state")
    def archived():
        return pg.evaluate("JSON.parse(PusulaPaperRuntime.create('obvx').dataStorage.getItem('pc-obvx-backtest-v1'))")
    def others():
        return pg.evaluate("""()=>[sessionStorage.getItem('pc-paper-runtime-v1:don-czf'),
            localStorage.getItem('pc-don-czf-backtest-v1'),...['rev-czf','alfa-v2','czf','ict'].map(
            k=>[PusulaPaperRuntime.create(k).load(),PusulaPaperRuntime.create(k).wasActive()])]""")
    def download(trigger):
        with pg.expect_download() as clicked:
            hit(trigger)
        return sheet(clicked.value)
    try:
        pg.goto(URL+'?mobile-ring=1&botCardV3=preview', wait_until='domcontentloaded')
        pg.wait_for_function("window.PusulaBotSettingsView && document.querySelector('#obvxBotCard .pc-premium-metrics')")
        others_before = others()
        assert 'fixture' in others_before[0]
        # Suppress device notifications. Actual strategy, persistence, journal,
        # settings and alarm dedup logic are not replaced by this recorder.
        pg.evaluate("""()=>{window.notices=[];window.__pcRelayResearchBotEvent=e=>notices.push(e);
            const old=window.__pcIctHost;
            // The global request-throttling clock would be frozen by the
            // deterministic paper-session clock. Route this fixture's host
            // transport straight to Playwright's offline market instead.
            let pauseFirst=true;
            const request=async(path,params,signal)=>{
                if(path==='/klines'&&pauseFirst){
                    pauseFirst=false;
                    await new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('cancelled')),{once:true}));
                }
                const res=await fetch('https://fapi.binance.com/fapi/v1'+path+'?'+new URLSearchParams(params),{signal});
                return res.json();
            };
            window.__pcIctHost=()=>({...old(),requestBotPermission:()=>{},request})}""")
        radar()
        expect(panel.locator('.radar-bot-name')).to_contain_text('OBV-X')
        expect(panel.locator('.pc-premium-metric')).to_have_count(5)
        assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        for key,val in {'frame':'2h','strategy':'tzlema','leverage':'1','maxPair':'1','target':'reverse',
                        'amount':'100','allocation':'percent','cash':'100','available':'100'}.items():
            expect(field(key)).to_have_value(val)
        for key in ('frame','strategy','leverage','target','maxPair','aiScore','stopPct','tp1Stop','tp2Stop','tp3Stop'):
            expect(field(key)).to_be_disabled()
        for key in ('allocation','amount','cash','available','scope','maxOpen','maxFrame'):
            expect(field(key)).to_be_enabled()
        expect(button('BOTU BAŞLAT')).to_be_disabled()
        expect(field('excel')).to_be_disabled()
        print(ENGINE,width,'settings ready',flush=True)
        panel.evaluate("el=>{const sc=el.closest('#scanProWrap');sc.scrollTop+=el.getBoundingClientRect().top-sc.getBoundingClientRect().top-5;}")
        shot('settings')
        hit(button('KURALLAR'))
        text=card.locator('.pc-unified-extra').inner_text()
        assert all(x in text for x in ('TZLEMA','50','100','42','18','28','AL','SAT')), text
        hit(button('BİLGİ'))
        expect(card.locator('.pc-unified-extra p').first).to_be_visible()
        hit(gear)
        expect(card).to_be_hidden()
        hit(gear)
        expect(card.locator('.pc-unified-extra')).to_be_hidden()
        hit(button('ALARM'))
        editor=card.locator('[data-research-alarm=obvx]')
        enabled=editor.locator('[data-alarm-option=enabled]')
        expect(enabled).not_to_be_checked()
        expect(editor.locator('[data-alarm-option=tp]')).to_have_count(0)
        hit(enabled)
        expect(enabled).to_be_checked()
        hit(button('ALARM'))
        print(ENGINE,width,'inline alarm ready',flush=True)
        field('scope').select_option('current')
        hit(button('KAYDET'))
        expect(button('BOTU BAŞLAT')).to_be_enabled()
        field('from').fill('2026-05-01')
        field('to').fill('2026-05-31')
        hit(field('test'))
        print(ENGINE,width,'test',status.inner_text(),flush=True)
        expect(field('test')).to_have_text('Durdur')
        hit(field('test'))
        expect(status).to_contain_text('durduruldu')
        assert not archived()
        hit(field('test'))
        expect(status).to_contain_text('Geçmiş test tamamlandı · %100',timeout=25000)
        assert any(lo==EDGE-(31*12+6+744)*STEP for lo,hi in market.requests)
        result=archived()
        records=result['rows']
        assert len(records)>2 and {r['side'] for r in records}=={'LONG','SHORT'}
        assert all(r['sym']=='BTCUSDT' and r['tf']=='2h' and r['backtest'] for r in records)
        assert not saved() and not pg.evaluate('notices')
        book=download(field('excel'))
        assert len(book)==len(records)+1,book[:2]
        assert {r[book[0].index('Yön')] for r in book[1:]}=={'AL','SAT'},book[:2]
        print(ENGINE,width,'OBV-X test XLSX',len(records),'rows',flush=True)
        eye=panel.locator('[data-summary-action=eye]')
        hit(eye)
        expect(eye).to_have_attribute('aria-pressed','true')
        hit('#dockToggle' if phone else '#workspaceRail [data-dock=scan]')
        expect(L('#scanProWrap')).to_be_hidden()
        ball=orb.locator('.ict-ball')
        hit(ball)
        hit('#obvxChartAlarm')
        popup=L('#chartBotCard-obvx')
        expect(popup.locator('[data-alarm-option=enabled]')).to_be_checked()
        hit(popup.locator('header button'))
        hit(ball)
        hit(orb.locator('.ict-drawer button:nth-child(3)'))
        expect(orb).to_have_attribute('data-visible','false')
        hit(ball)
        hit(orb.locator('.ict-drawer button:nth-child(3)'))
        expect(orb).to_have_attribute('data-visible','true')
        shot('chart')
        hit(ball)
        hit(orb.locator('.ict-drawer button').first)
        expect(card).to_be_visible()
        hit(button('BOTU BAŞLAT'))
        expect(button('BOTU DURDUR')).to_be_enabled()
        expect(field('scope')).to_be_disabled()
        assert not saved()['positions']
        hit(button('BOTU DURDUR'))
        expect(button('BOTU BAŞLAT')).to_be_disabled()
        hit(button('KAYDET'))
        hit(button('BOTU BAŞLAT'))
        expect(button('BOTU DURDUR')).to_be_enabled()
        assert not saved()['positions']
        print(ENGINE,width,'forward waiting',flush=True)
        at(EDGE+15000)
        pg.evaluate("window.dispatchEvent(new Event('online'))")
        pg.wait_for_function("PusulaPaperRuntime.create('obvx').load()?.state?.positions['BTCUSDT|2h']",timeout=25000)
        pos=saved()['positions']['BTCUSDT|2h']
        assert pos['signalAt']==EDGE and pos['side']==1 and pos['entry']==98.01,pos
        assert pg.evaluate('notices.map(x=>x.kind)')==['entry']
        close=panel.locator('[data-summary-action=market-close]')
        assert close.evaluate("e=>e.nextElementSibling.dataset.summaryAction==='pairs'")
        hit(close)
        assert 'OBV-X' in confirms[-1] and saved()['positions']
        accept_close=True
        market.quote='missing'
        at(EDGE+30000)
        hit(close)
        expect(close).to_be_enabled()
        assert saved()['positions'] and not saved()['ledger']
        market.quote='exit'
        hit(close)
        expect(close).to_be_enabled()
        final=saved()
        assert not final['positions'] and len(final['ledger'])==1,final
        done=final['ledger'][0]
        assert done['reason']=='MANUAL_MARKET' and done['exitPrice']==99
        assert math.isclose(done['cashAfter'],100+(99-98.01-.001*(99+98.01))*done['initialQty'])
        assert pg.evaluate('notices.map(x=>x.kind)')==['entry','exit']
        assert not pg.evaluate("PusulaPaperRuntime.create('obvx').wasActive()")
        expect(button('BOTU BAŞLAT')).to_be_disabled()
        hit(button('GEÇMİŞ İŞL.'))
        rows=card.locator('.pc-unified-history-row')
        expect(rows).to_have_count(1)
        expect(rows).to_contain_text('OBV-X')
        shot('history')
        report=download(button('Excel İndir'))
        assert len(report)==2 and report[1][report[0].index('Yön')]=='AL',report[:2]
        assert math.isclose(float(report[1][report[0].index('Kapanış Sonrası Bakiye')]),done['cashAfter'],abs_tol=1e-6)
        if phone:
            wheel('trade','[data-ring-action=trade-journal]')
        else:
            hit('#btnJournal')
            hit('[data-j-view=backtest]')
        journal=L('#j-list tbody tr').filter(has_text='OBV-X')
        expect(journal).to_have_count(1)
        expect(journal.locator('td').nth(3)).to_have_text('AL')
        shot('journal')
        assert archived()==result and others()==others_before
        pg.reload(wait_until='domcontentloaded')
        pg.wait_for_function("document.querySelector('#obvxBotCard .pc-premium-metrics')")
        radar()
        expect(field('excel')).to_be_enabled()
        hit(button('ALARM'))
        expect(enabled).to_be_checked()
        assert saved()['ledger']==final['ledger'] and archived()==result
        assert others()==others_before and not market.writes
        assert not errors,errors
        print(ENGINE,width,'PASS: OBV-X wheel/Radar, save/start/stop, historical test, alarm, chart, paper close, XLSX, journal, reload & isolation',flush=True)
    except Exception as e:
        print('OBV-X error',repr(e),flush=True)
        print(ENGINE,width,'page errors:',errors,'alerts:',alerts,'market:',market.requests[-5:],
              'status:',status.all_text_contents() if not pg.is_closed() else 'closed',flush=True)
        shot('error')
        raise
    finally:
        pg.close()


with sync_playwright() as pw:
    browser = (pw.webkit.launch() if ENGINE=='webkit' else
               pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage']))
    try:
        for width in os.getenv('PC_BOT_WIDTHS','1366 390').split():
            check(browser,int(width))
    finally:
        browser.close()

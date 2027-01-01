"""Real mobile Radar wheel with synthetic authenticated status endpoints.

No market requests, real identities or order commands. The account status
reader, 15 real card snapshots, aggregation and compass renderer are intact.
"""
import os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect

BASE=os.environ['PUSULA_TEST_URL']
assert urlsplit(BASE).hostname in ('127.0.0.1','localhost','::1')
URL=BASE+'?mobile-ring=1&botCardV3=preview&alfaCloudV1=preview&avwapCloudV1=preview'
ENGINE=os.getenv('PUSULA_BROWSER_ENGINE','chromium')
WIDTHS=[int(w) for w in os.getenv('PUSULA_HUB_WIDTHS','320,390,430').split(',')]
SNAPSHOT_DIR=os.getenv('PUSULA_WHEEL_SCREENSHOTS')

with sync_playwright() as p:
    browser=getattr(p,ENGINE).launch(executable_path=os.getenv('CHROMIUM') if ENGINE=='chromium' else None)
    for width in WIDTHS:
        page=browser.new_page(viewport={'width':width,'height':844},has_touch=True,is_mobile=True,
            locale='tr-TR',timezone_id='Europe/Istanbul',reduced_motion='reduce',service_workers='block')
        page.set_default_timeout(15000)
        held=[]; calls=[]; errors=[]; market_error=False
        page.on('pageerror',lambda err:errors.append(str(err)))
        def route(r):
            url=r.request.url;path=urlsplit(url).path
            if url.startswith(BASE) and path in ('/v1/spot-paper','/v1/alfa-paper','/v1/avwap-paper'):
                request=r.request.post_data_json
                assert request['action']=='status',request
                calls.append((path,request['handle']))
                held.append((path,request['handle'],r))
                return  # allow the browser's actual request to remain pending
            if url.startswith(BASE) and r.request.method=='GET':return r.continue_()
            return r.abort()
        page.route('**/*',route)
        page.route_web_socket('**/*',lambda ws:None)
        page.goto(URL,wait_until='domcontentloaded')
        page.wait_for_function("window.PusulaWheelPnl && PusulaPremiumBotSummary.readWheelSnapshots().length===15 && window.PusulaAccountWorkspace")
        assert set(page.evaluate("PusulaPremiumBotSummary.readWheelSnapshots().map(s=>s.key)"))==set(
            'rev avwap czf alfa ict senior hybrid sniper star bakome darula apex fractal obvx range'.split())
        page.evaluate("""()=>{const original=Date.now.bind(Date);window.__ageOffset=0;
          Date.now=()=>original()+window.__ageOffset;
          window.__fixtureClock=Date.now;
        }""")
        # A synthetic observed GERAR fill on the previous account must not
        # leak into the new account's chart, and its gear/orb must rebind.
        page.evaluate("""()=>{
          const t=Date.UTC(2026,0,1),ms=14400000;
          window.__gerarIdentityFixture={t,ms};
          window.__gerarPaint=()=>{
            const bars=Array.from({length:6},(_,i)=>({t:t+i*ms,o:100,c:100,h:102,l:98})),canvas=document.createElement('canvas'),text=[];
            canvas.width=500;canvas.height=500;const c=canvas.getContext('2d');c.fillText=(s)=>text.push(s);
            __pcPaintOtherBots(c,{bars,curSym:{s:'ETHUSDT.P',src:'bnf'},curTf:{ms},i0:0,i1:5,pw:500,mainH:500,bw:16,xOf:i=>45+i*55,y:v=>350-v,tradeSlots:new Map()});
            return text;
          };
          window.__gerarSeed=()=>{
            const at=t+ms,session=t-ms,id='BINANCE_USDM|identity-fixture|ETHUSDT|'+session+'|'+at+'|1';
            __pcResearchBotResult('range',{ledger:[],openPositions:[{id,symbol:'ETHUSDT',sym:'ETHUSDT.P',botTag:'GERAR-CZF',testExchange:'bnf',market:'BINANCE_USDM',frame:'4h',tf:'4h',sessionStart:session,signalAt:at,entryAt:at+1,status:'open',side:1,entry:100,qty:1.23,initialQty:1.23,initialMargin:123,cashAtEntry:123}]},false);
            document.querySelector('#rangeBotCard [data-chart-bot=range]').click();
          };
          __gerarSeed();
        }""")
        assert page.evaluate('__gerarPaint()')==['AL','123$']
        page.locator('#pcMobRingLaunch').tap()
        page.locator('#pcMobRingDialog [data-ring-group=radar]').tap()
        hub=page.locator('#pcRingPnlHub');closed=hub.locator('[data-hub-closed]');opened=hub.locator('[data-hub-open]')
        context=hub.locator('[data-hub-pnl-context]');note=hub.locator('[data-hub-pnl-note]')
        expect(hub).to_be_visible()
        def auth(handle):
            page.evaluate("""handle=>PusulaAccountWorkspace.setIdentity(
              {id:handle,handle}, {token:'synthetic-test-token-'+handle},()=>{})""",handle)
        def state():
            return page.evaluate("""()=>Object.fromEntries([
              ['rev',PusulaAccountWorkspace.readSpotState()],
              ['alfa',PusulaAccountWorkspace.alfaCloudRead()],
              ['avwap',PusulaAccountWorkspace.avwapCloudRead()]
            ].map(([k,v])=>[k,v&&{confirmedAt:v.confirmedAt,checkedAt:v.checkedAt,loaded:v.loaded,busy:v.busy,session:v.session}]))""")
        def wait_status(handle):
            # The wheel refreshes all three, not only the RBB status; this
            # wait is shorter than the normal 8-second account checker.
            for _ in range(25):
                if len({path for path,who,_ in held if who==handle})==3:break
                page.wait_for_timeout(200)
            assert len({path for path,who,_ in held if who==handle})==3,(width,handle,calls,state())
        def response(path,who,market_error=False,no_open=False):
            t=page.evaluate('Date.now()');cut=(t//86400000)*86400000
            sess=None
            if path!='/v1/avwap-paper':
                key='rev' if path=='/v1/spot-paper' else 'alfa'
                pnl=2 if key=='rev' else 3
                common={'symbol':'BTCUSDT','sym':'BTCUSDT','entryAt':cut-86400000,'side':'LONG','entry':100,'mark':100,
                          'quote':'USDT','market':'KRAKEN_SPOT_PAPER','testExchange':'kraken','source':'ai_sim','cloudPaper':True}
                rows=[dict(common,id=who+'-'+key+'-closed',status='closed',exit=101,exitAt=cut,pnl=pnl)]
                if not no_open or key!='alfa':
                    rows.append(dict(common,id=who+'-'+key+'-open',status='open',pnl=-1 if key=='rev' else 2))
                sess={'market':'KRAKEN_SPOT_PAPER','mode':'PAPER_ONLY','state':'running','symbol':'BTCUSDT','frame':'30m',
                      'config':{'symbols':['BTCUSDT']},'lastCheckedAt':t-1000,'lastQuote':{'receivedAt':t-1000,'price':100},'unrealized':0,
                      'history':rows,'error':'synthetic Kraken quote timeout' if market_error and key=='alfa' else None}
            return {'mode':'PAPER_ONLY','session':sess,'archives':[{'history':[{'id':'archive','status':'closed','pnl':999}]}]}
        def release(handle,except_path=None,market_error=False,no_open=False,failed=None):
            for path,who,r in list(held):
                if who!=handle or path==except_path:continue
                held.remove((path,who,r))
                if path==failed:r.fulfill(status=503,json={'error':'synthetic unavailable'})
                else:r.fulfill(json=response(path,who,market_error,no_open))
        def ready(open_value='+1,00'):
            expect(closed).to_have_text('+5,00');expect(opened).to_have_text(open_value)
            expect(context).to_have_text('03:00 · 2 aktif')
        def fit():
            assert hub.evaluate("""h=>{
              const c=h.closest('.ring-center').getBoundingClientRect();
              return [...h.querySelectorAll('span,strong')].filter(n=>!n.hidden&&!n.classList.contains('ring-pnl-row')).every(n=>{
                const b=n.getBoundingClientRect();return b.left>=c.left-1&&b.right<=c.right+1&&b.top>=c.top-1&&b.bottom<=c.bottom+1
                   &&n.scrollWidth<=n.clientWidth+1&&n.scrollHeight<=n.clientHeight+1;
              });
            }"""),(width,hub.inner_text())
        def age(millis):
            # New interaction prevents the intentionally unchanged 8-second
            # auto-dismiss from closing the compass between test scenarios.
            if page.locator('#pcMobRingDialog').evaluate('e=>e.open'):
                page.locator('.ring-radar-back').tap()
            else:page.locator('#pcMobRingLaunch').tap()
            page.evaluate('n=>window.__ageOffset+=n',millis)
            page.locator('#pcMobRingDialog [data-ring-group=radar]').tap()
        def photo(name):
            if SNAPSHOT_DIR and width==390:page.screenshot(path=f'{SNAPSHOT_DIR}/{ENGINE}-{name}.png')
        def check_gerar_rebound(handle):
            # New identity must receive a real usable card rather than the
            # old account's hidden card. Open through the actual mobile dial.
            page.wait_for_function("""owner=>{
              const s=PusulaPremiumBotSummary.readWheelSnapshots().find(x=>x.key==='range'),card=document.getElementById('rangeBotCard');
              return s?.mountedOwner===owner&&!!card&&!card.hidden&&document.querySelectorAll('#rangeBotCard').length===1&&document.querySelectorAll('#chartBotOrb-range').length===1;
            }""",arg=handle)
            age(0)
            page.locator('#pcMobRingDialog').get_by_role('button',name='GERAR-CZF Bot',exact=True).tap()
            expect(page.locator('[data-unified-bot=range]')).to_be_visible()
            eye=page.locator('#rangeBotCard [data-summary-action=eye]');expect(eye).to_be_enabled()
            if eye.get_attribute('aria-pressed')!='true':eye.tap()
            expect(eye).to_have_attribute('aria-pressed','true')
            expect(page.locator('#chartBotOrb-range')).to_have_attribute('data-visible','true')
            # Previous account's chart data was present before switch, but no
            # previous account entry may appear now even after enabling eye.
            assert page.evaluate('__gerarPaint()')==[]
            eye.tap();expect(eye).to_have_attribute('aria-pressed','false')
            page.locator('#dockToggle').tap()
            expect(page.locator('#scanProWrap')).to_be_hidden()
            age(0)
            expect(hub).to_be_visible()
        # Login after the first paint. Confirmations are pending and must
        # not be interpreted as a zero-valued (or fresh) account.
        auth('wheel-fixture-one');wait_status('wheel-fixture-one')
        expect(closed).to_have_text('—');expect(opened).to_have_text('—')
        expect(context).to_have_text('03:00 · Bekleniyor')
        assert all(s['confirmedAt']==0 and s['checkedAt']>0 for s in state().values())
        fit();photo('loading')
        release('wheel-fixture-one');ready()
        expect(note).to_be_hidden();fit();photo('healthy')
        assert all(s['confirmedAt']>=s['checkedAt']>0 and s['loaded'] for s in state().values())
        assert len([c for c in calls if c[1]=='wheel-fixture-one'])==3,calls
        check_gerar_rebound('wheel-fixture-one')
        # One local adapter in a waiting phase must not veto healthy cloud
        # ledgers. Override only this one input on the real 15-card view.
        def partial(source):
            expect(context).to_have_text('03:00 · 2+ aktif')
            expect(closed).to_have_text('+5,00');expect(opened).to_have_text('+1,00')
            expect(note).to_have_text(source)
            assert hub.inner_text().count('Kısmi')==2
            assert page.evaluate('PusulaWheelPnl.read()')=={'closed':None,'open':None,'activeCount':None}
            fit()
        page.evaluate('''()=>{const S=PusulaPremiumBotSummary;window.__prev=S.readWheelSnapshots;
          S.readWheelSnapshots=()=>window.__prev().map(s=>s.key==='ict'?{...s,mountedOwner:s.owner,active:true,
            phase:'waiting',rows:[]}:s);
          window.dispatchEvent(new Event('pusula-spot-paper-state'));
        }''')
        partial('ICT bekliyor');photo('waiting')
        page.evaluate('''()=>{PusulaPremiumBotSummary.readWheelSnapshots=window.__prev;
             window.dispatchEvent(new Event('pusula-spot-paper-state'));}''')
        ready();expect(note).to_be_hidden()
        # Background/restore: callbacks have advanced 65s, prices and client
        # status are not fresh until the authenticated replies return.
        page.evaluate('''()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});
          document.dispatchEvent(new Event('visibilitychange'));window.__ageOffset+=65000;
          delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
          window.dispatchEvent(new Event('pageshow'));}''')
        wait_status('wheel-fixture-one')
        assert len([c for c in calls if c[1]=='wheel-fixture-one'])==6,calls
        expect(closed).to_have_text('—');expect(opened).to_have_text('—')
        # A single old AVWAP status still blocks global totals; only
        # explicitly labelled confirmed subtotals are available until ready.
        release('wheel-fixture-one',except_path='/v1/avwap-paper')
        partial('AVWAP bekliyor')
        av=state()['avwap'];assert av['confirmedAt']<av['checkedAt'] and av['busy']
        release('wheel-fixture-one');ready();expect(note).to_be_hidden()
        # Fresh server response with an unavailable price feed still proves
        # realized net and current session state, but never a stale open mark.
        age(16000);wait_status('wheel-fixture-one')
        release('wheel-fixture-one',market_error=True)
        ready('-1,00');expect(note).to_have_text('Alfa fiyat yok');expect(note).to_be_visible()
        assert page.evaluate('PusulaWheelPnl.read().open') is None
        assert 'Kapalı · Kısmi' not in hub.inner_text() and 'Açık · Kısmi' in hub.inner_text()
        assert 'son doğrulanmış' in hub.get_attribute('title');fit();photo('market-unavailable')
        # No open exposure in the degraded source: other valid open P/L is
        # visible, and the degraded-source explanation must still be shown.
        age(16000);wait_status('wheel-fixture-one')
        release('wheel-fixture-one',market_error=True,no_open=True)
        ready('-1,00');expect(note).to_have_text('Alfa fiyat yok')
        expect(hub).not_to_contain_text('Kısmi');fit()
        # A failed client status response cannot establish any global total.
        age(16000);wait_status('wheel-fixture-one')
        release('wheel-fixture-one',failed='/v1/avwap-paper')
        partial('AVWAP yok');photo('connection-unavailable')
        # Change authenticated identity with old status requests outstanding.
        age(16000);wait_status('wheel-fixture-one')
        # Account A may show its own newly observed GERAR record. It is
        # not a record belonging to the returning account B.
        page.evaluate('__gerarSeed()');assert page.evaluate('__gerarPaint()')==['AL','123$']
        auth('wheel-fixture-two')
        expect(closed).to_have_text('—');expect(opened).to_have_text('—')
        expect(hub).not_to_contain_text('Kısmi')
        wait_status('wheel-fixture-two')
        release('wheel-fixture-one')
        expect(context).to_have_text('03:00 · Bekleniyor')
        assert all(s['confirmedAt']==0 and s['session'] is None for s in state().values())
        release('wheel-fixture-two');ready()
        assert all(s['confirmedAt']>0 and (s['session'] is None or
                   all(r['id'].startswith('wheel-fixture-two-') for r in s['session']['history'])) for s in state().values())
        check_gerar_rebound('wheel-fixture-two')
        # Closing the wheel leaves its polling loop. The preexisting account
        # checker is independent; no additional request is due just now.
        page.locator('#pcMobRingDialog .ring-center').tap()
        expect(page.locator('#pcMobRingDialog')).not_to_be_visible()
        prev=len(calls);page.wait_for_timeout(2200);assert len(calls)==prev
        assert not errors,errors
        print('PASS real Radar wheel / late login, 3 fresh status replies, stale idle, degraded mark, network failure, identity isolation',width,flush=True)
        page.close()
    browser.close()

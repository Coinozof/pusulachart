"""Read-only exchange routing from real desktop/mobile watch rows. No external requests."""
import os, re, sys
from pathlib import Path
from time import time
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import expect, sync_playwright

URL=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8789/')
assert urlsplit(URL).hostname in ('localhost','127.0.0.1','::1')
html=(Path(__file__).resolve().parents[1]/'index.html').read_text()
marker='accountWorkspace.canApplyAutomatically(()=>'
assert html.count(marker)==1
html=html.replace(marker,"""window.venueTest={state,openSideTab,renderWatchlist,saveState,resolveSym,getWlVal,
 current:()=>[curSym.s,activeMarketFeed,bars.at(-1)?.c,isLoading],ohlc:async(key)=>{
 const sym=resolveSym(key), tf=ALL_TFS.find(t=>t.bi==='1h'), rows=await fetchBarsFor(sym,tf,100);
 const opts=openInterestPineOptions(sym,tf,{},rows);
 const oi=opts.readOiRequest('BTCUSDT.P_OI', '60',true);
 const prior=state.ind.ma; state.ind.ma=true;const scan=await evalIndsOnBars(rows,sym,()=>true);state.ind.ma=prior;
 return [rows.at(-1).c,oiMarketPair(sym,{},false)?.key,oi.length,opts.oiStatus.note,scan?.det];
 }, mismatch:async key=>{
 try {await loadMarketSeries(resolveSym(key),curTf,50,{feed:'bn'});return false;}
 catch {return true;}
 }};
"""+marker)
pairs=['BTC-USDT-COINBASE-S','BTC-USDT-OKX-F','BTC-USDT-OKX-S','BTCUSDT','BTCUSDT-KRAKEN']
H=3600000
def check(browser,width):
    mobile=width<768
    page=browser.new_page(viewport={'width':width,'height':820},has_touch=mobile,is_mobile=mobile)
    page.set_default_timeout(25000)
    errors=[]; contacts=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    def route(r):
        u=urlsplit(r.request.url); q=parse_qs(u.query)
        if r.request.url.startswith(URL):return r.continue_()
        contacts.append(r.request.url)
        if r.request.method!='GET':return r.abort()
        now=int(time()*1000);end=now//H*H
        def send(body):
            return r.fulfill(json=body,headers={'Access-Control-Allow-Origin':'*'})
        if u.hostname=='api.exchange.coinbase.com':
            if u.path=='/products':return send([dict(id='BTC-USDT',status='online',base_currency='BTC',quote_currency='USDT',quote_increment='0.01')])
            if u.path=='/products/BTC-USDT/ticker':return send({'price':'111.25'})
            if u.path=='/products/BTC-USDT/candles':
                step=int(q['granularity'][0])*1000
                return send([[t//1000,108,113,110,111,5] for t in range(now//step*step,now-130*step,-step)])
        if u.hostname=='www.okx.com':
            swap=q.get('instType')==['SWAP'] or q.get('instId')==['BTC-USDT-SWAP']
            inst='BTC-USDT-SWAP' if swap else 'BTC-USDT'; price=222 if swap else 333
            def okx(data):return send({'code':'0','data':data})
            if u.path.endswith('/public/instruments'):
                return okx([dict(state='live',instType='SWAP' if swap else 'SPOT',instId=inst,baseCcy='BTC',quoteCcy='USDT',tickSz='0.01')])
            if u.path.endswith('/market/ticker'):
                return okx([dict(instId=inst,instType='SWAP' if swap else 'SPOT',last=str(price+.25),ts=str(now))])
            if u.path.endswith('/market/candles'):
                return okx([[str(t),price-1,price+1,price-2,price,4,5,1,'1' if t<end else '0'] for t in range(end,end-140*H,-H)])
            if u.path.endswith('/market/history-candles'):return okx([])
        if u.hostname=='api.kraken.com' and u.path.endswith('/OHLC'):
            return send(dict(error=[],result={'XBTUSDT':[[t//1000,443,445,443,444,444,'10',8] for t in range(end-140*H,end+1,H)]}))
        return r.abort()
    page.route('**/*',route)
    page.route(re.compile('^'+re.escape(URL)+r'(?:\?.*)?$'),lambda r:r.fulfill(status=200,content_type='text/html; charset=utf-8',body=html))
    page.route_web_socket('**/*',lambda ws:None)
    page.goto(URL+'?tf=1s',wait_until='domcontentloaded')
    page.wait_for_function('window.venueTest&&window.__pcMobBridge&&window.PCVenues')
    page.evaluate("""pairs=>{const f=venueTest;Object.assign(f.state,{favLists:[{id:'ven',name:'Borsalar',pairs}],
      watchActiveId:'ven',wlCols:['sym','price'],wlColumnOrder:['sym','price'],flowVenues:['binance']});
      f.openSideTab('watch');f.renderWatchlist();f.saveState();}""",pairs)
    if mobile:page.locator('#pcMobSymBtn').tap()
    def hit(key):
        if mobile:
            if not page.locator('#pcMobHome.open').count():page.locator('#pcMobSymBtn').tap()
            page.locator('.mh-row[data-mhsym="'+key+'"]').tap()
        else:page.locator('#wlBody [data-wsym="'+key+'"] .wl-pair-code').click()
    def assert_chart(key,price):
        page.wait_for_function("([key,px])=>{const [s,feed,p,busy]=venueTest.current();return s===key&&feed==='venue'&&p===px&&!busy}",arg=[key,price])
        assert page.locator('#mtdPlaceBtn').is_disabled() and page.locator('#pcOrdPlaceBtn').is_disabled()
        assert key not in page.locator('#symq').input_value()
    page.wait_for_function("()=>venueTest.getWlVal('BTC-USDT-COINBASE-S','price')===111.25 && venueTest.getWlVal('BTC-USDT-OKX-F','price')===222.25")
    hit(pairs[0]);assert_chart(pairs[0],111)
    hit(pairs[1]);assert_chart(pairs[1],222)
    assert page.evaluate("()=>__pcMobBridge.getCurrent().display")=='BTCUSDT.P'
    for i in (0,1,2):
        px,key,noteCount,note,signals=page.evaluate('s=>venueTest.ohlc(s)',pairs[i])
        assert px==(i+1)*111 and key=='BTC/USDT' and noteCount==0 and note and 'MA: AL' in signals,(px,key,note,signals)
    assert page.evaluate('s=>venueTest.mismatch(s)',pairs[0])
    hit(pairs[2]);assert_chart(pairs[2],333)
    assert page.evaluate("()=>__pcMobBridge.getCurrent().display")=='BTCUSDT'
    assert page.evaluate("()=>venueTest.resolveSym('BTCUSDT-KRAKEN').src==='kraken'&&venueTest.resolveSym('BTCUSDT').src==='bn'")
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('window.venueTest&&window.__pcMobBridge')
    assert_chart(pairs[2],333)
    assert page.evaluate("()=>venueTest.state.favLists.find(l=>l.id==='ven').pairs")==pairs
    assert not any(re.search(r'COINBASE-S|OKX-[SF]',u) and 'binance' in u for u in contacts)
    assert not errors,errors[:3]
    print('PASS',width,'independent chart, quote, OHLC indicator, OI guard and reload',flush=True)
    page.close()

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
    for width in map(int,sys.argv[1:] or (1366,390,320,430)):
        check(browser,width)
    browser.close()

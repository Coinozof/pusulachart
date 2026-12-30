"""Mobile and desktop consume identical market navigation/catalog, with compact mobile rows."""
import os,re,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
ENGINE=os.getenv('PUSULA_TEST_BROWSER','chromium')
HEADINGS=['Favoriler','KRİPTO','EMTİA','ABD','ASYA','AVRUPA','FOREX','ENDEKS','MAKRO','ETF']
def fixture(page):
    # The fixture has five half-hour bars; keep that test valid just after UTC midnight.
    page.add_init_script("(()=>{const raw=Date.now.bind(Date),elapsed=raw()%86400000;if(elapsed<10800000){const offset=10800000-elapsed;Date.now=()=>raw()+offset}})()")
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket('**/*',lambda ws:None)
    # Only the browser test exposes the real runtime quote/reference functions.
    source=(Path(__file__).resolve().parents[2]/'index.html').read_text()
    marker='window.__pcMobBridge = {'
    assert source.count(marker)==1
    html=source.replace(marker,"window.__watchDayFixture={setUtc3RefOpen,setPrice,getUtc3DayStartMs,getUtc3Cache,renderWatchlist,mobileSparkCache,mobileSparkRows,resolveSym,binanceFuturesCooldownUntil,T,watchTradeConnections,watchTradeTicks,getWlVal};"+marker)
    page.route(re.compile(r'^'+re.escape(URL)+r'(?:\?.*)?$'),lambda r:r.fulfill(status=200,content_type='text/html; charset=utf-8',body=html))

    heads={'access-control-allow-origin':'*'}
    bases=['BTC','ETH','SOL']+[f'PCFIX{i:02d}' for i in range(62)]
    spot=[{'symbol':x+'USDT','baseAsset':x,'quoteAsset':'USDT','status':'TRADING','isSpotTradingAllowed':True,'filters':[{'filterType':'PRICE_FILTER','tickSize':'0.01000000'}]} for x in bases]
    future=[{**x,'contractType':'PERPETUAL','underlyingType':'COIN','underlyingSubType':['Layer-1']} for x in spot]
    products=[{'s':x['symbol'],'b':x['baseAsset'],'q':'USDT','an':x['baseAsset'],'st':'TRADING','tags':['solana']} for x in spot]
    page.route(re.compile(r'https://.*?/api/v3/exchangeInfo(?:\?.*)?$'),lambda r:r.fulfill(json={'symbols':spot},headers=heads))
    page.route(re.compile(r'https://.*?/fapi/v1/exchangeInfo(?:\?.*)?$'),lambda r:r.fulfill(json={'symbols':future},headers=heads))
    page.route(re.compile(r'https://www\.binance\.com/bapi/asset/v2/public/asset-service/product/get-products.*'),lambda r:r.fulfill(json={'data':products},headers=heads))
    # Public candle response: real-shaped deterministic fixture, no runtime test hooks for fetching.
    requests=[]
    def day_bars(route):
        requests.append(route.request.url)
        day=int(time.time()//86400)*86400000
        prices=[96,104,98,106,101]
        rows=[]
        for i,close in enumerate(prices):
            t=day+i*1800000
            op=100 if i==0 else prices[i-1]
            rows.append([t,str(op),str(max(op,close)),str(min(op,close)),str(close),'1',t+1799999,'0',1,'0.5','0','0'])
        route.fulfill(json=rows,headers=heads)
    page.route(re.compile(r'https://.*?/(?:api/v3|fapi/v1|dapi/v1)/klines\?.*(?:interval=30m.*limit=48|limit=48.*interval=30m).*'),day_bars)
    page.spark_requests=requests
    return page
def symbols(page,mobile):
    selector='#pcMobHomeBody .mh-row[data-mhsym]' if mobile else '#wlBody [data-wsym]'
    attr='data-mhsym' if mobile else 'data-wsym'
    return page.locator(selector).evaluate_all(f'(rows)=>rows.map(r=>r.getAttribute("{attr}"))')
def ensure_bounds(page,selector):
    box=page.locator(selector).bounding_box()
    w,h=page.evaluate('()=>[innerWidth,innerHeight]')
    assert box['x']>=-1 and box['x']+box['width']<=w+1 and box['y']>=-1 and box['y']+box['height']<=h+1,(selector,box,w,h)
def market(page,mobile,kind):
    page.locator('#wlMarkets [data-watch-market=kripto]').click()
    expect(page.locator('#wlDD')).to_be_visible()
    if mobile:ensure_bounds(page,'#wlDD')
    page.locator('#wlDD [data-watch-action='+kind+']').click()
    expect(page.locator('#wlCategories [data-group]')).not_to_have_count(0,timeout=20000)
    expect(page.locator('#wlPages')).to_be_visible(timeout=20000)
    page.wait_for_function("(mobile)=>document.querySelectorAll(mobile?'#pcMobHomeBody .mh-row[data-mhsym]':'#wlBody [data-wsym]').length===50",arg=mobile,timeout=20000)
    first=symbols(page,mobile)
    page.locator('#wlPages button').last.click()
    page.wait_for_function("(mobile)=>document.querySelectorAll(mobile?'#pcMobHomeBody .mh-row[data-mhsym]':'#wlBody [data-wsym]').length===15",arg=mobile)
    return first+symbols(page,mobile)
with sync_playwright() as p:
    browser=p.webkit.launch() if ENGINE=='webkit' else p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
    mobile=fixture(browser.new_page(**p.devices['iPhone 13'],locale='tr-TR',service_workers='block'))
    desktop=fixture(browser.new_page(viewport={'width':1366,'height':900},locale='tr-TR',service_workers='block'))
    for page,mob in [(mobile,True),(desktop,False)]:
        page.goto(URL);page.wait_for_function('window.__pcMobBridge && window.__pcPaperContext')
        if mob:
            page.locator('#pcMobSymBtn').tap();expect(page.locator('#pcMobHome')).to_be_visible()
            expect(page.locator('#pcMobHome #wlMarkets')).to_be_visible()
            rows=page.locator('#pcMobHomeBody .mh-row[data-mhsym]');expect(rows.first).to_be_visible()
            dimensions=rows.first.evaluate("""r=>{const b=r.getBoundingClientRect(),f=x=>r.querySelector(x).getBoundingClientRect();return {height:b.height,ico:f('.mh-ico'),sym:f('.mh-sym'),trend:f('.mh-daytrend'),chg:f('.mh-chg'),price:f('.mh-price'),sub:getComputedStyle(r.querySelector('.mh-sub')).display}}""")
            assert dimensions['height']<=46 and dimensions['ico']['width']<=28 and dimensions['sub']=='none',dimensions
            assert dimensions['ico']['right']<=dimensions['sym']['left'] and dimensions['sym']['right']<=dimensions['trend']['left'] and dimensions['trend']['right']<=dimensions['chg']['left'] and dimensions['chg']['right']<=dimensions['price']['left'],dimensions
            assert abs(dimensions['ico']['y']+dimensions['ico']['height']/2-(dimensions['price']['y']+dimensions['price']['height']/2))<3,dimensions
            expect(page.locator('#pcMobHome .watch-left #wlColsBtn')).to_have_count(1)
            page.locator('#wlFavorites').tap();ensure_bounds(page,'#wlDD')
            expect(page.locator('#wlDD [data-watch-action=create]')).to_have_count(0)
            expect(page.locator('#wlDD [data-watch-action=import]')).to_have_count(0)
            expect(page.locator('#wlDD [data-watch-action=pick]')).to_have_count(0)
            page.locator('#wlDD [data-watch-action=close]').tap()
            page.locator('#wlColsBtn').tap();ensure_bounds(page,'#wlDD')
            expect(page.locator('#wlDD [data-watch-action=create]')).to_be_visible()
            expect(page.locator('#wlDD [data-watch-action=import]')).to_be_visible()
            expect(page.locator('#wlDD [data-watch-menu=columns]')).to_be_visible()
            # New default is the previous live size; settings independent.
            font=lambda: rows.first.evaluate("r=>['.mh-sym','.mh-chg','.mh-price'].map(s=>parseFloat(getComputedStyle(r.querySelector(s)).fontSize))")
            assert font()==[13,11,12],font()
            expect(page.locator('#wlMobileFontValue')).to_have_text('13')
            page.locator('[data-watch-action=mobile-font-minus]').tap()
            expect(page.locator('#wlMobileFontValue')).to_have_text('12')
            assert font()==[12,10,11],font()
            for _ in range(4):page.locator('[data-watch-action=mobile-font-plus]').tap()
            expect(page.locator('#wlMobileFontValue')).to_have_text('16')
            assert font()==[16,14,15],font()
            assert rows.first.bounding_box()['height']==dimensions['height']
            expect(page.locator('[data-watch-action=mobile-font-plus]')).to_be_disabled()
            for _ in range(3):page.locator('[data-watch-action=mobile-font-minus]').tap()
            assert font()==[13,11,12],font()
            expect(page.locator('#wlMobileRowHeightValue')).to_have_text('42')
            page.locator('[data-watch-action=mobile-height-plus]').tap()
            expect(page.locator('#wlMobileRowHeightValue')).to_have_text('44')
            assert rows.first.bounding_box()['height']==44 and font()==[13,11,12]
            page.locator('[data-watch-action=mobile-height-minus]').tap()
            assert rows.first.bounding_box()['height']==42

            # The actual candle payload creates a jagged, ordered polyline,
            # never an arrow or a two-endpoint stand-in. The latest quote sets color.
            symbol=rows.first.get_attribute('data-mhsym')
            trend=rows.first.locator('.mh-daytrend')
            line=trend.locator('.mh-day-line')
            page.wait_for_function("s=>__watchDayFixture.mobileSparkCache.get(s)?.points?.length>=6",arg=symbol,timeout=20000)
            assert any('interval=30m' in u and 'limit=48' in u for u in page.spark_requests)
            expect(trend.locator('circle')).to_have_count(0)
            expect(line).not_to_have_attribute('d','')
            path=line.get_attribute('d')
            assert path.count('L')>=5,path
            ys=[float(y) for y in re.findall(r'[ML][0-9.]+ ([0-9.]+)',path)]
            assert len(ys)>=6 and ys[1]>ys[2] and ys[2]<ys[3] and ys[3]>ys[4],ys
            stroke_colors={}
            for price,direction,label in [(110,'up','+%10.00'),(95,'down','−%5.00'),(100,'flat','+%0.00')]:
                page.evaluate("(v)=>{const [s,px]=v,{setUtc3RefOpen,setPrice,getUtc3DayStartMs,renderWatchlist}=__watchDayFixture;setUtc3RefOpen(s,100,getUtc3DayStartMs(),true);setPrice(s,px,null,false);renderWatchlist()}",[symbol,price])
                expect(trend).to_have_attribute('data-direction',direction)
                expect(rows.first.locator('.mh-chg')).to_have_text(label)
                expect(line).not_to_have_attribute('d','')
                assert line.get_attribute('d').count('L')>=5
                # DOM direction alone is not sufficient: the actual painted SVG stroke
                # must match the visible semantic percentage color in the current theme.
                stroke_colors[direction]=line.evaluate('e=>getComputedStyle(e).stroke')
                if direction!='flat':
                    assert stroke_colors[direction]==rows.first.locator('.mh-chg').evaluate('e=>getComputedStyle(e).color'),stroke_colors
            assert len(set(stroke_colors.values()))==3,stroke_colors
            page.evaluate("s=>{const {getUtc3Cache,getUtc3DayStartMs,renderWatchlist,mobileSparkCache}=__watchDayFixture;getUtc3Cache().set(s,{dayStartMs:getUtc3DayStartMs()-86400000,open:100,exact:true});const e=mobileSparkCache.get(s);e.day-=86400000;e.pending=true;renderWatchlist()}",symbol)
            expect(trend).to_have_attribute('data-direction','unknown')
            expect(line).to_have_attribute('d','')
            toggle=page.locator('#wlMobileTrendToggle');expect(toggle).to_be_checked()
            before_width=rows.first.locator('.mh-sym').bounding_box()['width']
            toggle.tap();expect(toggle).not_to_be_checked();expect(trend).to_be_hidden()
            assert rows.first.locator('.mh-sym').bounding_box()['width']>before_width
            page.wait_for_timeout(1600)
            count=len(page.spark_requests)
            page.evaluate("()=>__watchDayFixture.mobileSparkCache.clear()")
            page.wait_for_timeout(1700)
            assert len(page.spark_requests)==count, (count,page.spark_requests)
            toggle.tap();expect(toggle).to_be_checked();expect(trend).to_be_visible()

            page.locator('#wlDD [data-watch-action=create]').tap();page.locator('#wlRefName').fill('Mobil Test');page.locator('#wlRefEdit button[type=submit]').tap()
            expect(page.locator('#sideTitle-watch')).to_have_text('Mobil Test')
            if not page.locator('#wlDD').is_visible():page.locator('#wlColsBtn').tap()
            page.locator('#wlDD [data-watch-action=import]').tap();ensure_bounds(page,'#wlDD')
            expect(page.locator('#wlImportForm')).to_be_visible();page.locator('#wlDD [data-watch-action=close]').tap()
        elif not page.locator('#card-watch').is_visible():page.locator('#btnWatch').click()
        actual=page.locator('#wlMarkets button').evaluate_all("(rows)=>rows.map(r=>r.getAttribute('aria-label'))")
        assert actual==HEADINGS,actual
    for kind in ('futures','spot'):
        a=market(mobile,True,kind);b=market(desktop,False,kind)
        assert a==b and len(set(a))==65,(kind,a,b)
        assert all(x.endswith('.P')==(kind=='futures') for x in a)
    # A futures stream price can arrive before its real reference and candles.
    # A seeded registration price of 1 must not produce +4,944,910%.
    market(mobile,True,'futures')
    sym=mobile.locator('#pcMobHomeBody .mh-row[data-mhsym]').first.get_attribute('data-mhsym')
    result=mobile.evaluate("""s=>{
      const f=__watchDayFixture,b=__pcMobBridge,m=f.resolveSym(s),k=m.src+':'+m.id;
      const old=f.T[s],oldRef=f.getUtc3Cache().get(s),oldSpark=f.mobileSparkCache.get(s);
      const oldConnection=f.watchTradeConnections.get(m.src),oldTick=f.watchTradeTicks.get(k);
      try {
        f.T[s]={price:1,open:1,prev:1,live:false,ts:0};
        f.getUtc3Cache().delete(s);f.mobileSparkCache.delete(s);
        f.watchTradeConnections.set(m.src,{socket:{readyState:1}});
        f.watchTradeTicks.set(k,{price:49450.1,at:Date.now(),seq:100});
        const get=()=>b.getWatchlistPairs(b.mobileWatchView().id,'').find(x=>x.s===s);
        const missing=get(),desktopMissing=f.getWlVal(s,'pct');
        f.setPrice(s,49450.1,null,false);
        const noOpen=get(),desktopNoOpen=f.getWlVal(s,'pct');
        f.setUtc3RefOpen(s,49200,f.getUtc3DayStartMs(),true);
        const verified=get();
        return {missing,desktopMissing,noOpen,desktopNoOpen,verified};
      }finally{
        f.T[s]=old;if(oldRef)f.getUtc3Cache().set(s,oldRef);else f.getUtc3Cache().delete(s);
        if(oldSpark)f.mobileSparkCache.set(s,oldSpark);else f.mobileSparkCache.delete(s);
        if(oldConnection)f.watchTradeConnections.set(m.src,oldConnection);else f.watchTradeConnections.delete(m.src);
        if(oldTick)f.watchTradeTicks.set(k,oldTick);else f.watchTradeTicks.delete(k);
      }
    }""",sym)
    assert result['missing']['pct'] is None and result['missing']['sparkPoints']==[] and result['missing']['px']!='—',result
    assert result['noOpen']['pct'] is None and result['desktopMissing'] is None and result['desktopNoOpen'] is None,result
    assert abs(result['verified']['pct']-(49450.1/49200-1)*100)<1e-9,result
    print('PASS futures stream before reference: real price, no seed percentage; verified daily open restores correct percentage',ENGINE,flush=True)
    mobile.locator('#pcMobMiniBar').tap();expect(mobile.locator('#pcMobHome')).not_to_be_visible()
    expect(mobile.locator('#card-watch #wlMarkets')).to_have_count(1)
    mobile.locator('#pcMobSymBtn').tap();expect(mobile.locator('#pcMobHome #wlMarkets')).to_be_visible()
    expect(mobile.locator('#sideTitle-watch')).to_have_text('Mobil Test')
    print('PASS shared menu headings, compact fixed row, create/import menu bounds, futures/spot full catalog pagination, original desktop DOM restored',ENGINE,flush=True)
    # 320px screen: a representative symbol, change and long price stay within the row.
    small=fixture(browser.new_page(**{**p.devices['iPhone 13'],'viewport':{'width':320,'height':568}},locale='tr-TR',service_workers='block'))
    small.goto(URL);small.wait_for_function('window.__pcMobBridge');small.locator('#pcMobSymBtn').tap()
    row=small.locator('#pcMobHomeBody .mh-row[data-mhsym]').first;expect(row).to_be_visible()
    fit=row.evaluate("r=>{const sym=r.querySelector('.mh-sym'),pct=r.querySelector('.mh-chg'),price=r.querySelector('.mh-price');sym.textContent='BTCUSDT.P';pct.textContent='+%12.34';price.textContent='105,123.45';return {row:r.getBoundingClientRect().width,scroll:r.scrollWidth,parts:[sym,pct,price].map(x=>[x.clientWidth,x.scrollWidth]),height:r.getBoundingClientRect().height}}")
    assert fit['scroll']<=fit['row']+1 and all(a>=b-1 for a,b in fit['parts']) and fit['height']<=46,fit
    small.locator('#wlColsBtn').tap();small.locator('[data-watch-action=mobile-font-minus]').tap();small.locator('[data-watch-action=mobile-height-plus]').tap();small.locator('#wlMobileTrendToggle').tap()
    small.reload();small.wait_for_function('window.__pcMobBridge');small.locator('#pcMobSymBtn').tap();small.locator('#wlColsBtn').tap();expect(small.locator('#wlMobileFontValue')).to_have_text('12');expect(small.locator('#wlMobileRowHeightValue')).to_have_text('44');expect(small.locator('#wlMobileTrendToggle')).not_to_be_checked();expect(small.locator('.mh-daytrend').first).to_be_hidden()
    print('PASS 320px graph/percentage/price fit, daily direction and independent preferences persist after reload',ENGINE,flush=True)
    # A real BTCUSDT.P favorite tap with daily timeframe: exchange denial,
    # no refresh storm/spot substitution, then actual futures candles after expiry.
    f=fixture(browser.new_page(**p.devices['iPhone 13'],locale='tr-TR',service_workers='block'))
    chart_calls=[];recover={'ok':False}
    def futures_daily(route):
        u=route.request.url
        from urllib.parse import urlparse,parse_qs
        params=parse_qs(urlparse(u).query)
        limit=int(params.get('limit',['1000'])[0])
        if limit>=240:
            chart_calls.append(u)
            if not recover['ok']:
                route.fulfill(status=418,json={'code':-1003,'msg':'Too many requests'},headers={'access-control-allow-origin':'*','retry-after':'1200'})
                return
        day=int(time.time()//86400)*86400000
        data=[[day-(39-i)*86400000,'100','112','90','105','10',day-(38-i)*86400000-1,'0',1,'5','0','0'] for i in range(40)]
        route.fulfill(json=data,headers={'access-control-allow-origin':'*'})
    f.route(re.compile(r'https://fapi\.binance\.com/fapi/v1/klines\?.*symbol=BTCUSDT(?:&|$).*interval=1d(?:&|$).*'),futures_daily)
    f.goto(URL);f.wait_for_function('window.__pcMobBridge && window.__watchDayFixture')
    f.evaluate("()=>__pcMobBridge.setTf('1G')")
    f.locator('#pcMobSymBtn').tap();expect(f.locator('#pcMobHome')).to_be_visible()
    f.evaluate("()=>{const b=__pcMobBridge,id=b.activeWatchlist();if(!b.watchlistContainsCanonical(id,'BTCUSDT.P'))b.addWatchlistPair(__watchDayFixture.resolveSym('BTCUSDT.P'),id)}")
    target=f.locator('.mh-row[data-mhsym="BTCUSDT.P"]');expect(target).to_be_visible(timeout=15000);target.tap()
    expect(f.locator('#chartConnectionText')).to_contain_text('Binance geçici istek sınırı',timeout=20000)
    assert f.evaluate("()=>__pcMobBridge.getCurrent().sym")== 'BTCUSDT.P'
    count=len(chart_calls);assert count==1,chart_calls
    f.locator('#chartConnectionRetry').tap();f.wait_for_timeout(6500)
    assert len(chart_calls)==count,chart_calls
    assert f.evaluate("()=>__watchDayFixture.binanceFuturesCooldownUntil('bnf')>Date.now()")
    # Simulate expiry of the exchange ban, not bypassing a real ban.
    recover['ok']=True
    f.evaluate("()=>{localStorage.removeItem('pc.futures.rest.cooldown.bnf');window.__pcFuturesRestCooldown.bnf=0}")
    f.locator('#chartConnectionRetry').tap()
    expect(f.locator('#chartConnectionNotice')).to_be_hidden(timeout=20000)
    f.wait_for_function("()=>__pcMobBridge.getCurrent().sym==='BTCUSDT.P'&&__pcMobBridge.getCurrent().rawPrice===105",timeout=20000)
    assert len(chart_calls)>=2 and all('fapi.binance.com' in u for u in chart_calls)
    print('PASS BTCUSDT.P favorite taps, 418 cooldown and real USD-M candle recovery',ENGINE,flush=True)
    # Eleven callers through the actual common ICT/other-bot host, followed by
    # Alfa's own range loader with a different limit, reuse one verified page.
    step=300000
    start=int(time.time()*1000)//86400000*86400000-200*step
    end=start+150*step-1
    shared_calls=[]
    def shared_history(route):
        from urllib.parse import urlparse,parse_qs
        params=parse_qs(urlparse(route.request.url).query)
        if params.get('startTime')!=[str(start)]:return route.fallback()
        shared_calls.append(route.request.url)
        rows=[[start+i*step,'100','105','95','103','2',start+(i+1)*step-1,'206',5,'1','103','0'] for i in range(150)]
        route.fulfill(json=rows,headers={'access-control-allow-origin':'*'})
    f.route(re.compile(r'https://fapi\.binance\.com/fapi/v1/klines\?.*interval=5m(?:&|$).*'),shared_history)
    output=f.evaluate('''async ([start,end,step])=>{
      const h=window.__pcIctHost(),params={symbol:'BTCUSDT',interval:'5m',startTime:start,endTime:end,limit:1500};
      if(!h.centralFuturesData)throw Error('Ortak veri motoru hosta bağlanmadı');
      const all=await Promise.all(Array.from({length:11},()=>window.PusulaBotScope.read(h,'/klines',params)));
      const alfa=await window.__pcAlfaHost().fetchKlinesRange('BTCUSDT.P','5m',start+120*step,end);
      return [all.map(x=>x.length),alfa.length,alfa[0]?.c,window.__pcFuturesDataBroker.status().cacheHits];
    }''',[start,end,step])
    assert output[0]==[150]*11 and output[1:3]==[150,103] and output[3]>=11,output
    assert len(shared_calls)==1,shared_calls
    print('PASS eleven bot callers and Alfa share genuine USD-M range without redundant requests',ENGINE,flush=True)
    browser.close()

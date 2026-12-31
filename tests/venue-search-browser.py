"""App-level venue picker, no real account, exchange, or network traffic."""
import os, re
from playwright.sync_api import expect, sync_playwright

URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
headers={'access-control-allow-origin':'*'}

def fixture(route):
    url=route.request.url
    if url.startswith(URL):
        return route.continue_()
    if url.startswith('https://api.exchange.coinbase.com/products') and not '/products/' in url:
        bases=['BTC','FET']+['TOP'+str(i) for i in range(120)]
        data=[dict(id=b+'-USDT',status='online',base_currency=b,quote_currency='USDT',quote_increment='0.001') for b in bases]
    elif url.startswith('https://www.okx.com/api/v5/public/instruments?instType='):
        kind=url.split('instType=')[1]
        data={'code':'0','data':[dict(state='live',instType=kind,baseCcy=b,quoteCcy='USDT',tickSz='0.001',
             instId=b+'-USDT'+('-SWAP' if kind=='SWAP' else '')) for b in ('FET','BTC')]}
    elif url=='https://api.kraken.com/0/public/AssetPairs':
        data={'error':[],'result':{'XBTUSDT':dict(status='online',altname='XBTUSDT',wsname='XBT/USDT',pair_decimals=1)}}
    elif re.search(r'binance\.(?:com|vision)/[df]?api/v\d+/exchangeInfo',url):
        data={'symbols':[dict(symbol='BTCUSDT',baseAsset='BTC',quoteAsset='USDT',status='TRADING',
             isSpotTradingAllowed=True,contractType='PERPETUAL',underlyingType='COIN')]}
    else:
        return route.abort()
    return route.fulfill(json=data,headers=headers)

def run(page,width):
    page.route('**/*',fixture)
    page.route_web_socket('**/*',lambda ws:None)
    page.set_default_timeout(15000)
    page.set_default_navigation_timeout(60000)
    page.goto(URL,wait_until='domcontentloaded')
    page.wait_for_function('window.PCVenues && window.__pcMobBridge && window.__pcPaperContext')
    loc=page.locator
    mobile=width<768
    def hit(sel):
        el=loc(sel)
        el.tap() if mobile else el.click()
    if mobile:
        hit('#pcMobSymBtn')
        hit('#wlAddBtn')
    else:
        if not loc('#card-watch').is_visible(): hit('#btnWatch')
        hit('th[data-wcol=sym] [data-watch-header-add]')
    expect(loc('#wlRefSource')).to_be_visible()
    target=loc('#wlRefTarget').input_value()
    saved=lambda:page.evaluate('id=>__pcMobBridge.getWatchlistPairs(id,"").map(x=>x.s)',target)
    before=saved()
    search=loc('#wlRefSearch')
    assert loc('#wlRefAddForm .wl-ref-primary').bounding_box()['x']<loc('#wlRefSource').bounding_box()['x']
    hit('#wlRefSource')
    assert loc('#wlRefSources [data-pair-source]').count()==page.evaluate('PCVenues.venues().length')+1
    hit('#wlRefSources [data-pair-source=coinbase]')
    expect(loc('#wlDD .wl-ref-quick')).to_be_hidden()
    search.fill('BTC')
    row='#wlRefSug [data-venue=coinbase]'
    expect(loc(row+' svg')).to_be_visible()
    expect(loc('#wlRefSug [data-symbol-option]')).to_have_count(1)
    if mobile:
        # End a swipe inside the same row: no accidental watchlist mutation.
        # A cancelled touch must also leave the row intact.
        gestures=loc(row).evaluate('''row=>{
          const r=row.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
          const fire=(type,dx,active)=>{
            // WebKit does not expose constructable Touch objects in every build.
            const t={identifier:1,target:row,clientX:x+dx,clientY:y};
            const e=new Event(type,{bubbles:true,cancelable:true});
            Object.defineProperties(e,{touches:{value:active?[t]:[]},changedTouches:{value:[t]}});
            row.dispatchEvent(e);
            return e.defaultPrevented;
          };
          fire('touchstart',0,true);fire('touchmove',30,true);
          const swipe=fire('touchend',30,false);
          fire('touchstart',0,true);const cancel=fire('touchcancel',0,false);
          // No delayed synthetic mouse click should revive either gesture.
          const click=new MouseEvent('click',{detail:1,bubbles:true,cancelable:true});row.dispatchEvent(click);
          return [swipe,cancel,click.defaultPrevented];
        }''')
        assert gestures==[False,False,True] and saved()==before
    hit(row)
    expect(search).to_have_value('')
    assert saved()==before+['BTC-USDT-COINBASE-S']
    # A selected failed source must not offer a Binance fallback.
    hit('#wlRefSource')
    hit('#wlRefSources [data-pair-source=gate]')
    search.fill('BTC')
    search.press('Enter')
    expect(loc('#wlRefSug')).to_contain_text('eksik')
    expect(loc('#wlRefSug [data-symbol-option]')).to_have_count(0)
    assert saved()==before+['BTC-USDT-COINBASE-S']
    hit('#wlRefSource')
    hit('#wlRefSources [data-pair-source=""]')
    expect(loc('#wlRefSug [data-venue=kraken]')).to_be_visible()
    expect(loc(row)).to_have_count(0)
    search.fill('FET/USDT')
    expect(loc('#wlRefSug [data-venue=okx]')).to_have_count(2)
    search.press('Enter')
    expect(loc('#wlRefSug [data-choose-source]')).to_be_visible()
    assert saved()==before+['BTC-USDT-COINBASE-S']
    hit('#wlRefSug [data-venue=okx][data-kind=futures]')
    assert saved()==before+['BTC-USDT-COINBASE-S','FET-USDT-OKX-F']
    search.fill('FET')
    hit('#wlRefSug [data-venue=okx][data-kind=spot]')
    assert saved()==before+['BTC-USDT-COINBASE-S','FET-USDT-OKX-F','FET-USDT-OKX-S']
    hit('#wlDD [data-watch-action=close]')
    main='#pcMobHomeSearch' if mobile else '#symq'
    results='#pcMobSymbolSearchResults' if mobile else '#symResults'
    loc(main).fill('BTC')
    for venue in ['coinbase','kraken','okx','binance']:
        expect(loc(results+' [data-venue='+venue+'] .symbol-exchange').first).to_be_visible()
    loc(main).fill('TOP')
    expect(loc(results+' [data-venue=coinbase]')).to_have_count(60)
    hit(results+' [data-symbol-more]')
    expect(loc(results+' [data-venue=coinbase]')).to_have_count(120)
    loc(main).fill('BTC')
    hit(results+' [data-venue=coinbase]')
    expect(loc(results)).not_to_be_visible()
    expect(loc('#symq')).to_have_value(re.compile('Coinbase'))
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('window.__pcMobBridge')
    assert saved()==before+['BTC-USDT-COINBASE-S','FET-USDT-OKX-F','FET-USDT-OKX-S']
    if not mobile:
        hit('#addChartSymbol')
        loc('#comparisonInput').fill('FET')
        hit('#comparisonSuggestions [data-venue=okx][data-kind=futures]')
        expect(loc('#comparisonList')).to_contain_text('FET/USDT.P · OKX Vadeli')
        hit('[data-dialog-close=comparisonDialog]')
        page.keyboard.press('Control+f')
        loc('#pcSearchIn').fill('BTC')
        expect(loc('#pcSearchList [data-venue-mark=coinbase]')).to_be_visible()
        hit('#pcSearchList [data-venue-mark=kraken]')
        expect(loc('#symq')).to_have_value(re.compile('Kraken'))
        if not loc('#card-watch').is_visible(): hit('#btnWatch')
        hit('th[data-wcol=sym] [data-watch-header-add]')
        hit('#wlRefSource')
        hit('#wlRefSources [data-pair-source=coinbase]')
        search.fill('FET')
        hit('#wlNewListToggleBtn')
        loc('#wlNewListNameIn').fill('Yeni')
        hit('#wlNewListCreateBtn')
        new_id=loc('#wlRefTarget').input_value()
        assert new_id!=target
        hit('#wlRefSug [data-venue=coinbase]')
        assert page.evaluate('id=>__pcMobBridge.getWatchlistPairs(id,"").map(x=>x.s)',new_id)==['FET-USDT-COINBASE-S']
    print('PASS market source, add, reload, search, pagination, chart',width,flush=True)

with sync_playwright() as p:
    webkit=os.getenv('WEBKIT')
    browser=p.webkit.launch(executable_path=webkit,headless=True) if webkit else p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
    for width in map(int,os.getenv('WIDTHS','1366,320,390,430').split(',')):
        page=browser.new_page(viewport={'width':width,'height':844},has_touch=width<768,is_mobile=width<768,user_agent=p.devices['iPhone 13']['user_agent'] if width<768 else None,locale='tr-TR',service_workers='block')
        run(page,width)
        page.close()
    browser.close()

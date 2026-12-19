"""Local Playwright test for exact-market watchlist display updates."""
import os
from pathlib import Path
import re
import time
from playwright.sync_api import expect, sync_playwright

URL=os.environ.get("PUSULA_TEST_URL","http://127.0.0.1:8812/")
html=(Path(__file__).resolve().parents[2]/"index.html").read_text()
marker="accountWorkspace.canApplyAutomatically(()=>"
assert html.count(marker)==1
html=html.replace(marker,"""
window.tradeFixture={state,openSideTab,closeSidePanel,renderWatchlist,
 prices:()=>[T.BTCUSDT?.price,T['BTCUSDT.P']?.price],
 subscribed:()=>[...watchTradeConnections.values()].flatMap(x=>[...x.ids]),
 visibility:hidden=>{Object.defineProperty(document,'hidden',{value:hidden,configurable:true});
   document.dispatchEvent(new Event('visibilitychange'));}};
"""+marker)

def run(browser,width):
    page=browser.new_page(viewport={"width":width,"height":820},has_touch=width<768)
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route(re.compile("^"+re.escape(URL)+r"(?:\?.*)?$"),
               lambda r:r.fulfill(status=200,content_type="text/html; charset=utf-8",body=html))
    sockets={}
    def route(ws):
        topic=ws.url.partition("?streams=")[2]
        if re.fullmatch(r"[a-z_0-9]+@(aggTrade|trade)",topic):
            sockets.setdefault(topic,[]).append(ws)
    page.route_web_socket("**/*",route)
    page.goto(URL,wait_until="domcontentloaded")
    page.wait_for_function("!!window.tradeFixture")
    page.evaluate("""() => {
      const f=tradeFixture;
      f.state.favLists=[{id:'a',name:'Bitcoin',pairs:['BTCUSDT','BTCUSDT.P','BTCUSD_PERP']},
        {id:'b',name:'Ether',pairs:['ETHUSDT']}];
      f.state.watchActiveId='a';f.openSideTab('watch');
    }""")
    streams=["btcusdt@trade","btcusdt@aggTrade","btcusd_perp@aggTrade"]
    rows=[page.locator(f"[data-wsym='{s}'] .wl-price") for s in ['BTCUSDT','BTCUSDT.P','BTCUSD_PERP']]
    for row in rows: expect(row).to_be_visible()
    page.wait_for_timeout(250)
    assert all(x in sockets for x in streams),list(sockets)
    assert 'data-stream.binance.vision' in sockets[streams[0]][-1].url
    assert all('fstream.binance.com/market' in sockets[t][-1].url for t in streams[1:])

    def send(topic, price, seq, venue, at=None):
        symbol, kind=topic.split('@')
        import json
        sockets[topic][-1].send(json.dumps({"stream":topic,"data":{"s":symbol.upper(),
          "e":kind,"p":str(price),"T":int(time.time()*1000) if at is None else at,
          "t" if kind=="trade" else "a":seq,"st":venue}}))

    baseline=page.evaluate("tradeFixture.prices()")
    for i,topic in enumerate(streams):
        send(topic,123+i,7,i)
        expect(rows[i]).to_have_attribute('title',re.compile(f'^{123+i}.*canlı işlem akışı'))
    send(streams[0],666,6,0)
    send(streams[1],666,8,2)
    send(streams[2],666,8,1)
    send(streams[2],666,9,2,at=1)
    page.wait_for_timeout(150)
    for i,row in enumerate(rows): expect(row).to_have_attribute('title',re.compile(f'^{123+i}'))
    assert page.evaluate("tradeFixture.prices()")==baseline

    sockets[streams[1]][-1].close(code=1012,reason="fixture reconnect")
    page.wait_for_timeout(3100)
    assert len(sockets[streams[1]])==2
    send(streams[1],342,9,1)
    expect(rows[1]).to_have_attribute('title',re.compile('^342'))
    page.evaluate("tradeFixture.visibility(true)")
    assert page.evaluate("tradeFixture.subscribed()")==[]
    page.evaluate("tradeFixture.visibility(false)")
    page.wait_for_timeout(250)
    assert len(sockets[streams[0]])==2
    page.evaluate("tradeFixture.state.watchActiveId='b'; tradeFixture.renderWatchlist();")
    page.wait_for_timeout(250)
    assert page.evaluate("tradeFixture.subscribed()")==['ETHUSDT']
    send('ethusdt@trade',450,1,0)
    expect(page.locator("[data-wsym='ETHUSDT'] .wl-price")).to_have_attribute('title',re.compile('^450'))
    page.evaluate("tradeFixture.closeSidePanel()")
    page.wait_for_function("tradeFixture.subscribed().length===0")
    page.close()
    print(f"Watchlist trade stream verified at {width}px")

if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,args=['--no-sandbox'])
        for width in (1366,390): run(browser,width)


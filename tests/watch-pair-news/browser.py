"""Actual desktop/mobile watchlist entrypoint with deterministic source fixture."""
import os,re,time,datetime,urllib.parse
from pathlib import Path
from playwright.sync_api import expect,sync_playwright
URL=os.environ.get("PUSULA_TEST_URL","http://127.0.0.1:8789/")
html=(Path(__file__).resolve().parents[2]/"index.html").read_text()
marker="accountWorkspace.canApplyAutomatically(()=>"
assert html.count(marker)==1
html=html.replace(marker,"""
window.pairNewsFixture={state,openSideTab,renderWatchlist,setNews:rows=>{cachedNews=rows},selected:()=>curSym.s};
"""+marker)
def run(browser,width):
    page=browser.new_page(viewport={"width":width,"height":820},has_touch=width<768,is_mobile=width<768)
    requests=[]
    def route(r):
        u=r.request.url
        if u.startswith(URL):return r.continue_()
        if 'api.rss2json.com' in u and 'news.google.com' in urllib.parse.unquote(u):
            requests.append(urllib.parse.unquote(u))
            stamp=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M:%S')
            return r.fulfill(json={'status':'ok','items':[{'title':'Ethereum haber %d - Kaynak'%i,'pubDate':stamp,'link':'https://example.com/eth/%d'%i} for i in range(7)]+[{'title':'Bitcoin ilgisiz - Kaynak','pubDate':stamp,'link':'https://example.com/btc/irrelevant'}]})
        return r.abort()
    page.route("**/*",route)
    page.route(re.compile("^"+re.escape(URL)+r"(?:\?.*)?$"),lambda r:r.fulfill(status=200,content_type="text/html; charset=utf-8",body=html))
    page.route_web_socket("**/*",lambda ws:None)
    page.on("pageerror",lambda e:print("PAGE ERROR",str(e)))
    page.goto(URL,wait_until="domcontentloaded")
    page.wait_for_function("!!window.pairNewsFixture && !!window.PusulaPairNews")
    page.evaluate("""() => {
      const f=pairNewsFixture; f.state.favLists=[{id:'news-test',name:'Haber Testi',pairs:['BTCUSDT','ETHUSDT']}];
      f.state.watchActiveId='news-test';f.openSideTab('watch');
      f.setNews(Array.from({length:7},(_,i)=>({orig:'Bitcoin haber '+i,src:'Test',url:'https://example.com/btc/'+i,ts:Date.now()-i*1000})));
      f.renderWatchlist();
    }""")
    btc=page.locator("[data-wsym='BTCUSDT']")
    eth=page.locator("[data-wsym='ETHUSDT']")
    expect(btc).to_be_visible();expect(eth).to_be_visible();assert not requests
    before=page.evaluate("pairNewsFixture.selected()")
    if width>=768:btc.hover()
    btn=btc.locator("[data-watch-pair-news]");expect(btn).to_be_visible();btn.click()
    pop=page.locator("#wlDD[data-watch-card=pairnews]")
    expect(pop).to_be_visible();expect(pop.locator(".wl-pair-news-item")).to_have_count(5)
    assert not requests
    expect(pop.locator(".wl-pair-news-item").first).to_have_attribute("href","https://example.com/btc/0")
    assert page.evaluate("pairNewsFixture.selected()")==before
    expect(btc.locator("[data-remove-watch-pair]")).to_have_count(1)
    assert page.locator("[data-avwap-bot-pair]").count()==0
    assert page.evaluate("() => {const r=document.querySelector('#wlDD').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1}")
    pop.locator("[data-watch-action=close]").click();expect(pop).not_to_be_visible()
    if width>=768:eth.hover()
    eth.locator("[data-watch-pair-news]").click()
    expect(pop).to_contain_text("ETHUSDT")
    expect(pop.locator(".wl-pair-news-item")).to_have_count(5)
    assert len(requests)==1 and "Ethereum" in requests[0]
    assert all("Ethereum" in x for x in pop.locator(".wl-pair-news-title").all_text_contents())
    pop.locator("[data-watch-action=close]").click()
    if width>=768:eth.hover()
    eth.locator("[data-watch-pair-news]").click()
    expect(pop.locator(".wl-pair-news-item")).to_have_count(5);assert len(requests)==1
    pop.locator("[data-watch-action=close]").click();expect(pop).not_to_be_visible()
    assert page.evaluate("pairNewsFixture.state.favLists[0].pairs")==["BTCUSDT","ETHUSDT"]
    page.close();print("PASS watchlist scoped news and bounded on-demand request",width)
if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,args=['--no-sandbox'])
        for width in (1366,390,320):run(browser,width)
        browser.close()

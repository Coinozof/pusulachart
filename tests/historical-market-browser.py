"""ENDEKS groups use the existing watchlist UI on PC and phone."""
import os,re,time,json,urllib.parse
from pathlib import Path
from playwright.sync_api import expect,sync_playwright
URL=os.environ.get("PUSULA_TEST_URL","http://127.0.0.1:8789/")
html=(Path(__file__).resolve().parents[1]/"index.html").read_text()
marker="accountWorkspace.canApplyAutomatically(()=>"
assert html.count(marker)==1
html=html.replace(marker,"window.historyFixture={openSideTab,browseWatchMarket};\n"+marker)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,args=['--no-sandbox'])
 for width in (1366,390):
  page=b.new_page(viewport={"width":width,"height":820},has_touch=width<768,is_mobile=width<768)
  def route(r):
   u=r.request.url
   if u.startswith(URL):return r.continue_()
   if 'pusula-veri.coinozof.workers.dev/quotes?' in u:
    ids=urllib.parse.parse_qs(urllib.parse.urlsplit(u).query)['symbols'][0].split(',')
    now=int(time.time()*1000)
    return r.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},content_type='application/json',body=json.dumps({'quotes':[{'symbol':x,'price':17.25,'prevClose':16,'time':now,'volume':123} for x in ids]}))
   return r.abort()
  page.route("**/*",route)
  page.route(re.compile("^"+re.escape(URL)+r"(?:\?.*)?$"),lambda r:r.fulfill(status=200,content_type="text/html; charset=utf-8",body=html))
  page.route_web_socket("**/*",lambda ws:None)
  page.goto(URL,wait_until="domcontentloaded")
  page.wait_for_function("!!window.historyFixture")
  page.evaluate("()=>{historyFixture.openSideTab('watch');return historyFixture.browseWatchMarket('endeks');}")
  expect(page.locator('[data-group]').filter(has_text="Kripto · İlk 10")).to_have_count(1)
  page.locator('[data-group]').filter(has_text="Kripto · İlk 10").click()
  for s in ['BTC-USD','ETH-USD','FIGRHELOC-USD','HYPE32196-USD']:expect(page.locator('[data-wsym="'+s+'"]')).to_be_visible()
  expect(page.locator('[data-wsym]')).to_have_count(10)
  page.locator('[data-group]').filter(has_text="Bitcoin · Tarihsel arşiv").click()
  expect(page.locator('[data-wsym="BTCUSD-BITSTAMP"]')).to_be_visible()
  page.locator('[data-group]').filter(has_text="Asya").click()
  for s in ['N225','KOSPI','NIFTY50','TWII']:expect(page.locator('[data-wsym="'+s+'"]')).to_be_visible()
  page.locator('[data-group]').filter(has_text="Emtia").click()
  for s in ['XAUUSD','GC=F','CL=F','BZ=F']:expect(page.locator('[data-wsym="'+s+'"]')).to_be_visible()
  print('PASS ENDEKS major exchanges, commodities and 10 crypto USD references',width,flush=True)
  page.close()
 b.close()

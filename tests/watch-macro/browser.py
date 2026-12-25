"""Actual watch market category & favorite prices use the existing Worker, bounded batch."""
import os,re,time,json,urllib.parse
from pathlib import Path
from playwright.sync_api import expect,sync_playwright
URL=os.environ.get("PUSULA_TEST_URL","http://127.0.0.1:8789/")
html=(Path(__file__).resolve().parents[2]/"index.html").read_text()
marker="accountWorkspace.canApplyAutomatically(()=>"
assert html.count(marker)==1
html=html.replace(marker,"window.watchMacroFixture={state,openSideTab,renderWatchlist};\n"+marker)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,args=['--no-sandbox'])
 for width in (1366,390):
  page=b.new_page(viewport={"width":width,"height":820},has_touch=width<768,is_mobile=width<768)
  seen=[]
  def route(r):
   u=r.request.url
   if u.startswith(URL):return r.continue_()
   if 'pusula-veri.coinozof.workers.dev/quotes?' in u:
    ids=urllib.parse.parse_qs(urllib.parse.urlsplit(u).query)['symbols'][0].split(',')
    seen.append(ids); now=int(time.time()*1000)
    return r.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},content_type='application/json',body=json.dumps({'quotes':[{'symbol':x,'price':17.25,'prevClose':16,'time':now,'volume':123} for x in ids]}))
   return r.abort()
  page.route("**/*",route)
  page.route(re.compile("^"+re.escape(URL)+r"(?:\?.*)?$"),lambda r:r.fulfill(status=200,content_type="text/html; charset=utf-8",body=html))
  page.route_web_socket("**/*",lambda ws:None)
  page.goto(URL,wait_until="domcontentloaded")
  page.wait_for_function("!!window.watchMacroFixture && !!window.PusulaWatchMacro")
  page.evaluate("""()=>{const f=watchMacroFixture;f.state.favLists=[{id:'test',name:'Test',pairs:['BTCUSDT','VIX','TNX','DXY','TLT']}];f.state.watchActiveId='test';f.state.paused=false;f.openSideTab('watch');f.renderWatchlist();}""")
  expect(page.locator('[data-wsym="VIX"] .wl-stream-last')).to_contain_text('17,',timeout=45000)
  for s in ['TNX','DXY','TLT']:expect(page.locator('[data-wsym="'+s+'"] .wl-stream-last')).to_contain_text('17,',timeout=45000)
  if page.locator('[data-watch-market="makro"]').is_visible():
   page.locator('[data-watch-market="makro"]').click()
   expect(page.locator('[data-wsym="VIX"] .wl-stream-last')).to_contain_text('17,',timeout=45000)
   expect(page.locator('[data-wsym="TYX"] .wl-stream-last')).to_contain_text('17,',timeout=45000)
  page.locator('#wlPanelClose' if width<768 else '#sideToggle').click()
  expect(page.locator('#rightPanel')).not_to_be_visible()
  page.locator('#pcMarketAnalysisBtn').click()
  expect(page.locator('#pcMarketAnalysisPanel')).to_be_visible()
  page.locator('#pcPulseReviewBox summary').click()
  expect(page.locator('#pcPulseReview')).to_contain_text('ABD endeksleri')
  expect(page.locator('#pcPulseReview')).to_contain_text('ETF örneklemi')
  expect(page.locator('#pcPulseReview')).to_contain_text('Kripto ölçüm kapsamı')
  expect(page.locator('#pcPulseReview')).to_contain_text('DJI · 7,8125%',timeout=45000)
  assert seen and all(len(x)<=20 for x in seen) and all('BTCUSDT' not in x for x in seen)
  print('PASS existing worker fills macro/ETF lists, bounded scheduling',width,flush=True);page.close()
 b.close()

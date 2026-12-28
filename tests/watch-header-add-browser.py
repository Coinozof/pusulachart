"""New green Parite header plus must append to only the currently shown list."""
import os,re
from pathlib import Path
from playwright.sync_api import expect,sync_playwright
URL=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8789/')
html=(Path(__file__).resolve().parents[1]/'index.html').read_text()
marker='accountWorkspace.canApplyAutomatically(()=>'
assert html.count(marker)==1
html=html.replace(marker,"window.headerAddFixture={state,openSideTab,renderWatchlist,browseWatchMarket,canEditWatchFavorites};\n"+marker)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in (1366,390,320):
  page=b.new_page(viewport={'width':width,'height':820},has_touch=width<768,is_mobile=width<768)
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
  page.route(re.compile('^'+re.escape(URL)+r'(?:\?.*)?$'),lambda r:r.fulfill(status=200,content_type='text/html; charset=utf-8',body=html))
  page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL,wait_until='domcontentloaded')
  page.wait_for_function('window.headerAddFixture?.canEditWatchFavorites()')
  page.evaluate("""()=>{const f=headerAddFixture;f.state.favLists=[{id:'list-a',name:'A',pairs:['BTCUSDT']},{id:'list-b',name:'B',pairs:['ETHUSDT']}];f.state.watchActiveId='list-b';f.state.wlCols=['sym','price'];f.state.wlColumnOrder=['sym','price'];f.openSideTab('watch');f.renderWatchlist();}""")
  plus=page.locator('th[data-wcol=sym] [data-watch-header-add="list-b"]')
  expect(plus).to_be_visible()
  expect(plus).to_have_css('color','rgb(8, 156, 91)')
  expect(plus.locator('path')).to_have_css('stroke','rgb(8, 156, 91)')
  assert plus.locator('svg').count()==1
  plus.click();expect(page.locator('#wlDD')).to_be_visible()
  expect(page.locator('#wlRefTarget')).to_have_value('list-b')
  expect(page.locator('#wlRefSearch')).to_be_focused()
  assert page.evaluate("headerAddFixture.state.wlSort['list-b']||null") is None
  page.locator('#wlDD [data-watch-symbol=BNBUSDT]').click()
  expect(page.locator('[data-wsym=BNBUSDT]')).to_be_visible()
  assert page.evaluate('headerAddFixture.state.favLists.map(x=>x.pairs)')==[['BTCUSDT'],['ETHUSDT','BNBUSDT']]
  page.keyboard.press('Escape');expect(page.locator('#wlDD')).not_to_be_visible()
  assert page.evaluate('headerAddFixture.state.watchActiveId')=='list-b'
  assert page.evaluate("headerAddFixture.state.wlSort['list-b']||null") is None
  print('PASS green Parite + appends selected list and does not sort',width,flush=True)
  page.close()
 b.close()

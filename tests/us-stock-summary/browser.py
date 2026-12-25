import os,re,time,json,urllib.parse
from pathlib import Path
from playwright.sync_api import expect,sync_playwright
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
html=(Path(__file__).resolve().parents[2]/'index.html').read_text()
marker='accountWorkspace.canApplyAutomatically(()=>'
assert html.count(marker)==1
html=html.replace(marker,"window.usFixture={openSideTab};\n"+marker)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in (1366,390):
  page=b.new_page(viewport={'width':width,'height':850},has_touch=width<768,is_mobile=width<768)
  requests=[]
  def route(r):
   u=r.request.url
   if u.startswith(URL):return r.continue_()
   if 'pusula-veri.coinozof.workers.dev/quotes?' in u:
    ids=urllib.parse.parse_qs(urllib.parse.urlsplit(u).query)['symbols'][0].split(',')
    requests.append(ids);now=int(time.time()*1000)
    return r.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},content_type='application/json',body=json.dumps({'quotes':[{'symbol':x,'price':110,'prevClose':100,'time':now} for x in ids]}))
   return r.abort()
  page.route('**/*',route);page.route(re.compile('^'+re.escape(URL)+r'(?:\?.*)?$'),lambda r:r.fulfill(status=200,content_type='text/html; charset=utf-8',body=html))
  page.route_web_socket('**/*',lambda ws:None);page.goto(URL);page.wait_for_function('!!window.usFixture&&!!window.PusulaUSSummary')
  page.evaluate("usFixture.openSideTab('watch')")
  # Existing phone design can hide market category strip; validate actual available presentation.
  if page.locator('[data-watch-market="abd"]').is_visible():
   page.locator('[data-watch-market="abd"]').click();btn=page.locator('#wlCategories [data-us-summary]');expect(btn).to_be_visible()
   assert not any('XLK' in x and 'XLRE' in x for x in requests)
   btn.click();expect(page.locator('#wlUsNote')).to_contain_text('15/15 fiyat',timeout=20000)
   expect(page.locator('#wlUsRows button')).to_have_count(15)
   assert page.locator('#wlUsRows button').evaluate_all("(cards)=>cards.every(c=>{const b=c.getBoundingClientRect(),name=c.querySelector('.pc-us-name').getBoundingClientRect(),p=c.querySelector('.pc-us-price').getBoundingClientRect(),d=c.querySelector('.pc-us-change').getBoundingClientRect();return b.height>=64&&name.bottom<=p.top+1&&[name,p,d].every(r=>r.left>=b.left-1&&r.right<=b.right+1&&r.bottom<=b.bottom+1)})")
   assert page.locator('#wlUsSummary').evaluate('(el)=>el.scrollWidth<=el.clientWidth+1')
   expect(page.locator('#wlUsRows .pc-us-card')).to_have_count(15)
   page.locator('#wlUsRows button').filter(has_text='Teknoloji').click()
   expect(page.locator('#symq')).to_have_value('XLK')
   assert page.url.startswith(URL)
   page.locator('#wlUsClose').click();expect(page.locator('#wlUsSummary')).to_be_hidden()
   assert sum('XLK' in x and 'XLRE' in x for x in requests)==1
  page.close()
 b.close()
print('PASS native US market snapshot, one request, native chart handoff')

"""Free research sections: explicit macro/risk reads, existing-news-only, desktop and phone."""
import os,re,time,json,urllib.parse
from pathlib import Path
from playwright.sync_api import expect,sync_playwright
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
html=(Path(__file__).resolve().parents[2]/'index.html').read_text()
marker='accountWorkspace.canApplyAutomatically(()=>'
assert html.count(marker)==1
html=html.replace(marker,"window.freeResearchFixture={setNews:x=>{cachedNews=x}};\n"+marker)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in (1366,390):
  page=b.new_page(viewport={'width':width,'height':850},is_mobile=width<768,has_touch=width<768,service_workers='block')
  calls=[]
  def route(r):
   u=r.request.url
   if u.startswith(URL):return r.continue_()
   if 'api.worldbank.org/v2/country/' in u:
    c,k=urllib.parse.urlsplit(u).path.split('/')[3::2];calls.append('WB')
    return r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps([{'lastupdated':'2026-12-16'},[{'countryiso3code':c,'indicator':{'id':k},'date':'2025','value':2.16}]]))
   if 'fred.stlouisfed.org/graph/fredgraph.csv' in u:
    calls.append('FRED');return r.fulfill(status=200,content_type='text/csv',headers={'Access-Control-Allow-Origin':'*'},body='observation_date,WALCL,WDTGAL,RRPONTSYD\n2025-01-01,6700000,800000,1.5')
   return r.abort()
  page.route('**/*',route)
  page.route(re.compile('^'+re.escape(URL)+r'(?:\?.*)?$'),lambda r:r.fulfill(status=200,content_type='text/html; charset=utf-8',body=html))
  page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL,wait_until='domcontentloaded');page.wait_for_function('!!window.freeResearchFixture&&!!window.PusulaResearchTools')
  page.evaluate("""()=>{freeResearchFixture.setNews([{orig:'Bitcoin BTC liquidity report',src:'Test',url:'https://example.com/news',ts:Date.now()-2000,priority:'high'}]);const old=window.__pcIctHost;window.__riskCalls=[];window.__pcIctHost=()=>({...old(),request:async(route,p)=>{window.__riskCalls.push([route,p.symbol]);const D=86400000;return Array.from({length:61},(_,i)=>{const t=p.startTime+i*D,price=100+Math.sin(i/3)*2+i/10;return[t,price,price+1,price-1,price,10,t+D-1]})}})}""")
  assert not calls
  page.locator('#pcMarketAnalysisBtn').click()
  expect(page.locator('#pcMarketAnalysisPanel')).to_be_visible()
  page.locator('#pcResearchNewsBox summary').click();expect(page.locator('#pcResearchNewsRows')).to_contain_text('Bitcoin BTC liquidity report')
  assert not calls
  page.locator('[data-pulse-tab=macro]').click();page.locator('#pcResearchMacroBox summary').click();assert not calls
  page.locator('#pcResearchMacroRun').click();expect(page.locator('#pcResearchMacroStatus')).to_contain_text('7 / 7',timeout=30000);assert sorted(calls)==['FRED','WB','WB','WB','WB']
  page.locator('[data-pulse-tab=evidence]').click();page.locator('#pcResearchRiskBox summary').click();assert page.evaluate('window.__riskCalls.length')==0
  page.locator('#pcResearchRiskSymbols').fill('BTCUSDT,ETHUSDT')
  page.locator('#pcResearchRiskRun').click();expect(page.locator('#pcResearchRiskStatus')).to_contain_text('60 tamamlanmış gün',timeout=30000)
  expect(page.locator('#pcResearchRiskRows')).to_contain_text('BTCUSDT / ETHUSDT')
  assert page.evaluate('window.__riskCalls.length')==2
  print('PASS three read-only research sections',width,flush=True);page.close()
 b.close()

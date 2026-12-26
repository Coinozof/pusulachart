"""Local browser fixture; all public-source routes are mocked, no user data or orders."""
import os,json,time
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8796/')
engine=os.getenv('PUSULA_TEST_BROWSER','chromium')
with sync_playwright() as p:
 b=getattr(p,engine).launch(**({'executable_path':os.getenv('CHROMIUM') or None,'args':['--no-sandbox']} if engine=='chromium' else {}))
 for w in (320,390,1366):
  page=b.new_page(viewport={'width':w,'height':880},locale='tr-TR',service_workers='block',**({'is_mobile':w<768,'has_touch':w<768} if engine=='chromium' else {}))
  seen=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  t=int(time.time()*1000)
  row={'id':'legacy-a','source':'ai_sim','botTag':'ALFA BOT','sym':'ENAUSDT','side':'LONG','status':'closed','entry':100,'entryAt':t-3600000,'t':t-600000,'exit':95,'pnl':-10,'qty':2,'value':200,'riskCash':10,'quote':'USDT','account':1000}
  fixture=[row,{**row,'id':'legacy-b','entryAt':t-1800000,'t':t-1000,'pnl':-6,'value':300}]
  def route(r):
   u=r.request.url
   if u==URL:
    resp=r.fetch();html=resp.text()
    html=html.replace("function visibleBotTestRows() {","function visibleBotTestRows() { if(window.__financeRows)return window.__financeRows;",1)
    html=html.replace("    function renderFinancialReview(){","    window.__financeFixtures=()=>{window.__financeRows="+json.dumps(fixture)+";cachedNews=[{orig:'Test kaynaklı haber',src:'Test Haber',url:'https://example.com/article',ts:Date.now()-1000,priority:'high'}];calEvents=[{title:'Gerçek kaynaklı olay',cur:'USD',imp:'high',ts:Date.now()+60000,fc:'2%',prev:'1%'},{title:'Dinamik tahmin',cur:'USD',imp:'high',ts:Date.now()+60000,dynamicFallback:true}];calSource='Test Takvim';};\n    function renderFinancialReview(){",1)
    return r.fulfill(response=resp,body=html)
   if u.startswith(URL):return r.continue_()
   if 'pusula-veri.coinozof.workers.dev/quotes' in u and set(parse_qs(urlsplit(u).query).get('symbols',[''])[0].split(','))==set(['^GSPC','^NDX','^DJI','^RUT','XLK','XLF','XLV','XLE','XLY','XLP','XLI','XLB','XLU','XLRE','XLC']):
    seen.append(u);data={'quotes':[{'symbol':'XLK','price':101,'prevClose':100,'time':t-1000},{'symbol':'XLF','price':99,'prevClose':100,'time':t-1000}]}
    return r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps(data))
   return r.abort()
  page.route('**/*',route)
  if engine=='chromium':page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL)
  page.wait_for_function("typeof window.__financeFixtures==='function' && typeof window.PusulaFinancialReview==='object'")
  page.evaluate('window.__financeFixtures()')
  before=page.evaluate('JSON.stringify(window.__financeRows)')
  panel=page.locator('#pcMarketAnalysisPanel')
  page.locator('#pcMarketAnalysisBtn').click();expect(panel).to_be_visible()
  seen.clear();panel.locator('[data-pulse-tab=finance]').click()
  expect(panel.locator('#pcFinanceAudit')).to_contain_text('2 kapanan')
  expect(panel.locator('#pcFinanceAudit')).to_contain_text('-16,00')
  expect(panel.locator('#pcFinanceAudit')).to_contain_text('Komisyon eksik 2')
  panel.locator('#pcFinanceAudit details summary').first.click()
  expect(panel.locator('#pcFinanceAudit')).to_contain_text('2 kayıt')
  expect(panel.locator('#pcFinanceAudit')).to_contain_text('0,50x')
  expect(panel.locator('#pcFinanceBrief')).to_contain_text('Test kaynaklı haber')
  expect(panel.locator('#pcFinanceBrief')).to_contain_text('Gerçek kaynaklı olay')
  expect(panel.locator('#pcFinanceBrief')).not_to_contain_text('Dinamik tahmin')
  panel.locator('#pcFinanceRefresh').click();assert seen==[],seen
  assert before==page.evaluate('JSON.stringify(window.__financeRows)')
  panel.locator('[data-pulse-pane=finance] details').last.locator('summary').click()
  panel.locator('#pcFinanceUsRefresh').click()
  expect(panel.locator('#pcFinanceSectors')).to_contain_text('Teknoloji',timeout=30000)
  expect(panel.locator('#pcFinanceSectors')).to_contain_text('2/11')
  initial=len(seen);panel.locator('#pcFinanceUsRefresh').click()
  expect(panel.locator('#pcFinanceUsRefresh')).to_be_enabled();assert len(seen)==initial
  box=panel.bounding_box();assert box['x']>=0 and box['x']+box['width']<=w+1,(w,box)
  panel.locator('#pcMarketAnalysisClose').click();expect(panel).not_to_be_visible()
  assert not errors,errors
  print('PASS financial review read-only window, audit, market note, existing quote cache',engine,w,flush=True);page.close()
 b.close()

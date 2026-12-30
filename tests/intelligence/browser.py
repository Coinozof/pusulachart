import os, time, json, pathlib
from playwright.sync_api import sync_playwright
URL=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8876/')
with sync_playwright() as p:
 for browser_name in ('chromium',):
  browser=getattr(p,browser_name).launch(headless=True,executable_path=os.environ.get('CHROMIUM') or None)
  for width in (1366,390,320):
   page=browser.new_page(viewport={'width':width,'height':820},locale='tr-TR')
   page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
   page.route_web_socket('**/*',lambda ws:None)
   now=int(time.time()*1000)
   # Test the actual panel against legacy all-451, partial and complete snapshots.
   cutoff=now//86400000*86400000
   fixture=json.loads((pathlib.Path(__file__).resolve().parents[2]/'intelligence/snapshot.json').read_text())
   for r in fixture['pairs']:
    if r['preScore'] is not None:r['closedAt']=cutoff-86400000
   fixture['dailyRun']={'cutoff':cutoff,'finishedAt':now}
   fixture['market']['collection']={'cutoff':cutoff,'universe':0,'remaining':0,'errors':dict.fromkeys(('spot','usdm','coinm'),'HTTP Error 451')}
   if width!=1366:
    for r in fixture['pairs']:
     if r['preScore'] is not None:r['closedAt']=cutoff
    fixture['market']['collection']={'cutoff':cutoff,'universe':len(fixture['pairs']),'remaining':1 if width==390 else 0,'errors':{'coinm':'HTTP Error 451'} if width==390 else {}}
    fixture['dailyRun']['status']='PARTIAL' if width==390 else 'COMPLETED'
   page.route('**/intelligence/snapshot.json*',lambda r:r.fulfill(json=fixture))
   news_reads=[]
   page.route('**/api/world-news',lambda r:(news_reads.append(r.request.url),r.fulfill(json={'version':1,'checkedAt':now,'intervalSeconds':86400,'regions':['USA','EUR','JPN','GBR','GLOBAL'],'sources':[{'id':'fed','name':'Federal Reserve','region':'USA','url':'https://www.federalreserve.gov/feeds/press_all.xml','status':'RECEIVED','receivedAt':now}],'articles':[{'id':'news1','title':'FOMC statement fixture','source':'Federal Reserve','url':'https://www.federalreserve.gov/fixture','at':now,'timeKind':'published','important':True,'region':'USA','kind':'official'}]})))
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(URL,wait_until='load')
   ai=page.locator('#pcTradingAgentsBtn');world=page.locator('#pcWorldMonitorBtn')
   ai.wait_for(state='visible');world.wait_for(state='visible')
   assert ai.evaluate('e=>e.parentElement.id')==('workspaceRail' if width>767 else 'pcMobTopRight')
   assert world.evaluate('e=>e.parentElement.id')==('workspaceRail' if width>767 else 'pcMobTopRight')
   page.evaluate("()=>{window.__chartNode=document.querySelector('#cv');window.__localSentinel='unchanged'}")
   ai.click();d=page.locator('#pcIntel-agents')
   assert d.evaluate('e=>e.open')
   d.get_by_text('Parite kataloğu',exact=True).wait_for()
   assert d.locator('tbody tr').count()<=25
   old_count=sum(r['preScore'] is not None and r['closedAt']!=cutoff for r in fixture['pairs'])
   fresh_count=sum(r['preScore'] is not None and r['closedAt']==cutoff for r in fixture['pairs'])
   assert d.get_by_text('Bugünkü ön puan',exact=True).locator('..').locator('strong').inner_text()==str(fresh_count)
   assert d.get_by_text('Eski ön puan',exact=True).locator('..').locator('strong').inner_text()==str(old_count)
   assert d.get_by_text('BUGÜNKÜ TARAMA:',exact=False).inner_text().find('BAŞARISIZ' if width==1366 else 'KISMİ' if width==390 else 'TAMAMLANDI')!=-1
   if width in (1366,390):assert 'HTTP Error 451' in d.get_by_text('Kaynak erişimi veya veri eksikliği:',exact=False).inner_text()
   page.wait_for_function("()=>{const e=document.querySelector('#pcIntel-agents');const b=e.getBoundingClientRect();return Math.abs(b.width-innerWidth)<3 && Math.abs(b.height-innerHeight)<3}")
   shape=d.evaluate('e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,ww:innerWidth,wh:innerHeight})')
   assert abs(shape['w']-shape['ww'])<3 and abs(shape['h']-shape['wh'])<3,shape
   d.get_by_role('searchbox',name='Parite ara').fill('BTCUSDT')
   assert d.locator('tbody tr').count()>0
   d.get_by_role('button',name='BTCUSDT',exact=True).first.click()
   assert d.get_by_text('Ajan bekleniyor',exact=True).count()==1
   d.get_by_role('button',name='Dünya İstihbaratını Aç').click()
   w=page.locator('#pcIntel-world');assert w.evaluate('e=>e.open') and not d.evaluate('e=>e.open')
   w.locator('svg path').first.wait_for();assert w.locator('svg path').count()>150
   w.get_by_text('● Önemli · FOMC statement fixture',exact=True).wait_for()
   w.get_by_role('combobox',name='Haber bölgesi').select_option('JPN')
   assert w.get_by_text('Bu kaynakta haber bulunamadı.').count()==1
   w.get_by_role('combobox',name='Haber bölgesi').select_option('all')
   w.get_by_text('Günlük haber bildirimi (bu cihaz)',exact=True).click()
   assert w.locator('details[data-news-prefs] input[type=checkbox]').count()==5
   w.get_by_role('combobox',name='Harita göstergesi').select_option('inflation')
   w.get_by_role('button',name='← Grafiğe Dön').click()
   assert not w.evaluate('e=>e.open') and page.evaluate("window.__chartNode===document.querySelector('#cv')&&window.__localSentinel==='unchanged'")
   world.click();assert w.evaluate('e=>e.open');page.keyboard.press('Escape');assert not w.evaluate('e=>e.open')
   assert len(news_reads)==1,news_reads
   print('PASS full-screen research desks, source-backed map, pair filter, chart state return',width,flush=True)
   page.close()
  browser.close()

"""Exercise both real news entry points with local synthetic data only.
Optional preview directory contains screenshots, never real user/account data."""
import os, json, time, datetime, pathlib
from urllib.parse import urlsplit, unquote
from playwright.sync_api import expect, sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]
URL=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8794/')
assert urlsplit(URL).hostname in ('localhost','127.0.0.1','::1')
PREVIEWS=os.environ.get('PUSULA_NEWS_PREVIEW_DIR')
ENGINE=os.environ.get('PUSULA_BROWSER_ENGINE','chromium')
DEMO=os.environ.get('PUSULA_NEWS_DEMO')=='1'
WIDTHS=[int(v) for v in os.environ.get('PUSULA_WIDTHS','1366,390,320,430').split(',')]
day=86400000
def utcdate(t):
 return datetime.datetime.fromtimestamp(t/1000,datetime.timezone.utc).strftime('%Y-%m-%d %H:%M:%S')
def run(browser,width):
 mobile=width<768
 now=int(time.time()*1000)
 page=browser.new_page(viewport={'width':width,'height':900 if not mobile else 844},device_scale_factor=2 if PREVIEWS else 1,has_touch=mobile,is_mobile=mobile,locale='tr-TR',timezone_id='Europe/Istanbul',reduced_motion='reduce',service_workers='block')
 page.set_default_timeout(12000)
 snapshot=json.loads((ROOT/'intelligence/snapshot.json').read_text())
 world_ok=False;media_ok=True;news_reads=[];world_reads=[];errors=[];other_outbound=[]
 # These are explicitly synthetic headlines. Actual checked-in public official
 # headlines are separately checked on the fallback path, not timestamped anew.
 samples=[
  ('Bitcoin rallied 5%','Bitcoin and Ethereum market gains.',now-60000,'positive'),
  ('Ethereum prices fell','Crypto prices declined.',now-120000,'negative'),
  ('Kripto piyasası yatay seyretti','Kripto fiyatları değişmedi.',now-180000,'neutral'),
  ('Bitcoin ETF approval delayed','ETF decision postponed.',now-240000,'uncertain'),
  ('BTC ETFs report inflows','Annual net outflows continued.',now-300000,'uncertain'),
  ('Bitcoin prices rose yesterday','Bitcoin gains.',now-2*day,'stale'),
 ]
 if DEMO:
  samples=[
   ('Bitcoin fiyatı %5 yükseldi','Bitcoin ve Ethereum fiyatlarında artış.',now-60000,'positive'),
   ('Ethereum fiyatı düştü','Kripto fiyatları geriledi.',now-120000,'negative'),
   ('Kripto piyasası yatay seyretti','Kripto fiyatları değişmedi.',now-180000,'neutral'),
   ('Bitcoin ETF onayı ertelendi','ETF onayı ertelendi.',now-240000,'uncertain'),
   ('BTC ETF fonlarında giriş ve çıkış','Net fon girişi; önceki dönemde net fon çıkışı.',now-300000,'uncertain'),
   ('Bitcoin fiyatı önceki gün yükseldi','Bitcoin fiyatları yükseldi.',now-2*day,'stale')
  ]
 source_name='Örnek kaynak' if DEMO else 'CoinDesk'
 def rss():
  items=[]
  for i,(title,description,stamp,key) in enumerate(samples):
   items.append({'title':title,'description':description,'link':f'https://example.invalid/news/{i}','pubDate':utcdate(stamp)})
  items.append({'title':'Bitcoin security news <img src=x onerror=alert(1)>','description':'<svg onload=alert(1)>', 'link':'javascript:alert(1)','pubDate':utcdate(now-360000)})
  return {'status':'ok','items':items}
 def world_payload():
  articles=[{'id':f'synthetic-{i}','title':t,'description':d,'at':stamp,'url':f'https://example.invalid/official/{i}','source':'Sahte test kaynağı A','sourceId':'fixture-a','region':'USA','timeKind':'published','kind':'official','important':False} for i,(t,d,stamp,k) in enumerate(samples)]
  articles.append({'id':'failed-source','title':'Bitcoin rallied sharply','source':'Sahte test kaynağı B','sourceId':'fixture-b','region':'JPN','at':now-60000,'url':'https://example.invalid/failed','timeKind':'published','kind':'media'})
  # One source returned current data, one retained old data after access failed.
  sources=[{'id':'fixture-a','name':'Sahte test kaynağı A','region':'USA','url':'https://example.invalid/feed/a','status':'RECEIVED','receivedAt':now},
           {'id':'fixture-b','name':'Sahte test kaynağı B','region':'JPN','url':'https://example.invalid/feed/b','status':'UNAVAILABLE','receivedAt':now-day,'error':'HTTP 503'}]
  return {'version':1,'checkedAt':now,'articles':articles,'sources':sources,'regions':['USA','JPN'],'intervalSeconds':86400}
 def route(r):
  u=r.request.url;host=urlsplit(u).hostname
  if '/api/world-news' in u:
   world_reads.append(u)
   return r.fulfill(json=world_payload()) if world_ok else r.fulfill(status=503,body='fixture inaccessible')
  if '/intelligence/snapshot.json' in u:return r.fulfill(json=snapshot)
  if host=='api.rss2json.com':
   news_reads.append(u)
   if 'www.coindesk.com' in unquote(u) and media_ok and not DEMO:return r.fulfill(json=rss(),headers={'Access-Control-Allow-Origin':'*'})
   return r.fulfill(json={'status':'error'},headers={'Access-Control-Allow-Origin':'*'})
  if 'min-api.cryptocompare.com' in u:
   news_reads.append(u)
   rows=[{'title':x['title'],'body':x['description'],'url':x['link'],'published_on':int(datetime.datetime.strptime(x['pubDate'],'%Y-%m-%d %H:%M:%S').replace(tzinfo=datetime.timezone.utc).timestamp()),'source_info':{'name':source_name}} for x in rss()['items']] if DEMO and media_ok else []
   return r.fulfill(json={'Data':rows},headers={'Access-Control-Allow-Origin':'*'})
  if 'news.treeofalpha.com' in u:return r.fulfill(json=[],headers={'Access-Control-Allow-Origin':'*'})
  if u.startswith(URL):return r.continue_()
  other_outbound.append(u);return r.abort()
 page.route('**/*',route);page.route_web_socket('**/*',lambda ws:None)
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(URL+('?mobile-ring=1' if mobile else ''),wait_until='domcontentloaded')
 page.wait_for_function('window.PusulaNewsSentiment && document.querySelector("#pcWorldMonitorBtn")')
 page.evaluate("applyTheme('glass-neutral-clear',false)")
 def tap(e):
  expect(e).to_be_visible()
  if mobile:e.tap()
  else:e.click()
 def open_flow(item):
  tap(page.locator('#pcMobRingLaunch'))
  tap(page.locator('#pcMobRingDialog [data-ring-group=flow]'))
  tap(page.locator('#pcMobRingDialog [data-ring-action='+item+']'))
 def fit(container):
  assert container.evaluate("""e=>Array.from(e.querySelectorAll('.pc-news-sentiment,.pc-news-tone,.pc-news-tone-reason')).every(n=>n.clientWidth===0||n.scrollWidth<=n.clientWidth+2)"""),(ENGINE,width)
 def contrast(container):
  ratios=container.locator('.pc-news-tone').evaluate_all(r"""els=>{
    const lum=c=>{const ch=c.match(/[\d.]+/g).slice(0,3).map(v=>Number(v)/255).map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*ch[0]+.7152*ch[1]+.0722*ch[2]};
    return els.map(e=>{const s=getComputedStyle(e),a=lum(s.webkitTextFillColor||s.color),b=lum(s.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)});
  }""")
  assert ratios and min(ratios)>=4.5,(ENGINE,width,ratios)
 def preview(e,name):
  if not PREVIEWS or width not in (390,1366):return
  e.scroll_into_view_if_needed()
  b=e.bounding_box();assert b
  # Actual visible panel; ensure capture fits viewport without horizontal clipping.
  clip={'x':max(0,b['x']),'y':max(0,b['y']),'width':min(width-b['x'],b['width']),'height':min(page.viewport_size['height']-max(0,b['y']),b['height'])}
  if clip['height']>30:
   page.screenshot(path=str(pathlib.Path(PREVIEWS)/f'{ENGINE}-{width}-{name}.png'),clip=clip,animations='disabled')
 if mobile:open_flow('news')
 else:tap(page.locator('#btnNews'))
 news=page.locator('#newsList');summary=news.locator('.pc-news-sentiment')
 expect(summary).to_be_visible()
 expect(news.locator(':scope > a')).to_have_count(len(samples)+1)
 for title,d,stamp,key in samples:
  row=news.locator(':scope > a').filter(has_text=title)
  expect(row).to_have_count(1)
  expect(row.locator('.pc-news-tone')).to_have_attribute('data-tone',key)
  expect(row).to_contain_text(source_name)
  expect(row).to_have_attribute('href',f'https://example.invalid/news/{samples.index((title,d,stamp,key))}')
 expect(summary).to_contain_text('3 değerlendirildi')
 expect(summary).to_contain_text('1 eski/eksik')
 expect(summary).to_contain_text('Olumlu 1')
 expect(summary).to_contain_text('Olumsuz 1')
 expect(summary).to_contain_text('Nötr 1')
 expect(summary).to_contain_text('Belirsiz 3')
 assert news.locator(':scope > a').filter(has_text='Bitcoin security news').get_attribute('href') is None
 assert news.locator('svg[onload],img[onerror],a[href^="javascript:"]').count()==0
 reads=len(news_reads)
 page.locator('#newsFiltSel').select_option('macro')
 expect(summary).to_contain_text('0 değerlendirildi')
 assert len(news_reads)==reads # Filtering adds no network query.
 page.locator('#newsFiltSel').select_option('all')
 fit(news);contrast(news)
 page.evaluate("applyTheme('neo-black',false)");fit(news);contrast(news)
 page.evaluate("applyTheme('glass-neutral-clear',false)")
 preview(page.locator('#card-news'),'haberler-demo' if DEMO else 'haberler-synthetic')
 media_ok=False;tap(page.locator('#newsRefBtn'))
 expect(summary).to_contain_text('0 değerlendirildi')
 expect(news.locator(':scope > a')).to_have_count(len(samples)+1)
 expect(summary).to_contain_text('7 eski/eksik')
 expect(news.locator(':scope > a .pc-news-tone[data-tone=stale]')).to_have_count(7)
 # The intelligence button stays in actual flow/side entry point. Close the
 # existing side panel before tapping the wheel on a handset.
 if mobile:
  # Right-panel mobile close button can vary by layout; this is the same
  # public chart shell action used by the side close toolbar.
  close=page.locator('#rightPanel .mobile-panel-close').first
  if close.is_visible():close.tap()
  elif page.locator('#pcMobRingLaunch').is_visible():pass
  else:page.keyboard.press('Escape')
  open_flow('world')
 else:tap(page.locator('#pcWorldMonitorBtn'))
 world=page.locator('#pcIntel-world')
 expect(world).to_be_visible()
 expect(world.locator('.id-news').first).to_be_visible()
 ws=world.locator('.pc-news-sentiment')
 expect(ws).to_contain_text('0 değerlendirildi') # real existing snapshot, no current source
 assert world.locator('.id-news').count()==len(snapshot['world']['news'])
 assert world.locator('.id-news .pc-news-tone[data-tone=stale]').count()==len(snapshot['world']['news'])
 fit(world)
 if PREVIEWS and width==390:
  ws.scroll_into_view_if_needed();preview(ws,'world-existing-public-stale')
 world_ok=True;tap(world.get_by_role('button',name='Haberleri yenile',exact=True))
 expect(ws).to_contain_text('3 değerlendirildi')
 expect(world.locator('.id-news')).to_have_count(len(samples)+1)
 expect(ws).to_contain_text('2 eski/eksik')
 for title,d,stamp,key in samples:
  row=world.locator('.id-news').filter(has_text=title)
  expect(row).to_have_count(1);expect(row.locator('.pc-news-tone')).to_have_attribute('data-tone',key)
 expect(world.locator('.id-news').filter(has_text='Bitcoin rallied sharply').locator('.pc-news-tone')).to_have_attribute('data-tone','stale')
 check_reads=len(world_reads)
 world.get_by_role('combobox',name='Haber bölgesi').select_option('JPN')
 expect(ws).to_contain_text('0 değerlendirildi')
 expect(world.locator('.id-news')).to_have_count(1)
 assert len(world_reads)==check_reads
 world.get_by_role('combobox',name='Haber bölgesi').select_option('all')
 fit(world);contrast(world)
 page.evaluate("applyTheme('neo-black',false)");fit(world);contrast(world)
 page.evaluate("applyTheme('glass-neutral-clear',false)")
 # Capture the news section with sentiment summary brought into the visible area.
 ws.scroll_into_view_if_needed()
 if PREVIEWS and width in (390,1366):
  page.evaluate("""()=>{const w=document.querySelector('#pcIntel-world'),s=w.querySelector('.pc-news-sentiment');w.scrollTop+=s.getBoundingClientRect().top-w.getBoundingClientRect().top-100;}""")
  # Include article rows beneath the summary, not just the summary document.
  b=ws.bounding_box();assert b
  y=max(0,b['y']-15);x=max(0,b['x']-5)
  page.screenshot(path=str(pathlib.Path(PREVIEWS)/(f'{ENGINE}-{width}-world-demo.png' if DEMO else f'{ENGINE}-{width}-world-synthetic.png')),clip={'x':x,'y':y,'width':min(width-x,b['width']+10),'height':min(page.viewport_size['height']-y,680)},animations='disabled')
 world.get_by_role('button',name='← Grafiğe Dön').click()
 assert not world.evaluate('e=>e.open')
 assert not any('marketaux' in u or 'tradingmcp' in u for u in other_outbound),other_outbound
 assert not errors,errors
 print('PASS',ENGINE,width,'Haberler + Dünya, 24h source freshness, link, filters, existing public fallback, no extra provider',flush=True)
 page.close()

if __name__=='__main__':
 with sync_playwright() as p:
  kwargs={'headless':True}
  if ENGINE=='chromium':
   kwargs.update(executable_path=os.environ.get('CHROMIUM') or None,args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
  browser=getattr(p,ENGINE).launch(**kwargs)
  for width in WIDTHS:run(browser,width)
  browser.close()

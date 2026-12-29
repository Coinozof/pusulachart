"""CUM independent indicator through actual library and chart renderer."""
import os,json,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8794/')
data=json.loads((Path(__file__).parent/'rev-czf-btc-usdm-daily-2022-2026.json').read_text())[-400:]
day=86400000
shift=(int(time.time()*1000)//day-2)*day-data[-1][0]
rows=[[t+shift,str(o),str(h),str(l),str(c),str(v),t+shift+day-1,str(c*v),42,"0","0","0"] for t,o,h,l,c,v in data]
fixture=[dict(t=t+shift,o=o,h=h,l=l,c=c,v=v,closeTime=t+shift+day,confirmed=True) for t,o,h,l,c,v in data]
with sync_playwright() as p:
 engine=os.getenv('PUSULA_BROWSER_ENGINE','chromium')
 browser=getattr(p,engine).launch(**({'executable_path':os.environ['CHROMIUM'],'args':['--no-sandbox']} if engine=='chromium' and os.getenv('CHROMIUM') else {}))
 for width in ([320,390,430] if engine=='webkit' else [1366,390]):
  page=browser.new_page(viewport={'width':width,'height':900},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.add_init_script("""window.cumDrawn=new Set();const fill=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(value,...args){if(['LONG','SHORT','%50','ÇIKIŞ','ÇIKIŞ %100','LONG EKLE','SHORT EKLE'].includes(String(value)))window.cumDrawn.add(String(value));return fill.call(this,value,...args)};""")
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith((URL,'blob:')) else r.abort())
  page.route('**/fapi/v1/klines?**',lambda r:r.fulfill(json=rows,headers={'access-control-allow-origin':'*'}))
  page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL+'?symbol=BTCUSDT.P&tf=1G',wait_until='load')
  expect(page.locator('#cv')).to_be_visible()
  page.locator('#openIndModalBtn').evaluate('el=>el.click()')
  page.wait_for_selector('#libModal:not(.hidden)')
  page.locator('#libQ').fill('CUM - HH LL')
  item=page.locator('[data-id=p_cum_hhll_test] .lib-nm')
  expect(item).to_be_visible();item.click();expect(item).to_have_attribute('aria-pressed','true')
  page.locator('#libClose').click()
  page.wait_for_function("cumDrawn.size>0",timeout=20000)
  result=page.evaluate("""rows=>{const item=PINE_CATALOG.find(x=>x.id==='p_cum_hhll_test');const z=PusulaPine.run(item.code,rows,{tf:'D',lastConfirmed:true});const a=Object.fromEntries(z.plots.map(p=>[p.title,p.v]));return{err:z.err,lines:['SHORT takip','LONG takip','SHORT takip 3','LONG takip 3'].map(k=>a[k].filter(Number.isFinite).length),entries:a['Giriş olayı'].filter(x=>x!==0).length,marks:[...cumDrawn]}}""",fixture)
  assert result['err'] is None and all(x>0 for x in result['lines']) and result['entries']>0 and result['marks'],result
  assert not errors,errors
  print(engine,width,'PASS CUM library selection and chart markers',result,flush=True)
  page.close()
 browser.close()

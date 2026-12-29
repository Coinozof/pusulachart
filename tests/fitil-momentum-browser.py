"""Fitil Momentum independent catalog and actual chart paint on desktop and iPhone."""
import os,json,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8794/')
data=json.loads((Path(__file__).parent/'rev-czf-btc-usdm-daily-2022-2026.json').read_text())[-220:]
day=86400000
shift=(int(time.time()*1000)//day-2)*day-data[-1][0]
rows=[[t+shift,str(o),str(h),str(l),str(c),str(v),t+shift+day-1,str(c*v),42,"0","0","0"] for t,o,h,l,c,v in data]
fixture=[dict(t=t+shift,o=o,h=h,l=l,c=c,v=v,closeTime=t+shift+day,confirmed=True) for t,o,h,l,c,v in data]
with sync_playwright() as p:
 engine=os.getenv('PUSULA_BROWSER_ENGINE','chromium')
 browser=getattr(p,engine).launch(**({'executable_path':os.environ['CHROMIUM'],'args':['--no-sandbox']} if engine=='chromium' and os.getenv('CHROMIUM') else {}))
 for width in ([390,320,430] if engine=='webkit' else [1366,320,390,430]):
  page=browser.new_page(viewport={'width':width,'height':900},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.add_init_script("""window.fitilDrawn=new Set();const fill=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(value,...args){if(/^%\\d+(?:\\.\\d+)?$/.test(String(value))&&['#b91c1c','#047857','rgb(185, 28, 28)','rgb(4, 120, 87)'].includes(String(this.fillStyle).toLowerCase()))window.fitilDrawn.add(String(value));return fill.call(this,value,...args)};""")
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith((URL,'blob:')) else r.abort())
  page.route('**/fapi/v1/klines?**',lambda r:r.fulfill(json=rows,headers={'access-control-allow-origin':'*'}))
  page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL+'?symbol=BTCUSDT.P&tf=1G',wait_until='load')
  expect(page.locator('#cv')).to_be_visible()
  page.locator('#openIndModalBtn').evaluate('el=>el.click()')
  page.wait_for_selector('#libModal:not(.hidden)')
  page.locator('#libQ').fill('Fitil Momentum')
  item=page.locator('[data-id=p_fitil_momentum] .lib-nm')
  expect(item).to_be_visible();item.click();expect(item).to_have_attribute('aria-pressed','true')
  page.locator('#libClose').click()
  # Verify on the chart's own canvas, not a separate demonstration pane.
  try:
   page.wait_for_function("fitilDrawn.size>2",timeout=20000)
  except Exception:
   print('Fitil chart diagnostic',width,page.evaluate("()=>({labels:[...fitilDrawn],orbs:[...document.querySelectorAll('.ind-orb')].map(x=>x.textContent),errors:[]})"),errors,flush=True)
   raise
  # Also verify the actual engine and painter's coordinates against closed fixture candles.
  result=page.evaluate("""rows=>{const item=PINE_CATALOG.find(x=>x.id==='p_fitil_momentum');const result=PusulaPine.run(item.code,rows,{tf:'D',lastConfirmed:true});const labels=result.labels.filter(x=>!x.d);const start=rows.length-12;const ctx=document.createElement('canvas').getContext('2d'),marks=[];ctx.fillText=(text,x,y)=>marks.push({text,x,y});const xOf=i=>40+(i-start)*52,y=v=>450-v/200;PinePaint(ctx,result,{bars:rows,xOf,y,i0:start,i1:rows.length-1,bw:32,pw:640,top:0,bottom:650,mode:'main'});const oriented=labels.filter(l=>l.x>=start).every(l=>marks.some(m=>m.text===l.text&&m.x===xOf(l.x)&&(l.yloc==='abovebar'?m.y<y(l.y):m.y>y(l.y))));return {oriented,err:result.err,labels:labels.length,refs:labels.filter(x=>x.text.startsWith('R ')).length,unique:new Set(labels.map(x=>x.x)).size,signals:result.sigs.length,side:[...new Set(labels.map(x=>x.yloc))]}}""",fixture)
  assert result['err'] is None and result['labels']>100 and result['refs']>0 and result['unique']==result['labels'] and result['signals']==0 and len(result['side'])==2 and result['oriented'],result
  assert not errors,errors
  print(engine,width,'PASS',result,flush=True)
  page.close()
 browser.close()

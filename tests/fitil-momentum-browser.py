"""Fitil Momentum independent catalog/UI, desktop and phone; no real orders."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8794/')
data=json.loads((Path(__file__).parent/'rev-czf-btc-usdm-daily-2022-2026.json').read_text())[-220:]
fixture=[dict(t=t,o=o,h=h,l=l,c=c,v=v,closeTime=t+86400000,confirmed=True) for t,o,h,l,c,v in data]
with sync_playwright() as p:
 engine=os.getenv('PUSULA_BROWSER_ENGINE','chromium')
 browser=getattr(p,engine).launch(**({'executable_path':os.environ['CHROMIUM'],'args':['--no-sandbox']} if engine=='chromium' and os.getenv('CHROMIUM') else {}))
 for width in ([390,320,430] if engine=='webkit' else [1366,320,390,430]):
  page=browser.new_page(viewport={'width':width,'height':900},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith((URL,'blob:')) else r.abort())
  page.route_web_socket('**/*',lambda ws:None)
  page.add_init_script("""localStorage.setItem('pusula_terminal_v5',JSON.stringify({symKey:'BTCUSDT.P',tfKey:'1g',sideOpen:false,ind:{czf:false,arsiMtf:false},lib:{act:[],user:[]}}));""")
  page.goto(URL,wait_until='domcontentloaded')
  page.wait_for_function("typeof openLib==='function' && typeof pineRunInst==='function'",timeout=30000)
  page.evaluate("openLib()")
  page.locator('#libQ').fill('Fitil Momentum')
  item=page.locator('[data-id=p_fitil_momentum] .lib-nm')
  expect(item).to_be_visible();item.click();expect(item).to_have_attribute('aria-pressed','true')
  page.locator('#libClose').click()
  result=page.evaluate("""rows=>{const inst=state.lib.act.find(x=>x.id==='p_fitil_momentum');const item=libraryItem(inst.id);const result=PusulaPine.run(item.code,rows,{tf:'D',lastConfirmed:true});const labels=result.labels.filter(x=>!x.d);const start=rows.length-12;const ctx=document.createElement('canvas').getContext('2d'),marks=[];ctx.fillText=(text,x,y)=>marks.push({text,x,y});const xOf=i=>40+(i-start)*52,y=v=>450-v/200;PinePaint(ctx,result,{bars:rows,xOf,y,i0:start,i1:rows.length-1,bw:32,pw:640,top:0,bottom:650,mode:'main'});const oriented=labels.filter(l=>l.x>=start).every(l=>marks.some(m=>m.text===l.text&&m.x===xOf(l.x)&&(l.yloc==='abovebar'?m.y<y(l.y):m.y>y(l.y))));return {oriented,err:result.err,labels:labels.length,refs:labels.filter(x=>x.text.startsWith('R ')).length,unique:new Set(labels.map(x=>x.x)).size,colors:[...new Set(labels.map(x=>x.textcolor))],signals:result.sigs.length,side:[...new Set(labels.map(x=>x.yloc))]}}""",fixture)
  assert result['err'] is None and result['labels']>100 and result['refs']>0 and result['unique']==result['labels'] and result['signals']==0 and len(result['side'])==2 and result['oriented'],result
  page.evaluate("sched()");page.wait_for_timeout(150)
  assert not errors,errors
  print(width,result,flush=True)
  page.close()
 browser.close()

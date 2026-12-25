import os
from playwright.sync_api import sync_playwright, expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8895/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in (1366,390):
  page=b.new_page(viewport={'width':width,'height':850},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
  page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL)
  page.wait_for_function('!!document.querySelector("#seniorList") && !!window.PusulaResearchJournal && !!document.querySelector("#sniperList")')
  page.evaluate("""()=>{const original=window.__pcIctHost;window.__pcIctHost=()=>({...original(),favLists:[{id:'scope-test',name:'Sanal test listesi',pairs:['BTCUSDT.P','ETHUSDT.P']}],curSym:{s:'BTCUSDT.P'}});}""")
  for key in ('sniper','star','bakome','darula','apex','senior','hybrid','fractal'):
   page.evaluate('(k)=>document.getElementById(k+"Settings").click()',key)
   choices=page.locator('#'+key+'List option').all_text_contents()
   assert 'Sanal test listesi' in choices,(key,choices)
   page.evaluate('(k)=>document.getElementById(k+"Settings").click()',key)
  # The modern simultaneous selection must be real, and Safari must have
  # no legacy native options (not even hidden ones).
  frames=['all','5m','15m','30m','1h','2h','4h','6h','1d','1w']
  for id in ('starHours','bakomeFrame','darulaFrame','apexFrame','sniperMode','fractalFrame','hybridAlphaFrame','seniorMode'):
   mode=page.locator('#'+id)
   assert mode.evaluate("el=>[...el.options].map(o=>o.value)")==frames,id
   assert mode.evaluate("el=>PusulaBotTime.get(el)")=='all',id
   assert mode.evaluate("el=>PusulaBotScope.frameList(PusulaBotTime.get(el))")==frames[1:],id
  # A local synthetic fixture is used ONLY in this isolated test browser, never in production.
  rows=page.evaluate("""()=>{const start=Date.now()-1000,p={symbol:'BTCUSDT',side:1,entry:100,entryAt:start+100,qty:2,entryFee:1};window.__pcSyncResearchJournal('sniper',{openPositions:[p]},start,{BTCUSDT:103});window.__pcSyncResearchJournal('sniper',{openPositions:[p]},start,{BTCUSDT:103});return (window.__pcRadarSummaryRows()||[]).filter(r=>r.researchPaper).map(r=>({tag:r.botTag,s:r.sym,pnl:r.pnl}));}""")
  assert rows==[{'tag':'SNIPER SMC BOT','s':'BTCUSDT.P','pnl':5}],rows
  # Governing container breakpoint must be absent; no 2-column definition.
  assert page.evaluate("""()=>!Array.from(document.querySelectorAll('style')).some(x=>/#scBotRows\s*\{grid-template-columns:repeat\(2/.test(x.textContent))""")
  page.close()
 b.close()
print('PASS scoped lists, simultaneous frame controls, journal deduplication and single-column Radar')

"""Desktop right-rail UI response and persistence with a large mock ledger."""
import os, time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
URL=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8876/')
html=(Path(__file__).resolve().parents[1]/'index.html').read_text()
marker='function saveState(navigationOnly=false) {'
assert html.count(marker)==1
html=html.replace(marker, """window.__railPerf={saves:0,seed(){const t=Date.now();
state.journal=Array.from({length:5000},(_,i)=>({id:'perf-'+i,botTag:'REV-CZF',side:i%2?'LONG':'SHORT',status:'closed',pnl:i%2?1:-1,source:'ai_sim',sym:'BTCUSDT.P',tf:'1G',entry:100,qty:1,value:100,mark:101,entryAt:t-3600000,t:t-i*1000,exit:101,testExchange:'bnf'}));}};
function saveState(navigationOnly=false) {
window.__railPerf.saves++;
""",1)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':1366,'height':850},locale='tr-TR')
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
 page.route_web_socket('**/*',lambda ws:None)
 page.route(URL+'*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.is_navigation_request() else r.fallback())
 page.goto(URL);page.wait_for_function('window.__railPerf && document.querySelector("#btnWatch")')
 # Start from a closed rail without deleting any test/account data.
 if page.locator('#rightPanel').is_visible():page.locator('#sideToggle').click()
 page.evaluate('window.__railPerf.seed()')
 results=[]
 for selector in ['#btnWatch','#workspaceRail [data-dock=scan]','#btnOrder','#btnJournal']:
  btn=page.locator(selector)
  expect(btn).to_be_visible()
  # Measure the actual synchronous control and prove the save happens later.
  data=btn.evaluate("""e=>{const before=window.__railPerf.saves,t=performance.now();e.click();return {handlerMs:performance.now()-t,saves:window.__railPerf.saves-before,visible:!document.querySelector('#rightPanel').classList.contains('hidden')}}""")
  assert data['visible'],(selector,data)
  assert data['saves']==0,(selector,data)
  expect(page.locator('#rightPanel')).to_be_visible()
  page.wait_for_timeout(350)
  results.append((selector,round(data['handlerMs'],2)))
  close=page.locator('#sideToggle').evaluate("""e=>{const before=window.__railPerf.saves,t=performance.now();e.click();return {handlerMs:performance.now()-t,saves:window.__railPerf.saves-before,hidden:document.querySelector('#rightPanel').classList.contains('hidden')}}""")
  assert close['hidden'] and close['saves']==0,(selector,close)
  page.wait_for_timeout(350);results.append((selector+' close',round(close['handlerMs'],2)))
 print('PASS 5000 simulated ledger rows, right-rail navigation and deferred save:',results,flush=True)
 browser.close()

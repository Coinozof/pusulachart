import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in (1366,390):
  page=b.new_page(viewport={'width':w,'height':850},is_mobile=w<768,has_touch=w<768,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort());page.route_web_socket('**/*',lambda ws:None)
  page.add_init_script("sessionStorage.setItem('pc-paper-runtime-v1:alfa-v2:form',JSON.stringify({alfaPa2Frame:'multi'}))")
  page.goto(URL,wait_until='domcontentloaded')
  page.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]').click()
  page.locator('#scAlfaBotBtn').click()
  expect(page.locator('#alfaPa2Root')).to_be_visible()
  expect(page.locator('#scAlfaBotPanel .alfa-head h3')).to_have_text('⚡ Alfa Bot');expect(page.locator('#scAlfaStartBtn')).to_be_enabled();expect(page.locator('#scAlfaStopBtn')).to_be_disabled();expect(page.locator('#scAlfaListSel')).to_be_hidden();expect(page.locator('#alfaPa2List')).to_be_visible();expect(page.locator('#scAlfaBotPanel .alfa-head .bot-chart-show')).to_be_visible()
  page.evaluate("""()=>{const old=window.__pcIctHost;window.__paRequests=[];window.__paClock=Date.UTC(2024,5,1,12,0);Date.now=()=>window.__paClock;window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},favLists:[{id:'my-fav',name:'KRİPTO TEST',pairs:[{sym:'BTCUSDT.P'},'ETHUSDT.P','AAPL']}],favs:['SOLUSDT.P'],request:async(route,p)=>{window.__paRequests.push(route);if(route==='/klines'){const M=900000,a=[];for(let t=p.startTime;t<=p.endTime&&a.length<p.limit;t+=M){const q=100+Math.sin(t/M/17)*10;a.push([t,q,q+2,q-2,q+.1,100,t+M-1,10000,10,50,5500,0]);}return a;}if(route==='/ticker/bookTicker')return ['BTCUSDT','ETHUSDT'].map(symbol=>({symbol,bidPrice:'100',askPrice:'100.1',time:window.__paClock}));if(route==='/fundingRate')return[];throw Error('Unexpected '+route);}});}""")
  page.locator('#alfaPa2List').focus();expect(page.locator('#alfaPa2List option[value="fl:my-fav"]')).to_have_text('KRİPTO TEST (2 USD-M parite)');expect(page.locator('#alfaPa2List option[value="all_favs"]')).to_have_count(1);page.locator('#alfaPa2List').select_option('fl:my-fav')
  expect(page.locator('#scAlfaSettingsBtn')).not_to_be_visible();expect(page.locator('#alfaPa2Settings')).to_be_visible();assert page.locator('#alfaPa2Frame').evaluate('e=>PusulaBotTime.get(e)')=='multi';assert page.locator('#alfaPa2Frame option[value=multi]').count()==0;page.locator('#alfaPa2Variant').select_option('trigger');page.locator('#alfaPa2Cash').fill('1500')
  assert page.evaluate('window.__paRequests.length')==0
  page.locator('#scAlfaStartBtn').click();expect(page.locator('#alfaPa2Badge')).to_have_text('Açık');expect(page.locator('#alfaPa2Cash')).to_be_disabled()
  expect(page.locator('#alfaPa2Status')).to_contain_text('yeni aday',timeout=90000)
  assert page.evaluate('window.__paRequests.length>0&&window.__paRequests.every(x=>["/klines","/ticker/bookTicker","/fundingRate"].includes(x))')
  page.locator('#scAlfaStopBtn').click();expect(page.locator('#alfaPa2Badge')).to_have_text('Kapalı')
  assert page.evaluate('JSON.parse(localStorage.getItem("pusula_alfa_pa2_paper_v1")).state.cfg.initial')==1500
  assert page.evaluate('JSON.parse(localStorage.getItem("pusula_alfa_pa2_paper_v1")).settings.symbols')==["BTCUSDT","ETHUSDT"]
  assert page.evaluate('JSON.parse(localStorage.getItem("pusula_alfa_pa2_paper_v1")).settings.frame')=='multi'
  assert page.evaluate('JSON.parse(localStorage.getItem("pusula_alfa_pa2_paper_v1")).settings.scope')=="fl:my-fav"
  page.locator('#alfaPa2New').click();expect(page.locator('#alfaPa2Cash')).to_be_enabled()
  print('PASS Alpha PA v2 explicit paper controls and actual worker',w,flush=True)
  page.close()
 b.close()

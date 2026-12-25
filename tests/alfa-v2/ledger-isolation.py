"""Forward accounting: actual legacy panel and chart timeframe menu; isolated profile, no exchange orders."""
import os
from playwright.sync_api import sync_playwright, expect
url=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8934/')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (1366,390):
  page=b.new_page(viewport={'width':width,'height':900},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort());page.route_web_socket('**/*',lambda ws:None)
  page.add_init_script("""localStorage.setItem('pusulachart_alfa_bot_v4',JSON.stringify({running:true,listMode:'all_favs',tfMode:'auto',runTf:'5m',startedAtTs:Date.UTC(2024,0,1)}));""")
  page.goto(url,wait_until='domcontentloaded')
  page.wait_for_function("typeof window.__pcAlfaHost==='function' && !!document.getElementById('alfaPa2Root')")
  assert page.evaluate("typeof window.PusulaLegacyAlfa?.mark === 'function'"), "legacy-journal.js was not served/loaded"
  page.evaluate("""()=>{const old=window.__pcAlfaHost;window.__testFetch=[];window.__pcAlfaHost=()=>({...old(),favs:['BTCUSDT','ETHUSDT'],favLists:[{id:'ledger',name:'Günlük',pairs:['BTCUSDT','ETHUSDT']}],fetchKlines:async(s,tf)=>{window.__testFetch.push(tf);return []}});
    window.__mark=105;const originalIct=window.__pcIctHost;window.__pcIctHost=()=>({...originalIct(),request:async(r,p)=>{if(r!=='/ticker/bookTicker')throw Error('missing fixture');return [{symbol:'BTCUSDT',bidPrice:String(window.__mark),askPrice:String(window.__mark+.01),time:Date.now()}];}});
    const h=window.__pcAlfaHost(),t=Date.UTC(2024,0,1,0,5);
    const p={mode:'PAPER',paperSessionStart:Date.UTC(2024,0,1),paperRunOwner:h.journalOwner(),id:'TEST-A',sym:'BTCUSDT',direction:'LONG',tf:'5m',entryTs:t,entry:100,sl:90,tp1:120,tp2:145,qty:1,lastPrice:105,realizedPnl:0,unrealPnl:5,status:'OPEN'};
    const c={...p,id:'TEST-B',sym:'ETHUSDT',status:'CLOSED',closeReason:'TP2_TARGET',exitPrice:145,exitTs:t+60000,unrealPnl:0,realizedPnl:45};
    window.__openTrade=p;window.__closedTrade=c;
    if(h.syncAlfaJournal([c,p],{},false)!==2)throw Error('fixture insert not admitted');
    if(h.syncAlfaJournal([{...p,id:'FOREIGN',paperRunOwner:'other-browser-fixture'}],{},false)!==1)throw Error('foreign fixture not seeded');
    if(h.syncAlfaJournal([{...p,id:'ARCHIVE',paperSessionStart:undefined,paperRunOwner:undefined}],{},false)!==1)throw Error('unattributed historical fixture missing');
    if(h.legacyJournal(Date.UTC(2024,0,1)).some(r=>r.id==='alfa_FOREIGN'||r.id==='alfa_ARCHIVE'))throw Error('foreign/unattributed trade leaked into local session');
    if(h.syncAlfaJournal([{...p,id:'ARCHIVE',unrealPnl:777}],{},false)!==0)throw Error('archive reassignment');
    if(h.legacyJournal().find(r=>r.id==='alfa_ARCHIVE')?.pnl!==5)throw Error('unattributed archive changed');
    if(h.syncAlfaJournal([{...c,realizedPnl:130}],{},false)!==0)throw Error('closed rewritten');
    if(h.syncAlfaJournal([{...p,unrealPnl:253}],{},true)!==0)throw Error('backtest overwrote forward');
    if(h.syncAlfaJournal([{...p,tf:'30m',unrealPnl:425}],{},false)!==0)throw Error('cross-frame overwrite');
    }""")
  page.locator('#pcMobRadarBtn' if width<768 else '#workspaceRail [data-dock=scan]').click()
  page.locator('#scAlfaBotBtn').click()
  expect(page.locator('#scAlfaKpiPnl')).to_have_text('+$50.00')
  page.locator('#scAlfaBtRangeSel').select_option('7d')
  expect(page.locator('#scAlfaBtRunBtn')).to_be_disabled()
  page.locator('#scAlfaBtRunBtn').dispatch_event('click')
  assert page.locator('#scAlfaBotBtn').evaluate("b=>b.classList.contains('alfa-running')")
  def ledger():
   return page.evaluate("() => window.__pcAlfaHost().legacyJournal(Date.UTC(2024,0,1)).map(x=>[x.id,x.status,x.entryAt,x.t,x.pnl]).sort()")
  seed=ledger()
  # The same real menu handler drives the toolbar on both breakpoints. Dispatch avoids an
  # unrelated dock closing the overlay on the small viewport; confirm chart model after each click.
  for frame in ('5d','30d','4s'):
   page.locator('#tfAllBtn').dispatch_event('click')
   page.locator('[data-tf-pick="'+frame+'"]').dispatch_event('click')
   page.wait_for_function("f=>window.__pcAlfaHost().curTf.k===f",arg=frame)
   page.wait_for_timeout(2050)
   assert ledger()==seed, (frame,ledger())
   expect(page.locator('#scAlfaKpiPnl')).to_have_text('+$50.00')
  page.locator('#scAlfaReanalyzeBtn').dispatch_event('click')
  page.wait_for_function('window.__testFetch.length>0',timeout=3000)
  assert all(x=='5m' for x in page.evaluate('window.__testFetch'))
  page.evaluate('window.__mark=107');page.wait_for_function("window.__pcAlfaHost().legacyJournal().find(r=>r.id==='alfa_TEST-A')?.pnl===7",timeout=12000)
  page.locator('#scAlfaBotBtn').dispatch_event('click');page.locator('#scAlfaBotBtn').dispatch_event('click')
  expect(page.locator('#scAlfaKpiPnl')).to_have_text('+$52.00')
  after=ledger()
  assert after[1]==seed[1] and after[0][:-1]==seed[0][:-1] and after[0][-1]==7
  print('PASS frozen paper ledger 5m -> 30m -> 4h; only new mark changes open PnL',width,flush=True)
  page.close()
 b.close()

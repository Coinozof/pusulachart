"""Regression for the MAIN unified Alfa V2 card. No live credentials or orders."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8934/')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (1366,390):
  page=b.new_page(viewport={'width':width,'height':900},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort());page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL,wait_until='domcontentloaded');page.wait_for_function('window.PusulaAlfaPaperV2 && !!document.getElementById("alfaPa2Root")')
  expected=page.evaluate("""()=>{
   const P=window.PusulaAlfaPaperV2,t=Date.UTC(2024,5,1,12),s0=P.create('pa2-visible-regression',t+1),make=(id,s)=>({id,symbol:s,side:1,tf:'30m',signalAt:t+20000,entryAt:t+20000,entryKind:'market_after_confirmation',entryReference:100,stop:95,tp1:110,tp2:117,confidence:80,reasons:[]}),q=(bid,at)=>({source:'BINANCE_USDM',bid,ask:bid+.01,exchangeAt:at,receivedAt:at}),advance=(s,at,btc,eth,candidates=[])=>P.advance(s,{market:'BINANCE_USDM',now:at,quotes:{BTCUSDT:q(btc,at),ETHUSDT:q(eth,at)},candidates});
   let s=advance(s0,t+20000,100,100,[make('btc','BTCUSDT'),make('eth','ETHUSDT')]);s=advance(s,t+40000,104,120);
   if(s.ledger.length!==1||Object.keys(s.positions).length!==1)throw Error('two real paper fixtures not produced');
   const settings={symbols:['BTCUSDT','ETHUSDT'],scope:'all_favs',frame:'multi',variant:'trigger',minConfidence:55,wallet:s.cfg};
   localStorage.setItem('pusula_alfa_pa2_paper_v1',JSON.stringify({state:s,settings,lastBoundary:t}));return (P.equity(s)-s.cfg.initial).toLocaleString('tr-TR',{maximumFractionDigits:6});
  }""")
  page.reload(wait_until='domcontentloaded');page.wait_for_function('!!document.getElementById("alfaPa2Root")')
  page.evaluate("""()=>{window.__t=Date.UTC(2024,5,1,12,1);window.__bid=104;Date.now=()=>window.__t;
   const old=window.__pcIctHost;window.__pcIctHost=()=>({...old(),favs:['BTCUSDT','ETHUSDT'],request:async(r)=>{if(r==='/fundingRate')return [];if(r!=='/ticker/bookTicker')throw Error('unexpected request '+r);return [{symbol:'BTCUSDT',bidPrice:String(window.__bid),askPrice:String(window.__bid+.01),time:window.__t},{symbol:'ETHUSDT',bidPrice:'120',askPrice:'120.01',time:window.__t}];}});
  }""")
  page.locator('#pcMobRadarBtn' if width<768 else '#workspaceRail [data-dock=scan]').click()
  page.locator('#scAlfaBotBtn').click()
  kpi=page.locator('#alfaPa2Net');expect(kpi).to_be_visible();expect(kpi).to_have_text(expected)
  expect(page.locator('#alfaPa2Open')).to_have_text('1');expect(page.locator('#alfaPa2Closed')).to_have_text('1')
  page.locator('#scAlfaStartBtn').click();expect(page.locator('#alfaPa2Badge')).to_have_text('Açık')
  def journal():
   return page.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('pusula_alfa_pa2_paper_v1')).state;return {open:Object.values(s.positions).map(p=>[p.id,p.entryTs,p.entry,p.qty,p.unrealPnl]),closed:s.ledger};}""")
  before=journal()
  for f in ('5d','30d','4s'):
   page.locator('#tfAllBtn').dispatch_event('click');page.locator('[data-tf-pick="'+f+'"]').dispatch_event('click');page.wait_for_function('f=>window.__pcAlfaHost().curTf.k===f',arg=f)
   expect(kpi).to_have_text(expected);assert journal()==before
  page.evaluate("()=>{window.__t+=1000;window.__bid=106;}")
  page.wait_for_function('before=>document.getElementById("alfaPa2Net").textContent!==before',arg=expected,timeout=15000)
  after=journal();assert after['closed']==before['closed'] and after['open'][0][:-1]==before['open'][0][:-1] and after['open'][0][-1]>before['open'][0][-1]
  added=page.evaluate("""()=>{const p=window.PusulaAlfaPaperV2,s=JSON.parse(localStorage.getItem('pusula_alfa_pa2_paper_v1')).state;return (p.equity(s)-s.cfg.initial).toLocaleString('tr-TR',{maximumFractionDigits:6});}""");expect(kpi).to_have_text(added)
  print('PASS visible unified Alfa V2 card, identical open/closed trades across 5m/30m/4h; only fresh open quote changes KPI',width,expected,added,flush=True)
  page.close()
 b.close()

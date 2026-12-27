"""Actual Radar per-bot market close click path; isolated PAPER fixtures, no external requests."""
import os,json
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8796/')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 pg=browser.new_page(viewport={'width':1366,'height':880},locale='tr-TR',service_workers='block')
 pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith((URL,'blob:')) else r.abort());pg.route_web_socket('**/*',lambda ws:None)
 pg.add_init_script("""(()=>{Date.now=()=>Date.UTC(2026,5,1,12,1,1);const now=Date.now(),start=now-3600000,edge=now-60000;
 const keys=['sniper','star','bakome','darula','apex','fractal'];
 for(const key of keys){const settings={symbols:['BTCUSDT'],mode:'card:1h',frame:'card:1h',hours:'card:1h',strategy:'all',config:{initial:1000,risk:.01,cardPolicy:{scope:'current',frame:'1h',strategy:'all',cash:1000,available:1000,leverage:1,allocation:'fixed',amount:100,maxOpen:3}}},state={version:1,start,lastBoundary:edge,candidates:[],inactive:[],checkpoint:null,paused:true};
 const result={initial:1000,final:1000,net:0,dd:0,closed:0,open:1,pending:1,fees:.1,funding:0,profitBuffer:0,ledger:[],openPositions:[{id:key+'-open',symbol:'BTCUSDT',side:1,qty:2,entry:100,entryAt:now-1800000,entryFee:.1,fund:0,mode:'day',scenario:'fixture',signalTf:'1h',mark:100}],pendingOrders:[{id:'p'}],byMode:{day:{count:0,net:0,win:0},swing:{count:0,net:0,win:0}}};
 sessionStorage.setItem('pc-paper-runtime-v1:'+key,JSON.stringify({version:1,value:{settings,state,last:{mode:'PAPER_FORWARD',state,result,watch:{tracked:1,frames:['1h'],plans:[],observations:[]}}}}));}
 const pos={side:1,entry:100,qty:2,remaining:1,entryTime:now-1800000,signal:now-1900000,fee:.1,fund:.2,commission:.15,partialGross:2,partialFee:.05,model:'2022',hours:1,stop:90,target:120};
 const snap={sym:'BTCUSDT',tf:'1h',cfg:{notional:100},ledger:[],open:pos,pending:null,net:0,zones:[],events:[]};
 sessionStorage.setItem('pc-paper-runtime-v1:ict',JSON.stringify({version:1,value:{startLive:start,livePairs:['BTCUSDT'],lastGoodEnd:edge,lastObservedBoundary:edge,observedLanes:{},liveConfig:{portfolioMode:'fixed',gridV2:false,tf:'1h',model:'2022',baseMs:3600000,fee:.0005,slip:.0002,notional:100},snapshots:[['BTCUSDT',snap]],portfolio:null}}));
 localStorage.setItem('pusula_terminal_v5',JSON.stringify({journal:[{id:'native-avwap-fixture',source:'ai_sim',botTag:'AVWAP-3X',sym:'BTCUSDT.P',status:'open',side:'LONG',entry:100,qty:1,value:100,entryAt:Date.now()-1800000,pnl:0,testExchange:'bnf',avwapFeeFrac:.001},{id:'native-czf-fixture',source:'ai_sim',botTag:'CZF MTF',sym:'BTCUSDT.P',status:'open',side:'SHORT',entry:120,qty:1,value:120,entryAt:Date.now()-1800000,pnl:0,testExchange:'bnf',avwapFeeFrac:.001}]}));
 })()""")
 errors=[];pg.on('pageerror',lambda e: errors.append(str(e)))
 pg.goto(URL+'?botCardV3=preview')
 try:pg.wait_for_function("document.querySelectorAll('#scBotRows .pc-premium-card').length>=12")
 except Exception:
  print('Mount errors',errors,'mounted',pg.locator('[data-unified-bot]').evaluate_all('els=>els.map(e=>e.dataset.unifiedBot)'),flush=True);raise
 pg.evaluate("""()=>{const old=window.__pcIctHost;window.__marketFail=false;window.__pcIctHost=()=>({...old(),request:async(route,q)=>{if(route==='/fundingRate')return [];if(route==='/ticker/bookTicker')return window.__marketFail?[]:[{symbol:'BTCUSDT',bidPrice:'110',askPrice:'111',time:Date.now()-100}];throw Error('Only market test routes allowed');}});}""")
 pg.locator('#workspaceRail [data-dock=scan]').click()
 decision={'accept':True};alerts=[]
 def handle_dialog(d):
  if d.type=='alert':alerts.append(d.message)
  if d.type=='confirm' and not decision['accept']:d.dismiss()
  else:d.accept()
 pg.on('dialog',handle_dialog)
 assert pg.locator('#scBotRows .pc-premium-card').count()==pg.locator('#scBotRows [data-summary-action=market-close]').count()
 for key in ('sniper','star','bakome','darula','apex','fractal','ict'):
  panel=pg.locator('#'+key+'BotCard') if key!='ict' else pg.locator('[data-research-bot=ict]').first
  button=panel.locator('[data-summary-action=market-close]');expect(button).to_be_visible()
  assert button.evaluate("e=>e.nextElementSibling.dataset.summaryAction==='pairs'")
  # Dismissed confirmation must not mutate this or any other bot.
  decision['accept']=False;button.click();decision['accept']=True
  before=pg.evaluate("k=>JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:'+k)).value",key);assert before is not None
  pg.evaluate('window.__marketFail=true')
  button.click();expect(button).to_be_enabled(timeout=10000)
  after=pg.evaluate("k=>JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:'+k)).value",key)
  if key=='ict': assert after['snapshots'][0][1]['open'] is not None
  else: assert after['last']['result']['open']==1
  pg.evaluate('window.__marketFail=false');button.click();expect(button).to_be_enabled(timeout=10000)
  after=pg.evaluate("k=>JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:'+k)).value",key)
  if key=='ict':
   snap=after['snapshots'][0][1];assert snap['open'] is None and snap['ledger'][0]['reason']=='MANUAL_MARKET'
  else:
   assert after['state']['manualMarketClosed'] and after['last']['result']['open']==0 and after['last']['result']['pending']==0
   assert after['last']['result']['ledger'][0]['reason']=='MANUAL_MARKET'
  assert not pg.evaluate("k=>sessionStorage.getItem('pc-paper-runtime-v1:'+k+':active')",key)
  print(key,'own observed close, missing quote preserves, no entries PASS',flush=True)
 for tag,fixture in [('AVWAP-3X','native-avwap-fixture'),('CZF MTF','native-czf-fixture')]:
  btn=pg.locator('[data-radar-bot="'+tag+'"] [data-summary-action=market-close]');expect(btn).to_be_visible()
  btn.click();expect(btn).to_be_enabled(timeout=10000)
  row=pg.evaluate("id=>window.__pcRadarSummaryRows().find(r=>r.id===id)",fixture)
  assert row['status']=='closed' and row['manualMarket'] and row['exit']==(110 if tag=='AVWAP-3X' else 111),(row,alerts)
  print(tag,'native own market close PASS',flush=True)
 pg.close();browser.close()

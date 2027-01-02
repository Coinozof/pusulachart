"""GERAR list receipts: actual Radar settings/test/save/start, synthetic two-year OHLC and funding."""
import json,math,sys,os,time,threading,re
from pathlib import Path
from datetime import datetime,timezone
from urllib.parse import urlsplit,parse_qs
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright,expect
APP=Path(__file__).resolve().parents[1];os.chdir(APP)
class Server(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
http=ThreadingHTTPServer(('127.0.0.1',0),Server)
URL='http://127.0.0.1:'+str(http.server_port)+'/'
threading.Thread(target=http.serve_forever,daemon=True).start()
H=3600000;DAY=24*H;STEP=2*H
# GERAR_ACCOUNT=1 uses the actual account workspace adapter and a local
# transport fixture for the reported QALIST20 dates. No real accounts.
ACCOUNT=bool(os.getenv('GERAR_ACCOUNT'))
FIRST_DAY='2026-01-02' if ACCOUNT else '2025-01-01'
FROM=int(datetime.fromisoformat(FIRST_DAY).replace(tzinfo=timezone.utc).timestamp()*1000)
NOW=FROM+(366 if ACCOUNT else 733)*DAY+H
LAST_DAY=('2027-01-01' if ACCOUNT else '2026-12-31') if not os.getenv('GERAR_QUICK') else ('2026-03-25' if ACCOUNT else '2025-03-25')
PAIRS=['QA'+str(100+i)+'USDT' for i in range(20)]
BAD=PAIRS[-1];NEW='QA999USDT'
LOCAL_TAPE=not os.getenv('GERAR_PAGED_TAPE')

def price(t):return 100+9*math.sin((t-FROM)/DAY*1.1)+4*math.cos((t-FROM)/DAY*.33)
def tape(t,step):
 o,c=price(t),price(t+step)
 return [t,o,max(o,c)+1,min(o,c)-1,c,1,t+step-1,100,12,.5,50,0]
class Market:
 def __init__(self):self.now=NOW;self.wall=time.monotonic();self.missing=False;self.externalWrites=[];self.klines=[]
 def set(self,t):self.now=t;self.wall=time.monotonic()
 def route(self,r):
  req=r.request;u=urlsplit(req.url);q={k:v[0] for k,v in parse_qs(u.query).items()}
  if ACCOUNT and req.url==URL+'v1/account' and req.method=='POST':
   return r.fulfill(json={'account':{'handle':'pusulatest','id':'a'*32,'name':'Test'},'devices':[{'current':True,'expires':NOW+30000}]})
  if req.method!='GET':
   if not req.url.startswith(URL):self.externalWrites.append(req.url)
   return r.abort()
  if req.url.startswith(URL):return r.continue_()
  # The account also polls the macro watchlist during the reload. Reply
  # locally to that specific GET instead of producing a synthetic CORS error.
  if u.hostname=='pusula-veri.coinozof.workers.dev' and u.path=='/quotes':
   return r.fulfill(json={'quotes':[]},headers={'Access-Control-Allow-Origin':'*'})
  if not u.path.startswith('/fapi/v1/'):return r.abort()
  now=self.now+int((time.monotonic()-self.wall)*1000)
  def send(data):return r.fulfill(json=data,headers={'Access-Control-Allow-Origin':'*'})
  if u.path.endswith('/exchangeInfo'):
   return send({'symbols':[{'symbol':s,'quoteAsset':'USDT','baseAsset':s[:-4],'status':'TRADING','contractType':'PERPETUAL','pricePrecision':2} for s in [*PAIRS,NEW,'BTCUSDT']]})
  if u.path.endswith('/bookTicker'):
   return send([] if self.missing else [{'symbol':'BTCUSDT','bidPrice':str(price(now)),'askPrice':str(price(now)+.01),'time':now-25}])
  if u.path.endswith('/ticker/24hr') and not q.get('symbol'):
   return send([{'symbol':sym,'lastPrice':str(price(now)),'priceChangePercent':'0','quoteVolume':'1000','closeTime':now} for sym in [*PAIRS,NEW,'BTCUSDT']])
  if q.get('symbol') not in [*PAIRS,NEW,'BTCUSDT']:return r.abort()
  if u.path.endswith('/ticker/24hr'):
   return send({'symbol':q['symbol'],'lastPrice':str(price(now)),'priceChangePercent':'0','quoteVolume':'1000','closeTime':now})
  if q.get('symbol')==BAD:return send([])
  if u.path.endswith('/klines'):
   iv=q.get('interval');st={**{str(n)+'m':60000*n for n in [1,3,5,15,30]},**{str(n)+'h':H*n for n in [1,2,4,6,8,12]},'1d':DAY,'3d':3*DAY,'1w':7*DAY}.get(iv)
   if not st:return r.abort()
   n=int(q.get('limit',500));hi=min(now,int(q.get('endTime',now)));lo=int(q.get('startTime',(hi//st-n+1)*st))
   self.klines.append((q.get('symbol'),iv,lo,hi));return send([tape(t,st)for t in range(lo,min(hi+1,lo+n*st),st)])
  if u.path.endswith('/fundingRate'):
   hi=min(now,int(q.get('endTime',now)));lo=int(q.get('startTime',hi-8*H));n=int(q.get('limit',1000));first=(lo+8*H-1)//(8*H)*(8*H)
   return send([{'symbol':q.get('symbol'),'fundingTime':t,'markPrice':'100','fundingRate':'0.0001'} for t in range(first,min(hi+1,first+n*8*H),8*H)])
  return r.abort()
html=(APP/'index.html').read_text()
marker='accountWorkspace.canApplyAutomatically(()=>'
assert html.count(marker)==1
html=html.replace(marker,"window.__rangeQA={state,openSideTab,renderWatchlist,saveState};\n"+marker)
engine=sys.argv[1] if len(sys.argv)>1 else 'chromium';width=int(sys.argv[2])if len(sys.argv)>2 else 1366
phone=width<768
with sync_playwright() as pw:
 br=getattr(pw,engine).launch(**({'args':['--no-sandbox','--disable-dev-shm-usage'],'executable_path':os.getenv('CHROMIUM') or '/usr/bin/chromium'} if engine=='chromium' else {}))
 page=br.new_page(viewport={'width':width,'height':844 if phone else 920},has_touch=phone,is_mobile=phone,locale='tr-TR',timezone_id='Europe/Istanbul',service_workers='block',accept_downloads=True)
 page.set_default_timeout(20000);page.set_default_navigation_timeout(90000);market=Market();errors=[];dialogs=[];accept=[False]
 page.on('pageerror',lambda e:errors.append(str(e)))
 def dlg(d):
  if d.type=='confirm':dialogs.append(d.message);d.accept()if accept[0]else d.dismiss()
  else:d.dismiss()
 page.on('dialog',dlg)
 page.context.route('**/*',market.route)
 if LOCAL_TAPE:
  # Fast offline transport for the browser suite. Keep the exact production
  # optimizer and 2,100 rows per symbol; range-browser.py exercises real paged
  # klines/funding transport using intercepted synthetic market responses.
  code=(APP/'range-data.mjs').read_text().replace('export async function historical(', 'async function historicalNetwork(')
  code+=f'''
export async function historical({{symbol,from,until,frames,signal,progress}}){{
 signal.throwIfAborted();(window.__qaHistoricalSymbols??=[]).push(symbol);
 const p=t=>symbol==={json.dumps(BAD)}?100:100+9*Math.sin((t-{FROM})/86400000*1.1)+4*Math.cos((t-{FROM})/86400000*.33);
 const barsByFrame=Object.fromEntries(frames.map(frame=>{{const unit=frameMs(frame),rows=[];
 for(let t=boundary(frame,from)-72*86400000;t<boundary(frame,until);t+=unit){{const o=p(t),c=p(t+unit);rows.push({{t,o,h:Math.max(o,c)+1,l:Math.min(o,c)-1,c,v:1}});}}return [frame,rows];}}));
 const funding=[];for(let t=from;t<until;t+=8*3600000)funding.push({{symbol,fundingTime:t,markPrice:100,fundingRate:.0001}});
 progress(.7,'Fonlama doğrulandı');return {{barsByFrame,funding,proxyCount:0}};
}}
'''
  page.route(re.compile(r'/range-data\.mjs(?:\?.*)?$'),lambda r:r.fulfill(status=200,content_type='text/javascript',body=code))
 page.route(re.compile('^'+re.escape(URL)+r'(?:\?.*)?$'),lambda r:r.fulfill(status=200,content_type='text/html; charset=utf-8',body=html))
 page.context.route_web_socket('**/*',lambda ws:None)
 page.clock.install(time=datetime.fromtimestamp(NOW/1000,tz=timezone.utc))
 # This is an offline profile, never the user's login, favors or history.
 page.add_init_script("""(()=>{
   const chart=JSON.stringify({
   symKey:'BTCUSDT.P',tfKey:'2s',ind:{czf:false,arsiMtf:false},lib:{act:[]},
   favLists:[{id:'qa-list',name:'QALIST20',pairs:%s},{id:'qa-other',name:'Other',pairs:['QA100USDT.P']}],watchActiveId:'qa-list',mobileWatchFavoriteId:'qa-list'});
   if(!%s){
    if(!localStorage.getItem('pusula_terminal_v5'))localStorage.setItem('pusula_terminal_v5',chart);
    return;
   }
   const origFetch=window.fetch;
   window.fetch=async function(path,options){
    if(path!=='/v1/account/workspace')return origFetch.call(this,path,options);
    const args=JSON.parse(options.body),cloud=JSON.parse(sessionStorage.qaCloud);
    if(args.action==='workspaceSave'){
     if(args.revision!==cloud.revision)return new Response('{}',{status:409});
     cloud.revision++;cloud.data=args.data;cloud.at=Date.now();
     sessionStorage.qaCloud=JSON.stringify(cloud);
    }
    return new Response(JSON.stringify(cloud),{headers:{'Content-Type':'application/json'}});
   };
   if(!sessionStorage.qaCloud){
    const cloud={revision:1,data:{pusula_terminal_v5:chart}};
    sessionStorage.qaCloud=JSON.stringify(cloud);
    sessionStorage.setItem('pusula_account_workspace_v1',JSON.stringify({id:'a'.repeat(32),handle:'pusulatest',...cloud}));
    sessionStorage.setItem('pusula_account_session_v1',JSON.stringify({handle:'pusulatest',token:'b'.repeat(64)}));
   }
   window.qaKey='pc-paper-device-v2:'+'a'.repeat(32)+':runtime:range';
   window.qaSizes=[];window.qaLimit=Infinity;
   const set=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){
    if(this===localStorage&&k===qaKey){
      qaSizes.push(v.length);
      if(window.qaDrop)return;
      if(v.length>qaLimit)throw new DOMException('Fixture quota','QuotaExceededError');
    }
    return set.call(this,k,v);
   };
  })()""" % (json.dumps([p+'.P' for p in PAIRS]),json.dumps(ACCOUNT)))
 L=page.locator
 def hit(sel):
  el=L(sel)if isinstance(sel,str)else sel
  el.scroll_into_view_if_needed();(el.tap if phone else el.click)()
 def saved():
  return page.evaluate("PusulaPaperRuntime.create('range').load()")
 def lanes():
  return saved()['lanes']
 def favored(values):
  # Call the same watch-list confirmation, saveState and favorite changed hook
  # used by actual desktop/mobile watchlist controls, for synthetic symbols.
  page.evaluate("""syms=>{const {state,saveState,renderWatchlist}=__rangeQA;
     const next=state.favLists.map(l=>l.id==='qa-list'?{...l,pairs:syms.map(s=>s+'.P')}:l);
     if(!__pcRangeConfirmFavoriteChange(next))throw Error('Fixture cancelled');
     state.favLists=next;saveState();renderWatchlist();
     __pcRangeFavoriteChanged();
  }""",values)
 def open_card():
  page.goto(URL+'?mobile-ring=1&botCardV3=preview',wait_until='domcontentloaded')
  page.wait_for_function("window.__rangeQA && document.querySelector('#rangeBotCard') && window.__pcRangeConfirmFavoriteChange",timeout=30000)
  if ACCOUNT:
   # The login event restores the workspace and can remount the mobile ring.
   page.wait_for_function("__pcPaperContext().workspace && __pcPaperContext().owner==='a'.repeat(32)")
   page.evaluate('Promise.resolve(window.__pcPaperStartup).then(()=>true)')
   if phone:page.wait_for_timeout(1800)
  card=L('[data-unified-bot=range]')
  if not L('#rangeSettings').is_visible():
   if phone:
    hit('#pcMobRingLaunch');hit('#pcMobRingDialog [data-ring-group=radar]');hit('#pcMobRingDialog [data-ring-action^=radar-bot-][aria-label*=GERAR]')
   else:hit('#workspaceRail [data-dock=scan]')
   page.wait_for_timeout(1300 if phone else 500)
  # The mobile ring may open settings itself after the sheet animation.
  # Do not toggle an already expanded card closed while it is still sliding in.
  expect(L('#rangeSettings')).to_be_visible(timeout=15000)
  for attempt in range(3):
   if card.is_visible():break
   if L('#rangeSettings').get_attribute('aria-expanded')!='true':hit('#rangeSettings')
   page.wait_for_timeout(750)
  expect(card).to_be_visible(timeout=12000)
  return card
 def same_lanes(before,after):
  for id,row in before.items():
   other=after[id];assert {k:v for k,v in row.items() if k!='testSignature'}=={k:v for k,v in other.items() if k!='testSignature'},id
 def completed(text):
  deadline=time.monotonic()+300;next_info=0
  while time.monotonic()<deadline:
   info=warning.inner_text(timeout=8000)
   if text in info:
    page.wait_for_timeout(180)
    assert page.evaluate('window.scrollY')==0
    return
   if time.monotonic()>=next_info:
    print(engine,width,'waiting:',info[:180],flush=True);next_info=time.monotonic()+10
   page.wait_for_timeout(180)
  raise AssertionError(info)
 try:
  card=open_card();field=lambda k:card.locator('[data-field='+k+']');button=lambda name:card.get_by_role('button',name=name,exact=True)
  warning=card.locator('.pc-unified-status');accept[0]=True
  expect(button('KAYDET')).to_be_disabled()
  hit(field('test'));expect(warning).to_contain_text('Liste veya parite seç.')
  field('scope').select_option('fl:qa-list')
  field('from').fill(FIRST_DAY);field('to').fill(LAST_DAY)
  expect(card.locator('.gerar-grid-info')).to_have_text('2100 kombinasyon · Boş alan otomatik')
  hit(field('test'));completed('19/20 uygun profil')
  print(engine,width,'20 symbols and 42,000 grid rows:',warning.inner_text(),flush=True)
  assert '1 parite uygun değil' in warning.inner_text()
  if ACCOUNT:
   assert page.evaluate("__pcPaperContext().workspace && __pcPaperContext().owner==='a'.repeat(32)")
   page.evaluate('''()=>new Promise(ready=>{navigator.locks.request('pusula-paper-runtime:range',()=>new Promise(done=>{window.qaRelease=done;ready(true)}))})''')
   hit(button('KAYDET'));expect(warning).to_contain_text('başka bir sekmede')
   assert not saved()
   page.evaluate("qaRelease();window.qaDrop=true")
   hit(button('KAYDET'));expect(warning).to_contain_text('Kayıt doğrulanamadı')
   assert not saved()
   page.evaluate("qaDrop=false;qaLimit=1;qaSizes.length=0")
   hit(button('KAYDET'));expect(warning).to_contain_text('Kayıt yapılamadı')
   expect(warning).to_contain_text('Tarayıcıda yer yetersiz')
   assert warning.evaluate('el=>el.clientHeight>=el.scrollHeight-1 && el.clientWidth>=el.scrollWidth-1')
   assert not saved();expect(button('KAYDET')).to_be_enabled()
   print('unwritable',warning.inner_text(),page.evaluate('qaSizes'),flush=True)
   hit(button('BOTU BAŞLAT'));expect(warning).to_contain_text('Önce Kaydet')
   assert not saved()
   if engine=='chromium':
    # Saturate a throwaway origin, then leave room only for the packed
    # checkpoint. Here the exception must come from native localStorage.
    page.evaluate('''()=>{
      let lo=0,hi=12*1024*1024;
      while(hi-lo>128){
       const n=Math.floor((lo+hi)/2);
       try{localStorage.setItem('qaPad','x'.repeat(n));lo=n;}
       catch(e){if(e.name!=='QuotaExceededError')throw e;hi=n;}
      }
      localStorage.setItem('qaPad','x'.repeat(lo-Math.floor(qaSizes[0]*.75)));
      qaLimit=Infinity;qaSizes.length=0;
    }''')
   else:page.evaluate("qaLimit=Math.floor(qaSizes[0]*.68);qaSizes.length=0")
   hit(button('KAYDET'))
   expect(warning).to_contain_text('Ayarlar kaydedildi.',timeout=8000)
   print('quota retry',warning.inner_text(),page.evaluate('qaSizes'),flush=True)
   assert page.evaluate("qaSizes.length===2 && qaSizes[1]<qaSizes[0]")
   if engine=='chromium':
    page.evaluate("localStorage.removeItem('qaPad');qaLimit=Math.floor(qaSizes[0]*.68)")
   assert not saved()['lanes']
   assert len(saved()['saved'])==19
   assert page.evaluate("__rangeQA.state.botSettings?.cards?.range?.parameters.length") == 19
  else:
   # Force a real quota error at the runtime key only. Never discard the draft.
   page.evaluate("""()=>{window.qaSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='pc-paper-runtime-v1:range')throw new DOMException('Quota exceeded','QuotaExceededError');return qaSetItem.call(this,k,v)}}""")
   hit(button('KAYDET'));expect(warning).to_contain_text('Kayıt yapılamadı');assert not saved();expect(button('KAYDET')).to_be_enabled()
   page.evaluate("()=>{Storage.prototype.setItem=qaSetItem;}")
  # Selected run removes a rejected symbol before save; others save while
  # the rejected entry still belongs to the list.
  if width==390:
   favored(PAIRS[:-1]);expect(warning).to_contain_text('19/19 uygun profil')
  hit(button('KAYDET'));completed('Ayarlar kaydedildi.')
  record=saved()
  assert len(record['saved'])==19 and not record['lanes']
  assert all('results' not in p and len(p['best']['history'])<=20 for p in record['saved'].values())
  size=page.evaluate("localStorage.getItem(qaKey).length" if ACCOUNT else "sessionStorage.getItem('pc-paper-runtime-v1:range').length")
  assert size<100000,size
  print('persisted receipt characters',size,flush=True)
  count=len(market.klines)
  if width!=390:
   favored(PAIRS[:-1]);expect(warning).to_contain_text('19/19 uygun profil')
  if width!=390:hit(button('KAYDET'));completed('Ayarlar kaydedildi.')
  assert len(market.klines)-count<4,'Deletion invalidated the 19-member test'
  # Reload persisted form and receipt, including editable visible date fields.
  card=open_card();warning=card.locator('.pc-unified-status')
  expect(field('from')).to_have_value(FIRST_DAY);expect(field('to')).to_have_value(LAST_DAY)
  expect(warning).to_contain_text('Kayıtlı test')
  if ACCOUNT:
   assert page.evaluate("JSON.parse(localStorage.getItem(qaKey)).owner==='a'.repeat(32) && !PusulaPaperRuntime.create('range').wasActive()")
   assert len(saved()['saved'])==19 and not lanes()
   before=page.evaluate("localStorage.getItem(qaKey)")
   page.evaluate("qaLimit=1")
   hit(button('BOTU BAŞLAT'));expect(warning).to_contain_text('Kayıt yapılamadı')
   assert not lanes() and page.evaluate("localStorage.getItem(qaKey)") == before
   expect(L('#rangeBadge')).to_have_text('Kapalı')
   page.evaluate("qaLimit=Math.floor(qaSizes[0]*.68);qaSizes.length=0")
  # Changing settings or scope must never use the list's saved receipt.
  field('scope').select_option('fl:qa-other');hit(button('BOTU BAŞLAT'));expect(warning).to_contain_text('ÖNCE GEÇMİŞİ TEST ET');assert not lanes()
  field('scope').select_option('fl:qa-list');field('frame').select_option('4h');hit(button('BOTU BAŞLAT'));expect(warning).to_contain_text('ÖNCE GEÇMİŞİ TEST ET');assert not lanes()
  field('frame').select_option('all');expect(warning).to_contain_text('Kayıtlı test')
  hit(button('BOTU BAŞLAT'));expect(L('#rangeBadge')).to_have_text('Açık');assert len(lanes())==19
  if ACCOUNT:
   print('start',page.evaluate('qaSizes'),flush=True)
   assert page.evaluate("qaSizes.length===2 && qaSizes[0]>qaLimit && qaSizes[1]<qaLimit")
   page.evaluate("qaLimit=Infinity")
  # Add a new symbol while running: do not start it or retest existing lanes.
  before=lanes();count=len(market.klines);historicalCount=page.evaluate('(window.__qaHistoricalSymbols||[]).length');favored([*PAIRS[:-1],NEW]);expect(warning).to_contain_text('1 parite test bekliyor')
  expect(L('#rangeBadge')).to_have_text('Açık');expect(warning).to_contain_text('Yeni pariteler ayrı test edilir. Diğerleri çalışmaya devam eder.');expect(warning).not_to_contain_text('BOTU DURDUR');same_lanes(before,lanes());assert len(lanes())==19
  hit(field('test'));completed('Test tamamlandı. Kaydet')
  if LOCAL_TAPE:assert page.evaluate('(window.__qaHistoricalSymbols||[]).slice('+str(historicalCount)+')')==[NEW]
  else:
   requested=[call[0] for call in market.klines[count:] if call[2]==FROM-72*DAY]
   assert requested and set(requested)=={NEW},requested
  expect(L('#rangeBadge')).to_have_text('Açık');same_lanes(before,lanes())
  hit(button('KAYDET'));completed('Ayarlar kaydedildi.');assert len(lanes())==20
  same_lanes(before,lanes())
  # Rejected symbol's old negative outcome does not resurrect when re-added.
  # Remove a funded existing lane and put it back; existing peers stay open.
  old=PAIRS[0];id='BINANCE_USDM|qa-list|'+old
  favored([*PAIRS[1:-1],NEW]);assert lanes()[id]['blocked']
  favored([*PAIRS[:-1],NEW,BAD]);assert lanes()[id]['blocked']
  expect(L('#rangeProfiles')).to_contain_text('Test bekliyor')
  # Stop and restart without testing the new/removed symbols. Other lanes work.
  hit(button('BOTU DURDUR'));expect(L('#rangeBadge')).to_have_text('Kapalı')
  hit(button('BOTU BAŞLAT'));expect(L('#rangeBadge')).to_have_text('Açık')
  assert lanes()[id]['blocked']
  expect(warning).to_contain_text('2 parite test bekliyor')
  assert not market.externalWrites
  # WebKit can report a CORS cancellation when the synthetic chart/watchlist
  # is removed mid-request; that does not exercise the historical test path,
  # which uses the local tape. All genuine Javascript errors still fail.
  cancelled=[e for e in errors if LOCAL_TAPE and re.fullmatch(r'/(?:www|fapi)\.binance\.com/fapi/v1/(?:ticker/24hr|klines)\?.+ due to access control checks\.',e)]
  assert len(errors)==len(cancelled),errors
  if cancelled:print('synthetic quote cancellations',cancelled,flush=True)
  print('PASS 19/20 partial, failed save atomic, subset, reload, scoped tests, active append, remove/re-add and restart',engine,width,flush=True)
 except Exception:
  print('FAIL',engine,width,L('[data-unified-bot=range] .pc-unified-status').count() and L('[data-unified-bot=range] .pc-unified-status').inner_text(),errors,flush=True)
  page.screenshot(path=str(APP.parent/f'gerar-list-{engine}-{width}-failure.png'));raise
 finally:br.close();http.shutdown()

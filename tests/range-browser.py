"""Offline Radar -> RANGE workflow and desktop/mobile favorite removal. Only synthetic exchange data."""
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
FROM=int(datetime(2025,1,1,tzinfo=timezone.utc).timestamp()*1000)
NOW=FROM+85*DAY+H
def price(t):return 100+9*math.sin((t-FROM)/DAY*1.1)+4*math.cos((t-FROM)/DAY*.33)
def tape(t,step):
 o,c=price(t),price(t+step)
 return [t,o,max(o,c)+1,min(o,c)-1,c,1,t+step-1,100,12,.5,50,0]
class Market:
 def __init__(self):self.now=NOW;self.wall=time.monotonic();self.missing=False;self.externalWrites=[];self.klines=[]
 def set(self,t):self.now=t;self.wall=time.monotonic()
 def route(self,r):
  req=r.request;u=urlsplit(req.url);q={k:v[0] for k,v in parse_qs(u.query).items()}
  if req.method!='GET':
   if not req.url.startswith(URL):self.externalWrites.append(req.url)
   return r.abort()
  if req.url.startswith(URL):return r.continue_()
  if not u.path.startswith('/fapi/v1/'):return r.abort()
  now=self.now+int((time.monotonic()-self.wall)*1000)
  def send(data):return r.fulfill(json=data,headers={'Access-Control-Allow-Origin':'*'})
  if u.path.endswith('/exchangeInfo'):
   return send({'symbols':[{'symbol':'BTCUSDT','quoteAsset':'USDT','baseAsset':'BTC','status':'TRADING','contractType':'PERPETUAL','pricePrecision':2}]})
  if u.path.endswith('/bookTicker'):
   return send([] if self.missing else [{'symbol':'BTCUSDT','bidPrice':str(price(now)),'askPrice':str(price(now)+.01),'time':now-25}])
  if q.get('symbol')!='BTCUSDT':return r.abort()
  if u.path.endswith('/klines'):
   iv=q.get('interval');st={'2h':STEP,'1h':H,'4h':4*H,'1d':DAY,'12h':12*H}.get(iv)
   if not st:return r.abort()
   n=int(q.get('limit',500));hi=min(now,int(q.get('endTime',now)));lo=int(q.get('startTime',(hi//st-n+1)*st))
   self.klines.append((iv,lo,hi));return send([tape(t,st)for t in range(lo,min(hi+1,lo+n*st),st)])
  if u.path.endswith('/fundingRate'):
   hi=min(now,int(q.get('endTime',now)));lo=int(q.get('startTime',hi-8*H));n=int(q.get('limit',1000));first=(lo+8*H-1)//(8*H)*(8*H)
   return send([{'symbol':'BTCUSDT','fundingTime':t,'markPrice':'100','fundingRate':'0.0001'} for t in range(first,min(hi+1,first+n*8*H),8*H)])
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
 page.set_default_timeout(20000);market=Market();errors=[];dialogs=[];accept=[False]
 page.on('pageerror',lambda e:errors.append(str(e)))
 def dlg(d):
  if d.type=='confirm':dialogs.append(d.message);d.accept()if accept[0]else d.dismiss()
  else:d.dismiss()
 page.on('dialog',dlg)
 page.context.route('**/*',market.route)
 page.route(re.compile('^'+re.escape(URL)+r'(?:\?.*)?$'),lambda r:r.fulfill(status=200,content_type='text/html; charset=utf-8',body=html))
 page.context.route_web_socket('**/*',lambda ws:None)
 page.clock.install(time=datetime.fromtimestamp(NOW/1000,tz=timezone.utc))
 page.add_init_script("""localStorage.setItem('pusula_terminal_v5',JSON.stringify({symKey:'BTCUSDT.P',tfKey:'2s',ind:{czf:false,arsiMtf:false},lib:{act:[]},favLists:[{id:'qa-list',name:'RANGE QA',pairs:['BTCUSDT.P','ETHUSDT']},{id:'qa-list2',name:'RANGE QA2',pairs:['WUSDT.P']}],watchActiveId:'qa-list',mobileWatchFavoriteId:'qa-list'}));""")
 L=page.locator
 def hit(sel):
  el=L(sel)if isinstance(sel,str)else sel
  el.scroll_into_view_if_needed()
  (el.tap if phone else el.click)()
 def saved():
  return page.evaluate("PusulaPaperRuntime.create('range').load()")
 def lane():
  return next(iter(saved()['lanes'].values()))
 def settime(t):
  market.set(t);page.clock.set_system_time(datetime.fromtimestamp(t/1000,tz=timezone.utc))
 try:
  page.goto(URL+'?mobile-ring=1&botCardV3=preview',wait_until='domcontentloaded')
  page.wait_for_function("window.__rangeQA && document.querySelector('#rangeBotCard') && window.__pcRangeConfirmFavoriteChange",timeout=30000)
  if phone:
   hit('#pcMobRingLaunch');hit('#pcMobRingDialog [data-ring-group=radar]');hit('#pcMobRingDialog [data-ring-action^=radar-bot-][aria-label*=GERAR]')
  else:hit('#workspaceRail [data-dock=scan]')
  page.wait_for_timeout(1800 if phone else 800)
  card=L('[data-unified-bot=range]');field=lambda k:card.locator('[data-field='+k+']');button=lambda name:card.get_by_role('button',name=name,exact=True)
  for attempt in range(3):
   if L('#rangeSettings').get_attribute('aria-expanded')=='true' and card.is_visible():break
   print('gear attempt',attempt,L('#rangeSettings').get_attribute('aria-expanded'),card.is_visible(),flush=True)
   if L('#rangeSettings').get_attribute('aria-expanded')!='true':hit('#rangeSettings')
   page.wait_for_timeout(700)
  expect(card).to_be_visible()
  warning=card.locator('.pc-unified-status')
  def check_header():
   page.wait_for_timeout(180)
   assert page.evaluate('window.scrollY')==0
   if not phone:
    t=page.locator('#topUndoBtn').bounding_box()
    assert t and t['y']>=0,t
  def no_test():
   expect(button('BOTU BAŞLAT')).to_be_enabled();hit(button('BOTU BAŞLAT'))
   expect(warning).to_contain_text('ÖNCE GEÇMİŞİ TEST ET');expect(warning).to_have_attribute('role','alert')
   expect(warning.locator('span')).to_have_css('font-size','18px')
   assert not page.evaluate("PusulaPaperRuntime.create('range').wasActive()");check_header()
  expect(field('scope')).to_have_value('');expect(warning).to_contain_text('Test Et → Kaydet → Botu Başlat');assert card.get_by_role('button',name='BOTU KUR',exact=True).count()==0;no_test()
  hit(field('test'));expect(warning).to_contain_text('Liste veya parite seç.');assert not saved()
  field('scope').select_option('fl:qa-list');field('frame').select_option('4h')
  expect(L('#gerarStrategyCard')).to_be_hidden();hit(field('strategy'));expect(L('#gerarStrategyCard')).to_be_visible()
  assert L('#gerarStrategyCard').locator('label').count()==2
  L('#gerarPeriod').fill('6');L('#gerarMultiplier').fill('2')
  hit(field('strategy'));expect(L('#gerarStrategyCard')).to_be_hidden();hit(field('strategy'));expect(L('#gerarStrategyCard')).to_be_visible();expect(L('#gerarPeriod')).to_have_value('6');expect(L('#gerarMultiplier')).to_have_value('2')
  field('from').fill('2025-01-01');field('to').fill('2025-03-25')
  expect(card.locator('.gerar-grid-info')).to_have_text('1 kombinasyon · Boş alan otomatik')
  no_test()
  before_calls=len(market.klines)
  warning.evaluate("(el)=>{window.__gerarProgress=[];new MutationObserver(()=>__gerarProgress.push(el.innerText)).observe(el,{subtree:true,childList:true,characterData:true});}")
  hit(field('test'));expect(warning).to_contain_text('Test tamamlandı. Kaydet, ardından botu başlat.',timeout=75000)
  expect(warning).to_contain_text('1/1 uygun profil');expect(warning).to_have_attribute('data-save-warning','true');expect(warning.locator('span')).to_have_css('font-size','18px');expect(warning).to_be_in_viewport()
  check_header()
  progress=page.evaluate('__gerarProgress');assert any('Parite 1/1' in x and '1 kombinasyon' in x and 'mum' in x.lower() for x in progress),progress
  assert any('Fonlama' in x or 'fonlama' in x for x in progress),progress
  print(engine,width,warning.inner_text(),flush=True)
  expected_start=FROM-72*DAY
  calls=[r for r in market.klines[before_calls:] if r[1]==expected_start]
  assert calls and all(r[0]=='4h' for r in calls),calls
  hit(button('BOTU BAŞLAT'));expect(warning).to_contain_text('Önce Kaydet’e bas.');expect(warning).to_have_attribute('data-save-warning','true');assert not saved()
  expect(button('KAYDET')).to_be_enabled();hit(button('KAYDET'));assert len(saved()['saved'])==1;expect(warning).to_contain_text('Ayarlar kaydedildi. Botu başlat.');expect(warning).to_have_attribute('data-save-warning','false')
  check_header()
  profile=next(iter(saved()['saved'].values()))['best'];assert profile['eligible'] and profile['manual'] and profile['frame']=='4h' and profile['period']==6 and profile['multiplier']==2,profile
  assert not saved()['lanes']
  # Explicit user changes must not reuse a different parite, timeframe, or parameter's receipt.
  field('scope').select_option('fl:qa-list2');no_test();assert not saved()['lanes']
  field('scope').select_option('fl:qa-list');field('frame').select_option('2h');no_test();assert not saved()['lanes']
  field('frame').select_option('4h');L('#gerarPeriod').fill('7');no_test();assert not saved()['lanes']
  L('#gerarPeriod').fill('6')
  expect(warning).to_contain_text('Kayıtlı test')
  expect(warning).not_to_contain_text('ÖNCE GEÇMİŞİ TEST ET')
  expect(warning).to_have_attribute('data-save-warning','false')
  # Empty is automatic; a partial invalid number must never be treated like that.
  for name,count,valid in [('gerarPeriod',21,'6'),('gerarMultiplier',20,'2')]:
   input_=L('#'+name);input_.fill('');expect(card.locator('.gerar-grid-info')).to_contain_text(str(count)+' kombinasyon')
   input_.focus();page.keyboard.type('-')
   observed=input_.evaluate('el=>({bad:el.validity.badInput,value:el.value})')
   if observed['bad']:
    expect(card.locator('.gerar-grid-info')).to_have_text('Geçersiz Periyot veya Range')
    expect(field('test')).to_be_disabled()
    no_test()
   else:
    # Some mobile engines refuse an invalid key entirely; no partial number enters.
    assert observed['value']=='',observed
   input_.fill(valid);expect(warning).to_contain_text('Kayıtlı test');expect(warning).to_have_attribute('data-save-warning','false')
   print('input guard',name,observed,flush=True)
  print('profile',profile['frame'],profile['period'],profile['multiplier'],profile['score'],flush=True)
  page.screenshot(path=str(APP.parent/f'gerar-{engine}-{width}-setup.png'))
  # KAYDET → BOTU BAŞLAT: auto-install the exact saved profile, not a different optimized one.
  hit(button('BOTU BAŞLAT'));page.wait_for_function("PusulaPaperRuntime.create('range').load()?.lanes && Object.values(PusulaPaperRuntime.create('range').load().lanes).length===1")
  expect(L('#rangeBadge')).to_have_text('Açık')
  check_header()
  assert lane()['profile']['frame']=='4h' and lane()['profile']['period']==6 and lane()['profile']['multiplier']==2
  assert not lane()['position']
  target=page.evaluate("""async({l,from})=>{const {rawSignals}=await import('./range-model.mjs?v=1');const day=86400000,step=parseInt(l.profile.frame)*3600000,p=t=>100+9*Math.sin((t-from)/day*1.1)+4*Math.cos((t-from)/day*.33),rows=[];for(let t=l.anchor;t<l.edge+10*day;t+=step)rows.push({t,o:p(t),h:Math.max(p(t),p(t+step))+1,l:Math.min(p(t),p(t+step))-1,c:p(t+step),v:1});const sig=rawSignals(rows,l.profile.period,l.profile.multiplier);return rows.find((r,i)=>r.t>=l.edge&&sig[i]).t+step;}""",{'l':lane(),'from':FROM})
  settime(target+1500);page.wait_for_function("PusulaPaperRuntime.create('range').load() && Object.values(PusulaPaperRuntime.create('range').load().lanes)[0].position",timeout=40000)
  print('open',lane()['position']['side'],lane()['position']['entryAt'],flush=True)
  if phone:
   # Use the actual mobile favorite overlay and its swipe-delete control.
   page.evaluate("__rangeQA.openSideTab('watch')")
   if not L('#pcMobHome').is_visible():hit('#pcMobSymBtn')
   row=L('.mh-swipe-row[data-mhpair="BTCUSDT.P"]');expect(row).to_be_visible();row.scroll_into_view_if_needed()
   def remove():
    b=row.bounding_box();x=b['x']+b['width']*.48;y=b['y']+b['height']/2
    row.evaluate('''(row,[x,y])=>{const emit=(kind,px)=>row.querySelector('.mh-row').dispatchEvent(new PointerEvent(kind,{pointerId:51,pointerType:'touch',isPrimary:true,bubbles:true,cancelable:true,clientX:px,clientY:y,button:0}));emit('pointerdown',x);for(const f of [.2,.4,.6,.8,1])emit('pointermove',x-85*f);emit('pointerup',x-85);}''',[x,y])
    expect(row).to_have_attribute('data-swipe-open','true');hit(row.locator('[data-mhremove]'))
  else:
   hit('#btnWatch');row=L('[data-wpair="BTCUSDT.P"]');expect(row).to_be_visible()
   def remove():
    row.hover();hit(row.locator('[data-remove-watch-pair]'))
  # Cancel: favorite stays, position stays and ledger unchanged.
  before=lane();remove();assert dialogs and 'çalışan bot' in dialogs[-1] and 'BTCUSDT.P' in dialogs[-1]
  assert page.evaluate("__rangeQA.state.favLists.find(x=>x.id==='qa-list').pairs.includes('BTCUSDT.P')")
  assert lane()['blocked']==False and lane()['position']['id']==before['position']['id']
  # Approve but the latest book is unavailable. Must latch and wait.
  accept[0]=True;market.missing=True;remove()
  page.wait_for_function("Object.values(PusulaPaperRuntime.create('range').load().lanes)[0].blocked")
  assert lane()['position'] is not None and not lane()['ledger']
  assert not page.evaluate("__rangeQA.state.favLists.find(x=>x.id==='qa-list').pairs.includes('BTCUSDT.P')")
  # Re-add before a good price: latch must survive. Recovery closes precisely once.
  page.evaluate("(()=>{__rangeQA.state.favLists.find(x=>x.id==='qa-list').pairs.push('BTCUSDT.P');__rangeQA.saveState();__rangeQA.renderWatchlist()})()")
  assert lane()['blocked'];market.missing=False
  page.wait_for_function("!Object.values(PusulaPaperRuntime.create('range').load().lanes)[0].position && Object.values(PusulaPaperRuntime.create('range').load().lanes)[0].ledger.length===1",timeout=30000)
  assert lane()['blocked'] and lane()['ledger'][0]['reason']=='Favoriden çıkarıldı'
  print('PASS cancel, removal, missing quote, re-add, only close',engine,width,flush=True)
  assert not market.externalWrites
  print('page errors',errors,flush=True)
  assert not any('range-' in e or 'RANGE' in e or 'null (reading' in e for e in errors),errors
 except Exception:
  print('FAIL status',L('[data-unified-bot=range] .pc-unified-status').count() and L('[data-unified-bot=range] .pc-unified-status').inner_text(),errors,dialogs,flush=True)
  page.screenshot(path=str(APP.parent/f'range-{engine}-{width}-failure.png'));raise
 finally:br.close();http.shutdown()

"""Offline TP catalog -> real indicator, Worker output, settings, alarm options and persistence."""
import os,math,re,json
from datetime import datetime,timezone
from urllib.parse import parse_qs,urlsplit
from playwright.sync_api import sync_playwright,expect
url=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:19001/')
assert urlsplit(url).hostname in ('127.0.0.1','localhost','::1')
now=int(datetime(2026,6,1,12,1,tzinfo=timezone.utc).timestamp()*1000)
H=3600000
frames={**{str(n)+'m':n*60000 for n in [1,3,5,15,30]},**{str(n)+'h':n*H for n in [1,2,4,6,8,12]},'1d':24*H,'1w':168*H}
def tape(t,step):
 i=(t//step)%2000
 c=lambda j:100+math.sin(j/9)*8+math.cos(j/25)*4+j*.006+(4 if j%73==0 else 0)
 o,c1=c(i-1),c(i);v=900 if i%19==0 else 100+i%23
 return [t,o,max(o,c1)+1,min(o,c1)-1,c1,v,t+step-1,1000,20,5,500,0]
fixture="""window.tpQA={ready:()=>!isLoading&&bars.length>90&&openingChart!==loadSeq,
 inst:()=>state.lib.act.find(x=>x.id==='p_tp'),
 out:()=>{const i=state.lib.act.find(x=>x.id==='p_tp');if(!i)return null;const o=pineChartResults.get(i.uid)?.out||pineCache.get(i.uid)?.out;
  if(!o)return null;return {err:o.err,tp:o.builtinTP,inputs:o.inputs?.length,shapes:[...new Set(o.shapes.map(s=>s.title))],
    alarms:o.alertConds.map(a=>({title:a.title,count:a.bars.length})),lines:o.lines.filter(l=>!l.d).length,
    labels:o.labels.filter(l=>!l.d).map(l=>l.text),fills:o.linefills.filter(l=>!l.d&&!l.a?.d&&!l.b?.d).length,
    table:Object.values(o.tables[0]?.cells||{}),styles:o.styles.filter(s=>s.kind==='shape').map(s=>s.title)};
 },labelY:()=>{const i=state.lib.act.find(x=>x.id==='p_tp'),o=i&&(pineChartResults.get(i.uid)?.out||pineCache.get(i.uid)?.out);return o?.labels.filter(l=>!l.d).map(l=>scale.y(l.y))||[];},
 manual:()=>{const range={lo:scale.loPad,hi:scale.loPad+(scale.hiPad-scale.loPad)*.91,lg:scale.lg};view.manual=range;sched();return range;},
 scaleBounds:()=>({lo:scale.loPad,hi:scale.hiPad,lg:scale.lg}),
 reset:()=>{view.manual=null;sched();},
 visible:()=>{const i=state.lib.act.find(x=>x.id==='p_tp');return !!i&&chartIndicatorVisible('pine:'+i.uid);},
 field:(name)=>indicatorSession.fields.findIndex(f=>f.title===name),dialog:()=>!!indicatorSession};\n"""
def tpQA_errors(errors):
 return [e for e in errors if not re.fullmatch(r'/(?:www|fapi)\.binance\.com/(?:fapi/v1|api/v3)/(?:ticker/24hr|klines)(?:\?.*)? due to access control checks\.',e)]
with sync_playwright() as pw:
 engine=os.getenv('PUSULA_BROWSER_ENGINE','chromium')
 browser=pw.webkit.launch() if engine=='webkit' else pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in map(int,os.getenv('PUSULA_WIDTHS','1366 390 320 430').split()):
  phone=width<768
  page=browser.new_page(viewport={'width':width,'height':844},locale='tr-TR',is_mobile=phone,has_touch=phone,service_workers='block')
  page.set_default_timeout(15000);errors=[];writes=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda m:errors.append(m.text) if '[Pine main]' in m.text or '[PusulaChart draw]' in m.text else None)
  def route(r):
   req=r.request;u=urlsplit(req.url);q={k:v[0] for k,v in parse_qs(u.query).items()}
   if req.method!='GET':
    if not req.url.startswith(url):writes.append(req.url)
    return r.abort()
   if req.url.startswith(url):
    if req.resource_type=='document':
     res=r.fetch();body=res.text();key='accountWorkspace.canApplyAutomatically(()=>';assert body.count(key)==1
     return r.fulfill(response=res,body=body.replace(key,fixture+key))
    return r.continue_()
   def send(x):return r.fulfill(json=x,headers={'Access-Control-Allow-Origin':'*'})
   # The terminal loads background headlines/quotes independent of TP. Return
   # realistic empty, same-origin-safe fixtures rather than letting the browser
   # report CORS exceptions from intentionally blocked unrelated requests.
   if u.hostname=='news.treeofalpha.com':return send([])
   if u.hostname=='min-api.cryptocompare.com':return send({'Data':[]})
   if u.hostname=='api.rss2json.com':return send({'status':'ok','items':[]})
   if u.hostname=='api.allorigins.win':
    if 'treeofalpha.com' in q.get('url','') or 'ff_calendar' in q.get('url',''):return send([])
    return r.fulfill(body='<?xml version="1.0"?><rss version="2.0"><channel></channel></rss>',content_type='application/rss+xml',headers={'Access-Control-Allow-Origin':'*'})
   if u.hostname=='pusula-veri.coinozof.workers.dev' and u.path=='/quotes':return send({'quotes':[]})
   if not re.match(r'^/(?:fapi/v1|api/v3)/',u.path):return r.abort()
   if u.path.endswith('/ticker/24hr'):
    rows=[{'symbol':'BTCUSDT','lastPrice':'100','priceChangePercent':'0','volume':'20','quoteVolume':'2000'}]
    return send(next((x for x in rows if x['symbol']==q.get('symbol')),rows))
   if u.path.endswith('/exchangeInfo'):return send({'symbols':[{'symbol':'BTCUSDT','baseAsset':'BTC','quoteAsset':'USDT','status':'TRADING','contractType':'PERPETUAL','pricePrecision':2}]})
   if u.path.endswith('/klines') and q.get('symbol')=='BTCUSDT' and q.get('interval') in frames:
    step=frames[q['interval']];hi=min(now,int(q.get('endTime',now)));n=int(q.get('limit',500));lo=int(q.get('startTime',(hi//step-min(n,350)+1)*step));return send([tape(t,step) for t in range(lo,min(hi+1,lo+n*step),step)])
   if u.path.endswith('/ticker/bookTicker'):return send([{'symbol':'BTCUSDT','bidPrice':'100','askPrice':'100.1','time':now}])
   return r.abort()
  page.route('**/*',route);page.route_web_socket('**/*',lambda ws:None)
  page.clock.install(time=datetime.fromtimestamp(now/1000,tz=timezone.utc))
  page.add_init_script(r"""if(!localStorage.getItem('pusula_terminal_v5'))localStorage.setItem('pusula_terminal_v5', JSON.stringify({symKey:'BTCUSDT.P',tfKey:'4s',ind:{czf:false,arsiMtf:false},lib:{act:[]},favLists:[{id:'tp-qa',name:'TP QA',pairs:['BTCUSDT.P']}],watchActiveId:'tp-qa',mobileWatchFavoriteId:'tp-qa'}));
    window.tpPainted=[];const originalFillText=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(t,...a){if(/^(SPB \[JOAT\]|BUY |SELL |SL |TP[123] )/.test(String(t)))tpPainted.push(String(t));return originalFillText.call(this,t,...a);};
  """)
  def hit(sel):
   el=page.locator(sel) if isinstance(sel,str) else sel
   (el.tap if phone else el.click)()
  def goto():
   page.goto(url+'?mobile-ring=1',wait_until='domcontentloaded',timeout=45000)
   page.wait_for_function('window.tpQA && tpQA.ready()',timeout=45000)
  def wait_out():
   page.wait_for_function('tpQA.out() && tpQA.out().tp && !tpQA.out().err',timeout=45000)
   return page.evaluate('tpQA.out()')
  def orb(uid):
   pill=page.locator('[data-chart-indicator="pine:'+uid+'"]')
   expect(pill).to_be_visible()
   if not pill.evaluate('p=>p.classList.contains("orb-open")'):hit(pill.locator('.ind-orb-ball'))
   expect(pill).to_have_class(re.compile('orb-open'))
   return pill
  def settings(uid):
   pill=orb(uid);hit(pill.locator('[data-indicator-settings]'))
   expect(page.locator('#indModal')).to_be_visible()
  def field(title):
   index=page.evaluate('title=>tpQA.field(title)',title)
   assert index>=0,title
   return page.locator(f'#indModal [data-ind-field="{index}"]').first
  try:
   goto()
   if page.locator('#openIndModalBtn').is_visible():hit('#openIndModalBtn')
   else:
    hit('#pcMobRingLaunch');hit('#pcMobRingDialog [data-ring-group=tools]')
    hit('#pcMobRingDialog [data-ring-action=library]')
   expect(page.locator('#libModal')).to_be_visible()
   page.locator('#libQ').fill('TP')
   row=page.locator('#libMain .lib-row[data-id="p_tp"]')
   expect(row).to_be_visible();expect(row.locator('.lib-nm')).to_have_text('TP')
   hit(row.locator('.lib-nm'));expect(row.locator('.lib-nm')).to_have_attribute('aria-pressed','true')
   hit('#libClose')
   out=wait_out()
   assert out['inputs']==26 and out['lines']>2 and out['fills']>0 and len(out['labels'])==5,out
   assert set(out['styles'])=={'Near Upper Band','Near Lower Band','Break Up','Break Down'}
   assert all(a['count']>0 for a in out['alarms']),out['alarms']
   assert len(out['table'])==28 and all(c.get('bg') and c.get('size') for c in out['table'])
   page.wait_for_function("tpPainted.includes('SPB [JOAT]') && tpPainted.some(t=>/^TP1 /.test(t))",timeout=25000)
   uid=page.evaluate('tpQA.inst().uid')
   page.screenshot(path=os.path.join(os.path.dirname(os.path.dirname(__file__)),'..',f'tp-{engine}-{width}.png'))
   if width<=320:
    # The live canvas label positions must preserve their true prices without
    # sitting under the wrapped OHLC header. Manual zoom is never overridden.
    assert min(page.evaluate('tpQA.labelY()'))>=98,page.evaluate('tpQA.labelY()')
    manual=page.evaluate('tpQA.manual()')
    page.wait_for_function('m=>Math.abs(tpQA.scaleBounds().lo-m.lo)<1e-8&&Math.abs(tpQA.scaleBounds().hi-m.hi)<1e-8&&tpQA.scaleBounds().lg===m.lg',arg=manual,timeout=15000)
    page.evaluate('tpQA.reset()')
    page.wait_for_function('Math.min(...tpQA.labelY())>=98',timeout=15000)
   # Real alarm modal offers the two source conditions, not guessed labels;
   # do not create an alarm or make a live request.
   pill=orb(uid);hit(pill.locator('[data-pine-al]'))
   expect(page.locator('#tvAlarmModal')).to_be_visible()
   expect(page.locator('#tvaSrcSel')).to_contain_text('SPB Break Up')
   expect(page.locator('#tvaSrcSel')).to_contain_text('SPB Break Down');hit('#tvaCloseBtn')
   settings(uid)
   hit('#indTabInputs')
   field('Gradient Steps').fill('1')
   field('Deviation Multiplier').fill('1.7')
   if field('Show Dashboard').is_checked():hit(field('Show Dashboard'))
   hit('#indTabStyle');assert page.locator('#indPanelStyle').locator('[data-ind-field]').count()>=4
   hit('#indTabVisibility');assert page.locator('#indPanelVisibility').locator('[data-ind-field]').count()>=1
   hit('#indForm .indicator-confirm');expect(page.locator('#indModal')).to_be_hidden()
   page.wait_for_function("tpQA.inst().inputs['Channel Settings / Gradient Steps']===1")
   page.wait_for_function('tpQA.out() && !tpQA.out().err && tpQA.out().table.length===0',timeout=45000)
   # Eye off then on using its real visible chart control.
   pill=orb(uid);hit(pill.locator('[data-ind-eye]'));page.wait_for_function('!tpQA.visible()')
   pill=orb(uid);hit(pill.locator('[data-ind-eye]'));page.wait_for_function('tpQA.visible()')
   goto();assert page.evaluate("tpQA.inst().inputs['Channel Settings / Gradient Steps']") == 1
   assert page.evaluate("tpQA.inst().inputs['Channel Settings / Deviation Multiplier']") == 1.7
   assert page.evaluate("tpQA.inst().inputs['Dashboard / Show Dashboard']") is False
   out=wait_out();assert not out['table']
   assert tpQA_errors(errors)==[],errors
   assert not writes,writes
   print(engine,width,'PASS TP catalog, real Pine/paint, 26 inputs, four styles, alerts, eye and reload',flush=True)
  except Exception:
   print(engine,width,'FAIL',errors,page.evaluate('window.tpQA?.out()') if page.url.startswith(url) else None,flush=True)
   page.screenshot(path=os.path.join(os.path.dirname(os.path.dirname(__file__)),'..',f'tp-{engine}-{width}-failure.png'));raise
  finally:page.close()
 browser.close()

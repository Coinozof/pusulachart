"""GERAR observed paper fill overlays: real chart frame/market/eye controls; no exchange writes."""
import os,math,re,json
from datetime import datetime,timezone
from urllib.parse import parse_qs,urlsplit
from playwright.sync_api import sync_playwright,expect
url=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:18971/')
assert urlsplit(url).hostname in ('127.0.0.1','localhost','::1')
now=int(datetime(2026,6,1,12,1,tzinfo=timezone.utc).timestamp()*1000)
H=3600000
frames={'30m':H//2,'1h':H,'2h':2*H,'4h':4*H,'6h':6*H,'8h':8*H,'12h':12*H,'1d':24*H}
def tape(t,step):
 x=100+math.sin(t/(4*H)/7)*2;y=100+math.sin((t+step)/(4*H)/7)*2
 return [t,x,max(x,y)+.4,min(x,y)-.4,y,10,t+step-1,1000,20,5,500,0]
fixture="""window.__gerarChartQA={frame:setTimeframe,market:s=>pickSym(resolveSym(s)),sched,view:()=>({sym:curSym.s,src:curSym.src,tf:curTf.k,n:bars.length})};\n"""
with sync_playwright() as pw:
 engine=os.environ.get('PUSULA_BROWSER_ENGINE','chromium')
 browser=pw.webkit.launch() if engine=='webkit' else pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in map(int,os.environ.get('PUSULA_BOT_WIDTHS','1366 390').split()):
  page=browser.new_page(viewport={'width':width,'height':900},locale='tr-TR',is_mobile=width<768,has_touch=width<768,service_workers='block')
  page.set_default_timeout(25000)
  errors=[];writes=[];page.on('pageerror',lambda e:errors.append(str(e)))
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
   if not re.match(r'^/(?:fapi/v1|api/v3)/',u.path):return r.abort()
   def send(x):return r.fulfill(json=x,headers={'Access-Control-Allow-Origin':'*'})
   if u.path.endswith('/exchangeInfo'):
    return send({'symbols':[{'symbol':s+'USDT','baseAsset':s,'quoteAsset':'USDT','status':'TRADING','contractType':'PERPETUAL','pricePrecision':2} for s in ['BTC','ETH']]})
   if u.path.endswith('/klines') and q.get('symbol') in ['BTCUSDT','ETHUSDT'] and q.get('interval') in frames:
    step=frames[q['interval']];hi=min(now,int(q.get('endTime',now)));n=int(q.get('limit',500));lo=int(q.get('startTime',(hi//step-min(n,200)+1)*step));return send([tape(t,step) for t in range(lo,min(hi+1,lo+n*step),step)])
   return r.abort()
  page.route('**/*',route);page.route_web_socket('**/*',lambda ws:None)
  page.clock.install(time=datetime.fromtimestamp(now/1000,tz=timezone.utc))
  page.add_init_script("""localStorage.setItem('pusula_terminal_v5',JSON.stringify({symKey:'ETHUSDT.P',tfKey:'4s',favTfs:['30d','1s','2s','4s'],customTfs:[{k:'8s',lbl:'8 Saat',ms:28800000,bi:'8h',yi:'60m',yr:'6mo',agg:true,custom:true}],ind:{czf:false,arsiMtf:false},lib:{act:[]},favLists:[{id:'gerar-qa',name:'GERAR QA',pairs:['ETHUSDT.P','BTCUSDT.P','ETHUSDT']}],watchActiveId:'gerar-qa',mobileWatchFavoriteId:'gerar-qa'}));""")
  page.goto(url+'?mobile-ring=1&botCardV3=preview',wait_until='domcontentloaded')
  page.wait_for_function("window.__gerarChartQA&&document.querySelector('#chartBotOrb-range')&&__gerarChartQA.view().n>60",timeout=35000)
  page.evaluate("""()=>{const paint=window.__pcPaintOtherBots;
   window.__pcPaintOtherBots=(ctx,e)=>{
    const text=[],fills=[],paths=[],coords=[];let path=[];
    const names=['fillText','fillRect','beginPath','moveTo','lineTo','fill'],old=Object.fromEntries(names.map(k=>[k,ctx[k]]));
    for(const k of names)ctx[k]=function(...args){if(k==='fillText'){text.push(args[0]);coords.push([args[0],args[1],args[2],ctx.fillStyle]);}else if(k==='fillRect')fills.push([ctx.fillStyle,...args]);else if(k==='beginPath')path=[];else if(k==='moveTo'||k==='lineTo')path.push(args);else if(k==='fill')paths.push([ctx.fillStyle,path.slice()]);return old[k].apply(ctx,args);};
    try{paint(ctx,e);}finally{for(const k of names)ctx[k]=old[k];}
    window.__gerarRendered={s:e.curSym.s,src:e.curSym.src,ms:e.curTf.ms,text,fills,paths,coords,bars:e.bars,i0:e.i0,i1:e.i1,xs:e.bars.map((_,i)=>e.xOf(i)),serial:(window.__gerarRendered?.serial||0)+1};
   };__gerarChartQA.sched();}""")
  page.wait_for_function("window.__gerarRendered&&__gerarRendered.s==='ETHUSDT.P'&&__gerarRendered.ms===14400000&&__gerarRendered.bars.length>60")
  # Three real entry records and two matched reversal closes; a separate
  # favorite-removal exit is visible without inventing a new fill.
  recordIds=page.evaluate("""()=>{const e=__gerarRendered,step=e.ms,i=Math.max(e.i0+3,e.i1-10),t=n=>e.bars[i+n].t+1,
    sessionStart=e.bars[0].t-10*step,price=n=>e.bars[i+n].c,base={symbol:'ETHUSDT',sym:'ETHUSDT.P',frame:'4h',tf:'4h',testExchange:'bnf',market:'BINANCE_USDM',botTag:'GERAR-CZF',qty:1,initialQty:1,status:'open',sessionStart};
    const fill=(n,side,amount,scope='one')=>({...base,id:'BINANCE_USDM|'+scope+'|ETHUSDT|'+sessionStart+'|'+(t(n)-1)+'|'+side,signalAt:t(n)-1,entryAt:t(n),side,entry:price(n),initialMargin:amount,cashAtEntry:amount});
    const a={...fill(0,1,100),status:'closed',exitAt:t(2),exit:price(2),net:5,reason:'Ters sinyal'},
    b={...fill(2,-1,235),status:'closed',exitAt:t(4),exit:price(4),net:-3,reason:'Ters sinyal'},
    c=fill(4,1,175.25),
    d={...fill(6,-1,100,'separate'),entryAt:e.bars[0].t-step,status:'closed',exitAt:t(6),exit:price(6),net:2.25,reason:'Favoriden çıkarıldı'};
    const rejected=[{...c,id:'missing',frame:null,tf:null},{...c,id:'spot',testExchange:'bn',market:'BINANCE_SPOT'},{...c,id:'conflict',frame:'2h',tf:'4h'},{...c,id:'preview',preview:true}];
    window.__pcResearchBotResult('range',{ledger:[a,b,d],openPositions:[c,...rejected],pendingOrders:[]},false);
    window.__pcOtherBotBacktest('range',[{...a,id:'test-only'}]);
    window.__gerarFixture={times:[t(0),t(2),t(4),t(6)]};
    return [a.id,b.id,c.id,d.id];}""")
  page.wait_for_function("document.querySelector('#chartBotOrb-range').hidden")
  if width>=768:page.locator('#workspaceRail [data-dock=scan]').click()
  else:
   for sel in ['#pcMobRingLaunch','#pcMobRingDialog [data-ring-group=radar]','#pcMobRingDialog [data-ring-action^=radar-bot-][aria-label*=GERAR]']:
    page.locator(sel).tap()
  card=page.locator('#rangeBotCard');expect(card).to_be_visible()
  eye=card.locator('[data-summary-action=eye]');expect(eye).to_be_enabled()
  eye.scroll_into_view_if_needed();(eye.tap if width<768 else eye.click)()
  expect(page.locator('#chartBotOrb-range')).to_have_attribute('data-visible','true')
  def wait_draw(symbol,h,show,src=None):
   page.evaluate('__gerarChartQA.sched()')
   page.wait_for_function("""({symbol,h,show,src})=>{const e=window.__gerarRendered;if(!e||e.s!==symbol||e.ms!==h||src&&e.src!==src||e.bars.length<20)return false;return show?e.text.includes('AL')&&e.text.includes('SAT')&&e.text.includes('ÇIKIŞ'):e.text.length===0&&e.fills.length===0&&e.paths.length===0;}""",arg={'symbol':symbol,'h':h*H,'show':show,'src':src})
   out=page.evaluate("""()=>{const {text,fills,paths,coords,serial}=__gerarRendered;return {text,fills,paths,coords,serial}}""")
   if show:
    assert out['text']==['AL','100$','+5$','SAT','235$','-3$','AL','175,25$','ÇIKIŞ','+2,25$'],out
    assert len(out['fills'])==7 and len(out['paths'])==8,out
    assert [f[0] for f in out['fills'] if f[-1]==22]==['#26a69a','#ef5350','#26a69a'],out
    anchor=page.evaluate("""()=>{const e=__gerarRendered,f=__gerarFixture,at=t=>{let i=e.bars.findIndex(b=>b.t<=t&&t<b.t+e.ms);return e.xs[i]};return f.times.map(at)}""")
    coords=out['coords'];expected_indices=[0,0,1,1,1,2,2,2,3,3]
    for c,i in zip(coords,expected_indices):assert abs(c[1]-anchor[i])<.01,(c,anchor)
    a,amount_a,positive,b,amount_b,negative,c,amount_c,close,net_c=coords
    assert amount_a[2]==a[2]+11 and amount_b[2]==b[2]-11 and amount_c[2]==c[2]+11,coords
    assert positive[2]>b[2] and positive[3]=='#087d45',coords
    assert negative[2]<c[2] and negative[3]=='#c42735',coords

   else:assert not out['text'] and not out['paths'] and not out['fills'],out
   print(engine,width,symbol,h,show,'PASS',flush=True)
   return out
  wait_draw('ETHUSDT.P',4,True)
  # Invoke the same chart change entrypoint as the timeframe toolbar. No
  # swap/reprojection of earlier GERAR records allowed.
  for key,h in [('30d',.5),('1s',1),('2s',2),('6s',6),('8s',8),('12s',12),('1G',24),('4s',4)]:
   page.evaluate("(key)=>__gerarChartQA.frame(key)",key)
   wait_draw('ETHUSDT.P',h,h==4)
  # Same ticker, wrong contract or exchange.
  for symbol,src in [('BTCUSDT.P','bnf'),('ETHUSDT','bn'),('ETHUSDT.P','bnf')]:
   page.evaluate("(s)=>__gerarChartQA.market(s)",symbol)
   wait_draw(symbol,4,symbol=='ETHUSDT.P',src)
  # Hide from the actual chart orb; show again, then remove this layer.
  # Dismiss the Radar pane so the mobile chart controls are accessible.
  if width<768:
   page.locator('#dockToggle').tap()
  orb=page.locator('#chartBotOrb-range');ball=orb.locator('.ict-ball')
  if ball.get_attribute('aria-expanded')!='true':ball.click()
  chart_eye=orb.locator('.ict-drawer button:nth-child(3)');expect(chart_eye).to_be_visible()
  chart_eye.click();expect(orb).to_have_attribute('data-visible','false')
  wait_draw('ETHUSDT.P',4,False)
  if ball.get_attribute('aria-expanded')!='true':ball.click()
  chart_eye.click();expect(orb).to_have_attribute('data-visible','true')
  wait_draw('ETHUSDT.P',4,True)
  if ball.get_attribute('aria-expanded')!='true':ball.click()
  orb.locator('.ict-drawer button:nth-child(4)').click();expect(orb).not_to_be_visible()
  wait_draw('ETHUSDT.P',4,False)
  assert not errors,errors
  assert not writes,writes
  page.close()
 browser.close()

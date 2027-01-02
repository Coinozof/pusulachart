"""GERAR style via the visible indicator, chart animation, independent layouts and quota. Local fixtures only."""
import os,math,re
from datetime import datetime,timezone
from urllib.parse import parse_qs,urlsplit
from playwright.sync_api import sync_playwright,expect
url=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:19407/')
assert urlsplit(url).hostname in ('127.0.0.1','localhost','::1')
now=int(datetime(2026,6,1,12,1,tzinfo=timezone.utc).timestamp()*1000)
H=3600000
frames={'30m':H//2,'1h':H,'2h':2*H,'4h':4*H,'6h':6*H,'8h':8*H,'12h':12*H,'1d':24*H}
def tape(t,step):
 x=100+math.sin(t/(4*H)/7)*2;y=100+math.sin((t+step)/(4*H)/7)*2
 return [t,x,max(x,y)+.4,min(x,y)-.4,y,10,t+step-1,1000,20,5,500,0]
with sync_playwright() as pw:
 engine=os.environ.get('PUSULA_BROWSER_ENGINE','chromium')
 browser=pw.webkit.launch() if engine=='webkit' else pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in map(int,os.environ.get('PUSULA_BOT_WIDTHS','1366').split()):
  for mode in os.getenv('MODES','guest user').split():
   print(engine,width,mode,flush=True)
   page=browser.new_page(viewport={'width':width,'height':768},locale='tr-TR',is_mobile=width<768,has_touch=width<768,service_workers='block')
   page.set_default_timeout(12000)
   errors=[];writes=[];page.on('pageerror',lambda e:errors.append(str(e)))
   def route(r):
    req=r.request;u=urlsplit(req.url);q={k:v[0] for k,v in parse_qs(u.query).items()}
    if req.method!='GET':
     if req.url==url+'v1/account':
      return r.fulfill(json={'account':{'handle':'pusulatest','id':'a'*32,'name':'Test'},'devices':[{'current':True,'expires':now+30000}]})
     if not req.url.startswith(url):writes.append(req.url)
     return r.abort()
    if req.url.startswith(url):
     if req.resource_type=='document':
      res=r.fetch();body=res.text()
      body=body.replace('accountWorkspace.canApplyAutomatically(()=>','window.testView=()=>({curTf,curSym,bars,state,appStorage,accountWorkspace,saveState,readLayoutStore});accountWorkspace.canApplyAutomatically(()=>');return r.fulfill(response=res,body=body)
     return r.continue_()
    if not re.match(r'^/(?:fapi/v1|api/v3)/',u.path):return r.abort()
    def send(x):return r.fulfill(json=x,headers={'Access-Control-Allow-Origin':'*'})
    if u.path.endswith('/ticker/24hr'):
     rows=[{'symbol':s+'USDT','lastPrice':'100','priceChangePercent':'0','volume':'20','quoteVolume':'2000'} for s in ['BTC','ETH','FET']]
     return send(next((r for r in rows if r['symbol']==q.get('symbol')),rows))
    if u.path.endswith('/exchangeInfo'):
     return send({'symbols':[{'symbol':s+'USDT','baseAsset':s,'quoteAsset':'USDT','status':'TRADING','contractType':'PERPETUAL','pricePrecision':2} for s in ['BTC','ETH','FET']]})
    if u.path.endswith('/klines') and q.get('symbol') in ['BTCUSDT','ETHUSDT','FETUSDT'] and q.get('interval') in frames:
     step=frames[q['interval']];hi=min(now,int(q.get('endTime',now)));n=int(q.get('limit',500));lo=int(q.get('startTime',(hi//step-min(n,200)+1)*step));return send([tape(t,step) for t in range(lo,min(hi+1,lo+n*step),step)])
    return r.abort()
   page.route('**/*',route);page.route_web_socket('**/*',lambda ws:None)
   page.clock.install(time=datetime.fromtimestamp(now/1000,tz=timezone.utc))
   # Listen only to the synthetic localhost account, including across reloads.
   # Avoid aborting an in-flight WebKit POST when this test reloads the page.
   page.add_init_script("""(()=>{
    const origFetch=window.fetch;
    window.fetch=async function(path,options){
      if(path!=='/v1/account/workspace')return origFetch.call(this,path,options);
      const args=JSON.parse(options.body), cloud=JSON.parse(localStorage.qaCloud||'{"revision":1}');
      if(args.action==='workspaceSave'){
        if(args.revision!==cloud.revision)return new Response('{}',{status:409});
        cloud.revision++; cloud.data=args.data; cloud.at=Date.now();
        localStorage.qaCloud=JSON.stringify(cloud);
      }
      return new Response(JSON.stringify(cloud),{headers:{'Content-Type':'application/json'}});
    }
    if(sessionStorage.seeded)return;sessionStorage.seeded='1';
    let key='pusula_terminal_v5',chart=JSON.stringify({symKey:'FETUSDT.P',tfKey:'1G',ind:{czf:false,arsiMtf:false},lib:{act:[{uid:'qa1',id:'s_gerar_range',inputs:{}}]},favLists:[{id:'gerar-qa',name:'GERAR QA',pairs:['FETUSDT.P','BTCUSDT.P','ETHUSDT.P']}],watchActiveId:'gerar-qa',mobileWatchFavoriteId:'gerar-qa'});
    if('MODE'.startsWith('user')){
      sessionStorage.setItem('pusula_account_workspace_v1',JSON.stringify({id:'a'.repeat(32),handle:'pusulatest',revision:1,data:{[key]:chart}}));
      sessionStorage.setItem('pusula_account_session_v1',JSON.stringify({handle:'pusulatest',token:'b'.repeat(64)}));
    }else localStorage.setItem(key,chart);
   })()""".replace('MODE',mode))
   page.goto(url,wait_until='domcontentloaded',timeout=30000)
   page.wait_for_function("""window.testView && document.querySelector('[data-indicator-settings="pine:qa1"]') && testView().bars.length>25""",timeout=30000)
   page.wait_for_timeout(500)
   L=page.locator
   def hit(sel):
    el=L(sel) if isinstance(sel,str) else sel
    (el.tap if width<768 else el.click)()
   get=lambda expr:page.evaluate("()=>{const {curTf,curSym,bars,state,accountWorkspace,appStorage,saveState,readLayoutStore}=testView(); return "+expr+";}")
   signed=mode.startswith('user')
   def ready():
    page.wait_for_function("""window.testView && document.querySelector('[data-indicator-settings="pine:qa1"]') && testView().bars.length>25""",timeout=25000)
    if signed:page.wait_for_function("testView().accountWorkspace.paperOwner()")
    assert get("[curSym.s,curTf.k]")==['FETUSDT.P','1G']
   ready()
   pill='[data-chart-indicator="pine:qa1"]'
   def indicator():
    hit(pill+' .ind-orb-ball')
    hit(pill+' [data-indicator-settings]')
    hit('#indTabStyle')
   def indicator_other(edit=False,second=True):
    hit('#indTabInputs')
    sample=L('#indPanelInputs input[aria-label="Sampling Period"]')
    if edit:sample.fill('8')
    else:assert float(sample.input_value())==(8 if second else 6)
    hit('#indTabVisibility')
    visible=L('#indPanelVisibility input[type=checkbox]').first
    if edit:hit(visible)
    else:assert visible.is_checked() is not second
    hit('#indTabStyle')
   fields=['High Target','Low Target','High Target Range','Low Target Range']
   def box(field):return L('#indPanelStyle input[aria-label="'+field+'"]')
   def toggle():
    for field in fields:hit(box(field))
   def check_style(wanted):
    for field in fields:assert box(field).is_checked()==wanted
    for field in ['Range Filter','AL','SAT','Kutular','Etiketler']:assert box(field).is_checked()
    assert not box('Mum rengi').is_checked()
   def chart_toggle():
    if width<768:
     hit("#pcMobSettingsBtn")
     hit("[data-mobile-themes]")
    else:hit("#chartSetBtn")
    hit('[data-cstab="scales"]')
    assert not L('[data-cs="smoothZoomScroll"]').is_checked()
    hit('label:has([data-cs="smoothZoomScroll"]) span')
    hit('#chartSetDone')
   def named(selector):
    hit('#studioProfile')
    hit(selector)
   def switch(id):
    named('[data-pqm-load="'+id+'"] .pqm-lay-name')
   raw="JSON.parse(appStorage.getItem('pusula_terminal_v5'))"
   confirm='#indForm .indicator-confirm'
   if width>=768:
    named('[data-pqm="save"]')
    first=get("readLayoutStore().holder.activeLayoutId")
    print("save",first)
    page.once("dialog",lambda d:d.accept("İkinci"))
    named('[data-pqm="newLayout"]')
    second=get("readLayoutStore().holder.activeLayoutId")
    print("new",second)
    assert first!=second
    hit('#drawTools [data-lt="lockAll"]')
    get("""(()=>{state.watchMetricPeriods={funding:'8'};state.savedDrawDef.hline={width:5,color:'#333333'};state.favoriteDrawTools=['hline'];state.draw['FETUSDT.P']=[{id:'test-line',type:'hline',pts:[{t:bars.at(-25).t,p:99}],style:{width:2,color:'#444444'}}];state.favLists[0].pairs.push('SOLUSDT.P');state.modCfg={cme:{width:48}};state.journal=[{id:'qa',source:'ai_sim',sym:'ETHUSDT.P',status:'open',qty:3}];return saveState()})()""")
   chart_toggle()
   indicator()
   check_style(True)
   if width>=768:indicator_other(edit=True)
   toggle()
   check_style(False)
   assert get("saveState()")
   assert not get(raw+".lib.act[0].appearance?.series")
   hit(confirm)
   expect(L('#indModal')).to_be_hidden()
   assert get(raw+".set.smoothZoomScroll") and len(get(raw+".lib.act[0].appearance.series"))==4
   print("save OK")
   if width>=768:
    def check(second):
     assert get("state.set.smoothZoomScroll") is second
     assert get("state.lockAll") is second
     assert get("state.savedDrawDef.hline?.width===5") is second
     assert get("state.favoriteDrawTools.includes('hline')") is second
     assert get("state.draw['FETUSDT.P']?.[0]?.id==='test-line'") is second
     assert get("state.watchMetricPeriods.funding==='8'") is second
     assert get("state.modCfg?.cme?.width===48") is second
     assert get("state.journal[0].id==='qa' && state.favLists[0].pairs.includes('SOLUSDT.P')")
     assert get("readLayoutStore().holder.layouts.every(l=>!['favLists','alarms','journal','profile','sigLogs','avwap3xgRun'].some(k=>k in l.snapshot.state))")
     indicator()
     check_style(not second)
     indicator_other(second=second)
     hit('#indCancelBtn')
    check(True)
    switch(first)
    check(False)
    switch(second)
    check(True)
    print("switch OK")
   if signed:
    page.wait_for_function("""localStorage.qaCloud && !testView().accountWorkspace.dirty()""")
    assert get("JSON.parse(JSON.parse(localStorage.qaCloud).data['pusula_terminal_v5']).set.smoothZoomScroll")
    assert get("!localStorage.getItem('pusula_terminal_v5')")
    # Restore from the acknowledged mock server revision, not the in-tab draft.
    page.evaluate("""()=>{sessionStorage.setItem('pusula_account_workspace_v1',JSON.stringify({id:'a'.repeat(32),handle:'pusulatest',...JSON.parse(localStorage.qaCloud)}))}""")
   page.reload(wait_until='domcontentloaded',timeout=30000)
   ready()
   assert get("state.set.smoothZoomScroll")
   if width>=768:check(True)
   else:
    indicator();check_style(False);hit('#indCancelBtn')
   print("reload OK")
   indicator();toggle()
   page.evaluate("""()=>{window.nativeSet=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='pusula_terminal_v5'||key.startsWith('pusula.account.pending-settings.')) throw new DOMException('quota','QuotaExceededError');return nativeSet.call(this,key,value)}}""")
   hit(confirm)
   expect(L('#indSaveError')).to_contain_text("Depolama alanı yetersiz")
   assert len(get(raw+".lib.act[0].appearance.series"))==4
   page.evaluate("()=>{Storage.prototype.setItem=nativeSet;}")
   hit('#indCancelBtn')
   assert get("saveState()")
   indicator()
   check_style(False)
   toggle()
   page.evaluate("""()=>{let once=true;const original=window.pcRenderBotRows;window.pcRenderBotRows=(...args)=>{if(once){once=false;throw Error('fixture')};return original?.(...args)}}""")
   hit(confirm)
   expect(L('#indModal')).to_be_hidden()
   assert all(v['enabled'] for v in get(raw+".lib.act[0].appearance.series").values())
   print("hard quota, cancel and post-write error OK")
   # A WebKit navigation cancels the fixture's outstanding fetches, which
   # surface as WebKit pageerrors even when the JS already caught them.
   fixture_abort=r'^/(?:127\.0\.0\.1:\d+/v1/account(?:/workspace)?|pusula-veri\.coinozof\.workers\.dev/quotes\?.*|[a-z]+\.binance\.com/(?:fapi/v1|api/v3)/(?:klines|ticker/24hr|exchangeInfo)(?:\?.*)?) due to access control checks\.$'
   failures=[e for e in errors if engine!='webkit' or not re.fullmatch(fixture_abort,e)]
   assert not failures,failures
   assert not writes,writes
   page.close()

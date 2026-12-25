"""Check users' actual card controls, paper session scopes, and data clock at both viewport sizes."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8789/')
frames=['all','5m','15m','30m','1h','2h','4h','6h','1d','1w']
fields={'star':'Hours','sniper':'Mode','apex':'Frame','bakome':'Frame','darula':'Frame','fractal':'Frame'}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in (1366,390):
  pg=b.new_page(viewport={'width':w,'height':880},is_mobile=w<768,has_touch=w<768,locale='tr-TR',service_workers='block')
  pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort());pg.route_web_socket('**/*',lambda ws:None)
  pg.add_init_script('Date.now=()=>Date.UTC(2026,5,1,12,1,1)')
  pg.goto(URL);pg.wait_for_function("!!document.getElementById('fractalSettings')&&!!document.getElementById('alfaPa2Frame')")
  pg.evaluate("""()=>{const old=window.__pcIctHost;window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},favLists:[{id:'runtime-list',name:'Zaman test listesi',pairs:['BTCUSDT.P','ETHUSDT.P']}],request:async()=>{throw Error('No call before next close');}});}""")
  pg.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]').click()
  for key,f in fields.items():
   pg.locator('#'+key+'Settings').click()
   s=pg.locator('#'+key+f);expect(s).to_have_value('all')
   assert s.evaluate("e=>[...e.options].map(x=>x.value)")==frames
   assert s.evaluate("e=>e.closest('label').firstChild.textContent.trim()")=='Zaman'
   md=pg.locator('#'+key+'Strategy');assert md.evaluate("e=>e.closest('label').firstChild.textContent.trim()")=='Model'
   vals=md.evaluate("e=>[...e.options].map(x=>x.value)");assert len(vals)==1 or vals[0]=='all'
   if len(vals)>1:md.select_option(vals[-1])
   tf='1w' if key in ('star','fractal','darula') else '5m';s.select_option(tf)
   pg.locator('#'+key+'List').select_option('fl:runtime-list')
   pg.locator('#'+key+'Forward').click()
   # The single-tab Web Lock is granted asynchronously. Wait for the actual
   # started state (not a fixed sleep), then inspect the persisted session.
   expect(pg.locator('#'+key+'Stop')).to_be_enabled()
   session=pg.evaluate("k=>({record:JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:'+k)),active:sessionStorage.getItem('pc-paper-runtime-v1:'+k+':active')})",key)
   assert session['record'] and session['record']['version']==1 and session['active']=='1',(key,session)
   cfg=session['record']['value']['settings']
   assert cfg['symbols']==['BTCUSDT','ETHUSDT'] and (cfg.get('mode') or cfg.get('hours') or cfg.get('frame'))==tf and cfg['strategy']==vals[-1],(key,cfg)
   pg.locator('#'+key+'Stop').click()
   expect(pg.locator('#'+key+'Stop')).to_be_disabled()
   pg.wait_for_function("k=>sessionStorage.getItem('pc-paper-runtime-v1:'+k+':active')===null",arg=key)
   assert pg.evaluate("k=>JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:'+k)).value.settings",key)==cfg
   pg.locator('#'+key+'Settings').click()
  pg.locator('#scAlfaBotBtn').click()
  expect(pg.locator('#alfaPa2Frame')).to_be_visible();expect(pg.locator('#alfaPa2Frame')).to_have_value('all');expect(pg.locator('#scAlfaSettingsBtn')).not_to_be_visible();expect(pg.locator('#alfaPa2Variant')).to_be_visible();expect(pg.locator('#alfaPa2Variant')).to_have_value('all')
  assert pg.locator('#alfaPa2Frame').evaluate("e=>[...e.options].map(x=>x.value)")==frames
  for id in ['hybridAlphaFrame','seniorMode','ictTf','scAvwap3xgFrames','czfMultiWatchMode']:
   assert pg.locator('#'+id).evaluate('e=>[...e.options].map(x=>x.value)')==frames,id
  print('PASS 12 card controls, selected models, favorite scope and real paper start/stop',w,flush=True);pg.close()
 b.close()

# Simulate cold-start history completing after a candle boundary in all six
# independent live cards. Keep the actual workers and generated paper state;
# only exchange responses/clock are fixtures. No replayed historical entries.
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 pg=b.new_page(viewport={'width':390,'height':880},is_mobile=True,has_touch=True,locale='tr-TR',service_workers='block')
 pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
 pg.route_web_socket('**/*',lambda ws:None)
 pg.goto(URL);pg.wait_for_function("!!document.getElementById('fractalSettings')")
 pg.evaluate("""()=>{const raw=Date.now.bind(Date),F=300000;window.__scanClock=Math.floor(raw()/F)*F-2*F;Date.now=()=>window.__scanClock;let release;const gate=new Promise(r=>release=r);window.__releaseWarm=()=>{window.__scanClock=raw();Date.now=raw;release();};window.__warmCalls=[];const old=window.__pcIctHost;
 window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},favLists:[{id:'recovery',name:'Recovery',pairs:['BTCUSDT.P']}],request:async(route,q)=>{window.__warmCalls.push({route,...q});await gate;if(route==='/fundingRate')return q.endTime-q.startTime>3600000?[{fundingTime:q.startTime+1000,fundingRate:'0',markPrice:'100'}]:[];const u=window.PusulaBotScope.frameMs(q.interval),count=Math.min(q.limit,Math.floor((q.endTime-q.startTime)/u)+1);return Array.from({length:count},(_,i)=>{const t=q.startTime+i*u;return [t,'100','101','99','100','100',t+u-1,'10000',10,'50','5000','0']});}});
 for(const k of ['star','sniper','darula','bakome','fractal','apex']){document.getElementById(k+'Settings').click();document.getElementById(k+'List').value='fl:recovery';document.getElementById(k+'Forward').click();}
 }""")
 pg.wait_for_function("()=>window.__warmCalls.length>=6")
 pg.evaluate("window.__releaseWarm()")
 for key in fields:
  pg.wait_for_function("k=>document.getElementById(k+'Status').textContent.includes('eşitleniyor')||JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:'+k))?.value?.state?.lastBoundary!=null",arg=key,timeout=30000)
  assert pg.evaluate("k=>sessionStorage.getItem('pc-paper-runtime-v1:'+k+':active')",key)=='1',key
 pg.wait_for_function("keys=>keys.every(k=>JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:'+k))?.value?.state?.lastBoundary!=null)",arg=list(fields),timeout=60000)
 for key in fields:
  state=pg.evaluate("k=>JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:'+k)).value.state",key)
  assert state['lastBoundary']>state['start'],(key,state['start'],state['lastBoundary'])
  assert state['inactive'] and state['inactive'][0]['from']==state['start'],(key,state)
  assert all(x['decisionAt']>state['lastBoundary'] for x in state['candidates']),key
  assert pg.evaluate("k=>sessionStorage.getItem('pc-paper-runtime-v1:'+k+':active')",key)=='1',key
  pg.evaluate("k=>document.getElementById(k+'Stop').click()",key)
 assert pg.evaluate("()=>__warmCalls.some(q=>q.route==='/klines'&&q.interval==='5m'&&q.limit<=3)")
 print('PASS six bot cards retain warmup and resume at current boundary; no historical entries',flush=True)
 b.close()

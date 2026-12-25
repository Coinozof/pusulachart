"""Actual mobile watch screen, Chromium touchscreen + WebKit pointer path."""
import os,re
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
ENGINE=os.getenv('PUSULA_TEST_BROWSER','chromium')
with sync_playwright() as p:
 browser=getattr(p,ENGINE)
 b=browser.launch(**({'executable_path':os.getenv('CHROMIUM') or None,'args':['--no-sandbox']} if ENGINE=='chromium' else {}))
 page=b.new_page(**p.devices['iPhone 13'],locale='tr-TR',service_workers='block')
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
 if ENGINE=='chromium':page.route_web_socket('**/*',lambda ws:None)
 source=(Path(__file__).resolve().parents[2]/'index.html').read_text()
 marker='accountWorkspace.canApplyAutomatically(()=>'
 assert source.count(marker)==1
 source=source.replace(marker,'window.__swipeFixture={state,saveState,current:()=>curSym.s};'+marker,1)
 page.route(re.compile('^'+re.escape(URL)+'(?:\\?.*)?$'),lambda r:r.fulfill(body=source,content_type='text/html; charset=utf-8'))
 page.goto(URL);page.wait_for_function('typeof __pcMobBridge?.removeWatchlistPair==="function" && !!window.__swipeFixture')
 page.evaluate("""()=>{const {state,saveState}=__swipeFixture;state.favLists=[{id:'swipe-a',name:'Favori A',pairs:['BTCUSDT.P','ETHUSDT.P','SOLUSDT.P','BNBUSDT.P','XRPUSDT.P','AVAXUSDT.P','LINKUSDT.P','DOGEUSDT.P','ADAUSDT.P','SUIUSDT.P','FETUSDT.P','APTUSDT.P','NEARUSDT.P','OPUSDT.P','ARBUSDT.P','DOTUSDT.P','TRXUSDT.P','LTCUSDT.P','UNIUSDT.P','INJUSDT.P','ATOMUSDT.P','FILUSDT.P','ETCUSDT.P','BCHUSDT.P']},{id:'swipe-b',name:'Favori B',pairs:['ETHUSDT.P','BTCUSDT.P']}];state.watchActiveId='swipe-a';state.watchSections={'swipe-a':[{name:'Bölüm',offset:2}]};if(!saveState())throw Error('fixture save');}""")
 home=page.locator('#pcMobHome')
 def open_home():
  page.locator('#pcMobSymBtn').tap()
  if not home.is_visible():page.locator('#pcMobSymBtn').click()
  expect(home).to_be_visible()
 def list_state():
  return page.evaluate('()=>JSON.parse(JSON.stringify(__swipeFixture.state.favLists))')
 def row(pair):
  return page.locator('.mh-swipe-row[data-mhpair="'+pair+'"]')
 def swipe(el,dx,dy):
  el.scroll_into_view_if_needed()
  box=el.bounding_box();x=box['x']+box['width']*.47;y=box['y']+box['height']/2
  if ENGINE=='chromium':
   cdp=page.context.new_cdp_session(page)
   try:
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    for f in (.2,.4,.6,.8,1):
     cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+dx*f,'y':y+dy*f}]})
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   finally:cdp.detach()
  else:
   # WebKit supports the genuine DOM touch pointer path; Playwright exposes tap
   # but not a trusted moving touch API. Dispatch the direction events there,
   # then use its normal touchscreen tap for the destructive action.
   prevented=el.evaluate("""(row,[x,y,dx,dy])=>{
    const emit=(type,px,py)=>row.querySelector('.mh-row').dispatchEvent(new PointerEvent(type,{pointerId:31,pointerType:'touch',isPrimary:true,bubbles:true,cancelable:true,clientX:px,clientY:py,button:0}));
    emit('pointerdown',x,y);let cancelled=false;
    for(const f of [.2,.4,.6,.8,1])if(!emit('pointermove',x+f*dx,y+f*dy))cancelled=true;
    emit('pointerup',x+dx,y+dy);return cancelled;
   }""",[x,y,dx,dy])
   if abs(dy)>abs(dx):assert not prevented, 'Vertical scrolling must remain native'
 def opened(el):expect(el).to_have_attribute('data-swipe-open','true')
 def closed(el):expect(el).to_have_attribute('data-swipe-open','false')
 open_home();btc=row('BTCUSDT.P');eth=row('ETHUSDT.P')
 expect(eth).to_be_visible()
 before=list_state();current=page.evaluate('__swipeFixture.current()')
 # A genuine horizontal swipe reveals but does not select or remove.
 swipe(eth,-82,1);opened(eth);expect(eth.locator('[data-mhremove]')).to_have_attribute('aria-hidden','false')
 assert list_state()==before and page.evaluate('__swipeFixture.current()')==current
 # Another row opens only its own action; right swipe dismisses.
 swipe(btc,-82,0);opened(btc);closed(eth)
 swipe(btc,82,0);closed(btc)
 # Tap outside the open row, on the existing active chip, closes it.
 swipe(eth,-82,0);opened(eth);page.locator('#pcMobHomeCats [data-mhcat="fl:swipe-a"]').tap();closed(eth)
 # Vertically scrolling a row cannot reveal/delete or select a parity.
 scroll=page.locator('#pcMobHomeBody');scroll.evaluate('e=>e.scrollTop=0')
 swipe(eth,1,-100);closed(eth)
 assert list_state()==before and page.evaluate('__swipeFixture.current()')==current
 if ENGINE=='chromium':assert scroll.evaluate('e=>e.scrollTop')>0
 # The explicit trash tap deletes only ETH from the selected A list.
 swipe(eth,-82,0);opened(eth)
 # An unrelated delayed scroll/scroll-into-view from WebKit must not dismiss
 # the freshly revealed action; a real vertical touch gesture must dismiss it.
 scroll.evaluate("""async e=>{e.scrollTop=Math.max(0,e.scrollTop-5);e.dispatchEvent(new Event('scroll'));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));}""")
 opened(eth)
 swipe(eth,0,-48);closed(eth)
 assert list_state()==before and page.evaluate('__swipeFixture.current()')==current
 swipe(eth,-82,0);opened(eth);eth.locator('[data-mhremove]').tap()
 expect(eth).to_have_count(0)
 after=list_state();assert 'ETHUSDT.P' not in after[0]['pairs'] and after[1]==before[1]
 assert len(after[0]['pairs'])==len(before[0]['pairs'])-1
 assert page.evaluate('__swipeFixture.state.watchSections["swipe-a"][0].offset')==1
 assert page.evaluate('__swipeFixture.current()')==current
 # Existing chart-selection behavior remains and opening the watch screen anew has no open action.
 swipe(btc,-82,0);opened(btc)
 page.locator('#pcMobMiniBar').tap();closed(btc)
 # Mixed CDP touch sequences can omit the compatibility click. The touch
 # already dismissed the swipe; activate the existing mini-bar action too.
 if home.is_visible():page.locator('#pcMobMiniBar').click()
 expect(home).not_to_be_visible()
 open_home();closed(btc)
 row('SOLUSDT.P').locator('.mh-row').tap();expect(home).not_to_be_visible()
 assert page.evaluate('__swipeFixture.current()')=='SOLUSDT.P'
 open_home()
 page.locator('#pcMobHomeCats [data-mhcat="fl:swipe-b"]').click()
 expect(row('ETHUSDT.P')).to_have_count(1)
 page.reload();page.wait_for_function('typeof __pcMobBridge?.removeWatchlistPair==="function"')
 assert list_state()==after
 print(ENGINE,'PASS iPhone swipe reveal only, single-list explicit deletion, vertical scroll, right/tap/reopen dismiss, parity selection, durable list',flush=True)
 page.close()
 b.close()

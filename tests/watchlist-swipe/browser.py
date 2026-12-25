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
 page.goto(URL);page.wait_for_function('typeof __pcMobBridge?.removeWatchlistPair==="function" && !!window.__swipeFixture && __pcMobBridge.canEditWatchlist()')
 page.evaluate("""()=>{const {state,saveState}=__swipeFixture;state.favLists=[{id:'swipe-a',name:'Favori A',pairs:['BTCUSDT.P','ETHUSDT.P','SOLUSDT.P','BNBUSDT.P','XRPUSDT.P','AVAXUSDT.P','LINKUSDT.P','DOGEUSDT.P','ADAUSDT.P','SUIUSDT.P','FETUSDT.P','APTUSDT.P','NEARUSDT.P','OPUSDT.P','ARBUSDT.P','DOTUSDT.P','TRXUSDT.P','LTCUSDT.P','UNIUSDT.P','INJUSDT.P','ATOMUSDT.P','FILUSDT.P','ETCUSDT.P','BCHUSDT.P']},{id:'swipe-b',name:'Favori B',pairs:['ETHUSDT.P','BTCUSDT.P']}];state.watchActiveId='swipe-a';state.watchSections={'swipe-a':[{name:'Bölüm',offset:2}]};if(!saveState())throw Error('fixture save');}""")
 home=page.locator('#pcMobHome')
 def open_home():
  page.locator('#pcMobSymBtn').tap()
  if not home.is_visible():page.locator('#pcMobSymBtn').click()
  expect(home).to_be_visible()
 def pick_list(list_id):
  page.locator('#pcMobHome #wlBtnLists').click()
  page.locator('#wlDD [data-watch-action=pick][data-watch-id="'+list_id+'"]').click()
  page.wait_for_function('id=>__pcMobBridge.activeWatchlist()===id && [...document.querySelectorAll("#pcMobHomeBody .mh-swipe-row")].some(row=>row.dataset.mhlist===id)',arg=list_id)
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
 def hold_drag(el,target=None,after=True):
  el.scroll_into_view_if_needed();box=el.bounding_box();x=box['x']+box['width']*.47;y=box['y']+box['height']/2
  if target:
   dest=target.bounding_box();end=dest['y']+dest['height']*(.8 if after else .2)
  else:end=y
  ghost=page.locator('#pcMobHome .mh-drag-ghost')
  if ENGINE=='chromium':
   cdp=page.context.new_cdp_session(page)
   try:
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    expect(ghost).to_be_visible(timeout=3000)
    if target:
     for f in (.2,.4,.6,.8,1):cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y+(end-y)*f}]})
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   finally:cdp.detach()
  else:
   def emit(kind,py):el.evaluate("""(row,[kind,x,y])=>row.querySelector('.mh-row').dispatchEvent(new PointerEvent(kind,{pointerId:41,pointerType:'touch',isPrimary:true,bubbles:true,cancelable:true,clientX:x,clientY:y,button:0}))""",[kind,x,py])
   emit('pointerdown',y);expect(ghost).to_be_visible(timeout=3000)
   if target:
    for f in (.2,.4,.6,.8,1):emit('pointermove',y+(end-y)*f)
   emit('pointerup',end)
  expect(ghost).to_have_count(0)
 def opened(el,side='trash'):
  expect(el).to_have_attribute('data-swipe-open','true');expect(el).to_have_attribute('data-swipe-side',side)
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
 swipe(eth,-82,0);opened(eth);pick_list('swipe-a');closed(eth)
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
 pick_list('swipe-b')
 expect(row('ETHUSDT.P')).to_have_count(1)
 # Hold an entire row (no handle) then move it; hold without movement never selects.
 pick_list('swipe-a');scroll.evaluate('e=>e.scrollTop=0')
 before_order=list_state();hold_drag(row('BTCUSDT.P'));assert list_state()==before_order and home.is_visible()
 hold_drag(row('BTCUSDT.P'),row('BNBUSDT.P'),True)
 page.wait_for_function('()=>__swipeFixture.state.favLists[0].pairs.slice(0,3).join(",")==="SOLUSDT.P,BNBUSDT.P,BTCUSDT.P"')
 hold_drag(row('BTCUSDT.P'),row('SOLUSDT.P'),False)
 page.wait_for_function('()=>__swipeFixture.state.favLists[0].pairs.slice(0,3).join(",")==="BTCUSDT.P,SOLUSDT.P,BNBUSDT.P"')
 assert list_state()==before_order and home.is_visible()
 # Right swipe exposes a star; choose the destination, not move/remove source.
 sol=row('SOLUSDT.P');swipe(sol,83,0);opened(sol,'star');assert list_state()==before_order
 sol.locator('[data-mhcopy]').tap();picker=page.locator('#pcMobWatchCopy');expect(picker).to_be_visible()
 expect(picker.locator('[data-mhcopy-target="swipe-a"]')).to_be_disabled()
 picker.locator('[data-mhcopy-target="swipe-b"]').tap();expect(picker).to_have_count(0)
 assert list_state()[0]==before_order[0] and list_state()[1]['pairs']==before_order[1]['pairs']+['SOLUSDT.P']
 assert page.evaluate('__pcMobBridge.activeWatchlist()')=='swipe-a'
 swipe(sol,83,0);opened(sol,'star');sol.locator('[data-mhcopy]').tap();expect(picker.locator('[data-mhcopy-target="swipe-b"]')).to_be_disabled();picker.locator('[data-mhcopy-close]').tap()
 # A real market row has copy but not delete/reorder. Market selection remains after copy.
 page.locator('#pcMobHome #wlMarkets [data-watch-market=forex]').click()
 marketrow=page.locator('#pcMobHomeBody .mh-swipe-row').first;expect(marketrow).to_be_visible()
 expect(marketrow.locator('[data-mhremove]')).to_have_count(0)
 market_symbol=marketrow.get_attribute('data-mhcopy-symbol');market_view=page.evaluate('__pcMobBridge.mobileWatchView().id')
 market_before=list_state();swipe(marketrow,-82,0);closed(marketrow);assert list_state()==market_before
 swipe(marketrow,82,0);opened(marketrow,'star');marketrow.locator('[data-mhcopy]').tap();expect(picker).to_be_visible()
 picker.locator('[data-mhcopy-target="swipe-b"]').tap();expect(picker).to_have_count(0)
 assert list_state()[0]==market_before[0] and list_state()[1]['pairs']==market_before[1]['pairs']+[market_symbol]
 assert page.evaluate('__pcMobBridge.mobileWatchView().id')==market_view
 after=list_state()
 page.reload();page.wait_for_function('typeof __pcMobBridge?.removeWatchlistPair==="function"')
 assert list_state()==after
 print(ENGINE,'PASS iPhone swipe reveal only, single-list explicit deletion, vertical scroll, right/tap/reopen dismiss, parity selection, durable list, whole-row reorder and star copy from favorites/market',flush=True)
 page.close()
 b.close()

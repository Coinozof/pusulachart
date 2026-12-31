"""Chart settings safe area and all four independent bot layers, using explicit simulated fills."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8894/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in (1366,390,320):
  page=b.new_page(viewport={'width':width,'height':850},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
  page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL);page.wait_for_function('document.querySelectorAll(".bot-chart-show[data-chart-bot=alfa],.bot-chart-show[data-chart-bot=avwap],.bot-chart-show[data-chart-bot=czf]").length===3 && !!document.querySelector("#ictOrb")')
  expect(page.locator('#scIctRegimeBotBtn,#ictRegimeOrb')).to_have_count(0)
  # The top bot row remains reserved even before any bot is displayed.
  page.wait_for_function('!!document.querySelector("#chartBotGroupToggle")');expect(page.locator('#chartBotGroupToggle')).not_to_be_visible()
  assert page.locator('#cw > .legend').evaluate('e=>getComputedStyle(e).top')=='37px'
  # Use the actual Radar buttons; no synthetic trade signals in the real app.
  page.evaluate("""()=>{for(const b of document.querySelectorAll('.bot-chart-show[data-chart-bot=alfa],.bot-chart-show[data-chart-bot=avwap],.bot-chart-show[data-chart-bot=czf],#ictShowChart'))b.click()}""")
  balls=page.locator('#ictChartBots .ict-orb:not([hidden]) .ict-ball');expect(balls).to_have_count(4)
  boxes=[balls.nth(i).bounding_box() for i in range(4)];assert all(abs(x['y']-boxes[0]['y'])<2 for x in boxes),boxes
  assert all(boxes[i]['x']>boxes[i-1]['x'] for i in range(1,4)),boxes
  collector=page.locator('#chartBotGroupToggle');expect(collector).to_be_visible();expect(collector).to_have_attribute('aria-expanded','true')
  collector.click();expect(collector).to_have_attribute('aria-expanded','false');expect(collector.locator('.bot-group-count')).to_have_text('4');expect(collector.locator('.bot-group-count')).to_be_visible();expect(balls.first).not_to_be_visible()
  collector.click();expect(collector).to_have_attribute('aria-expanded','true');expect(balls.first).to_be_visible()
  # Bot buttons and their absolutely positioned drawer act as one hit area.
  # A touch release is not a mouse exit. Dismissal must not eat a new action.
  ict=page.locator('#ictOrb .ict-ball');alfa=page.locator('#chartBotOrb-alfa .ict-ball')
  drawer=page.locator('#ictOrb .ict-drawer')
  def activate(button):
   if width<768: button.tap()
   else: button.click()
  activate(ict);expect(ict).to_have_attribute('aria-expanded','true')
  if width>=768:
   page.wait_for_timeout(420)
   icon=ict.bounding_box();menu=drawer.bounding_box()
   page.mouse.move(icon['x']+icon['width']/2,(icon['y']+icon['height']+menu['y'])/2)
   page.wait_for_timeout(240);expect(ict).to_have_attribute('aria-expanded','true')
   page.mouse.move(menu['x']+menu['width']/2,menu['y']+menu['height']-9,steps=8)
   page.wait_for_timeout(240);expect(ict).to_have_attribute('aria-expanded','true')
   page.mouse.move(510,310);expect(ict).to_have_attribute('aria-expanded','false')
   ict.focus();page.keyboard.press('Enter');page.keyboard.press('Tab')
   expect(page.locator('#ictChartSettings')).to_be_focused()
   page.keyboard.press('Escape');expect(ict).to_be_focused()
   expect(ict).to_have_attribute('aria-expanded','false')
   page.keyboard.press('Enter')
  chart=page.locator('#cw').bounding_box()
  x,y=chart['x']+chart['width']/2,chart['y']+chart['height']/2
  if width<768: page.touchscreen.tap(x,y)
  else: page.mouse.click(x,y)
  expect(ict).to_have_attribute('aria-expanded','false')
  activate(ict);activate(alfa)
  expect(ict).to_have_attribute('aria-expanded','false')
  expect(alfa).to_have_attribute('aria-expanded','true')
  eye=page.locator('#chartBotOrb-alfa .ict-drawer [aria-pressed]')
  for pressed in ('false','true'):
   activate(eye)
   expect(eye).to_have_attribute('aria-pressed',pressed)
   expect(alfa).to_have_attribute('aria-expanded','false')
   expect(page.locator('#chartBotOrb-alfa .ict-drawer')).to_be_hidden()
   if pressed=='false': activate(alfa)
  activate(ict);activate(page.locator('#ictChartAlarm'))
  expect(ict).to_have_attribute('aria-expanded','false')
  expect(page.locator('#ictAlarmCard')).to_be_visible()
  activate(page.locator('#ictAlarmCard header button'))
  page.locator('#ictOrb .ict-ball').click()
  page.locator('#ictChartSettings').click()
  card=page.locator('#ictSettingsCard');expect(card).to_be_visible()
  close=card.locator('header button');expect(close).to_be_visible()
  assert close.evaluate("""e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}"""),'close button covered'
  if width<768:
   a=card.bounding_box();r=page.locator('#pcMobTopRight').bounding_box()
   assert a['x']+a['width']<=r['x']+1,(a,r)
  close.click();expect(card).not_to_be_visible()
  for key in ('alfa','avwap','czf'):
   orb=page.locator('#chartBotOrb-'+key);orb.locator('.ict-ball').click();orb.get_by_role('button',name={'alfa':'Alfa Bot ayarları','avwap':'AVWAP-3XG ayarları','czf':'CZF MTF ayarları'}[key]).click()
   c=page.locator('#chartBotCard-'+key);expect(c).to_be_visible();expect(c.locator('.bot-chart-fields label').first).to_be_visible();c.locator('header button').click()
  # Recorded paper and backtest rows use actual entry price and containing candle.
  out=page.evaluate("""()=>{const t=Date.UTC(2026,10,1,1),h=3600000,env={bars:[{t:t-h,h:104,l:97},{t:t+h,h:105,l:96}],xOf:i=>30+i*50,y:p=>200-p,i0:0,i1:1,pw:100,mainH:200,bw:50,curSym:{s:'BTCUSDT',src:'bn'},curTf:{ms:h*2}};
   window.__pcChartBotTrades=()=>[{sym:'BTCUSDT.P',key:'avwap',side:'LONG',entryAt:t,entry:101.25,initialMargin:100},{sym:'ETHUSDT.P',key:'avwap',side:'LONG',entryAt:t,entry:102}];
   window.__pcOtherBotBacktest('czf',[{sym:'BTCUSDT',side:-1,at:t,price:99.75,cardInitialQty:4,cardPolicy:{leverage:2},value:1}]);
   let paths=[],current=[],labels=[];const ctx={save(){},restore(){},beginPath(){current=[]},rect(){},clip(){},moveTo(x,y){current.push([x,y])},lineTo(x,y){current.push([x,y])},closePath(){},fill(){paths.push(current)},fillText(t,x,y){labels.push({t,x,y})}};
   window.__pcPaintOtherBots(ctx,env);return {paths,labels}}""")
  assert len(out['paths'])==2 and not any('USD-M' in v['t'] or 'BT' in v['t'] for v in out['labels']),out
  assert any(v['t']=='(100$)' for v in out['labels']),out
  assert any(v['t']=='(199$)' for v in out['labels']),out
  assert [v['t'] for v in out['labels'] if v['t'] in ('LONG','SHORT')]==['LONG','SHORT'],out
  assert out['paths'][0][0]==[49,98.75] and out['paths'][1][0]==[49,100.25],out
  page.evaluate("""()=>document.querySelector('#chartBotOrb-avwap .ict-drawer button:last-child').click()""")
  expect(page.locator('#chartBotOrb-avwap')).not_to_be_visible()
  expect(page.locator('#chartBotOrb-czf')).to_be_visible()
  page.evaluate("openChartSetModal('themes')");page.get_by_role('button',name='Tam Şeffaf',exact=True).click();page.locator('#chartSetDone').click()
  expect(page.locator('html')).to_have_attribute('data-pc-neutral','clear')
  # Verify the live bot circles use a 1px theme accent ring and no opaque drawer.
  colors=page.locator('#chartBotOrb-czf .ict-ball').evaluate("""e=>{const c=getComputedStyle(e),p=document.createElement('span');p.style.color='var(--pc-ui-accent,var(--accent))';e.append(p);const accent=getComputedStyle(p).color;p.remove();return [c.borderTopWidth,c.borderTopColor,accent,c.backgroundImage]}""")
  assert colors[0]=='1px' and colors[1]==colors[2] and 'radial-gradient' in colors[3],colors
  # The actual indicator row is used; inject a style-only fixture if data loading has produced no indicators yet.
  page.evaluate("""()=>{const row=document.querySelector('#chartIndicatorRow'),cells=document.querySelector('#chartIndicatorCells');if(!cells.querySelector('.ind-pill')){const p=document.createElement('span');p.className='ind-pill orb-open';p.innerHTML='<span class="ind-orb-ball">TEST</span><span class="ind-orb-drawer"><button>Ayarlar</button></span>';cells.append(p);row.classList.remove('hidden')}else cells.querySelector('.ind-pill').classList.add('orb-open')}""")
  alpha="""e=>{const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');x.fillStyle=getComputedStyle(e).backgroundColor;x.fillRect(0,0,1,1);return x.getImageData(0,0,1,1).data[3]}"""
  for sel in ('#chartIndicatorRow','#chartIndicatorCells','#chartIndicatorListContent','#chartIndicatorRow .ind-pill','#ictChartBots','#chartBotOrb-czf .ict-drawer'):
   loc=page.locator(sel).first;assert loc.evaluate(alpha)==0,sel;assert loc.evaluate('e=>getComputedStyle(e).backdropFilter')=='none',sel
  assert 'radial-gradient' in page.locator('#chartIndicatorRow .ind-orb-ball').first.evaluate('e=>getComputedStyle(e).backgroundImage')
  # The collector control has only its outline and count/arrow, never a filled lens.
  for sel in ('#chartBotGroupToggle','#chartIndicatorToggle'):
   loc=page.locator(sel);assert loc.evaluate(alpha)==0,sel;assert loc.evaluate('e=>getComputedStyle(e).backgroundImage')=='none',sel
  # Test the existing vertical collection handler with the displayed count.
  ind=page.locator('#chartIndicatorToggle')
  if ind.is_visible():
   count=ind.locator('.indicator-toggle-count').text_content()
   if ind.get_attribute('aria-expanded')=='false':ind.click()
   ind.click();expect(ind).to_have_attribute('aria-expanded','false');expect(ind.locator('.indicator-toggle-count')).to_be_visible();expect(ind.locator('.indicator-toggle-count')).to_have_text(count)
   ind.click();expect(ind).to_have_attribute('aria-expanded','true')
  print('PASS all four bot chart controls, exact entry markers, clear orbs and independent collectors',width,flush=True)
  page.close()
 b.close()


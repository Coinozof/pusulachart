import os
from playwright.sync_api import sync_playwright, expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8927/')
research=['star','sniper','bakome','darula','apex','fractal','hybrid','senior']
cards=[(k,k+'Settings') for k in research]+[('alfa','scAlfaBotBtn'),('ict','scIctBotBtn'),('avwap','scAvwap3xPerfBtn'),('czf','scCzfMtfPerfBtn')]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in (1366,390):
  page=b.new_page(viewport={'width':w,'height':850},is_mobile=w<768,has_touch=w<768,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda route: route.continue_() if route.request.url.startswith(URL) else route.abort())
  page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL,wait_until='domcontentloaded')
  page.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]').click()
  for k,trig in cards:
   page.locator('#'+trig).click()
   tools=page.locator('[data-pc-rule-tools="'+k+'"]').first
   rb=tools.get_by_role('button',name='Kurallar',exact=True)
   expect(rb).to_be_visible();rb.click()
   expect(tools.locator('ul li')).to_have_count(3);expect(tools.locator('li').first).to_contain_text('Giriş')
   if k=='alfa':
    expect(page.locator('#scAlfaOverlayBtn')).to_be_hidden();expect(page.locator('#scAlfaSettingsBtn')).to_be_hidden();expect(page.locator('#alfaPa2Settings')).to_be_visible()
   if k in research:
    field=page.locator('#'+k+'Cash')
    if field.count():
     field.fill('1750')
     expect(tools.get_by_role('button',name='Sıfırla',exact=True)).to_have_count(0)
     expect(field).to_have_value('1750')
   rb.click();page.locator('#'+trig).click()
  # Reset must not touch an active or paused paper session. Actual controls and local, held data request.
  page.locator('#starSettings').click()
  star=page.locator('#starBody');cash=star.locator('#starCash');cash.fill('1750')
  page.evaluate("""()=>{const old=window.__pcIctHost;window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P',src:'bnf'},request:()=>new Promise(()=>{})});}""")
  page.locator('#starForward').click();expect(page.locator('#starStop')).to_be_enabled()
  stored=lambda:page.evaluate("""()=>JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:star'))""")
  old=stored();assert old is not None
  expect(star.get_by_role('button',name='Sıfırla',exact=True)).to_have_count(0)
  assert stored()==old
  expect(page.locator('#starStop')).to_be_enabled()
  page.locator('#starStop').click();expect(cash).to_have_value('1750')
  page.locator('#starNew').click();expect(cash).to_have_value('1750')
  assert page.evaluate("""()=>Object.keys(localStorage).some(k=>k.startsWith('pc-star-archive-'))""")
  star.get_by_role('button',name='Alarm',exact=True).click()
  ac=page.locator('#chartBotCard-star');expect(ac).to_be_visible();expect(ac.locator('header')).to_contain_text('Alarm');ac.locator('header button').click()
  if w<768:
   page.locator('#pcMobRadarBtn').click()
   if not star.is_visible():page.locator('#starSettings').click()
  page.locator('.bot-chart-show[data-chart-bot=star]').click()
  radar=page.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]')
  # Standalone browser only: local deterministic engine-result fixtures; no exchange/network or real orders.
  page.evaluate("""()=>{document.getElementById("starStop").disabled=false;const orig=window.__pcIctHost;window.__pcIctHost=()=>({...orig(),curSym:{s:'BTCUSDT.P',src:'bnf'},curTf:{ms:14400000}});const t=Date.now(),p={id:'test-plan',symbol:'BTCUSDT',tf:'4h',side:1,model:'STAR',limit:101.25,stop:95,target:111,signalAt:t-5000,expiry:t+14400000,zoneLo:100,zoneHi:102};window.__pcResearchWatch('star',{plans:[p],observations:[{...p,id:'structure',model:'Yatay aralık',side:0,limit:98,observed:true}]});window.__pcResearchBotResult('star',{ledger:[],openPositions:[],pendingOrders:[p]},false);window.testPaint=(frame,symbol='BTCUSDT.P')=>{const t=Date.now(),ctx=document.createElement('canvas').getContext('2d'),labels=[];ctx.fillText=text=>labels.push(text);const e={bars:[{t:t-8000,l:94,h:115},{t:t-4000,l:93,h:116}],i0:0,i1:1,pw:395,mainH:240,bw:11,xOf:i=>30+50*i,y:v=>215-v,curSym:{s:symbol,src:'bnf'},curTf:{ms:frame}};window.__pcPaintOtherBots(ctx,e);return labels};}""")
  painted=page.evaluate('testPaint(14400000)')
  assert any('LONG' in a and 'Bekleyen limit 101,25' in a for a in painted),painted
  assert not any('SHORT' in a or 'Limit adayı' in a for a in painted),painted
  assert page.evaluate('testPaint(300000)')==[]
  assert page.evaluate('testPaint(14400000,"ETHUSDT")')==[]
  # Close Radar before opening chart icon. Chart settings and layer eye are independent of engine lifecycle.
  if w<768: radar.click()
  orb=page.locator('#chartBotOrb-star')
  orb.locator('.ict-ball').click()
  orb.locator('.ict-drawer button').nth(0).click()
  section=page.locator('#chartBotCard-star')
  expect(section.locator('[data-setup-list]')).to_contain_text('Bekleyen limit 101,25')
  expect(section.locator('[data-setup-list]')).to_contain_text('Yönsüz')
  expect(section.get_by_role('button',name='Kurallar',exact=True)).to_be_visible()
  section.locator('header button').click()
  expect(orb.locator('.ict-ball')).to_have_attribute('aria-expanded','false')
  orb.locator('.ict-ball').click()
  orb.locator('.ict-drawer button').nth(2).click()
  assert page.evaluate('testPaint(14400000)')==[]
  print('PASS actual Radar settings/12 cards, reset, matching paper levels, eye',w,flush=True)
  page.close()
 b.close()

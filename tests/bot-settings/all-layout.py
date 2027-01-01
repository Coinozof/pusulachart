"""All fifteen real Radar cards in desktop and iPhone WebKit viewport.
No login or market-side effects; all inputs are isolated."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8796/')
def surface(button):
 return button.evaluate("""e=>{
    const s=getComputedStyle(e),svg=e.querySelector('svg');
    return {bg:s.backgroundColor,image:s.backgroundImage,ink:s.webkitTextFillColor||s.color,
      stroke:svg?getComputedStyle(svg).stroke:null,opacity:s.opacity,shadow:s.boxShadow};
 }""")

def assert_selected(button,context):
 style=surface(button)
 def lum(rgb):
    channels=[float(x)/255 for x in rgb.removeprefix('rgb(').removesuffix(')').split(',')]
    return sum(w*(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for w,v in zip((.2126,.7152,.0722),channels))
 # The selected fill has to remain opaque even over reflective clear glass.
 assert style['bg'].startswith('rgb(') and style['ink'].startswith('rgb(') and style['image']=='none' and style['opacity']=='1',(context,style)
 lo,hi=sorted((lum(style['bg']),lum(style['ink'])))
 assert (hi+.05)/(lo+.05)>=4.5 and (style['stroke'] is None or style['stroke']==style['ink']),(context,style)
 return style

cards={'avwap':'#scAvwap3xPerfBtn','czf':'#scCzfMtfPerfBtn','alfa':'#scAlfaBotBtn','ict':'#scIctBotBtn',**{k:'#'+k+'Settings' for k in ['senior','hybrid','sniper','star','bakome','darula','apex','fractal','rev','obvx','range']}}
with sync_playwright() as p:
 engine=os.getenv('PUSULA_BROWSER_ENGINE','webkit')
 b=p.webkit.launch() if engine=='webkit' else p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in map(int,os.getenv('PC_BOT_WIDTHS','320 390 430 1366').split()):
  pg=b.new_page(viewport={'width':w,'height':880},has_touch=w<768,is_mobile=w<768,locale='tr-TR',service_workers='block')
  pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith((URL,'blob:')) else r.abort());pg.route_web_socket('**/*',lambda ws:None)
  errors=[];pageerrors=[]
  pg.on('pageerror',lambda error: pageerrors.append(str(error)))
  pg.on('console',lambda msg: errors.append(msg.text) if msg.type=='error' else None)
  pg.on('requestfailed',lambda req: errors.append(req.url+' '+str(req.failure)))
  pg.goto(URL+'?botCardV3=preview')
  try:
      pg.wait_for_function("document.querySelectorAll('[data-unified-bot]').length===15",timeout=20000)
  except Exception:
      print('Page errors:',pageerrors,flush=True);print('Browser diagnostics:',errors[-5:],flush=True)
      print('Mount diagnostics:',pg.evaluate('''()=>({ready:document.readyState, enabled:window.__pcUnifiedSettingsEnabled, policy:!!window.PusulaBotSettingsPolicy, view:!!window.PusulaBotSettingsView, adapters:!!window.PusulaBotSettingsAdapters, host:!!window.__pcIctHost, scope:!!window.PusulaBotScope, runtime:!!window.PusulaPaperRuntime, buttons:[...document.querySelectorAll('.radar-bot')].map(e=>[e.id,e.querySelector('[data-pc-unified-preview]')?.id]), mounted:[...document.querySelectorAll("[data-unified-bot]")].map(e=>e.dataset.unifiedBot), scripts:[...document.scripts].map(s=>s.src).filter(s=>s.includes("bot-settings")||s.includes("ict"))})'''),flush=True)
      raise
  pg.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]').click()
  assert set(pg.locator('[data-unified-bot]').evaluate_all('els=>els.map(e=>e.dataset.unifiedBot)'))==set(cards)
  for key,gear in cards.items():
   gearButton=pg.locator(gear);idleGear=surface(gearButton)
   gearButton.click();card=pg.locator('[data-unified-bot='+key+']');expect(card).to_be_visible()
   expect(gearButton).to_have_attribute('aria-expanded','true')
   activeGear=assert_selected(gearButton,(engine,key,w,'gear'))
   assert activeGear!=idleGear,(key,w,'selected gear not distinguished')
   assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(key,w,card.evaluate('e=>[e.scrollWidth,e.clientWidth,[...e.querySelectorAll("*")].filter(x=>x.getBoundingClientRect().right>e.getBoundingClientRect().right+1).map(x=>[x.tagName,x.className,x.dataset.field,x.getBoundingClientRect().right]).slice(0,12)]'))
   save=card.get_by_role('button',name='KAYDET',exact=True);start=card.get_by_role('button',name='BOTU BAŞLAT');stop=card.get_by_role('button',name='BOTU DURDUR')
   expect(save).to_be_visible();expect(card.locator('[data-field=cash]')).to_be_enabled()
   if key=='range':
    expect(save).to_be_disabled();expect(start).to_be_enabled();expect(card.locator('[data-field=available]')).to_be_disabled();expect(card.locator('[data-field=scope]')).to_have_value('')
   else:
    expect(start).to_be_disabled();expect(card.locator('[data-field=available]')).to_be_enabled()
   a,bb,c=save.bounding_box(),start.bounding_box(),stop.bounding_box();assert abs(a['y']-bb['y'])<2 and abs(bb['y']-c['y'])<2 and abs(bb['width']-c['width'])<2 and bb['width']>a['width'],(key,w,a,bb,c)
   start.click(force=True)
   if key=='range':
    expect(card.locator('.pc-unified-status')).to_contain_text('ÖNCE GEÇMİŞİ TEST ET');expect(card.locator('.pc-unified-status')).to_have_attribute('role','alert');expect(card.locator('.pc-unified-status')).to_be_in_viewport()
    display=card.locator('.pc-unified-status span').evaluate('e=>[getComputedStyle(e).color,getComputedStyle(e).fontSize,getComputedStyle(e).fontWeight]')
    assert display==['rgb(185, 28, 28)','18px','900'],(key,w,display)
   else:
    expect(card.locator('.pc-unified-status')).to_contain_text('ÖNCE AYARLARI DÜZENLEYEREK KAYDETE BASINIZ');assert card.locator('.pc-unified-status span').evaluate('e=>getComputedStyle(e).color')=='rgb(220, 38, 38)'
   assert save.evaluate('e=>getComputedStyle(e).backgroundColor')=='rgb(17, 94, 89)' and start.evaluate('e=>getComputedStyle(e).backgroundColor')=='rgb(94, 234, 212)' and stop.evaluate('e=>getComputedStyle(e).backgroundColor')=='rgb(252, 165, 165)',(key,w)
   assert card.locator('.pc-unified-test').evaluate('e=>getComputedStyle(e).backgroundColor')=='rgb(229, 231, 235)'
   assert card.locator('[data-field=excel]').evaluate('e=>getComputedStyle(e).backgroundColor')=='rgb(17, 94, 89)'
   standard=card.locator(':scope > .pc-unified-grid, :scope > .pc-unified-test > .pc-unified-grid') if key=='range' else card.locator('.pc-unified-grid')
   if key=='range':expect(standard).to_have_count(6)
   for row in standard.all():
    boxes=[el.bounding_box() for el in row.locator('.pc-unified-field').all()]
    assert len(boxes)==4 and max(x['y'] for x in boxes)-min(x['y'] for x in boxes)<=2,(key,w,boxes)
   summary=pg.locator(gear).locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," radar-bot ")][1]')
   outside=card.evaluate("""e=>[...e.closest('.radar-bot').querySelectorAll('button,summary,select,input,p,small')].filter(n=>n.getClientRects().length&&!e.contains(n)&&!n.matches('.research-bot-settings,.pc-card-summary-tool')).map(n=>[n.id,n.textContent.trim()])""")
   assert not outside,(key,w,outside)
   expect(summary.locator('.pc-card-summary-tool')).to_have_count(6)
   assert summary.get_attribute('data-bot-palette'),(key,w)
   tones=card.locator('[data-bot-tone]').evaluate_all('els=>els.map(e=>e.dataset.botTone)');assert len(tones)==6 and len(set(tones))==6,(key,w,tones)
   assert summary.evaluate('e=>e.style.getPropertyValue("--bot-card-head")')==tones[1]
   if w==390 and key in ('avwap','alfa','ict') and os.getenv('PUSULA_SAVE_PREVIEWS'):summary.screenshot(path='/tmp/pusula-palette-'+key+'.png')
   eye=summary.locator('[data-summary-action=eye]');expect(eye).to_be_enabled(timeout=10000);expect(eye).to_have_attribute('aria-pressed','false')
   idleEye=surface(eye);eye.click();expect(eye).to_have_attribute('aria-pressed','true')
   assert assert_selected(eye,(engine,key,w,'eye'))!=idleEye,(key,w,'selected eye not distinguished')
   if key=='rev' and w==390:
    # Real expanded gear and visible chart survive theme changes together.
    original=pg.locator('html').get_attribute('data-theme')
    for theme in ('glass-neutral-clear','glass-neutral-black','neo-white','neo-black'):
     pg.evaluate('t=>applyTheme(t,false)',theme)
     expect(gearButton).to_have_attribute('aria-expanded','true');expect(eye).to_have_attribute('aria-pressed','true')
     assert_selected(gearButton,(engine,theme,'gear'));assert_selected(eye,(engine,theme,'eye'))
     history=card.get_by_role('button',name='GEÇMİŞ İŞL.',exact=True);history.click()
     expect(history).to_have_attribute('aria-expanded','true');assert_selected(history,(engine,theme,'history'));history.click()
    pg.evaluate('id=>applyTheme(id,false)',original)
   eye.click();expect(eye).to_have_attribute('aria-pressed','false')
   card.get_by_role('button',name='KURALLAR',exact=True).click();expect(card.locator('.pc-unified-extra li').first).to_be_visible();card.get_by_role('button',name='BİLGİ',exact=True).click();expect(card.locator('.pc-unified-extra p').first).to_be_visible();card.get_by_role('button',name='BİLGİ',exact=True).click()
   if key=='range':
    assert card.locator('[data-field=frame] option').evaluate_all("els=>els.map(x=>x.value)")==['all','2h','4h','6h','8h','12h']
    for field,value in {'frame':'all','strategy':'gerar','cash':'100','scope':''}.items():
     control=card.locator('[data-field='+field+']');expect(control).to_be_enabled()
     if field=='strategy':assert control.evaluate('e=>e.value')==value and 'GERAR-CZF' in control.inner_text()
     else:expect(control).to_have_value(value)
    for field,value in {'leverage':'1','target':'reverse','maxPair':'1','allocation':'percent','amount':'100','available':'100'}.items():
     control=card.locator('[data-field='+field+']');expect(control).to_be_disabled();expect(control).to_have_value(value)
    expect(summary).to_have_attribute('data-bot-palette','royal-violet-luxury')
    drawer=card.locator('#gerarStrategyCard');strategy=card.locator('[data-field=strategy]');expect(drawer).to_be_hidden();strategy.click();expect(drawer).to_be_visible()
    fields=drawer.locator('input');expect(fields).to_have_count(2);expect(drawer.get_by_role('spinbutton',name='Periyot')).to_have_value('');expect(drawer.get_by_role('spinbutton',name='Range')).to_have_value('')
    drawer.get_by_role('spinbutton',name='Periyot').fill('6');drawer.get_by_role('spinbutton',name='Range').fill('2');expect(drawer.locator('.gerar-grid-info')).to_contain_text('5 kombinasyon')
    assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(key,w,'strategy drawer overflow')
    strategy.click();expect(drawer).to_be_hidden();expect(card.get_by_role('button',name='BOTU KUR',exact=True)).to_have_count(0)
   elif key!='obvx':
    assert card.locator('[data-field=frame] option').evaluate_all("els=>els.map(x=>x.value)")==['all','15m','30m','1h','2h','4h','6h','12h','1d'],key
   else:
    # Native 2h TZLEMA, both directions, locked leverage and reverse target.
    assert card.locator('[data-field=frame] option').evaluate_all("els=>els.map(x=>x.value)")==['2h']
    for field,value in {'frame':'2h','strategy':'tzlema','leverage':'1','target':'reverse','maxPair':'1'}.items():
     control=card.locator('[data-field='+field+']')
     expect(control).to_be_disabled()
     expect(control).to_have_value(value)
    for field in ('scope','allocation','amount','cash','available','maxOpen','maxFrame'):
     expect(card.locator('[data-field='+field+']')).to_be_enabled()
    expect(card.locator('[data-field=allocation]')).to_have_value('percent')
    for field in ('amount','cash','available'):
     expect(card.locator('[data-field='+field+']')).to_have_value('100')
    expect(summary).to_have_attribute('data-bot-palette','nordic-blue-luxury')
   if key=='rev':
    alarm=card.get_by_role('button',name='ALARM',exact=True)
    expect(alarm).to_be_enabled()
    alarm.click()
    panel=card.locator('[data-research-alarm=rev]')
    expect(panel).to_be_visible()
    assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(key,w,'alarm overflow')
    alarm.click()
    card.locator('[data-field=scope]').select_option('__pair_search')
    card.locator('[data-bot-pair-search]').fill('BITSTAMP')
    card.locator('.pc-bot-pair-results [data-symbol-option]').filter(has_text='BTCUSD-BITSTAMP').click()
    expect(start).to_be_disabled()
    expect(alarm).to_be_enabled()
    alarm.click()
    expect(panel).to_be_visible()
    expect(panel).to_contain_text('Tarihsel test ve grafik önizlemesi alarm üretmez')
    alarm.click()
   pg.locator(gear).click()
  assert pg.locator('[data-bot-palette]').evaluate_all('els=>new Set(els.map(e=>e.dataset.botPalette)).size')==15
  print(engine,w,'15 actual cards PASS',flush=True);pg.close()
 b.close()

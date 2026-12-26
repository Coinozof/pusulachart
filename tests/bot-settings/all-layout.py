"""All twelve real Radar cards in desktop and iPhone WebKit viewport.
No login or market-side effects; all inputs are isolated."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8796/')
cards={'avwap':'#scAvwap3xPerfBtn','czf':'#scCzfMtfPerfBtn','alfa':'#scAlfaBotBtn','ict':'#scIctBotBtn',**{k:'#'+k+'Settings' for k in ['senior','hybrid','sniper','star','bakome','darula','apex','fractal']}}
with sync_playwright() as p:
 engine=os.getenv('PUSULA_BROWSER_ENGINE','webkit')
 b=p.webkit.launch() if engine=='webkit' else p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in (320,390,430,1366):
  pg=b.new_page(viewport={'width':w,'height':880},has_touch=w<768,is_mobile=w<768,locale='tr-TR',service_workers='block')
  pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith((URL,'blob:')) else r.abort());pg.route_web_socket('**/*',lambda ws:None)
  pg.goto(URL+'?botCardV3=preview');pg.wait_for_function("document.querySelectorAll('[data-unified-bot]').length===12",timeout=20000)
  pg.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]').click()
  for key,gear in cards.items():
   pg.locator(gear).click();card=pg.locator('[data-unified-bot='+key+']');expect(card).to_be_visible()
   assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(key,w,card.evaluate('e=>[e.scrollWidth,e.clientWidth]'))
   for row in card.locator('.pc-unified-grid').all():
    boxes=[el.bounding_box() for el in row.locator('.pc-unified-field').all()]
    assert len(boxes)==4 and max(x['y'] for x in boxes)-min(x['y'] for x in boxes)<=2,(key,w,boxes)
   assert card.locator('[data-field=frame] option').evaluate_all("els=>els.map(x=>x.value)")==['all','15m','30m','1h','2h','4h','6h','12h','1d'],key
   pg.locator(gear).click()
  print(engine,w,'12 actual cards PASS',flush=True);pg.close()
 b.close()

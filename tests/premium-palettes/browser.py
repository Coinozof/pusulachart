"""User-facing preset and exact individual theme color selection on mobile and desktop."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in (1366,390,320):
  page=b.new_page(viewport={'width':w,'height':850},is_mobile=w<768,has_touch=w<768,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
  page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL);page.evaluate("openChartSetModal('themes')")
  page.get_by_role('button',name='Tam Şeffaf',exact=True).click()
  assert page.locator('#csScroller').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
  group=page.locator('.premium-palette-group');expect(group).to_be_visible()
  expect(group.locator('.premium-palette-card')).to_have_count(16)
  assert group.locator('.premium-palette-grid').evaluate('(e)=>e.getBoundingClientRect().height<=318'), 'Palette section must fit the old area'
  for ident,color in [('teal-mint-luxury','#0b3d3b'),('modern-neutral-luxury','#111827'),('nordic-blue-luxury','#0f172a'),('crimson-rose-luxury','#7f1d1d'),('royal-violet-luxury','#4c1d95'),('blush-pink-luxury','#9d174d'),('midnight-blue','#111522'),('rosewood','#1d1015'),('sage-sand','#17251f'),('mocha-earth','#211b1a')]:
   card=group.locator('[data-theme-pick="palette-'+ident+'"]');expect(card.locator('.premium-palette-strip i')).to_have_count(6);card.click()
   expect(page.locator('html')).to_have_attribute('data-theme','palette-'+ident)
   assert page.locator('html').evaluate("e=>getComputedStyle(e).getPropertyValue('--chart').trim().toLowerCase()")==color
   expect(card).to_have_attribute('aria-pressed','true')
   assert page.locator('#csScroller').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
  inner=page.locator('[data-studio-color=inner]');inner.fill('#111522')
  # New chart choice assigns the other color inputs; manual override still works.
  assert page.locator('[data-studio-color=outer]').input_value()!='#382a28'
  field=page.locator('[data-studio-color=button]');field.click()
  expect(page.locator('.premium-color-picker')).to_be_visible()
  expect(page.locator('.premium-color-picker .color-choice')).to_have_count(96)
  page.get_by_role('button',name='Midnight Blue #536684',exact=True).click()
  expect(field).to_have_value('#536684')
  # Choosing a swatch must close the picker, even within a mobile color label.
  expect(page.locator('#settingsColorPalette')).to_have_count(0)
  assert page.locator('html').evaluate("e=>getComputedStyle(e).getPropertyValue('--btn-bg').trim().toLowerCase()")=='#536684'
  # Exercise physical touch on phones as well as the original click sequence.
  action=lambda target: target.tap() if w<768 else target.click()
  action(field)
  action(page.locator('#settingsColorPalette .color-grid [data-value="#ffffff"]'))
  expect(field).to_have_value('#ffffff')
  expect(page.locator('#settingsColorPalette')).to_have_count(0)
  # The browser-owned color picker cannot be automated directly; ensure the
  # native-picker button still invokes it exactly once and dismisses the palette.
  field.evaluate("(e)=>{window.__nativePickerCalls=0;e.showPicker=()=>window.__nativePickerCalls++}")
  action(field)
  action(page.locator('#settingsColorPalette .color-custom'))
  assert page.evaluate('window.__nativePickerCalls')==1
  expect(page.locator('#settingsColorPalette')).to_have_count(0)
  action(field)
  action(page.get_by_role('button',name='Midnight Blue #536684',exact=True))
  expect(field).to_have_value('#536684')
  expect(page.locator('#settingsColorPalette')).to_have_count(0)
  action(page.locator('#chartSetDone'))
  expect(page.locator('#chartSetModal')).not_to_be_visible()
  page.reload()
  expect(page.locator('html')).to_have_attribute('data-theme','palette-mocha-earth')
  assert page.locator('html').evaluate("e=>getComputedStyle(e).getPropertyValue('--chart').trim().toLowerCase()")=='#111522'
  assert page.locator('html').evaluate("e=>getComputedStyle(e).getPropertyValue('--btn-bg').trim().toLowerCase()")=='#536684'
  page.evaluate("openChartSetModal('themes')")
  page.locator('#studioThemeName').fill('Murat Premium Test')
  page.get_by_role('button',name='Özel tema olarak kaydet',exact=True).click()
  expect(page.get_by_role('button',name='Murat Premium Test',exact=True)).to_be_visible()
  expect(page.locator('html')).to_have_attribute('data-theme','palette-mocha-earth')
  expect(page.locator('[data-studio-color=inner]')).to_have_value('#211b1a')
  page.get_by_role('button',name='Murat Premium Test',exact=True).click()
  expect(page.locator('[data-studio-color=inner]')).to_have_value('#111522')
  expect(page.locator('[data-studio-color=button]')).to_have_value('#536684')
  page.locator('[data-studio-color=inner]').fill('#101f22')
  page.get_by_role('button',name='Varsayılana dön',exact=True).click()
  expect(page.locator('[data-studio-color=inner]')).to_have_value('#111522')
  page.locator('#chartSetDone').click()
  page.reload()
  assert page.locator('html').evaluate("e=>getComputedStyle(e).getPropertyValue('--chart').trim().toLowerCase()")=='#111522'
  print('PASS 16 theme presets and 96 designer swatches',w,flush=True)
  page.close()
 b.close()

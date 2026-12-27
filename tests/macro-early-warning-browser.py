"""Test the independent macro tab through the actual PusulaChart entry points."""
import os,json
from pathlib import Path
from datetime import datetime
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
SNAP=json.loads((Path(__file__).parents[1]/'macro-early-warning/snapshot.json').read_text())
root=Path(__file__).parents[1]/'macro-early-warning'
extra=[json.loads((root/name).read_text()) for name in ['bis-context.json','release-calendar.json','cftc-context.json','tic-context.json','nowcast-context.json']]
timestamp=max(int(datetime.fromisoformat(d['generatedAt']).timestamp()*1000) for d in [SNAP,*extra])+1000
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in [1366,390]:
  page=browser.new_page(viewport={'width':width,'height':900},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith((URL,'blob:')) else r.abort())
  page.route_web_socket('**/*',lambda ws:None)
  page.add_init_script(f'Date.now=()=>{timestamp}')
  page.goto(URL+'?botCardV3=preview',wait_until='domcontentloaded')
  page.locator('#pcMarketAnalysisBtn').click()
  panel=page.locator('#pcMarketAnalysisPanel')
  panel.locator('[data-pulse-tab=macro-early]').click()
  pane=panel.locator('[data-pulse-pane=macro-early]')
  expect(pane).to_be_visible()
  expect(pane.locator('#pcMacroEarlyStatus')).to_contain_text('gölge mod',timeout=20000)
  expect(pane.locator('details').first).to_contain_text('7 günlük görünüm')
  expect(pane.locator('#pcMacroEarlyRows')).to_contain_text('BTC geçmiş doğrulaması')
  expect(pane.locator('#pcMacroEarlyRows')).to_contain_text('Küresel kredi ve Çin likiditesi')
  expect(pane.locator('#pcMacroEarlyRows')).to_contain_text('ABD TÜFE (CPI)')
  expect(pane.locator('#pcMacroEarlyRows')).to_contain_text('Gerçek tarihsel veri sürümü (ALFRED)')
  expect(pane.locator('#pcMacroEarlyRows')).to_contain_text('Varlık yöneticileri net pozisyon')
  expect(pane.locator('#pcMacroEarlyRows')).to_contain_text('Kaldıraçlı fonlar net pozisyon')
  expect(pane.locator('#pcMacroEarlyRows')).to_contain_text('tüm haftalar değil')
  expect(pane.locator('#pcMacroEarlyRows')).to_contain_text('Toplam net TIC akımı')
  expect(pane.locator('#pcMacroEarlyRows')).to_contain_text('ABD enflasyon ön tahmini')
  expect(pane.locator('#pcMacroEarlyRows')).to_contain_text('0,02% aylık')
  assert pane.evaluate('el=>el.scrollWidth<=el.clientWidth+2')
  # A stale snapshot may never present score or warning as current.
  page.evaluate(f'Date.now=()=>{timestamp+75*3600000}')
  pane.locator('#pcMacroEarlyRefresh').click()
  expect(pane.locator('#pcMacroEarlyStatus')).to_contain_text('Güncel ve doğrulanabilir makro veri yok')
  expect(pane.locator('details')).to_have_count(0)
  print(width,'Macro actual panel: current + stale guard, no bot interaction PASS',flush=True)
  page.close()
 browser.close()

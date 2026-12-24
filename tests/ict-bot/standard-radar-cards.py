"""User-facing compact legacy Radar cards: only name/settings, in-card explanation."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in (1366,390,320):
  page=b.new_page(viewport={'width':width,'height':850},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
  page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL);page.wait_for_function('document.querySelectorAll(".legacy-compact").length===2')
  page.locator('#pcMobRadarBtn' if width<768 else '#workspaceRail [data-dock=scan]').click()
  for key,panel in [('AVWAP-3X','scAvwap3xPerfPanel'),('CZF MTF','scCzfMtfPerfPanel')]:
   row=page.locator('[data-radar-bot="'+key+'"]');gear=row.locator('.radar-gear');info=row.locator('.legacy-bot-info');pnl=row.locator('#'+panel);ex=row.locator('.legacy-bot-explanation')
   expect(gear).to_be_visible();expect(gear).to_have_text('Ayarlar');expect(gear).to_have_attribute('aria-expanded','false');expect(pnl).not_to_be_visible();expect(row.locator('.radar-bot-config')).not_to_be_visible()
   expect(info).not_to_be_visible();expect(ex).not_to_be_visible();expect(row.locator('.radar-bot-titleline > *')).to_have_count(2)
   assert row.locator('.radar-bot-titleline > *').evaluate_all('(els)=>els.every(e=>e.matches(".radar-bot-name,.radar-gear"))')
   gear.click();expect(pnl).to_be_visible();expect(gear).to_have_attribute('aria-expanded','true');expect(info).to_be_visible()
   info.click();expect(ex).to_be_visible();assert len(ex.inner_text())>45;expect(pnl).to_be_visible()
   if key=='CZF MTF':
    expect(row.locator('#czfMtfRules')).to_be_visible();expect(row.locator('.radar-bot-rules-btn')).not_to_be_visible()
    expect(row.locator('#czfMtfRuleIndicator')).to_be_visible();expect(row.locator('[data-czf-rule-save]')).to_be_visible()
   else:
    expect(row.locator('#scAvwap3xgSettings')).to_have_attribute('open','')
   gear.click();expect(pnl).not_to_be_visible();expect(row.locator('.radar-bot-config')).not_to_be_visible();expect(info).not_to_be_visible();expect(ex).not_to_be_visible()
  icon=page.locator('#pcMarketAnalysisBtn');pnl=page.locator('#pcMarketAnalysisPanel');expect(icon).to_be_visible();expect(icon).to_have_attribute('aria-label','Genel Piyasa Analizi');expect(icon).to_have_text('')
  if width>=768:
   icon.hover();tip=page.locator('#pcMarketAnalysisTip');expect(tip).to_have_text('Genel Piyasa Analizi');expect(tip).to_be_visible()
   assert tip.bounding_box()['y']+tip.bounding_box()['height'] <= icon.bounding_box()['y']+icon.bounding_box()['height']/2
  icon.click();expect(pnl).to_be_visible();expect(pnl).to_contain_text('Canlı ortak veri bağlantısı henüz kurulmadı')
  pnl.locator('#pcMarketAnalysisClose').click();expect(pnl).not_to_be_visible()
  print('PASS compact legacy title, in-card explanation and icon-only market analysis preview',width,flush=True);page.close()
 b.close()

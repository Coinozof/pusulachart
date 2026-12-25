"""User-facing compact legacy Radar cards: shared identity and transaction summary, in-card explanation."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in (1366,390,320):
  page=b.new_page(viewport={'width':width,'height':850},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
  page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL);page.wait_for_function('document.querySelectorAll(".pc-summary-card").length===12')
  page.locator('#pcMobRadarBtn' if width<768 else '#workspaceRail [data-dock=scan]').click()
  expect(page.locator('#scIctRegimeBotBtn,#scIctRegimeBotPanel')).to_have_count(0)
  cards=page.locator('#scBotRows .pc-summary-card')
  expect(cards).to_have_count(12)
  expect(page.locator('#apexBotCard')).to_have_count(1)
  expect(page.locator('#seniorBotCard')).to_have_count(1)
  expect(page.locator('#fractalBotCard')).to_have_count(1)
  assert len(set(cards.locator('.radar-bot-emblem svg').evaluate_all('(els)=>els.map(e=>e.innerHTML)')))==12
  for card in cards.all():
   expect(card.locator('.radar-bot-emblem')).to_be_visible()
   expect(card.locator('.pc-summary-state')).to_be_visible()
   expect(card.locator('.pc-bot-summary')).to_be_visible()
   assert card.evaluate('(el)=>el.querySelector(".pc-bot-summary").scrollWidth<=el.clientWidth+1')
  page.evaluate("""() => {const r=(id,botTag,status,side,pnl)=>({id,botTag,status,side,pnl,source:'ai_sim'});window.pcRadarSummary.setJournal([r('1','AVWAP-3X','open','LONG',5),r('2','AVWAP-3XG','open','SHORT',-2),r('3','AVWAP-3X','closed','SHORT',7),r('4','CZF MTF','open','SHORT',-3)]);window.pcRadarSummary.setPhase('avwap','active')}""")
  av=page.locator('[data-radar-bot="AVWAP-3X"]')
  expect(av.locator('[data-stat=open]')).to_have_text('2')
  expect(av.locator('[data-stat=closed]')).to_have_text('1')
  expect(av.locator('[data-stat=long]')).to_have_text('1')
  expect(av.locator('[data-stat=short]')).to_have_text('1')
  expect(av.locator('[data-stat=pnl]')).to_have_text('+3,00 $')
  expect(av.locator('.pc-summary-state')).to_have_text('Açık')
  for key,panel in [('AVWAP-3X','scAvwap3xPerfPanel'),('CZF MTF','scCzfMtfPerfPanel')]:
   row=page.locator('[data-radar-bot="'+key+'"]');gear=row.locator('.radar-gear');info=row.locator('.legacy-bot-info');pnl=row.locator('#'+panel);ex=row.locator('.legacy-bot-explanation')
   expect(gear).to_be_visible();expect(gear).to_have_text('Ayarlar');expect(gear).to_have_attribute('aria-expanded','false');expect(pnl).not_to_be_visible();expect(row.locator('.radar-bot-config')).not_to_be_visible()
   expect(info).not_to_be_visible();expect(ex).not_to_be_visible();expect(row.locator('.radar-bot-titleline > *')).to_have_count(4)
   assert row.locator('.radar-bot-titleline > *').evaluate_all('(els)=>els.every(e=>e.matches(".radar-bot-name,.radar-gear,.radar-bot-emblem,.pc-summary-state"))')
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
   assert tip.bounding_box()['y']>=0;assert page.evaluate("!!document.querySelector('header.top .top-l #pcMarketAnalysisBtn')")
  assert page.evaluate("!!document.querySelector('#pcMobTopRight #pcMarketAnalysisBtn')") if width<768 else True
  icon.click();expect(pnl).to_be_visible();expect(pnl).to_contain_text('Canlı ortak veri bağlantısı henüz kurulmadı')
  pnl.locator('#pcMarketAnalysisClose').click();expect(pnl).not_to_be_visible()
  print('PASS compact legacy title, in-card explanation and icon-only market analysis preview',width,flush=True);page.close()
 b.close()

